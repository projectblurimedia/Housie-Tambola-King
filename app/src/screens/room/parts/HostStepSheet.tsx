import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { Button, T } from '@/components/ui';
import { ConfirmModal } from '@/components/ConfirmModal';
import { withTap } from '@/services/sounds';
import { StandingsLink, type StandingsLinkProps } from './StandingsLink';
import { playGameSound } from '@/services/sounds';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';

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
  // Start / next game / play again ask once more (owner, 2026-12-25)
  const [ask, setAsk] = useState(false);
  const go = () => (s === 'tickets' ? onGo() : setAsk(true));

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
            {/* a gold medallion in a soft halo and two rings */}
            <View style={styles.halo}>
              <View style={[styles.ring2, { borderColor: 'rgba(253,230,138,0.18)' }]} />
              <View style={[styles.ring1, { borderColor: 'rgba(253,230,138,0.38)' }]} />
              <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bigIcon}>
                <View style={styles.bigShine} />
                <Ionicons name={ICON[s]} size={38} color="#3B1D00" />
              </LinearGradient>
            </View>
            <T center muted>
              {t(MSG[s])}
            </T>
            <Button title={t(GO[s])} variant="gold" icon={ICON[s]} loading={busy} onPress={go} />
            {standings ? <StandingsLink {...standings} /> : null}
            <View style={styles.pair}>
              <Pressable onPress={withTap(onLater)} style={({ pressed }) => [styles.pairBtn, styles.later, { borderColor: colors.border }, pressed && { opacity: 0.8 }]}>
                <Ionicons name="time-outline" size={17} color="#FFFFFF" />
                <T style={styles.pairText}>{t('common.later')}</T>
              </Pressable>
              {onLeave ? (
                <Pressable onPress={withTap(onLeave)} style={({ pressed }) => [styles.pairBtn, styles.leave, pressed && { opacity: 0.8 }]}>
                  <Ionicons name="exit-outline" size={17} color="#FCA5A5" />
                  <T style={[styles.pairText, { color: '#FCA5A5' }]}>{t('room.leave')}</T>
                </Pressable>
              ) : null}
            </View>
          </View>
        </Animated.View>
      </View>
      <ConfirmModal
        visible={ask}
        icon={ICON[s]}
        title={t(GO[s])}
        message={t('lobby.confirmGo')}
        confirmLabel={t(GO[s])}
        onCancel={() => setAsk(false)}
        onConfirm={() => {
          setAsk(false);
          onGo();
        }}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: spacing.md },
  card: { borderRadius: radius.xl, overflow: 'hidden', alignSelf: 'center', width: '100%', maxWidth: 380 },
  halo: { width: 128, height: 128, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  ring1: { position: 'absolute', width: 104, height: 104, borderRadius: 52, borderWidth: 1.5 },
  ring2: { position: 'absolute', width: 128, height: 128, borderRadius: 64, borderWidth: 1 },
  bigIcon: { width: 82, height: 82, borderRadius: 41, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)', overflow: 'hidden' },
  bigShine: { position: 'absolute', top: 3, left: 12, right: 12, height: 30, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.35)' },
  pair: { flexDirection: 'row', gap: 10 },
  pairBtn: { flex: 1, height: 46, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1 },
  later: { backgroundColor: 'rgba(255,255,255,0.1)' },
  leave: { backgroundColor: 'rgba(239,68,68,0.12)', borderColor: 'rgba(248,113,113,0.6)' },
  pairText: { fontFamily: fonts.semibold, fontSize: 15, color: '#FFFFFF' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  headIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
});
