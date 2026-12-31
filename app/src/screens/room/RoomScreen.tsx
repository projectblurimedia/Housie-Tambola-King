import { GlassSheen } from '@/components/GlassSheen';
import { GoldLine, HeaderStars, StarBox, StarScope } from '@/components/HeaderStars';
import { PageBackground } from '@/components/PageBackground';
import { LeaveRoomButton } from '@/components/LeaveRoomButton';
import { accentGradient, seriesGradient, actionEdge, actionInk, actionStops } from '@/theme';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CoinAmount } from '@/components/CoinIcon';
import { Avatar } from '@/components/Avatar';
import { NameBadge } from '@/components/NameBadge';
import { BRAND_GRADIENT, ConfirmModal } from '@/components/ConfirmModal';
import { HostStepSheet, type HostStep } from './parts/HostStepSheet';
import { HostLeaveSheet } from './parts/HostLeaveSheet';
import { withTap } from '@/services/sounds';
import { formatRupees } from '@/components/Money';
import { PrizeList } from '@/components/PrizeList';
import { TicketView } from '@/components/TicketView';
import { Button, Card, BackButton, IconButton, Loading, Pill, Row, Screen, Segmented, Spacer, T } from '@/components/ui';
import { RoomEvent, roomKey, useRoom } from '@/hooks/useRoom';
import { useMe } from '@/hooks/useMe';
import { useCaller } from '@/hooks/useCaller';
import { roomService } from '@/services/roomService';
import { toAppError } from '@/services/errors';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { useWinnerStore } from '@/state/winnerStore';
import { useClaimCheckStore } from '@/state/claimCheckStore';
import { useSettingsStore } from '@/state/settingsStore';
import { usePauseRequestStore } from '@/state/pauseRequestStore';
import { ReadySheet } from './parts/ReadySheet';
import { useStandingsShare } from '@/components/StandingsShare';
import { isCoinsRoom, isFreeRoom, useStakeStore } from '@/state/stakeStore';
import * as Haptics from 'expo-haptics';
import { playGameSound, playPrizeSound, soundFor } from '@/services/sounds';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { RoomChat } from './parts/RoomChat';
import { RoomSettingsCard } from './parts/RoomSettingsModal';
import { APP_NAME, JOIN_LINK_BASE } from '@/constants/config';
import type { PrizeType } from '@/game/engine/ticket';
import { gameLabel } from '@/utils/gameLabel';
import { heroGradient, radius, spacing, typography, useThemeColors } from '@/theme';

import { ShineSweep } from '@/screens/party/parts/Premium';
import type { Me, RoomState } from '@/types/api';
import type { ScreenProps } from '@/navigation/types';
import { LiveView } from './parts/LiveView';
import { PlayersPanel } from './parts/PlayersPanel';
import { PrizeSetupModal } from './parts/PrizeSetupModal';
import { GameResultsList, LastGameResults } from './parts/ResultsCard';
import { StandingsList } from './parts/StandingsList';
import { TicketPicker } from './parts/TicketPicker';
import { TicketChooser } from './parts/TicketChooser';
import { NotifyButton } from '@/components/NotifyButton';
import { afterGame } from '@/services/ads';
import { GameCodeCard } from '@/components/GameCodeCard';
import { InviteFriendsButton } from '@/components/Friends';

const NO_STRIKES = new Set<number>();
type Tab = 'game' | 'players' | 'standings';

function RoomHeader({ state, onBack }: { state: RoomState; onBack: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { room } = state;
  // Once a game or the room has ended, share = the standings as a picture (owner, 2026-12-07).
  const standings = useStandingsShare(room.id, room.title);
  const finished = room.status === 'ended' || state.game?.status === 'finished' || (room.gamesPlayed > 0 && state.game?.status !== 'running');
  const shareLink = () =>
    Share.share({ message: t('room.shareMessage', { title: room.title, app: APP_NAME, code: room.code, link: JOIN_LINK_BASE + room.code }) }).catch(() => undefined);

  // Just back · room name · share. The room code has its own card in the lobby.
  return (
    <LinearGradient colors={heroGradient} style={styles.header}>
      <StarScope>
        <HeaderStars top={insets.top} />
        <GoldLine />
        {standings.element}
        <SafeAreaView edges={['top']}>
          <Row style={{ paddingHorizontal: spacing.md, paddingTop: spacing.lg - 4, minHeight: 56, alignItems: 'center', justifyContent: 'space-between' }}>
            <StarBox>
              <BackButton onPress={onBack} />
            </StarBox>
            <View style={{ flex: 1, alignItems: 'center', marginHorizontal: spacing.sm }}>
              <StarBox style={{ maxWidth: '100%' }}>
                <T variant="h3" color="#fff" numberOfLines={1} style={{ textAlign: 'center' }}>
                  {room.title}
                </T>
              </StarBox>
            </View>
            <StarBox>
              <IconButton icon="share-social" color="#fff" onPress={finished ? standings.share : shareLink} />
            </StarBox>
          </Row>
        </SafeAreaView>
      </StarScope>
    </LinearGradient>
  );
}

/** The room's name, mode, visibility and game — under the header. */
function RoomInfoCard({ state }: { state: RoomState }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { room, game } = state;
  const gameNo = game?.gameNo ?? room.gamesPlayed;
  const series = room.kind === 'series';
  return (
    <Card style={{ paddingVertical: spacing.md }}>
      <Row gap={spacing.md}>
        <LinearGradient
          colors={accentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.infoTile}
        >
          <Ionicons name={series ? 'layers' : 'grid'} size={22} color="#fff" />
        </LinearGradient>
        <View style={{ flex: 1, gap: 4 }}>
          <T variant="h2" numberOfLines={1}>
            {room.title}
          </T>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Pill label={t(`kind.${room.kind}`)} color={series ? colors.primaryDark : (colors.primaryText ?? colors.primary)} style={styles.rowPill} />
            <Pill label={t(`visibility.${room.visibility}`)} color={colors.textMuted} style={styles.rowPill} />
            {gameNo > 0 ? <Pill label={gameLabel(room, gameNo)} color={colors.goldDark} style={styles.rowPill} /> : null}
          </Row>
        </View>
      </Row>
    </Card>
  );
}

/** A player whose join request the host hasn't answered yet. Polls until let in. */
function WaitingForHost({ roomId, onAccepted, onBack }: { roomId: string; onAccepted: () => void; onBack: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const status = useQuery({ queryKey: ['joinStatus', roomId], queryFn: () => roomService.myJoinStatus(roomId), refetchInterval: 3000 });
  const ask = useMutation({
    mutationFn: () => roomService.joinByCode(status.data!.code),
    onSuccess: () => status.refetch(),
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });

  useEffect(() => {
    if (status.data?.status === 'member') onAccepted();
  }, [status.data?.status, onAccepted]);

  const s = status.data;
  return (
    <Screen title={s?.title ?? ''} onBack={onBack}>
      <View style={styles.waitWrap}>
        {s?.status === 'rejected' ? (
          <>
            <Ionicons name="close-circle" size={64} color={colors.error} />
            <T variant="h2" center>
              {t('join.rejectedTitle')}
            </T>
            <T muted center>
              {t('join.rejectedMessage')}
            </T>
          </>
        ) : s?.status === 'none' ? (
          <>
            <Ionicons name="enter" size={64} color={colors.primaryText ?? colors.primary} />
            <T variant="h2" center>
              {s.title}
            </T>
            <Button title={t('join.requestAgain')} variant="gold" icon="hand-right" loading={ask.isPending} onPress={() => ask.mutate()} />
          </>
        ) : (
          <>
            <Avatar avatarKey={s?.hostAvatar ?? 'a1'} size={84} ring={colors.gold} />
            <ActivityIndicator color={colors.primaryText ?? colors.primary} style={{ marginTop: spacing.lg }} />
            <T variant="h2" center style={{ marginTop: spacing.md }}>
              {t('join.waitingTitle')}
            </T>
            <T muted center>
              {t('join.waitingMessage', { name: s?.hostName ?? t('room.host') })}
            </T>
          </>
        )}
        <Button title={t('common.back')} variant="ghost" onPress={onBack} style={{ marginTop: spacing.lg }} />
      </View>
    </Screen>
  );
}

/** 1 Players → 2 Tickets → 3 Prizes & play. */
function StepBar({ step }: { step: 1 | 2 | 3 }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const labels = [t('lobby.step1'), t('lobby.step2'), t('lobby.step3')];
  return (
    <Row gap={6} style={{ justifyContent: 'space-between' }}>
      {labels.map((label, i) => {
        const n = i + 1;
        const done = n < step;
        const active = n === step;
        return (
          <React.Fragment key={label}>
            <Row gap={6} style={{ flexShrink: 1 }}>
              {active ? (
                <LinearGradient colors={actionEdge() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.stepDot, { padding: 1.5 }]}>
                  <LinearGradient colors={actionStops() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.stepDotIn]}>
                    <T variant="tiny" color={actionInk()} style={{ fontWeight: '700' }}>
                      {n}
                    </T>
                  </LinearGradient>
                </LinearGradient>
              ) : (
                <View style={[styles.stepDot, { backgroundColor: done ? colors.success : colors.border }]}>
                  {done ? (
                    <Ionicons name="checkmark" size={14} color="#fff" />
                  ) : (
                    <T variant="tiny" color="#fff">
                      {n}
                    </T>
                  )}
                </View>
              )}
              <T variant="tiny" color={active ? '#FDE68A' : colors.textMuted} numberOfLines={1} style={[{ flexShrink: 1 }, active && { fontWeight: '700' }]}>
                {label}
              </T>
            </Row>
            {i < 2 ? <View style={[styles.stepLine, { backgroundColor: done ? colors.success : colors.border }]} /> : null}
          </React.Fragment>
        );
      })}
    </Row>
  );
}

