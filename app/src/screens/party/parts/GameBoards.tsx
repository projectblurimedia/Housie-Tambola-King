import { GlassSheen } from '@/components/GlassSheen';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { useLookAccess } from '@/services/lookAccess';
import { playUiSound, withTap } from '@/services/sounds';
import { useIsRealAdmin } from '@/hooks/useIsAdmin';
import { LookGrid, LookTile, isUltraPackIndex, type LookSection, type Tier } from '@/components/LookGrid';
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

/** A board's picture at any size (pickers, the Create screen row, the selected card). */
export const BoardPreview = React.memo(function BoardPreview({ kind, index, size }: { kind: GameBoardKind; index: number; size: number }) {
  if (kind === 'ludo') return <LudoLookThumb index={index} size={size} />;
  if (kind === 'rush') return <RushDeckThumb index={index} size={size} />;
  if (kind === 'biz') return <BizMapPreview id="world" size={size} lookNo={index} look="grout" />;
  return <DrawLookThumb index={index} size={size} />;
});

/**
 * Profile → Looks → Game boards (or one game's boards from its Create screen): for each game its
 * Free, Premium and Ultra boards in one virtualised grid (owned / pack / free only).
 */
export function GameBoardsPicker({ only }: { only?: GameBoardKind }) {
  const { t } = useTranslation();
  // one game at a time (owner, 2026-12-25): a tab per game on top, its boards below
  const [tab, setTab] = useState<GameBoardKind>('ludo');
  const game: GameBoardKind = only ?? tab;
  const { colors } = useThemeColors();
  const { can } = useLookAccess();
  const realAdmin = useIsRealAdmin();
  const mine = useMyBoards();
  const saved = useSettingsStore((s) => s.gameBoards) ?? {};
  const set = useSettingsStore((s) => s.set);
  const sections = useMemo(() => {
    const out: LookSection<string>[] = [];
    for (const sec of SECTIONS) {
      if (sec.kind !== game) continue;
      const all = sec.kind === 'rush' ? RUSH_DECK_IDS : Array.from({ length: COUNT[sec.kind] }, (_, i) => i);
      const ok = all.filter((i) => exists(sec.kind, i) && can(sec.kind, String(i)));
      const ultra = (i: number) => i >= PACK_FROM[sec.kind] && isUltraPackIndex(i - PACK_FROM[sec.kind]);
      const key = (i: number) => `${sec.kind}:${i}`;
      const name = t(sec.title);
      void name;
      out.push({ tier: 'free', items: ok.filter((i) => i < sec.premiumFrom).map(key) });
      out.push({ tier: 'premium', items: ok.filter((i) => i >= sec.premiumFrom && !ultra(i)).map(key) });
      if (realAdmin) out.push({ tier: 'ultra', items: ok.filter(ultra).map(key) });
    }
    return out;
  }, [game, can, realAdmin, t]);
  const renderTile = useCallback(
    (id: string, tier: Tier, w: number, h: number) => {
      const [kind, n] = id.split(':') as [GameBoardKind, string];
      const i = Number(n);
      return (
        <LookTile
          width={w}
          picH={h}
          tier={tier}
          selected={mine[kind] === i}
          name={boardName(t, kind, i)}
          onPress={() => {
            playUiSound('tap');
            set({ gameBoards: { ...saved, [kind]: i } });
          }}
        >
          <BoardPreview kind={kind} index={i} size={Math.round(h * 0.9)} />
        </LookTile>
      );
    },
    [mine, saved, set, t],
  );
  const header = (
    <View style={{ gap: spacing.md }}>
      {only ? null : (
        <>
          <T variant="tiny" muted>
            {t('boards.hint')}
          </T>
          <View style={styles.tabs}>
            {SECTIONS.map((sec) => {
              const on = sec.kind === game;
              return (
                <Pressable key={sec.kind} onPress={() => { playUiSound('tap'); setTab(sec.kind); }} style={({ pressed }) => [styles.tab, pressed && { transform: [{ scale: 0.96 }] }]}>
                  <LinearGradient colors={on ? ['#FFF1A8', '#F5B700', '#D97706'] : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.tabIn, !on && { borderColor: colors.border }]}>
                    <T style={{ fontSize: 18 }} maxFontSizeMultiplier={1}>{sec.emoji}</T>
                    <T variant="tiny" numberOfLines={1} color={on ? '#3B1D00' : colors.text} style={{ fontFamily: fonts.semibold }} maxFontSizeMultiplier={1}>
                      {t(sec.title)}
                    </T>
                  </LinearGradient>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      <View style={[styles.selCard, { borderColor: colors.border }]}>
        <GlassSheen radius={radius.lg} />
        <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={styles.selRing}>
          <View style={styles.selInner}>
            <BoardPreview kind={game} index={mine[game]} size={150} />
          </View>
        </LinearGradient>
        <View style={styles.selTag}>
          <Ionicons name="checkmark-circle" size={14} color="#3B1D00" />
          <T variant="tiny" color="#3B1D00" style={{ fontFamily: fonts.bold }}>
            {t('boards.selected')}
          </T>
        </View>
        <T variant="h3" numberOfLines={1} style={{ textAlign: 'center' }}>
          {boardName(t, game, mine[game])}
        </T>
      </View>
    </View>
  );
  return <LookGrid sections={sections} cols={3} picRatio={1} renderTile={renderTile} extraData={`${game}:${mine.ludo}:${mine.rush}:${mine.biz}:${mine.draw}`} header={header} />;
}

/** On a game's Create screen: which board it will use, with a Change button (Profile → Looks). */
export function MyBoardRow({ kind, accent, onChange }: { kind: GameBoardKind; accent: [string, string]; onChange: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const mine = useMyBoards();
  return (
    <Pressable onPress={withTap(onChange)} style={({ pressed }) => [styles.row, { backgroundColor: 'transparent', borderColor: colors.border }, pressed && { opacity: 0.85 }]}>
      <GlassSheen radius={radius.lg} />
      <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={styles.rowThumbRing}>
        <View style={styles.rowThumb}>
          <BoardPreview kind={kind} index={mine[kind]} size={54} />
        </View>
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <T variant="tiny" muted>
          {t('boards.yourBoard')}
        </T>
        <T variant="h3" numberOfLines={1}>
          {boardName(t, kind, mine[kind])}
        </T>
      </View>
      <LinearGradient colors={accent} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.change}>
        <Ionicons name="swap-horizontal" size={14} color="#fff" />
        <T variant="tiny" color="#FFFFFF" style={{ fontFamily: fonts.bold }}>
          {t('boards.change')}
        </T>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 6 },
  tab: { flex: 1 },
  tabIn: { alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 14, borderWidth: 1, borderColor: '#FFF1A8' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1 },
  rowThumbRing: { padding: 2, borderRadius: 12 },
  rowThumb: { width: 54, height: 54, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  change: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  selCard: { alignItems: 'center', gap: 8, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1 },
  selRing: { padding: 3, borderRadius: 16 },
  selInner: { width: 150, height: 150, borderRadius: 13, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  selTag: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FDE68A', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
});
