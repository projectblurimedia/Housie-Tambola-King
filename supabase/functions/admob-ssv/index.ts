// AdMob server-side verification for the rewarded "watch an ad for coins" (owner, 2026-12-12).
// AdMob calls this URL (GET) after a player finished an ad; we check Google's ECDSA signature
// against AdMob's published keys, then _reward_ad gives the coins (daily limit, once per
// transaction). The phone never gives itself coins.
import { adminClient } from '../_shared/http.ts';

const KEYS_URL = 'https://www.gstatic.com/admob/reward/verifier-keys.json';
let keys: { at: number; map: Map<string, CryptoKey> } | null = null;

async function publicKey(id: string): Promise<CryptoKey | null> {
  if (!keys || Date.now() - keys.at > 6 * 3600_000 || !keys.map.has(id)) {
    const res = await fetch(KEYS_URL);
    const body = (await res.json()) as { keys: { keyId: number; base64: string }[] };
    const map = new Map<string, CryptoKey>();
    for (const k of body.keys) {
      const der = Uint8Array.from(atob(k.base64), (c) => c.charCodeAt(0));
      map.set(String(k.keyId), await crypto.subtle.importKey('spki', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']));
    }
    keys = { at: Date.now(), map };
  }
  return keys.map.get(id) ?? null;
}

function b64url(s: string): Uint8Array {
  const b = s.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b + '='.repeat((4 - (b.length % 4)) % 4)), (c) => c.charCodeAt(0));
}

/** DER ECDSA signature → the raw r‖s form WebCrypto expects. */
function derToRaw(der: Uint8Array): Uint8Array {
  let i = 2;
  if (der[1] & 0x80) i += der[1] & 0x7f;
  const read = () => {
    i++; // 0x02
    const len = der[i++];
    let v = der.slice(i, i + len);
    i += len;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    const out = new Uint8Array(32);
    out.set(v, 32 - v.length);
    return out;
  };
  const r = read();
  const s = read();
  const raw = new Uint8Array(64);
  raw.set(r, 0);
  raw.set(s, 32);
  return raw;
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const query = url.search.slice(1);
  const sigAt = query.indexOf('&signature=');
  if (sigAt < 0) return new Response('ok'); // AdMob's "verify URL" check sends no signature
  const message = new TextEncoder().encode(query.slice(0, sigAt));
  const params = url.searchParams;
  const signature = params.get('signature') ?? '';
  const keyId = params.get('key_id') ?? '';
  const key = await publicKey(keyId);
  if (!key) return new Response('bad key', { status: 400 });
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(b64url(signature)), message);
  if (!ok) return new Response('bad signature', { status: 400 });

  const userId = params.get('user_id') ?? '';
  const tx = params.get('transaction_id') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(userId) || !tx) return new Response('ok'); // test callbacks without our user id
  const { data, error } = await adminClient().rpc('_reward_ad', { p_user: userId, p_tx: tx, p_unit: params.get('ad_unit') ?? null });
  if (error) {
    console.error('reward', error.message);
    return new Response('error', { status: 500 }); // AdMob retries
  }
  console.log('reward', userId, JSON.stringify(data));
  return new Response('ok');
});
