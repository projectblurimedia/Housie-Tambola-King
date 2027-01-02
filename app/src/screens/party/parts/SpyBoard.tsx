import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Keyboard, Modal, Pressable, StyleSheet, TextInput, View, type LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { Row, T } from '@/components/ui';
import { Rays } from '@/components/Wordmark';
import { spyCard, spyWord } from '@/game/engine/party';
import type { PartyPlayer, PartyState } from '@/services/partyService';
import { playGameSound, withTap } from '@/services/sounds';
import { fonts, spacing } from '@/theme';
import { APP_THEMES, currentAppTheme, mixHex, type AppThemeKey } from '@/theme/colors';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { spyBus, spyTypingBus } from '@/state/spyBus';
import { NextRoundBar, roundBannerUntil, useRoundBannerUp } from './RoundBanner';
import { partyService } from '@/services/partyService';
import { TypingDots } from '@/screens/room/parts/RoomChat';
import { PartyTopBar } from './PartyTopBar';
import { PartySheet } from './PartySheet';
import { ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { GOLD_EDGE, GOLD_FILL, GoldFrame, ShineSweep } from './Premium';
import { SpyCard } from '@/components/PremiumCards';
import { useSettingsStore } from '@/state/settingsStore';
import { useCelebrationStore } from '@/state/celebrationStore';
import { SPY_CARDS, isSpyCard } from '@/theme/premiumCards';
import { isCelebration, isCelebrationScene } from '@/components/Celebration';
import { ScenePlayer } from '@/components/celebrations/ScenePlayer';

const RIGHT = '#4ADE80';
const WRONG = '#FB7185';
const MEDALS = ['🥇', '🥈', '🥉'];
/** One reason behind a player's points this round (server state.why). */
type Why = { k: 'found' | 'wrong' | 'novote' | 'passed' | 'caught' | 'escaped' | 'tie' | 'fooled'; p: number; n?: number };

/** My app theme's colours (the word, the pop-ups and my card are drawn in them, owner 2026-12-26). */
function myTheme() {
  const th = currentAppTheme();
  return {
    deep: [th.hero[0], th.hero[1], th.hero[2]] as [string, string, string],
    pill: [mixHex(th.primaryLight, '#ffffff', 0.15), th.primary] as [string, string],
    light: mixHex(th.primaryLight, '#ffffff', 0.45),
  };
}
/** A longer word gets a wider card, so it stays on one line inside the card's word box. */
const cardW = (word: string, base: number) => Math.min(Dimensions.get('window').width - 56, base + Math.max(0, word.length - 6) * base * 0.12);
/** How points work, the same numbers as the server (_spy_reveal). */
const POINT_RULES: { title: string; icon: string; rows: [string, string][] }[] = [
  { title: 'notSpyTitle', icon: '🔍', rows: [['voteCaught', '+100'], ['voteTie', '+60'], ['voteEscaped', '+50'], ['voteWrong', '−25'], ['noVote', '−25'], ['noWord', '−20']] },
  { title: 'spyTitle', icon: '🕵️', rows: [['spyCaught', '−50'], ['spyTie', '+50'], ['spyEscaped', '+150'], ['spyFooled', '+20'], ['noWord', '−20']] },
];
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

/**
 * Find the Spy (owner, 2026-12-07 · redesigned 2026-12-26): everyone's card shows the same word except
 * the spy's (blank). Round the table one by one each player says one word; then everyone votes. A pop-up
 * shows my word (or "You are the spy") when a round starts and another one opens the vote. Game / Scores
 * tabs; the reveal explains every player's points.
 */
export function SpyBoard({
  state,
  seconds,
  onClue,
  onVote,
}: {
  state: PartyState;
  seconds: number;
  onClue: (text: string) => Promise<boolean>;
  onVote: (userId: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const g = state.game;
  const me = state.me;
  const lang = i18n.language;
  const spyPick = useSettingsStore((st) => st.spyCard);
  const premiumCard = isSpyCard(spyPick) ? spyPick : null;
  // Everyone's own secret card, shown face down on their row (owner, 2026-12-27; options.spyCards from each phone).
  const spyCodes = ((state.game.options as { spyCards?: Record<string, string | null> } | undefined)?.spyCards ?? {}) as Record<string, string | null>;
  const cardOf = (uid: string): string | null => {
    const code = spyCodes[uid];
    return code ? (SPY_CARDS.find((c) => c.code === code)?.key ?? null) : null;
  };
  const card = spyCard(me.role, lang);
  const iPlay = card !== null;
  const playerOf = (id?: string | null) => state.players.find((p) => p.userId === id);
  const nameOf = (id?: string | null) => (id === me.userId ? t('common.you') : (playerOf(id)?.name ?? ''));
  const order = (g.state.order ?? []).filter((id) => playerOf(id));
  const clues = g.state.clues ?? [];
  const turnId = g.phase === 'clue' ? g.state.turn : undefined;
  const myTurn = turnId === me.userId && iPlay;
  const [tab, setTab] = useState<'game' | 'scores'>('game');
  const clueTime = Math.min(60, Math.max(10, Number((g.options as { clueTime?: number } | undefined)?.clueTime ?? 25)));
  const shownSecs = g.phase === 'clue' ? Math.min(seconds, clueTime) : seconds;
  // The server gives every turn a few seconds first (last word shown, the box opening): that time is
  // "Getting ready" on every phone and the clock starts only after it (owner, 2026-12-30).
  const holding = g.phase === 'clue' && seconds > clueTime;
  const waitingRef = useRef(false);
  const [shown, setShown] = useState<{ userId: string; text: string } | null>(null);
  const theme = myTheme();
  // nothing else pops up while the "Round N" banner is up
  const bannerUp = useRoundBannerUp(state.game.status === 'playing' && state.game.rounds >= 2 ? `${state.game.id}:${state.game.roundNo}` : undefined);
  const navigation = useNavigation();
  const topBar = (title: string, sub: string, avatarKey?: string, mine?: boolean, info?: { icon?: string; text: string } | null) => (
    <PartyTopBar
      onBack={() => navigation.goBack()}
      title={title}
      sub={sub}
      avatarKey={avatarKey}
      mine={!!mine}
      seconds={g.deadline && g.phase !== 'reveal' && !waitingRef.current ? shownSecs : null}
      turnKey={`${g.roundNo}:${g.phase}:${turnId ?? ''}`}
      info={info ? { icon: info.icon ?? 'ℹ️', text: info.text, colors: [theme.pill[1], theme.deep[1]] } : undefined}
    />
  );
  const roundTxt = t('party.roundOf', { n: g.roundNo, total: g.rounds });

  // Everyone's celebration + theme, so an escaped spy's reveal plays his own celebration.
  const loadLooks = useCelebrationStore((st) => st.load);
  const ids = state.players.map((p) => p.userId).join(',');
  useEffect(() => {
    if (ids) void loadLooks(ids.split(','));
  }, [ids, loadLooks]);

  // Sounds: cards dealt, the vote, then the reveal (cheer if my side won).
  const heard = useRef('');
  useEffect(() => {
    const key = `${g.roundNo}:${g.phase}`;
    if (heard.current === key) return;
    const first = heard.current === '';
    heard.current = key;
    if (first) return;
    if (g.phase === 'clue') playGameSound('deal');
    if (g.phase === 'vote') {
      const id = setTimeout(() => playGameSound('pick'), 1400);
      return () => clearTimeout(id);
    }
    if (g.phase === 'reveal') {
      playGameSound('reveal');
      const iAmSpy = g.state.spyId === me.userId;
      const result = g.state.result ?? (g.state.caught ? 'caught' : 'escaped');
      const won = result === 'draw' ? false : iAmSpy ? result === 'escaped' : result === 'caught';
      const id = setTimeout(() => playGameSound(won ? 'right' : 'wrong'), 650);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.roundNo, g.phase]);
  useEffect(() => {
    if (myTurn) playGameSound('pick');
  }, [myTurn]);

  // Pop-ups: my word at the start of every round, "Time to vote" when the vote opens (once each).
  const [popup, setPopup] = useState<'word' | 'vote' | null>(null);
  const popped = useRef<Set<string>>(new Set());
  useEffect(() => {
    const key = `${g.roundNo}:${g.phase}`;
    if (popped.current.has(key)) return;
    if (g.phase === 'clue' && iPlay) {
      popped.current.add(key);
      // after the "Round N" banner, never on top of it
      const wait = Math.max(0, roundBannerUntil() - Date.now());
      if (!wait) setPopup('word');
      else {
        const id = setTimeout(() => setPopup('word'), wait + 120);
        return () => clearTimeout(id);
      }
    }
  }, [g.roundNo, g.phase, iPlay]);
  useEffect(() => {
    if (!popup) return;
    const id = setTimeout(() => setPopup(null), popup === 'word' ? 3400 : 3200);
    return () => clearTimeout(id);
  }, [popup]);
  useEffect(() => {
    if (g.phase === 'reveal') setPopup(null);
  }, [g.phase]);

  // "Manasa said — BANANA" for everyone, 2.6 s, with a sound (once per round + speaker).
  const pop = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;
  const seenKeys = useRef<Set<string> | null>(null);
  if (seenKeys.current === null) seenKeys.current = new Set(clues.map((c) => `${g.roundNo}:${c.userId}`));
  const showSaid = useRef<(c: { userId: string; text: string }) => void>(() => undefined);
  showSaid.current = (c) => {
    const key = `${g.roundNo}:${c.userId}`;
    if (seenKeys.current!.has(key)) return;
    seenKeys.current!.add(key);
    setShown(c);
    playGameSound(c.text ? 'spyWord' : 'pass');
    pop.setValue(0);
    bar.setValue(0);
    Animated.timing(bar, { toValue: 1, duration: 3000, easing: Easing.linear, useNativeDriver: true }).start();
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.delay(2700),
      Animated.timing(pop, { toValue: 0, duration: 260, useNativeDriver: true }),
    ]).start(({ finished }) => finished && setShown(null));
  };
  useEffect(() => spyBus.on(g.id, (c) => g.phase !== 'reveal' && showSaid.current(c)), [g.id, g.phase]);
  useEffect(() => {
    const last = clues[clues.length - 1];
    if (last && g.phase !== 'reveal') showSaid.current(last);
  }, [clues, g.phase]);
  // The next speaker is "Getting ready" (no clock) until their word box can really open on their phone:
  // the last word's plate, pop-ups and the round banner come first (owner, 2027-01-02: "Thinking…" and
  // the clock started while the box was not up yet).
  const speakerWait = holding || (g.phase === 'clue' && (shown !== null || popup !== null || bannerUp));
  waitingRef.current = speakerWait;
  const announce = shown && !popup && !bannerUp ? (
    <View style={styles.announceOver} pointerEvents="none">
      <SaidAnnounce shown={shown} pop={pop} bar={bar} player={playerOf(shown.userId)} label={t('party.spy.said', { name: nameOf(shown.userId) })} passed={t('party.spy.passed')} />
    </View>
  ) : null;

  // The speaker typing → everyone sees it (signal at most every 1.5 s; lasts 3 s).
  const [typingAt, setTypingAt] = useState(0);
  const [, tick] = useState(0);
  useEffect(() => spyTypingBus.on(g.id, (uid) => uid === turnId && setTypingAt(Date.now())), [g.id, turnId]);
  useEffect(() => setTypingAt(0), [turnId]);
  useEffect(() => {
    if (!typingAt) return;
    const id = setTimeout(() => tick((n) => n + 1), 3100);
    return () => clearTimeout(id);
  }, [typingAt]);
  const speakerTyping = !!typingAt && Date.now() - typingAt < 3000;
  const lastTypingSent = useRef(0);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const onTextChange = (v: string) => {
    setText(v);
    if (v && Date.now() - lastTypingSent.current > 1500) {
      lastTypingSent.current = Date.now();
      partyService.spyTyping(g.id).catch(() => undefined);
    }
  };
  useEffect(() => setText(''), [g.roundNo]);
  const send = async () => {
    const v = text.trim();
    if (!v || sending) return;
    setSending(true);
    const ok = await onClue(v);
    setSending(false);
    if (ok) setText('');
  };

  const [sheetReady, setSheetReady] = useState(false);
  // the word box pop-up can be closed (✕): the box then sits in the game under the speaker
  const [clueClosed, setClueClosed] = useState<string | null>(null);
  const clueKey = `${g.roundNo}:${turnId ?? ''}`;
  useEffect(() => setSheetReady(false), [myTurn, turnId, g.roundNo]);
  useEffect(() => {
    if (sheetReady || !myTurn || popup || shown || bannerUp) return;
    if (seconds <= clueTime + 2) setSheetReady(true);
  }, [sheetReady, myTurn, popup, shown, seconds, clueTime, bannerUp]);

  const active = state.players.filter((p) => p.active);
  const [voteOff, setVoteOff] = useState(false);
  useEffect(() => setVoteOff(false), [g.roundNo]);
  const sheetVoteIds = (order.length ? order : clues.map((c) => c.userId)).filter((id) => id !== me.userId && playerOf(id)?.active);
  const tabs = <SpyTabs tab={tab} onTab={setTab} />;
  const popups = (
    <>
      <WordPopup visible={popup === 'word' && !bannerUp} spy={!!card?.spy} word={card && !card.spy ? card.word : ''} onClose={() => setPopup(null)} theme={theme} />
      {/* the vote: a sheet slides up with every player's card to vote on (like Housie's I'm ready) */}
      <PartySheet visible={g.phase === 'vote' && iPlay && !me.vote && !voteOff && !bannerUp} icon="hand-left" title={t('party.spy.votePopTitle')} sub={t('party.spy.votePopHint')} onClose={() => setVoteOff(true)}>
        <ScrollView style={{ maxHeight: 430 }} contentContainerStyle={{ gap: 10 }}>
          {sheetVoteIds.map((id) => {
            const p = playerOf(id)!;
            const clue = clues.find((c) => c.userId === id)?.text ?? '';
            return <VoteRow key={id} player={p} name={nameOf(id)} clue={clue} chosen={me.vote === id} disabled={!!me.vote} onPress={() => onVote(id)} theme={theme} card={cardOf(id)} />;
          })}
        </ScrollView>
      </PartySheet>
    </>
  );

  // ------------------------------------------------------------------ scores tab
  if (tab === 'scores') {
    const why = (g.state as { why?: Record<string, Why[]> }).why ?? {};
    const lastPts = g.phase === 'reveal' ? (g.state.points ?? {}) : {};
    return (
      <View>
        {topBar(t('party.spy.tabScores'), roundTxt)}
        {tabs}
        <SpyScores players={active} meId={me.userId} nameOf={nameOf} lastPts={lastPts} why={g.phase === 'reveal' ? why : {}} />
        {popups}
      </View>
    );
  }

  // ------------------------------------------------------------------ reveal
  if (g.phase === 'reveal') {
    const result = g.state.result ?? (g.state.caught ? 'caught' : 'escaped');
    const spy = playerOf(g.state.spyId);
    const votes = g.state.votes ?? {};
    const points = g.state.points ?? {};
    const why = (g.state as { why?: Record<string, Why[]> }).why ?? {};
    const rows = [...active].sort((a, b) => (points[b.userId] ?? 0) - (points[a.userId] ?? 0));
    return (
      <View>
        {topBar(t('party.spy.roundResults'), roundTxt)}
        {tabs}
        <NextRoundBar seconds={seconds} over={t('party.roundOver', { n: g.roundNo })} label={g.roundNo < g.rounds ? t('party.nextRoundStarts', { n: g.roundNo + 1 }) : t('party.finalResultsIn')} />
        <RevealBanner result={result} spy={spy} spyName={spy ? nameOf(spy.userId) : ''} word={spyWord(g.state.word, lang)} right={g.state.right ?? 0} wrong={g.state.wrong ?? 0} theme={theme} />
        <T style={styles.sectionTitle}>{t('party.spy.whoVoted')}</T>
        <View style={{ gap: 10 }}>
          {rows.map((p, i) => {
            const target = playerOf(votes[p.userId]);
            return (
              <VoteResultCard
                key={p.userId}
                index={i}
                player={p}
                isSpy={p.userId === g.state.spyId}
                mine={p.userId === me.userId}
                name={nameOf(p.userId)}
                clue={clues.find((c) => c.userId === p.userId)?.text ?? ''}
                target={target}
                targetName={target ? nameOf(target.userId) : ''}
                hit={!!target && target.userId === g.state.spyId}
                pts={points[p.userId] ?? 0}
                why={why[p.userId] ?? []}
              />
            );
          })}
        </View>
      </View>
    );
  }

  // ------------------------------------------------------------------ my secret card, in my theme
  const cardView = card ? (
    <View style={styles.bigCardWrap}>
      <View style={[styles.bigCardGlow, { backgroundColor: card.spy ? '#E11D48' : theme.light }]} />
      <ShineSweep every={4200} />
      <SpyCard kind={premiumCard ?? ''} width={cardW(card.spy ? '' : card.word, 150)} word={card.spy ? '???' : card.word} />
      {card.spy ? (
        <View style={styles.spyTag}>
          <T variant="tiny" color="#fff" style={{ fontFamily: fonts.bold, letterSpacing: 1.5 }}>
            🕵️ {t('party.spy.youAreSpy').toUpperCase()}
          </T>
        </View>
      ) : null}
    </View>
  ) : (
    <GoldFrame radius={20} colors={theme.deep} innerStyle={{ padding: spacing.md, alignItems: 'center' }}>
      <T variant="small" color="#fff" center>
        {t('party.spy.watching')}
      </T>
    </GoldFrame>
  );

  // ------------------------------------------------------------------ clue: the speaker + the table
  if (g.phase === 'clue') {
    const turnIdx = turnId ? order.indexOf(turnId) : -1;
    const speaker = playerOf(turnId);
    return (
      <View>
        {topBar(speaker ? (myTurn ? t('party.spy.yourTurn') : nameOf(speaker.userId)) : roundTxt, `${roundTxt} · ${t('party.spy.turnOf', { n: Math.max(1, turnIdx + 1), total: order.length })}`, speaker?.avatarKey, myTurn, speakerWait ? { icon: '⏳', text: t('party.spy.waiting') } : myTurn ? { icon: '🎤', text: t('party.spy.yourTurnHint') } : speaker ? { icon: speakerTyping ? '✍️' : '💭', text: speakerTyping ? t('party.spy.typingNow') : t('party.spy.thinkingNow') } : null)}
        {tabs}
        {/* "Round N" up: a demo card in my own look says "Find the Spy" (owner, 2027-01-02: it looked empty);
            my secret word comes after */}
        {bannerUp && card ? (
          <View style={styles.bigCardWrap}>
            <View style={[styles.bigCardGlow, { backgroundColor: theme.light }]} />
            <SpyCard kind={premiumCard ?? ''} width={cardW(t('party.spy.title'), 150)} word={t('party.spy.title')} />
          </View>
        ) : (
          cardView
        )}
        {speaker ? <SpeakerCard player={speaker} name={myTurn ? t('party.spy.yourTurn') : nameOf(speaker.userId)} status={speakerWait ? 'ready' : myTurn ? 'mine' : speakerTyping ? 'typing' : 'thinking'} seconds={speakerWait ? clueTime : shownSecs} /> : null}
        {myTurn && !holding && !bannerUp && !(sheetReady && !shown && !popup && clueClosed !== clueKey) ? (
          <GoldFrame radius={20} width={1.5} colors={theme.deep} innerStyle={{ padding: 12, gap: 8 }} style={{ marginTop: spacing.sm }}>
            <T style={styles.sheetTitle} numberOfLines={1}>⭐ {t('party.spy.yourTurn')}</T>
            <Row gap={8} style={{ alignSelf: 'stretch' }}>
              <FocusInput value={text} onChangeText={onTextChange} placeholder={t('party.spy.writePlaceholder')} onSubmit={send} />
              <Pressable onPress={withTap(send)} disabled={!text.trim() || sending} accessibilityLabel={t('party.spy.send')} style={({ pressed }) => [styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.95 }] }]}>
                <LinearGradient colors={GOLD_FILL} style={styles.sendFill}>
                  <Ionicons name="send" size={20} color="#3B1D00" />
                </LinearGradient>
              </Pressable>
            </Row>
          </GoldFrame>
        ) : null}
        <ClueSheet
          visible={myTurn && sheetReady && !shown && !popup && !bannerUp && clueClosed !== clueKey}
          onClose={() => setClueClosed(clueKey)}
          said={clues.map((c) => ({ name: nameOf(c.userId), text: c.text, avatarKey: playerOf(c.userId)?.avatarKey ?? 'a1' }))}
          card={card}
          premiumCard={premiumCard}
          seconds={shownSecs}
          text={text}
          onText={onTextChange}
          onSend={send}
          sending={sending}
          theme={theme}
        />
        <T style={styles.sectionTitle}>{t('party.spy.wordsSaid')}</T>
        <View style={{ gap: 8 }}>
          {order.map((id) => {
            const p = playerOf(id);
            if (!p) return null;
            const c = clues.find((x) => x.userId === id);
            return <TableRow key={id} player={p} name={nameOf(id)} mine={id === me.userId} now={id === turnId && !speakerWait} typing={id === turnId && !speakerWait && speakerTyping} said={c ? c.text : null} theme={theme} card={cardOf(id)} />;
          })}
        </View>
        {announce}
        {popups}
      </View>
    );
  }

  // ------------------------------------------------------------------ vote (my own card is not in the list)
  const done = active.filter((p) => p.picked).length;
  const waiting = active.filter((p) => !p.picked);
  const voteIds = (order.length ? order : clues.map((c) => c.userId)).filter((id) => id !== me.userId && playerOf(id)?.active);
  return (
    <View>
      {topBar(t('party.spy.whoIsSpy'), `${roundTxt} · ${t('party.spy.voteLabel', { done, total: active.length })}`, undefined, false, iPlay ? { icon: '🗳️', text: me.vote ? t('party.spy.voteLocked') : t('party.spy.tapToVote') } : null)}
      {tabs}
      {cardView}
      <Row gap={8} style={{ marginTop: spacing.md, marginBottom: 8 }}>
        <T style={[styles.voteTitle, { flex: 1 }]}>{t('party.spy.whoIsSpy')}</T>
        <View style={styles.doneChip}>
          <Ionicons name="hand-left" size={12} color="#FDE68A" />
          <T variant="tiny" color="#fff" style={{ fontFamily: fonts.bold }}>
            {done}/{active.length}
          </T>
        </View>
      </Row>
      <T variant="tiny" color="rgba(255,255,255,0.8)" style={{ marginBottom: 8 }}>
        {iPlay ? (me.vote ? t('party.spy.voteLocked') : t('party.spy.tapToVote')) : t('party.spy.watching')}
      </T>
      {waiting.length ? (
        <View style={styles.waitBox}>
          <T variant="tiny" color="#FDE68A" style={{ fontFamily: fonts.bold, marginBottom: 6 }}>
            ⏳ {t('party.spy.notVotedYet', { count: waiting.length })}
          </T>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {waiting.map((p) => (
              <View key={p.userId} style={styles.waitChip}>
                <Avatar avatarKey={p.avatarKey} size={22} />
                <T variant="tiny" color="#fff" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
                  {nameOf(p.userId)}
                </T>
              </View>
            ))}
          </Row>
        </View>
      ) : null}
      <View style={{ gap: 10 }}>
        {voteIds.map((id) => {
          const p = playerOf(id)!;
          const clue = clues.find((c) => c.userId === id)?.text ?? '';
          return <VoteRow key={id} player={p} name={nameOf(id)} clue={clue} chosen={me.vote === id} disabled={!iPlay || !!me.vote} onPress={() => onVote(id)} theme={theme} card={cardOf(id)} />;
        })}
      </View>
      {announce}
      {popups}
    </View>
  );
}

