import { askLook } from '@/state/lookConfirmStore';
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

/**
 * The app as it really looks in a theme (Store preview): status bar, header sky with stars, the app
 * icon, the logo and a photo, the gold line, then the page with the Create / Join cards and a room
 * card in the card colours (theme header gradient, gold edge).
 */
/** fit: as tall as its content (Store preview: no empty space under the room card). */
export function ThemePage({ k, w, fit }: { k: AppThemeKey; w: number; fit?: boolean }) {
  const { t } = useTranslation();
  const th = APP_THEMES[k];
  const h = Math.round(w * 1.3);
  const head = Math.round(w * 0.36);
  // the very same finish as the real Home (owner, 2026-12-31): metal sweeps, ink and the theme's metal frame
  const edge = th.edge ?? null;
  const card = (c: readonly string[], ink: string, icon: 'add-circle' | 'enter', title: string, sub: string) => {
    const body = (
      <LinearGradient colors={c as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[pg.big, edge ? { flex: undefined, borderWidth: 0, borderRadius: 10.5 } : null]}>
        <View style={styles.miniGloss} />
        <View style={[pg.bigIcon, ink !== '#FFFFFF' && { backgroundColor: 'rgba(0,0,0,0.12)' }]}>
          <Ionicons name={icon} size={w * 0.07} color={ink} />
        </View>
        <T style={[pg.bigTitle, { fontSize: w * 0.05, color: ink }]} numberOfLines={1} maxFontSizeMultiplier={1}>{title}</T>
        <T style={[pg.bigSub, { fontSize: w * 0.033, color: ink === '#FFFFFF' ? 'rgba(255,255,255,0.85)' : 'rgba(10,10,10,0.7)' }]} numberOfLines={1} maxFontSizeMultiplier={1}>{sub}</T>
      </LinearGradient>
    );
    return edge ? (
      <LinearGradient colors={edge} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, padding: 1.5, borderRadius: 12 }}>{body}</LinearGradient>
    ) : body;
  };
  const act = th.createStops ?? th.createCard, actInk = th.createInk ?? '#FFFFFF';
  return (
    <View style={{ width: w, height: fit ? undefined : h, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' }}>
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
      <View style={{ flex: fit ? undefined : 1, backgroundColor: mixHex(th.hero[0], '#000000', 0.25), padding: w * 0.04, gap: w * 0.035 }}>
        <View style={{ flexDirection: 'row', gap: w * 0.03 }}>
          {card(th.createStops ?? th.createCard, th.createInk ?? '#FFFFFF', 'add-circle', t('home.createRoom'), t('home.createRoomDesc'))}
          {card(th.joinStops ?? th.joinCard, th.joinInk ?? '#FFFFFF', 'enter', t('home.joinRoom'), t('home.joinRoomDesc'))}
        </View>
        <T style={[pg.section, { fontSize: w * 0.045 }]} maxFontSizeMultiplier={1}>{t('home.publicRooms')}</T>
        <View style={{ borderRadius: 12, overflow: 'hidden' }}>
          <LinearGradient colors={th.cardStops ? [th.cardStops[2], th.cardStops[1], th.cardStops[0]] : [mixHex(th.hero[2], th.primaryLight, 0.22), th.hero[1], mixHex(th.hero[0], '#000000', 0.2)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[pg.room, { padding: w * 0.035 }]}>
            <LinearGradient colors={th.createCard} style={[pg.round, { width: w * 0.1, height: w * 0.1, borderRadius: w * 0.05 }]}>
              <Ionicons name="grid" size={w * 0.05} color="#FFFFFF" />
            </LinearGradient>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={[pg.bar, { width: '70%' }]} />
              <View style={[pg.bar, { width: '45%', opacity: 0.5 }]} />
            </View>
            <LinearGradient colors={act as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[pg.join, { paddingHorizontal: w * 0.03, backgroundColor: undefined, borderColor: edge ? edge[0] : 'rgba(255,255,255,0.5)' }]}>
              <T style={{ fontFamily: fonts.bold, fontSize: w * 0.032, color: actInk }} maxFontSizeMultiplier={1}>{t('join.join')}</T>
            </LinearGradient>
          </LinearGradient>
          <View style={[pg.goldEdge, edge ? { borderColor: edge[1] } : null]} pointerEvents="none" />
        </View>
      </View>
    </View>
  );
}

/**
 * ThemePage shrunk to fit a tile (the very same picture as the Store preview): drawn at 300 wide and
 * scaled into the space it is given.
 */
const BASE = 300;
export const ThemeMini = React.memo(function ThemeMini({ k, w, h }: { k: AppThemeKey; w: number; h: number }) {
  const s = Math.min(w / BASE, h / (BASE * 1.3));
  return (
    <View style={{ width: w, height: h, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: BASE, height: BASE * 1.3, transform: [{ scale: s }] }}>
        <ThemePage k={k} w={BASE} />
      </View>
    </View>
  );
});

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
      { tier: 'premium', items: [] }, // Premium looks retired (owner, 2026-12-30): Ultra took their place
      { tier: 'ultra', items: packs.filter((k) => isUltraKey(k)) },
    ];
  }, [can, realAdmin]);
  const pick = useCallback(
    (k: AppThemeKey) => {
      playUiSound('tap');
      if (k === useSettingsStore.getState().appTheme) return;
      askLook({ name: t(`appTheme.${k}`), preview: <ThemeMini k={k} w={210} h={273} />, apply: () => set({ appTheme: k }) });
    },
    [set, t],
  );
  const renderTile = useCallback(
    (k: AppThemeKey, tier: Tier, w: number, h: number) => (
      <LookTile width={w} picH={h} tier={tier} noTierMark selected={appTheme === k} name={t(`appTheme.${k}`)} onPress={() => pick(k)}>
        <ThemeMini k={k} w={w} h={h} />
      </LookTile>
    ),
    [appTheme, pick, t],
  );
  return <LookGrid sections={sections} cols={2} picRatio={1.24} renderTile={renderTile} extraData={appTheme} selected={appTheme} emptyStore={sections[1].items.length === 0} />;
}

const styles = StyleSheet.create({
  star: { position: 'absolute', borderRadius: 2, backgroundColor: '#FFFFFF', opacity: 0.85 },
  goldLine: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1.5 },
  miniGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.18)' },
});
