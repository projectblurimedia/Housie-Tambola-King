import { AppState, Linking } from 'react-native';
import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { toAppError } from './errors';

/**
 * Google sign-in (owner, 2026-12-12) through the browser, so it works on every installed build
 * (no native Google module needed): Supabase gives the Google page URL (PKCE), the phone's browser
 * opens it, Google → Supabase → housietambolaking://auth-callback?code=… brings the player back,
 * and the code is exchanged for a session here. The same path links Google to a mobile + PIN
 * account (linkIdentity), so old players can use Google from then on.
 */
export const AUTH_REDIRECT = 'housietambolaking://auth-callback';

type Mode = 'signin' | 'link';

interface GoogleAuthState {
  busy: Mode | null;
  /** Error code of the last attempt (errors.<CODE>), cleared on the next start. */
  error: string | null;
  /** Bumped after a successful link, so the Profile row re-reads the linked email. */
  linked: number;
}

export const useGoogleAuth = create<GoogleAuthState>(() => ({ busy: null, error: null, linked: 0 }));

let language = 'en';
let callbackSeen = false;

function finish(error: string | null) {
  useGoogleAuth.setState({ busy: null, error });
}

/** Opens Google in the browser. The result comes back through handleAuthUrl. */
export async function startGoogle(mode: Mode, lang: string): Promise<void> {
  if (useGoogleAuth.getState().busy) return;
  language = lang;
  callbackSeen = false;
  useGoogleAuth.setState({ busy: mode, error: null });
  const options = { redirectTo: AUTH_REDIRECT, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } };
  try {
    const { data, error } =
      mode === 'signin'
        ? await supabase.auth.signInWithOAuth({ provider: 'google', options })
        : await supabase.auth.linkIdentity({ provider: 'google', options });
    if (error || !data?.url) throw error ?? new Error('NO_URL');
    await Linking.openURL(data.url);
  } catch (e) {
    finish(toAppError(e).code === 'UNKNOWN_ERROR' ? 'GOOGLE_SIGNIN_FAILED' : toAppError(e).code);
    return;
  }
  // Back in the app without the callback (closed the browser, pressed back) = cancelled.
  const sub = AppState.addEventListener('change', (s) => {
    if (s !== 'active') return;
    setTimeout(() => {
      if (!callbackSeen && useGoogleAuth.getState().busy === mode) finish(null);
    }, 2500);
    sub.remove();
  });
}

function params(url: string): URLSearchParams {
  const out = new URLSearchParams();
  const q = url.indexOf('?');
  const h = url.indexOf('#');
  if (q >= 0) new URLSearchParams(url.slice(q + 1, h > q ? h : undefined)).forEach((v, k) => out.set(k, v));
  if (h >= 0) new URLSearchParams(url.slice(h + 1)).forEach((v, k) => out.set(k, v));
  return out;
}

/** Handles housietambolaking://auth-callback…; returns false for any other link. */
export async function handleAuthUrl(url: string | null): Promise<boolean> {
  if (!url || !url.startsWith(AUTH_REDIRECT)) return false;
  callbackSeen = true;
  const mode = useGoogleAuth.getState().busy ?? 'signin';
  useGoogleAuth.setState({ busy: mode });
  const p = params(url);
  const err = p.get('error_code') ?? p.get('error');
  if (err) {
    const text = `${err} ${p.get('error_description') ?? ''}`;
    if (/banned/i.test(text)) finish('ACCOUNT_BANNED');
    else if (/identity_already_exists|already.*linked/i.test(text)) finish('GOOGLE_ALREADY_LINKED');
    else if (/access_denied/i.test(text)) finish(null);
    else finish('GOOGLE_SIGNIN_FAILED');
    return true;
  }
  const code = p.get('code');
  if (!code) {
    finish('GOOGLE_SIGNIN_FAILED');
    return true;
  }
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    finish(/banned/i.test(error.message) ? 'ACCOUNT_BANNED' : 'GOOGLE_SIGNIN_FAILED');
    return true;
  }
  if (mode === 'signin') {
    await supabase.rpc('update_my_profile', { p_language: language }).then(
      () => undefined,
      () => undefined,
    );
  } else {
    useGoogleAuth.setState((s) => ({ linked: s.linked + 1 }));
  }
  finish(null);
  return true;
}

/** The Google email linked to this account, or null. */
export async function linkedGoogleEmail(): Promise<string | null> {
  const { data } = await supabase.auth.getUserIdentities();
  const g = data?.identities.find((i) => i.provider === 'google');
  if (!g) return null;
  return (g.identity_data?.email as string | undefined) ?? '';
}