/** Rays big enough to fill whatever card they sit in (centred, clipped by the card). */
function FillRays({ opacity = 0.1, color }: { opacity?: number; color?: string }) {
  const [size, setSize] = useState(900);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize(Math.ceil(Math.hypot(width, height)) + 40);
  };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={onLayout}>
      <View style={[styles.raysCentre, { width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }]}>
        <Rays size={size} opacity={opacity} count={24} color={color} />
      </View>
    </View>
  );
}

function SpyTabs({ tab, onTab }: { tab: 'game' | 'scores'; onTab: (t: 'game' | 'scores') => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.tabs}>
      {(['game', 'scores'] as const).map((k) => {
        const on = tab === k;
        return (
          <Pressable key={k} onPress={withTap(() => onTab(k))} style={{ flex: 1 }}>
            {on ? (
              <LinearGradient colors={GOLD_FILL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tab}>
                <Ionicons name={k === 'game' ? 'game-controller' : 'trophy'} size={15} color="#3B1D00" />
                <T variant="smallBold" color="#3B1D00">
                  {t(k === 'game' ? 'party.spy.tabGame' : 'party.spy.tabScores')}
                </T>
              </LinearGradient>
            ) : (
              <View style={styles.tab}>
                <Ionicons name={k === 'game' ? 'game-controller-outline' : 'trophy-outline'} size={15} color="rgba(255,255,255,0.8)" />
                <T variant="smallBold" color="rgba(255,255,255,0.85)">
                  {t(k === 'game' ? 'party.spy.tabGame' : 'party.spy.tabScores')}
                </T>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Pop-up in my theme: "Your secret word — FOOTBALL" or "You are the spy!" (round start). */
function WordPopup({ visible, spy, word, onClose, theme }: { visible: boolean; spy: boolean; word: string; onClose: () => void; theme: ReturnType<typeof myTheme> }) {
  const { t } = useTranslation();
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    s.setValue(0);
    Animated.spring(s, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }).start();
  }, [visible, s]);
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Animated.View style={{ width: '86%', opacity: s, transform: [{ perspective: 900 }, { scale: s.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }, { rotateX: s.interpolate({ inputRange: [0, 1], outputRange: ['70deg', '0deg'] }) }] }}>
          <GoldFrame radius={26} width={2.5} colors={spy ? ['#0B0610', '#2A0718', '#5B1239'] : theme.deep} innerStyle={styles.popCard}>
            <FillRays opacity={0.13} color="#FDE68A" />
            <ShineSweep every={2200} />
            <LinearGradient colors={GOLD_EDGE} style={[styles.badgeRing, { width: 84, height: 84, borderRadius: 42 }]}>
              <View style={[styles.badgeIn, { borderRadius: 39 }]}>
                <T style={{ fontSize: 42, lineHeight: 52 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {spy ? '🕵️' : '🔑'}
                </T>
              </View>
            </LinearGradient>
            <T variant="smallBold" color="#FDE68A" center style={{ letterSpacing: 2.5, marginTop: spacing.sm }}>
              {(spy ? t('party.spy.popSpyLabel') : t('party.spy.popWordLabel')).toUpperCase()}
            </T>
            {spy ? (
              <T style={styles.popSpy} center adjustsFontSizeToFit numberOfLines={1}>
                {t('party.spy.popSpyTitle')}
              </T>
            ) : (
              <LinearGradient colors={theme.pill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.popWord}>
                <ShineSweep every={1600} />
                <T style={styles.popWordText} center adjustsFontSizeToFit numberOfLines={1}>
                  {word.toUpperCase()}
                </T>
              </LinearGradient>
            )}
            <T variant="small" color="rgba(255,255,255,0.88)" center style={{ marginTop: spacing.sm }}>
              {spy ? t('party.spy.spyHint') : t('party.spy.wordHint')}
            </T>
            <Pressable onPress={withTap(onClose)} style={{ alignSelf: 'stretch', marginTop: spacing.md }}>
              <LinearGradient colors={GOLD_FILL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.popBtn}>
                <T variant="smallBold" color="#3B1D00">
                  {t('party.spy.gotIt')}
                </T>
              </LinearGradient>
            </Pressable>
          </GoldFrame>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

/** Pop-up when the vote opens: "Time to vote — who is the spy?". */
function VotePopup({ visible, onClose, theme }: { visible: boolean; onClose: () => void; theme: ReturnType<typeof myTheme> }) {
  const { t } = useTranslation();
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    s.setValue(0);
    Animated.spring(s, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();
  }, [visible, s]);
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Animated.View style={{ width: '82%', opacity: s, transform: [{ scale: s.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
          <GoldFrame radius={26} width={2.5} colors={theme.deep} innerStyle={styles.popCard}>
            <FillRays opacity={0.12} color="#FDE68A" />
            <T style={{ fontSize: 46, lineHeight: 56 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              🗳️
            </T>
            <T style={styles.popSpy} center>
              {t('party.spy.votePopTitle')}
            </T>
            <T variant="small" color="rgba(255,255,255,0.9)" center style={{ marginTop: 4 }}>
              {t('party.spy.votePopHint')}
            </T>
            <Pressable onPress={withTap(onClose)} style={{ alignSelf: 'stretch', marginTop: spacing.md }}>
              <LinearGradient colors={GOLD_FILL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.popBtn}>
                <Ionicons name="hand-left" size={16} color="#3B1D00" />
                <T variant="smallBold" color="#3B1D00">
                  {t('party.spy.voteNow')}
                </T>
              </LinearGradient>
            </Pressable>
          </GoldFrame>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

/** Who is speaking: photo · name / "typing…" or "Thinking…" (two lines) · timer the size of the photo. */
function SpeakerCard({ player, name, status, seconds }: { player: PartyPlayer; name: string; status: 'mine' | 'typing' | 'thinking' | 'ready'; seconds: number }) {
  const { t } = useTranslation();
  const urgent = seconds <= 5;
  const color = status === 'typing' ? RIGHT : status === 'mine' ? '#FDE68A' : 'rgba(255,255,255,0.72)';
  return (
    <GoldFrame radius={20} style={{ marginTop: spacing.md }} colors={myTheme().deep} innerStyle={styles.speaker}>
      <LinearGradient colors={GOLD_EDGE} style={styles.speakerRing}>
        <Avatar avatarKey={player.avatarKey} size={46} />
      </LinearGradient>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T style={styles.speakerName} numberOfLines={1}>
          {name}
        </T>
        <Row gap={6} style={{ marginTop: 2 }}>
          <Ionicons name={status === 'typing' ? 'create' : status === 'mine' ? 'mic' : status === 'ready' ? 'hourglass-outline' : 'bulb-outline'} size={14} color={color} />
          <T variant="smallBold" color={color}>
            {status === 'typing' ? t('party.spy.typingNow') : status === 'mine' ? t('party.spy.sayAWord') : status === 'ready' ? t('party.spy.waiting') : t('party.spy.thinkingNow')}
          </T>
          {status === 'typing' ? <TypingDots color={RIGHT} /> : null}
        </Row>
      </View>
      <View style={[styles.timer, urgent && { backgroundColor: '#E11D48', borderColor: '#FECDD3' }]}>
        <T style={styles.timerText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {seconds}
        </T>
      </View>
    </GoldFrame>
  );
}

/** My turn: a sheet slides up with my card, the word box (keyboard opens) and the seconds left. */
/** The word box that really asks for the keyboard (Android often focuses without showing it). */
function useSureFocus(input: React.RefObject<React.ComponentRef<typeof TextInput> | null>, on: boolean) {
  React.useEffect(() => {
    if (!on) return;
    const ids = [120, 350, 650, 1000, 1500, 2100, 2900].map((ms) =>
      setTimeout(() => {
        const el = input.current;
        if (!el) return;
        if (!el.isFocused() || !Keyboard.isVisible()) {
          el.blur();
          setTimeout(() => el.focus(), 30);
        }
      }, ms),
    );
    return () => ids.forEach(clearTimeout);
  }, [on, input]);
}
function FocusInput({ value, onChangeText, placeholder, onSubmit }: { value: string; onChangeText: (v: string) => void; placeholder: string; onSubmit: () => void }) {
  const input = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  useSureFocus(input, true);
  return (
    <TextInput ref={input} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="rgba(255,255,255,0.45)" maxLength={30} autoFocus showSoftInputOnFocus returnKeyType="send" onSubmitEditing={onSubmit} style={styles.input} />
  );
}
function ClueSheet({ visible, onClose, said, card, premiumCard, seconds, text, onText, onSend, sending, theme }: { visible: boolean; onClose: () => void; said: { name: string; text: string; avatarKey: string }[]; card: ReturnType<typeof spyCard>; premiumCard: string | null; seconds: number; text: string; onText: (v: string) => void; onSend: () => void; sending: boolean; theme: ReturnType<typeof myTheme> }) {
  const { t } = useTranslation();
  const urgent = seconds <= 5;
  const input = React.useRef<React.ComponentRef<typeof TextInput>>(null);
  // A Modal's input often misses the first focus on Android: try until it has it AND the keyboard is up.
  useSureFocus(input, visible);
  return (
    <Modal transparent visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onClose} onShow={() => {
      setTimeout(() => input.current?.focus(), 80);
    }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetBack}>
        <GoldFrame radius={26} width={2} colors={theme.deep} innerStyle={styles.sheetCard}>
          <FillRays opacity={0.1} color="#FDE68A" />
          <Row gap={10} style={{ alignSelf: 'stretch' }}>
            <View style={{ flex: 1 }}>
              <T style={styles.sheetTitle} numberOfLines={1} adjustsFontSizeToFit>
                ⭐ {t('party.spy.yourTurn')}
              </T>
              <T variant="small" color="rgba(255,255,255,0.85)">
                {t('party.spy.yourTurnHint')}
              </T>
            </View>
            <View style={[styles.timer, urgent && { backgroundColor: '#E11D48', borderColor: '#FECDD3' }]}>
              <T style={styles.timerText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {seconds}
              </T>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityLabel={t('common.close')} style={({ pressed }) => [styles.sheetClose, pressed && { opacity: 0.7 }]}>
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>
          </Row>
          {card ? (
            <View style={{ marginVertical: spacing.sm }}>
              <SpyCard kind={premiumCard ?? ''} width={cardW(card.spy ? '' : card.word, 110)} word={card.spy ? '???' : card.word} />
            </View>
          ) : null}
          {/* who said what so far, so I can pick a word that fits (owner, 2026-12-30) */}
          <View style={styles.saidBox}>
            <T variant="tiny" color="#FDE68A" style={{ marginBottom: 6, letterSpacing: 1 }}>
              {t('party.spy.saidSoFar').toUpperCase()}
            </T>
            {said.length ? (
              <View style={styles.saidWrap}>
                {said.map((w, i) => (
                  <View key={i} style={styles.saidPill}>
                    <Avatar avatarKey={w.avatarKey} size={20} />
                    <T variant="tiny" color="rgba(255,255,255,0.8)" numberOfLines={1} style={{ maxWidth: 70 }}>
                      {w.name}
                    </T>
                    <T variant="smallBold" color="#fff" numberOfLines={1}>
                      {w.text || '—'}
                    </T>
                  </View>
                ))}
              </View>
            ) : (
              <T variant="small" color="rgba(255,255,255,0.7)">
                {t('party.spy.noWordsYet')}
              </T>
            )}
          </View>
          <Row gap={8} style={{ alignSelf: 'stretch' }}>
            <TextInput
              ref={input}
              value={text}
              onChangeText={onText}
              placeholder={t('party.spy.writePlaceholder')}
              placeholderTextColor="rgba(255,255,255,0.45)"
              maxLength={30}
              autoFocus
              showSoftInputOnFocus
              returnKeyType="send"
              onSubmitEditing={onSend}
              style={styles.input}
            />
            <Pressable onPress={withTap(onSend)} disabled={!text.trim() || sending} accessibilityLabel={t('party.spy.send')} style={({ pressed }) => [styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.95 }] }]}>
              <LinearGradient colors={GOLD_FILL} style={styles.sendFill}>
                <Ionicons name="send" size={20} color="#3B1D00" />
              </LinearGradient>
            </Pressable>
          </Row>
        </GoldFrame>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** "Manasa said — BANANA" plate. */
function SaidAnnounce({ shown, pop, bar, player, label, passed }: { shown: { userId: string; text: string }; pop: Animated.Value; bar: Animated.Value; player?: PartyPlayer; label: string; passed: string }) {
  return (
    <Animated.View style={{ alignSelf: 'stretch', opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
      <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.announceCard}>
        <ShineSweep every={1600} />
        <Row gap={8} style={{ alignSelf: 'center' }}>
          {player ? <Avatar avatarKey={player.avatarKey} size={26} /> : null}
          <T variant="smallBold" color="#3B1D00" numberOfLines={1}>
            {label}
          </T>
        </Row>
        <T style={styles.announceWord} center numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {shown.text ? shown.text.toUpperCase() : passed}
        </T>
        {/* how long it stays: the next speaker's box opens when the bar runs out */}
        <View style={styles.saidTrack}>
          <Animated.View style={[styles.saidBar, { transform: [{ scaleX: bar.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }] }]} />
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

/** One seat at the table, a full-width row like Housie standings: # · photo · name · their word. */
function TableRow({ player, name, mine, now, typing, said, theme, card }: { player: PartyPlayer; name: string; mine: boolean; now: boolean; typing: boolean; said: string | null; theme: ReturnType<typeof myTheme>; card: string | null }) {
  const { t } = useTranslation();
  const done = said !== null;
  const passed = done && !said;
  return (
    <LinearGradient colors={now ? ['#FFF7CC', '#F5B700', '#B87400', '#FFE27A'] : GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.rowFrame, now && styles.glow]}>
      <LinearGradient colors={now ? [myTheme().deep[2], myTheme().deep[1]] : [myTheme().deep[1], myTheme().deep[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.rowInner}>
        {now ? <ShineSweep every={1600} /> : null}
        <Avatar avatarKey={player.avatarKey} size={38} />
        <MiniSpyCard card={card} />
        <T variant="smallBold" color={mine || now ? '#FDE68A' : '#fff'} numberOfLines={1} style={{ flex: 1 }}>
          {name}
        </T>
        {done && !passed ? (
          <LinearGradient colors={theme.pill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saidChip}>
            <T style={styles.saidText} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {said!.toUpperCase()}
            </T>
          </LinearGradient>
        ) : (
          <View style={[styles.saidChip, { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: passed ? 'rgba(100,116,139,0.55)' : now ? (typing ? '#15803D' : 'rgba(0,0,0,0.35)') : 'rgba(255,255,255,0.08)', borderWidth: now ? 1 : 0, borderColor: typing ? '#86EFAC' : '#FDE68A' }]}>
            {now ? <Ionicons name={typing ? 'create' : 'bulb-outline'} size={12} color={typing ? '#fff' : '#FDE68A'} /> : null}
            <T style={[styles.saidText, { color: now ? (typing ? '#fff' : '#FDE68A') : passed ? '#fff' : 'rgba(255,255,255,0.6)' }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {passed ? t('party.spy.passed') : now ? (typing ? t('party.spy.typingNow') : t('party.spy.thinkingNow')) : t('party.spy.waiting')}
            </T>
            {now && typing ? <TypingDots color="#fff" /> : null}
          </View>
        )}
      </LinearGradient>
    </LinearGradient>
  );
}

/** A vote card: one full row — photo (✓ when they have voted) · name · their word · Vote / Your vote. */
/** A player's own secret card (premium, else the free Original), small and face down (no word) beside their photo. */
function MiniSpyCard({ card }: { card: string | null }) {
  return (
    <View style={{ transform: [{ rotate: '-8deg' }], marginLeft: -2 }}>
      <SpyCard kind={card ?? ''} width={24} word="" />
    </View>
  );
}

function VoteRow({ player, name, clue, chosen, disabled, onPress, theme, card }: { player: PartyPlayer; name: string; clue: string; chosen: boolean; disabled: boolean; onPress: () => void; theme: ReturnType<typeof myTheme>; card: string | null }) {
  const { t } = useTranslation();
  const pop = useRef(new Animated.Value(chosen ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: chosen ? 1 : 0, friction: 5, tension: 90, useNativeDriver: true }).start();
  }, [chosen, pop]);
  return (
    <Pressable onPress={withTap(onPress)} disabled={disabled} style={({ pressed }) => pressed && { transform: [{ scale: 0.98 }] }}>
      <Animated.View style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }) }] }}>
        <LinearGradient colors={chosen ? ['#FFF7CC', '#F5B700', '#B87400', '#FFE27A'] : GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.rowFrame, chosen && styles.glow]}>
          <LinearGradient colors={chosen ? ['#FFF1A8', '#F5B700', '#B45309'] : [myTheme().deep[1], myTheme().deep[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.rowInner, { paddingVertical: 12 }]}>
            {chosen ? <ShineSweep every={1800} /> : null}
            <View>
              <LinearGradient colors={chosen ? ['#3B1D00', '#7C2D12'] : GOLD_EDGE} style={styles.voteRing}>
                <Avatar avatarKey={player.avatarKey} size={44} />
              </LinearGradient>
              {player.picked ? (
                <View style={styles.votedTick}>
                  <Ionicons name="checkmark" size={12} color="#fff" />
                </View>
              ) : null}
            </View>
            <MiniSpyCard card={card} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="smallBold" color={chosen ? '#3B1D00' : '#fff'} numberOfLines={1}>
                {name}
              </T>
              {clue ? (
                <LinearGradient colors={chosen ? ['#3B1D00', '#5B2A00'] : theme.pill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.saidChip, { alignSelf: 'flex-start', marginTop: 4, maxWidth: '100%', paddingHorizontal: 9 }]}>
                  <T style={[styles.saidText, { fontSize: 12, lineHeight: 15 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {clue.toUpperCase()}
                  </T>
                </LinearGradient>
              ) : (
                <T variant="tiny" color={chosen ? '#5B2A00' : 'rgba(255,255,255,0.6)'} style={{ marginTop: 4 }}>
                  {t('party.spy.passed')}
                </T>
              )}
            </View>
            {chosen ? (
              <View style={styles.yourVote}>
                <Ionicons name="checkmark-circle" size={14} color="#86EFAC" />
                <T variant="tiny" color="#FDE68A" style={{ fontFamily: fonts.bold }}>
                  {t('party.spy.yourVote')}
                </T>
              </View>
            ) : disabled ? null : (
              <LinearGradient colors={GOLD_FILL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.voteBtnGold}>
                <Ionicons name="hand-left" size={14} color="#3B1D00" />
                <T variant="smallBold" color="#3B1D00">
                  {t('party.spy.vote')}
                </T>
              </LinearGradient>
            )}
          </LinearGradient>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

/**
 * The reveal banner, filling its whole card. Spy escaped: in the spy's own theme colours with his own
 * celebration playing behind his name. Caught: my theme, the spy's card stamped CAUGHT.
 */
function RevealBanner({ result, spy, spyName, word, right, wrong, theme }: { result: 'caught' | 'escaped' | 'draw'; spy?: PartyPlayer; spyName: string; word: string; right: number; wrong: number; theme: ReturnType<typeof myTheme> }) {
  const { t } = useTranslation();
  const cel = useCelebrationStore((st) => (spy ? st.byUser[spy.userId] : undefined));
  const spyThemeKey = useCelebrationStore((st) => (spy ? st.themeByUser[spy.userId] : undefined));
  const spyTheme = spyThemeKey && spyThemeKey in APP_THEMES ? APP_THEMES[spyThemeKey as AppThemeKey] : null;
  const escaped = result === 'escaped';
  const colors: [string, string, string] = escaped ? (spyTheme ? [spyTheme.hero[0], spyTheme.hero[1], spyTheme.hero[2]] : ['#0B0610', '#2A0718', '#5B1239']) : result === 'draw' ? ['#2A0F3D', '#6B2160', '#B4478A'] : theme.deep;
  const [box, setBox] = useState({ w: 0, h: 0 });
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, delay: 200, useNativeDriver: true }).start();
  }, [pop, result]);
  const total = Math.max(1, right + wrong);
  return (
    <GoldFrame radius={24} width={2.5} colors={colors} innerStyle={styles.banner}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {escaped && cel && isCelebration(cel) && isCelebrationScene(cel) && box.w > 0 ? <ScenePlayer code={cel} width={box.w} height={box.h} bare once silent /> : null}
      </View>
      <FillRays opacity={escaped ? 0.12 : 0.09} color="#FDE68A" />
      {/* the verdict on a ribbon, one line */}
      <LinearGradient colors={escaped ? ['#7F1D1D', '#DC2626', '#7F1D1D'] : result === 'caught' ? ['#14532D', '#16A34A', '#14532D'] : ['#4C1D95', '#7C3AED', '#4C1D95']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.verdict}>
        <T style={styles.verdictText} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {escaped ? '🕵️  ' : result === 'caught' ? '🎯  ' : '⚖️  '}
          {t(`party.spy.${result}`).toUpperCase()}
        </T>
      </LinearGradient>
      {spy ? (
        <Animated.View style={{ alignItems: 'center', marginTop: spacing.md, opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
          <View>
            <LinearGradient colors={escaped ? GOLD_EDGE : ['#FB7185', '#7F1D1D']} style={styles.spyRing}>
              <Avatar avatarKey={spy.avatarKey} size={84} />
            </LinearGradient>
            <View style={styles.spyBadge}>
              <T style={{ fontSize: 16, lineHeight: 20 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>🕵️</T>
            </View>
          </View>
          {result === 'caught' ? (
            <View style={styles.stamp2}>
              <T style={styles.stampText} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.spy.caughtStamp')}
              </T>
            </View>
          ) : null}
          <T variant="tiny" color="#FDE68A" style={{ letterSpacing: 2.5, fontFamily: fonts.bold, marginTop: 10 }}>
            {t('party.spy.theSpyWas').toUpperCase()}
          </T>
          <T style={[styles.spyName, escaped && styles.spyNameWin]} center numberOfLines={1} adjustsFontSizeToFit>
            {spyName}
          </T>
        </Animated.View>
      ) : null}
      {/* two tiles: the secret word · the votes */}
      <Row gap={10} style={{ alignSelf: 'stretch', marginTop: spacing.md }}>
        <View style={styles.revTile}>
          <T variant="tiny" color="rgba(255,255,255,0.75)" style={{ letterSpacing: 1.5 }}>
            {t('party.spy.theWord').toUpperCase()}
          </T>
          <T style={styles.revWord} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {word.toUpperCase()}
          </T>
        </View>
        <View style={styles.revTile}>
          <Row style={{ justifyContent: 'space-between', alignSelf: 'stretch' }}>
            <T variant="tiny" color={RIGHT} style={{ fontFamily: fonts.bold }}>✓ {right}</T>
            <T variant="tiny" color={WRONG} style={{ fontFamily: fonts.bold }}>{wrong} ✗</T>
          </Row>
          <View style={[styles.meter, { alignSelf: 'stretch', marginTop: 6 }]}>
            <View style={{ flex: right / total, backgroundColor: RIGHT }} />
            <View style={{ flex: wrong / total, backgroundColor: WRONG }} />
          </View>
          <T variant="tiny" color="rgba(255,255,255,0.75)" style={{ marginTop: 4 }} numberOfLines={1}>
            {t('party.spy.rightVotes', { count: right })}
          </T>
        </View>
      </Row>
    </GoldFrame>
  );
}

/** Reveal: one card per player — their word, who they voted for (green ✓ / red ✗ edge), points + why. */
function VoteResultCard({ index, player, isSpy, mine, name, clue, target, targetName, hit, pts, why }: { index: number; player: PartyPlayer; isSpy: boolean; mine: boolean; name: string; clue: string; target?: PartyPlayer; targetName: string; hit: boolean; pts: number; why: Why[] }) {
  const { t } = useTranslation();
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(slide, { toValue: 1, duration: 380, delay: 300 + index * 110, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
  }, [slide, index]);
  const edge: readonly [string, string, ...string[]] = isSpy ? ['#FDA4AF', '#BE123C', '#FB7185'] : hit ? ['#BBF7D0', '#16A34A', '#86EFAC'] : ['#FECACA', '#B91C1C', '#FCA5A5'];
  return (
    <Animated.View style={{ opacity: slide, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
      <LinearGradient colors={edge} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.rowFrame}>
        <LinearGradient colors={isSpy ? ['#5B0A23', myTheme().deep[0]] : [myTheme().deep[1], myTheme().deep[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.resInner, mine && { backgroundColor: 'transparent' }]}>
          <Row gap={10}>
            <LinearGradient colors={isSpy ? ['#FB7185', '#7F1D1D'] : GOLD_EDGE} style={styles.voteRing}>
              <Avatar avatarKey={player.avatarKey} size={38} />
            </LinearGradient>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="smallBold" color={mine ? '#FDE68A' : '#fff'} numberOfLines={1}>
                {isSpy ? '🕵️ ' : ''}
                {name}
              </T>
              <T variant="tiny" color="rgba(255,255,255,0.72)" numberOfLines={1}>
                {clue ? `“${clue}”` : t('party.spy.passed')}
              </T>
            </View>
            <View style={[styles.ptsPill, pts < 0 ? { backgroundColor: '#B91C1C' } : pts === 0 ? { backgroundColor: 'rgba(255,255,255,0.14)' } : null]}>
              <T style={[styles.ptsText, pts <= 0 && { color: '#fff' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {signed(pts)}
              </T>
            </View>
          </Row>
          {(
            <Row gap={8} style={[styles.votedFor, { borderColor: hit ? 'rgba(74,222,128,0.6)' : 'rgba(251,113,133,0.6)' }]}>
              <T variant="tiny" color="rgba(255,255,255,0.75)">
                {t('party.spy.votedArrow')}
              </T>
              {target ? (
                <>
                  <Avatar avatarKey={target.avatarKey} size={22} />
                  <T variant="tiny" color="#fff" style={{ fontFamily: fonts.bold, flex: 1 }} numberOfLines={1}>
                    {targetName}
                  </T>
                  <View style={[styles.hitBadge, { backgroundColor: hit ? '#16A34A' : '#DC2626' }]}>
                    <Ionicons name={hit ? 'checkmark' : 'close'} size={12} color="#fff" />
                  </View>
                </>
              ) : (
                <T variant="tiny" color={WRONG} style={{ flex: 1 }}>
                  {t('party.spy.noVote')}
                </T>
              )}
            </Row>
          )}
          {why.length > 1 ? (
            <Row gap={6} style={{ flexWrap: 'wrap', marginTop: 8 }}>
              {why.map((w, i) => (
                <View key={i} style={[styles.whyChip, { borderColor: w.p >= 0 ? 'rgba(74,222,128,0.55)' : 'rgba(251,113,133,0.6)' }]}>
                  <T variant="tiny" color={w.p >= 0 ? RIGHT : WRONG} style={{ fontFamily: fonts.bold }}>
                    {t(`party.spy.why.${w.k}`, { count: w.n ?? 0 })} {signed(w.p)}
                  </T>
                </View>
              ))}
            </Row>
          ) : null}
        </LinearGradient>
      </LinearGradient>
    </Animated.View>
  );
}

/** Scores tab: Housie-style ranking cards + how points work. */
function SpyScores({ players, meId, nameOf, lastPts, why }: { players: PartyPlayer[]; meId: string; nameOf: (id: string) => string; lastPts: Record<string, number>; why: Record<string, Why[]> }) {
  const { t } = useTranslation();
  const ranked = [...players].sort((a, b) => b.score - a.score);
  return (
    <View style={{ gap: 10, marginTop: 4 }}>
      {ranked.map((p, i) => {
        const mine = p.userId === meId;
        const lead = i === 0 && p.score > 0;
        const round = lastPts[p.userId];
        return (
          <LinearGradient key={p.userId} colors={lead ? ['#FFF7CC', '#F5B700', '#B87400', '#FFE27A'] : mine ? ['#FDE68A', '#B45309'] : GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.rowFrame, lead && styles.glow]}>
            <LinearGradient colors={lead ? ['#7C2D12', '#3B0A22'] : [myTheme().deep[1], myTheme().deep[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.rowInner, { paddingVertical: 12 }]}>
              {lead ? <ShineSweep every={2600} /> : null}
              <T style={styles.rank} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {MEDALS[i] && p.score > 0 ? MEDALS[i] : i + 1}
              </T>
              <Avatar avatarKey={p.avatarKey} size={42} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T variant="smallBold" color={mine ? '#FDE68A' : '#fff'} numberOfLines={1}>
                  {nameOf(p.userId)}
                </T>
                {round !== undefined ? (
                  <T variant="tiny" color={round >= 0 ? RIGHT : WRONG} numberOfLines={1}>
                    {t('party.spy.thisRound', { pts: signed(round) })}
                    {why[p.userId]?.length ? ` · ${why[p.userId].map((w) => t(`party.spy.why.${w.k}`, { count: w.n ?? 0 })).join(', ')}` : ''}
                  </T>
                ) : null}
              </View>
              <LinearGradient colors={GOLD_FILL} style={styles.scorePill}>
                <T style={styles.scoreText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {p.score.toLocaleString('en-IN')}
                </T>
              </LinearGradient>
            </LinearGradient>
          </LinearGradient>
        );
      })}
      <GoldFrame radius={20} colors={myTheme().deep} innerStyle={{ padding: spacing.md, gap: 6 }}>
        <Row gap={8}>
          <Ionicons name="information-circle" size={18} color="#FDE68A" />
          <T variant="smallBold" color="#FDE68A">
            {t('party.spy.pointsTitle')}
          </T>
        </Row>
        {POINT_RULES.map((grp) => (
          <View key={grp.title} style={{ marginTop: 4 }}>
            <T variant="tiny" color="#fff" style={{ fontFamily: fonts.bold, letterSpacing: 0.8, marginBottom: 4 }}>
              {grp.icon} {t(`party.spy.rules.${grp.title}`).toUpperCase()}
            </T>
            {grp.rows.map(([k, pts]) => (
              <Row key={k} gap={8} style={styles.ruleRow}>
                <T variant="tiny" color="rgba(255,255,255,0.88)" style={{ flex: 1 }}>
                  {t(`party.spy.rules.${k}`)}
                </T>
                <View style={[styles.rulePts, { backgroundColor: pts.startsWith('−') ? 'rgba(225,29,72,0.28)' : 'rgba(22,163,74,0.28)', borderColor: pts.startsWith('−') ? '#FDA4AF' : '#86EFAC' }]}>
                  <T variant="tiny" color={pts.startsWith('−') ? '#FECDD3' : '#BBF7D0'} style={{ fontFamily: fonts.bold }}>
                    {pts}
                  </T>
                </View>
              </Row>
            ))}
          </View>
        ))}
      </GoldFrame>
    </View>
  );
}

const styles = StyleSheet.create({
  bigCardWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.md, marginBottom: 4 },
  bigCardGlow: { position: 'absolute', width: 190, height: 150, borderRadius: 95, opacity: 0.28 },
  spyTag: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, backgroundColor: '#BE123C', borderWidth: 1, borderColor: '#FECDD3' },
  sheetBack: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' },
  sheetCard: { padding: spacing.lg, paddingBottom: spacing.xl, alignItems: 'center', gap: 6 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: '#FDE68A' },
  voteBtnGold: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, height: 34, borderRadius: 17, borderWidth: 1, borderColor: '#FFF7CC' },
  raysCentre: { position: 'absolute', left: '50%', top: '50%' },
  tabs: { flexDirection: 'row', gap: 6, padding: 4, marginBottom: spacing.sm, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)' },
  tab: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 38, borderRadius: 12 },
  ticket: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 4, overflow: 'hidden' },
  badgeRing: { width: 52, height: 52, borderRadius: 26, padding: 2.5 },
  badgeIn: { flex: 1, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  wordChip: { alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 14, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', maxWidth: '100%' },
  word: { fontFamily: fonts.display, fontSize: 24, lineHeight: 31, color: '#fff', letterSpacing: 1.5, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', alignItems: 'center', justifyContent: 'center' },
  popCard: { padding: spacing.lg, alignItems: 'center', overflow: 'hidden' },
  popSpy: { fontFamily: fonts.display, fontSize: 30, lineHeight: 40, color: '#FDE68A', marginTop: 4, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } },
  popWord: { alignSelf: 'stretch', marginTop: spacing.sm, paddingVertical: 10, paddingHorizontal: spacing.md, borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', overflow: 'hidden' },
  popWordText: { fontFamily: fonts.display, fontSize: 38, lineHeight: 48, color: '#fff', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.4)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } },
  popBtn: { height: 48, borderRadius: 24, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  speaker: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: 12 },
  speakerRing: { width: 52, height: 52, borderRadius: 26, padding: 3, alignItems: 'center', justifyContent: 'center' },
  speakerName: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, color: '#fff' },
  timer: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 2, borderColor: '#FDE68A' },
  timerText: { fontFamily: fonts.display, fontSize: 20, lineHeight: 24, color: '#fff', includeFontPadding: false },
  rowFrame: { padding: 1.6, borderRadius: 18 },
  rowInner: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 16.5, overflow: 'hidden' },
  glow: { shadowColor: '#F5B700', shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 10 },
  rowNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#1C0410', borderWidth: 1, borderColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  rowNumText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 15, color: '#FDE68A', includeFontPadding: false },
  ruleRow: { alignItems: 'center', paddingVertical: 3 },
  rulePts: { minWidth: 46, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1 },
  waitBox: { marginBottom: 10, padding: 10, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)' },
  waitChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 3, paddingRight: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', maxWidth: 150 },
  saidChip: { maxWidth: '58%', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  saidText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff', letterSpacing: 0.6, includeFontPadding: false },
  voteRing: { padding: 2, borderRadius: 26 },
  votedTick: { position: 'absolute', right: -3, bottom: -3, width: 20, height: 20, borderRadius: 10, backgroundColor: '#16A34A', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  yourVote: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(59,29,0,0.88)' },
  voteBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 1.5, borderColor: '#FDE68A', backgroundColor: 'rgba(245,183,0,0.12)' },
  doneChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.5)' },
  voteTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FDE68A' },
  announceOver: { position: 'absolute', left: spacing.sm, right: spacing.sm, top: 70, alignItems: 'center', zIndex: 20, elevation: 20 },
  announceCard: { alignSelf: 'stretch', paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderRadius: 20, borderWidth: 2, borderColor: '#FFF7CC', overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 12 },
  saidBox: { alignSelf: 'stretch', backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 14, padding: 10, marginBottom: spacing.sm, borderWidth: 1, borderColor: 'rgba(253,230,138,0.25)' },
  saidWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  saidPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 14, paddingVertical: 3, paddingLeft: 3, paddingRight: 9, maxWidth: '100%' },
  saidTrack: { alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: 'rgba(59,29,0,0.25)', marginTop: 8, overflow: 'hidden' },
  saidBar: { ...StyleSheet.absoluteFill, borderRadius: 3, backgroundColor: '#3B1D00', transformOrigin: 'left' },
  announceWord: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, color: '#3B0A22', marginTop: 4, letterSpacing: 1 },
  myTurnBox: { marginTop: spacing.md, padding: spacing.md, borderRadius: 18, backgroundColor: 'rgba(245,183,0,0.12)', borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.75)' },
  input: { flex: 1, height: 50, borderRadius: 25, paddingHorizontal: 18, paddingVertical: 0, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1.5, borderColor: 'rgba(251,113,133,0.6)', color: '#fff', fontFamily: fonts.medium, fontSize: 16, includeFontPadding: false, textAlignVertical: 'center' },
  sheetClose: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  sendBtn: { width: 50, height: 50, borderRadius: 25, overflow: 'hidden' },
  sendFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#FDE68A', marginTop: spacing.md, marginBottom: 8 },
  verdict: { alignSelf: 'stretch', marginHorizontal: -spacing.md, marginTop: -spacing.sm, height: 46, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(253,230,138,0.7)' },
  verdictText: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: '#fff', letterSpacing: 1.5, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  spyHalo: { position: 'absolute', top: -16, width: 124, height: 124, borderRadius: 62, backgroundColor: 'rgba(253,230,138,0.16)' },
  spyBadge: { position: 'absolute', right: -4, bottom: -2, width: 30, height: 30, borderRadius: 15, backgroundColor: '#111827', borderWidth: 2, borderColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  stamp2: { marginTop: -14, transform: [{ rotate: '-8deg' }] },
  revTile: { flex: 1, minHeight: 74, borderRadius: 16, padding: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  revWord: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FDE68A', marginTop: 2 },
  banner: { paddingVertical: spacing.lg, paddingHorizontal: spacing.md, alignItems: 'center', overflow: 'hidden' },
  resultTitle: { fontFamily: fonts.display, fontSize: 28, lineHeight: 36, color: '#fff', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } },
  spyRing: { padding: 3.5, borderRadius: 44 },
  stamp: { position: 'absolute', left: -14, right: -14, top: 30, alignItems: 'center', transform: [{ rotate: '-14deg' }] },
  stampText: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#fff', paddingHorizontal: 10, borderRadius: 6, borderWidth: 2.5, borderColor: '#fff', backgroundColor: 'rgba(220,38,38,0.88)', letterSpacing: 2, overflow: 'hidden' },
  spyName: { fontFamily: fonts.display, fontSize: 30, lineHeight: 40, color: '#fff', maxWidth: '92%' },
  spyNameWin: { fontSize: 36, lineHeight: 46, color: '#FDE68A', textShadowColor: 'rgba(245,183,0,0.85)', textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 } },
  wordPill: { marginTop: spacing.md, alignItems: 'center' },
  meterWrap: { alignSelf: 'stretch', marginTop: spacing.md },
  meter: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.3)' },
  resInner: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 16.5, overflow: 'hidden' },
  votedFor: { marginTop: 8, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1 },
  hitBadge: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff' },
  ptsPill: { minWidth: 52, alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: '#F5B700' },
  ptsText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 19, color: '#3B1D00', includeFontPadding: false },
  whyChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  rank: { width: 30, textAlign: 'center', fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FDE68A' },
  scorePill: { minWidth: 58, alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  scoreText: { fontFamily: fonts.display, fontSize: 18, lineHeight: 22, color: '#3B1D00', includeFontPadding: false },
});
