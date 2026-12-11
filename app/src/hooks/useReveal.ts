import { useEffect, useState } from 'react';

/**
 * Shows 0, 1, 2 … n items over time (first `start` at once, then one every `every` ms), so a long
 * list of drawings never blocks the screen while it opens — slow phones stay responsive.
 */
export function useReveal(n: number, ready = true, every = 40, start = 6): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!ready) return;
    setShown(Math.min(n, start));
    if (n <= start) return;
    const id = setInterval(() => setShown((v) => (v >= n ? v : v + 2)), every);
    return () => clearInterval(id);
  }, [n, ready, every, start]);
  return Math.min(shown, n);
}
