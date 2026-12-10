import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, G, Line, LinearGradient as SvgGradient, Rect, Stop } from 'react-native-svg';
import { T } from '@/components/ui';
import { fonts } from '@/theme';
import { CHAMMA_LOOKS, PREMIUM_CHAMMA_FROM } from './chammaLooks';

/**
 * A row of board-look tiles (free first, premium ones with a diamond). Used for the premium board
 * looks of the party games (admin preview for now).
 */
export function LookPicker({
  count,
  premiumFrom,
  value,
  onChange,
  name,
  renderPreview,
}: {
  count: number;
  premiumFrom: number;
  value: number;
  onChange: (i: number) => void;
  name: (i: number) => string;
  renderPreview: (i: number) => React.ReactNode;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4, paddingRight: 8 }}>
      {Array.from({ length: count }, (_, i) => {
        const active = value === i;
        return (
          <Pressable key={i} onPress={() => onChange(i)} style={({ pressed }) => [styles.tile, pressed && { transform: [{ scale: 0.96 }] }]} accessibilityRole="radio" accessibilityState={{ selected: active }}>
            <LinearGradient colors={active ? ['#FFF1A8', '#F5B700', '#B87400'] : ['transparent', 'transparent']} style={styles.ring}>
              <View style={styles.inner}>{renderPreview(i)}</View>
              {i >= premiumFrom ? (
                <View style={styles.gem}>
                  <Ionicons name="diamond" size={10} color="#3B1D00" />
                </View>
              ) : null}
              {active ? (
                <View style={styles.tick}>
                  <Ionicons name="checkmark" size={12} color="#fff" />
                </View>
              ) : null}
            </LinearGradient>
            <T variant="tiny" style={{ fontFamily: active ? fonts.bold : fonts.medium, textAlign: 'center' }} numberOfLines={1}>
              {name(i)}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** A small Ashta Chamma board in the given look (squares, safe squares with crosses, home glow). */
export const ChammaLookThumb = React.memo(function ChammaLookThumb({ index, size = 78 }: { index: number; size?: number }) {
  const l = CHAMMA_LOOKS[index];
  const cell = size / 5;
  const safe = new Set([2, 10, 14, 22, 12, 6, 8, 16, 18]);
  return (
    <Svg width={size} height={size}>
      <Defs>
        <SvgGradient id={`s${index}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={l.sq[0]} />
          <Stop offset="1" stopColor={l.sq[1]} />
        </SvgGradient>
        <SvgGradient id={`f${index}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={l.safe[0]} />
          <Stop offset="1" stopColor={l.safe[1]} />
        </SvgGradient>
      </Defs>
      <Rect x={0} y={0} width={size} height={size} rx={6} fill={l.bg} stroke={l.border} strokeWidth={1.5} />
      {Array.from({ length: 25 }, (_, i) => {
        const x = (i % 5) * cell;
        const y = Math.floor(i / 5) * cell;
        const isSafe = safe.has(i);
        return (
          <G key={i}>
            <Rect x={x + 1.5} y={y + 1.5} width={cell - 3} height={cell - 3} rx={2} fill={i === 12 ? l.home[0] : isSafe ? `url(#f${index})` : `url(#s${index})`} />
            {isSafe && i !== 12 ? (
              <G>
                <Line x1={x + 3} y1={y + 3} x2={x + cell - 3} y2={y + cell - 3} stroke={l.x} strokeWidth={1.1} />
                <Line x1={x + cell - 3} y1={y + 3} x2={x + 3} y2={y + cell - 3} stroke={l.x} strokeWidth={1.1} />
              </G>
            ) : null}
          </G>
        );
      })}
    </Svg>
  );
});

export { PREMIUM_CHAMMA_FROM };

const styles = StyleSheet.create({
  tile: { width: 92, alignItems: 'center', gap: 4 },
  ring: { padding: 3, borderRadius: 12 },
  inner: { borderRadius: 9, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', width: 84, height: 84 },
  gem: { position: 'absolute', left: 6, top: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  tick: { position: 'absolute', right: 4, top: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFFFFF' },
});
