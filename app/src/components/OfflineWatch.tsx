import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, AppState, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/constants/config';
import { playUiSound } from '@/services/sounds';
import { fonts, useThemeColors } from '@/theme';

/** Can we reach our server? (No network module in the current build: a quick ping with a timeout.) */
async function online(): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    // A fresh answer every time (no cache), on a new connection (old ones can be dead after the network changed).
    const res = await fetch(`${SUPABASE_URL}/auth/v1/health?t=${Date.now()}`, {
      headers: { apikey: SUPABASE_ANON_KEY, "Cache-Control": "no-cache", Connection: "close" },
      cache: "no-store",
      signal: ctrl.signal,
    });
    return res.status > 0;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * No internet (owner, 2026-11-30): instead of a game that will not open, a window says so — the
 * error sound, a shaking card, a pulsing "no signal" icon, what to check, and Try again. It checks
 * by itself every few seconds and closes (refreshing everything) as soon as the internet is back.
 */
export function OfflineWatch() {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const [offline, setOffline] = useState(false);
  const [checking, setChecking] = useState(false);
  const wasOffline = useRef(false);
  const shake = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  const nudge = useCallback(() => {
    playUiSound('error');
    shake.setValue(0);
    Animated.sequence(
      [1, -1, 0.7, -0.7, 0.35, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 60, easing: Easing.linear, useNativeDriver: true })),
    ).start();
  }, [shake]);

  const check = useCallback(
    async (byHand = false) => {
      if (byHand) setChecking(true);
      const ok = await online();
      if (byHand) setChecking(false);
      if (ok) {
        if (wasOffline.current) qc.invalidateQueries(); // back online: fetch everything fresh
        wasOffline.current = false;
        setOffline(false);
      } else {
        if (!wasOffline.current || byHand) nudge();
        wasOffline.current = true;
        setOffline(true);
      }
    },
    [nudge, qc],
  );

  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => sub.remove();
  }, [check]);
  // Owner (2026-12-01): the window stayed open after the internet came back until Try again.
  // Checks now run one after another (the next starts when the last has finished, so a hung
  // request can't stall them): every 2.5 s while offline, every 20 s otherwise.
  const offlineRef = useRef(offline);
  offlineRef.current = offline;
  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const next = () => {
      timer = setTimeout(async () => {
        if (stop) return;
        await check();
        if (!stop) next();
      }, offlineRef.current ? 2500 : 20000);
    };
    next();
    return () => {
      stop = true;
      if (timer) clearTimeout(timer);
    };
  }, [check, offline]);

  useEffect(() => {
    if (!offline) return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }).start();
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    pulse.setValue(0);
    loop.start();
    return () => loop.stop();
  }, [offline, pop, pulse]);

  if (!offline) return null;
  const ring = (delay: number) => {
    const p = pulse.interpolate({ inputRange: [0, 1], outputRange: [delay, 1 + delay] });
    const v = Animated.modulo(p, 1);
    return (
      <Animated.View
        style={[
          styles.ring,
          { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.1] }) }] },
        ]}
      />
    );
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => undefined} statusBarTranslucent>
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            { backgroundColor: colors.surface },
            {
              opacity: pop,
              transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }, { translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-10, 10] }) }],
            },
          ]}
        >
          <View style={styles.iconWrap}>
            {ring(0)}
            {ring(0.5)}
            <LinearGradient colors={['#F87171', '#B91C1C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
              <Ionicons name="cloud-offline" size={34} color="#fff" />
            </LinearGradient>
          </View>
          <Text style={[styles.title, { color: colors.text }]}>{t('offline.title')}</Text>
          <Text style={[styles.message, { color: colors.textMuted }]}>{t('offline.message')}</Text>
          <View style={[styles.tips, { backgroundColor: colors.surfaceAlt }]}>
            {(['tip1', 'tip2', 'tip3'] as const).map((k, i) => (
              <View key={k} style={styles.tip}>
                <Ionicons name={(['wifi', 'airplane', 'refresh'] as const)[i]} size={16} color={colors.primaryText ?? colors.primary} />
                <Text style={[styles.tipText, { color: colors.text }]}>{t(`offline.${k}`)}</Text>
              </View>
            ))}
          </View>
          <Pressable onPress={() => check(true)} disabled={checking} style={({ pressed }) => [{ alignSelf: 'stretch', opacity: pressed ? 0.85 : 1 }]}>
            <LinearGradient colors={['#F59E0B', '#EA580C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.button}>
              {checking ? <ActivityIndicator color="#fff" /> : <Ionicons name="refresh" size={18} color="#fff" />}
              <Text style={styles.buttonText}>{checking ? t('offline.checking') : t('offline.retry')}</Text>
            </LinearGradient>
          </Pressable>
          <Text style={[styles.foot, { color: colors.textMuted }]}>{t('offline.auto')}</Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(8,6,20,0.72)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 380, borderRadius: 26, padding: 22, alignItems: 'center', gap: 12 },
  iconWrap: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  ring: { position: 'absolute', width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: '#F87171' },
  icon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.display, fontSize: 21, lineHeight: 28, textAlign: 'center' },
  message: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  tips: { alignSelf: 'stretch', borderRadius: 16, padding: 12, gap: 10 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tipText: { fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 18, flex: 1 },
  button: { height: 52, borderRadius: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: '#fff' },
  foot: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, textAlign: 'center' },
});
