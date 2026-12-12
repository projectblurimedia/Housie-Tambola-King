import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { callFunction } from '@/services/functions';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { useThemeColors } from '@/theme';

/** When each player was last reminded on this phone (the server also allows one a minute). */
const lastSent: Record<string, number> = {};
const COOLDOWN = 60_000;

/**
 * Host's 🔔 beside a player who has not taken tickets / is not ready (owner, 2026-12-12): their
 * phone gets a notification about their own step ("… take your tickets in 'Diwali' — game 3").
 */
export function NotifyButton({ roomId, userId, name }: { roomId: string; userId: string; name: string }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const key = roomId + userId;
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(() => Math.max(0, COOLDOWN - (Date.now() - (lastSent[key] ?? 0))));
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft(Math.max(0, COOLDOWN - (Date.now() - (lastSent[key] ?? 0)))), 1000);
    return () => clearTimeout(id);
  }, [left, key]);

  const send = async () => {
    if (busy || left > 0) return;
    setBusy(true);
    try {
      const r = await callFunction<{ sent: number; reason: string | null }>('notify-player', { roomId, userId });
      lastSent[key] = Date.now();
      setLeft(COOLDOWN);
      showToast(r.sent ? { variant: 'success', title: t('notify.sent', { name }) } : { variant: 'info', title: t('notify.noDevice', { name }) });
    } catch (e) {
      showToast({ variant: 'error', title: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const waiting = left > 0;
  return (
    <Pressable
      onPress={send}
      disabled={busy || waiting}
      accessibilityLabel={t('notify.button', { name })}
      hitSlop={6}
      style={({ pressed }) => [styles.btn, { backgroundColor: waiting ? colors.surfaceAlt : colors.warning, opacity: pressed ? 0.75 : 1 }]}
    >
      {busy ? (
        <ActivityIndicator size="small" color="#fff" />
      ) : (
        <Ionicons name={waiting ? 'notifications-off-outline' : 'notifications'} size={17} color={waiting ? colors.textMuted : '#fff'} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
