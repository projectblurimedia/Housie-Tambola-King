import React, { useEffect, useRef, useState } from 'react';
import { Image, PixelRatio, View } from 'react-native';
import type Svg from 'react-native-svg';

/** Pictures already made this session (key → PNG data URL). */
const SNAPS = new Map<string, string>();

/**
 * Draws an SVG once, saves it as a picture and then shows the picture (kept for next time).
 * Lists of big drawings scroll smoothly this way — a picture costs nothing to redraw, hundreds of
 * vector shapes do. `render` gets the ref to put on its root <Svg>.
 */
export function SnapSvg({ id, w, h, render }: { id: string; w: number; h: number; render: (ref: React.Ref<Svg>) => React.ReactNode }) {
  const key = `${id}|${Math.round(w)}x${Math.round(h)}`;
  const [uri, setUri] = useState(SNAPS.get(key));
  const ref = useRef<Svg>(null);
  useEffect(() => {
    if (uri) return;
    const scale = Math.min(3, PixelRatio.get());
    const timer = setTimeout(() => {
      ref.current?.toDataURL(
        (b64: string) => {
          const u = `data:image/png;base64,${b64}`;
          SNAPS.set(key, u);
          setUri(u);
        },
        { width: Math.round(w * scale), height: Math.round(h * scale) },
      );
    }, 40);
    return () => clearTimeout(timer);
  }, [key, uri, w, h]);
  if (uri) return <Image source={{ uri }} style={{ width: w, height: h }} fadeDuration={0} />;
  return <View style={{ width: w, height: h }}>{render(ref)}</View>;
}
