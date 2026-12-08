import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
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
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { RoundBar } from './PartyCommon';
import { GOLD_EDGE, GOLD_FILL, GoldFrame, Medallion, ShineSweep } from './Premium';

const CARD_COLORS: [string, string, string] = ['#2A0518', '#9D174D', '#DB2777'];
const SPY_COLORS: [string, string, string] = ['#140A12', '#3D0F26', '#6B2343'];
/** Reveal banner per result — in the game's own maroon / rose family (no green). */
const RESULT_COLORS: Record<string, [string, string, string]> = {
  caught: ['#4A0D2E', '#9F1239', '#E11D48'],
  escaped: ['#0B0610', '#2A0718', '#5B1239'],
  draw: ['#2A0F3D', '#6B2160', '#B4478A'],
};
const RIGHT = '#FDE68A';
const WRONG = '#FB7185';

/**
 * Find the Spy (owner, 2026-12-07): everyone's card shows the same word except the spy's (blank).
 * Round table: one by one in order, each player says one word — everyone sees it at once, and a word
 * already said is refused, so each must find a better one. The first speaker moves one seat every
 * round. Then everyone votes (not for themselves); the reveal shows who voted for whom and the points.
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
  const card = spyCard(me.role, lang);
  const iPlay = card !== null;
  const playerOf = (id?: string | null) => state.players.find((p) => p.userId === id);
  const nameOf = (id?: string | null) => (id === me.userId ? t('common.you') : (playerOf(id)?.name ?? ''));
  const order = (g.state.order ?? []).filter((id) => playerOf(id));
  const clues = g.state.clues ?? [];
  const turnId = g.phase === 'clue' ? g.state.turn : undefined;
  const myTurn = turnId === me.userId && iPlay;

  // Sounds: cards dealt, each word said, the vote, then the reveal (cheer if my side won).
  const heard = useRef('');
  useEffect(() => {
    const key = `${g.roundNo}:${g.phase}`;
    if (heard.current === key) return;
    const first = heard.current === '';
    heard.current = key;
    if (first) return;
    if (g.phase === 'clue') playGameSound('deal');
    if (g.phase === 'vote') playGameSound('pick');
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
  const saidCount = useRef(clues.length);
  useEffect(() => {
    if (clues.length > saidCount.current && g.phase === 'clue') playGameSound('pass');
    saidCount.current = clues.length;
  }, [clues.length, g.phase]);
  useEffect(() => {
    if (myTurn) playGameSound('pick');
  }, [myTurn]);

  // "Ravi said — BANANA" for everyone, 2.6 s. Kept here (not in the stage) so the last word of the
  // round still shows when the vote starts at once after it.
  const [shown, setShown] = useState<{ userId: string; text: string } | null>(null);
  const pop = useRef(new Animated.Value(0)).current;
  const seen = useRef(clues.length);
  useEffect(() => {
    if (clues.length > seen.current && g.phase !== 'reveal') {
      setShown(clues[clues.length - 1]);
      pop.setValue(0);
      Animated.sequence([
        Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
        Animated.delay(2200),
        Animated.timing(pop, { toValue: 0, duration: 260, useNativeDriver: true }),
      ]).start(({ finished }) => finished && setShown(null));
    }
    seen.current = clues.length;
  }, [clues, g.phase, pop]);
  const announce = shown ? <SaidAnnounce shown={shown} pop={pop} player={playerOf(shown.userId)} label={t('party.spy.said', { name: nameOf(shown.userId) })} passed={t('party.spy.passed')} /> : null;

  // The card turns over at the start of every round.
  const flip = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    flip.setValue(0);
    Animated.spring(flip, { toValue: 1, friction: 7, tension: 45, useNativeDriver: true }).start();
  }, [g.roundNo, flip]);

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => setText(''), [g.roundNo]);
  const send = async () => {
    const v = text.trim();
    if (!v || sending) return;
    setSending(true);
    const ok = await onClue(v);
    setSending(false);
    if (ok) setText('');
  };

  const active = state.players.filter((p) => p.active);

  // ------------------------------------------------------------------ reveal
  if (g.phase === 'reveal') {
    const result = g.state.result ?? (g.state.caught ? 'caught' : 'escaped');
    const spy = playerOf(g.state.spyId);
    const votes = g.state.votes ?? {};
    const points = g.state.points ?? {};
    const right = g.state.right ?? Object.values(votes).filter((v) => v === g.state.spyId).length;
    const wrong = g.state.wrong ?? Math.max(0, active.length - right);
    const rows = [...active].sort((a, b) => (points[b.userId] ?? 0) - (points[a.userId] ?? 0));
    const total = Math.max(1, right + wrong);
    return (
      <View>
        <RoundBar state={state} seconds={seconds} label={t('party.nextRoundIn', { count: seconds })} />
        <GoldFrame radius={24} colors={RESULT_COLORS[result]} innerStyle={styles.banner}>
          <View style={styles.bannerRays} pointerEvents="none">
            <Rays size={500} opacity={0.1} count={20} />
          </View>
          <Medallion emoji={result === 'caught' ? '🎯' : result === 'draw' ? '⚖️' : '🕵️'} size={70} />
          <T style={styles.bannerTitle} center>
            {t(`party.spy.${result}`)}
          </T>
          {spy ? (
            <Row gap={8} style={{ marginTop: 4 }}>
              <LinearGradient colors={GOLD_EDGE} style={styles.ring}>
                <Avatar avatarKey={spy.avatarKey} size={30} />
              </LinearGradient>
              <T variant="bodyMedium" color="#fff">
                {t('party.spy.wasSpy', { name: nameOf(spy.userId) })}
              </T>
            </Row>
          ) : null}
          <View style={styles.wordPill}>
            <T variant="tiny" color="rgba(255,255,255,0.8)">
              {t('party.spy.theWord')}
            </T>
            <T style={styles.wordPillText} numberOfLines={1}>
              {spyWord(g.state.word, lang)}
            </T>
          </View>
          {/* Right votes vs wrong votes */}
          <View style={styles.meterWrap}>
            <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
              <T variant="tiny" color={RIGHT}>
                🎯 {t('party.spy.rightVotes', { count: right })}
              </T>
              <T variant="tiny" color={WRONG}>
                {t('party.spy.wrongVotes', { count: wrong })} ✗
              </T>
            </Row>
            <View style={styles.meter}>
              <LinearGradient colors={GOLD_FILL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: right / total }} />
              <View style={{ flex: wrong / total, backgroundColor: 'rgba(251,113,133,0.75)' }} />
            </View>
          </View>
        </GoldFrame>

        {/* Who voted for whom, with the points */}
        <T style={styles.sectionTitle}>{t('party.spy.whoVoted')}</T>
        <View style={{ gap: 8 }}>
          {rows.map((p, i) => {
            const isSpy = p.userId === g.state.spyId;
            const target = playerOf(votes[p.userId]);
            const hit = !!target && target.userId === g.state.spyId;
            const pts = points[p.userId] ?? 0;
            const clue = clues.find((c) => c.userId === p.userId)?.text ?? '';
            return (
              <VoteResultRow key={p.userId} index={i} player={p} isSpy={isSpy} mine={p.userId === me.userId} name={nameOf(p.userId)} clue={clue} target={target} targetName={target ? nameOf(target.userId) : ''} hit={hit} pts={pts} noVote={t('party.spy.noVote')} passed={t('party.spy.passed')} />
            );
          })}
        </View>
      </View>
    );
  }

  // ------------------------------------------------------------------ my card
  const small = g.phase === 'vote';
  const cardView = card ? (
    <Animated.View
      style={{
        opacity: flip,
        transform: [
          { perspective: 900 },
          { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['100deg', '0deg'] }) },
          { scale: flip.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) },
        ],
      }}
    >
      <GoldFrame radius={22} width={2.5} colors={card.spy ? SPY_COLORS : CARD_COLORS} innerStyle={styles.card}>
        <View style={styles.cardRays} pointerEvents="none">
          <Rays size={560} opacity={0.1} count={24} />
        </View>
        <View style={styles.innerBorder} pointerEvents="none" />
        <T variant="tiny" color="#FDE68A" style={{ letterSpacing: 3 }}>
          {(card.spy ? t('party.spy.youAreSpy') : t('party.spy.yourWord')).toUpperCase()}
        </T>
        {card.spy ? (
          <View style={[styles.blank, small && { height: 40 }]}>
            <T style={styles.blankMark} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              ?
            </T>
          </View>
        ) : (
          <T style={[styles.word, small && { fontSize: 24, lineHeight: 32 }]} center numberOfLines={1} adjustsFontSizeToFit>
            {card.word}
          </T>
        )}
        {g.phase === 'clue' ? (
          <T variant="tiny" color="rgba(255,255,255,0.9)" center>
            {card.spy ? t('party.spy.spyHint') : t('party.spy.wordHint')}
          </T>
        ) : null}
      </GoldFrame>
    </Animated.View>
  ) : (
    <GoldFrame radius={20} colors={SPY_COLORS} innerStyle={{ padding: spacing.md, alignItems: 'center' }}>
      <T variant="small" color="#fff" center>
        {t('party.spy.watching')}
      </T>
    </GoldFrame>
  );

  // ------------------------------------------------------------------ clue: the round table
  if (g.phase === 'clue') {
    const turnIdx = turnId ? order.indexOf(turnId) : -1;
    return (
      <View>
        <RoundBar state={state} seconds={seconds} label={t('party.spy.turnOf', { n: Math.max(1, turnIdx + 1), total: order.length })} />
        {cardView}
        <SpeakerStage state={state} order={order} turnId={turnId} clues={clues} seconds={seconds} nameOf={nameOf} title={myTurn ? t('party.spy.yourTurn') : turnId ? t('party.spy.thinking', { name: nameOf(turnId) }) : ''} announce={announce} waitingLabel={t('party.spy.waiting')} passedLabel={t('party.spy.passed')} />
        {myTurn ? (
          <View style={styles.myTurnBox}>
            <T variant="smallBold" color="#FDE68A">
              ⭐ {t('party.spy.yourTurnHint')}
            </T>
            <Row gap={8} style={{ marginTop: 8 }}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={t('party.spy.writePlaceholder')}
                placeholderTextColor="rgba(255,255,255,0.45)"
                maxLength={30}
                autoFocus
                returnKeyType="send"
                onSubmitEditing={send}
                style={styles.input}
              />
              <Pressable onPress={withTap(send)} disabled={!text.trim() || sending} accessibilityLabel={t('party.spy.send')} style={({ pressed }) => [styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.95 }] }]}>
                <LinearGradient colors={GOLD_FILL} style={styles.sendFill}>
                  <Ionicons name="send" size={20} color="#3B1D00" />
                </LinearGradient>
              </Pressable>
            </Row>
          </View>
        ) : null}
        <WordsSaid order={order} clues={clues} turnId={turnId} playerOf={playerOf} nameOf={nameOf} meId={me.userId} title={t('party.spy.wordsSaid')} passed={t('party.spy.passed')} waiting={t('party.spy.waiting')} typing={t('party.spy.typing')} />
      </View>
    );
  }

  // ------------------------------------------------------------------ vote (my own card is not in the list)
  const done = active.filter((p) => p.picked).length;
  const voteIds = (order.length ? order : clues.map((c) => c.userId)).filter((id) => id !== me.userId && playerOf(id)?.active);
  return (
    <View>
      <RoundBar state={state} seconds={seconds} label={t('party.spy.voteLabel', { done, total: active.length })} />
      <View>
        {cardView}
        {announce ? <View style={styles.announceOver} pointerEvents="none">{announce}</View> : null}
      </View>
      <View style={{ marginTop: spacing.md, marginBottom: 8 }}>
        <T style={styles.voteTitle}>{t('party.spy.whoIsSpy')}</T>
      </View>
      {/* My vote, clearly: who I picked (gold card), or what to do */}
      {iPlay ? (
        me.vote ? (
          <LinearGradient colors={GOLD_FILL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.myVote}>
            <ShineSweep every={2400} />
            <LinearGradient colors={['#3B1D00', '#7C2D12']} style={[styles.ring, { padding: 2 }]}>
              <Avatar avatarKey={playerOf(me.vote)?.avatarKey ?? ''} size={36} />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <T variant="tiny" color="#5B2A00" style={{ fontFamily: fonts.bold, letterSpacing: 1 }}>
                ✓ {t('party.spy.yourVote').toUpperCase()}
              </T>
              <T style={styles.myVoteName} numberOfLines={1}>
                {nameOf(me.vote)}
              </T>
              <T variant="tiny" color="#5B2A00">
                {t('party.spy.changeVote')}
              </T>
            </View>
            <Ionicons name="hand-left" size={26} color="#3B1D00" />
          </LinearGradient>
        ) : (
          <View style={styles.voteHint}>
            <Ionicons name="hand-left-outline" size={20} color="#FDE68A" />
            <T variant="small" color="#fff" style={{ flex: 1 }}>
              {t('party.spy.tapToVote')}
            </T>
          </View>
        )
      ) : (
        <T variant="tiny" color="rgba(255,255,255,0.8)" style={{ marginBottom: 6 }}>
          {t('party.spy.watching')}
        </T>
      )}
      <View style={{ gap: 8 }}>
        {voteIds.map((id) => {
          const p = playerOf(id)!;
          const clue = clues.find((c) => c.userId === id)?.text ?? '';
          return <VoteRow key={id} player={p} clue={clue} chosen={me.vote === id} disabled={!iPlay} onPress={() => onVote(id)} votedLabel={t('party.spy.yourVote')} passed={t('party.spy.passed')} />;
        })}
      </View>
    </View>
  );
}

