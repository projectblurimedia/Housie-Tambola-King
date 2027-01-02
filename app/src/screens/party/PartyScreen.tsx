import { useWinnerStore } from '@/state/winnerStore';
import React, { useEffect, useRef, useState } from 'react';
import { drawLook } from './parts/drawLooks';
import { drawUiOf } from './parts/drawUi';
import { afterGame, markPlayed } from '@/services/ads';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Button, EmptyState, IconButton, Loading, Row, Screen, T } from '@/components/ui';
import { partyKey, useParty, type PartyEvent } from '@/hooks/useParty';
import { isBoardGame, partyService, type PartyOptions, type PartyPlayer, type PartyState, type ShowItem } from '@/services/partyService';
import { errorMessage } from '@/localization/errorMessages';
import { useSettingsStore } from '@/state/settingsStore';
import { SPY_CARDS } from '@/theme/premiumCards';
import { showToast } from '@/state/toastStore';
import { spacing, ThemeOverride } from '@/theme';
import type { ScreenProps } from '@/navigation/types';
import { PartyFinished, PartyLobby, useNow } from './parts/PartyCommon';
import { PartyScoresPage, PartyTabsProvider, type PartyTab } from './parts/PartyTabs';
import { SpyBoard } from './parts/SpyBoard';
import { ShowBoard } from './parts/ShowBoard';
import { LudoBoard, LudoPreload } from './parts/LudoBoard';
import { RushBoard } from './parts/RushBoard';
import { DrawBoard, type DrawFeedItem } from './parts/DrawBoard';
import { BizBoard, BizColorButton } from './parts/BizBoard';
import { CategoryPicker } from './parts/CategoryPicker';
import { PARTY_LOOK, PARTY_THEME } from './parts/Premium';
import { PartyTopBar } from './parts/PartyTopBar';
import { RulesModal } from './parts/RulesModal';
import { PartyWinner, partyWinShown } from './parts/PartyWinner';
import { NextRoundBar, RoundBanner, noteRound, noteWinPause, useRoundBannerUp } from './parts/RoundBanner';
import { PartyChat } from './parts/PartyChat';
import { JoinRequests, PartyWaiting } from './parts/PartyJoinParts';
import { toAppError } from '@/services/errors';
import { PartyMenu } from './parts/PartyMenu';
import { LeaveRoomButton } from '@/components/LeaveRoomButton';
import { useMyBoards } from './parts/GameBoards';
import { playGameSound, withTap, setActivePartyKind } from '@/services/sounds';

