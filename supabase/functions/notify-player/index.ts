// Host taps "Notify" next to a player who has not taken tickets / is not ready (owner, 2026-12-12).
// prepare_notify (run with the host's own login) checks host, step, rate limit and builds the text
// for that player in their language; this function only delivers it through FCM to their phones.
// Friends (2026-12-13): { friendId, kind: request | accept | invite } → prepare_friend_notify.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { adminClient, corsHeaders, errorResponse, json, requireEnv } from '../_shared/http.ts';
import { googleToken, serviceAccount } from '../_shared/google.ts';

const CODE_RE = /^[A-Z][A-Z0-9_]{2,}$/;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse('METHOD_NOT_ALLOWED', 405);
  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) return errorResponse('NOT_AUTHENTICATED', 401);
  let input: { roomId?: string; userId?: string; friendId?: string; kind?: string };
  try {
    input = await req.json();
  } catch {
    return errorResponse('INVALID_REQUEST');
  }
  const friend = !!input.friendId && !!input.kind;
  if (!friend && (!input.roomId || !input.userId)) return errorResponse('INVALID_REQUEST');

  const asHost = createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: msg, error } = friend
    ? await asHost.rpc('prepare_friend_notify', { p_user: input.friendId, p_kind: input.kind })
    : await asHost.rpc('prepare_notify', { p_room: input.roomId, p_user: input.userId });
  if (error) return errorResponse(CODE_RE.test(error.message) ? error.message : 'UNKNOWN_ERROR');

  const m = msg as { targetId: string; title: string; body: string; data: Record<string, string> };
  const admin = adminClient();
  const { data: rows } = await admin.from('push_tokens').select('token').eq('user_id', m.targetId);
  const tokens = (rows ?? []).map((r) => r.token as string).filter((t) => !t.startsWith('ExponentPushToken'));
  if (!tokens.length) return json({ success: true, sent: 0, reason: 'NO_DEVICE' });

  const sa = serviceAccount();
  const access = await googleToken('https://www.googleapis.com/auth/firebase.messaging');
  let sent = 0;
  await Promise.all(
    tokens.map(async (token) => {
      const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            token,
            notification: { title: m.title, body: m.body },
            data: Object.fromEntries(Object.entries(m.data).map(([k, v]) => [k, String(v)])),
            android: { priority: 'HIGH', notification: { channel_id: 'games', sound: 'default', tag: m.data.roomId ? `room-${m.data.roomId}` : `friends-${m.data.kind}` } },
          },
        }),
      });
      if (res.ok) {
        sent++;
        return;
      }
      const text = await res.text();
      // The app was removed / token rotated: forget it.
      if (res.status === 404 || text.includes('UNREGISTERED') || text.includes('registration-token-not-registered')) {
        await admin.from('push_tokens').delete().eq('token', token);
      } else {
        console.error('fcm', res.status, text.slice(0, 300));
      }
    }),
  );
  return json({ success: true, sent, reason: sent ? null : 'NO_DEVICE' });
});