/**
 * The one thing a player should do next (Choose tickets, I'm ready): a big glossy gold button
 * with the icon on a dark badge, a bold title and a short line under it, a light sweeping
 * across it, and a soft glow that breathes behind it.
 */
function PulseButton({
  title,
  sub,
  icon,
  onPress,
  loading,
}: {
  title: string;
  sub?: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  loading?: boolean;
}) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }) }] }}>
      <Animated.View style={[styles.pulseGlow, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.55] }) }]} />
      <Pressable onPress={onPress} disabled={loading} style={({ pressed }) => pressed && { transform: [{ scale: 0.98 }] }} accessibilityRole="button" accessibilityLabel={title}>
        <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bigAction}>
          <ShineSweep every={1800} />
          <View style={styles.bigActionIcon}>
            <Ionicons name={icon} size={22} color="#FDE68A" />
          </View>
          <View style={{ flex: 1 }}>
            <T style={styles.bigActionTitle} numberOfLines={1}>
              {loading ? '…' : title}
            </T>
            {sub ? (
              <T variant="tiny" color="#5B3A00" numberOfLines={1}>
                {sub}
              </T>
            ) : null}
          </View>
          <View style={styles.bigActionArrow}>
            <Ionicons name="chevron-forward" size={18} color="#3B1D00" />
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

/**
 * The pot, minimal and premium: a slim dark strip with a gold hairline — "POT" in small gold
 * letters, the amount large, and how it's made up as a small pill. Free rooms: no money at all.
 */
function PotBadge({ pot, tickets, price }: { pot: number; tickets: number; price: number }) {
  const { t } = useTranslation();
  if (isFreeRoom()) {
    return (
      <View style={[styles.potStrip, { backgroundColor: heroGradient[1] }]}>
        <Ionicons name="sparkles" size={18} color="#FDE68A" />
        <T variant="smallBold" color="#fff" style={{ flex: 1 }}>
          {t('lobby.freeGame')}
        </T>
      </View>
    );
  }
  return (
    <View style={[styles.potStrip, { backgroundColor: heroGradient[1] }]}>
      <View style={{ flex: 1 }}>
        <T variant="tiny" color="#FDE68A" style={{ letterSpacing: 2 }}>
          {t('lobby.pot').toUpperCase()}
        </T>
        {isCoinsRoom() ? (
          <CoinAmount value={pot} variant="h1" color="#fff" gap={8} />
        ) : (
          <T variant="h1" color="#fff" numberOfLines={1} adjustsFontSizeToFit>
            {formatRupees(pot)}
          </T>
        )}
      </View>
      <View style={styles.potPill}>
        <T variant="tiny" color="#FDE68A">
          {t('lobby.potFormula', { tickets, price: formatRupees(price) })}
        </T>
      </View>
    </View>
  );
}

