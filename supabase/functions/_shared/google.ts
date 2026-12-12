// Google APIs with the service account in the GOOGLE_SERVICE_ACCOUNT secret (the Firebase admin key):
// FCM (push) and the Play Developer API (purchases). Access tokens are cached per scope until
// 5 minutes before they expire.
import { importPKCS8, SignJWT } from 'npm:jose@5.9.6';
import { requireEnv } from './http.ts';

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
  token_uri?: string;
}

let account: ServiceAccount | null = null;
export function serviceAccount(): ServiceAccount {
  if (!account) account = JSON.parse(requireEnv('GOOGLE_SERVICE_ACCOUNT')) as ServiceAccount;
  return account;
}

const cache = new Map<string, { token: string; until: number }>();

export async function googleToken(scope: string): Promise<string> {
  const hit = cache.get(scope);
  if (hit && hit.until > Date.now()) return hit.token;
  const sa = serviceAccount();
  const key = await importPKCS8(sa.private_key, 'RS256');
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(sa.client_email)
    .setAudience(sa.token_uri ?? 'https://oauth2.googleapis.com/token')
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);
  const res = await fetch(sa.token_uri ?? 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  if (!res.ok) throw new Error(`google token ${res.status}: ${await res.text()}`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  cache.set(scope, { token: body.access_token, until: Date.now() + (body.expires_in - 300) * 1000 });
  return body.access_token;
}
