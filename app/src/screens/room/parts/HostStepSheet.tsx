import React, { useEffect, useRef } from 'react';
import { Animated, Modal, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { Button, T } from '@/components/ui';
import { SheetLeaveLink } from '@/components/SheetLeaveLink';
import { StandingsLink, type StandingsLinkProps } from './StandingsLink';
import { playGameSound } from '@/services/sounds';
import { heroGradient, radius, spacing, useThemeColors } from '@/theme';

/**
 * The host's next step (everyone has tickets → Set prizes, everyone is ready → Start) as a card that slides
 * up with a chime, the same as the players' Choose tickets / I'm ready cards — with Later to close it.
 */
export type HostStep = 'tickets' | 'ready' | 'next' | 'again';

const ICON: Record<HostStep, keyof typeof Ionicons.glyphMap> = { tickets: 'trophy', ready: 'play', next: 'play-circle', again: 'refresh' };
const TITLE: Record<HostStep, string> = { tickets: 'lobby.popAllTickets', ready: 'lobby.popAllReady', next: 'lobby.popNextGame', again: 'results.gameOver' };
const MSG: Record<HostStep, string> = { tickets: 'lobby.popAllTicketsMsg', ready: 'lobby.popAllReadyMsg', next: 'lobby.popNextGameMsg', again: 'lobby.popPlayAgainMsg' };
const GO: Record<HostStep, string> = { tickets: 'lobby.nextSetPrizes', ready: 'lobby.startNow', next: 'lobby.startGame', again: 'results.playAgain' };

export function HostStepSheet({
  step,
  gameLabel,
  busy,
  onGo,
  onLater,
  onLeave,
  standings,
}: {
  step: HostStep | null;
  gameLabel: string;
  busy: boolean;
  onGo: () => void;
  onLater: () => void;
  /** Leave the room from the pop-up (it cannot be closed otherwise). */
  onLeave?: () => void;
  /** after a game: look at the standings before playing on (owner, 2026-12-25) */
  standings?: StandingsLinkProps;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const pop = useRef(new Animated.Value(0)).current;
  const shown = useRef<string | null>(null);
  // Keep the last step while it slides away.
  const last = useRef<HostStep>('tickets');
  if (step) last.current = step;
  const s = last.current;

  useEffect(() => {
    if (!step) return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 7, tension: 70, useNativeDriver: true }).start();
    if (shown.current !== step) playGameSound(step === 'tickets' ? 'lobbyTickets' : 'lobbyReady');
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
              <Ionicons name={ICON[s]} size={18} color="#3B1D00" />
            </View>
            <View style={{ flex: 1 }}>
              <T variant="tiny" color="rgba(255,255,255,0.8)">
                {gameLabel}
              </T>
              <T variant="h3" color="#fff">
                {t(TITLE[s])}
              </T>
            </View>
          </LinearGradient>
          {/* as tall as the Choose tickets / I'm ready cards (owner, 2026-12-24): a big gold icon on top */}
          <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.md, gap: spacing.md, minHeight: 300 }}>
            <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bigIcon}>
              <Ionicons name={ICON[s]} size={36} color="#3B1D00" />
            </LinearGradient>
            <T center muted>
              {t(MSG[s])}
            </T>
            <Button title={t(GO[s])} variant="gold" icon={ICON[s]} loading={busy} onPress={onGo} />
            <Button title={t('common.later')} variant="ghost" onPress={onLater} />
            {standings ? <StandingsLink {...standings} /> : null}
            {onLeave ? <SheetLeaveLink onPress={onLeave} /> : null}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: spacing.md },
  card: { borderRadius: radius.xl, overflow: 'hidden', alignSelf: 'center', width: '100%', maxWidth: 380 },
  bigIcon: { width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.55)' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  headIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
});