function LobbyPanel({
  state,
  me,
  onOpenPicker,
  onEndSeries,
  onOpenReady,
  onLeave,
}: {
  state: RoomState;
  me: Me;
  onOpenPicker: () => void;
  onEndSeries: () => void;
  onOpenReady: () => void;
  onLeave: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const { room } = state;
  const game = state.game!;
  const isHost = room.hostId === me.id;
  const host = state.members.find((m) => m.userId === room.hostId);
  const hostName = host?.name ?? t('room.host');
  /** 'set' = first time (then everyone is asked to be ready); 'edit' = change before starting. */
  const [prizeMode, setPrizeMode] = useState<'set' | 'edit' | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: roomKey(room.id) });
  const onError = (err: unknown) => showToast({ variant: 'error', title: errorMessage(err) });

  const phase = game.phase;
  const step: 1 | 2 | 3 = phase === 'joining' ? 1 : phase === 'tickets' ? 2 : 3;
  const readySet = new Set(state.readyUserIds);
  const holders = state.members.filter((m) => m.tickets > 0);
  /** Who is holding things up at this step. */
  const notReady =
    phase === 'tickets'
      ? state.members.filter((m) => m.tickets === 0)
      : phase === 'ready'
        ? holders.filter((m) => !readySet.has(m.userId))
        : [];
  const allHaveTickets = phase === 'tickets' && notReady.length === 0 && holders.length >= 2;
  const allReady = phase === 'ready' && notReady.length === 0 && holders.length >= 2;
  const myTickets = state.myTickets.length;
  const iAmReady = readySet.has(me.id);
  const nameOf = (m: { userId: string; name: string }) => (m.userId === me.id ? t('common.you') : m.name.split(' ')[0]);

  // Between games (owner's ad plan): maybe a full-screen ad once the results are up — never in a game.
  const prevGame = state.previousGameId;
  useEffect(() => {
    if (!prevGame) return;
    const id = setTimeout(() => afterGame(prevGame), 4000);
    return () => clearTimeout(id);
  }, [prevGame]);

  const savePrizes = useMutation({
    mutationFn: async (amounts: Partial<Record<PrizeType, number>>) => {
      await roomService.setPrizeAmounts(game.id, amounts);
      if (prizeMode === 'set') await roomService.openReady(game.id);
    },
    onSuccess: () => {
      setPrizeMode(null);
      refresh();
    },
    onError,
  });
  const openTickets = useMutation({ mutationFn: () => roomService.openTickets(game.id), onSuccess: refresh, onError });
  const start = useMutation({ mutationFn: () => roomService.start(game.id), onSuccess: refresh, onError });
  // Host pop-up when everyone has taken tickets / everyone is ready (once per game and step).
  // Also after a game of a series: the next game's lobby is open → "Start the game" (once the winner card is gone).
  const [hostPop, setHostPop] = useState<HostStep | null>(null);
  const popShown = useRef('');
  const winnerUp = useWinnerStore((s) => s.queue.length > 0);
  const nextReady = phase === 'joining' && !!state.previousGameId && state.members.length >= 2 && !winnerUp;
  useEffect(() => {
    if (!isHost) return;
    const step: HostStep | null = allHaveTickets ? 'tickets' : allReady ? 'ready' : nextReady ? 'next' : null;
    if (!step) {
      setHostPop(null);
      return;
    }
    const key = game.id + ':' + step;
    if (popShown.current === key) return;
    popShown.current = key;
    setHostPop(step);
  }, [isHost, allHaveTickets, allReady, nextReady, game.id]);

  const [removing, setRemoving] = useState<{ userId: string; name: string } | null>(null);
  const remove = useMutation({
    mutationFn: (userId: string) => roomService.removeMember(room.id, userId),
    onSuccess: () => {
      setRemoving(null);
      refresh();
    },
    onError,
  });

  const statusOf = (m: RoomState['members'][number]) => {
    if (phase === 'joining') return m.userId === room.hostId ? { label: `👑 ${t('room.host')}`, color: colors.goldDark } : null;
    // While tickets are being taken, how many each player took stays private (until the host's Next).
    if (phase === 'tickets')
      return m.tickets > 0
        ? { label: m.userId === me.id ? `✓ ${t('lobby.readyWithTickets', { count: m.tickets })}` : `✓ ${t('lobby.ticketsTaken')}`, color: colors.success }
        : { label: t('lobby.notReady'), color: colors.warning };
    if (m.tickets === 0) return { label: t('lobby.watching'), color: colors.textMuted };
    // Tickets are all taken now (host is setting prizes): everyone sees how many each player took.
    return readySet.has(m.userId)
      ? { label: `✓ ${t('lobby.ready')} · 🎫 ${m.tickets}`, color: colors.success }
      : { label: `${t('lobby.notReadyYet')} · 🎫 ${m.tickets}`, color: colors.warning };
  };

  return (
    <View style={{ gap: spacing.md }}>
      {state.previousGameId ? (
        <>
          <LastGameResults gameId={state.previousGameId} meId={me.id} highlight={t('results.nextGame')} />
        </>
      ) : null}

      <Card style={{ paddingVertical: spacing.md }}>
        <StepBar step={step} />
      </Card>

      {isHost && state.joinRequests.length ? (
        <Card style={{ borderColor: colors.pink, borderWidth: 2 }}>
          <Row>
            <Ionicons name="person-add" size={22} color={colors.pink} />
            <T variant="h3" style={{ flex: 1 }}>
              {t('join.requestsWaiting', { count: state.joinRequests.length })}
            </T>
          </Row>
          <T variant="tiny" muted>
            {t('join.requestsHint')}
          </T>
        </Card>
      ) : null}

      {phase === 'ready' ? (
        <Card>
          <PotBadge pot={Number(game.pot)} tickets={game.ticketCount} price={Number(game.ticketPrice)} />
        </Card>
      ) : null}

      {phase === 'ready' ? (
        <Card style={{ gap: spacing.sm }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="h3" style={{ flex: 1 }}>
              {t('lobby.prizesThisGame')}
            </T>
            {isHost ? (
              <Button title={t('lobby.editPrizes')} small variant="secondary" icon="create-outline" onPress={() => setPrizeMode('edit')} />
            ) : null}
          </Row>
          <PrizeList
            compact
            rows={state.prizes.map((p) => ({ prize: p.prize, amount: Number(p.amount), status: p.status, winners: [] }))}
          />
        </Card>
      ) : null}

      <RoomSettingsCard state={state} isHost={isHost} />

      <Card style={{ gap: spacing.sm }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="h3" style={{ flex: 1 }}>
            {phase === 'joining'
              ? t('lobby.playersJoined', { count: state.members.length, max: room.maxPlayers })
              : t('lobby.playersThisGame')}
          </T>
          {phase !== 'joining' ? (
            <Pill
              label={t('lobby.readyCount', {
                ready: (phase === 'tickets' ? state.members.length : holders.length) - notReady.length,
                total: phase === 'tickets' ? state.members.length : holders.length,
              })}
              color={(colors.primaryText ?? colors.primary)}
              style={styles.rowPill}
            />
          ) : null}
        </Row>
        {state.members.map((m) => {
          const status = statusOf(m);
          return (
            <Row key={m.userId} style={styles.readyRow}>
              <Avatar avatarKey={m.avatarKey} size={34} ring={m.userId === room.hostId ? colors.gold : undefined} />
              <View style={{ flex: 1, gap: 2 }}>
                <T variant="bodyMedium" numberOfLines={1}>
                  {m.name}
                  {m.userId === me.id ? ` (${t('common.you')})` : ''}
                </T>
                <NameBadge avatarKey={m.avatarKey} size="xs" />
              </View>
              {status ? <Pill label={status.label} color={status.color} style={styles.rowPill} /> : null}
              {isHost && m.userId !== me.id && notReady.some((x) => x.userId === m.userId) ? <NotifyButton roomId={room.id} userId={m.userId} name={m.name.split(' ')[0]} /> : null}
              {isHost && m.userId !== me.id ? (
                <Pressable
                  onPress={() => setRemoving({ userId: m.userId, name: m.name })}
                  accessibilityLabel={t('lobby.remove')}
                  hitSlop={6}
                  style={({ pressed }) => [styles.kick, { backgroundColor: colors.error, opacity: pressed ? 0.75 : 1 }]}
                >
                  <Ionicons name="close" size={18} color="#fff" />
                </Pressable>
              ) : null}
            </Row>
          );
        })}
        {notReady.length ? (
          <Row style={[styles.waitingBox, { backgroundColor: 'rgba(245,158,11,0.12)' }]}>
            <Ionicons name="hourglass-outline" size={16} color={colors.warning} />
            <T variant="small" color={colors.warning} style={{ flex: 1 }}>
              {t('lobby.stillNotReady', { names: notReady.map(nameOf).join(', ') })}
              {isHost && notReady.some((m) => m.userId !== me.id) ? ' ' + t('lobby.kickHint') : ''}
            </T>
          </Row>
        ) : null}
      </Card>

      {/* What I do now — right above the main button. */}
      {phase === 'tickets' ? (
        <Card style={[{ gap: spacing.sm }, myTickets === 0 && { borderColor: colors.gold, borderWidth: 2 }]}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="h3">{t('lobby.yourTickets')}</T>
            {myTickets ? <Pill label={t('lobby.tickets', { count: myTickets })} color={colors.success} style={styles.rowPill} /> : null}
          </Row>
          {myTickets === 0 ? (
            <>
              <T muted>{t('lobby.noTickets')}</T>
              <Button title={t('lobby.chooseTickets')} variant="gold" icon="ticket" onPress={onOpenPicker} />
            </>
          ) : (
            // The tickets themselves appear once the game starts.
            <Row style={[styles.waitingBox, { backgroundColor: 'rgba(22,163,74,0.1)' }]}>
              <Ionicons name="ticket" size={18} color={colors.success} />
              <T variant="small" color={colors.success} style={{ flex: 1 }}>
                {t('lobby.ticketsAtStart', { count: myTickets })}
              </T>
            </Row>
          )}
        </Card>
      ) : null}
      {phase === 'ready' ? (
        myTickets > 0 ? (
          iAmReady ? (
            <Card style={[styles.readyCard, { borderColor: colors.success }]}>
              <Ionicons name="checkmark-circle" size={26} color={colors.success} />
              <T variant="bodyMedium" style={{ flex: 1 }}>
                {isHost ? t('lobby.hostReady') : t('lobby.youAreReady')}
              </T>
            </Card>
          ) : (
            <PulseButton title={t('lobby.readyButton')} sub={t('lobby.readySub')} icon="checkmark-done" onPress={onOpenReady} />
          )
        ) : (
          <T muted center>
            {t('lobby.watchingThisGame')}
          </T>
        )
      ) : null}

      {isHost ? (
        <View style={{ gap: spacing.sm }}>
          {phase === 'joining' ? (
            <>
              <Button
                title={t('lobby.startGame')}
                variant="gold"
                icon="play-circle"
                loading={openTickets.isPending}
                disabled={state.members.length < 2}
                onPress={() => openTickets.mutate()}
              />
              <T variant="small" muted center>
                {state.members.length < 2 ? t('lobby.needTwoJoined') : t('lobby.nextTakeTicketsHint')}
              </T>
            </>
          ) : phase === 'tickets' ? (
            <>
              <Button
                title={t('lobby.nextSetPrizes')}
                variant="gold"
                icon="trophy"
                disabled={!allHaveTickets}
                onPress={() => setPrizeMode('set')}
              />
              {!allHaveTickets ? (
                <T variant="small" muted center>
                  {notReady.length > 0 ? t('lobby.waitingForTickets', { count: notReady.length }) : t('lobby.needTwo')}
                </T>
              ) : null}
            </>
          ) : allReady ? (
            // Same simple gold button as Set prizes (owner, 2026-11-27).
            <Button title={t('lobby.startNow')} variant="gold" icon="play" loading={start.isPending} onPress={() => start.mutate()} />
          ) : (
            <>
              <Button title={t('lobby.startNow')} variant="gold" icon="play" disabled onPress={() => undefined} />
              <T variant="small" muted center>
                {t('lobby.hostStartsWhenReady')}
              </T>
            </>
          )}
        </View>
      ) : (
        <Row style={{ justifyContent: 'center' }}>
          <Ionicons name="hourglass-outline" size={18} color={colors.textMuted} />
          <T muted style={{ flexShrink: 1 }}>
            {phase === 'joining'
              ? t('lobby.waitingHostTickets', { name: hostName })
              : phase === 'tickets'
                ? t('lobby.waitingHost', { name: hostName })
                : allReady
                  ? t('lobby.waitingHostStart', { name: hostName })
                  : t('lobby.hostStartsWhenReady')}
          </T>
        </Row>
      )}

      <HostStepSheet
        step={prizeMode === null ? hostPop : null}
        gameLabel={gameLabel(room, game.gameNo)}
        busy={start.isPending || openTickets.isPending}
        standings={game.gameNo > 1 ? { roomId: room.id, meId: me.id, roomName: room.title } : undefined}
        onGo={() => {
          const p = hostPop;
          setHostPop(null);
          if (p === 'ready') start.mutate();
          else if (p === 'next') openTickets.mutate();
          else setPrizeMode('set');
        }}
        onLater={() => setHostPop(null)}
        onLeave={() => {
          setHostPop(null);
          onLeave();
        }}
      />
      <PrizeSetupModal
        visible={prizeMode !== null}
        pot={Number(game.pot)}
        prizes={state.prizes}
        template={room.prizes}
        saving={savePrizes.isPending}
        saveLabel={prizeMode === 'set' ? t('lobby.setPrizesAskReady') : t('common.save')}
        hint={Number(game.pot) > 0 ? t('lobby.setAmountsHint', { players: game.playerCount, tickets: game.ticketCount }) : t('lobby.choosePrizesHint')}
        onSave={(amounts) => savePrizes.mutate(amounts)}
        onClose={() => setPrizeMode(null)}
        roomId={room.id}
        gameId={game.id}
      />
      <ConfirmModal
        visible={removing !== null}
        icon="close-circle"
        title={t('lobby.removeTitle', { name: removing?.name ?? '' })}
        message={t('lobby.removeMessage')}
        confirmLabel={t('lobby.remove')}
        loading={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing.userId)}
        onCancel={() => setRemoving(null)}
      />
    </View>
  );
}

