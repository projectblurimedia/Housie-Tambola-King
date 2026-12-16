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
import { PACK_BIZ_FROM, PACK_CHAMMA_FROM, PACK_DRAW_FROM, PACK_SNAKES_FROM, THEME_PACKS } from '@/theme/themePacks';
import { BIZ_LOOK_KEYS, PREMIUM_BIZ_FROM } from './bizLooks';
import { BizMapPreview } from './BizBoard';
import { CHAMMA_LOOKS } from './chammaLooks';
import { DRAW_LOOKS, PREMIUM_DRAW_FROM } from './drawLooks';
import { DrawLookThumb } from './DrawThumb';
import { ChammaLookThumb, LookPicker, PREMIUM_CHAMMA_FROM } from './LookPicker';
import { BOARD_DESIGNS, PREMIUM_DESIGN_FROM, designTile } from './snakesThemes';

const PACK_FROM: Record<GameBoardKind, number> = { snakes: PACK_SNAKES_FROM, chamma: PACK_CHAMMA_FROM, biz: PACK_BIZ_FROM, draw: PACK_DRAW_FROM };
const COUNT: Record<GameBoardKind, number> = { snakes: BOARD_DESIGNS.length, chamma: CHAMMA_LOOKS.length, biz: BIZ_LOOK_KEYS.length, draw: DRAW_LOOKS.length };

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
    if (n !== undefined && n < COUNT[k] && can(k, String(n))) return n;
    if (packIdx >= 0 && can(k, String(PACK_FROM[k] + packIdx))) return PACK_FROM[k] + packIdx;
    return 0;
  };
  return { snakes: pick('snakes'), chamma: pick('chamma'), biz: pick('biz'), draw: pick('draw') };
}

export function boardName(t: (k: string) => string, kind: GameBoardKind, i: number): string {
  if (kind === 'snakes') return t('party.snakes.designs.' + BOARD_DESIGNS[i].key);
  if (kind === 'chamma') return t('party.chamma.looks.' + CHAMMA_LOOKS[i].key);
  if (kind === 'biz') return t('party.biz.looks.' + BIZ_LOOK_KEYS[i]);
  return t('party.draw.looks.' + DRAW_LOOKS[i].key);
}

function SnakesThumb({ index }: { index: number }) {
  const d = BOARD_DESIGNS[index];
  return (
    <View style={[styles.snFrame, { backgroundColor: d.frame, borderColor: d.edge }]}>
      <View style={styles.mosaic}>
        {Array.from({ length: 25 }, (_, i) => (
          <View key={i} style={[styles.tile, { backgroundColor: designTile(d, 76 + i) }]} />
        ))}
      </View>
      <View style={styles.badge}>
        <T style={{ fontSize: 16, lineHeight: 22 }} maxFontSizeMultiplier={1}>
          {d.icons[0]}
        </T>
      </View>
    </View>
  );
}

const SECTIONS: { kind: GameBoardKind; emoji: string; title: string; premiumFrom: number }[] = [
  { kind: 'snakes', emoji: '🐍', title: 'party.snakes.title', premiumFrom: PREMIUM_DESIGN_FROM },
  { kind: 'chamma', emoji: '🎲', title: 'party.chamma.title', premiumFrom: PREMIUM_CHAMMA_FROM },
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
            <T variant="tiny" color={colors.primary} style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
              {boardName(t, sec.kind, mine[sec.kind])}
            </T>
          </View>
          <LookPicker
            allowed={(i) => can(sec.kind, String(i))}
            count={COUNT[sec.kind]}
            premiumFrom={sec.premiumFrom}
            value={mine[sec.kind]}
            onChange={(i) => set({ gameBoards: { ...saved, [sec.kind]: i } })}
            name={(i) => boardName(t, sec.kind, i)}
            renderPreview={(i) =>
              sec.kind === 'snakes' ? (
                <SnakesThumb index={i} />
              ) : sec.kind === 'chamma' ? (
                <ChammaLookThumb index={i} />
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
    <Pressable onPress={withTap(onChange)} style={({ pressed }) => [styles.row, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && { opacity: 0.85 }]}>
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
  snFrame: { width: 84, height: 84, borderWidth: 2, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  mosaic: { width: 76, height: 76, flexDirection: 'row', flexWrap: 'wrap', borderRadius: 4, overflow: 'hidden' },
  tile: { width: 15.2, height: 15.2, borderWidth: 0.5, borderColor: 'rgba(0,0,0,0.12)' },
  badge: { position: 'absolute', width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  change: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
});
