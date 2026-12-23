import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View , Image } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { useSettingsStore } from '@/state/settingsStore';
import { THEME_PACKS } from '@/theme/themePacks';
import { motif } from '@/theme/packArt';

const GROUPS = 3;

/**
 * The app theme's symbols spread evenly over a whole area (the opening scene): a theme pack's own
 * shapes (hearts, kisses, crowns, snowflakes …), gold / white stars for the other themes.
 * Light on purpose — about 30 shapes in three SVG layers built once; each layer twinkles and
 * drifts on the native driver, so nothing runs on the JS thread while the opening plays
 * (the earlier full header grid made the opening stutter).
 */
/** Fewer pictures, spread evenly: keep a spot only when no kept spot (in any layer) is close. */
function spreadPics<T extends { x: number; y: number; s: number }>(layers: T[][], gap: number): T[][] {
  const kept: T[] = [];
  const all = layers.flatMap((l, g) => l.map((p, i) => ({ p, g, i })));
  // A fixed shuffle-free order: alternate layers so both twinkle groups get spots everywhere.
  all.sort((a, b) => a.i - b.i || a.g - b.g);
  const out: T[][] = layers.map(() => []);
  for (const { p, g } of all) {
    if (kept.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > Math.max(q.s, p.s) * gap)) {
      kept.push(p);
      out[g].push(p);
    }
  }
  return out;
}

export const ThemeSymbols = memo(function ThemeSymbols({ width, height, count = 16 }: { width: number; height: number; count?: number }) {
  const appTheme = useSettingsStore((st) => st.appTheme);
  // Owner (2026-12-23): plain shining dots only, never theme symbols.
  void appTheme;
  const pack = null as (typeof THEME_PACKS)[number] | null;

  // Ultra packs: their own approved symbol picture (owner, 2026-12-20).
  const ultraPic = pack?.ultra != null ? ULTRA_ART[pack.ultra].strike : null;
  const layers = useMemo(() => {
    if (!width || !height) return [];
    // Jittered grid over the whole area — evenly spread, no empty square anywhere.
    const cols = Math.max(3, Math.round(Math.sqrt((count * width) / height)));
    const rows = Math.max(3, Math.ceil(count / cols));
    const cw = width / cols;
    const rh = height / rows;
    let seed = 11;
    const R = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const cols3 = pack ? [pack.acc, pack.acc2, pack.metal[1]] : ['#FDE68A', '#FFFFFF', '#F5C542'];
    const dark = pack ? pack.metal[4] : '#B45309';
    const mot = pack ? pack.mot : 'star';
    const body = Array.from({ length: GROUPS }, () => '');
    const pics: { x: number; y: number; s: number }[][] = Array.from({ length: GROUPS }, () => []);
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c + 0.2 + R() * 0.6) * cw;
        const y = (r + 0.2 + R() * 0.6) * rh;
        const size = (pack ? 7 : 5) + R() * (pack ? 5 : 5);
        const rr = 1.2 + R() * 1.6;
        body[i % GROUPS] += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(rr * 2.4).toFixed(1)}" fill="#FFFFFF" opacity="0.12"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${cols3[i % cols3.length]}" opacity="${(0.6 + R() * 0.4).toFixed(2)}"/>`;
        void mot; void dark;
        pics[i % GROUPS].push({ x, y, s: size * 2.6 });
        i++;
      }
    }
    return body.map((b, g) => ({ xml: `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${b}</svg>`, pics: pics[g] }));
  }, [pack, width, height, count]);

  const clocks = useRef(Array.from({ length: GROUPS }, () => new Animated.Value(0))).current;
  useEffect(() => {
    const loops = clocks.map((v, g) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(g * 420),
          Animated.timing(v, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [clocks]);

  const ultraSpots = useMemo(() => (ultraPic != null ? spreadPics(layers.map((l) => l.pics), 2.2) : []), [layers, ultraPic]);
  if (!layers.length) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {layers.map(({ xml, pics }, g) => (
        <Animated.View
          key={g}
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: clocks[g].interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
              transform: [
                { translateY: clocks[g].interpolate({ inputRange: [0, 1], outputRange: [g % 2 ? 6 : -6, g % 2 ? -6 : 6] }) },
                { scale: clocks[g].interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.02] }) },
              ],
            },
          ]}
        >
          {ultraPic != null ? (
            (ultraSpots[g] ?? []).map((p, k) => <Image key={k} source={ultraPic} style={{ position: 'absolute', left: p.x - p.s / 2, top: p.y - p.s / 2, width: p.s, height: p.s }} />)
          ) : (
            <SvgXml xml={xml} width={width} height={height} />
          )}
        </Animated.View>
      ))}
    </View>
  );
});