function EndedPanel({
  state,
  me,
  onPlayAgain,
  busy,
  onChat,
  onRemove,
  onLeave,
}: {
  state: RoomState;
  me: Me;
  onPlayAgain: () => void;
  busy: boolean;
  onChat: () => void;
  onRemove: () => void;
  onLeave: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { room } = state;
  // When the nightly clean-up deletes this room (from My rooms, which carries the date).
  const myRooms = useQuery({ queryKey: ['myRooms'], queryFn: roomService.myRooms });
  // The last game of the room just finished: maybe a full-screen ad once the results are up.
  const lastGame = state.game?.status === 'finished' ? state.game.id : state.previousGameId;
  useEffect(() => {
    if (!lastGame) return;
    const id = setTimeout(() => afterGame(lastGame), 4000);
    return () => clearTimeout(id);
  }, [lastGame]);
  const deleteAt = myRooms.data?.find((r) => r.id === room.id)?.deleteAt;
  const daysLeft = deleteAt ? Math.max(0, Math.ceil((new Date(deleteAt).getTime() - Date.now()) / 86_400_000)) : null;
  // The app's own confirmation (same style as NearbyU), never a system alert.
  const [confirmDelete, setConfirmDelete] = useState(false);
  const askDelete = () => setConfirmDelete(true);
  // The host gets "Play again" sliding up once the winner card is gone (Later closes it).
  const winnerUp = useWinnerStore((s) => s.queue.length > 0);
  const [againPop, setAgainPop] = useState(false);
  const againShown = useRef<string | null>(null);
  useEffect(() => {
    if (room.hostId !== me.id || winnerUp || !lastGame || againShown.current === lastGame) return;
    againShown.current = lastGame;
    const id = setTimeout(() => setAgainPop(true), 1200);
    return () => clearTimeout(id);
  }, [room.hostId, me.id, winnerUp, lastGame]);
  return (
    <View style={{ gap: spacing.md }}>
      <HostStepSheet
        step={againPop ? 'again' : null}
        gameLabel={room.title}
        standings={{ roomId: room.id, meId: me.id, roomName: room.title }}
        busy={busy}
        onGo={() => {
          setAgainPop(false);
          onPlayAgain();
        }}
        onLater={() => setAgainPop(false)}
        onLeave={() => {
          setAgainPop(false);
          onLeave();
        }}
      />
      {/* Minimal, premium "completed" card in the app theme's header colours: gold trophy, title, one line. */}
      <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.doneCard}>
        <LinearGradient colors={['rgba(253,230,138,0.16)', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.7 }} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.doneIcon}>
          <Ionicons name="trophy" size={26} color="#3B1D00" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T variant="h2" color="#fff">
            {room.kind === 'series' ? t('results.seriesOver') : t('results.gameOver')}
          </T>
          <T variant="small" color="rgba(255,255,255,0.75)">
            {room.kind === 'series' ? t('results.gamesPlayed', { count: room.gamesPlayed }) : t('results.thanksForPlaying')}
          </T>
        </View>
      </LinearGradient>
      {/* Every game's results, one folding card each (standings have their own tab). */}
      <GameResultsList roomId={room.id} meId={me.id} />
      {room.hostId === me.id ? (
        <Button title={t('results.playAgain')} variant="gold" icon="refresh" loading={busy} onPress={onPlayAgain} />
      ) : (
        <T variant="small" muted center>
          <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} /> {t('room.ended')}
        </T>
      )}
      {/* The room has ended: no Quit — just its chat and a simple Delete (from my rooms). */}
      <Row gap={spacing.sm}>
        {room.chatEnabled ? <ActionTile icon="chatbubbles" label={t('chat.title')} tint={[accentGradient[0], accentGradient[1]]} onPress={onChat} /> : null}
        <ActionTile icon="trash" label={t('room.delete')} tint={['#F87171', '#DC2626']} onPress={askDelete} />
        <ConfirmModal
          visible={confirmDelete}
          icon="trash"
          title={t('room.delete')}
          message={t('room.deleteConfirm', { title: room.title })}
          confirmLabel={t('room.delete')}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false);
            onRemove();
          }}
        />
      </Row>
      {daysLeft !== null ? (
        <Row gap={6} style={{ justifyContent: 'center' }}>
          <Ionicons name="time-outline" size={14} color={colors.textMuted} />
          <T variant="tiny" muted>
            {daysLeft === 0 ? t('room.autoDeleteToday') : t('room.autoDeleteIn', { count: daysLeft })}
          </T>
        </Row>
      ) : null}
    </View>
  );
}

