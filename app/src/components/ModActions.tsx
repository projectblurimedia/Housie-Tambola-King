import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { openBlock, openReport, useModerationStore, type ModTarget } from '@/state/moderationStore';
import { useThemeColors } from '@/theme';

/** Report + Block / Unblock rows for a message info card or a player card (never for myself). */
export function ModActions({ target, onBefore, compact }: { target: ModTarget; onBefore?: () => void; compact?: boolean }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const isBlocked = useModerationStore((s) => !!s.blocked[target.targetId]);
  const go = (fn: () => void) => {
    onBefore?.();
    // Let the card that opened us close first (two Modals at once flicker on Android).
    setTimeout(fn, 220);
  };
  return (
    <View style={[styles.wrap, compact ? styles.row : null]}>
      <Pressable onPress={() => go(() => openReport(target))} style={[styles.action, compact ? styles.half : { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
        <Ionicons name="flag-outline" size={18} color={colors.error} />
        <T variant="smallBold" color={colors.error}>
          {t(target.messageId ? 'moderation.reportMessage' : 'moderation.reportPlayer')}
        </T>
      </Pressable>
      <Pressable onPress={() => go(() => openBlock(target))} style={[styles.action, compact ? styles.half : { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
        <Ionicons name={isBlocked ? 'person-add-outline' : 'ban-outline'} size={18} color={isBlocked ? colors.primary : colors.textMuted} />
        <T variant="smallBold" color={isBlocked ? colors.primary : colors.textMuted}>
          {t(isBlocked ? 'moderation.unblock' : 'moderation.block')}
        </T>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 0 },
  row: { flexDirection: 'row', gap: 8 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12, paddingBottom: 2 },
  half: { flex: 1, justifyContent: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: 'rgba(127,127,127,0.10)' },
});
