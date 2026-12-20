import React, { useMemo, useRef } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { useSettingsStore } from '@/state/settingsStore';
import { fonts, spacing, useThemeColors } from '@/theme';
import type { ChatReplyTo } from '@/types/api';

/** How far a message must be dragged sideways to reply. */
const REPLY_AT = 56;

/**
 * Swipe a chat message left or right to reply (owner, 2026-12-06, like WhatsApp): the bubble follows
 * the finger a little, a reply arrow fades in on the side it came from, and letting go past the mark
 * replies (a small buzz when it is reached). Up / down drags are left to the list (scrolling).
 */
export function SwipeReply({ onReply, disabled, children }: { onReply: () => void; disabled?: boolean; children: React.ReactNode }) {
  const { colors } = useThemeColors();
  const x = useRef(new Animated.Value(0)).current;
  const reached = useRef(false);
  const onReplyRef = useRef(onReply);
  onReplyRef.current = onReply;
  const back = () => Animated.spring(x, { toValue: 0, friction: 7, tension: 90, useNativeDriver: true }).start();
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => !disabled && Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          reached.current = false;
        },
        onPanResponderMove: (_e, g) => {
          const d = Math.max(-84, Math.min(84, g.dx));
          x.setValue(d);
          if (!reached.current && Math.abs(d) >= REPLY_AT) {
            reached.current = true;
            if (useSettingsStore.getState().haptics) Haptics.selectionAsync().catch(() => undefined);
          }
        },
        onPanResponderRelease: (_e, g) => {
          if (Math.abs(g.dx) >= REPLY_AT) onReplyRef.current();
          back();
        },
        onPanResponderTerminate: back,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [disabled],
  );
  const leftIcon = x.interpolate({ inputRange: [0, 20, REPLY_AT], outputRange: [0, 0.3, 1], extrapolate: 'clamp' });
  const rightIcon = x.interpolate({ inputRange: [-REPLY_AT, -20, 0], outputRange: [1, 0.3, 0], extrapolate: 'clamp' });
  return (
    <View>
      <Animated.View pointerEvents="none" style={[styles.arrow, { left: 4, opacity: leftIcon, backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name="arrow-undo" size={16} color={colors.primaryText ?? colors.primary} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.arrow, { right: 4, opacity: rightIcon, backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name="arrow-undo" size={16} color={colors.primaryText ?? colors.primary} />
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

/** What a replied message says, in one line (a ticket picture / deleted message have their own words). */
function useReplyText() {
  const { t } = useTranslation();
  return (r: ChatReplyTo) => (r.deleted ? t('chat.deleted') : r.kind === 'tickets' ? t('chat.ticketsLabel') : r.body ?? '');
}

/** The quote at the top of a reply bubble: who said it and the first line. Tap = jump to it. */
export function ReplyQuote({ reply, meId, mine, accent, onPress }: { reply: ChatReplyTo; meId: string; mine: boolean; accent: string; onPress?: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const text = useReplyText();
  return (
    // Owner, 2026-12-06: the quote fills the bubble's width and its accent is a bar inside the rounded box
    // (a coloured left border on a rounded box is drawn bent on Android and looked like it did not fit).
    <Pressable onPress={onPress} style={[styles.quote, { backgroundColor: mine ? 'rgba(0,0,0,0.18)' : colors.surface, borderColor: mine ? 'rgba(255,255,255,0.22)' : colors.border }]}>
      <View style={[styles.quoteBar, { backgroundColor: mine ? '#fff' : accent }]} />
      <View style={styles.quoteBody}>
        <T variant="tiny" numberOfLines={1} color={mine ? '#fff' : accent} style={{ fontFamily: fonts.semibold }}>
          {reply.userId === meId ? t('common.you') : reply.name}
        </T>
        <T variant="tiny" numberOfLines={1} color={mine ? 'rgba(255,255,255,0.85)' : colors.textMuted}>
          {text(reply)}
        </T>
      </View>
    </Pressable>
  );
}

/** Above the message box while replying: "Replying to Name" + the first line, ✕ to cancel. */
export function ReplyBar({ reply, meId, accent, onCancel }: { reply: ChatReplyTo; meId: string; accent: string; onCancel: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const text = useReplyText();
  return (
    <View style={[styles.bar, { backgroundColor: colors.surfaceAlt, borderLeftColor: accent }]}>
      <Ionicons name="arrow-undo" size={16} color={accent} />
      <View style={{ flex: 1 }}>
        <T variant="tiny" numberOfLines={1} color={accent} style={{ fontFamily: fonts.semibold }}>
          {t('chat.replyingTo', { name: reply.userId === meId ? t('common.you') : reply.name })}
        </T>
        <T variant="tiny" numberOfLines={1} muted>
          {text(reply)}
        </T>
      </View>
      <Pressable onPress={onCancel} hitSlop={10} accessibilityLabel={t('common.cancel')} style={[styles.barClose, { backgroundColor: colors.surface }]}>
        <Ionicons name="close" size={16} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

/** A message as a reply target. */
export const replyOf = (m: { id: number; userId: string; name: string; body: string | null; kind?: string; deleted?: boolean }): ChatReplyTo => ({
  id: m.id,
  userId: m.userId,
  name: m.name,
  body: m.body,
  kind: m.kind,
  deleted: m.deleted,
});

const styles = StyleSheet.create({
  arrow: { position: 'absolute', top: '50%', marginTop: -15, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  quote: { alignSelf: 'stretch', flexDirection: 'row', borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', marginTop: 1, marginBottom: 3, minWidth: 120 },
  quoteBar: { width: 4 },
  quoteBody: { flexShrink: 1, flexGrow: 1, paddingHorizontal: 7, paddingVertical: 4, gap: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderLeftWidth: 4, borderRadius: 4, marginHorizontal: spacing.sm, marginTop: spacing.sm, paddingVertical: 6, paddingHorizontal: spacing.sm },
  barClose: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
