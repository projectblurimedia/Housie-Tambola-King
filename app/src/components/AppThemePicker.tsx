import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { THEME_PACKS } from '@/theme/themePacks';
import { motif } from '@/theme/packArt';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { mixHex } from '@/theme/colors';
import { useTranslation } from 'react-i18next';
import { Logo105 } from '@/components/HeaderLogo';
import { T } from '@/components/ui';
import { fonts } from '@/theme';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { APP_THEMES, FREE_THEMES, PACK_THEME_KEYS, PREMIUM_THEMES, type AppThemeKey } from '@/theme';
import { useLookAccess } from '@/services/lookAccess';
import { useIsRealAdmin } from '@/hooks/useIsAdmin';
import { LookGrid, LookTile, isUltraKey, type LookSection, type Tier } from './LookGrid';

/** The theme's own symbol (a pack's motif, an ultra pack's approved symbol, else a crown / star). */
const symbolXml = new Map<string, string>();
export const ThemeSymbol = React.memo(function ThemeSymbol({ k, size }: { k: AppThemeKey; size: number }) {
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
export const ThemeArt = React.memo(function ThemeArt({ k, w, h }: { k: AppThemeKey; w: number; h: number }) {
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

/**
 * The app as it really looks in a theme (Store preview): status bar, header sky with stars, the app
 * icon, the logo and a photo, the gold line, then the page with the Create / Join cards and a room
 * card in the card colours (theme header gradient, gold edge).
 */
export function ThemePage({ k, w }: { k: AppThemeKey; w: number }) {
  const { t } = useTranslation();
  const th = APP_THEMES[k];
  const h = Math.round(w * 1.3);
  const head = Math.round(w * 0.36);
  const card = (c: [string, string], icon: 'add-circle' | 'enter', title: string, sub: string) => (
    <LinearGradient colors={c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={pg.big}>
      <View style={styles.miniGloss} />
      <View style={pg.bigIcon}>
        <Ionicons name={icon} size={w * 0.07} color="#FFFFFF" />
      </View>
      <T style={[pg.bigTitle, { fontSize: w * 0.05 }]} numberOfLines={1} maxFontSizeMultiplier={1}>{title}</T>
      <T style={[pg.bigSub, { fontSize: w * 0.033 }]} numberOfLines={1} maxFontSizeMultiplier={1}>{sub}</T>
    </LinearGradient>
  );
  return (
    <View style={{ width: w, height: h, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' }}>
      <LinearGradient colors={th.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: head, paddingTop: w * 0.06, paddingHorizontal: w * 0.04, flexDirection: 'row', alignItems: 'center' }}>
        {DOTS.map(([x, y, s2], i) => (
          <View key={i} style={[styles.star, { left: `${x}%`, top: `${y}%`, width: s2 + 1, height: s2 + 1 }]} />
        ))}
        <LinearGradient colors={th.createCard} style={[pg.round, { width: w * 0.12, height: w * 0.12, borderRadius: w * 0.06 }]}>
          <ThemeSymbol k={k} size={w * 0.07} />
        </LinearGradient>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Logo105 height={Math.round(head * 0.46)} />
        </View>
        <View style={[pg.round, { width: w * 0.12, height: w * 0.12, borderRadius: w * 0.06, backgroundColor: 'rgba(255,255,255,0.85)' }]}>
          <Ionicons name="person" size={w * 0.07} color={th.hero[1]} />
        </View>
        <LinearGradient colors={['rgba(253,230,138,0)', '#F5B700', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.goldLine} />
      </LinearGradient>
      <View style={{ flex: 1, backgroundColor: mixHex(th.hero[0], '#000000', 0.25), padding: w * 0.04, gap: w * 0.035 }}>
        <View style={{ flexDirection: 'row', gap: w * 0.03 }}>
          {card(th.createCard, 'add-circle', t('home.createRoom'), t('home.createRoomDesc'))}
          {card(th.joinCard, 'enter', t('home.joinRoom'), t('home.joinRoomDesc'))}
        </View>
        <T style={[pg.section, { fontSize: w * 0.045 }]} maxFontSizeMultiplier={1}>{t('home.publicRooms')}</T>
        <View style={{ borderRadius: 12, overflow: 'hidden' }}>
          <LinearGradient colors={[mixHex(th.hero[2], th.primaryLight, 0.22), th.hero[1], mixHex(th.hero[0], '#000000', 0.2)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[pg.room, { padding: w * 0.035 }]}>
            <LinearGradient colors={th.createCard} style={[pg.round, { width: w * 0.1, height: w * 0.1, borderRadius: w * 0.05 }]}>
              <Ionicons name="grid" size={w * 0.05} color="#FFFFFF" />
            </LinearGradient>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={[pg.bar, { width: '70%' }]} />
              <View style={[pg.bar, { width: '45%', opacity: 0.5 }]} />
            </View>
            <View style={[pg.join, { paddingHorizontal: w * 0.03 }]}>
              <T style={{ fontFamily: fonts.bold, fontSize: w * 0.032, color: '#3B1D00' }} maxFontSizeMultiplier={1}>{t('join.join')}</T>
            </View>
          </LinearGradient>
          <View style={pg.goldEdge} pointerEvents="none" />
        </View>
      </View>
    </View>
  );
}

const pg = StyleSheet.create({
  big: { flex: 1, borderRadius: 12, overflow: 'hidden', padding: 10, minHeight: 90, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', justifyContent: 'flex-end' },
  bigIcon: { position: 'absolute', top: 8, left: 8, width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)' },
  bigTitle: { fontFamily: fonts.bold, color: '#FFFFFF' },
  bigSub: { fontFamily: fonts.medium, color: 'rgba(255,255,255,0.85)' },
  section: { fontFamily: fonts.semibold, color: '#FFFFFF' },
  round: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#F2CF63' },
  room: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.75)' },
  join: { paddingVertical: 6, borderRadius: 10, backgroundColor: '#F5B700' },
  goldEdge: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 12, borderWidth: 1.5, borderColor: '#E9B949' },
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
      <LookTile width={w} picH={h} tier={tier} noTierMark selected={appTheme === k} name={t(`appTheme.${k}`)} onPress={() => pick(k)}>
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
