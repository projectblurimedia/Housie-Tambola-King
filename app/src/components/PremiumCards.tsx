import { askLook } from '@/state/lookConfirmStore';
import React, { useCallback, useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { parse, SvgAst } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from './ui';
import { CARD_BACKS, SPY_CARDS, cardBackXml, spyCardXml, spyWordStyle } from '@/theme/premiumCards';
import { THEME_PACKS } from '@/theme/themePacks';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { FREE_SHOW_BACK, FREE_SPY_CARD } from '@/theme/ultraRushFaces';

/** pk_<ultra pack> → its approved pictures. */
const ultraOf = (key: string) => {
  const p = THEME_PACKS.find((x) => `pk_${x.id}` === key);
  return p?.ultra != null ? ULTRA_ART[p.ultra] : null;
};
import { useSettingsStore } from '@/state/settingsStore';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { useLookAccess } from '@/services/lookAccess';
import { useIsRealAdmin } from '@/hooks/useIsAdmin';
import { playUiSound } from '@/services/sounds';
import { LookGrid, LookTile, isUltraKey, type LookSection, type Tier } from './LookGrid';
import { fonts, spacing } from '@/theme';

/** Parsed card drawings, kept for the whole app (parsing an SVG string on every mount made the pickers lag). */
const astCache = new Map<string, ReturnType<typeof parse>>();
const astOf = (xml: string) => {
  let a = astCache.get(xml);
  if (!a) {
    a = parse(xml);
    astCache.set(xml, a);
  }
  return a;
};
const Xml = ({ xml, width, height }: { xml: string; width: number; height: number }) => <SvgAst ast={astOf(xml)} override={{ width, height }} />;

/** Height : width of a Find the Spy card. */
/** The free Original Spy card picture and where its word goes (the white box). */
const FREE_SPY = { spy: FREE_SPY_CARD, spyAspect: 1.25, spyTop: 0.752, spyFs: 0.095, spyPad: 0.16, spyInk: '#312E81' };
export const spyAspect = (kind: string) => (!kind || kind === 'none' ? 1.25 : (ultraOf(kind)?.spyAspect ?? 140 / 112));

/** A premium Show card back (78 : 112). */
export const CardBack = React.memo(function CardBack({ kind, width }: { kind: string; width: number }) {
  const u = ultraOf(kind);
  if (u) return <Image source={u.back} resizeMethod="scale" fadeDuration={0} style={{ width, height: (width * 117) / 81 }} resizeMode="contain" />;
  if (!kind || kind === 'none') return <Image source={FREE_SHOW_BACK} resizeMethod="scale" fadeDuration={0} style={{ width, height: (width * 117) / 81 }} resizeMode="contain" />;
  return <Xml xml={cardBackXml(kind)} width={width} height={(width * 117) / 81} />;
});

/** A premium Find the Spy card (112 : 140) with the word (or a line for the spy) drawn on it. */
export const SpyCard = React.memo(function SpyCard({ kind, width, word, sub }: { kind: string; width: number; word: string; sub?: string }) {
  const free = !kind || kind === 'none';
  // The free Original card (owner, 2026-12-27) uses the ultra layout: the word in its white box.
  const u = free ? FREE_SPY : ultraOf(kind);
  const h = width * (u?.spyAspect ?? 140 / 112);
  const w = u ? { top: u.spyTop ?? 0.835, color: u.spyInk, glow: undefined as string | undefined } : spyWordStyle(kind);
  const fs = Math.max(u?.spyFs ? 9 : 11, width * (u?.spyFs ?? 0.13));
  const pad = width * (u?.spyPad ?? 0.12);
  return (
    <View style={{ width, height: h }}>
      {u ? <Image source={u.spy} resizeMethod="scale" fadeDuration={0} style={{ width, height: h }} resizeMode="stretch" /> : <Xml xml={spyCardXml(kind)} width={width} height={h} />}
      <View style={[StyleSheet.absoluteFill, { top: h * w.top - fs * (u?.spyFs ? 0.65 : 1.05), alignItems: 'center', paddingHorizontal: pad }]} pointerEvents="none">
        <T
          style={{ fontFamily: fonts.display, fontSize: fs, lineHeight: fs * 1.3, color: w.color, letterSpacing: 1, textAlign: 'center', textShadowColor: w.glow ?? 'transparent', textShadowRadius: w.glow ? 6 : 0 }}
          numberOfLines={1}
          adjustsFontSizeToFit
         
          maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
        >
          {word}
        </T>
        {sub ? (
          <T style={{ fontFamily: fonts.semibold, fontSize: fs * 0.42, lineHeight: fs * 0.6, color: w.color, opacity: 0.8, letterSpacing: 1.5, textAlign: 'center' }} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {sub}
          </T>
        ) : null}
      </View>
    </View>
  );
});

/** The free look of a card ("Classic"): what the game draws when no premium card is chosen. */
function ClassicCard({ which, w, h }: { which: 'showBack' | 'spyCard'; w: number; h: number }) {
  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
      {which === 'showBack' ? <CardBack kind="" width={Math.min(w, (h * 81) / 117)} /> : <SpyCard kind="" width={Math.min(w, h / 1.25)} word="" />}
    </View>
  );
}

