import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const PIPS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [[0.28, 0.28], [0.72, 0.72]],
  3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
  6: [[0.28, 0.22], [0.72, 0.22], [0.28, 0.5], [0.72, 0.5], [0.28, 0.78], [0.72, 0.78]],
};

/**
 * The ultra pack die (approved Home Run boards): a dark rounded face with a rim in the pack colour and
 * the pack symbol as the pips. Same contract as Die3D: tumbles when rollKey changes (onStart first,
 * onLanded once it rests), spins while waiting for the server (rolling).
 */
export function UltraDie({ value, rollKey, rolling, size, sym, rim, faces, box = 1.6, onStart, onLanded }: {
  value: number; rollKey?: number; rolling: boolean; size: number; sym?: number; rim?: string; faces?: number[]; box?: number; onStart?: () => void; onLanded?: () => void;
}) {
  const spin = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const first = useRef(true);
  const [shown, setShown] = useState(value);
  const landed = useRef(onLanded);
  landed.current = onLanded;
  const started = useRef(onStart);
  started.current = onStart;

  // Waiting for the server: keep turning.
  useEffect(() => {
    if (!rolling) return;
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: true }));
    spin.setValue(0);
    loop.start();
    const id = setInterval(() => setShown(1 + Math.floor(Math.random() * 6)), 110);
    return () => {
      loop.stop();
      // Never left half-turned (it rested tilted when the spin stopped mid-way).
      spin.setValue(0);
      clearInterval(id);
    };
  }, [rolling, spin]);

  // A new roll: tumble, bounce, rest on the number.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      setShown(value);
      return;
    }
    if (rollKey === undefined) return;
    started.current?.();
    spin.setValue(0);
    hop.setValue(0);
    const id = setInterval(() => setShown(1 + Math.floor(Math.random() * 6)), 90);
    Animated.parallel([
      Animated.timing(spin, { toValue: 2, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(hop, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(hop, { toValue: 0, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(hop, { toValue: 0.35, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(hop, { toValue: 0, duration: 150, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    ]).start(() => {
      spin.setValue(0);
      clearInterval(id);
      setShown(value);
      landed.current?.();
    });
    const stopFaces = setTimeout(() => {
      clearInterval(id);
      setShown(value);
    }, 820);
    return () => {
      clearInterval(id);
      clearTimeout(stopFaces);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey]);

  useEffect(() => {
    if (!rolling) setShown(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // It always comes to rest straight (owner, 2026-12-23).
  const rot = spin.interpolate({ inputRange: [0, 1, 2], outputRange: ['0deg', '360deg', '720deg'], extrapolate: 'clamp' });
  const pip = size * 0.22;
  // The approved dice as pictures (faces 1–6, rendered from the approved design; shadow included).
  if (faces) {
    const side = size * box;
    return (
      <Animated.View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', transform: [{ translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.45] }) }, { rotate: rot }] }}>
        <Image source={faces[(shown >= 1 && shown <= 6 ? shown : 1) - 1]} resizeMode="contain" resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', width: side, height: side }} />
      </Animated.View>
    );
  }
  return (
    <Animated.View style={{ width: size, height: size, transform: [{ translateY: hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.45] }) }, { rotate: rot }] }}>
      <View style={{ position: 'absolute', left: 2, top: 4, width: size, height: size, borderRadius: size * 0.24, backgroundColor: 'rgba(0,0,0,0.45)' }} />
      {/* Polished metal rim (the pack colour, lit top-left), then the dark face — like the approved dice. */}
      <LinearGradient colors={['#FFF1B8', rim ?? '#D4A017', '#B8862A', rim ?? '#D4A017']} locations={[0, 0.4, 0.75, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size * 0.2, padding: Math.max(1.6, size * 0.035) }}>
        <LinearGradient colors={['#2E0D1A', '#1C0810', '#12050A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: size * 0.17, overflow: 'hidden' }}>
          <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: size * 0.42 }} />
          {(PIPS[shown] ?? PIPS[1]).map(([x, y], i) => (
            <Image key={i} source={sym!} resizeMode="contain" resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', left: x * (size - 5) - pip / 2, top: y * (size - 5) - pip / 2, width: pip, height: pip }} />
          ))}
        </LinearGradient>
      </LinearGradient>
    </Animated.View>
  );
}
