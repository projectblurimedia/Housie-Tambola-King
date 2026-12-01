import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { Logo105 } from '@/components/HeaderLogo';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { APP_THEMES, fonts, spacing, type AppThemeKey } from '@/theme';

const ORDER: AppThemeKey[] = ['velvet', 'mystic', 'amethyst', 'cosmicRose', 'blackAmethyst'];
const DOTS: [number, number][] = [[12, 20], [30, 70], [52, 16], [70, 64], [86, 26], [44, 44]];

/** Profile → App theme: the owner's five themes as mini headers; tap one to switch the whole app. */
export function AppThemePicker() {
  const { t } = useTranslation();
  const appTheme = useSettingsStore((s) => s.appTheme);
  const set = useSettingsStore((s) => s.set);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.xs }}>
      {ORDER.map((key) => {
        const th = APP_THEMES[key];
        const on = appTheme === key;
        return (
          <Pressable
            key={key}
            onPress={() => {
              playUiSound('tap');
              set({ appTheme: key });
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t(`appTheme.${key}`)}
            style={({ pressed }) => [pressed && { transform: [{ scale: 0.96 }] }]}
          >
            <LinearGradient colors={on ? ['#FFF1A8', '#F5B700', '#B87400'] : ['rgba(0,0,0,0)', 'rgba(0,0,0,0)']} style={styles.ring}>
              <LinearGradient colors={th.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
                {th.aurora ? <View style={[styles.blob, { backgroundColor: th.aurora[0], left: -10, top: -14 }]} /> : null}
                {th.aurora ? <View style={[styles.blob, { backgroundColor: th.aurora[1], right: -12, bottom: -16 }]} /> : null}
                {DOTS.map(([x, y], i) => (
                  <View key={i} style={[styles.star, { left: `${x}%`, top: `${y}%` }]} />
                ))}
                <Logo105 height={46} />
                {th.goldLine ? <LinearGradient colors={['rgba(253,230,138,0)', '#FDE68A', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gold} /> : null}
                {on ? (
                  <View style={styles.tick}>
                    <Ionicons name="checkmark" size={13} color="#3B1D00" />
                  </View>
                ) : null}
              </LinearGradient>
            </LinearGradient>
            <T style={[styles.name, on && { fontFamily: fonts.bold }]} numberOfLines={1}>
              {t(`appTheme.${key}`)}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  ring: { borderRadius: 18, padding: 2.5 },
  card: { width: 128, height: 82, borderRadius: 16, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  blob: { position: 'absolute', width: 70, height: 70, borderRadius: 35, opacity: 0.35 },
  star: { position: 'absolute', width: 2.5, height: 2.5, borderRadius: 2, backgroundColor: '#FFFFFF', opacity: 0.85 },
  gold: { position: 'absolute', left: 14, right: 14, bottom: 0, height: 2 },
  tick: { position: 'absolute', right: 6, top: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  name: { textAlign: 'center', marginTop: 6, fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 16 },
});
