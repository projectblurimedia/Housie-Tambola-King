import React from 'react';
import { useReveal } from '@/hooks/useReveal';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from './ui';
import { PremiumLabel } from './PremiumLabel';
import { CARD_BACKS, SPY_CARDS, cardBackXml, spyCardXml, spyWordStyle } from '@/theme/premiumCards';
import { THEME_PACKS } from '@/theme/themePacks';
import { ULTRA_ART } from '@/theme/ultraAssets';

/** pk_<ultra pack> → its approved pictures. */
const ultraOf = (key: string) => {
  const p = THEME_PACKS.find((x) => `pk_${x.id}` === key);
  return p?.ultra != null ? ULTRA_ART[p.ultra] : null;
};
import { useSettingsStore } from '@/state/settingsStore';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { useLookAccess } from '@/services/lookAccess';
import { StoreLink } from './StoreLink';
import { fonts, spacing } from '@/theme';

/** A premium Show card back (78 : 112). */
export const CardBack = React.memo(function CardBack({ kind, width }: { kind: string; width: number }) {
  const u = ultraOf(kind);
  if (u) return <Image source={u.back} style={{ width, height: (width * 117) / 81 }} resizeMode="contain" />;
  return <SvgXml xml={cardBackXml(kind)} width={width} height={(width * 117) / 81} />;
});

/** A premium Find the Spy card (112 : 140) with the word (or a line for the spy) drawn on it. */
export const SpyCard = React.memo(function SpyCard({ kind, width, word, sub }: { kind: string; width: number; word: string; sub?: string }) {
  const u = ultraOf(kind);
  const h = width * (u?.spyAspect ?? 140 / 112);
  const w = u ? { top: u.spyTop ?? 0.835, color: u.spyInk, glow: undefined as string | undefined } : spyWordStyle(kind);
  const fs = Math.max(u?.spyFs ? 9 : 11, width * (u?.spyFs ?? 0.13));
  const pad = width * (u?.spyPad ?? 0.12);
  return (
    <View style={{ width, height: h }}>
      {u ? <Image source={u.spy} style={{ width, height: h }} resizeMode="stretch" /> : <SvgXml xml={spyCardXml(kind)} width={width} height={h} />}
      <View style={[StyleSheet.absoluteFill, { top: h * w.top - fs * (u?.spyFs ? 0.65 : 1.05), alignItems: 'center', paddingHorizontal: pad }]} pointerEvents="none">
        <T
          style={{ fontFamily: fonts.display, fontSize: fs, lineHeight: fs * 1.3, color: w.color, letterSpacing: 1, textAlign: 'center', textShadowColor: w.glow ?? 'transparent', textShadowRadius: w.glow ? 6 : 0 }}
          numberOfLines={2}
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

/**
 * Profile → Show card backs / Find the Spy cards (admin preview): tap one to use it on this phone,
 * tap the chosen one again for the free look.
 */
export function PremiumCardsPicker({ which }: { which: 'showBack' | 'spyCard' }) {
  const { t } = useTranslation();
  const current = useSettingsStore((s) => s[which]);
  const set = useSettingsStore((s) => s.set);
  const { can } = useLookAccess();
  const list = (which === 'showBack' ? CARD_BACKS : SPY_CARDS).filter((c) => can(which, c.key));
  const revealed = useReveal(list.length, true, 50);
  return (
    <View style={{ gap: spacing.sm }}>
      <PremiumLabel />
      <T variant="tiny" muted>
        {t(which === 'showBack' ? 'premium.showBackHint' : 'premium.spyCardHint')}
      </T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
        {list.slice(0, revealed).map((c) => {
          const on = current === c.key;
          return (
            <Pressable key={c.key} onPress={() => set({ [which]: on ? null : c.key })} style={({ pressed }) => [styles.tile, pressed && { transform: [{ scale: 0.96 }] }]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
              <LinearGradient colors={on ? ['#FFF1A8', '#F5B700', '#B87400'] : ['transparent', 'transparent']} style={styles.ring}>
                {which === 'showBack' ? <CardBack kind={c.key} width={62} /> : <SpyCard kind={c.key} width={74} word="MANGO" />}
                {on ? (
                  <View style={styles.tick}>
                    <Ionicons name="checkmark" size={12} color="#fff" />
                  </View>
                ) : null}
              </LinearGradient>
              <T variant="tiny" style={{ fontFamily: on ? fonts.bold : fonts.medium, textAlign: 'center' }} numberOfLines={1}>
                {t(`premium.${which === 'showBack' ? 'showBacks' : 'spyCards'}.${c.key}`)}
              </T>
            </Pressable>
          );
        })}
      </ScrollView>
      <StoreLink empty={!list.length} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 86, alignItems: 'center', gap: 4 },
  ring: { padding: 3, borderRadius: 12, alignItems: 'center' },
  tick: { position: 'absolute', right: 0, top: 0, width: 20, height: 20, borderRadius: 10, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFFFFF' },
});