const NONE = 'none';

/**
 * Profile → Show cards / Spy cards: the free Classic card, then the premium and ultra ones I own;
 * tap one to use it.
 */
export function PremiumCardsPicker({ which, top }: { which: 'showBack' | 'spyCard'; top?: React.ReactNode }) {
  const { t } = useTranslation();
  const current = useSettingsStore((s) => s[which]);
  const set = useSettingsStore((s) => s.set);
  const { can } = useLookAccess();
  const realAdmin = useIsRealAdmin();
  const chosen = current ?? NONE;
  const sections = useMemo<LookSection<string>[]>(() => {
    const owned = (which === 'showBack' ? CARD_BACKS : SPY_CARDS).map((c) => c.key).filter((k) => can(which, k));
    return [
      { tier: 'free', items: [NONE] },
      { tier: 'premium', items: [] }, // Premium looks retired (owner, 2026-12-30): Ultra took their place
      { tier: 'ultra', items: owned.filter((k) => isUltraKey(k)) },
    ];
  }, [can, realAdmin, which]);
  const renderTile = useCallback(
    (k: string, tier: Tier, w: number, h: number) => {
      // The card fills 88 % of the picture's height (or its width, whichever runs out first).
      const ratio = which === 'showBack' ? 117 / 81 : spyAspect(k === NONE ? '' : k);
      const cw = Math.min(w * 0.86, (h * 0.88) / ratio);
      return (
        <LookTile
          width={w}
          picH={h}
          tier={tier}
          selected={chosen === k}
          name={k === NONE ? t('looks.classic') : t(`premium.${which === 'showBack' ? 'showBacks' : 'spyCards'}.${k}`)}
          onPress={() => {
            playUiSound('tap');
            if (chosen === k) return;
            const pw = 120;
            askLook({
              name: k === NONE ? t('looks.classic') : t(`premium.${which === 'showBack' ? 'showBacks' : 'spyCards'}.${k}`),
              preview: k === NONE ? <ClassicCard which={which} w={pw} h={pw * ratio} /> : which === 'showBack' ? <CardBack kind={k} width={pw} /> : <SpyCard kind={k} width={which === 'spyCard' && ratio < 1 ? 220 : pw} word="MANGO" />,
              apply: () => set({ [which]: k === NONE ? null : k }),
            });
          }}
        >
          {k === NONE ? <ClassicCard which={which} w={cw} h={cw * ratio} /> : which === 'showBack' ? <CardBack kind={k} width={cw} /> : <SpyCard kind={k} width={cw} word="MANGO" />}
        </LookTile>
      );
    },
    [chosen, set, t, which],
  );
  return (
    <LookGrid
      sections={sections}
      cols={3}
      picRatio={1.2}
      renderTile={renderTile}
      extraData={chosen}
      selected={chosen}
      emptyStore={sections[1].items.length + sections[2].items.length === 0}
      header={
        <View style={{ gap: 12 }}>
          {top}
          <T variant="tiny" muted>
            {t(which === 'showBack' ? 'premium.showBackHint' : 'premium.spyCardHint')}
          </T>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  classic: { borderRadius: 8, padding: 4, borderWidth: 1.5, borderColor: '#F5B700' },
  classicInner: { flex: 1, borderRadius: 5, borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)', alignItems: 'center', justifyContent: 'center' },
});
