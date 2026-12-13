import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { useSettingsStore } from '@/state/settingsStore';
import { fonts, heroGradient } from '@/theme';

/** Our level: grows with games played and prizes won (prizes count 3×). */
export function playerLevel(gamesPlayed: number, prizesWon: number): number {
  return 1 + Math.floor(Math.sqrt(Math.max(0, gamesPlayed) + 3 * Math.max(0, prizesWon)));
}

/**
 * "Welcome back, Name · Level N" on app start (owner, 2026-12-13), like Play Games' banner in other
 * games: a small dark glass pill slides down from the top, stays ~2.6 s and slides away by itself.
 * Shown when Play Games did not greet the player itself (not connected / not in this build).
 */
export function WelcomeBanner({ onDone }: { onDone: () => void }) {
  const me = useSettingsStore((s) => s.lastMe);
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const y = useRef(new Animated.Value(-120)).current;
  useEffect(() => {
    if (!me) {
      onDone();
      return;
    }
    const anim = Animated.sequence([
      Animated.spring(y, { toValue: 0, useNativeDriver: true, friction: 8, tension: 60 }),
      Animated.delay(2600),
      Animated.timing(y, { toValue: -120, duration: 320, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
    ]);
    anim.start(() => onDone());
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!me) return null;
  const level = playerLevel(me.gamesPlayed, me.prizesWon);
  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { top: insets.top + 8, transform: [{ translateY: y }] }]}>
      <LinearGradient colors={[heroGradient[0], heroGradient[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pill}>
        <Avatar avatarKey={me.avatarKey} size={36} />
        <View style={{ flexShrink: 1 }}>
          <T variant="small" numberOfLines={1} style={styles.name}>
            {t('welcome.back', { name: me.displayName })}
          </T>
          <T variant="tiny" style={styles.level}>
            {t('welcome.level', { level })}
          </T>
        </View>
        <View style={styles.badge}>
          <T variant="small" style={styles.badgeText}>
            {level}
          </T>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 50, elevation: 50 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 6,
    paddingRight: 8,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(253,230,138,0.55)',
    maxWidth: '86%',
  },
  name: { color: '#FFFFFF', fontFamily: fonts.semibold },
  level: { color: '#FDE68A' },
  badge: { minWidth: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5B700', paddingHorizontal: 6 },
  badgeText: { color: '#3B2300', fontFamily: fonts.bold, includeFontPadding: false },
});
