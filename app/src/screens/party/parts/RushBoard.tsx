import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { Row, T } from '@/components/ui';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import type { PartyState } from '@/services/partyService';
import { playGameSound, withTap } from '@/services/sounds';
import { rushCanPlay, rushIsWild, rushSorted, rushValue } from '@/game/engine/rush';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { CARD_RATIO, RushBack, RushCard, RushWheel } from './RushCards';
import { rushDeck } from './rushDecks';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { Chances, darkOf } from './BoardBits';

const COLOR_KEYS = ['red', 'yellow', 'green', 'blue'] as const;
/** Rounds whose deal animation already played on this phone (game id : round). */
const DEALT = new Set<string>();
type Box = { x: number; y: number; w: number; h: number };
const toBox = (l: { x: number; y: number; width: number; height: number }): Box => ({ x: l.x, y: l.y, w: l.width, h: l.height });
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/**
 * Colour Rush live (our own colour-matching card game): the others round the top with their card
 * counts, the table in the middle (draw pile, the face-up card popping in, the colour to match, the
 * direction ring, any +2 / +4 waiting), and my hand fanned at the bottom — cards I can play stand up
 * and glow. A wild asks for a colour; with two cards left, tap "Last card!" before playing one.
 */
export function RushBoard({
  state,
  seconds,
  busy,
  onPlay,
  onDraw,
  onPass,
}: {
  state: PartyState;
  seconds: number;
  busy: boolean;
  onPlay: (index: number, color: number | null, last: boolean) => Promise<boolean>;
  onDraw: () => void;
  onPass: () => void;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const deckNo = Number(g.options?.look ?? 0) || 0;
  const deck = rushDeck(deckNo);
  // Each player's own Colour Rush deck (owner, 2026-12-27): their card backs and the cards they play show in
  // their look on every phone (options.rushLooks, sent by each phone); the table and draw pile are the host's.
  const looks = (g.options as { rushLooks?: Record<string, number> } | undefined)?.rushLooks ?? {};
  const deckOf = (uid?: string | null) => (uid && looks[uid] != null ? Number(looks[uid]) || 0 : deckNo);
  const myDeck = deckOf(me);
  const order: string[] = s.order ?? [];
  const counts = s.counts ?? {};
  const hand = state.me.hand ?? [];
  const isMyTurn = s.turn === me && g.status === 'playing';
  const phase = g.phase;
  const top = Number(s.top ?? 0);
  const color = Number(s.color ?? 0);
  const pending = Number(s.pending ?? 0);
  const dir = (s.dir ?? 1) >= 0 ? 1 : -1;
  const outOf = (uid: string) => !state.players.find((p) => p.userId === uid)?.active;
  const nameOf = (uid?: string | null) => (uid === me ? t('party.you') : state.players.find((p) => p.userId === uid)?.name ?? '');
  const table = { top, color, pending, pendingKind: s.pendingKind ?? null, stack: s.stack !== false };

  // ---------- my moves
  const [sending, setSending] = useState(false);
  const [armed, setArmed] = useState(false);
  const [wildIdx, setWildIdx] = useState<number | null>(null);
  useEffect(() => setArmed(false), [s.turn, g.turnNo]);
  // Any change on the table ends a "sending" wait (it used to wait for the next turn only, so after drawing a card
  // that fits, Play / Keep did nothing — the screen still thought the draw was being sent).
  useEffect(() => setSending(false), [s.turn, g.turnNo, phase, hand.length, s.last?.at]);
  const canAct = isMyTurn && !sending && !busy;
  const playable = (idx: number) => isMyTurn && (phase !== 'drawn' || idx === s.drawnIdx) && rushCanPlay(table, hand[idx]);
  const lastCall = useRef(false);
  const play = async (idx: number, col: number | null, callLast?: boolean) => {
    setSending(true);
    const ok = await onPlay(idx, col, (callLast ?? (armed || lastCall.current)) && hand.length === 2);
    lastCall.current = false;
    if (!ok) setSending(false);
  };
  const tapCard = (idx: number) => {
    if (!canAct || !playable(idx)) return;
    if (rushIsWild(hand[idx])) setWildIdx(idx);
    else play(idx, null);
  };
  const drawCard = () => {
    if (!canAct || phase !== 'play') return;
    setSending(true);
    onDraw();
  };
  const fitsNow = isMyTurn && phase === 'play' ? hand.filter((_, i) => playable(i)).length : 0;

  // ---------- what just happened: sounds, the card popping onto the pile and a pop-up for the special cards
  const last = s.last;
  const topBy = useRef<string | null>(null);
  if (last?.action === 'play') topBy.current = last.userId;
  const topDeck = deckOf(topBy.current);
  const pop = useRef(new Animated.Value(1)).current;
  const from = useRef(new Animated.Value(0)).current;
  const seen = useRef(last?.at);
  const [shout, setShout] = useState<{ name: string; at: number } | null>(null);
  const [fly, setFly] = useState<{ to: string; n: number; at: number; deck: number } | null>(null);
  const [event, setEvent] = useState<{ icon: string; big: string; text: string; colors: [string, string]; at: number } | null>(null);
  useEffect(() => {
    if (!last || last.at === seen.current) return;
    seen.current = last.at;
    if (last.action === 'play') {
      playGameSound('rushPlace');
      from.setValue(last.userId === me ? 1 : -1);
      pop.setValue(0);
      Animated.parallel([
        Animated.spring(pop, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
        Animated.timing(from, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
      const v = last.card !== undefined ? rushValue(last.card) : null;
      const n = order.length;
      const turnAt = order.indexOf(s.turn ?? '');
      const victim = v === 'skip' && n > 1 && turnAt >= 0 ? order[(turnAt - dir + n) % n] : s.turn;
      const who = firstName(nameOf(victim));
      const ev =
        v === 'draw2'
          ? { icon: '➕', big: '+2', text: t('party.rush.evDraw', { name: who, count: pending || 2 }), colors: ['#F87171', '#991B1B'] as [string, string] }
          : v === 'wild4'
            ? { icon: '🌈', big: '+4', text: t('party.rush.evDraw', { name: who, count: pending || 4 }), colors: ['#C084FC', '#581C87'] as [string, string] }
            : v === 'skip'
              ? { icon: '⛔', big: t('party.rush.evSkipBig'), text: t('party.rush.evSkip', { name: who }), colors: ['#FB923C', '#9A3412'] as [string, string] }
              : v === 'reverse'
                ? { icon: '🔄', big: t('party.rush.evReverseBig'), text: t('party.rush.evReverse'), colors: ['#38BDF8', '#075985'] as [string, string] }
                : v === 'wild'
                  ? { icon: '🎨', big: t('party.rush.evWildBig'), text: t('party.rush.chose', { name: firstName(nameOf(last.userId)), color: t(`party.rush.colors.${COLOR_KEYS[last.color ?? 0]}`) }), colors: [deck.suits[last.color ?? 0], darkOf(deck.suits[last.color ?? 0])] as [string, string] }
                  : null;
      if (ev) {
        setEvent({ ...ev, at: last.at });
        playGameSound('lucky');
      }
      if (!last.penalty && counts[last.userId] === 1) {
        playGameSound('show');
        setShout({ name: nameOf(last.userId), at: last.at });
      }
    } else if (last.action === 'draw') {
      playGameSound('rushDeal');
      // a card flies off the deck to whoever drew (my hand, or their seat)
      setFly({ to: last.userId, n: Math.min(4, last.n ?? 1), at: last.at, deck: deckNo });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last?.at]);
  useEffect(() => {
    if (!shout) return;
    const id = setTimeout(() => setShout(null), 2600);
    return () => clearTimeout(id);
  }, [shout]);
  const eventAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!event) return;
    eventAnim.setValue(0);
    Animated.sequence([
      Animated.spring(eventAnim, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.delay(1300),
      Animated.timing(eventAnim, { toValue: 2, duration: 260, useNativeDriver: true }),
    ]).start(() => setEvent((e) => (e && e.at === event.at ? null : e)));
  }, [event, eventAnim]);

  // ---------- my turn: a chime and a pop-up, so it is never missed
  const [turnPop, setTurnPop] = useState<number | null>(null);
  const turnAnim = useRef(new Animated.Value(0)).current;
  const turnKey = isMyTurn ? `${g.turnNo ?? ''}:${s.turn}` : '';
  const lastTurnKey = useRef('');
  useEffect(() => {
    if (!turnKey || turnKey === lastTurnKey.current) return;
    lastTurnKey.current = turnKey;
    playGameSound('rushTurn');
    setTimeout(() => playGameSound('rushFan'), 250);
    setTurnPop(Date.now());
    turnAnim.setValue(0);
    Animated.sequence([
      Animated.spring(turnAnim, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      Animated.delay(1400),
      Animated.timing(turnAnim, { toValue: 2, duration: 260, useNativeDriver: true }),
    ]).start(() => setTurnPop(null));
  }, [turnKey, turnAnim]);

  // ---------- a card I drew: shown big; if it fits, a window asks Play / Keep
  const prevHand = useRef<number[]>(hand);
  const [drewShow, setDrewShow] = useState<{ cards: number[]; fits: boolean; at: number } | null>(null);
  const drewAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const before = prevHand.current;
    prevHand.current = hand;
    if (hand.length <= before.length || !last || last.action !== 'draw' || last.userId !== me) return;
    const got = hand.slice(before.length);
    const fits = got.length === 1 && phase === 'drawn';
    setDrewShow({ cards: got, fits, at: Date.now() });
    drewAnim.setValue(0);
    if (fits) {
      Animated.sequence([Animated.delay(420), Animated.spring(drewAnim, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true })]).start();
      return;
    }
    Animated.sequence([
      Animated.delay(420),
      Animated.spring(drewAnim, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }),
      Animated.delay(1200),
      Animated.timing(drewAnim, { toValue: 2, duration: 380, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
    ]).start(() => setDrewShow(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hand.length]);
  useEffect(() => {
    if (drewShow?.fits && phase !== 'drawn') setDrewShow(null);
  }, [phase, drewShow?.fits]);
  const decideDrawn = (playNow: boolean, callLast = false) => {
    if (!isMyTurn || busy) return;
    const idx = s.drawnIdx;
    setDrewShow(null);
    if (playNow && idx != null) {
      lastCall.current = callLast;
      if (callLast) playGameSound('show');
      if (rushIsWild(hand[idx])) setWildIdx(idx);
      else play(idx, null, callLast);
    } else {
      setSending(true);
      onPass();
    }
  };
  const shoutAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!shout) return;
    shoutAnim.setValue(0);
    Animated.spring(shoutAnim, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }).start();
  }, [shout, shoutAnim]);
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 7000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin]);
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 650, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  // ---------- the round table, sized to the real width of the page (window width minus a guessed padding made the
  // sides uneven). The felt in the middle, every player on a seat round it at the SAME gap from the rim (me at the bottom).
  const [boxW, setBoxW] = useState(width - spacing.lg * 2);
  const T_ = boxW;
  const myAt = order.indexOf(me);
  const ring = myAt >= 0 ? [...order.slice(myAt), ...order.slice(0, myAt)] : order; // me first, then play order
  const N = Math.max(2, ring.length);
  const seatW = Math.round(Math.min(92, T_ * 0.235));
  const seatH = Math.round(seatW * 0.36 + 82);
  const GAP = 12;
  const dirs = Array.from({ length: N }, (_, k) => {
    const a = ((90 + (360 * k) / N) * Math.PI) / 180;
    return { ux: Math.cos(a), uy: Math.sin(a) };
  });
  // how far a seat's centre sits past the rim along its direction (half the box seen from that side)
  const ext = (d: { ux: number; uy: number }) => Math.abs(d.ux) * (seatW / 2) + Math.abs(d.uy) * (seatH / 2);
  const rim = Math.max(10, T_ * 0.03);
  // an oval table (taller than wide), so the side seats leave the felt big enough for real-size cards
  let Rx = Math.min(T_ * 0.27, 120);
  const edge = (d: { ux: number; uy: number }, rx: number) => 1 / Math.sqrt((d.ux / rx) ** 2 + (d.uy / (rx * 1.25)) ** 2);
  for (let i = 0; i < 60; i++) {
    const over = dirs.some((d) => Math.abs(d.ux) * (edge(d, Rx) + GAP + ext(d)) + seatW / 2 > T_ / 2 - 2);
    if (!over) break;
    Rx -= 2;
  }
  const Ry = Rx * 1.25;
  const Dx = (Rx - rim) * 2; // the felt
  const Dy = (Ry - rim) * 2;
  const D = Dx;
  const H_ = Math.ceil(2 * Math.max(...dirs.map((d) => Math.abs(d.uy) * (edge(d, Rx) + GAP + ext(d)) + seatH / 2)) + 4);
  const cx = T_ / 2;
  const cy = H_ / 2;
  const seatAt = (k: number) => {
    const d = dirs[k % N];
    const r = edge(d, Rx) + GAP + ext(d);
    return { x: cx + d.ux * r, y: cy + d.uy * r };
  };
  const cardW = Math.min(64, (Dx / 2 - 6) / 1.12);
  const handW = Math.min(84, (T_ - 10) / 4.4);

  // ---------- the deal: shuffle on the table, then one card at a time round the table in play order
  const dealKey = `${g.id}:${g.roundNo ?? 1}`;
  const fresh = g.status === 'playing' && !last && hand.length > 0;
  const [dealing, setDealing] = useState(false);
  const [handY, setHandY] = useState(H_ + 60);
  useEffect(() => {
    if (!fresh || DEALT.has(dealKey)) return;
    DEALT.add(dealKey);
    const id = setTimeout(() => setDealing(true), 60);
    return () => clearTimeout(id);
  }, [fresh, dealKey]);
  const reveal = useRef(new Animated.Value(1)).current;
  const dealDone = () => {
    setDealing(false);
    reveal.setValue(0);
    playGameSound('rushFan');
    Animated.timing(reveal, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };

  // ---------- my hand: on my turn the cards that fit open up full size, the rest stay small and tucked in;
  // when it is not my turn the whole hand closes up.
  const open = useRef(new Animated.Value(isMyTurn ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(open, { toValue: isMyTurn && !dealing ? 1 : 0, friction: 7, tension: 60, useNativeDriver: true }).start();
  }, [isMyTurn, dealing, open]);
  const sorted = rushSorted(hand);
  const nCards = sorted.length;
  const handAvail = T_ - 12;
  const stepClosed = Math.min(handW * 0.42, nCards > 1 ? (handAvail - handW) / (nCards - 1) : handW);
  const stepFit = Math.max(stepClosed, handW * 0.86);
  const openSteps = sorted.map(({ index }) => (playable(index) ? stepFit : stepClosed));
  let acc = 0;
  const xOpenRaw = sorted.map((_, i) => {
    const x = acc;
    acc += i < nCards - 1 ? openSteps[i] : 0;
    return x;
  });
  const openW = nCards ? acc + handW : 0;
  const closedW = nCards ? handW + stepClosed * (nCards - 1) : 0;
  const contentW = Math.max(openW, handAvail);
  const handH = handW * CARD_RATIO + 20;

  const status = useMemo(() => {
    if (!last) return t('party.rush.start');
    const name = nameOf(last.userId);
    if (last.action === 'draw') return t('party.rush.drew', { name, count: last.n ?? 1 });
    if (last.penalty) return t('party.rush.penalty', { name });
    if (last.card !== undefined && last.card >= 64) return t('party.rush.chose', { name, color: t(`party.rush.colors.${COLOR_KEYS[last.color ?? 0]}`) });
    return t('party.rush.played', { name });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last?.at]);
  const turnHint = !isMyTurn ? '' : phase === 'drawn' ? t('party.rush.drawnPlayable') : pending > 0 ? t('party.rush.turnMustDraw', { count: pending }) : fitsNow ? t('party.rush.turnFits', { count: fitsNow }) : t('party.rush.turnNone');
  const mustDraw = isMyTurn && phase === 'play' && (pending > 0 || fitsNow === 0);

  const showDrawPop = mustDraw && canAct && !dealing && !turnPop && !fly;
  return (
    <View onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w > 0 && Math.abs(w - boxW) > 1) setBoxW(w); }}>
      {g.rounds > 1 ? (
        <View style={styles.seriesPill}>
          <T variant="smallBold" color="#FDE68A" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            🏆 {t('party.board.gameOf', { n: g.roundNo, total: g.rounds })}
          </T>
        </View>
      ) : null}

      <View>
        {/* ===== The round table ===== */}
        <View style={{ width: T_, height: H_ }}>
          {/* rim (polished wood + gold) and the felt */}
          <LinearGradient colors={['#FDE68A', deck.edge, '#78350F', '#3B1D08']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.rim, { left: cx - Dx / 2 - rim, top: cy - Dy / 2 - rim, width: Dx + rim * 2, height: Dy + rim * 2, borderRadius: Dx / 2 + rim }]} />
          <View style={[styles.felt, { left: cx - Dx / 2, top: cy - Dy / 2, width: Dx, height: Dy, borderRadius: Dx / 2 }]}>
            <LinearGradient colors={[deck.felt[0], deck.felt[1]]} start={{ x: 0.3, y: 0 }} end={{ x: 0.7, y: 1 }} style={StyleSheet.absoluteFill} />
            {deck.ultra != null ? <Image resizeMethod="scale" fadeDuration={0} source={ULTRA_ART[deck.ultra].rushFelt} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
            <View style={[StyleSheet.absoluteFill, { borderRadius: Dx / 2, borderWidth: 2, borderColor: 'rgba(255,255,255,0.18)' }]} />
          </View>
          {/* the order ring: three glowing arrows turning the way play goes */}
          <Animated.View pointerEvents="none" style={{ position: 'absolute', left: cx - D * 0.46, top: cy - D * 0.46, width: D * 0.92, height: D * 0.92, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: dir > 0 ? ['0deg', '360deg'] : ['360deg', '0deg'] }) }] }}>
            <OrderRing size={D * 0.92} dir={dir} color={deck.edge} />
          </Animated.View>
          {/* the open pile in the very middle */}
          <View style={{ position: 'absolute', zIndex: 3, left: cx + cardW * 0.1, top: cy - (cardW * CARD_RATIO) / 2 - 2, width: cardW, height: cardW * CARD_RATIO }}>
            <View style={[styles.pileShadow, { borderRadius: cardW * 0.14 }]} />
            <Animated.View
              style={{
                transform: [
                  { translateY: from.interpolate({ inputRange: [-1, 0, 1], outputRange: [-150, 0, 220] }) },
                  { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [1.4, 1] }) },
                  { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', `${(((last?.at ?? 0) * 7) % 10) - 5}deg`] }) },
                ],
              }}
            >
              <RushCard card={top} w={cardW} deck={topDeck} chosenColor={top >= 64 ? color : undefined} />
            </Animated.View>
          </View>
          {/* the colour to match, under the pile */}
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: cy + (cardW * CARD_RATIO) / 2 + 2, alignItems: 'center' }}>
            <Row gap={6} style={{ alignItems: 'center' }}>
              <View style={[styles.colorPill, { backgroundColor: deck.suits[color] }]}>
                <T style={styles.pillText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t(`party.rush.colors.${COLOR_KEYS[color]}`)}
                </T>
              </View>
              {pending > 0 ? (
                <View style={styles.pendingPill}>
                  <T style={styles.pillText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    +{pending}
                  </T>
                </View>
              ) : null}
            </Row>
          </View>
          {/* the draw pile beside it: tap to draw (it glows and bounces when drawing is my move) */}
          <Pressable
            onPress={withTap(drawCard)}
            disabled={!canAct || phase !== 'play'}
            accessibilityLabel={t('party.rush.draw')}
            style={{ position: 'absolute', zIndex: 2, left: cx - cardW / 2, top: cy - (cardW * CARD_RATIO) / 2 - 6 }}
          >
            <Animated.View style={{ transform: [{ scale: mustDraw ? pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) : 1 }] }}>
              {/* a squared-up deck: the card edges showing down one side, the top card on it */}
              {[5, 4, 3, 2, 1].map((o) => (
                <View key={o} style={[styles.deckEdge, { left: -o * 0.9, top: o * 1.3, width: cardW, height: cardW * CARD_RATIO, borderRadius: cardW * 0.13 }]} />
              ))}
              <RushBack w={cardW} deck={deckNo} />
              {canAct && phase === 'play' ? <View style={[styles.pileGlow, { borderRadius: cardW * 0.12 }, mustDraw && { borderColor: '#F87171' }]} /> : null}
              {canAct && phase === 'play' ? (
                <View style={styles.drawTag}>
                  <T style={styles.drawTagText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {pending > 0 ? t('party.rush.drawN', { count: pending }) : t('party.rush.draw')}
                  </T>
                </View>
              ) : null}
            </Animated.View>
          </Pressable>

          {/* the seats */}
          {ring.map((uid, k) => {
            const p = state.players.find((x) => x.userId === uid);
            if (!p) return null;
            const at = seatAt(k);
            const mine = uid === me;
            return (
              <Seat
                key={uid}
                left={at.x - seatW / 2}
                top={at.y - seatH / 2}
                w={seatW}
                h={seatH}
                name={mine ? t('party.you') : firstName(p.name)}
                avatarKey={p.avatarKey}
                count={counts[uid] ?? 0}
                turn={s.turn === uid}
                seconds={seconds}
                out={outOf(uid)}
                mine={mine}
                misses={s.misses?.[uid] ?? 0}
                wins={g.rounds > 1 ? s.wins?.[uid] ?? 0 : null}
                deck={deckOf(uid)}
                edge={deck.edge}
                pulse={pulse}
              />
            );
          })}

          {/* pop-ups on the table: special cards, last card */}
          {event ? (
            <View pointerEvents="none" style={styles.center}>
              <Animated.View
                style={{
                  opacity: eventAnim.interpolate({ inputRange: [0, 0.3, 1, 2], outputRange: [0, 1, 1, 0] }),
                  transform: [{ scale: eventAnim.interpolate({ inputRange: [0, 1, 2], outputRange: [0.3, 1, 1.15] }) }, { rotate: eventAnim.interpolate({ inputRange: [0, 0.6, 1, 2], outputRange: ['-10deg', '4deg', '0deg', '0deg'] }) }],
                }}
              >
                <LinearGradient colors={event.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.eventCard}>
                  <T style={{ fontSize: 26, lineHeight: 32 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {event.icon}
                  </T>
                  <View style={{ flexShrink: 1 }}>
                    <T style={styles.eventBig} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                      {event.big}
                    </T>
                    <T style={styles.eventText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={2}>
                      {event.text}
                    </T>
                  </View>
                </LinearGradient>
              </Animated.View>
            </View>
          ) : null}
          {shout ? (
            <View pointerEvents="none" style={styles.center}>
              <Animated.View style={[styles.shoutRing, { opacity: shoutAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }), transform: [{ scale: shoutAnim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.2] }) }] }]} />
              <Animated.View style={{ transform: [{ scale: shoutAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { rotate: shoutAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['-8deg', '4deg', '0deg'] }) }] }}>
                <LinearGradient colors={['#FFF1A8', '#F5B700', '#B45309']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.shoutInner}>
                  <T style={{ fontSize: 30, lineHeight: 36 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    📣
                  </T>
                  <View style={{ flexShrink: 1 }}>
                    <T style={styles.shoutBig} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                      {t('party.rush.lastCard').toUpperCase()}
                    </T>
                    <T style={styles.shoutText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                      {t('party.rush.oneLeft', { name: shout.name })}
                    </T>
                  </View>
                </LinearGradient>
              </Animated.View>
            </View>
          ) : null}
          {turnPop ? (
            <View pointerEvents="none" style={styles.center}>
              <Animated.View
                style={{
                  opacity: turnAnim.interpolate({ inputRange: [0, 0.3, 1, 2], outputRange: [0, 1, 1, 0] }),
                  transform: [{ scale: turnAnim.interpolate({ inputRange: [0, 1, 2], outputRange: [0.4, 1, 0.9] }) }],
                }}
              >
                <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.turnCard}>
                  <T style={styles.turnBig} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    ⭐ {t('party.rush.turnBanner')}
                  </T>
                  <T style={styles.turnText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={2}>
                    {turnHint}
                  </T>
                </LinearGradient>
              </Animated.View>
            </View>
          ) : null}
        </View>

        {/* my turn and nothing fits: a pop-up on the table with the Draw button */}
        {showDrawPop ? (
          <View style={[styles.center, { height: H_, bottom: undefined }]} pointerEvents="box-none">
            <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.drawPop}>
              <T style={styles.turnBig} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                ⭐ {t('party.rush.turnBanner')}
              </T>
              <T style={styles.turnText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={2}>
                {turnHint}
              </T>
              <Pressable onPress={withTap(drawCard)} style={({ pressed }) => [{ alignSelf: 'stretch', marginTop: 10 }, pressed && { transform: [{ scale: 0.97 }] }]}>
                <LinearGradient colors={pending > 0 ? ['#EF4444', '#991B1B'] : [deck.back[0], deck.back[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.drawPopBtn}>
                  <Ionicons name="layers" size={18} color="#FFFFFF" />
                  <T style={styles.bigBtnText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {pending > 0 ? t('party.rush.drawN', { count: pending }) : t('party.rush.draw')} · {seconds}s
                  </T>
                </LinearGradient>
              </Pressable>
            </LinearGradient>
          </View>
        ) : null}

        {/* a card flying off the deck to whoever drew */}
        {fly ? (
          <FlyCards
            key={fly.at}
            n={fly.n}
            deck={fly.deck}
            cardW={cardW}
            from={{ x: cx, y: cy - 6 }}
            to={fly.to === me ? { x: T_ / 2, y: handY, s: handW / cardW } : (() => { const at = seatAt(Math.max(0, ring.indexOf(fly.to))); return { x: at.x, y: at.y, s: 0.4 }; })()}
            onDone={() => setFly((x) => (x && x.at === fly.at ? null : x))}
          />
        ) : null}

        {/* status line */}
        <View style={styles.statusRow}>
          {isMyTurn ? (
            <LinearGradient colors={mustDraw ? ['#EF4444', '#991B1B'] : ['#FDE047', '#F59E0B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.myTurnBar}>
              <T style={[styles.myTurnText, mustDraw && { color: '#fff' }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {turnHint} · {seconds}s
              </T>
            </LinearGradient>
          ) : (
            <>
              <T variant="smallBold" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {s.turn ? t('party.board.theirTurn', { name: firstName(nameOf(s.turn)) }) + ` · ${seconds}s` : status}
              </T>
              <T variant="tiny" color="rgba(255,255,255,0.75)" numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {status}
              </T>
            </>
          )}
        </View>

        {/* my actions */}
        {isMyTurn ? (
          <Row gap={spacing.sm} style={{ justifyContent: 'center', marginBottom: spacing.sm }}>
            {phase === 'drawn' ? (
              <ActionPill icon="hand-left" label={t('party.rush.keepIt')} colors={['#475569', '#1E293B']} onPress={() => decideDrawn(false)} />
            ) : (
              <ActionPill icon="layers" label={pending > 0 ? t('party.rush.drawN', { count: pending }) : t('party.rush.draw')} colors={pending > 0 ? ['#EF4444', '#991B1B'] : [deck.back[0], deck.back[1]]} onPress={drawCard} />
            )}
            {hand.length === 2 ? (
              <ActionPill
                icon="megaphone"
                label={t('party.rush.lastCard')}
                colors={armed ? ['#FFF1A8', '#F5B700'] : ['#7C2D12', '#431407']}
                dark={armed}
                onPress={() => {
                  if (!armed) playGameSound('show');
                  setArmed((a) => !a);
                }}
              />
            ) : null}
          </Row>
        ) : null}

        {/* my hand */}
        <View onLayout={(e) => setHandY(e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2)} style={[styles.handTray, isMyTurn && styles.handTrayOn, { opacity: dealing ? 0 : 1 }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} scrollEnabled={openW > handAvail}>
            <View style={{ width: contentW, height: handH }}>
              {sorted.map(({ card, index }, i) => {
                const can = playable(index);
                const xOpen = (contentW - openW) / 2 + xOpenRaw[i];
                const xClosed = (contentW - closedW) / 2 + i * stepClosed;
                const mid = (nCards - 1) / 2;
                const a = nCards ? (i / nCards) * 0.55 : 0;
                return (
                  <Animated.View
                    key={`${index}-${card}`}
                    style={{
                      position: 'absolute',
                      left: xOpen,
                      bottom: 2,
                      zIndex: can ? 100 + i : i,
                      opacity: reveal.interpolate({ inputRange: [0, a, Math.min(1, a + 0.12), 1], outputRange: [0, 0, 1, 1] }),
                      transform: [
                        { translateX: open.interpolate({ inputRange: [0, 1], outputRange: [xClosed - xOpen, 0] }) },
                        { translateY: open.interpolate({ inputRange: [0, 1], outputRange: [0, can ? -12 : 0] }) },
                        { rotate: `${(i - mid) * 0.6}deg` },
                        { perspective: 700 },
                        { rotateY: reveal.interpolate({ inputRange: [0, a, Math.min(1, a + 0.45), 1], outputRange: ['90deg', '90deg', '0deg', '0deg'] }) },
                      ],
                    }}
                  >
                    <Pressable onPress={() => tapCard(index)} disabled={!can}>
                      <View style={can ? styles.cardGlow : undefined}>
                        <RushCard card={card} w={handW} deck={myDeck} />
                      </View>
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>
          </ScrollView>
          <T variant="tiny" color="rgba(255,255,255,0.75)" style={{ textAlign: 'center', marginBottom: 6 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {t('party.rush.cardsInHand', { count: hand.length })}
          </T>
        </View>

        {dealing ? (
          <DealOverlay
            order={order}
            me={me}
            perPlayer={hand.length}
            from={{ x: cx, y: cy }}
            target={(uid) => {
              const k = ring.indexOf(uid);
              if (uid === me) return { x: T_ / 2, y: handY, s: 1 };
              const at = seatAt(Math.max(0, k));
              return { x: at.x, y: at.y, s: 0.45 };
            }}
            cardW={handW * 0.82}
            tableDeck={deckNo}
            deckOf={deckOf}
            onDone={dealDone}
          />
        ) : null}
      </View>

      {/* The card(s) I drew that do not fit: shown big, then down into my hand */}
      {drewShow && !drewShow.fits ? (
        <View pointerEvents="none" style={styles.drewWrap}>
          <Animated.View
            style={{
              alignItems: 'center',
              opacity: drewAnim.interpolate({ inputRange: [0, 0.4, 1, 1.7, 2], outputRange: [0, 1, 1, 0.8, 0] }),
              transform: [
                { translateY: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: [-60, 0, 260] }) },
                { scale: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: [0.5, 1, 0.45] }) },
                { perspective: 700 },
                { rotateY: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: ['180deg', '0deg', '0deg'] }) },
              ],
            }}
          >
            <T style={styles.drewTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {drewShow.cards.length > 1 ? t('party.rush.youDrewN', { count: drewShow.cards.length }) : t('party.rush.youDrew')}
            </T>
            <View style={{ flexDirection: 'row' }}>
              {drewShow.cards.slice(0, 6).map((c, i) => (
                <View key={i} style={{ marginLeft: i ? -handW * 0.55 : 0, transform: [{ rotate: `${(i - (Math.min(6, drewShow.cards.length) - 1) / 2) * 7}deg` }] }}>
                  <RushCard card={c} w={handW * 1.5} deck={myDeck} />
                </View>
              ))}
            </View>
            {drewShow.cards.length === 1 ? (
              <View style={[styles.drewTag, { backgroundColor: '#475569' }]}>
                <T style={styles.drewTagText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.rush.drewNoFit')}
                </T>
              </View>
            ) : null}
          </Animated.View>
        </View>
      ) : null}

      {/* A drawn card that fits: a window over the whole screen — Play this card / Keep in hand */}
      <Modal visible={!!drewShow?.fits && phase === 'drawn' && isMyTurn} transparent animationType="fade" onRequestClose={() => decideDrawn(false)} statusBarTranslucent>
        <View style={styles.back}>
          <Animated.View style={{ alignItems: 'center', transform: [{ scale: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: [0.6, 1, 1] }) }, { perspective: 700 }, { rotateY: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: ['180deg', '0deg', '0deg'] }) }] }}>
            <LinearGradient colors={[deck.back[0], deck.back[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.drewCardBox, { borderColor: deck.edge }]}>
              <T style={styles.drewTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.rush.youDrew')}
              </T>
              {drewShow ? <RushCard card={drewShow.cards[0]} w={Math.min(150, width * 0.38)} deck={myDeck} /> : null}
              <View style={[styles.drewTag, { backgroundColor: '#16A34A' }]}>
                <T style={styles.drewTagText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.rush.drewFits')}
                </T>
              </View>
              <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 14 }}>
                {hand.length === 2 ? (
                  <BigButton icon="megaphone" label={t('party.rush.playLast')} colors={['#FFE27A', '#D97706']} onPress={() => decideDrawn(true, true)} />
                ) : null}
                <BigButton icon="arrow-up-circle" label={t('party.rush.playIt')} colors={['#4ADE80', '#15803D']} onPress={() => decideDrawn(true)} />
                <BigButton icon="hand-left" label={t('party.rush.keepIt')} colors={['#64748B', '#1E293B']} onPress={() => decideDrawn(false)} />
              </View>
            </LinearGradient>
          </Animated.View>
        </View>
      </Modal>

      {/* Wild: pick the colour */}
      <Modal visible={wildIdx !== null} transparent animationType="fade" onRequestClose={() => setWildIdx(null)} statusBarTranslucent>
        <Pressable style={styles.back} onPress={() => setWildIdx(null)}>
          <Pressable style={[styles.picker, { borderColor: deck.edge }]} onPress={() => undefined}>
            <LinearGradient colors={[deck.back[0], deck.back[1]]} style={styles.pickerInner}>
              <RushWheel size={54} suits={deck.suits} />
              <T style={styles.pickTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.rush.pickColour')}
              </T>
              <View style={styles.pickGrid}>
                {deck.suits.map((c, i) => (
                  <Pressable
                    key={i}
                    onPress={withTap(() => {
                      const idx = wildIdx;
                      setWildIdx(null);
                      if (idx !== null) play(idx, i);
                    })}
                    style={({ pressed }) => [styles.pickBtn, { backgroundColor: c }, pressed && { transform: [{ scale: 0.95 }] }]}
                  >
                    <T variant="bodyMedium" color="#FFFFFF" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {t(`party.rush.colors.${COLOR_KEYS[i]}`)}
                    </T>
                  </Pressable>
                ))}
              </View>
            </LinearGradient>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/** Three glowing arrows on a faint ring round the pile, pointing the way play goes. */
function OrderRing({ size, dir, color }: { size: number; dir: number; color: string }) {
  const r = size / 2 - 6;
  const c = size / 2;
  const arcs = [0, 120, 240].map((a0) => {
    const a1 = a0 + 78;
    const p = (a: number) => [c + r * Math.cos((a * Math.PI) / 180), c + r * Math.sin((a * Math.PI) / 180)];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a1);
    // arrow head at the leading end
    const lead = dir > 0 ? a1 : a0;
    const [hx, hy] = p(lead);
    const tang = ((lead + (dir > 0 ? 90 : -90)) * Math.PI) / 180;
    const nx = Math.cos((lead * Math.PI) / 180), ny = Math.sin((lead * Math.PI) / 180);
    const tx = Math.cos(tang), ty = Math.sin(tang);
    const L = 9, W = 6;
    const head = `M${hx + tx * L},${hy + ty * L} L${hx + nx * W},${hy + ny * W} L${hx - nx * W},${hy - ny * W} Z`;
    return { d: `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`, head };
  });
  return (
    <Svg width={size} height={size}>
      <Defs>
        <SvgGradient id="orr" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF7D6" />
          <Stop offset="1" stopColor={color} />
        </SvgGradient>
      </Defs>
      <Circle cx={c} cy={c} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={1.5} strokeDasharray="2 6" />
      {arcs.map((a, i) => (
        <React.Fragment key={i}>
          <Path d={a.d} fill="none" stroke={color} strokeOpacity={0.35} strokeWidth={7} strokeLinecap="round" />
          <Path d={a.d} fill="none" stroke="url(#orr)" strokeWidth={3} strokeLinecap="round" />
          <Path d={a.head} fill="url(#orr)" />
        </React.Fragment>
      ))}
    </Svg>
  );
}

/** A player's seat on the table rim: a glass card in the deck's colours with the photo, name, a fan of their card
 *  backs and the count; it glows gold on their turn with the seconds left. */
function Seat({ left, top, w, h, name, avatarKey, count, turn, seconds, out, mine, misses, wins, deck, edge, pulse }: { left: number; top: number; w: number; h: number; name: string; avatarKey: string; count: number; turn: boolean; seconds: number; out: boolean; mine: boolean; misses: number; wins: number | null; deck: number; edge: string; pulse: Animated.Value }) {
  const d = rushDeck(deck);
  const fan = Math.min(count, 5);
  return (
    <View style={{ position: 'absolute', left, top, width: w, alignItems: 'center', opacity: out ? 0.4 : 1 }}>
      {turn ? <Animated.View pointerEvents="none" style={[styles.seatGlow, { width: w + 10, height: h + 6, borderRadius: 18, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }]} /> : null}
      <LinearGradient colors={[d.back[0], d.back[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.seatCard, { width: w, height: h, borderColor: turn ? '#FDE047' : mine ? '#FFFFFF' : edge + 'AA' }]}>
        <View style={styles.seatGloss} />
        <View style={[styles.seatRing, turn && { borderColor: '#FDE047' }]}>
          <Avatar avatarKey={avatarKey} size={Math.round(w * 0.36)} />
          {turn ? (
            <View style={styles.seatSecs}>
              <T style={styles.seatSecsText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {seconds}
              </T>
            </View>
          ) : null}
        </View>
        <T style={styles.seatName} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {name}
        </T>
        <View style={styles.miniFan}>
          {Array.from({ length: fan }, (_, i) => (
            <View key={i} style={{ marginLeft: i ? -12 : 0, transform: [{ rotate: `${(i - (fan - 1) / 2) * 9}deg` }, { translateY: Math.abs(i - (fan - 1) / 2) * 1.5 }] }}>
              <RushBack w={20} deck={deck} />
            </View>
          ))}
          <View style={[styles.countBadge, count === 1 && { backgroundColor: '#DC2626' }]}>
            <T style={styles.countText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {count}
            </T>
          </View>
        </View>
        <Row gap={3} style={{ alignItems: 'center', marginTop: 1 }}>
          <Chances misses={misses} />
          {wins != null ? (
            <T style={styles.winsText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              🏆{wins}
            </T>
          ) : null}
        </Row>
      </LinearGradient>
    </View>
  );
}

/** First the deck is squared up, cut in two and riffled together (three times, with the shuffle sound), then dealt
 *  one card at a time round the table in play order — each card flies to its player's seat (mine to my hand) with a
 *  card sound, showing that player's own card back. */
function DealOverlay({
  order,
  me,
  perPlayer,
  from,
  target,
  cardW,
  tableDeck,
  deckOf,
  onDone,
}: {
  order: string[];
  me: string;
  perPlayer: number;
  from: { x: number; y: number };
  target: (uid: string) => { x: number; y: number; s: number };
  cardW: number;
  tableDeck: number;
  deckOf: (uid?: string | null) => number;
  onDone: () => void;
}) {
  const seq = useMemo(() => {
    const out: { uid: string; k: number }[] = [];
    const n = Math.min(8, Math.max(1, perPlayer));
    for (let r = 0; r < n; r++) order.forEach((uid) => out.push({ uid, k: out.length }));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const shuffle = useRef(new Animated.Value(0)).current;
  const vals = useRef(seq.map(() => new Animated.Value(0))).current;
  const [phase, setPhase] = useState<'shuffle' | 'deal'>('shuffle');
  useEffect(() => {
    playGameSound('rushShuffle');
    Animated.timing(shuffle, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start(() => {
      setPhase('deal');
      const STEP = 120;
      seq.forEach((_, k) => setTimeout(() => playGameSound('rushDeal'), k * STEP));
      Animated.stagger(
        STEP,
        vals.map((v) => Animated.timing(v, { toValue: 1, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true })),
      ).start(() => setTimeout(onDone, 150));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const h = cardW * CARD_RATIO;
  // three riffles: the halves slide apart, lift, and the cards fall back in between
  const KEYS = [0, 0.1, 0.2, 0.33, 0.43, 0.53, 0.66, 0.76, 0.86, 1];
  const apart = (dir: number) => shuffle.interpolate({ inputRange: KEYS, outputRange: [0, dir * cardW * 0.7, 0, 0, dir * cardW * 0.7, 0, 0, dir * cardW * 0.7, 0, 0] });
  const lift = shuffle.interpolate({ inputRange: KEYS, outputRange: [0, -6, -10, 0, -6, -10, 0, -6, -10, 0] });
  const tilt = (dir: number) => shuffle.interpolate({ inputRange: KEYS, outputRange: ['0deg', `${dir * 12}deg`, '0deg', '0deg', `${dir * 12}deg`, '0deg', '0deg', `${dir * 12}deg`, '0deg', '0deg'] });
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {[-1, 1].map((dir) => (
        <Animated.View key={dir} style={{ position: 'absolute', left: from.x - cardW / 2, top: from.y - h / 2, transform: [{ translateX: apart(dir) }, { translateY: lift }, { rotate: tilt(dir) }] }}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ position: 'absolute', left: i * 1.2 * dir, top: -i * 1.2 }}>
              <RushBack w={cardW} deck={tableDeck} />
            </View>
          ))}
        </Animated.View>
      ))}
      {phase === 'deal'
        ? seq.map(({ uid, k }) => {
            const to = target(uid);
            const v = vals[k];
            return (
              <Animated.View
                key={k}
                style={{
                  position: 'absolute',
                  left: from.x - cardW / 2,
                  top: from.y - h / 2,
                  opacity: v.interpolate({ inputRange: [0, 0.04, 0.85, 1], outputRange: [0, 1, 1, 0] }),
                  transform: [
                    { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, to.x - from.x] }) },
                    { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, to.y - from.y] }) },
                    { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${k % 2 ? 360 : -360}deg`] }) },
                    { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, to.s] }) },
                  ],
                }}
              >
                <RushBack w={cardW} deck={uid === me ? deckOf(me) : deckOf(uid)} />
              </Animated.View>
            );
          })
        : null}
    </View>
  );
}

/** Cards flying off the centre deck to a player (my hand, or their seat), one after another. */
function FlyCards({ n, deck, cardW, from, to, onDone }: { n: number; deck: number; cardW: number; from: { x: number; y: number }; to: { x: number; y: number; s: number }; onDone: () => void }) {
  const vals = useRef(Array.from({ length: n }, () => new Animated.Value(0))).current;
  useEffect(() => {
    Animated.stagger(110, vals.map((v) => Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }))).start(onDone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const h = cardW * CARD_RATIO;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 60 }]}>
      {vals.map((v, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: from.x - cardW / 2,
            top: from.y - h / 2,
            opacity: v.interpolate({ inputRange: [0, 0.05, 0.85, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, to.x - from.x] }) },
              { translateY: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, -30, to.y - from.y] }) },
              { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${i % 2 ? 14 : -14}deg`] }) },
              { scale: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.15, to.s] }) },
            ],
          }}
        >
          <RushBack w={cardW} deck={deck} />
        </Animated.View>
      ))}
    </View>
  );
}

function BigButton({ icon, label, colors, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; colors: string[]; onPress: () => void }) {
  return (
    <Pressable onPress={withTap(onPress)} style={({ pressed }) => [pressed && { transform: [{ scale: 0.97 }] }]}>
      <LinearGradient colors={colors as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bigBtn}>
        <Ionicons name={icon} size={20} color="#FFFFFF" />
        <T style={styles.bigBtnText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {label}
        </T>
      </LinearGradient>
    </Pressable>
  );
}

function ActionPill({ icon, label, colors, onPress, dark }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; colors: string[]; onPress: () => void; dark?: boolean }) {
  return (
    <Pressable onPress={withTap(onPress)} style={({ pressed }) => [pressed && { transform: [{ scale: 0.96 }] }]}>
      <LinearGradient colors={colors as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.action}>
        <Ionicons name={icon} size={16} color={dark ? '#3B1D00' : '#FFFFFF'} />
        <T variant="smallBold" color={dark ? '#3B1D00' : '#FFFFFF'} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {label}
        </T>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  seriesPill: { alignSelf: 'center', marginBottom: spacing.sm, paddingHorizontal: 12, height: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
  rim: { position: 'absolute', shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  felt: { position: 'absolute', overflow: 'hidden' },
  center: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 40 },
  pileShadow: { position: 'absolute', left: 3, top: 5, right: -3, bottom: -5, backgroundColor: 'rgba(0,0,0,0.35)' },
  seatGlow: { position: 'absolute', left: -5, top: -3, backgroundColor: '#FDE047', shadowColor: '#FDE047', shadowOpacity: 1, shadowRadius: 12, elevation: 12 },
  seatCard: { alignItems: 'center', justifyContent: 'center', paddingTop: 4, paddingBottom: 4, borderRadius: 16, borderWidth: 2, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 8 },
  seatGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.12)' },
  seatRing: { borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.75)', padding: 1 },
  seatName: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 16, color: '#fff', marginTop: 2, maxWidth: '92%', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 },
  seatSecs: { position: 'absolute', right: -9, top: -6, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: '#fff' },
  seatSecsText: { color: '#fff', fontFamily: fonts.bold, fontSize: 10, lineHeight: 13 },
  winsText: { color: '#FDE68A', fontFamily: fonts.bold, fontSize: 10, lineHeight: 13 },
  miniFan: { flexDirection: 'row', alignItems: 'center', marginTop: 2, height: 30 },
  countBadge: { marginLeft: 3, minWidth: 20, height: 18, borderRadius: 9, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  countText: { color: '#fff', fontFamily: fonts.bold, fontSize: 11, lineHeight: 14 },
  pileGlow: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderWidth: 3, borderColor: '#FDE047' },
  drawTag: { position: 'absolute', left: -6, right: -6, bottom: -12, alignItems: 'center' },
  drawTagText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#3B1D00', backgroundColor: '#FDE047', paddingHorizontal: 7, borderRadius: 8, overflow: 'hidden' },
  colorPill: { paddingHorizontal: 12, height: 22, borderRadius: 11, justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)' },
  pendingPill: { paddingHorizontal: 9, height: 22, borderRadius: 11, justifyContent: 'center', backgroundColor: '#DC2626', borderWidth: 1.5, borderColor: '#FECACA' },
  pillText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#fff' },
  eventCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 2, borderColor: 'rgba(255,255,255,0.85)', maxWidth: 280, shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 10, elevation: 14 },
  eventBig: { fontFamily: fonts.display, fontSize: 24, lineHeight: 29, color: '#fff', letterSpacing: 1 },
  eventText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: 'rgba(255,255,255,0.95)' },
  turnCard: { alignItems: 'center', paddingHorizontal: 22, paddingVertical: 12, borderRadius: 22, borderWidth: 2, borderColor: '#FFF7D6', maxWidth: 290, shadowColor: '#F59E0B', shadowOpacity: 0.9, shadowRadius: 16, elevation: 16 },
  turnBig: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, color: '#3B1D00', letterSpacing: 1 },
  turnText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#4A2500', textAlign: 'center' },
  shoutRing: { position: 'absolute', width: 160, height: 160, borderRadius: 80, borderWidth: 4, borderColor: '#FDE68A' },
  shoutInner: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 22, borderWidth: 2, borderColor: '#FFF7D6' },
  shoutBig: { fontFamily: fonts.display, fontSize: 20, lineHeight: 25, color: '#3B1D00', letterSpacing: 1 },
  shoutText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#4A2500' },
  drewWrap: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', zIndex: 30 },
  drewCardBox: { alignItems: 'center', padding: spacing.lg, borderRadius: 26, borderWidth: 2, width: 300, maxWidth: '92%' },
  drewTitle: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: '#FDE68A', marginBottom: 10, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 6 },
  drewTag: { marginTop: 12, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 999 },
  drewTagText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff', textAlign: 'center' },
  bigBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, borderRadius: 25, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)' },
  bigBtnText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20, color: '#fff' },
  statusRow: { alignItems: 'center', justifyContent: 'center', minHeight: 44, marginTop: 6, marginBottom: 8, paddingHorizontal: 8 },
  deckEdge: { position: 'absolute', backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: 'rgba(0,0,0,0.35)' },
  drawPop: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderRadius: 22, borderWidth: 2, borderColor: '#FFF7D6', width: 250, shadowColor: '#F59E0B', shadowOpacity: 0.9, shadowRadius: 16, elevation: 18 },
  drawPopBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
  myTurnBar: { paddingHorizontal: 16, height: 34, borderRadius: 17, justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', maxWidth: '100%' },
  myTurnText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#3B1D00' },
  handTray: { borderRadius: 20, paddingTop: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(0,0,0,0.22)' },
  handTrayOn: { borderColor: '#FDE047', backgroundColor: 'rgba(253,224,71,0.08)' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, height: 40, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  cardGlow: { shadowColor: '#FDE047', shadowOpacity: 0.95, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 8, borderRadius: 10 },
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  picker: { width: '100%', maxWidth: 340, borderRadius: 24, borderWidth: 2, overflow: 'hidden' },
  pickerInner: { padding: spacing.lg, alignItems: 'center', gap: spacing.md },
  pickTitle: { fontFamily: fonts.bold, fontSize: 18, color: '#FFFFFF' },
  pickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  pickBtn: { width: 130, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.8)' },
});
