import { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';

/**
 * False until the screen has finished sliding in, then true. Heavy drawings (board previews, the
 * full game board) wait for it, so the slide-in never stalls half way (owner, 2026-11-29: party
 * games "stopping before fully opened" — the old fixed 180 ms fired mid-slide). Waits for the
 * navigator's transitionEnd, with a fallback timer in case the event never comes (no animation,
 * screen already open).
 */
export function useAfterOpen(fallbackMs = 650): boolean {
  const navigation = useNavigation();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready) return;
    let done = false;
    let r1 = 0;
    const finish = () => {
      if (done) return;
      done = true;
      // One more frame so the last slide frame is drawn before the heavy mount.
      r1 = requestAnimationFrame(() => setReady(true));
    };
    // transitionEnd is a native-stack event; the type of a generic navigation object doesn't list it.
    const unsub = (navigation as unknown as { addListener: (e: string, cb: (ev: { data?: { closing?: boolean } }) => void) => () => void }).addListener(
      'transitionEnd',
      (ev) => {
        if (!ev?.data?.closing) finish();
      },
    );
    const timer = setTimeout(finish, fallbackMs);
    return () => {
      done = true;
      unsub();
      clearTimeout(timer);
      cancelAnimationFrame(r1);
    };
  }, [navigation, fallbackMs, ready]);
  return ready;
}