const buzz = (kind: 'light' | 'heavy' | 'success') => {
  if (!useSettingsStore.getState().haptics) return;
  if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  else Haptics.impactAsync(kind === 'heavy' ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
};

/** One party game: lobby → rounds → final scores, all live. */
export function PartyScreen(props: ScreenProps<'Party'>) {
  // Reads the cached game (filled by useParty inside) to theme the whole screen in its colours.
  const cached = useQuery<PartyState>({ queryKey: partyKey(props.route.params.partyId), enabled: false });
  // Before the game loads, the kind passed by the opener keeps Housie's colours from flashing.
  const kind = cached.data?.game.kind ?? props.route.params.kind;
  return (
    <ThemeOverride colors={kind ? PARTY_THEME[kind].palette : null}>
      <PartyContent {...props} />
    </ThemeOverride>
  );
}

function PartyContent({ navigation, route }: ScreenProps<'Party'>) {
  const { partyId } = route.params;
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'leave' | 'end' | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  // Game / Scores while a game is played (owner, 2026-12-29); Find the Spy has its own tabs.
  const [ptab, setPtab] = useState<PartyTab>('game');
  const soundsOn = useSettingsStore((x) => x.sounds);
  const setSettings = useSettingsStore((x) => x.set);
  /** Chat panel open / closed (PartyChat reports it; nothing floats over the game any more). */
  const [, setChatOpen] = useState(false);
  /** Draw & Guess opens the chat from its own button in the guess row. */
  const [chatKey, setChatKey] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  /** This phone is already leaving (its own End / Leave) — don't go back twice. */
  const leaving = useRef(false);

  // Draw & Guess: the guess feed (wrong guesses, who got it).
  const [feed, setFeed] = useState<DrawFeedItem[]>([]);
  const pushFeed = (item: Omit<DrawFeedItem, 'key'>) => setFeed((f) => [...f.slice(-60), { ...item, key: Date.now() + Math.random() }]);
  const onEvent = (e: PartyEvent) => {
    if (e.type === 'guess') pushFeed({ kind: 'guess', userId: e.userId, text: e.text });
    if (e.type === 'guessed') {
      pushFeed({ kind: 'guessed', userId: e.userId, text: '', points: e.points });
      if (e.userId !== qc.getQueryData<PartyState>(partyKey(partyId))?.me.userId) playGameSound('drawDing');
    }
    // Someone is one letter off: everyone sees it (not what they typed).
    if (e.type === 'nearly' && e.userId !== qc.getQueryData<PartyState>(partyKey(partyId))?.me.userId) pushFeed({ kind: 'nearly', userId: e.userId, text: e.text });
    // Entries are paid at the start and the pot at the end: refresh the coin balance.
    if (e.type === 'round' || e.type === 'finished' || e.type === 'closed') qc.invalidateQueries({ queryKey: ['me'] });
    // A finished game is saved in Your games.
    if (e.type === 'finished') qc.invalidateQueries({ queryKey: ['myParties'] });
    if (e.type === 'joinRequest' && qc.getQueryData<PartyState>(partyKey(partyId))?.game.hostId === qc.getQueryData<PartyState>(partyKey(partyId))?.me.userId) {
      buzz('light');
      showToast({ variant: 'info', title: t('party.wantsToJoin', { name: e.name }) });
    }
    if (e.type === 'show') buzz(e.first ? 'heavy' : 'light');
    else if (e.type === 'reveal' || e.type === 'finished') buzz('success');
    else if (e.type === 'round') buzz('light');
    // A series game was won: say who, then the next game starts.
    if (e.type === 'roundWon') {
      const cur = qc.getQueryData<PartyState>(partyKey(partyId));
      const names = e.winners.map((id) => (id === cur?.me.userId ? t('party.you') : cur?.players.find((p) => p.userId === id)?.name ?? '')).filter(Boolean);
      buzz('success');
      showToast({ variant: 'success', title: t('party.board.roundWon', { name: names.join(' & '), n: e.roundNo }) });
    }
    if (e.type === 'closed' && !leaving.current) {
      leaving.current = true;
      showToast({ variant: 'info', title: t('party.closed') });
      navigation.goBack();
    }
  };
  const party = useParty(partyId, onEvent);
  const state = party.data;
  // this game's ☰ menu sound switches apply while its screen is open
  const gameKind = state?.game.kind ?? null;
  useEffect(() => {
    setActivePartyKind(gameKind);
    return () => setActivePartyKind(null);
  }, [gameKind]);
  // Draw & Guess: send my own paper once I am in the game (everyone sees the drawer's paper).
  const myDraw = useMyBoards().draw;
  const drawKind = state?.game.kind === 'draw' && state.game.status !== 'finished' && state.players.some((pl) => pl.userId === state.me.userId);
  const sentLook = (state?.game.options as { looks?: Record<string, number> } | undefined)?.looks?.[state?.me.userId ?? ''];
  useEffect(() => {
    if (!drawKind || sentLook === myDraw) return;
    partyService.drawSetLook(partyId, myDraw).catch(() => undefined);
  }, [drawKind, sentLook, myDraw, partyId]);
  // Colour Rush / Find the Spy: send my own card look too (everyone sees each player's own backs / secret card).
  const myRush = useMyBoards().rush;
  const mySpyKey = useSettingsStore((st) => st.spyCard);
  const mySpy = SPY_CARDS.find((c) => c.key === mySpyKey)?.code ?? '';
  const lookKind = state && state.game.status !== 'finished' && state.players.some((pl) => pl.userId === state.me.userId) ? state.game.kind : null;
  const opts = state?.game.options as { rushLooks?: Record<string, number>; spyCards?: Record<string, string | null> } | undefined;
  const sentRush = opts?.rushLooks?.[state?.me.userId ?? ''];
  const sentSpy = opts?.spyCards?.[state?.me.userId ?? ''] ?? '';
  useEffect(() => {
    if (lookKind === 'rush' && sentRush !== myRush) partyService.partySetLook(partyId, 'rush', String(myRush)).catch(() => undefined);
    if (lookKind === 'spy' && sentSpy !== mySpy) partyService.partySetLook(partyId, 'spy', mySpy).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookKind, sentRush, myRush, sentSpy, mySpy, partyId]);
  const playing = state?.game.status === 'playing';
  const now = useNow(playing);
  // Hide & Hunt counts down to the phase's end (its deadline also marks walkers arriving).
  const seconds =
    state?.game.kind === 'draw' && state.game.phase !== 'reveal' ? party.secondsTo(state.game.state.ends, now) : party.secondsLeft(now);

  // Turn timer sounds in every party game (owner, 2026-12-23): a tick for each of the last 5 seconds of
  // MY turn (Draw & Guess: everyone's last 5 seconds), and a buzz whenever someone misses a turn.
  const gs = state?.game.state as { turn?: unknown; picker?: unknown; misses?: Record<string, number> } | undefined;
  const meId = state?.me.userId;
  const dg = state?.game.state as { drawer?: string; guessed?: Record<string, unknown> } | undefined;
  // Draw & Guess: only while drawing goes on, for the drawer and those still guessing.
  const drawClock = state?.game.kind === 'draw' && state.game.phase === 'draw' && !!meId && (dg?.drawer === meId || !dg?.guessed?.[meId]);
  // Business: in prison / on Vacation the turn ends by itself — nothing to hurry for, so no ticking.
  const autoEnding = state?.game.kind === 'biz' && (state.game.state as { autoEnd?: number }).autoEnd === state.game.turnNo;
  const myClock = !!state && playing && !autoEnding && state.game.phase !== 'reveal' && (state.game.kind === 'draw' ? drawClock : gs?.turn === meId || gs?.picker === meId);
  // A line in the guesses when a new player starts drawing, so everyone knows whose drawing the
  // guesses under it are for (owner, 2027-01-02).
  const drawTurnRef = useRef('');
  const drawTurnKey = state?.game.kind === 'draw' && state.game.phase === 'draw' && dg?.drawer ? `${state.game.id}:${(state.game.state as { turn?: number }).turn ?? 0}:${dg.drawer}` : '';
  useEffect(() => {
    if (!drawTurnKey || drawTurnRef.current === drawTurnKey) return;
    drawTurnRef.current = drawTurnKey;
    pushFeed({ kind: 'turn', userId: dg?.drawer, text: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawTurnKey]);
  const lastTick = useRef<number | null>(null);
  useEffect(() => {
    if (!myClock || seconds == null || seconds < 1 || seconds > 5) {
      lastTick.current = null;
      return;
    }
    if (lastTick.current === seconds) return;
    lastTick.current = seconds;
    playGameSound('tick');
  }, [myClock, seconds]);
  const missTotal = Object.values(gs?.misses ?? {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const lastMiss = useRef<number | null>(null);
  useEffect(() => {
    if (!state) return;
    if (lastMiss.current != null && missTotal > lastMiss.current) playGameSound('missed');
    lastMiss.current = missTotal;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missTotal, partyId]);

  // Somebody leaves, goes bankrupt or is voted out: a sound and a line for everyone (owner, 2027-01-02).
  const activeWas = useRef<Record<string, boolean>>({});
  const activeSig = state?.players.map((p) => `${p.userId}:${p.active}`).join(',') ?? '';
  useEffect(() => {
    if (!state) return;
    const before = activeWas.current;
    activeWas.current = Object.fromEntries(state.players.map((p) => [p.userId, p.active]));
    if (state.game.status !== 'playing') return;
    const gone = state.players.filter((p) => p.userId !== meId && before[p.userId] && !p.active);
    if (!gone.length) return;
    playGameSound('playerLeft');
    showToast({ variant: 'info', title: t('party.playerLeft', { name: gone.map((p) => p.name).join(', ') }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSig]);
  const outWas = useRef<string[] | null>(null);
  const bizState = state?.game.kind === 'biz' ? (state.game.state as { out?: string[]; outWhy?: Record<string, string> }) : null;
  const outSig = (bizState?.out ?? []).join(',');
  useEffect(() => {
    if (!bizState || !state) return;
    const before = outWas.current;
    outWas.current = bizState.out ?? [];
    if (!before) return;
    const fresh = (bizState.out ?? []).filter((u) => !before.includes(u) && bizState.outWhy?.[u] !== 'left');
    if (!fresh.length) return;
    playGameSound('bizBust');
    buzz('heavy');
    const u = fresh[0];
    if (u !== meId) showToast({ variant: 'info', title: t(`party.biz.logOut_${bizState.outWhy?.[u] ?? 'broke'}`, { name: state.players.find((p) => p.userId === u)?.name ?? '' }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outSig, state?.game.kind]);

  /** Run an action; refresh the state after it (broadcasts also do). */
  const act = async (fn: () => Promise<void>, opts?: { optimistic?: (s: PartyState) => PartyState }): Promise<boolean> => {
    if (opts?.optimistic) qc.setQueryData<PartyState>(partyKey(partyId), (old) => (old ? opts.optimistic!(old) : old));
    setBusy(true);
    try {
      await fn();
      return true;
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
      return false;
    } finally {
      setBusy(false);
      qc.invalidateQueries({ queryKey: partyKey(partyId) });
    }
  };

  // Fast taps (Show category, card to pass): show the latest choice at once, send only the latest
  // after a short pause, and ignore replies to older taps — so the selection never jumps back.
  const [pendingOptions, setPendingOptions] = useState<PartyOptions | null>(null);
  const [pendingPick, setPendingPick] = useState<number | null>(null);
  /** Show: my card on its way to the server. */
  const passing = useRef<Promise<unknown>>(Promise.resolve());
  const optSeq = useRef(0);
  const optTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (optTimer.current) clearTimeout(optTimer.current);
    },
    [],
  );
  const chooseCategory = (category: string, items: ShowItem[] | null, catTitle: string | null) => {
    setPendingOptions(category === 'custom' ? { category, items: items ?? [], title: catTitle ?? '' } : { category });
    const seq = ++optSeq.current;
    if (optTimer.current) clearTimeout(optTimer.current);
    optTimer.current = setTimeout(async () => {
      try {
        await partyService.setOptions(partyId, category, items, catTitle);
      } catch (err) {
        if (seq === optSeq.current) {
          showToast({ variant: 'error', title: errorMessage(err) });
          setPendingOptions(null);
        }
        return;
      }
      if (seq !== optSeq.current) return;
      await qc.invalidateQueries({ queryKey: partyKey(partyId) });
      if (seq === optSeq.current) setPendingOptions(null);
    }, 350);
  };
  // A new turn (cards passed) starts with no pick.
  const turnKey = `${state?.game.roundNo}:${state?.game.turnNo}`;
  useEffect(() => {
    setPendingPick(null);
  }, [turnKey]);

  const leave = async () => {
    setConfirm(null);
    leaving.current = true;
    await partyService.leave(partyId).catch(() => undefined);
    qc.invalidateQueries({ queryKey: ['myParties'] });
    navigation.goBack();
  };

  // Game over: the result stays (owner, 2026-12-01: no leaving by itself — the game is saved in
  // Your games like a Housie room); the host can Play again.
  // Royal Pachisi: the winning move keeps the board on screen until the last token has walked home
  // (LudoBoard onWinShown) — only then the result and winner card.
  const wasPlaying = useRef(false);
  if (state?.game.status === 'playing') wasPlaying.current = true;
  const lastMove = (state?.game.state as { last?: { at?: number; to?: number } } | undefined)?.last;
  const [celebratedAt, setCelebratedAt] = useState<number | undefined>(undefined);
  const lastAct = (state?.game.state as { last?: { action?: string } } | undefined)?.last?.action;
  const holdWin =
    (state?.game.kind === 'ludo' && state.game.status === 'finished' && wasPlaying.current && lastMove?.to === 56 && celebratedAt !== lastMove?.at) ||
    // Colour Rush: the winning card is thrown down from the winner's seat and they cheer first (RushBoard onWinShown)
    (state?.game.kind === 'rush' && state.game.status === 'finished' && wasPlaying.current && lastAct === 'play' && celebratedAt !== lastMove?.at);
  useEffect(() => {
    if (!holdWin) return;
    // Never hold longer than the longest walk + celebration.
    const id = setTimeout(() => setCelebratedAt(lastMove?.at), 14000);
    return () => clearTimeout(id);
  }, [holdWin, lastMove?.at]);
  const finished = state?.game.status === 'finished' && !holdWin;
  const winCardUp = useWinnerStore((st) => st.queue.length > 0);
  useEffect(() => {
    if (finished) qc.invalidateQueries({ queryKey: ['myParties'] });
  }, [finished, qc]);
  // A full-screen ad once the result is up (admin Ads page: every N games, M minutes apart).
  useEffect(() => {
    if (!finished || !partyId || !wasPlaying.current) return;
    const key = `party:${partyId}:${Date.now()}`;
    markPlayed(key);
    const id = setTimeout(() => afterGame(key), 4000);
    return () => clearTimeout(id);
  }, [finished, partyId]);

  // The room's name like Housie's (else the game's name).
  const title = state ? state.game.title || t(`party.${state.game.kind}.title`) : '';
  // Every state of this screen (loading, closed, finished) keeps the game's own colours.
  const kind = state?.game.kind ?? qc.getQueryData<PartyState>(partyKey(partyId))?.game.kind ?? route.params.kind;
  const look = kind ? PARTY_LOOK[kind] : undefined;
  const page = kind ? PARTY_THEME[kind].page : undefined;

  // While "Round N" is up the board shows behind it, still: no touches, no clock, no pop-ups; the game
  // (the deal, the first turn) starts when the banner is over (owner, 2027-01-02).
  // Somebody has just won: the game waits while their celebration plays (state.pauseUntil from the server).
  const pauseUntil = Number((state?.game.state as { pauseUntil?: number } | undefined)?.pauseUntil ?? 0);
  if (playing && pauseUntil) noteWinPause(pauseUntil, party.secondsTo(pauseUntil, Date.now()) * 1000);
  const roundHide = useRoundBannerUp();
  if (party.isLoading) {
    return (
      <Screen title="" headerColors={look?.colors} backgroundColors={page}>
        <Loading />
      </Screen>
    );
  }
  // A private game I asked to join: wait for the host here.
  if (!state && party.error && toAppError(party.error).code === 'NOT_A_MEMBER') {
    return (
      <Screen title={kind ? t(`party.${kind}.title`) : ''} headerColors={look?.colors} backgroundColors={page}>
        <PartyWaiting partyId={partyId} kind={kind} onIn={() => party.refetch()} onBack={() => navigation.goBack()} />
      </Screen>
    );
  }
  if (!state || state.game.status === 'closed') {
    return (
      <Screen title={title} headerColors={look?.colors} backgroundColors={page}>
        <EmptyState
          icon="close-circle-outline"
          title={party.error ? errorMessage(party.error) : t('party.closed')}
          action={<Button title={t('common.back')} onPress={() => navigation.goBack()} />}
        />
      </Screen>
    );
  }

  const g = state.game;
  // the round banner's hold goes up before the boards render (no turn opens in the same frame)
  noteRound(g.id, g.roundNo, g.rounds, g.turnNo, g.status === 'playing');
  // Hide & Hunt is played full screen (move pad + fire button), not in a scrolling page.
  // Draw & Guess is played full screen (the canvas takes touches), not in a scrolling page.
  const huntLive = g.kind === 'draw' && g.status === 'playing';
  // Draw & Guess on a pack paper: the header takes the pack's colours too (the drawer's paper).
  const dOpts = g.options as { looks?: Record<string, number>; look?: number };
  const dDrawer = (g.state as { drawer?: string }).drawer;
  const drawPackUi = huntLive ? drawLook(dDrawer && dOpts.looks?.[dDrawer] != null ? dOpts.looks[dDrawer] : dDrawer && dDrawer === g.hostId ? (dOpts.look ?? 0) : 0) : null;
  // The page keeps the app theme (owner, 2026-12-29): only the board and its tray change with the drawer's paper.
  const drawHeader = null as readonly [string, string, ...string[]] | null;
  // Business: my colour sits top-right in the header (lobby and game) while I'm in.
  const rushLive = g.kind === 'rush' && (g.status === 'playing' || holdWin);
  const bizColor =
    g.kind === 'biz' && g.status !== 'finished' && state.players.some((p) => p.userId === state.me.userId && p.active) && !(g.state.out ?? []).includes(state.me.userId);
  return (
    <View style={{ flex: 1 }}>
    <Screen scroll={!huntLive} padded={!huntLive} title={rushLive || g.status === 'playing' ? undefined : title} headerColors={drawHeader ?? PARTY_LOOK[g.kind].colors} backgroundColors={drawHeader ?? PARTY_THEME[g.kind].page} sideWidth={bizColor && g.status === 'playing' ? 138 : undefined} right={
        // One menu (owner, 2026-12-01): rules, the four sound switches, Leave game.
        <Row gap={6}>
          {bizColor ? (
            <BizColorButton
              state={state}
              onPick={(c, silent) =>
                silent
                  ? partyService
                      .bizSetToken(partyId, c)
                      .catch(() => undefined)
                      .finally(() => qc.invalidateQueries({ queryKey: partyKey(partyId) }))
                  : act(() => partyService.bizSetToken(partyId, c))
              }
            />
          ) : null}
          <PartyMenu
            kind={g.kind}
            onRules={() => setRulesOpen(true)}
            onLeave={g.status === 'finished' ? undefined : () => setConfirm('leave')}
            players={state.players.map((p) => ({ userId: p.userId, name: p.name, avatarKey: p.avatarKey, score: g.status === 'lobby' ? undefined : p.score }))}
            meId={state.me.userId}
          />
        </Row>
      }>
      {g.status === 'lobby' && g.kind === 'ludo' ? <LudoPreload lookNo={Number((g.options as { look?: number })?.look ?? 0) || 0} stars={(g.options as { stars?: boolean })?.stars !== false} /> : null}
      {g.status === 'lobby' ? <JoinRequests state={state} onChanged={() => party.refetch()} /> : null}
      {g.status === 'lobby' ? (
        <PartyLobby
          state={state}
          title={title}
          busy={busy}
          onStart={() => act(() => partyService.start(partyId))}
          onLeave={() => setConfirm('leave')}
          onRemove={(p: PartyPlayer) => act(() => partyService.remove(partyId, p.userId))}
          extra={
            g.kind === 'show' ? (
              <CategoryPicker
                options={pendingOptions ?? g.options ?? {}}
                isHost={g.hostId === state.me.userId}
                players={state.players.filter((p) => p.active).length}
                onPick={chooseCategory}
              />
            ) : null
          }
        />
      ) : g.status === 'finished' && !holdWin ? (
        <>
          {/* the result list comes once the winner card is closed, so the card plays smoothly on its own */}
          {winCardUp || (wasPlaying.current && !partyWinShown(state)) ? <View style={{ height: 320 }} /> : <PartyFinished
            state={state}
            busy={busy}
            onAgain={() => act(() => partyService.playAgain(partyId))}
            onEnd={() => setConfirm('end')}
            onLeave={() => setConfirm('leave')}
          />}
        </>
      ) : (
        <PartyTabsProvider value={{ tab: ptab, setTab: setPtab, off: g.kind === 'spy' }}>
          <View pointerEvents={roundHide ? 'none' : 'auto'} style={huntLive ? { flex: 1 } : undefined}>
          {/* Business, Show and Home Run have no top bar of their own: one shared card (back · whose turn · timer) */}
          {g.kind === 'biz' || g.kind === 'show' || g.kind === 'ludo' ? (() => {
            const st = g.state as { turn?: string; picker?: string };
            const uid = st.turn ?? st.picker;
            const p = state.players.find((x) => x.userId === uid);
            const mine = uid === state.me.userId;
            return (
              <PartyTopBar
                onBack={() => navigation.goBack()}
                title={mine ? t('party.board.yourTurn') : p?.name ?? t(`party.${g.kind}.title`)}
                sub={g.rounds > 1 ? t('party.roundOf', { n: g.roundNo, total: g.rounds }) : t(`party.${g.kind}.title`)}
                avatarKey={p?.avatarKey}
                mine={mine}
                seconds={!roundHide && g.deadline && g.phase !== 'reveal' && !(g.kind === 'biz' && (g.state as { autoEnd?: number }).autoEnd === g.turnNo) ? seconds : null}
                turnKey={`${g.turnNo ?? ''}:${uid ?? ''}`}
              />
            );
          })() : null}
          {g.kind === 'show' && g.phase === 'reveal' && seconds != null && !roundHide ? (
            <NextRoundBar seconds={seconds} over={t('party.roundOver', { n: g.roundNo })} label={g.roundNo < g.rounds ? t('party.nextRoundStarts', { n: g.roundNo + 1 }) : t('party.finalResultsIn')} />
          ) : null}
          {g.kind === 'spy' ? (
            <SpyBoard
              state={state}
              seconds={seconds}
              onClue={(text) => act(() => partyService.spyClue(partyId, text))}
              onVote={(id) => act(() => partyService.spyVote(partyId, id), { optimistic: (st) => ({ ...st, me: { ...st.me, vote: id } }) })}
            />
          ) : g.kind === 'ludo' ? (
            <LudoBoard
              state={state}
              onWinShown={() => setCelebratedAt(lastMove?.at)}
              seconds={seconds}
              busy={busy}
              onRoll={() => {
                buzz('light');
                act(() => partyService.ludoRoll(partyId));
              }}
              onMove={(token) => {
                buzz('light');
                return act(() => partyService.ludoMove(partyId, token));
              }}
            />
          ) : g.kind === 'rush' ? (
            <RushBoard
              state={state}
              onWinShown={() => setCelebratedAt(lastMove?.at)}
              menu={
                <PartyMenu
                  kind={g.kind}
                  onRules={() => setRulesOpen(true)}
                  onLeave={g.status === 'finished' ? undefined : () => setConfirm('leave')}
                  players={state.players.map((p) => ({ userId: p.userId, name: p.name, avatarKey: p.avatarKey, score: p.score }))}
                  meId={state.me.userId}
                />
              }
              seconds={seconds}
              busy={busy}
              onPlay={(index, color, last, target) => {
                buzz('light');
                return act(() => partyService.rushPlay(partyId, index, color, last, target));
              }}
              onDraw={() => act(() => partyService.rushDraw(partyId))}
              onPass={() => act(() => partyService.rushPass(partyId))}
            />
          ) : g.kind === 'draw' ? (
            <DrawBoard
              state={state}
              seconds={seconds}
              feed={feed}
              onChoose={(i) => act(() => partyService.drawChoose(partyId, i))}
              onChat={() => setChatKey((n) => n + 1)}
              onLeave={() => setConfirm('leave')}
              chatUnread={chatUnread}
              onGuess={(text) =>
                partyService
                  .drawGuess(partyId, text)
                  .then((r) => {
                    if (r.result === 'correct') {
                      buzz('success');
                      playGameSound('drawCorrect');
                    } else if (r.result === 'close') {
                      playGameSound('drawClose');
                      pushFeed({ kind: 'close', text });
                    }
                  })
                  .catch((err) => showToast({ variant: 'error', title: errorMessage(err) }))
                  .finally(() => qc.invalidateQueries({ queryKey: partyKey(partyId) }))
              }
            />
          ) : g.kind === 'biz' ? (
            <BizBoard
              state={state}
              seconds={seconds}
              onLeave={() => setConfirm('leave')}
              busy={busy}
              act={{
                roll: () => {
                  buzz('light');
                  act(() => partyService.bizRoll(partyId));
                },
                buy: (yes) => act(() => partyService.bizBuy(partyId, yes)),
                build: (tile, up) => act(() => partyService.bizBuild(partyId, tile, up)),
                mortgage: (tile, on) => act(() => partyService.bizMortgage(partyId, tile, on)),
                bail: () => act(() => partyService.bizBail(partyId)),
                end: () => act(() => partyService.bizEnd(partyId)),
                resign: () => act(() => partyService.bizResign(partyId)),
                // A double: one tap ends this move and rolls again.
                again: () => {
                  buzz('light');
                  act(async () => {
                    await partyService.bizEnd(partyId);
                    await partyService.bizRoll(partyId);
                  });
                },
                sell: (tile) => act(() => partyService.bizSell(partyId, tile)),
                trade: (to, give, giveCash, get, getCash) => act(() => partyService.bizTrade(partyId, to, give, giveCash, get, getCash)),
                reply: (accept) =>
                  act(async () => {
                    const r = await partyService.bizTradeReply(partyId, accept);
                    if (r === 'stale') showToast({ variant: 'error', title: t('party.biz.offerStaleToast') });
                  }),
                kick: (target) => act(() => partyService.bizVoteKick(partyId, target)),
                bid: (amount) => {
                  buzz('light');
                  act(() => partyService.bizBid(partyId, amount));
                },
              }}
            />
          ) : (
            <ShowBoard
              state={pendingPick !== null ? { ...state, me: { ...state.me, pick: pendingPick } } : state}
              seconds={seconds}
              onPick={(i) => {
                buzz('light');
                // straight to the server; SHOW (if this leaves a full set) waits for it
                passing.current = partyService.pick(partyId, i).then(
                  () => qc.invalidateQueries({ queryKey: partyKey(partyId) }),
                  (err) => {
                    setPendingPick(null);
                    showToast({ variant: 'error', title: errorMessage(err) });
                  },
                );
              }}
              onPicked={setPendingPick}
              onShow={() => {
                buzz('heavy');
                act(async () => {
                  await passing.current;
                  await partyService.callShow(partyId);
                });
              }}
            />
          )}
          </View>
          <PartyScoresPage state={state} visible={ptab === 'scores' && g.kind !== 'spy'} onGame={() => setPtab('game')} />
        </PartyTabsProvider>
      )}
      {/* Leave game at the bottom of the page, like a Housie room (Draw & Guess: in the ☰ menu). */}
      {g.status === 'playing' && !huntLive && !bizColor ? <LeaveRoomButton label={t('party.leaveGame')} onPress={() => setConfirm('leave')} /> : null}
      {/* Room for the floating chat button below the last item. */}
      {huntLive ? null : <View style={{ height: 96 }} />}
      <RulesModal kind={g.kind} visible={rulesOpen} onClose={() => setRulesOpen(false)} />
      {holdWin ? null : <PartyWinner state={state} />}
      {/* "Round N" with a fanfare when a round starts, in every party game (owner, 2026-12-30) */}
      <RoundBanner gameId={g.id} roundNo={g.roundNo} rounds={g.rounds} turnNo={g.turnNo} active={g.status === 'playing'} start={g.kind === 'biz' ? 'bizStart' : g.kind === 'ludo' ? 'roundStart' : undefined} />

      <ConfirmModal
        visible={confirm !== null}
        icon={confirm === 'end' ? 'stop-circle' : 'exit'}
        gradient={PARTY_LOOK[g.kind].colors}
        title={confirm === 'end' ? t('party.endGame') : t('party.leave')}
        message={confirm === 'end' ? t('party.endConfirm') : playing ? t('party.leaveMidConfirm') : t('party.leaveConfirm')}
        confirmLabel={confirm === 'end' ? t('party.endGame') : t('party.leave')}
        onConfirm={() => {
          if (confirm === 'end') {
            setConfirm(null);
            leaving.current = true;
            act(() => partyService.end(partyId)).then(() => navigation.goBack());
          } else leave();
        }}
        onCancel={() => setConfirm(null)}
      />
    </Screen>
      {/* The chat button floats bottom-left in every game; in Draw & Guess it sits above the guess box. */}
      <PartyChat hideFab={huntLive} openKey={chatKey} onUnread={setChatUnread} onOpenChange={setChatOpen} partyId={partyId} meId={state.me.userId} colors={PARTY_LOOK[g.kind].colors} players={state.players.filter((p) => p.active).length} />
    </View>
  );
}

const styles = StyleSheet.create({
  leaveBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(220,38,38,0.55)', borderWidth: 1.5, borderColor: 'rgba(254,202,202,0.8)' },
});
