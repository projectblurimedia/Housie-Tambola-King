import { GlassSheen } from '@/components/GlassSheen';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { useLookAccess } from '@/services/lookAccess';
import { withTap } from '@/services/sounds';
import { useSettingsStore, type GameBoardKind } from '@/state/settingsStore';
import { fonts, radius, spacing, useThemeColors } from '@/theme';
import { PACK_BIZ_FROM, PACK_DRAW_FROM, PACK_LUDO_FROM, PACK_RUSH_FROM, THEME_PACKS } from '@/theme/themePacks';
import { BIZ_LOOK_KEYS, PREMIUM_BIZ_FROM } from './bizLooks';
import { BizMapPreview } from './BizBoard';
import { LUDO_LOOKS, PREMIUM_LUDO_FROM } from './ludoLooks';
import { LudoLookThumb } from './LudoArt';
import { PREMIUM_RUSH_FROM, RUSH_DECK_IDS, RUSH_DECKS } from './rushDecks';
import { RushDeckThumb } from './RushCards';
import { DRAW_LOOKS, PREMIUM_DRAW_FROM } from './drawLooks';
import { DrawLookThumb } from './DrawThumb';
import { LookPicker } from './LookPicker';

const PACK_FROM: Record<GameBoardKind, number> = { ludo: PACK_LUDO_FROM, rush: PACK_RUSH_FROM, biz: PACK_BIZ_FROM, draw: PACK_DRAW_FROM };
const COUNT: Record<GameBoardKind, number> = { ludo: LUDO_LOOKS.length, rush: Math.max(...RUSH_DECK_IDS) + 1, biz: BIZ_LOOK_KEYS.length, draw: DRAW_LOOKS.length };
const exists = (k: GameBoardKind, n: number) => n >= 0 && n < COUNT[k] && (k !== 'rush' || RUSH_DECKS[n] !== undefined);

/**
 * My board in each party game (owner, 2026-12-16): the one I picked in Profile → Looks → Game boards
 * if I may still use it, else my applied theme pack's board, else the free board. Every game I
 * create uses it (saved on the game, so all players see it).
 */
export function useMyBoards(): Record<GameBoardKind, number> {
  const { can } = useLookAccess();
  const saved = useSettingsStore((s) => s.gameBoards) ?? {};
  const appTheme = useSettingsStore((s) => s.appTheme);
  const packIdx = appTheme.startsWith('pk_') ? THEME_PACKS.findIndex((p) => `pk_${p.id}` === appTheme) : -1;
  const pick = (k: GameBoardKind): number => {
    const n = saved[k];
    if (n !== undefined && exists(k, n) && can(k, String(n))) return n;
    if (packIdx >= 0 && can(k, String(PACK_FROM[k] + packIdx))) return PACK_FROM[k] + packIdx;
    return 0;
  };
  return { ludo: pick('ludo'), rush: pick('rush'), biz: pick('biz'), draw: pick('draw') };
}

export function boardName(t: (k: string) => string, kind: GameBoardKind, i: number): string {
  if (kind === 'ludo') return t('party.ludo.looks.' + (LUDO_LOOKS[i] ?? LUDO_LOOKS[0]).key);
  if (kind === 'rush') return t('party.rush.decks.' + (RUSH_DECKS[i] ?? RUSH_DECKS[0]).key);
  if (kind === 'biz') return t('party.biz.looks.' + BIZ_LOOK_KEYS[i]);
  return t('party.draw.looks.' + DRAW_LOOKS[i].key);
}

const SECTIONS: { kind: GameBoardKind; emoji: string; title: string; premiumFrom: number }[] = [
  { kind: 'ludo', emoji: '🎲', title: 'party.ludo.title', premiumFrom: PREMIUM_LUDO_FROM },
  { kind: 'rush', emoji: '🃏', title: 'party.rush.title', premiumFrom: PREMIUM_RUSH_FROM },
  { kind: 'biz', emoji: '🏙️', title: 'party.biz.title', premiumFrom: PREMIUM_BIZ_FROM },
  { kind: 'draw', emoji: '🎨', title: 'party.draw.title', premiumFrom: PREMIUM_DRAW_FROM },
];

/** Profile → Looks → Game boards: one row of my boards per game (owned / pack / free only). */
/** All four games' boards (Profile → Looks), or only one game's when opened from that game's Create screen. */
export function GameBoardsPicker({ only }: { only?: GameBoardKind }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { can } = useLookAccess();
  const mine = useMyBoards();
  const saved = useSettingsStore((s) => s.gameBoards) ?? {};
  const set = useSettingsStore((s) => s.set);
  return (
    <View style={{ gap: spacing.lg }}>
      <T variant="small" muted>
        {t('boards.hint')}
      </T>
      {SECTIONS.filter((sec) => !only || sec.kind === only).map((sec) => (
        <View key={sec.kind} style={{ gap: spacing.sm }}>
          <View style={styles.head}>
            <T style={{ fontSize: 18, lineHeight: 24 }} maxFontSizeMultiplier={1}>
              {sec.emoji}
            </T>
            <T variant="h3" style={{ flex: 1 }} numberOfLines={1}>
              {t(sec.title)}
            </T>
            <T variant="tiny" color={colors.primaryText ?? colors.primary} style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
              {boardName(t, sec.kind, mine[sec.kind])}
            </T>
          </View>
          <LookPicker
            allowed={(i) => can(sec.kind, String(i))}
            count={COUNT[sec.kind]}
            ids={sec.kind === 'rush' ? RUSH_DECK_IDS : undefined}
            premiumFrom={sec.premiumFrom}
            value={mine[sec.kind]}
            onChange={(i) => set({ gameBoards: { ...saved, [sec.kind]: i } })}
            name={(i) => boardName(t, sec.kind, i)}
            renderPreview={(i) =>
              sec.kind === 'ludo' ? (
                <LudoLookThumb index={i} />
              ) : sec.kind === 'rush' ? (
                <RushDeckThumb index={i} />
              ) : sec.kind === 'biz' ? (
                <BizMapPreview id="world" size={78} lookNo={i} look="grout" />
              ) : (
                <DrawLookThumb index={i} />
              )
            }
          />
        </View>
      ))}
    </View>
  );
}

/** On a game's Create screen: which board it will use, with a Change button (Profile → Looks). */
export function MyBoardRow({ kind, accent, onChange }: { kind: GameBoardKind; accent: [string, string]; onChange: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const mine = useMyBoards();
  return (
    <Pressable onPress={withTap(onChange)} style={({ pressed }) => [styles.row, { backgroundColor: 'transparent', borderColor: colors.border }, pressed && { opacity: 0.85 }]}>
      <GlassSheen radius={radius.lg} />
      <LinearGradient colors={accent} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.rowIcon}>
        <Ionicons name="color-palette" size={18} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <T variant="tiny" muted>
          {t('boards.yourBoard')}
        </T>
        <T variant="h3" numberOfLines={1}>
          {boardName(t, kind, mine[kind])}
        </T>
      </View>
      <View style={[styles.change, { borderColor: accent[1] }]}>
        <T variant="tiny" color={accent[1]} style={{ fontFamily: fonts.semibold }}>
          {t('boards.change')}
        </T>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  change: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
});
