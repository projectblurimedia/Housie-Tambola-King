import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { T } from './ui';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { playUiSound } from '@/services/sounds';
import type { ChatReaction } from '@/types/api';
import { useThemeColors } from '@/theme';

/** The six quick reactions on a long-pressed message; "+" opens the rest. */
export const QUICK_REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🙏'];
const MORE_REACTIONS = [
  '🔥', '🎉', '👏', '😍', '🥳', '😎', '🤩', '😅', '🤣', '😊', '😇', '🤔',
  '😜', '😡', '😭', '😱', '🤯', '🥺', '😴', '🤝', '💪', '👌', '✌️', '🙌',
  '💯', '⭐', '🏆', '👑', '🍀', '🎯', '🎲', '💰', '💔', '💖', '😘', '🤗',
];

/** My reaction on a message (null = none). */
export const myReaction = (list: ChatReaction[] | null | undefined, meId: string) => list?.find((r) => r.users.includes(meId))?.e ?? null;

/** The list after I pick `emoji` (same as mine = take it off), so the chip shows at once. */
export function withMyReaction(list: ChatReaction[] | null | undefined, meId: string, emoji: string): ChatReaction[] {
  const prev = myReaction(list, meId);
  let out = (list ?? []).map((r) => ({ ...r, users: r.users.filter((u) => u !== meId) })).filter((r) => r.users.length);
  if (prev !== emoji) {
    const hit = out.find((r) => r.e === emoji);
    out = hit ? out.map((r) => (r.e === emoji ? { ...r, users: [...r.users, meId] } : r)) : [...out, { e: emoji, users: [meId] }];
  }
  return out;
}

/** Quick emoji row (+ the full grid) under the message in the long-press window. */
export function ReactionBar({ current, onPick }: { current: string | null; onPick: (emoji: string) => void }) {
  const { colors } = useThemeColors();
  const [more, setMore] = useState(false);
  const pick = (e: string) => {
    playUiSound('tap');
    onPick(e);
  };
  const Cell = ({ e, big }: { e: string; big?: boolean }) => {
    const on = current === e;
    return (
      <Pressable
        onPress={() => pick(e)}
        hitSlop={4}
        style={({ pressed }) => [
          big ? styles.quick : styles.cell,
          on && { backgroundColor: colors.primary + '26', borderColor: colors.primary },
          pressed && { transform: [{ scale: 1.18 }] },
        ]}
      >
        <T maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={big ? styles.quickEmoji : styles.cellEmoji}>
          {e}
        </T>
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 8 }}>
      <View style={[styles.bar, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
        {QUICK_REACTIONS.map((e) => (
          <Cell key={e} e={e} big />
        ))}
        <Pressable
          onPress={() => {
            playUiSound('tap');
            setMore((m) => !m);
          }}
          hitSlop={4}
          style={[styles.plus, { backgroundColor: more ? colors.primary : colors.surface, borderColor: colors.border }]}
          accessibilityRole="button"
        >
          <Ionicons name={more ? 'close' : 'add'} size={20} color={more ? '#fff' : colors.text} />
        </Pressable>
      </View>
      {more ? (
        <View style={[styles.grid, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
          {MORE_REACTIONS.map((e) => (
            <Cell key={e} e={e} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Reaction chips under a bubble (tap one to add / take off mine). */
export function ReactionChips({
  reactions,
  meId,
  mine,
  onToggle,
}: {
  reactions: ChatReaction[] | null | undefined;
  meId: string;
  /** The bubble is mine (chips sit on its right edge). */
  mine: boolean;
  onToggle?: (emoji: string) => void;
}) {
  const { colors } = useThemeColors();
  if (!reactions?.length) return null;
  return (
    <View style={[styles.chips, mine ? { justifyContent: 'flex-end', paddingRight: 6 } : { paddingLeft: 36 }]}>
      {reactions.map((r) => {
        const me = r.users.includes(meId);
        return (
          <Pressable
            key={r.e}
            disabled={!onToggle}
            onPress={() => {
              playUiSound('tap');
              onToggle?.(r.e);
            }}
            hitSlop={3}
            style={[
              styles.chip,
              { backgroundColor: me ? colors.primary + '22' : colors.surface, borderColor: me ? (colors.primaryText ?? colors.primary) : colors.border },
            ]}
          >
            <T maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={styles.chipEmoji}>
              {r.e}
            </T>
            {r.users.length > 1 ? (
              <T variant="tiny" maxFontSizeMultiplier={FIXED_SHAPE_SCALE} color={me ? (colors.primaryText ?? colors.primary) : colors.textMuted} style={{ fontWeight: '700' }}>
                {r.users.length}
              </T>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 28, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 5 },
  quick: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  quickEmoji: { fontSize: 22, lineHeight: 28, includeFontPadding: false, textAlign: 'center', textAlignVertical: 'center' },
  plus: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 4, borderRadius: 16, borderWidth: 1, padding: 6 },
  cell: { width: '16.2%', aspectRatio: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  cellEmoji: { fontSize: 20, lineHeight: 26, includeFontPadding: false, textAlign: 'center', textAlignVertical: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 },
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 12, borderWidth: 1, paddingHorizontal: 7, minWidth: 30, height: 24 },
  chipEmoji: { fontSize: 13, lineHeight: 17, includeFontPadding: false, textAlign: 'center', textAlignVertical: 'center' },
});
