// Google Play refunds → Aurex taken back (owner, 2026-12-12). Called every 3 hours by pg_cron
// (public._run_play_refund_check, through pg_net) with the x-cron-key header. Reads the Play
// Developer API "voided purchases" list for the last 30 days (refunds, chargebacks, cancelled
// orders) and refunds each one with _refund_play_purchase (idempotent: done once per purchase).
import { adminClient, errorResponse, json, requireEnv } from '../_shared/http.ts';
import { googleToken } from '../_shared/google.ts';

const PACKAGE = 'com.housietambolaking.app';
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases/voidedpurchases`;
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const DAY = 24 * 60 * 60 * 1000;

interface Voided {
  purchaseToken?: string;
  orderId?: string;
  voidedTimeMillis?: string;
}

/** Constant-time compare so the key cannot be guessed by timing. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return errorResponse('METHOD_NOT_ALLOWED', 405);
  if (!same(req.headers.get('x-cron-key') ?? '', requireEnv('PLAY_REFUND_CRON_KEY'))) return errorResponse('FORBIDDEN', 403);

  let access: string;
  try {
    access = await googleToken(SCOPE);
  } catch (e) {
    console.error('token', String(e));
    return errorResponse('PLAY_NOT_LINKED', 503);
  }

  // Google keeps 30 days; ask from a minute inside that limit.
  const startTime = Date.now() - 30 * DAY + 60_000;
  const voided: Voided[] = [];
  let page: string | undefined;
  for (let i = 0; i < 50; i++) {
    const q = new URLSearchParams({ startTime: String(startTime), type: '0', maxResults: '1000' });
    if (page) q.set('token', page);
    const res = await fetch(`${API}?${q}`, { headers: { Authorization: `Bearer ${access}` } });
    if (res.status === 401 || res.status === 403) {
      console.error('play', res.status, (await res.text()).slice(0, 300));
      return errorResponse('PLAY_NOT_LINKED', 503);
    }
    if (!res.ok) {
      console.error('voided', res.status, (await res.text()).slice(0, 300));
      return errorResponse('PURCHASE_CHECK_FAILED', 502);
    }
    const body = (await res.json()) as { voidedPurchases?: Voided[]; tokenPagination?: { nextPageToken?: string } };
    voided.push(...(body.voidedPurchases ?? []));
    page = body.tokenPagination?.nextPageToken;
    if (!page) break;
  }

  const admin = adminClient();
  const tokens = [...new Set(voided.map((v) => v.purchaseToken).filter((t): t is string => !!t))];
  // Only purchases we credited and have not refunded yet.
  const open = new Set<string>();
  for (let i = 0; i < tokens.length; i += 200) {
    const { data, error } = await admin
      .from('play_purchases')
      .select('purchase_token')
      .eq('state', 'credited')
      .in('purchase_token', tokens.slice(i, i + 200));
    if (error) {
      console.error('select', error.message);
      return errorResponse('UNKNOWN_ERROR', 500);
    }
    for (const r of data ?? []) open.add(r.purchase_token as string);
  }

  let refunded = 0;
  for (const token of open) {
    const { data, error } = await admin.rpc('_refund_play_purchase', { p_token: token });
    if (error) {
      console.error('refund', error.message);
      continue;
    }
    if ((data as { done?: boolean })?.done) {
      refunded++;
      console.log('refunded', JSON.stringify(data));
    }
  }
  return json({ success: true, voided: voided.length, refunded });
});