/**
 * The speaker's spotlight: whose turn it is (big photo in a pulsing gold ring, rays, the seconds left)
 * and the speaking order as a strip of seats under it (said ✓ / passed / now / next). When a word is
 * said, a gold plate pops up over the spotlight for everyone: "Ravi said — BANANA".
 */
function SpeakerStage({
  state,
  order,
  turnId,
  clues,
  seconds,
  nameOf,
  title,
  announce,
  waitingLabel,
  passedLabel,
}: {
  state: PartyState;
  order: string[];
  turnId?: string;
  clues: { userId: string; text: string }[];
  seconds: number;
  nameOf: (id?: string | null) => string;
  title: string;
  announce: React.ReactNode;
  waitingLabel: string;
  passedLabel: string;
}) {
  const pulse = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loops = [
      Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 750, easing: Easing.inOut(Easing.quad), useNativeDriver: true })])),
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 20000, easing: Easing.linear, useNativeDriver: true })),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [pulse, spin]);

  const speaker = state.players.find((p) => p.userId === turnId);
  const urgent = seconds <= 5;
  return (
    <View style={{ marginTop: spacing.md }}>
      <GoldFrame radius={24} colors={['#3A0A22', '#6B1239', '#9F1239']} innerStyle={styles.stage}>
        <View style={styles.stageRays} pointerEvents="none">
          <Animated.View style={{ transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
            <Rays size={620} opacity={0.12} count={24} />
          </Animated.View>
        </View>
        <View style={styles.spotlight} pointerEvents="none" />
        {speaker ? (
          <>
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <Animated.View style={[styles.speakerGlow, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.85] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.1] }) }] }]} />
              <LinearGradient colors={GOLD_EDGE} style={[styles.ring, { borderRadius: 50, padding: 3 }]}>
                <Avatar avatarKey={speaker.avatarKey} size={72} />
              </LinearGradient>
              <View style={[styles.stageTimer, urgent && { backgroundColor: '#E11D48' }]}>
                <Ionicons name="time" size={12} color="#fff" />
                <T style={styles.stageTimerText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {seconds}s
                </T>
              </View>
            </View>
            <T style={styles.stageTitle} center numberOfLines={1} adjustsFontSizeToFit>
              {title}
            </T>
          </>
        ) : (
          <T style={{ fontSize: 44, lineHeight: 54 }}>🕵️</T>
        )}

        {/* The table: every seat as a gold-framed name card (like the Housie winner card) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.orderStrip}>
          {order.map((id, i) => {
            const p = state.players.find((x) => x.userId === id);
            if (!p) return null;
            const c = clues.find((x) => x.userId === id);
            return <SeatCard key={id} n={i + 1} player={p} name={nameOf(id)} now={id === turnId} said={c ? c.text || passedLabel : null} passed={!!c && !c.text} waiting={waitingLabel} />;
          })}
        </ScrollView>

        {/* "Ravi said — BANANA" for everyone */}
        {announce ? <View style={styles.announce} pointerEvents="none">{announce}</View> : null}
      </GoldFrame>
    </View>
  );
}

