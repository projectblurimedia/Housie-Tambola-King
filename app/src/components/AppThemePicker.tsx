import React from 'react';
import { useReveal } from '@/hooks/useReveal';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { Logo105 } from '@/components/HeaderLogo';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { APP_THEMES, FREE_THEMES, PACK_THEME_KEYS, PREMIUM_THEMES, fonts, spacing, type AppThemeKey } from '@/theme';
import { useLookAccess } from '@/services/lookAccess';
import { StoreLink } from './StoreLink';
import { PremiumLabel } from './PremiumLabel';

const DOTS: [number, number][] = [[12, 20], [30, 70], [52, 16], [70, 64], [86, 26], [44, 44]];

/** Profile → App theme: the free themes, then the premium ones this account owns (Store for more). */
export function AppThemePicker() {
  const { can } = useLookAccess();
  const packs = (PACK_THEME_KEYS as AppThemeKey[]).filter((k) => can('theme', k));
  const singles = ([...PREMIUM_THEMES] as AppThemeKey[]).filter((k) => can('theme', k));
  return (
    <View style={{ gap: spacing.md }}>
      <ThemeRow keys={[...FREE_THEMES]} />
      {packs.length || singles.length ? <PremiumLabel /> : null}
      {packs.length ? <ThemeRow keys={packs} premium /> : null}
      {singles.length ? <ThemeRow keys={singles} premium /> : null}
      <StoreLink empty={!packs.length && !singles.length} />
    </View>
  );
}

function ThemeRow({ keys, premium }: { keys: AppThemeKey[]; premium?: boolean }) {
  const { t } = useTranslation();
  const appTheme = useSettingsStore((s) => s.appTheme);
  const set = useSettingsStore((s) => s.set);
  const revealed = useReveal(keys.length, true, 40);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.xs }}>
      {keys.slice(0, revealed).map((key) => {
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
                {DOTS.map(([x, y], i) => (
                  <View key={i} style={[styles.star, { left: `${x}%`, top: `${y}%` }]} />
                ))}
                <Logo105 height={46} />
                {premium ? (
                  <View style={styles.crown}>
                    <Ionicons name="diamond" size={10} color="#3B1D00" />
                  </View>
                ) : null}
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
  crown: { position: 'absolute', left: 6, top: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  tick: { position: 'absolute', right: 6, top: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  name: { textAlign: 'center', marginTop: 6, fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 16 },
});
