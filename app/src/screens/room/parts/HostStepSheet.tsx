import React, { useEffect, useRef } from 'react';
import { Animated, Modal, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { Button, T } from '@/components/ui';
import { playGameSound } from '@/services/sounds';
import { heroGradient, radius, spacing, useThemeColors } from '@/theme';

/**
 * The host's next step (everyone has tickets → Set prizes, everyone is ready → Start) as a card that slides
 * up with a chime, the same as the players' Choose tickets / I'm ready cards — with Later to close it.
 */
export function HostStepSheet({
  step,
  gameLabel,
  busy,
  onGo,
  onLater,
}: {
  step: 'tickets' | 'ready' | null;
  gameLabel: string;
  busy: boolean;
  onGo: () => void;
  onLater: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const pop = useRef(new Animated.Value(0)).current;
  const shown = useRef<string | null>(null);
  // Keep the last step while it slides away.
  const last = useRef<'tickets' | 'ready'>('tickets');
  if (step) last.current = step;
  const s = last.current;

  useEffect(() => {
    if (!step) return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 7, tension: 70, useNativeDriver: true }).start();
    if (shown.current !== step) playGameSound(step === 'ready' ? 'lobbyReady' : 'lobbyTickets');
    shown.current = step;
  }, [step, pop]);

  return (
    <Modal transparent visible={step !== null} animationType="fade" onRequestClose={onLater} statusBarTranslucent>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay, paddingBottom: spacing.lg + insets.bottom }]}>
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              opacity: pop,
              transform: [
                { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) },
                { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
              ],
            },
          ]}
        >
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
            <HeaderStars avoid={(w, h) => [{ x1: 0, y1: 0, x2: 60, y2: h }]} />
            <GoldLine />
            <View style={styles.headIcon}>
              <Ionicons name={s === 'ready' ? 'play' : 'trophy'} size={18} color="#3B1D00" />
            </View>
            <View style={{ flex: 1 }}>
              <T variant="tiny" color="rgba(255,255,255,0.8)">
                {gameLabel}
              </T>
              <T variant="h3" color="#fff">
                {s === 'ready' ? t('lobby.popAllReady') : t('lobby.popAllTickets')}
              </T>
            </View>
          </LinearGradient>
          <View style={{ padding: spacing.md, gap: spacing.md }}>
            <T center muted>
              {s === 'ready' ? t('lobby.popAllReadyMsg') : t('lobby.popAllTicketsMsg')}
            </T>
            <Button title={s === 'ready' ? t('lobby.startNow') : t('lobby.nextSetPrizes')} variant="gold" icon={s === 'ready' ? 'play' : 'trophy'} loading={busy} onPress={onGo} />
            <Button title={t('common.later')} variant="ghost" onPress={onLater} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: spacing.md },
  card: { borderRadius: radius.xl, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  headIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
});
