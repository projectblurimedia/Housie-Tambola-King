import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from './ui';
import { spacing } from '@/theme';

/** A quiet red "Leave room" line at the foot of the step pop-ups (Choose tickets, I'm ready, host steps),
 *  so nobody is stuck in a room while a pop-up is up (owner, 2026-12-24). */
export function SheetLeaveLink({ onPress, label }: { onPress: () => void; label?: string }) {
  const { t } = useTranslation();
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons name="exit-outline" size={17} color="#F87171" />
      <T variant="smallBold" color="#F87171">
        {label ?? t('room.leave')}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: spacing.sm, alignSelf: 'center' },
});