/** A square-ish gradient action tile (ended room: chat / delete). */
function ActionTile({
  icon,
  label,
  tint,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  tint: [string, string];
  onPress: () => void;
}) {
  const { colors } = useThemeColors();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flex: 1, opacity: pressed ? 0.85 : 1 }]}>
      <View style={[styles.actionTile, { backgroundColor: 'transparent', borderColor: colors.border }]}>
        <GlassSheen radius={16} />
        <LinearGradient colors={tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.actionIcon}>
          <Ionicons name={icon} size={22} color="#fff" />
        </LinearGradient>
        <T variant="smallBold">{label}</T>
      </View>
    </Pressable>
  );
}

/**
 * Step 3's "get ready" card — lives above the tabs (owner, 2026-12-16), so it pops up on the Play,
 * Players and Standings tab alike. Once per game by itself; the I'm ready button opens it again.
 */
function ReadyPrompt({ state, meId, open, setOpen, onLeave }: { state: RoomState; meId: string; open: boolean; setOpen: (v: boolean) => void; onLeave: () => void }) {
  const qc = useQueryClient();
  const game = state.game!;
  const myTickets = state.myTickets.length;
  const iAmReady = state.readyUserIds.includes(meId);
  const phase = game.phase;
  const shownFor = useRef<string | null>(null);
  useEffect(() => {
    if (phase === 'ready' && myTickets > 0 && !iAmReady && shownFor.current !== game.id) {
      shownFor.current = game.id;
      setOpen(true);
    }
  }, [phase, myTickets, iAmReady, game.id, setOpen]);
  const ready = useMutation({
    mutationFn: () => roomService.setReady(game.id),
    onSuccess: () => {
      setOpen(false);
      qc.invalidateQueries({ queryKey: roomKey(state.room.id) });
    },
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });
  return (
    <ReadySheet
      visible={open && phase === 'ready' && !iAmReady && myTickets > 0}
      state={state}
      gameLabel={gameLabel(state.room, game.gameNo)}
      busy={ready.isPending}
      onReady={() => ready.mutate()}
      onClose={() => setOpen(false)}
      onLeave={() => {
        setOpen(false);
        onLeave();
      }}
    />
  );
}

/** The step I have to do now (Choose tickets / I'm ready) as the big gold button — for the tabs other than Play. */
function StepAction({ state, meId, onTickets, onReady }: { state: RoomState; meId: string; onTickets: () => void; onReady: () => void }) {
  const { t } = useTranslation();
  const game = state.game!;
  const myTickets = state.myTickets.length;
  if (game.phase === 'tickets' && myTickets === 0) {
    return (
      <View style={{ marginBottom: spacing.md }}>
        <PulseButton title={t('lobby.chooseTickets')} sub={t('lobby.noTickets')} icon="ticket" onPress={onTickets} />
      </View>
    );
  }
  if (game.phase === 'ready' && myTickets > 0 && !state.readyUserIds.includes(meId)) {
    return (
      <View style={{ marginBottom: spacing.md }}>
        <PulseButton title={t('lobby.readyButton')} sub={t('lobby.readySub')} icon="checkmark-done" onPress={onReady} />
      </View>
    );
  }
  return null;
}

