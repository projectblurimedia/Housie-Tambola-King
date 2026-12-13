import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';

/**
 * Google Play Games on app start (owner, 2026-12-12 / 13): like other games, Play shows its own
 * "Welcome back, <name> · Level N" banner at the top for a second and goes away by itself.
 *
 * The native signIn() first runs Play's automatic (silent) sign-in — that is what shows the banner —
 * and only when that fails does it open Play's "Select a Play Games profile" sheet. Play resolves that
 * sheet as a success even when the player cancels it, so the old code never remembered a "no" and
 * the sheet came back on every start. Now:
 *  - the sheet may open once (first start). After that we only ever ask for the silent sign-in;
 *  - a player who signed in is welcomed silently on every start;
 *  - Profile → Account → Google Play Games lets the player connect later by hand (connectPlayGames).
 */
const ASKED = 'pgs.asked.v2';
const SIGNED = 'pgs.signed.v2';
let started = false;

function available() {
  return Platform.OS === 'android' && !!requireOptionalNativeModule('PlayGamesServices');
}

/** Resolves true when Play Games greeted the player itself (connected), else false. */
export async function playGamesWelcome(): Promise<boolean> {
  if (started) return true;
  if (!available()) return false;
  started = true;
  try {
    const pgs = await import('expo-play-games-services');
    const asked = (await AsyncStorage.getItem(ASKED)) === '1';
    if (!asked) {
      // First start: silent sign-in, and Play's profile sheet once if that fails.
      await AsyncStorage.setItem(ASKED, '1');
      await pgs.signIn();
      return await pgs.isSignedIn();
    }
    // Later starts: signIn() initialises Play Games, which signs a known player in silently (banner)
    // — but for a player who said no it would open the sheet again, so only call it for players Play
    // already knows. isSignedIn() needs the SDK started, which only signIn() does; a player who once
    // signed in stays signed in for this app, so we remember that instead.
    if ((await AsyncStorage.getItem(SIGNED)) === '1') {
      const ok = await pgs.signIn();
      if (!ok) await AsyncStorage.removeItem(SIGNED);
      return ok;
    }
    return false;
  } catch {
    // Play Games missing / not set up: the app works the same without it.
    return false;
  } finally {
    rememberSignedIn();
  }
}


/** After a sign-in attempt: remember whether Play Games is connected (decides the next start). */
async function rememberSignedIn() {
  try {
    const pgs = await import('expo-play-games-services');
    if (await pgs.isSignedIn()) await AsyncStorage.setItem(SIGNED, '1');
  } catch {
    // ignore
  }
}

/** Is Play Games connected on this phone? null = not in this build. */
export async function playGamesConnected(): Promise<boolean | null> {
  if (!available()) return null;
  try {
    const pgs = await import('expo-play-games-services');
    return await pgs.isSignedIn();
  } catch {
    return false;
  }
}

/** Profile → Google Play Games: connect by hand (opens Play's profile sheet if needed). */
export async function connectPlayGames(): Promise<boolean> {
  if (!available()) return false;
  try {
    const pgs = await import('expo-play-games-services');
    await pgs.signIn();
    const ok = await pgs.isSignedIn();
    if (ok) await AsyncStorage.setItem(SIGNED, '1');
    return ok;
  } catch {
    return false;
  }
}
