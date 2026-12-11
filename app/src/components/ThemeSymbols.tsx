import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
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
export const ThemeSymbols = memo(function ThemeSymbols({ width, height, count = 30 }: { width: number; height: number; count?: number }) {
  const appTheme = useSettingsStore((st) => st.appTheme);
  const pack = useMemo(() => THEME_PACKS.find((p) => `pk_${p.id}` === appTheme) ?? null, [appTheme]);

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
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c + 0.2 + R() * 0.6) * cw;
        const y = (r + 0.2 + R() * 0.6) * rh;
        const size = (pack ? 7 : 5) + R() * (pack ? 5 : 5);
        body[i % GROUPS] += motif(mot, x, y, size, cols3[i % cols3.length], dark, 0.5 + R() * 0.4);
        i++;
      }
    }
    return body.map((b) => `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${b}</svg>`);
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

  if (!layers.length) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {layers.map((xml, g) => (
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
          <SvgXml xml={xml} width={width} height={height} />
        </Animated.View>
      ))}
    </View>
  );
});