/**
 * A short chime for everyone when Choose tickets (no tickets yet) or I'm ready (tickets, not ready)
 * comes up — only on the change, not when the room first opens in that step.
 */
function LobbyStepSound({ state, meId }: { state: RoomState; meId: string }) {
  const game = state.game!;
  const step =
    game.status === 'lobby' && game.phase === 'tickets' && state.myTickets.length === 0
      ? 'tickets'
      : game.status === 'lobby' && game.phase === 'ready' && state.myTickets.length > 0 && !state.readyUserIds.includes(meId)
        ? 'ready'
        : 'none';
  const last = useRef<string | null>(null);
  useEffect(() => {
    const key = game.id + ':' + step;
    if (last.current !== null && last.current !== key && step !== 'none') playGameSound(step === 'tickets' ? 'lobbyTickets' : 'lobbyReady');
    last.current = key;
  }, [game.id, step]);
  return null;
}

export function RoomScreen(props: ScreenProps<'Room'>) {
  return (
    <ErrorBoundary onBack={() => props.navigation.goBack()}>
      <RoomScreenInner {...props} />
    </ErrorBoundary>
  );
}

function RoomScreenInner({ route, navigation }: ScreenProps<'Room'>) {
  const { roomId } = route.params;
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const meRef = useRef<string | undefined>(undefined);
  meRef.current = me.data?.id;
  // The caller voice can be switched mid-game from the side panel (English / Telugu / both).
  const callLanguage = useSettingsStore((s) => s.callLanguage);
  const caller = useCaller(callLanguage === 'en' || callLanguage === 'te' ? callLanguage : undefined, { stopOnUnmount: true });
  const announce = useWinnerStore((s) => s.announce);
  const [tab, setTab] = useState<Tab>('game');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [readyOpen, setReadyOpen] = useState(false);
  const promptedGame = useRef<string | null>(null);
  const [confirm, setConfirm] = useState<'leave' | 'end' | null>(null);
  // The host leaving a room that is still going: hand it to another player first (owner, 2026-12-24).
  const [hostLeave, setHostLeave] = useState(false);
  const [hostLeaveBusy, setHostLeaveBusy] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);

  /** Read inside the realtime handler (which is created before the first fetch). */
  const checkClaimsRef = useRef(false);
  const spoken = useRef<{ game: string; index: number }>({ game: '', index: 0 });
  const isHostRef = useRef(false);
  const onEvent = useCallback(
    (e: RoomEvent) => {
      switch (e.type) {
        case 'call':
          // Each number is spoken once per game: a rebuilt live channel can deliver the same call twice.
          if (spoken.current.game === e.gameId && e.index <= spoken.current.index) break;
          spoken.current = { game: e.gameId, index: e.index };
          caller.announce(e.n);
          break;
        case 'prize':
          announce({ gameId: e.gameId, callIndex: e.callIndex, prize: e.prize, amount: Number(e.amount), winners: e.winners });
          if (e.winners.some((w) => w.userId === meRef.current)) caller.celebrate();
          break;
        case 'claim_check': {
          const before = useClaimCheckStore.getState().checks.find((c) => c.gameId === e.gameId && c.prize === e.prize);
          const fresh = !before;
          // Late claim: someone who finished on an earlier number took the prize from me.
          const me = meRef.current;
          if (e.earlier && me && before?.winners.some((w) => w.userId === me) && !e.winners.some((w) => w.userId === me)) {
            showToast({
              variant: 'info',
              title: t('game.claimBeatenEarlier', { name: e.winners[0]?.name ?? '', prize: t(`prizes.${e.prize}`) }),
            });
          }
          useClaimCheckStore.getState().add(e);
          const { sounds, haptics } = useSettingsStore.getState();
          if (fresh && sounds) playPrizeSound(soundFor(e.prize), haptics);
          break;
        }
        case 'prize_settled':
          useClaimCheckStore.getState().remove(e.gameId, e.prize);
          // Checked rooms announce only now, once everyone had the chance to claim too.
          if (checkClaimsRef.current && e.winnerList?.length) {
            announce({ gameId: e.gameId, callIndex: e.callIndex, prize: e.prize, amount: Number(e.amount), winners: e.winnerList });
            if (e.winnerList.some((w) => w.userId === meRef.current)) caller.celebrate();
          }
          break;
        case 'speed':
          showToast({ variant: 'info', title: t('game.speedChanged', { seconds: e.seconds }) });
          break;
        case 'paused':
          showToast({ variant: e.paused ? 'error' : 'info', title: e.paused ? t('game.pausedToast') : t('game.resumedToast') });
          break;
        case 'player_issue':
          // A player's problem in the lobby — only the host sees it.
          if (isHostRef.current) {
            showToast({ variant: 'error', title: `${e.name}: ${e.text}` });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
          }
          break;
        case 'pause_request':
          // Only the host can pause: a banner on the game screen (with a buzz) until they act.
          if (isHostRef.current) {
            usePauseRequestStore.getState().add({ gameId: e.gameId, userId: e.userId, name: e.name, at: new Date().toISOString() });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
          }
          break;
        case 'room_settings':
          if (!isHostRef.current) showToast({ variant: 'info', title: t('lobby.settingsUpdated') });
          break;
        case 'phase':
          showToast({ variant: 'info', title: e.phase === 'ready' ? t('lobby.readyOpenToast') : t('lobby.ticketsOpenToast') });
          break;
        case 'final_check': {
          const { sounds, haptics } = useSettingsStore.getState();
          if (sounds) playPrizeSound('fullhouse', haptics);
          break;
        }
        case 'game':
          setTab('game');
          showToast({ variant: 'info', title: t('results.nextGame') });
          break;
        case 'room_ended':
          if (e.reason === 'host') showToast({ variant: 'info', title: t('room.endedHost') });
          else if (e.reason === 'idle') showToast({ variant: 'info', title: t('room.endedIdle') });
          qc.invalidateQueries({ queryKey: ['myRooms'] });
          break;
        case 'members':
          if (e.removed && e.removed === meRef.current) {
            showToast({ variant: 'error', title: t('room.removedYou') });
            navigation.goBack();
          } else if (e.joined) showToast({ variant: 'info', title: t('room.joined', { name: e.joined }) });
          break;
        case 'host':
          qc.invalidateQueries({ queryKey: ['myRooms'] });
          showToast({ variant: 'info', title: e.hostId === meRef.current ? t('room.youAreHost') : t('room.newHost', { name: e.name }) });
          break;
        case 'join_request':
          showToast({ variant: 'info', title: t('join.requestToast', { name: e.name }) });
          break;
        default:
          break;
      }
    },
    [caller, announce, t, qc, navigation],
  );

  const roomQuery = useRoom(roomId, onEvent);
  const state = roomQuery.data;
  checkClaimsRef.current = !!state && state.room.checkClaims;
  const isHost = !!state && state.room.hostId === me.data?.id;
  isHostRef.current = isHost;
  // Amounts inside this room follow its stake (free / coins / ₹); back to ₹ when we leave.
  const stakeMode = state?.room.stakeMode ?? 'amount';
  useEffect(() => {
    useStakeStore.getState().setMode(stakeMode);
  }, [stakeMode]);
  useEffect(() => () => useStakeStore.getState().setMode('amount'), []);
  // Home's "My rooms" shows status / game number: mark it stale whenever those change here.
  const roomStatus = state?.room.status;
  const gamesPlayed = state?.room.gamesPlayed;
  const gameStatus = state?.game?.status;
  useEffect(() => {
    if (roomStatus) qc.invalidateQueries({ queryKey: ['myRooms'] });
  }, [roomStatus, gamesPlayed, gameStatus, qc]);

  useEffect(
    () => () => {
      useWinnerStore.getState().clear();
      useClaimCheckStore.getState().clear();
    },
    [],
  );

  // Ask once per game, when the host opens the ticket step.
  const lobbyGameId =
    state?.game?.status === 'lobby' && state.game.phase === 'tickets' && state.room.status === 'open' ? state.game.id : null;
  const hasTickets = (state?.myTickets.length ?? 0) > 0;
  useEffect(() => {
    if (lobbyGameId && !hasTickets && promptedGame.current !== lobbyGameId) {
      promptedGame.current = lobbyGameId;
      setPickerOpen(true);
    }
  }, [lobbyGameId, hasTickets]);

  const setTickets = useMutation({
    mutationFn: (count: number) => roomService.setMyTickets(state!.game!.id, count),
    onSuccess: () => {
      setPickerOpen(false);
      qc.invalidateQueries({ queryKey: roomKey(roomId) });
      // Coins rooms: the balance just changed.
      qc.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });

  const [endedChat, setEndedChat] = useState(false);
  const [chooserOpen, setChooserOpen] = useState(false);
  const removeRoom = useMutation({
    mutationFn: () => roomService.hideRoom(roomId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['myRooms'] });
      showToast({ variant: 'success', title: t('room.removedFromMine') });
      navigation.goBack();
    },
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });
  const playAgain = useMutation({
    mutationFn: () => roomService.playAgain(roomId),
    onSuccess: () => qc.invalidateQueries({ queryKey: roomKey(roomId) }),
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });

  const leaveAsHost = async (newHostId: string) => {
    setHostLeaveBusy(true);
    try {
      const name = state?.members.find((m) => m.userId === newHostId)?.name ?? '';
      await roomService.transferHost(roomId, newHostId);
      await roomService.leave(roomId);
      qc.invalidateQueries({ queryKey: ['myRooms'] });
      setHostLeave(false);
      showToast({ variant: 'success', title: t('room.hostLeft', { name }) });
      navigation.goBack();
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
      qc.invalidateQueries({ queryKey: roomKey(roomId) });
    } finally {
      setHostLeaveBusy(false);
    }
  };

  const runConfirm = async () => {
    setConfirmBusy(true);
    try {
      if (confirm === 'leave') {
        await roomService.leave(roomId);
        qc.invalidateQueries({ queryKey: ['myRooms'] });
        setConfirm(null);
        navigation.goBack();
        return;
      }
      await roomService.end(roomId);
      qc.invalidateQueries({ queryKey: roomKey(roomId) });
      setConfirm(null);
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
    } finally {
      setConfirmBusy(false);
    }
  };

  const onAccepted = useCallback(() => {
    qc.invalidateQueries({ queryKey: roomKey(roomId) });
  }, [qc, roomId]);

  if (roomQuery.isLoading || !me.data) return <Loading />;
  if (roomQuery.error && toAppError(roomQuery.error).code === 'NOT_IN_ROOM') {
    return <WaitingForHost roomId={roomId} onAccepted={onAccepted} onBack={() => navigation.goBack()} />;
  }
  if (roomQuery.error || !state) {
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.md }}>
          <T center>{errorMessage(roomQuery.error)}</T>
          <Button title={t('common.retry')} onPress={() => roomQuery.refetch()} />
          <Button title={t('common.back')} variant="ghost" onPress={() => navigation.goBack()} />
        </View>
      </Screen>
    );
  }

  if (state.game?.status === 'running') {
    return (
      <View style={{ flex: 1 }}>
        {/* Chat, pause and voice live in the game's side panel (no floating buttons). */}
        <LiveView state={state} me={me.data} serverNow={roomQuery.serverNow} connected={roomQuery.connected} />
      </View>
    );
  }

  const ended = state.room.status === 'ended';
  const requests = isHost ? state.joinRequests.length : 0;
  // Nothing played yet: the host just dismisses the room.
  const notStarted = state.room.gamesPlayed === 0;
  const endLabel = notStarted ? t('room.dismissRoom') : state.room.kind === 'series' ? t('room.endSeries') : t('room.endRoom');

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageBackground />
      <RoomHeader state={state} onBack={() => navigation.goBack()} />
      {/* Game · Players · Standings: the same space below as above, so scrolled content never touches it. */}
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'game', label: t('room.tabPlay') },
            {
              value: 'players',
              label: `${t('room.tabPlayers')} (${state.room.memberCount})`,
              dot: requests > 0,
            },
            { value: 'standings', label: t('room.tabStandings') },
          ]}
        />
      </View>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.xxl + insets.bottom + (state.room.chatEnabled ? 72 : 0) }}
      >
        {/* Choose tickets / I'm ready on the Players and Standings tabs too (owner, 2026-12-18). */}
        {tab !== 'game' && !ended && state.game?.status === 'lobby' ? (
          <StepAction state={state} meId={me.data.id} onTickets={() => setPickerOpen(true)} onReady={() => setReadyOpen(true)} />
        ) : null}
        {state.game && !ended ? <LobbyStepSound state={state} meId={me.data.id} /> : null}
        <View style={{ marginBottom: spacing.md }}>
          <RoomInfoCard state={state} />
        </View>
        {/* The room code card (copy / invite) while players are still joining — not in the header. */}
        {!ended && (!state.game || state.game.status === 'lobby') ? (
          <View style={{ marginBottom: spacing.md }}>
            <GameCodeCard
              code={state.room.code}
              colors={heroGradient}
              emoji="🎱"
              label={t('room.code')}
              shareMessage={t('room.shareMessage', { title: state.room.title, app: APP_NAME, code: state.room.code, link: JOIN_LINK_BASE + state.room.code })}
            />
            <InviteFriendsButton kind="room" targetId={state.room.id} memberIds={state.members.map((m) => m.userId)} style={{ marginTop: spacing.sm }} />
          </View>
        ) : null}
        {tab === 'game' ? (
          ended || !state.game ? (
            <EndedPanel
              state={state}
              me={me.data}
              onPlayAgain={() => playAgain.mutate()}
              busy={playAgain.isPending}
              onChat={() => setEndedChat(true)}
              onRemove={() => removeRoom.mutate()}
              onLeave={() => navigation.goBack()}
            />
          ) : (
            <>
              <LobbyPanel
                state={state}
                me={me.data}
                onOpenPicker={() => setPickerOpen(true)}
                onEndSeries={() => setConfirm('end')}
                onOpenReady={() => setReadyOpen(true)}
                onLeave={() => setHostLeave(true)}
              />
            </>
          )
        ) : null}
        {tab === 'players' ? (
          <PlayersPanel state={state} me={me.data} />
        ) : null}
        {tab === 'standings' ? <StandingsList roomId={roomId} meId={me.data.id} settle roomName={state.room.title} /> : null}
        {/* Leave (players) / dismiss or end (host) — on every tab (owner, 2026-12-16). */}
        {!ended && state.game ? (
          isHost ? (
            state.members.some((m) => m.userId !== me.data?.id) ? (
              // host: Leave room and Dismiss / End side by side, the same width (owner, 2026-12-25)
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, marginBottom: 6 }}>
                <LeaveRoomButton compact label={t('room.leave')} onPress={() => setHostLeave(true)} />
                <LeaveRoomButton compact label={endLabel} icon={notStarted ? 'close-circle' : 'stop-circle'} onPress={() => setConfirm('end')} />
              </View>
            ) : (
              <LeaveRoomButton label={endLabel} sub={t('room.endSub')} icon={notStarted ? 'close-circle' : 'stop-circle'} onPress={() => setConfirm('end')} />
            )
          ) : (
            <LeaveRoomButton label={t('room.leave')} sub={t('room.leaveSub')} onPress={() => setConfirm('leave')} />
          )
        ) : null}
      </ScrollView>
      {state.game && !ended ? <ReadyPrompt state={state} meId={me.data.id} open={readyOpen} setOpen={setReadyOpen} onLeave={() => (isHost ? setHostLeave(true) : setConfirm('leave'))} /> : null}

      {state.room.chatEnabled && !ended ? <RoomChat state={state} meId={me.data.id} raised={false} /> : null}
      {/* Ended rooms: the chat history, read only. */}
      {state.room.chatEnabled && ended ? (
        <RoomChat state={state} meId={me.data.id} showFab={false} readOnly open={endedChat} onClose={() => setEndedChat(false)} />
      ) : null}
      {state.game ? (
        <TicketPicker
          visible={pickerOpen && !ended && state.game.status === 'lobby' && state.game.phase === 'tickets' && state.myTickets.length === 0}
          price={Number(state.room.ticketPrice)}
          maxTickets={state.room.maxTickets ?? 3}
          coins={me.data?.coins}
          gameLabel={gameLabel(state.room, state.game.gameNo)}
          busy={setTickets.isPending}
          standings={state.game.gameNo > 1 ? { roomId: state.room.id, meId: me.data?.id, roomName: state.room.title } : undefined}
          onPick={(n) => setTickets.mutate(n)}
          onClose={() => setPickerOpen(false)}
          onLeave={() => {
            setPickerOpen(false);
            if (isHost) setHostLeave(true);
            else setConfirm('leave');
          }}
          // Only once the server has ticket picks (its get_me then tells about Premium).
          onChooseOwn={me.data && 'isPremium' in me.data ? () => {
            setPickerOpen(false);
            setChooserOpen(true);
          } : undefined}
        />
      ) : null}
      {state.game ? (
        <TicketChooser
          gameId={state.game.id}
          visible={chooserOpen && !ended && state.game.status === 'lobby' && state.game.phase === 'tickets' && state.myTickets.length === 0}
          onClose={() => setChooserOpen(false)}
          onDone={() => {
            setChooserOpen(false);
            qc.invalidateQueries({ queryKey: roomKey(roomId) });
          }}
        />
      ) : null}
      {state && me.data ? (
        <HostLeaveSheet
          visible={hostLeave && !ended}
          state={state}
          meId={me.data.id}
          busy={hostLeaveBusy}
          endLabel={endLabel}
          onLeave={leaveAsHost}
          onEnd={() => {
            setHostLeave(false);
            setConfirm('end');
          }}
          onClose={() => setHostLeave(false)}
        />
      ) : null}
      <ConfirmModal
        visible={confirm !== null}
        icon={confirm === 'end' ? 'flag' : 'exit-outline'}
        gradient={confirm === 'end' ? undefined : BRAND_GRADIENT}
        title={confirm === 'end' ? endLabel : t('room.leave')}
        message={confirm === 'end' ? (notStarted ? t('room.dismissConfirm') : t('room.endRoomConfirm')) : t('room.leaveConfirm')}
        confirmLabel={confirm === 'end' ? endLabel : t('room.leave')}
        loading={confirmBusy}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  potStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#12041F',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(253,230,138,0.55)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  potPill: { backgroundColor: 'rgba(253,230,138,0.12)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  actionTile: { alignItems: 'center', gap: 6, paddingVertical: spacing.md, borderRadius: 16, borderWidth: 1.5 },
  actionIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  // A little taller: room to breathe around the code.
  // Taller, with the row centred in it: equal space above and below.
  header: { paddingBottom: spacing.lg, borderBottomLeftRadius: radius.md, borderBottomRightRadius: radius.md },
  infoTile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  // Poppins carries extra top/bottom padding on Android: drop it so the text sits centred.
  codeText: { includeFontPadding: false, textAlignVertical: 'center' },
  codePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  potCard: { borderRadius: radius.xl, padding: spacing.lg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  endedBanner: { borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center' },
  doneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(253,230,138,0.55)',
    padding: spacing.md,
    overflow: 'hidden',
  },
  doneIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  waitWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg },
  pulseGlow: { position: 'absolute', top: -5, left: -5, right: -5, bottom: -5, borderRadius: 26, backgroundColor: '#F5B700' },
  bigAction: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, height: 68, borderRadius: 22, paddingHorizontal: 12, overflow: 'hidden', borderWidth: 1.5, borderColor: '#B45309' },
  bigActionIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#3B1D00', alignItems: 'center', justifyContent: 'center' },
  // Same lettering as every other button (owner, 2026-12-18: the display font read too bold).
  bigActionTitle: { ...typography.h3, color: '#3B1D00' },
  bigActionArrow: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center' },
  readyCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 2 },
  waitingBox: { borderRadius: radius.md, padding: spacing.sm, marginTop: 4 },
  potCoin: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FDE68A',
    elevation: 6,
    shadowColor: '#B45309',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  readyRow: { paddingVertical: 4, alignItems: 'center' },
  rowPill: { alignSelf: 'center', paddingVertical: 4 },
  kick: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#DC2626',
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  stepDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  stepDotIn: { flex: 1, alignSelf: 'stretch', borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
  stepLine: { flex: 1, height: 2, borderRadius: 1, minWidth: 8 },
});
