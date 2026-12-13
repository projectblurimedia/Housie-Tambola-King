import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import { CoinIcon } from '@/components/CoinIcon';
import { finishFlight, useCoinFly, type CoinFlight } from '@/state/coinFlyStore';
import { playGameSound } from '@/services/sounds';

const COINS = 10;
const SIZE = 22;

/**
 * Earned coins fly to the Home header coin pill (owner, 2026-12-13): ten coins burst out of the
 * tap point, arc up to the pill one after another (short, under a second), then the pill beats
 * and counts up. A coin sound plays as they leave. Native driver only.
 */
export function CoinFlyHost() {
  const flights = useCoinFly((s) => s.flights);
  if (!flights.length) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {flights.map((f) => (
        <Flight key={f.id} f={f} />
      ))}
    </View>
  );
}

function Flight({ f }: { f: CoinFlight }) {
  const { width } = useWindowDimensions();
  const target = useCoinFly.getState().target ?? { x: width - 34, y: 60 };
  const anims = useRef(Array.from({ length: COINS }, () => new Animated.Value(0))).current;
  // Each coin: a little burst offset, then an arc to the pill.
  const paths = useMemo(
    () =>
      anims.map((_, i) => {
        const a = (i / COINS) * Math.PI * 2;
        const r = 26 + (i % 3) * 10;
        return { bx: Math.cos(a) * r, by: Math.sin(a) * r - 10 };
      }),
    [anims],
  );

  useEffect(() => {
    playGameSound('bizCoins');
    Animated.stagger(
      45,
      anims.map((v) => Animated.timing(v, { toValue: 1, duration: 720, easing: Easing.inOut(Easing.cubic), useNativeDriver: true })),
    ).start(() => finishFlight(f.id, f.total, f.amount));
  }, [anims, f.id, f.total, f.amount]);

  return (
    <>
      {anims.map((v, i) => {
        const { bx, by } = paths[i];
        const dx = target.x - f.from.x;
        const dy = target.y - f.from.y;
        const tx = v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, bx, dx] });
        const ty = v.interpolate({ inputRange: [0, 0.25, 0.6, 1], outputRange: [0, by, by + (dy - by) * 0.45 - 40, dy] });
        const scale = v.interpolate({ inputRange: [0, 0.2, 0.85, 1], outputRange: [0.3, 1.15, 0.9, 0.5] });
        const opacity = v.interpolate({ inputRange: [0, 0.08, 0.9, 1], outputRange: [0, 1, 1, 0] });
        const rotate = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${i % 2 ? 300 : -300}deg`] });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: f.from.x - SIZE / 2,
              top: f.from.y - SIZE / 2,
              opacity,
              transform: [{ translateX: tx }, { translateY: ty }, { scale }, { rotate }],
            }}
          >
            <CoinIcon size={SIZE} />
          </Animated.View>
        );
      })}
    </>
  );
}
