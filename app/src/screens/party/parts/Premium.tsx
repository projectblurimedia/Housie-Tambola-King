import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { PartyKind } from '@/services/partyService';
import { darkColors, heroGradient, type ThemeColors } from '@/theme/colors';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** Each party game's emblem + accent. Every party game wears the app theme's own gradient (owner, 2026-12-28),
 * so `colors` reads the live theme header colours each time it is used. */
const LOOK_BASE: Record<PartyKind, { emoji: string; accent: string }> = {
  spy: { emoji: '🕵️', accent: '#FDE68A' },
  show: { emoji: '🃏', accent: '#FDE68A' },
  ludo: { emoji: '🎲', accent: '#FDE68A' },
  rush: { emoji: '🃏', accent: '#FDE68A' },
  draw: { emoji: '🎨', accent: '#FDE68A' },
  biz: { emoji: '🏦', accent: '#FDE68A' },
};
const themeLook = (k: PartyKind) => ({
  ...LOOK_BASE[k],
  get colors(): [string, string] { return [heroGradient[1], heroGradient[2]]; },
});
export const PARTY_LOOK: Record<PartyKind, { emoji: string; colors: [string, string]; accent: string }> = {
  spy: themeLook('spy'), show: themeLook('show'), ludo: themeLook('ludo'), rush: themeLook('rush'), draw: themeLook('draw'), biz: themeLook('biz'),
};

/** Each game's jewel halo behind its picture (owner, 2026-12-31: premium party cards). */
export const GAME_HALO: Record<PartyKind, string> = { spy: '#FF4D6D', show: '#B57BFF', ludo: '#FFD54A', rush: '#4FA3FF', draw: '#FF7AB6', biz: '#3EE08F' };

export const GOLD_EDGE = ['#FFF1A8', '#D4A017', '#8A6100', '#F5D06F'] as const;
export const GOLD_FILL = ['#FFF1A8', '#F5B700', '#B87400'] as const;

/** A thin metallic gold edge around anything (the "premium" frame used across party games). */
export function GoldFrame({
  radius = 22,
  width = 1.5,
  style,
  innerStyle,
  colors,
  children,
}: {
  radius?: number;
  width?: number;
  style?: StyleProp<ViewStyle>;
  innerStyle?: StyleProp<ViewStyle>;
  /** Inner gradient (defaults to a deep purple). */
  colors?: readonly [string, string, ...string[]];
  children: React.ReactNode;
}) {
  return (
    <LinearGradient colors={GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: radius, padding: width }, style]}>
      <LinearGradient
        colors={colors ?? ['#140A24', '#2E1065', '#4C1D95']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[{ borderRadius: radius - width, overflow: 'hidden' }, innerStyle]}
      >
        {/* A soft diagonal sheen across the top-left. */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.6, y: 0.6 }}
          style={StyleSheet.absoluteFill}
        />
        {children}
      </LinearGradient>
    </LinearGradient>
  );
}

/** A round emblem: gold ring, dark glass centre, the emoji gently floating. */
export function Medallion({ emoji, size = 56, float = true }: { emoji: string; size?: number; float?: boolean }) {
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!float) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob, float]);
  return (
    <LinearGradient colors={GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, padding: 2 }}>
      <View style={[styles.medInner, { borderRadius: size / 2 }]}>
        <Animated.Text
          maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
          style={{
            fontSize: size * 0.5,
            lineHeight: size * 0.64,
            transform: [
              { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [1.5, -1.5] }) },
              { rotate: bob.interpolate({ inputRange: [0, 1], outputRange: ['-5deg', '5deg'] }) },
            ],
          }}
        >
          {emoji}
        </Animated.Text>
      </View>
    </LinearGradient>
  );
}

/** A light sweep that glides across its parent every few seconds (for gold buttons). */
/** The glowing gold edge behind a name card whose turn it is (the Find the Spy look): lies just outside the card. */
export function TurnGlow({ radius = 18.5 }: { radius?: number }) {
  return <LinearGradient pointerEvents="none" colors={['#FFF7CC', '#F5B700', '#B87400', '#FFE27A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.turnGlow, { borderRadius: radius }]} />;
}

export function ShineSweep({ width = 320, every = 2600 }: { width?: number; every?: number }) {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(x, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.delay(every),
        Animated.timing(x, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [x, every]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.sweep,
        { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-80, width] }) }, { skewX: '-20deg' }] },
      ]}
    >
      <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  turnGlow: { position: 'absolute', left: -2.5, top: -2.5, right: -2.5, bottom: -2.5, shadowColor: '#F5B700', shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  medInner: { flex: 1, backgroundColor: 'rgba(10,5,20,0.55)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  sweep: { position: 'absolute', top: 0, bottom: 0, width: 60 },
});

/**
 * Each party game's whole-screen palette (background, cards, text, borders) in its own colours,
 * used through ThemeOverride so pages, cards and pop-ups all match the header.
 */
const partyPalette = (bg: string, surface: string, surfaceAlt: string, border: string, primary: string): ThemeColors => ({
  ...darkColors,
  primary,
  // Icons and text in the game's own colour (pull-to-refresh arrow / spinner / tick, links …).
  primaryText: primary,
  goldDark: '#FCD34D',
  background: bg,
  surface,
  surfaceAlt,
  border,
  text: '#FFF8F0',
  textMuted: 'rgba(255,248,240,0.68)',
  overlay: 'rgba(0,0,0,0.65)',
});
// Every party game uses the app theme's own palette and page colours (owner, 2026-12-28).
let palKey = '';
let palCache: ThemeColors = darkColors;
// one palette object per theme, so ThemeOverride does not hand out a new object (and re-render) every time
const themePalette = (): ThemeColors => {
  const p = darkColors.primaryText ?? darkColors.primary;
  const key = [darkColors.background, darkColors.surface, darkColors.surfaceAlt, darkColors.border, p].join('|');
  if (key !== palKey) { palKey = key; palCache = partyPalette(darkColors.background, darkColors.surface, darkColors.surfaceAlt, darkColors.border, p); }
  return palCache;
};
const themePart = () => ({
  get palette(): ThemeColors { return themePalette(); },
  get page(): [string, string] { return [heroGradient[1], heroGradient[0]]; },
});
export const PARTY_THEME: Record<PartyKind, { palette: ThemeColors; page: [string, string] }> = {
  spy: themePart(), show: themePart(), ludo: themePart(), rush: themePart(), draw: themePart(), biz: themePart(),
};
