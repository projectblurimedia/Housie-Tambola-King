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
  stack: { id: number; ref: BlurRef }[];
  push: (id: number, ref: BlurRef) => void;
  pop: (id: number) => void;
}
export const useBlurTarget = create<State>((set) => ({
  stack: [],
  push: (id, ref) => set((s) => ({ stack: [...s.stack.filter((e) => e.id !== id), { id, ref }] })),
  pop: (id) => set((s) => ({ stack: s.stack.filter((e) => e.id !== id) })),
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
/** One line per app start in admin → Crashes, so we can see whether real blur works on players' phones. */
export function noteGlass(blurring: boolean): void {
  if (noted) return;
  noted = true;
  const msg = `Glass check: native=${BLUR_NATIVE} real=${REAL_BLUR} blurring=${blurring} android=${String(Platform.Version)}`;
  import('@/services/crashReporter').then((c) => c.reportCrash(new Error(msg))).catch(() => undefined);
}
