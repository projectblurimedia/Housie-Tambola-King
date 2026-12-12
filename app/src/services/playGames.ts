import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';

/**
 * Google Play Games sign-in on app start (owner, 2026-12-12): Play shows its own "Welcome back,
 * <name> · Level N" banner at the top for a second, like other games. Builds from 1.2.1 only
 * (expo-play-games-services, Play Games app id in app.json). If the player once says no to the Play
 * Games sign-in, we stop asking on every start (Play keeps the choice too).
 */
const DECLINED = 'pgs.declined.v1';
let started = false;

export async function playGamesWelcome(): Promise<void> {
  if (started || Platform.OS !== 'android' || !requireOptionalNativeModule('PlayGamesServices')) return;
  started = true;
  try {
    if ((await AsyncStorage.getItem(DECLINED)) === '1') return;
    const { signIn } = await import('expo-play-games-services');
    const ok = await signIn();
    if (!ok) await AsyncStorage.setItem(DECLINED, '1');
  } catch {
    // Play Games missing / not set up: the app works the same without it.
  }
}