/** The gold "Ravi said — BANANA" plate. */
function SaidAnnounce({ shown, pop, player, label, passed }: { shown: { userId: string; text: string }; pop: Animated.Value; player?: PartyPlayer; label: string; passed: string }) {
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
        <T style={styles.announceWord} center numberOfLines={2} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {shown.text ? shown.text.toUpperCase() : passed}
        </T>
      </LinearGradient>
    </Animated.View>
  );
}

/**
 * One seat at the table, dressed like the Housie winner card: shiny gold frame, dark plum plate,
 * a glint sweeping across the speaker's card, a gold-ringed photo, the name on a solid plate and the
 * word they said in a gold chip.
 */
function SeatCard({ n, player, name, now, said, passed, waiting }: { n: number; player: PartyPlayer; name: string; now: boolean; said: string | null; passed: boolean; waiting: string }) {
  const lift = useRef(new Animated.Value(now ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(lift, { toValue: now ? 1 : 0, friction: 6, tension: 80, useNativeDriver: true }).start();
  }, [now, lift]);
  const done = said !== null;
  return (
    <Animated.View style={{ transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }, { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] }}>
      <LinearGradient colors={now ? ['#FFF7CC', '#F5B700', '#B87400', '#FFE27A'] : done ? GOLD_EDGE : ['rgba(253,230,138,0.55)', 'rgba(138,97,0,0.45)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.seatFrame, now && styles.seatFrameNow]}>
        <LinearGradient colors={now ? ['#9F1239', '#4A0D2E'] : ['#4A0D2E', '#1C0410']} style={styles.seatInner}>
          {now || done ? <ShineSweep every={now ? 1400 : 3200} /> : null}
          <View style={styles.seatNum}>
            <T style={styles.orderBadgeText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {n}
            </T>
          </View>
          <LinearGradient colors={GOLD_EDGE} style={[styles.ring, { padding: 2, marginTop: 4 }]}>
            <Avatar avatarKey={player.avatarKey} size={38} />
          </LinearGradient>
          <View style={styles.seatPlate}>
            <T style={[styles.seatName, now && { color: '#FDE68A' }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {name.split(' ')[0]}
            </T>
          </View>
          <View style={[styles.seatWord, done && !passed ? styles.seatWordSaid : passed ? { backgroundColor: 'rgba(100,116,139,0.6)' } : now ? { backgroundColor: '#E11D48' } : null]}>
            <T style={[styles.seatWordText, done && !passed && { color: '#3B1D00' }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {done ? said : now ? '…' : waiting}
            </T>
          </View>
        </LinearGradient>
      </LinearGradient>
    </Animated.View>
  );
}

/** Words said so far, in speaking order — the newest pops in; the speaker shows "typing…". */
function WordsSaid({
  order,
  clues,
  turnId,
  playerOf,
  nameOf,
  meId,
  title,
  passed,
  waiting,
  typing,
}: {
  order: string[];
  clues: { userId: string; text: string }[];
  turnId?: string;
  playerOf: (id?: string | null) => PartyPlayer | undefined;
  nameOf: (id?: string | null) => string;
  meId: string;
  title: string;
  passed: string;
  waiting: string;
  typing: string;
}) {
  return (
    <View style={{ marginTop: spacing.md }}>
      <T style={styles.sectionTitle}>{title}</T>
      <View style={{ gap: 6 }}>
        {order.map((id, i) => {
          const p = playerOf(id);
          if (!p) return null;
          const c = clues.find((x) => x.userId === id);
          const speaking = id === turnId;
          return <SaidRow key={id} latest={!!c && clues[clues.length - 1]?.userId === id} n={i + 1} player={p} name={nameOf(id)} mine={id === meId} text={c ? c.text || passed : speaking ? typing : waiting} state={c ? (c.text ? 'said' : 'passed') : speaking ? 'speaking' : 'waiting'} />;
        })}
      </View>
    </View>
  );
}

function SaidRow({ latest, n, player, name, mine, text, state }: { latest: boolean; n: number; player: PartyPlayer; name: string; mine: boolean; text: string; state: 'said' | 'passed' | 'speaking' | 'waiting' }) {
  const pop = useRef(new Animated.Value(state === 'said' ? 0 : 1)).current;
  useEffect(() => {
    if (state === 'said') Animated.spring(pop, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }).start();
  }, [state, pop]);
  const said = state === 'said';
  return (
    <Row gap={spacing.sm} style={[styles.saidRow, latest && styles.saidRowLatest, state === 'speaking' && styles.saidRowSpeaking, state === 'waiting' && { opacity: 0.55 }]}>
      <View style={[styles.saidNum, state === 'speaking' && { backgroundColor: '#F5B700' }]}>
        <T style={[styles.orderBadgeText, state === 'speaking' && { color: '#3B1D00' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {n}
        </T>
      </View>
      <Avatar avatarKey={player.avatarKey} size={30} />
      <T variant="smallBold" color={mine ? '#FDE68A' : '#fff'} numberOfLines={1} style={{ width: 82 }}>
        {name}
      </T>
      <Animated.View style={{ flex: 1, alignItems: 'flex-start', transform: [{ scale: pop }] }}>
        <View style={[styles.bubble, said ? styles.bubbleSaid : styles.bubbleDim]}>
          <T style={[styles.bubbleText, said ? { color: '#3B1D00' } : { color: 'rgba(255,255,255,0.75)', fontFamily: fonts.medium, fontSize: 13 }]} numberOfLines={2}>
            {said ? `“${text}”` : text}
          </T>
        </View>
      </Animated.View>
    </Row>
  );
}

/** One player's word in the vote list; tap = my vote (gold when chosen). */
function VoteRow({ player, clue, chosen, disabled, onPress, votedLabel, passed }: { player: PartyPlayer; clue: string; chosen: boolean; disabled: boolean; onPress: () => void; votedLabel: string; passed: string }) {
  return (
    <Pressable onPress={withTap(onPress)} disabled={disabled} style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]}>
      <LinearGradient
        colors={chosen ? ['#FFF1A8', '#F5B700', '#B45309'] : ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.04)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.voteRow, chosen && styles.voteRowOn]}
      >
        {chosen ? <ShineSweep every={2200} /> : null}
        <View>
          <LinearGradient colors={GOLD_EDGE} style={styles.ring}>
            <Avatar avatarKey={player.avatarKey} size={40} />
          </LinearGradient>
          {player.picked ? (
            <View style={styles.votedDot}>
              <Ionicons name="checkmark" size={10} color="#fff" />
            </View>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <T variant="tiny" color={chosen ? '#3B1D00' : 'rgba(255,255,255,0.75)'} numberOfLines={1}>
            {player.name}
          </T>
          <T style={[styles.clue, chosen && { color: '#3B1D00' }, !clue && { opacity: 0.6, fontSize: 14 }]} numberOfLines={1}>
            {clue ? `“${clue}”` : passed}
          </T>
        </View>
        {chosen ? (
          <View style={styles.yourVote}>
            <Ionicons name="hand-left" size={12} color="#FDE68A" />
            <T variant="tiny" color="#FDE68A">
              {votedLabel}
            </T>
          </View>
        ) : (
          <Ionicons name="hand-left-outline" size={18} color="rgba(255,255,255,0.5)" />
        )}
      </LinearGradient>
    </Pressable>
  );
}

/** Reveal row: player (+ their word) → who they voted for (✓ right / ✗ wrong) → points. */
function VoteResultRow({
  index,
  player,
  isSpy,
  mine,
  name,
  clue,
  target,
  targetName,
  hit,
  pts,
  noVote,
  passed,
}: {
  index: number;
  player: PartyPlayer;
  isSpy: boolean;
  mine: boolean;
  name: string;
  clue: string;
  target?: PartyPlayer;
  targetName: string;
  hit: boolean;
  pts: number;
  noVote: string;
  passed: string;
}) {
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(slide, { toValue: 1, duration: 380, delay: 250 + index * 110, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
  }, [slide, index]);
  return (
    <Animated.View style={{ opacity: slide, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
      <LinearGradient
        colors={isSpy ? ['rgba(225,29,72,0.4)', 'rgba(76,5,25,0.5)'] : mine ? ['rgba(253,230,138,0.22)', 'rgba(253,230,138,0.05)'] : ['rgba(255,255,255,0.11)', 'rgba(255,255,255,0.03)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.resRow, isSpy && { borderColor: 'rgba(251,113,133,0.8)' }, mine && !isSpy && { borderColor: 'rgba(253,230,138,0.7)' }]}
      >
        <LinearGradient colors={isSpy ? ['#FB7185', '#7F1D1D'] : GOLD_EDGE} style={styles.ring}>
          <Avatar avatarKey={player.avatarKey} size={34} />
        </LinearGradient>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="smallBold" color={mine ? '#FDE68A' : '#fff'} numberOfLines={1}>
            {isSpy ? '🕵️ ' : ''}
            {name}
          </T>
          <T variant="tiny" color="rgba(255,255,255,0.7)" numberOfLines={1}>
            {clue ? `“${clue}”` : passed}
          </T>
        </View>
        {/* → the one they voted for */}
        <Row gap={4} style={styles.votedFor}>
          <Ionicons name="arrow-forward" size={13} color="rgba(255,255,255,0.7)" />
          {target ? (
            <>
              <View>
                <Avatar avatarKey={target.avatarKey} size={24} />
                <View style={[styles.hitBadge, { backgroundColor: hit ? '#F5B700' : '#E11D48' }]}>
                  <Ionicons name={hit ? 'checkmark' : 'close'} size={9} color={hit ? '#3B1D00' : '#fff'} />
                </View>
              </View>
              <T variant="tiny" color={hit ? RIGHT : WRONG} numberOfLines={1} style={{ maxWidth: 58 }}>
                {targetName.split(' ')[0]}
              </T>
            </>
          ) : (
            <T variant="tiny" color="rgba(255,255,255,0.5)">
              {noVote}
            </T>
          )}
        </Row>
        <View style={[styles.ptsPill, pts > 0 ? null : { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
          <T style={[styles.ptsText, pts > 0 ? null : { color: 'rgba(255,255,255,0.55)' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            +{pts}
          </T>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, paddingVertical: spacing.md + 2, alignItems: 'center', gap: 4 },
  cardRays: { position: 'absolute', top: -140, left: '50%', marginLeft: -280 },
  innerBorder: { position: 'absolute', left: 7, right: 7, top: 7, bottom: 7, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  word: { fontFamily: fonts.display, fontSize: 30, lineHeight: 40, color: '#FDE68A', letterSpacing: 1 },
  blank: { width: '62%', height: 50, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.45)', backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center', marginVertical: 2 },
  blankMark: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, color: 'rgba(255,255,255,0.55)' },
  stage: { paddingTop: spacing.lg, paddingBottom: spacing.sm, alignItems: 'center', overflow: 'hidden', minHeight: 230 },
  stageRays: { position: 'absolute', top: -200, left: '50%', marginLeft: -310 },
  spotlight: { position: 'absolute', top: -60, width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(253,230,138,0.12)' },
  speakerGlow: { position: 'absolute', width: 104, height: 104, borderRadius: 52, backgroundColor: '#F5B700' },
  stageTimer: { position: 'absolute', bottom: -8, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: '#3A0A22', borderWidth: 1.5, borderColor: '#FDE68A' },
  stageTimerText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#fff', includeFontPadding: false },
  stageTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 30, color: '#FDE68A', marginTop: 14, paddingHorizontal: spacing.md },
  orderStrip: { gap: 8, paddingHorizontal: spacing.md, paddingTop: spacing.md + 4, paddingBottom: 8 },
  seatFrame: { width: 86, padding: 1.8, borderRadius: 16 },
  seatFrameNow: { shadowColor: '#F5B700', shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 10 },
  seatInner: { borderRadius: 14.5, alignItems: 'center', paddingTop: 6, paddingBottom: 6, paddingHorizontal: 5, overflow: 'hidden' },
  seatNum: { position: 'absolute', left: 5, top: 5, width: 17, height: 17, borderRadius: 9, backgroundColor: '#1C0410', borderWidth: 1, borderColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  seatPlate: { alignSelf: 'stretch', marginTop: 5, paddingVertical: 2, borderRadius: 7, backgroundColor: '#12030B', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)' },
  seatName: { fontFamily: fonts.bold, fontSize: 11.5, lineHeight: 15, color: '#fff', textAlign: 'center', includeFontPadding: false },
  seatWord: { alignSelf: 'stretch', marginTop: 4, paddingHorizontal: 4, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)' },
  seatWordSaid: { backgroundColor: '#FDE68A' },
  seatWordText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: 'rgba(255,255,255,0.8)', textAlign: 'center', includeFontPadding: false },
  announceOver: { position: 'absolute', left: spacing.md, right: spacing.md, top: 12, alignItems: 'center' },
  myVote: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm + 2, borderRadius: 18, borderWidth: 1.5, borderColor: '#FFF7CC', overflow: 'hidden', marginBottom: 10 },
  myVoteName: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: '#3B1D00' },
  voteHint: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm + 2, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(253,230,138,0.7)', backgroundColor: 'rgba(245,183,0,0.08)', marginBottom: 10 },
  orderSeat: { width: 54, alignItems: 'center', paddingVertical: 5, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  orderSeatNow: { borderColor: '#FDE68A', backgroundColor: 'rgba(245,183,0,0.22)' },
  orderBadge: { position: 'absolute', right: -5, top: -4, width: 16, height: 16, borderRadius: 8, backgroundColor: '#3A0A22', borderWidth: 1, borderColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  orderBadgeText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#FDE68A', includeFontPadding: false },
  orderName: { marginTop: 3, fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#fff', maxWidth: 50, includeFontPadding: false },
  announce: { position: 'absolute', left: spacing.md, right: spacing.md, top: '22%', alignItems: 'center' },
  announceCard: { alignSelf: 'stretch', paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderRadius: 20, borderWidth: 2, borderColor: '#FFF7CC', overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 12 },
  announceWord: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, color: '#3B0A22', marginTop: 4, letterSpacing: 1 },
  saidRowLatest: { borderColor: '#F5B700', backgroundColor: 'rgba(245,183,0,0.16)' },
  myTurnBox: { marginTop: spacing.md, padding: spacing.md, borderRadius: 18, backgroundColor: 'rgba(245,183,0,0.12)', borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.75)' },
  input: { flex: 1, height: 50, borderRadius: 25, paddingHorizontal: 18, paddingVertical: 0, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1.5, borderColor: 'rgba(251,113,133,0.6)', color: '#fff', fontFamily: fonts.medium, fontSize: 16, includeFontPadding: false, textAlignVertical: 'center' },
  sendBtn: { width: 50, height: 50, borderRadius: 25, overflow: 'hidden' },
  sendFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#FDE68A', marginTop: spacing.md, marginBottom: 8 },
  saidRow: { paddingVertical: 6, paddingHorizontal: 8, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  saidRowSpeaking: { borderColor: '#FDE68A', backgroundColor: 'rgba(245,183,0,0.14)' },
  saidNum: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#3A0A22', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)', alignItems: 'center', justifyContent: 'center' },
  bubble: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14, borderBottomLeftRadius: 4, maxWidth: '100%' },
  bubbleSaid: { backgroundColor: '#FDE68A' },
  bubbleDim: { backgroundColor: 'rgba(255,255,255,0.08)' },
  bubbleText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  voteTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FDE68A' },
  voteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm + 2, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
  voteRowOn: { borderColor: '#FFF1A8', borderWidth: 1.5 },
  votedDot: { position: 'absolute', right: -2, bottom: -2, width: 16, height: 16, borderRadius: 8, backgroundColor: '#E11D48', borderWidth: 1.5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  clue: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 23, color: '#fff' },
  yourVote: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(59,29,0,0.85)' },
  ring: { padding: 2, borderRadius: 24 },
  banner: { padding: spacing.lg, alignItems: 'center', gap: 4 },
  bannerRays: { position: 'absolute', top: -180, left: '50%', marginLeft: -250 },
  bannerTitle: { fontFamily: fonts.display, fontSize: 24, lineHeight: 32, color: '#fff', marginTop: 6 },
  wordPill: { marginTop: spacing.sm, alignItems: 'center', paddingHorizontal: 18, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
  wordPillText: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FDE68A' },
  meterWrap: { alignSelf: 'stretch', marginTop: spacing.md },
  meter: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.3)' },
  resRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  votedFor: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.28)' },
  hitBadge: { position: 'absolute', right: -3, bottom: -3, width: 13, height: 13, borderRadius: 7, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#fff' },
  ptsPill: { minWidth: 46, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: '#F5B700' },
  ptsText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#3B1D00', includeFontPadding: false },
});
