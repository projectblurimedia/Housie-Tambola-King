import React, { useEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';

/**
 * The die (owner, 2026-11-29: "realistic, neat"): real 3D renders, not drawn shapes.
 * scripts/make-die.mjs ray-traces an ivory die with rounded edges, dimpled pips (red 1), gloss and
 * soft shadows into one sprite sheet (assets/dice/die-sheet.webp, 176 px frames, 15 per row, 32
 * frames per sequence):
 * sequence 0 = a seamless tumble loop, sequences 1–6 = a roll that slows down, wobbles and lands
 * with that number facing the player, straight on. One image for everything, so switching sequences never
 * flickers; we only move which frame shows.
 */
const SHEET = require('../../../../assets/dice/die-sheet.webp');
const FRAMES = 32;
const COLS = 15;
const ROWS = 15;
const LOOP_MS = 560; // one tumble turn while waiting
const ROLL_MS = 1250; // the landing (frames already slow down inside the sequence)

type Shown = { seq: number; frame: number };
const restOn = (v: number): Shown => ({ seq: Math.min(6, Math.max(1, v || 1)), frame: FRAMES - 1 });

function Frame({ seq, frame, size }: Shown & { size: number }) {
  const k = seq * FRAMES + frame;
  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }}>
      <Image
        source={SHEET}
        fadeDuration={0}
        resizeMethod="scale"
        style={{
          width: size * COLS,
          height: size * ROWS,
          transform: [{ translateX: -(k % COLS) * size }, { translateY: -Math.floor(k / COLS) * size }],
        }}
      />
    </View>
  );
}

/**
 * The die in play: shows `value` at rest; `rolling` = tumbling while waiting for the server; a new
 * `rollKey` = the roll landing on `value`.
 */
export function Die3D({ value, rollKey, rolling, size, onLanded }: { value: number; rollKey?: number; rolling: boolean; size: number; onLanded?: () => void }) {
  const [shown, setShown] = useState<Shown>(restOn(value));
  const raf = useRef(0);
  const first = useRef(true);

  useEffect(() => {
    if (!rolling) return;
    const t0 = Date.now();
    const loop = () => {
      const frame = Math.floor(((Date.now() - t0) / LOOP_MS) * FRAMES) % FRAMES;
      setShown((s) => (s.seq === 0 && s.frame === frame ? s : { seq: 0, frame }));
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [rolling]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      setShown(restOn(value));
      return;
    }
    if (!rollKey) return;
    cancelAnimationFrame(raf.current);
    const seq = restOn(value).seq;
    const t0 = Date.now();
    const step = () => {
      const frame = Math.min(FRAMES - 1, Math.floor(((Date.now() - t0) / ROLL_MS) * FRAMES));
      setShown((s) => (s.seq === seq && s.frame === frame ? s : { seq, frame }));
      if (frame < FRAMES - 1) raf.current = requestAnimationFrame(step);
      else onLanded?.();
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey]);

  return <Frame seq={shown.seq} frame={shown.frame} size={size} />;
}

/** A still die showing `top` facing the player. */
export function StillDie({ top, size }: { top: number; size: number }) {
  return <Frame {...restOn(top)} size={size} />;
}
