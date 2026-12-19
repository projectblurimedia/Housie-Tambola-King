import type { RefObject } from 'react';
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { create } from 'zustand';

/**
 * Real frosted glass (owner, 2026-12-19: "like NearbyU's tab bar"): expo-blur's Dimezis blur on
 * Android 12+ can only blur what sits inside a BlurTargetView. The page scene (PageBackground) is that
 * target; the newest one mounted is the screen on top, so glass cards blur it.
 * Builds made before expo-blur was added have no native module — then everything stays a frosted fill.
 */
export const BLUR_NATIVE = !!requireOptionalNativeModule('ExpoBlur');
export const REAL_BLUR = BLUR_NATIVE && Platform.OS === 'android' && typeof Platform.Version === 'number' && Platform.Version >= 31;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BlurRef = RefObject<any>;

interface State {
  /** One page-scene blur target per screen (route key), so a card never blurs another screen. */
  byKey: Record<string, BlurRef>;
  set: (key: string, ref: BlurRef | null) => void;
}
export const useBlurTarget = create<State>((set) => ({
  byKey: {},
  set: (key, ref) =>
    set((s) => {
      const byKey = { ...s.byKey };
      if (ref) byKey[key] = ref;
      else delete byKey[key];
      return { byKey };
    }),
}));

/** expo-blur, loaded only when the build has it (a plain import would crash older builds). */
export function blurModule(): typeof import('expo-blur') | null {
  if (!BLUR_NATIVE) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require('expo-blur');
  } catch {
    return null;
  }
}

let noted = false;
let notedOn = false;
/** admin → Crashes: one line per app start, and one more the first time a card really blurs. */
export function noteGlass(blurring: boolean): void {
  if (blurring ? notedOn : noted) return;
  if (blurring) notedOn = true;
  noted = true;
  const msg = `Glass check: native=${BLUR_NATIVE} real=${REAL_BLUR} blurring=${blurring} android=${String(Platform.Version)}`;
  import('@/services/crashReporter').then((c) => c.reportCrash(new Error(msg))).catch(() => undefined);
}
