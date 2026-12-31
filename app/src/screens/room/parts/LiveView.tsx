import { GlassSheen } from '@/components/GlassSheen';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { useAutoStrike } from '@/services/autoStrike';
import { PageBackground } from '@/components/PageBackground';
import { LeaveRoomButton } from '@/components/LeaveRoomButton';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { markPlayed } from '@/services/ads';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { BRAND_GRADIENT, ConfirmModal } from '@/components/ConfirmModal';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { Avatar } from '@/components/Avatar';
import { CalledBoard } from '@/components/CalledBoard';
import { formatRupees } from '@/components/Money';
import { isFreeRoom } from '@/state/stakeStore';
import { MiniBall, NumberBall } from '@/components/NumberBall';
import { PrizeList, PrizeRow } from '@/components/PrizeList';
import { TicketView } from '@/components/TicketView';
import { Card, BackButton, IconButton, Row, Segmented, T } from '@/components/ui';
import { useCaller } from '@/hooks/useCaller';
import { appendChat, roomKey } from '@/hooks/useRoom';
import { useNow } from '@/hooks/useNow';
import { roomService } from '@/services/roomService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { useMissedHint } from '@/state/missedHintStore';
import { useMarksStore } from '@/state/marksStore';
import { useSettingsStore } from '@/state/settingsStore';
import { celebrationOfAvatar, warmCelebrations } from '@/components/Celebration';
import { warmGameSounds } from '@/services/sounds';
import { useCelebrationStore } from '@/state/celebrationStore';
import { playStrikeSound } from '@/services/sounds';
import { ClaimCheck, useClaimCheckStore } from '@/state/claimCheckStore';
import { Button } from '@/components/ui';
import { isPrizeComplete, prizeCompletedAt, prizeNumbers, remainingFor } from '@/game/engine/ticket';
import { currentAppTheme, fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { Me, RoomState, Ticket } from '@/types/api';
import { StandingsList } from './StandingsList';
import { GameSettingsSheet } from './GameSettingsSheet';
import { PlayersPanel } from './PlayersPanel';
import { WatchPanel } from './WatchPanel';
import { usePauseRequestStore } from '@/state/pauseRequestStore';
import { RoomChat, useChatUnread } from './RoomChat';
import { gameLabel } from '@/utils/gameLabel';

type Tab = 'tickets' | 'players' | 'standings';
const NO_STRIKES: number[] = [];

function SectionTitle({ icon, title, note }: { icon: keyof typeof Ionicons.glyphMap; title: string; note?: string }) {
  const { colors } = useThemeColors();
  return (
    <Row gap={8} style={{ marginTop: spacing.xs }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: currentAppTheme().primary, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={14} color="#fff" />
      </View>
      <T variant="h3" style={{ flex: 1 }}>
        {title}
      </T>
      {note ? (
        <View style={{ backgroundColor: colors.surfaceAlt, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 }}>
          <T variant="smallBold" color={colors.primaryText ?? colors.primary}>
            {note}
          </T>
        </View>
      ) : null}
    </Row>
  );
}

export function LiveView({ state, me, serverNow, connected }: { state: RoomState; me: Me; serverNow: () => number; connected: boolean }) {
  useKeepAwake();
  // This game was played / watched live here: it may end with a between-games ad (never on history).
  if (state.game) markPlayed(state.game.id);
  const { t } = useTranslation();
  // Work out the winner celebrations ahead (mine + every pack ring in the room) so a win never stalls.
  const myCel = useSettingsStore((x) => x.celebration);
  const ringKeys = state.members.map((m) => m.avatarKey).join(',');
  const picks = useCelebrationStore((x) => x.byUser);
  const loadPicks = useCelebrationStore((x) => x.load);
  const memberIds = state.members.map((m) => m.userId).join(',');
  useEffect(() => {
    loadPicks(memberIds ? memberIds.split(',') : []);
  }, [memberIds, loadPicks]);
  useEffect(() => {
    if (!memberIds) return;
    const id = setInterval(() => void useCelebrationStore.getState().load(memberIds.split(','), true), 30_000);
    return () => clearInterval(id);
  }, [memberIds]);
  useEffect(() => {
    const cels = [myCel, ...state.members.map((m) => picks[m.userId] ?? celebrationOfAvatar(m.avatarKey))];
    warmCelebrations(cels);
    warmGameSounds(cels);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myCel, ringKeys, picks]);
  const { colors } = useThemeColors();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const caller = useCaller();
  const haptics = useSettingsStore((s) => s.haptics);
  useNow(500);
  const { room } = state;
  const game = state.game!;
  const [tab, setTab] = useState<Tab>('tickets');
  const marks = useMarksStore((s) => s.marks);
  const strike = useMarksStore((s) => s.strike);
  /** ticketId:prize pairs already sent, so a prize is claimed once per ticket. */
  const attempted = useRef(new Set<string>());

  const called = game.calledNumbers;
  const calledSet = useMemo(() => new Set(called), [called]);
  const last = called.length ? called[called.length - 1] : null;
  const previous = called.slice(-6, -1).reverse();

  /** Old rooms with the removed Auto rule: the server awards prizes, every called number shows struck. */
  const autoRule = room.claimMode === 'fair';
  /** Each player's own (game settings, 2026-12-09): manual taps or auto strike; auto hint (default on). */
  const strikeMode = useSettingsStore((s) => s.strikeMode);
  // Auto strike is premium (2026-12-24): only while allowed (a 24 h pass can run out mid-game).
  const autoAllowed = useAutoStrike().ok;
  const autoStrike = strikeMode === 'auto' && !autoRule && autoAllowed;
  const hintMode = useSettingsStore((s) => s.hintMode);
  const autoHint = useSettingsStore((s) => s.autoHint) && !autoRule && !autoStrike;
  const isHost = room.hostId === me.id;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const struckSets = useMemo(
    () =>
      state.myTickets.map((tk) =>
        autoRule
          ? new Set(tk.cells.filter((n) => n > 0 && calledSet.has(n)))
          : new Set((marks[tk.id] ?? NO_STRIKES).filter((n) => calledSet.has(n))),
      ),
    [state.myTickets, marks, calledSet, autoRule],
  );
  // "I have it too" pressed during this check: every called number not struck yet glows.
  const missedGame = useMissedHint((x) => x.gameId);
  const missedCall = useMissedHint((x) => x.call);
  const showMissed = missedGame === game.id && missedCall === called.length;
  const hintSets = useMemo(
    () =>
      showMissed
        ? state.myTickets.map((tk, i) => new Set(tk.cells.filter((n) => n > 0 && calledSet.has(n) && !struckSets[i].has(n))))
        : !autoHint
        ? null
        : hintMode === 'next'
          ? // Only the newest number, until the next one is called.
            state.myTickets.map((tk, i) => new Set(last !== null && tk.cells.includes(last) && !struckSets[i].has(last) ? [last] : []))
          : // Every called number, until it's struck.
            state.myTickets.map((tk, i) => new Set(tk.cells.filter((n) => n > 0 && calledSet.has(n) && !struckSets[i].has(n)))),
    [showMissed, autoHint, hintMode, last, state.myTickets, calledSet, struckSets],
  );

  const msToNext = game.nextCallAt ? new Date(game.nextCallAt).getTime() - serverNow() : 0;
  const waitingFirst = called.length === 0;

  /** After a strike: claim every prize this ticket's strikes now complete. */
  const tryClaims = useCallback(
    async (ticket: Ticket, struck: ReadonlySet<number>) => {
      for (const p of state.prizes) {
        const key = `${ticket.id}:${p.prize}`;
        if (attempted.current.has(key) || p.winners.some((w) => w.userId === me.id)) continue;
        if (!isPrizeComplete(ticket.cells, struck, p.prize)) continue;
        if (p.status !== 'open') {
          // Already won: worth claiming for a share — on the same number, or (Normal rule, during
          // the check) on an earlier number I was late to claim.
          if (p.status !== 'won') continue;
          const at = prizeCompletedAt(ticket.cells, called, p.prize);
          const late = room.checkClaims && game.checkOpen && at !== null && at <= (p.wonAtCall ?? 0);
          if (at !== p.wonAtCall && !late) continue;
        }
        attempted.current.add(key);
        try {
          const result = await roomService.claim(ticket.id, p.prize);
          const prizeName = t(`prizes.${p.prize}`);
          if (result === 'won' || result === 'shared') {
            caller.celebrate();
            showToast({
              variant: 'prize',
              title: t(result === 'won' ? 'game.claimWon' : 'game.claimShared', { prize: prizeName }),
            });
          } else if (result === 'already_claimed') {
            showToast({
              variant: 'info',
              title: t('game.claimTooLate', { prize: prizeName }),
            });
          } else if (result === 'too_late') {
            // Late claim on: finished earlier, but more numbers have passed than the room allows.
            showToast({
              variant: 'info',
              title: t('game.claimTooLateCalls', { prize: prizeName, count: room.lateClaimCalls }),
            });
          }
        } catch (err) {
          attempted.current.delete(key);
          showToast({ variant: 'error', title: errorMessage(err) });
        } finally {
          qc.invalidateQueries({ queryKey: roomKey(room.id) });
        }
      }
    },
    [state.prizes, me.id, called, caller, t, qc, room.id, room.lateClaimCalls],
  );

  // Uncalled numbers never reach here: the tile just wiggles (canStrike below).
  // The handlers read the latest values through a ref, so each ticket gets ONE stable function
  // and the memoized TicketView doesn't redraw on every countdown tick (twice a second).
  const latest = useRef({ struckSets, tryClaims, haptics, strike });
  latest.current = { struckSets, tryClaims, haptics, strike };
  const pressHandlers = useMemo(
    () =>
      state.myTickets.map((ticket, index) => (n: number) => {
        const cur = latest.current;
        if (cur.struckSets[index]?.has(n)) return;
        cur.strike(ticket.id, n);
        if (useSettingsStore.getState().strikeSound) playStrikeSound();
        if (cur.haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
        const next = new Set(cur.struckSets[index]);
        next.add(n);
        cur.tryClaims(ticket, next);
      }),
    [state.myTickets],
  );
  // Auto strike: every called number on my tickets is struck the moment it is called (and at once
  // when switched on), then claimed through the same path as a tap — so a win on the same number
  // as someone else is still shared, and late claims in a check still count.
  useEffect(() => {
    if (!autoStrike) return;
    const cur = latest.current;
    let any = false;
    state.myTickets.forEach((ticket, index) => {
      const have = cur.struckSets[index] ?? new Set<number>();
      const missing = ticket.cells.filter((n) => n > 0 && calledSet.has(n) && !have.has(n));
      if (!missing.length) return;
      any = true;
      missing.forEach((n) => cur.strike(ticket.id, n));
      cur.tryClaims(ticket, new Set([...have, ...missing]));
    });
    if (any && useSettingsStore.getState().strikeSound) playStrikeSound();
  }, [autoStrike, called.length, state.myTickets, calledSet]);
  const canStrike = useCallback((n: number) => calledSet.has(n), [calledSet]);

  const prizeRows: PrizeRow[] = state.prizes.map((p) => ({
    prize: p.prize,
    amount: Number(p.amount),
    status: p.status,
    winners: p.winners.map((w) => ({
      name: w.name,
      avatarKey: w.avatarKey,
      isMe: w.userId === me.id,
    })),
    remaining: state.myTickets.length
      ? Math.min(...state.myTickets.map((tk, i) => remainingFor(tk.cells, struckSets[i], p.prize)))
      : undefined,
  }));

  const stillToWin = prizeRows.filter((p) => p.status === 'open');
  const alreadyWon = prizeRows.filter((p) => p.status !== 'open');

  // Line prizes already won by anyone → a tick beside that row on every ticket (owner, 2026-12-17).
  const claimedLines = useMemo(
    () => (['line_1', 'line_2', 'line_3'] as const).map((k) => state.prizes.some((p) => p.prize === k && p.status !== 'open')),
    [state.prizes],
  );
  const claimedCols = useMemo(
    () => (['col_left', 'col_center', 'col_right'] as const).map((k) => state.prizes.some((p) => p.prize === k && p.status !== 'open')),
    [state.prizes],
  );

  // Prizes I won with each of my tickets (serial → prize keys): only those lines / columns wash out.
  const wonByTicket = useMemo(() => {
    const m = new Map<number, Set<string>>();
    for (const p of state.prizes)
      for (const w of p.winners)
        if (w.userId === me.id && w.ticketSerial != null) {
          const set = m.get(w.ticketSerial) ?? new Set<string>();
          set.add(p.prize);
          m.set(w.ticketSerial, set);
        }
    return m;
  }, [state.prizes, me.id]);

  const [chatOpen, setChatOpen] = useState(false);
  // Pause requests: live ones + the room state's (last minute), newer than the host's last dismiss.
  const liveAsks = usePauseRequestStore((s) => s.items);
  const dismissedAt = usePauseRequestStore((s) => s.dismissedAt);
  const dismissPause = usePauseRequestStore((s) => s.dismiss);
  const pauseAskers = [
    ...new Set(
      [...liveAsks.filter((r) => r.gameId === game.id), ...(state.pauseRequests ?? [])]
        .filter((r) => new Date(r.at).getTime() > dismissedAt && r.userId !== me.id)
        .map((r) => r.name.split(' ')[0]),
    ),
  ];
  const chatUnread = useChatUnread(room.id, me.id);
  const respondJoin = useMutation({
    mutationFn: ({ userId, accept }: { userId: string; accept: boolean }) => roomService.respondJoin(room.id, userId, accept),
    onSuccess: () => qc.invalidateQueries({ queryKey: roomKey(room.id) }),
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });
  const askPause = useMutation({
    mutationFn: () => roomService.requestPause(game.id),
    onSuccess: () => showToast({ variant: 'success', title: t('game.askPauseSent') }),
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });
  const togglePause = useMutation({
    mutationFn: () => roomService.setPaused(game.id, !game.paused),
    onSuccess: () => qc.invalidateQueries({ queryKey: roomKey(room.id) }),
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });
  // A check round (after a claim, or the last one after number 90) replaces the number header.
  const checking = game.checkOpen;

  // The timer bar stops where it is while the game is paused.
  const livePct = Math.max(0, Math.min(100, 100 - (msToNext / (room.callIntervalSeconds * 1000)) * 100));
  const frozenPct = useRef(livePct);
  if (!game.paused) frozenPct.current = livePct;
  const progressPct = game.paused ? frozenPct.current : livePct;

  const [confirmLeave, setConfirmLeave] = useState(false);
  // Camera (owner, 2026-12-06): a picture of my tickets (as they are struck now) to the room chat, after asking.
  const [confirmShare, setConfirmShare] = useState(false);
  const shareTickets = useMutation({
    mutationFn: () =>
      roomService.shareTickets(
        game.id,
        Object.fromEntries(state.myTickets.map((tk, i) => [tk.id, [...struckSets[i]]])),
        // My ticket look goes with the picture, so everyone sees my tickets as I see them.
        (() => {
          const st = useSettingsStore.getState();
          return { set: st.ticketSet ?? null, theme: st.ticketTheme ?? null, strike: st.strikeColor ?? null, shape: st.ticketShape ?? null };
        })(),
      ),
    onSuccess: (msg) => {
      appendChat(qc, room.id, msg);
      showToast({ variant: 'success', title: t('chat.ticketsSent') });
    },
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });
  const canShare = room.chatEnabled && state.myTickets.length > 0;
  const canAskPause = !isHost && state.myTickets.length > 0;
  const leave = () => setConfirmLeave(true);
  const [confirmLeaveRoom, setConfirmLeaveRoom] = useState(false);
  const [leavingRoom, setLeavingRoom] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageBackground />
      <LinearGradient colors={heroGradient} style={styles.top}>
        <HeaderStars top={insets.top} avoid={(w) => [{ x1: 0, y1: insets.top, x2: 112, y2: insets.top + 60 }, { x1: w - 112, y1: insets.top, x2: w, y2: insets.top + 60 }]} />
        <GoldLine />
        <SafeAreaView edges={['top']}>
          <Row
            style={{
              justifyContent: 'space-between',
              paddingHorizontal: spacing.md,
            }}
          >
            {/* Owner, 2026-12-06: back + ✋ on the left, camera + settings on the right, both sides the same
                width so the room name sits truly in the middle (the host gets an empty slot instead of ✋). */}
            <View style={styles.headSide}>
              <BackButton onPress={leave} />
              {canAskPause ? (
                <IconButton
                  icon="hand-left"
                  color="#fff"
                  size={20}
                  style={game.paused ? { opacity: 0.45 } : undefined}
                  onPress={() => !game.paused && !askPause.isPending && askPause.mutate()}
                  accessibilityLabel={t('game.askPause')}
                />
              ) : (
                <View style={styles.headSlot} />
              )}
            </View>
            <View style={{ alignItems: 'center', flex: 1, minWidth: 0, paddingHorizontal: 4 }}>
              <T variant="h3" color="#fff" numberOfLines={1} style={{ maxWidth: '100%' }}>
                {room.title}
              </T>
              <T variant="tiny" color={connected ? 'rgba(255,255,255,0.8)' : '#FDE68A'}>
                {connected ? gameLabel(room, game.gameNo) : t('game.reconnecting')}
              </T>
            </View>
            <View style={[styles.headSide, { justifyContent: 'flex-end' }]}>
              {canShare ? <IconButton icon="camera" color="#fff" size={20} onPress={() => setConfirmShare(true)} accessibilityLabel={t('chat.shareTickets')} /> : <View style={styles.headSlot} />}
              <IconButton icon="settings-sharp" color="#fff" size={20} onPress={() => setSettingsOpen(true)} accessibilityLabel={t('game.settings')} />
            </View>
          </Row>
          {checking ? (
            <ClaimHeader state={state} me={me} serverNow={serverNow} />
          ) : (
            <Row style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }} gap={spacing.lg}>
              <NumberBall number={last} size={112} />
              <View style={{ flex: 1 }}>
                {waitingFirst ? (
                  <>
                    <T variant="h2" color="#fff">
                      {t('game.getReady')}
                    </T>
                    <T color="rgba(255,255,255,0.85)">
                      {game.paused
                        ? t('game.paused')
                        : t('game.firstNumberIn', {
                            seconds: Math.max(0, Math.ceil(msToNext / 1000)),
                          })}
                    </T>
                  </>
                ) : (
                  <>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
                        <T variant="tiny" color="rgba(255,255,255,0.75)" style={{ letterSpacing: 1 }}>
                          {t('game.calledLabel').toUpperCase()}
                        </T>
                        <T variant="smallBold" color="#fff">
                          {called.length}/90
                        </T>
                      </View>
                      {isFreeRoom() ? null : (
                        <T variant="smallBold" color="#FDE68A">
                          {t('lobby.pot')} {formatRupees(game.pot)}
                        </T>
                      )}
                    </Row>
                    <View style={styles.progress}>
                      <View
                        style={{
                          height: '100%',
                          borderRadius: 3,
                          backgroundColor: colors.gold,
                          width: `${progressPct}%`,
                        }}
                      />
                    </View>
                    <Row gap={6} style={{ marginTop: spacing.sm }}>
                      {previous.map((n) => (
                        <MiniBall key={n} n={n} size={28} />
                      ))}
                    </Row>
                  </>
                )}
              </View>
            </Row>
          )}
        </SafeAreaView>
      </LinearGradient>

      {/* Host: people asking to join mid-game — accept / decline right here, the game goes on. */}
      {isHost && state.joinRequests.length ? (
        <View style={[styles.joinStrip, { backgroundColor: 'transparent', borderColor: colors.border }]}>
          <GlassSheen radius={radius.lg} />
          {state.joinRequests.map((r) => (
            <Row key={r.userId} gap={spacing.sm}>
              <Avatar avatarKey={r.avatarKey} size={30} />
              <T variant="smallBold" style={{ flex: 1 }} numberOfLines={1}>
                {t('game.wantsToJoin', { name: r.name.split(' ')[0] })}
              </T>
              <Pressable
                onPress={() => respondJoin.mutate({ userId: r.userId, accept: false })}
                disabled={respondJoin.isPending}
                style={[styles.joinBtn, { backgroundColor: colors.surfaceAlt }]}
                accessibilityLabel={t('join.decline')}
              >
                <Ionicons name="close" size={18} color={colors.error} />
              </Pressable>
              <Pressable
                onPress={() => respondJoin.mutate({ userId: r.userId, accept: true })}
                disabled={respondJoin.isPending}
                style={[styles.joinBtn, { backgroundColor: colors.success }]}
                accessibilityLabel={t('join.accept')}
              >
                <Ionicons name="checkmark" size={18} color="#fff" />
              </Pressable>
            </Row>
          ))}
        </View>
      ) : null}
      {/* Host: players asking to pause — stays until the host pauses or closes it. */}
      {isHost && pauseAskers.length && !game.paused ? (
        <View style={styles.pauseAsk}>
          <Ionicons name="hand-left" size={22} color="#fff" />
          <View style={{ flex: 1 }}>
            <T variant="smallBold" color="#fff" numberOfLines={2}>
              {t('game.pauseAsked', { name: pauseAskers.join(', ') })}
            </T>
          </View>
          <Pressable
            onPress={() => {
              dismissPause();
              togglePause.mutate();
            }}
            style={({ pressed }) => [styles.pauseAskBtn, { opacity: pressed ? 0.8 : 1 }]}
          >
            <Ionicons name="pause" size={14} color="#9A3412" />
            <T variant="smallBold" color="#9A3412">
              {t('game.pauseNow')}
            </T>
          </Pressable>
          <Pressable onPress={dismissPause} hitSlop={10} accessibilityLabel={t('common.close')}>
            <Ionicons name="close" size={20} color="#fff" />
          </Pressable>
        </View>
      ) : null}
      {game.paused ? (
        <Pressable
          onPress={isHost ? () => togglePause.mutate() : undefined}
          style={[styles.pausedBar, { backgroundColor: colors.warning }]}
        >
          <Ionicons name="pause-circle" size={18} color="#fff" />
          <T variant="smallBold" color="#fff">
            {isHost ? t('game.pausedHost') : t('game.paused')}
          </T>
        </Pressable>
      ) : null}
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.md }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'tickets', label: t('game.playTab') },
            { value: 'players', label: `${t('room.tabPlayers')} (${room.memberCount})`, dot: isHost && state.joinRequests.length > 0 },
            { value: 'standings', label: t('room.tabStandings') },
          ]}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: tab === 'tickets' ? spacing.sm : spacing.lg,
          paddingTop: spacing.md,
          gap: spacing.md,
          // Room for the floating buttons under the last card.
          paddingBottom: spacing.xxl + insets.bottom + 72,
        }}
      >
        {tab === 'tickets' ? (
          state.myTickets.length === 0 ? (
            // Watching this game (joined mid-game / no tickets): premium watch card, players, follow one (owner, 2026-12-13).
            <WatchPanel state={state} called={calledSet} last={last} />
          ) : (
            <>
              <T variant="small" muted center>
                {autoRule ? '🤖 ' + t('game.autoRuleHint') : autoStrike ? '⚡ ' + t('game.autoStrikeOn') : '👆 ' + t('game.tapToStrike')}
                {autoHint ? ' ' + t('game.autoHintOn') : ''}
              </T>
              {/* tickets sit closer together than the rest of the page (owner, 2026-12-25) */}
              <View style={{ gap: 2 }}>
              {state.myTickets.map((tk, i) => (
                <TicketView
                  key={tk.id}
                  cells={tk.cells}
                  marked={struckSets[i]}
                  // The glowing ring on the newest number is part of Auto hint — off means no rings.
                  lastCalled={autoHint ? last : null}
                  hinted={hintSets?.[i]}
                  onPressNumber={autoRule ? undefined : pressHandlers[i]}
                  canStrike={canStrike}
                  label={`#${tk.serial}`}
                  claimedLines={claimedLines}
                  claimedCols={claimedCols}
                  wonLines={(['line_1', 'line_2', 'line_3'] as const).map((k) => !!wonByTicket.get(tk.serial)?.has(k))}
                  wonCols={(['col_left', 'col_center', 'col_right'] as const).map((k) => !!wonByTicket.get(tk.serial)?.has(k))}
                />
              ))}
              </View>
            </>
          )
        ) : null}
        {/* Board and prizes sit right under the tickets: no switching tabs while numbers are called. */}
        {tab === 'tickets' ? (
          <View style={{ gap: spacing.md, paddingHorizontal: spacing.xs }}>
            <SectionTitle icon="grid" title={t('game.board')} note={t('game.calledOf', { count: called.length })} />
            <CalledBoard called={calledSet} last={last} />
            {stillToWin.length ? (
              <>
                <SectionTitle icon="gift" title={t('game.stillToWin')} note={String(stillToWin.length)} />
                <PrizeList rows={stillToWin} />
              </>
            ) : null}
            {alreadyWon.length ? (
              <>
                <SectionTitle icon="trophy" title={t('game.alreadyWon')} note={String(alreadyWon.length)} />
                <PrizeList rows={alreadyWon} />
              </>
            ) : null}
          </View>
        ) : null}
        {tab === 'players' ? <PlayersPanel state={state} me={me} /> : null}
        {tab === 'standings' ? <StandingsList roomId={room.id} meId={me.id} settle roomName={room.title} /> : null}
        {/* Out of the game on every tab (owner, 2026-12-16). */}
        <View style={{ paddingHorizontal: tab === 'tickets' ? spacing.xs : 0 }}>
          {isHost ? (
            <LeaveRoomButton label={t('game.exitScreen')} sub={t('game.leaveSub')} onPress={leave} />
          ) : (
            // a player (also one let in mid-game, watching) can leave the room itself, not only the screen
            <Row gap={spacing.sm}>
              <LeaveRoomButton compact label={t('game.exitScreen')} icon="arrow-back-circle" onPress={leave} />
              <LeaveRoomButton compact label={t('room.leave')} onPress={() => setConfirmLeaveRoom(true)} />
            </Row>
          )}
        </View>
      </ScrollView>
      {/* Floating buttons (owner, 2026-12-06): room chat bottom-right as in every game; the host's pause / resume bottom-left. Ask to pause is the ✋ in the header. */}
      {room.chatEnabled && !chatOpen ? (
        <Pressable
          onPress={() => setChatOpen(true)}
          accessibilityLabel={t('chat.title')}
          style={({ pressed }) => [styles.fab, { bottom: spacing.xl + insets.bottom, transform: [{ scale: pressed ? 0.94 : 1 }] }]}
        >
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fabInner}>
            <Ionicons name="chatbubbles" size={26} color="#fff" />
          </LinearGradient>
          {chatUnread > 0 ? (
            <View style={[styles.fabBadge, { backgroundColor: colors.pink }]}>
              <T variant="tiny" color="#fff">
                {chatUnread > 9 ? '9+' : chatUnread}
              </T>
            </View>
          ) : null}
        </Pressable>
      ) : null}
      {isHost ? (
        <Pressable
          onPress={() => {
            dismissPause();
            togglePause.mutate();
          }}
          disabled={togglePause.isPending}
          accessibilityLabel={game.paused ? t('game.resume') : t('game.pause')}
          style={({ pressed }) => [styles.fab, styles.fabLeft, { bottom: spacing.xl + insets.bottom, opacity: pressed || togglePause.isPending ? 0.8 : 1 }]}
        >
          <LinearGradient colors={game.paused ? ['#22C55E', '#15803D'] : ['#F59E0B', '#D97706']} style={styles.fabInner}>
            <Ionicons name={game.paused ? 'play' : 'pause'} size={28} color="#fff" />
          </LinearGradient>
        </Pressable>
      ) : null}
      {room.chatEnabled ? <RoomChat state={state} meId={me.id} showFab={false} open={chatOpen} onClose={() => setChatOpen(false)} /> : null}
      <GameSettingsSheet visible={settingsOpen} state={state} isHost={isHost} onClose={closeSettings} />
      <ConfirmModal
        visible={confirmShare}
        icon="camera"
        gradient={BRAND_GRADIENT}
        title={t('chat.shareTicketsTitle')}
        message={t('chat.shareTicketsMsg', { count: state.myTickets.length })}
        confirmLabel={t('chat.shareTicketsYes')}
        loading={shareTickets.isPending}
        onCancel={() => setConfirmShare(false)}
        onConfirm={() => {
          setConfirmShare(false);
          shareTickets.mutate();
        }}
      />
      <ConfirmModal
        visible={confirmLeaveRoom}
        icon="exit-outline"
        gradient={BRAND_GRADIENT}
        title={t('room.leave')}
        message={t('room.leaveConfirm')}
        confirmLabel={t('room.leave')}
        loading={leavingRoom}
        onCancel={() => setConfirmLeaveRoom(false)}
        onConfirm={async () => {
          setLeavingRoom(true);
          try {
            await roomService.leave(room.id);
            qc.invalidateQueries({ queryKey: ['myRooms'] });
            setConfirmLeaveRoom(false);
            navigation.goBack();
          } catch (err) {
            showToast({ variant: 'error', title: errorMessage(err) });
          } finally {
            setLeavingRoom(false);
          }
        }}
      />
      <ConfirmModal
        visible={confirmLeave}
        icon="exit-outline"
        gradient={BRAND_GRADIENT}
        title={t('game.leaveTitle')}
        message={t('game.leaveConfirm')}
        confirmLabel={t('common.ok')}
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => {
          setConfirmLeave(false);
          navigation.goBack();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingBottom: spacing.lg },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    borderRadius: 32,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  fabLeft: { right: undefined, left: spacing.lg },
  headSide: { width: 92, flexDirection: 'row', alignItems: 'center', gap: 8 },
  headSlot: { width: 42, height: 42 },
  fabBadge: { position: 'absolute', top: -2, right: -2, minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  fabInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimBox: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(253,230,138,0.75)',
    overflow: 'hidden',
  },
  bell: { fontSize: 34 },
  joinStrip: { marginHorizontal: spacing.md, marginTop: spacing.sm, borderWidth: 1, borderRadius: radius.lg, padding: spacing.sm, gap: spacing.sm },
  joinBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  pauseAsk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#EA580C',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  pauseAskBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFEDD5', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  checkedBtn: { height: 40, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  checkedDone: { backgroundColor: 'rgba(22,163,74,0.28)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  notice: { marginTop: 6, backgroundColor: '#FFF7D6', borderRadius: radius.md, paddingVertical: 5, paddingHorizontal: 8 },
  waitChip: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 999, paddingLeft: 3, paddingRight: 9, paddingVertical: 3 },
  pendingBox: { marginTop: spacing.sm, borderRadius: radius.md, padding: spacing.sm, gap: 6 },
  pendingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 999,
    paddingLeft: 9,
    paddingRight: 3,
    paddingVertical: 3,
  },
  pendingKick: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  checkBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  pausedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  progress: {
    height: 6,
    borderRadius: 3,
    marginTop: spacing.sm,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
});

