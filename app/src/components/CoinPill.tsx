import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CoinIcon } from '@/components/CoinIcon';
import { T } from '@/components/ui';
import { fonts } from '@/theme';
import { setCoinTarget, useCoinFly } from '@/state/coinFlyStore';

/**
 * Home header play-coins pill. Flying coins aim at it (it reports its centre); when they land it
 * beats like a heart (two quick pulses) and the number counts up to the new balance (~0.6 s).
 */
export function CoinPill({ coins, onPress, label }: { coins: number; onPress: () => void; label: string }) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const beat = useRef(new Animated.Value(1)).current;
  const plus = useRef(new Animated.Value(0)).current;
  const [plusN, setPlusN] = useState(0);
  const [shown, setShown] = useState(coins);
  const landed = useCoinFly((s) => s.landed);
  const flying = useCoinFly((s) => s.flights.length > 0);
  const countTo = useRef<number | null>(null);

  // A plain balance change (not from flying coins) shows at once.
  useEffect(() => {
    if (!flying && countTo.current === null) setShown(coins);
  }, [coins, flying]);

  useEffect(() => {
    if (!landed) return;
    const from = shown;
    const to = Math.max(landed.total, coins);
    countTo.current = to;
    setPlusN(landed.amount);
    plus.setValue(0);
    Animated.timing(plus, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    Animated.sequence([
      Animated.timing(beat, { toValue: 1.32, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(beat, { toValue: 0.94, duration: 110, useNativeDriver: true }),
      Animated.timing(beat, { toValue: 1.2, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(beat, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    const start = Date.now();
    const ms = 600;
    let raf = 0;
    const step = () => {
      const k = Math.min(1, (Date.now() - start) / ms);
      setShown(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
      else countTo.current = null;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landed?.n]);

  const report = () => ref.current?.measureInWindow((x: number, y: number, w: number, h: number) => (w ? setCoinTarget({ x: x + 14, y: y + h / 2 }) : undefined));

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ marginTop: -8 }, pressed && { opacity: 0.8 }]} accessibilityLabel={label}>
      <Animated.View style={{ transform: [{ scale: beat }] }}>
        <View ref={ref} onLayout={() => setTimeout(report, 400)}>
        <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.edge}>
          <View style={styles.chip}>
            <CoinIcon size={15} />
            <T variant="tiny" color="#FFF8D6" maxFontSizeMultiplier={1} numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 11, lineHeight: 14 }}>
              {compactCoins(shown)}
            </T>
          </View>
        </LinearGradient>
        </View>
      </Animated.View>
      {/* "+50" rising out of the pill and fading */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.plus,
          {
            opacity: plus.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }),
            transform: [{ translateY: plus.interpolate({ inputRange: [0, 1], outputRange: [0, 26] }) }, { scale: plus.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.6, 1.15, 1] }) }],
          },
        ]}
      >
        <T style={styles.plusText} maxFontSizeMultiplier={1}>
          +{plusN}
        </T>
      </Animated.View>
    </Pressable>
  );
}

/** Short balance for the small pill: 1,250 → 1.2K, 25,000 → 25K, 1,500,000 → 1.5M. */
export function compactCoins(n: number): string {
  const v = Number(n) || 0;
  if (v >= 1e6) return `${Math.floor(v / 1e5) / 10}M`;
  if (v >= 1e4) return `${Math.floor(v / 1e3)}K`;
  if (v >= 1e3) return `${Math.floor(v / 100) / 10}K`;
  return String(Math.floor(v));
}

const styles = StyleSheet.create({
  edge: { borderRadius: 999, padding: 1.5 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 999, paddingLeft: 1.5, paddingRight: 6, paddingVertical: 1.5, backgroundColor: '#0B1026' },
  plus: { position: 'absolute', top: 14, right: 0, left: -20, alignItems: 'flex-end' },
  plusText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FDE68A', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
});
