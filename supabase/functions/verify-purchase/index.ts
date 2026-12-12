// Google Play purchase of an Aurex pack (owner, 2026-12-12). The app sends the purchase token; we
// ask Google (Play Developer API) whether it is real and paid, check it was made from this account,
// credit Aurex once (idempotent on the token) and consume it so the pack can be bought again.
import { adminClient, corsHeaders, errorResponse, getCaller, json } from '../_shared/http.ts';
import { googleToken } from '../_shared/google.ts';

const PACKAGE = 'com.housietambolaking.app';
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases/products`;
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';

interface PlayPurchase {
  purchaseState?: number; // 0 purchased, 1 cancelled, 2 pending
  consumptionState?: number;
  orderId?: string;
  obfuscatedExternalAccountId?: string;
  purchaseTimeMillis?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse('METHOD_NOT_ALLOWED', 405);
  const user = await getCaller(req);
  if (!user) return errorResponse('NOT_AUTHENTICATED', 401);
  let input: { productId?: string; purchaseToken?: string };
  try {
    input = await req.json();
  } catch {
    return errorResponse('INVALID_REQUEST');
  }
  const productId = input.productId ?? '';
  const token = input.purchaseToken ?? '';
  if (!/^[a-z0-9_.]{3,60}$/.test(productId) || token.length < 10 || token.length > 4096) return errorResponse('INVALID_REQUEST');

  let access: string;
  try {
    access = await googleToken(SCOPE);
  } catch (e) {
    console.error('token', String(e));
    return errorResponse('PLAY_NOT_LINKED', 503);
  }
  const url = `${API}/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(token)}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${access}` } });
  if (res.status === 401 || res.status === 403) {
    console.error('play', res.status, (await res.text()).slice(0, 300));
    return errorResponse('PLAY_NOT_LINKED', 503);
  }
  if (res.status === 404 || res.status === 400) return errorResponse('PURCHASE_NOT_FOUND');
  if (!res.ok) return errorResponse('PURCHASE_CHECK_FAILED', 502);
  const p = (await res.json()) as PlayPurchase;
  if (p.purchaseState === 2) return json({ success: true, pending: true });
  if (p.purchaseState !== 0) return errorResponse('PURCHASE_NOT_PAID');
  if (p.obfuscatedExternalAccountId && p.obfuscatedExternalAccountId !== user.id) return errorResponse('PURCHASE_OTHER_ACCOUNT');

  const admin = adminClient();
  const { data, error } = await admin.rpc('_credit_play_purchase', {
    p_user: user.id,
    p_token: token,
    p_product: productId,
    p_order: p.orderId ?? null,
    p_raw: p,
  });
  if (error) return errorResponse(/^[A-Z][A-Z0-9_]{2,}$/.test(error.message) ? error.message : 'UNKNOWN_ERROR');

  // Consumed here (not only on the phone) so a pack can never stay stuck as "already owned".
  if (p.consumptionState !== 1) {
    const c = await fetch(`${url}:consume`, { method: 'POST', headers: { Authorization: `Bearer ${access}` } });
    if (!c.ok) console.error('consume', c.status, (await c.text()).slice(0, 200));
  }
  return json({ success: true, ...(data as Record<string, unknown>) });
});