/**
 * A check round (Normal rule after a claim, or the last check after number 90). It replaces
 * the number header: everything claimed on this number grouped by player ("Mani — First Line &
 * Second Line"), a countdown (or "until everyone is ready"), and for each player:
 *  - "I have it too!" — claims every prize their tickets completed (striking missed numbers),
 *  - "Checked" — nothing more for me.
 * The host sees who hasn't checked yet, can remove them, or continue the game.
 * Players can keep striking numbers they missed on their tickets below meanwhile.
 */
function ClaimHeader({ state, me, serverNow }: { state: RoomState; me: Me; serverNow: () => number }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const marks = useMarksStore((s) => s.marks);
  const { room } = state;
  const game = state.game!;
  const called = game.calledNumbers;
  const isHost = room.hostId === me.id;
  const final = game.finalCheck;
  const claims = state.prizes.filter((p) => p.status === 'won');
  const callIndex = claims[0]?.wonAtCall ?? called.length;
  const number = called[callIndex - 1] ?? null;
  const unlimited = room.checkSeconds === 0 && room.checkClaims;
  const msLeft = Math.max(0, (game.nextCallAt ? new Date(game.nextCallAt).getTime() : 0) - serverNow());
  const total = Math.max(1, (final ? Math.max(room.checkSeconds, 15) : room.checkSeconds) * 1000);
  const checked = new Set(state.checkedUserIds);
  const iChecked = checked.has(me.id);
  const pending = state.members.filter((m) => m.tickets > 0 && !checked.has(m.userId));
  const refresh = () => qc.invalidateQueries({ queryKey: roomKey(room.id) });
  const onError = (err: unknown) => showToast({ variant: 'error', title: errorMessage(err) });

  // Group the claims by player.
  const byPlayer = new Map<string, { name: string; avatarKey: string; prizes: string[] }>();
  claims.forEach((p) =>
    p.winners.forEach((w) => {
      const e = byPlayer.get(w.userId) ?? { name: w.userId === me.id ? t('common.you') : w.name, avatarKey: w.avatarKey, prizes: [] };
      e.prizes.push(t(`prizes.${p.prize}`));
      byPlayer.set(w.userId, e);
    }),
  );

  const enter = useRef(new Animated.Value(0)).current;
  const bell = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bell, { toValue: 1, duration: 140, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bell, { toValue: -1, duration: 280, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bell, { toValue: 0, duration: 140, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.delay(1100),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [enter, bell]);

  /** Claim everything my tickets completed: open prizes, or a share of one won on the same number. */
  /**
   * Claim = only what the player's OWN strikes complete (nothing is struck for them). A prize
   * that's still open, or a share of one won on this number / later than my completion
   * (Normal rule) — e.g. Fast 5 plus another line or Full Housie on the same number.
   * If their ticket has it but some numbers aren't struck yet, they're asked to strike them first.
   */
  /** What "I have it too" found (shown inside the header, not as a passing toast). */
  const [notice, setNotice] = useState<'strikeFirst' | 'late' | 'none' | null>(null);
  const showClaim = state.myTickets.length > 0 && !iChecked && room.claimMode !== 'fair';
  const claimMine = useMutation({
    mutationFn: async () => {
      let best: 'none' | 'shared' | 'late' | 'strikeFirst' = 'none';
      const calledSet = new Set(called);
      // Any called number on my tickets not struck yet? Make them glow so I can tap them.
      const missedAny = state.myTickets.some((tk) => tk.cells.some((n) => n > 0 && calledSet.has(n) && !(marks[tk.id] ?? []).includes(n)));
      if (missedAny) useMissedHint.getState().set(game.id, called.length);
      for (const tk of state.myTickets) {
        const struck = new Set((marks[tk.id] ?? []).filter((n) => calledSet.has(n)));
        for (const p of state.prizes) {
          const at = prizeCompletedAt(tk.cells, called, p.prize);
          if (at === null) continue;
          if (p.status === 'won' ? at > (p.wonAtCall ?? 0) : p.status !== 'open') continue;
          if (!isPrizeComplete(tk.cells, struck, p.prize)) {
            if (best === 'none') best = 'strikeFirst';
            continue;
          }
          const r = await roomService.claim(tk.id, p.prize);
          if (r === 'won' || r === 'shared' || r === 'already_yours') best = 'shared';
          else if (best !== 'shared' && (r === 'already_claimed' || r === 'too_late')) best = 'late';
        }
      }
      return best;
    },
    onSuccess: (r) => {
      if (r === 'shared') {
        setNotice(null);
        showToast({ variant: 'prize', title: t('game.claimedYours') });
      } else setNotice(r);
      refresh();
    },
    onError,
  });
  const kick = useMutation({ mutationFn: (userId: string) => roomService.removeMember(room.id, userId), onSuccess: refresh, onError });

  return (
    <Animated.View
      style={[
        styles.claimBox,
        { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }] },
      ]}
    >
      {/* The app theme's own card colours (owner, 2026-12-11: everything in the chosen theme). */}
      <LinearGradient
        colors={[currentAppTheme().hero[1], currentAppTheme().createCard[0], currentAppTheme().createCard[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radius.lg }]}
      />
      <Row gap={spacing.sm}>
        <Animated.Text
          style={[styles.bell, { transform: [{ rotate: bell.interpolate({ inputRange: [-1, 1], outputRange: ['-16deg', '16deg'] }) }] }]}
        >
          {final ? '🏁' : '🔔'}
        </Animated.Text>
        <T variant="tiny" color="#FDE68A" style={{ letterSpacing: 1, flex: 1 }}>
          {(final ? t('game.finalCheckLabel') : t('game.claimedLabel')).toUpperCase()}
        </T>
        {number !== null && byPlayer.size ? <MiniBall n={number} size={38} /> : null}
      </Row>

      {/* Who claimed what — with their photo. */}
      {byPlayer.size ? (
        <View style={{ gap: 6, marginTop: 6 }}>
          {[...byPlayer.values()].map((p) => (
            <Row key={p.name} gap={spacing.sm}>
              <Avatar avatarKey={p.avatarKey} size={34} ring="#FDE68A" />
              <View style={{ flex: 1 }}>
                <T variant="h3" color="#fff" numberOfLines={1}>
                  {p.name}
                </T>
                <T variant="small" color="rgba(255,255,255,0.9)" numberOfLines={1}>
                  {t('game.claimedPrizes', { prizes: p.prizes.join(' & ') })}
                </T>
              </View>
            </Row>
          ))}
        </View>
      ) : (
        <T variant="h3" color="#fff" style={{ marginTop: 6 }}>
          {final ? t('game.finalCheckTitle') : t('game.checkTitleGeneric')}
        </T>
      )}

      <View style={{ marginTop: spacing.sm, gap: 4 }}>
        {unlimited ? null : (
          <View style={styles.checkBar}>
            <View
              style={{ height: '100%', borderRadius: 4, backgroundColor: '#FDE68A', width: `${Math.min(100, (msLeft / total) * 100)}%` }}
            />
          </View>
        )}
        <T variant="tiny" color="rgba(255,255,255,0.85)">
          {unlimited
            ? t('game.waitingEveryone', { count: pending.length })
            : t('game.checkSecondsLeft', { count: Math.ceil(msLeft / 1000) })}
        </T>
      </View>

      {/* After "I have it too": what to do next, right here (not a passing toast). */}
      {notice ? (
        <Row gap={6} style={styles.notice}>
          <T style={{ fontSize: 14, lineHeight: 18 }}>{notice === 'strikeFirst' ? '📝' : notice === 'late' ? '⏱️' : '🔍'}</T>
          <T variant="tiny" color="#0F172A" style={{ flex: 1, fontFamily: fonts.semibold }} numberOfLines={2}>
            {notice === 'strikeFirst'
              ? t('game.strikeMissedFirst')
              : notice === 'late'
                ? t('game.claimTooLateAny')
                : t('game.nothingToClaim')}
          </T>
        </Row>
      ) : null}

      {/* Only "I have it too" (owner, 2026-12-08: no Checked button) — the round simply runs for the
          check time; whoever has the prize too taps this in that time. */}
      {showClaim ? (
        <Pressable
          onPress={() => claimMine.mutate()}
          disabled={claimMine.isPending}
          style={({ pressed }) => [{ marginTop: spacing.sm, opacity: pressed || claimMine.isPending ? 0.8 : 1 }]}
        >
          <LinearGradient colors={['#FDE68A', '#F5B700']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.checkedBtn}>
            <Ionicons name="hand-left" size={17} color="#3B1D00" />
            <T variant="smallBold" color="#3B1D00" numberOfLines={1}>
              {final ? t('game.claimMine') : t('game.checkHaveIt')}
            </T>
          </LinearGradient>
        </Pressable>
      ) : null}

    </Animated.View>
  );
}
