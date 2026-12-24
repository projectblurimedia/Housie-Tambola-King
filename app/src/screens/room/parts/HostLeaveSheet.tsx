import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { Button, T } from '@/components/ui';
import { heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { RoomState } from '@/types/api';

/**
 * The host wants to leave a room that is still going: pick the player who takes over (transfer_host),
 * then the old host leaves. With nobody else in the room the only way out is ending it.
 */
export function HostLeaveSheet({
  visible,
  state,
  meId,
  busy,
  endLabel,
  onLeave,
  onEnd,
  onClose,
}: {
  visible: boolean;
  state: RoomState;
  meId: string;
  busy: boolean;
  endLabel: string;
  onLeave: (newHostId: string) => void;
  onEnd: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const others = state.members.filter((m) => m.userId !== meId);
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    if (visible) setPick(null);
  }, [visible]);
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay, paddingBottom: spacing.lg + insets.bottom }]}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
            <HeaderStars avoid={(w, h) => [{ x1: w - 60, y1: 0, x2: w, y2: h }]} />
            <GoldLine />
            <View style={styles.headIcon}>
              <Ionicons name="swap-horizontal" size={18} color="#3B1D00" />
            </View>
            <T variant="h3" color="#fff" style={{ flex: 1 }}>
              {t('room.hostLeaveTitle')}
            </T>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel={t('common.close')} style={styles.close}>
              <Ionicons name="close" size={18} color="#fff" />
            </Pressable>
          </LinearGradient>
          <View style={{ padding: spacing.md, gap: spacing.md }}>
            <T center muted>
              {others.length ? t('room.hostLeaveMsg') : t('room.hostLeaveNobody')}
            </T>
            {others.length ? (
              <ScrollView style={{ maxHeight: 280 }} contentContainerStyle={{ gap: spacing.sm }} showsVerticalScrollIndicator={false}>
                {others.map((m) => {
                  const on = pick === m.userId;
                  return (
                    <Pressable
                      key={m.userId}
                      onPress={() => setPick(m.userId)}
                      style={[styles.row, { backgroundColor: colors.surfaceAlt, borderColor: on ? colors.gold : colors.border }]}
                    >
                      <Avatar avatarKey={m.avatarKey} size={38} />
                      <T variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>
                        {m.name}
                      </T>
                      <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? colors.gold : colors.textMuted} />
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
            {others.length ? (
              <Button title={t('room.hostLeaveGo')} variant="gold" icon="exit-outline" disabled={!pick} loading={busy} onPress={() => pick && onLeave(pick)} />
            ) : (
              <Button title={endLabel} variant="danger" icon="stop-circle" onPress={onEnd} />
            )}
            <Button title={t('common.cancel')} variant="ghost" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: spacing.md },
  card: { borderRadius: radius.xl, overflow: 'hidden', alignSelf: 'center', width: '100%', maxWidth: 380 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  headIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.lg, borderWidth: 1.5 },
});
