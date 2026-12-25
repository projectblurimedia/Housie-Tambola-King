import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { Logo105 } from '@/components/HeaderLogo';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { APP_THEMES, FREE_THEMES, PACK_THEME_KEYS, PREMIUM_THEMES, type AppThemeKey } from '@/theme';
import { useLookAccess } from '@/services/lookAccess';
import { useIsRealAdmin } from '@/hooks/useIsAdmin';
import { LookGrid, LookTile, isUltraKey, type LookSection, type Tier } from './LookGrid';

const DOTS: [number, number, number][] = [[10, 14, 2.5], [28, 58, 2], [50, 10, 2], [68, 52, 2.5], [88, 20, 2], [40, 36, 1.5], [80, 70, 1.5]];

/** A small picture of the app in this theme: header sky with the logo, then the Create / Join cards. */
const ThemeArt = React.memo(function ThemeArt({ k, w, h }: { k: AppThemeKey; w: number; h: number }) {
  const th = APP_THEMES[k];
  const head = Math.round(h * 0.6);
  return (
    <View style={{ width: w, height: h }}>
      <LinearGradient colors={th.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: head, alignItems: 'center', justifyContent: 'center' }}>
        {DOTS.map(([x, y, s], i) => (
          <View key={i} style={[styles.star, { left: `${x}%`, top: `${y}%`, width: s, height: s }]} />
        ))}
        <Logo105 height={Math.round(head * 0.5)} />
        <LinearGradient colors={['rgba(253,230,138,0)', '#F5B700', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.goldLine} />
      </LinearGradient>
      <View style={[styles.page, { backgroundColor: th.hero[0] }]}>
        <LinearGradient colors={th.createCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mini}>
          <View style={styles.miniGloss} />
        </LinearGradient>
        <LinearGradient colors={th.joinCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mini}>
          <View style={styles.miniGloss} />
        </LinearGradient>
      </View>
    </View>
  );
});

/** Profile → App theme: Free, then Premium (owned), then Ultra premium (admin only). */
export function AppThemePicker() {
  const { t } = useTranslation();
  const { can } = useLookAccess();
  const realAdmin = useIsRealAdmin();
  const appTheme = useSettingsStore((s) => s.appTheme);
  const set = useSettingsStore((s) => s.set);
  const sections = useMemo<LookSection<AppThemeKey>[]>(() => {
    const packs = (PACK_THEME_KEYS as AppThemeKey[]).filter((k) => can('theme', k));
    return [
      { tier: 'free', items: [...FREE_THEMES] },
      { tier: 'premium', items: [...(PREMIUM_THEMES as readonly AppThemeKey[]).filter((k) => can('theme', k)), ...packs.filter((k) => !isUltraKey(k))] },
      { tier: 'ultra', items: realAdmin ? packs.filter((k) => isUltraKey(k)) : [] },
    ];
  }, [can, realAdmin]);
  const pick = useCallback(
    (k: AppThemeKey) => {
      playUiSound('tap');
      set({ appTheme: k });
    },
    [set],
  );
  const renderTile = useCallback(
    (k: AppThemeKey, tier: Tier, w: number, h: number) => (
      <LookTile width={w} picH={h} tier={tier} selected={appTheme === k} name={t(`appTheme.${k}`)} onPress={() => pick(k)}>
        <ThemeArt k={k} w={w} h={h} />
      </LookTile>
    ),
    [appTheme, pick, t],
  );
  return <LookGrid sections={sections} cols={2} picRatio={0.78} renderTile={renderTile} extraData={appTheme} emptyStore={sections[1].items.length === 0} />;
}

const styles = StyleSheet.create({
  star: { position: 'absolute', borderRadius: 2, backgroundColor: '#FFFFFF', opacity: 0.85 },
  goldLine: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1.5 },
  page: { flex: 1, flexDirection: 'row', gap: 6, padding: 7 },
  mini: { flex: 1, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  miniGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.18)' },
});
