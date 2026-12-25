import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

/**
 * One heavy drawing a frame (owner, 2026-12-25: Looks / Store hung while dozens of SVG pictures
 * mounted at once). Each <Deferred> waits its turn in one app-wide queue; touches and scrolling
 * get the frames in between, so the page never freezes. Unmounted ones leave the queue.
 */
const queue: (() => void)[] = [];
let running = false;

function pump() {
  if (running) return;
  running = true;
  const step = () => {
    const next = queue.shift();
    if (!next) {
      running = false;
      return;
    }
    next();
    requestAnimationFrame(() => setTimeout(step, 0));
  };
  requestAnimationFrame(step);
}

export function Deferred({ children, w, h }: { children: React.ReactNode; w?: number; h?: number }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    const go = () => {
      if (alive) setOn(true);
    };
    queue.push(go);
    pump();
    return () => {
      alive = false;
      const i = queue.indexOf(go);
      if (i >= 0) queue.splice(i, 1);
    };
  }, []);
  if (on) return <>{children}</>;
  return <View style={{ width: w, height: h, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.06)' }} />;
}
