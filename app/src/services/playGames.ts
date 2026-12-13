import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { useSessionStore } from '@/state/sessionStore';

/**
 * Google Play Games on app start (owner, 2026-12-12 / 13): like other games, Play shows its own
 * "Welcome back, <name> · Level N" banner at the top for a second and goes away by itself.
 *
 * Play Games belongs to the PHONE's Play Games profile, not to the account signed in to our app,
 * and Google gives apps no way to sign out of it or switch it. So the banner is shown only for the
 * app account that connected Play Games on this phone (OWNER = that account's id). Another account
 * signed in on the same phone never starts Play Games, so it never sees someone else's name / level.
 *
 * The native signIn() first runs Play's automatic (silent) sign-in — that is what shows the banner —
 * and only when that fails opens Play's profile sheet. Play resolves that sheet as a success even
 * when cancelled, so the sheet may open only once per phone (ASKED); after that only the owner's
 * starts call signIn(). Profile → Account → Google Play Games connects by hand (connectPlayGames).
 */
const ASKED = 'pgs.asked.v2';
const OWNER = 'pgs.owner.v3';
let greetedFor: string | null = null;

function available() {
  return Platform.OS === 'android' && !!requireOptionalNativeModule('PlayGamesServices');
}

const me = () => useSessionStore.getState().session?.user.id ?? null;

/** Once per signed-in account per app start. */
export async function playGamesWelcome(): Promise<void> {
  const uid = me();
  if (!uid || greetedFor === uid || !available()) return;
  greetedFor = uid;
  try {
    const owner = await AsyncStorage.getItem(OWNER);
    if (owner && owner !== uid) return; // Play Games here belongs to another account of this app
    const pgs = await import('expo-play-games-services');
    if (!owner) {
      // Nobody connected yet: ask once per phone (silent sign-in, else Play's profile sheet).
      // (Phones from the last version: connect again once in Profile, so the right account owns it.)
      if ((await AsyncStorage.getItem(ASKED)) === '1') return;
      await AsyncStorage.setItem(ASKED, '1');
      await pgs.signIn();
      if (await pgs.isSignedIn()) await AsyncStorage.setItem(OWNER, uid);
      return;
    }
    // The owner: silent sign-in = Play's "Welcome back" banner.
    await pgs.signIn();
  } catch {
    // Play Games missing / not set up: the app works the same without it.
  }
}

/** Is Play Games connected to THIS app account on this phone? null = not in this build. */
export async function playGamesConnected(): Promise<boolean | null> {
  if (!available()) return null;
  const uid = me();
  return !!uid && (await AsyncStorage.getItem(OWNER)) === uid;
}

/** Profile → Google Play Games: connect this account to the phone's Play Games profile by hand. */
export async function connectPlayGames(): Promise<boolean> {
  const uid = me();
  if (!available() || !uid) return false;
  try {
    const pgs = await import('expo-play-games-services');
    await pgs.signIn();
    const ok = await pgs.isSignedIn();
    if (ok) await AsyncStorage.setItem(OWNER, uid);
    return ok;
  } catch {
    return false;
  }
}
