import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { THEME_PACKS } from '@/theme/themePacks';
import { motif } from '@/theme/packArt';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { mixHex } from '@/theme/colors';
import { useTranslation } from 'react-i18next';
import { Logo105 } from '@/components/HeaderLogo';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { APP_THEMES, FREE_THEMES, PACK_THEME_KEYS, PREMIUM_THEMES, type AppThemeKey } from '@/theme';
import { useLookAccess } from '@/services/lookAccess';
import { useIsRealAdmin } from '@/hooks/useIsAdmin';
import { LookGrid, LookTile, isUltraKey, type LookSection, type Tier } from './LookGrid';

/** The theme's own symbol (a pack's motif, an ultra pack's approved symbol, else a crown / star). */
const symbolXml = new Map<string, string>();
const ThemeSymbol = React.memo(function ThemeSymbol({ k, size }: { k: AppThemeKey; size: number }) {
  const p = THEME_PACKS.find((x) => `pk_${x.id}` === k);
  if (p?.ultra != null) return <Image source={ULTRA_ART[p.ultra].strike} style={{ width: size, height: size }} resizeMode="contain" resizeMethod="scale" fadeDuration={0} />;
  if (p) {
    let xml = symbolXml.get(k);
    if (!xml) {
      xml = `<svg viewBox="0 0 24 24">${motif(p.mot, 12, 12, 21, p.acc, p.metal[4])}</svg>`;
      symbolXml.set(k, xml);
    }
    return <SvgXml xml={xml} width={size} height={size} />;
  }
  const free = (FREE_THEMES as readonly string[]).includes(k);
  return <MaterialCommunityIcons name={free ? 'star-four-points' : 'crown'} size={size * 0.82} color="#FDE68A" />;
});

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
        <View style={styles.symbol}>
          <ThemeSymbol k={k} size={20} />
        </View>
      </LinearGradient>
      {/* the page under the header: the theme's own deep colours (the flat page colour looked dull) */}
      <LinearGradient colors={[mixHex(th.hero[1], '#000000', 0.35), mixHex(th.hero[0], '#000000', 0.5)]} style={styles.page}>
        <LinearGradient colors={th.createCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mini}>
          <View style={styles.miniGloss} />
        </LinearGradient>
        <LinearGradient colors={th.joinCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mini}>
          <View style={styles.miniGloss} />
        </LinearGradient>
      </LinearGradient>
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
  symbol: { position: 'absolute', right: 6, top: 6, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.32)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
  page: { flex: 1, flexDirection: 'row', gap: 6, padding: 7 },
  mini: { flex: 1, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  miniGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.18)' },
});
