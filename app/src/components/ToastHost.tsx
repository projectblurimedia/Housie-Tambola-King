import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useToastStore } from '@/state/toastStore';
import { fonts, heroGradient } from '@/theme';

/** Each kind: glossy icon disc colours, edge / timer colour, icon. */
const VARIANTS = {
  success: { disc: ['#6EE7B7', '#059669'], edge: '#34D399', icon: 'checkmark' },
  error: { disc: ['#FCA5A5', '#DC2626'], edge: '#F87171', icon: 'close' },
  info: { disc: ['#C4B5FD', '#6D28D9'], edge: '#A5B4FC', icon: 'information' },
  prize: { disc: ['#FFF6C8', '#F5B700', '#B87400'], edge: '#FDE68A', icon: 'trophy' },
} as const;

/**
 * Single app-wide toast (owner, 2026-12-13 redesign): a dark glass card in the app theme's header
 * colours with a fine edge in the toast's colour, a glossy icon disc, title + message, and a thin
 * timer line running out along the bottom. Drops in with a little spring; tap or swipe up to close.
 * All motion on the native driver.
 */
export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
  const hide = useToastStore((s) => s.hide);
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(-160)).current;
  const scale = useRef(new Animated.Value(0.92)).current;
  const timer = useRef(new Animated.Value(1)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const dragX = useRef(new Animated.Value(0)).current;

  const close = useMemo(
    () => () => {
      Animated.parallel([
        Animated.timing(y, { toValue: -160, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 0.94, duration: 220, useNativeDriver: true }),
      ]).start(() => hide());
    },
    [y, scale, hide],
  );

  const pan = useMemo(
    () =>
      // Swipe up, left or right to close (the move wins over the card's tap once the finger travels).
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 || Math.abs(g.dx) > 6,
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dy) > 8 || Math.abs(g.dx) > 8,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          if (Math.abs(g.dx) > Math.abs(g.dy)) {
            dragX.setValue(g.dx);
            drag.setValue(0);
          } else {
            drag.setValue(Math.min(0, g.dy));
            dragX.setValue(0);
          }
        },
        onPanResponderRelease: (_, g) => {
          const side = Math.abs(g.dx) > Math.abs(g.dy);
          if (side && (Math.abs(g.dx) > 70 || Math.abs(g.vx) > 0.6)) {
            Animated.timing(dragX, { toValue: g.dx > 0 ? 520 : -520, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => hide());
            return;
          }
          if (!side && (g.dy < -24 || g.vy < -0.6)) close();
          Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
          Animated.spring(dragX, { toValue: 0, useNativeDriver: true }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
          Animated.spring(dragX, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [drag, dragX, close, hide],
  );

  useEffect(() => {
    if (!toast) return;
    const ms = toast.variant === 'error' ? 3800 : 2800;
    y.setValue(-160);
    scale.setValue(0.92);
    timer.setValue(1);
    drag.setValue(0);
    dragX.setValue(0);
    Animated.parallel([
      Animated.spring(y, { toValue: 0, useNativeDriver: true, friction: 8, tension: 70 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6 }),
      Animated.timing(timer, { toValue: 0, duration: ms, easing: Easing.linear, useNativeDriver: true }),
    ]).start();
    const t = setTimeout(close, ms);
    return () => clearTimeout(t);
  }, [toast, y, scale, timer, drag, dragX, close]);

  if (!toast) return null;
  const v = VARIANTS[toast.variant];
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.wrap, { top: insets.top + 8, transform: [{ translateY: Animated.add(y, drag) }, { translateX: dragX }, { scale }], opacity: dragX.interpolate({ inputRange: [-300, 0, 300], outputRange: [0.2, 1, 0.2], extrapolate: 'clamp' }) }]}
      {...pan.panHandlers}
    >
      <Pressable onPress={close} style={[styles.card, { borderColor: v.edge + 'AA' }]}>
        <LinearGradient colors={[heroGradient[0], heroGradient[1], heroGradient[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* glass sheen on the top half */}
        <LinearGradient colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={v.disc as unknown as [string, string, ...string[]]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.disc}>
          <Ionicons name={v.icon} size={18} color={toast.variant === 'prize' ? '#3B1D00' : '#fff'} />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, toast.variant === 'prize' && { color: '#FDE68A' }]} numberOfLines={2} allowFontScaling={false}>
            {toast.title}
          </Text>
          {toast.message ? (
            <Text style={styles.message} numberOfLines={2} allowFontScaling={false}>
              {toast.message}
            </Text>
          ) : null}
        </View>
        <Animated.View style={[styles.timer, { backgroundColor: v.edge, transform: [{ scaleX: timer }] }]} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 14, right: 14, zIndex: 1000, elevation: 1000 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 16,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  disc: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' },
  title: { color: '#fff', fontFamily: fonts.bold, fontSize: 14, lineHeight: 19 },
  message: { color: 'rgba(255,255,255,0.78)', fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17, marginTop: 1 },
  // timer line: full width, closes in toward the middle as the toast runs out
  timer: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2.5, opacity: 0.9 },
});
