import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRoundBannerUp } from './RoundBanner';
import { Animated, Easing, Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { Button, Row, T } from '@/components/ui';
import { GlassSheen } from '@/components/GlassSheen';
import { GoldLine } from '@/components/HeaderStars';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, heroGradient, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import type { PartyState } from '@/services/partyService';
import { playGameSound, withTap } from '@/services/sounds';
import { RUSH_SWAP, rushCanPlay, rushIsWild, rushSorted, rushValue } from '@/game/engine/rush';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { CARD_RATIO, RushBack, RushCard, RushWheel } from './RushCards';
import { PartyTopBar } from './PartyTopBar';
import { PartySheet as RushSheet } from './PartySheet';
import { useNavigation } from '@react-navigation/native';
import { rushDeck } from './rushDecks';
import { mixHex } from '@/theme/colors';
import { Chances, darkOf } from './BoardBits';
import { useMyBoards } from './GameBoards';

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
  menu,
  onWinShown,
}: {
  /** the game menu (rules, sounds, players, leave) — the page has no header while Colour Rush is played */
  menu?: React.ReactNode;
  /** the winning card has been thrown down and the winner has cheered: the winner card can come */
  onWinShown?: () => void;
  state: PartyState;
  seconds: number;
  busy: boolean;
  onPlay: (index: number, color: number | null, last: boolean, target?: string | null) => Promise<boolean>;
  onDraw: () => void;
  onPass: () => void;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const bannerUp = useRoundBannerUp(state.game.status === 'playing' && state.game.rounds >= 2 ? `${state.game.id}:${state.game.roundNo}` : undefined);
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const deckNo = Number(g.options?.look ?? 0) || 0;
  // The table, draw pile, colour pill and buttons are in MY own deck look on my phone (owner, 2027-01-02:
  // not the host's); other players' cards still show in their own looks.
  const myBoard = useMyBoards().rush;
  const deck = rushDeck(myBoard);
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
  // the Swap card: pick a player, then a colour
  const [swapIdx, setSwapIdx] = useState<number | null>(null);
  const [swapWith, setSwapWith] = useState<string | null>(null);
  useEffect(() => setArmed(false), [s.turn, g.turnNo]);
  // Any change on the table ends a "sending" wait (it used to wait for the next turn only, so after drawing a card
  // that fits, Play / Keep did nothing — the screen still thought the draw was being sent).
  useEffect(() => setSending(false), [s.turn, g.turnNo, phase, hand.length, s.last?.at]);
  const canAct = isMyTurn && !sending && !busy;
  const playable = (idx: number) => isMyTurn && (phase !== 'drawn' || idx === s.drawnIdx) && rushCanPlay(table, hand[idx]);
  const lastCall = useRef(false);
  const play = async (idx: number, col: number | null, callLast?: boolean, target?: string | null) => {
    setSending(true);
    const ok = await onPlay(idx, col, (callLast ?? (armed || lastCall.current)) && hand.length === 2, target);
    lastCall.current = false;
    if (!ok) setSending(false);
  };
  const tapCard = (idx: number) => {
    if (!canAct || !playable(idx)) return;
    if (hand[idx] === RUSH_SWAP) {
      setSwapWith(null);
      setSwapIdx(idx);
    } else if (rushIsWild(hand[idx])) setWildIdx(idx);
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
  const [fly, setFly] = useState<{ to: string; n: number; real: number; at: number; deck: number } | null>(null);
  // my draw: the drawn cards show only once the card flying off the deck has landed in my hand
  const flyMe = useRef(false);
  const pendingDrew = useRef<{ cards: number[]; fits: boolean; at: number } | null>(null);
  const runDrewRef = useRef<() => void>(() => undefined);
  const [swapFly, setSwapFly] = useState<{ a: string; b: string; at: number } | null>(null);
  const swapRef = useRef(swapFly);
  swapRef.current = swapFly;
  const [event, setEvent] = useState<{ icon: string; big: string; text: string; colors: [string, string]; at: number } | null>(null);
  useEffect(() => {
    if (!last || last.at === seen.current) return;
    seen.current = last.at;
    if (last.action === 'play') {
      playGameSound('rushPlace');
      from.setValue(1);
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
                  : v === 'swap'
                    ? { icon: '🔀', big: t('party.rush.evSwapBig'), text: last.target === me ? t('party.rush.evSwapYou', { name: firstName(nameOf(last.userId)) }) : last.userId === me ? t('party.rush.evSwapMine', { target: firstName(nameOf(last.target)) }) : t('party.rush.evSwap', { name: firstName(nameOf(last.userId)), target: firstName(nameOf(last.target)) }), colors: ['#FDE68A', '#92400E'] as [string, string] }
                    : null;
      if (v === 'swap' && last.target) {
        setSwapFly({ a: last.userId, b: last.target, at: last.at });
        playGameSound('rushSwap');
      }
      // time ran out: say clearly that the server played for them (owner, 2026-12-29)
      const autoEv = last.auto
        ? { icon: '⏱', big: t('party.rush.evTimeUpBig'), text: last.userId === me ? t('party.rush.evAutoPlayMe') : t('party.rush.evAutoPlay', { name: firstName(nameOf(last.userId)) }), colors: ['#F87171', '#7F1D1D'] as [string, string] }
        : null;
      if (autoEv || ev) {
        setEvent({ ...(autoEv ?? ev)!, at: last.at });
        if (autoEv) playGameSound('missed');
        else if (v !== 'swap') playGameSound('lucky');
      }
      // a forgotten "Last card!": the 2 penalty cards fly off the deck to that player before they show
      if (last.penalty) {
        // mine come off the deck in the same one-move animation as a draw
        if (last.userId !== me) setFly({ to: last.userId, n: 2, real: 2, at: last.at + 0.001, deck: deckOf(last.userId) });
      }
      if (!last.penalty && counts[last.userId] === 1) {
        playGameSound('rushLast');
        setShout({ name: nameOf(last.userId), at: last.at });
      }
    } else if (last.action === 'draw') {
      playGameSound('rushDeal');
      if (last.auto) {
        setEvent({ icon: '⏱', big: t('party.rush.evTimeUpBig'), text: last.userId === me ? t('party.rush.evAutoDrawMe') : t('party.rush.evAutoDraw', { name: firstName(nameOf(last.userId)) }), colors: ['#F87171', '#7F1D1D'], at: last.at });
        playGameSound('missed');
      }
      // another player's draw: a card flies off the deck to their seat. My own draw is one smooth move
      // (owner, 2027-01-02: the flying back vanished, then the card appeared, then vanished again): the card
      // itself comes off the deck, turns over in the middle and drops into my hand.
      if (last.userId !== me) setFly({ to: last.userId, n: Math.min(4, last.n ?? 1), real: last.n ?? 1, at: last.at, deck: deckOf(last.userId) });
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

  // ---------- the win: the last card flies down from the winner's seat, their seat cheers, then the winner card
  const finishing = g.status === 'finished' && last?.action === 'play';
  const [cheer, setCheer] = useState<string | null>(null);
  const cheerAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!finishing || !last) return;
    const a = setTimeout(() => {
      setCheer(last.userId);
      cheerAnim.setValue(0);
      Animated.spring(cheerAnim, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }).start();
      playGameSound('lucky');
    }, 700);
    const b = setTimeout(() => onWinShown?.(), 2400);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishing]);

  // ---------- my turn: a chime, so it is never missed (shown in the top bar, nothing over the table)
  const [turnPop, setTurnPop] = useState<number | null>(null);
  const turnAnim = useRef(new Animated.Value(0)).current;
  const turnKey = isMyTurn && !bannerUp ? `${g.turnNo ?? ''}:${s.turn}` : '';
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
  // How many of my cards are shown: new cards are added at the end of my hand by the server, and every new card
  // stays hidden until its own animation (the deal, the card flying off the deck, the swap) has played — so a card
  // never pops into the hand first and then plays its animation (owner, 2026-12-29). Played cards leave at once.
  const shownRef = useRef(hand.length);
  const handRef = useRef(hand);
  handRef.current = hand;
  const handSig = hand.join(',');
  const sigRef = useRef(handSig);
  // a Swap involving me: my new hand stays hidden until the swap has played (cards fly across, then turn over)
  const swapSeen = useRef<number | undefined>(s.last?.at);
  if (s.last?.card === RUSH_SWAP && s.last.at !== swapSeen.current) {
    swapSeen.current = s.last.at;
    if (s.last.userId === me || s.last.target === me) shownRef.current = 0;
  }
  if (shownRef.current > hand.length) shownRef.current = hand.length;
  const [, bump] = useState(0);
  // the cards that just came in (index >= newFrom) flip over into their place in my hand
  const newFrom = useRef(Infinity);
  const newIn = useRef(new Animated.Value(1)).current;
  const revealNew = () => {
    newFrom.current = shownRef.current;
    newIn.setValue(0);
    revealAll();
    playGameSound('rushFan');
    Animated.timing(newIn, { toValue: 1, duration: 520, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start(() => {
      newFrom.current = Infinity;
    });
  };
  const revealAll = () => {
    shownRef.current = handRef.current.length;
    sigRef.current = handRef.current.join(',');
    bump((x) => x + 1);
  };
  useEffect(() => {
    if (shownRef.current >= hand.length) return;
    // never keep a card hidden for good — but never while its own animation / the Play-Keep choice is still on
    const id = setInterval(() => {
      if (pendingDrew.current || flyMe.current || drewRef.current || swapRef.current) return;
      clearInterval(id);
      revealAll();
    }, 4000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hand.length]);
  const [drewShow, setDrewShow] = useState<{ cards: number[]; fits: boolean; at: number } | null>(null);
  const drewRef = useRef(drewShow);
  drewRef.current = drewShow;
  const drewAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const before = prevHand.current;
    prevHand.current = hand;
    if (last?.card === RUSH_SWAP && (last.userId === me || last.target === me)) return; // the swap shows them
    if (hand.length <= before.length) return;
    if (!last || last.userId !== me || (last.action !== 'draw' && !last.penalty)) {
      // cards came without my draw (a swap, or the state arrived before its move): shown after a short beat
      if (!dealing) setTimeout(() => revealNew(), 900);
      return;
    }
    const got = hand.slice(before.length);
    const fits = got.length === 1 && phase === 'drawn';
    const show = { cards: got, fits, at: Date.now() };
    pendingDrew.current = show;
    if (!flyMe.current) runDrewRef.current();
    else
      setTimeout(() => {
        if (pendingDrew.current === show) {
          flyMe.current = false;
          runDrewRef.current();
        }
      }, 1800); // the flying card never landed: show them anyway
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hand.length]);
  runDrewRef.current = () => {
    const show = pendingDrew.current;
    pendingDrew.current = null;
    if (!show) return;
    setDrewShow(show);
    drewAnim.setValue(0);
    if (show.fits) {
      Animated.spring(drewAnim, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }).start();
      return;
    }
    // a card that does not fit: off the deck, turns over in the middle, a short look, then down into my hand
    // in one move — it stays visible all the way and simply takes its place (no second flip)
    Animated.sequence([
      Animated.timing(drewAnim, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.delay(650),
      Animated.timing(drewAnim, { toValue: 2, duration: 360, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
    ]).start(() => {
      revealAll();
      setDrewShow(null);
    });
  };
  useEffect(() => {
    if (drewShow?.fits && phase !== 'drawn') {
      setDrewShow(null);
      revealAll();
    }
  }, [phase, drewShow?.fits]);
  const decideDrawn = (playNow: boolean, callLast = false) => {
    if (!isMyTurn || busy) return;
    const idx = s.drawnIdx;
    setDrewShow(null);
    if (playNow) revealAll();
    else revealNew();
    if (playNow && idx != null) {
      lastCall.current = callLast;
      if (callLast) playGameSound('rushFan');
      if (hand[idx] === RUSH_SWAP) {
        setSwapWith(null);
        setSwapIdx(idx);
      } else if (rushIsWild(hand[idx])) setWildIdx(idx);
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

  // ---------- the ROUND table, sized to the real width of the page. Me at the bottom, the others round the top
  // (their seats never sit straight left / right of the table, so the table can stay big), each seat pushed out
  // until it is the SAME gap from the rim.
  const [boxW, setBoxW] = useState(width - spacing.lg * 2);
  const T_ = boxW;
  const myAt = order.indexOf(me);
  const ring = myAt >= 0 ? [...order.slice(myAt), ...order.slice(0, myAt)] : order; // me first, then play order
  const others = ring.length - 1;
  const seatW = Math.round(others >= 5 ? Math.min(132, (T_ - 8) / 3) : Math.min(156, T_ * 0.41));
  // my seat as wide as its content ("You", chances, the fan) — wider left a gap in the middle (owner, 2026-12-29)
  // every name card the same size (owner, 2026-12-29), mine included
  const wOf = (_k: number) => seatW;
  const seatH = 84;
  const GAP = 14;
  const R = Math.round(Math.min(T_ * 0.3, 128)); // table with its rim
  const rim = Math.max(10, T_ * 0.03);
  const D = (R - rim) * 2; // the felt
  // a lit baize from the table deck: never near-black (an ultra deck's felt came from its darkest header colours)
  const feltBase = mixHex(mixHex(deck.felt[0], deck.back[0], 0.35), deck.edge, 0.12);
  const feltA = mixHex(feltBase, '#FFFFFF', 0.16);
  const feltB = feltBase;
  const feltC = mixHex(deck.felt[1], '#000000', 0.2);
  const ANG: Record<number, number[]> = { 1: [270], 2: [228, 312], 3: [205, 270, 335], 4: [155, 230, 310, 25], 5: [155, 215, 270, 325, 25] };
  const angs = [90, ...(ANG[Math.min(5, Math.max(1, ring.length - 1))] ?? [270])];
  // the others first, me last; each seat is pushed out along its direction until it clears the table and
  // every seat already placed (with 4 players the top seat used to overlap the two side ones)
  const rel: { x: number; y: number }[] = new Array(angs.length);
  for (const k of [...angs.keys()].slice(1).concat([0])) {
    const sw = wOf(k);
    const ux = Math.cos((angs[k] * Math.PI) / 180);
    const uy = Math.sin((angs[k] * Math.PI) / 180);
    let pos: { x: number; y: number } | null = null;
    for (let r = R + GAP; r < R + 900 && !pos; r += 2) {
      const x = Math.max(-T_ / 2 + sw / 2, Math.min(T_ / 2 - sw / 2, ux * r));
      const y = uy * r;
      if (Math.hypot(Math.max(Math.abs(x) - sw / 2, 0), Math.max(Math.abs(y) - seatH / 2, 0)) < R + GAP) continue;
      if (rel.some((o, j) => o && Math.abs(o.x - x) < (wOf(j) + sw) / 2 + 6 && Math.abs(o.y - y) < seatH + 6)) continue;
      pos = { x, y };
    }
    rel[k] = pos ?? { x: 0, y: Math.max(R, ...rel.filter(Boolean).map((o) => o.y)) + seatH + 8 };
  }
  const topY = Math.min(...rel.map((p) => p.y - seatH / 2));
  const botY = Math.max(...rel.map((p) => p.y + seatH / 2));
  const H_ = Math.ceil(botY - topY + 8);
  const cx = T_ / 2;
  const cy = -topY + 4;
  const seatAt = (k: number) => ({ x: cx + (rel[k] ?? rel[0]).x, y: cy + (rel[k] ?? rel[0]).y });
  const posOf = (uid: string) => (uid === me ? { x: T_ / 2, y: handY } : seatAt(Math.max(0, ring.indexOf(uid))));
  const cardW = Math.min(62, D * 0.3);
  /** Where a player's card backs sit on their name card (dealt / drawn cards land there, at that size). */
  const fanAt = (uid: string, flyW = cardW) => {
    const at = seatAt(Math.max(0, ring.indexOf(uid)));
    const w = wOf(0);
    const narrow = w < 165;
    const av = narrow ? 30 : 34;
    const cwFan = narrow ? 18 : 20;
    return { x: at.x - w / 2 + 9 + av + 8 + cwFan * 1.2, y: at.y + seatH * 0.16, s: cwFan / flyW };
  };
  // the deck on the left of the centre, the played card beside it on the right (not on the deck)
  const deckX = cx - cardW - 5;
  const pileX = cx + 5;
  const cardH = cardW * CARD_RATIO;
  const handW = Math.min(84, (T_ - 10) / 4.4);

  // ---------- the deal: shuffle on the table, then one card at a time round the table in play order
  const dealKey = `${g.id}:${g.roundNo ?? 1}`;
  const fresh = g.status === 'playing' && !last && hand.length > 0;
  const [dealing, setDealing] = useState(false);
  const [dealt, setDealt] = useState<Record<string, number>>({});
  const preDeal = fresh && !DEALT.has(dealKey);
  const hideCounts = dealing || preDeal;
  const [handY, setHandY] = useState(H_ + 60);
  useEffect(() => {
    if (!fresh || DEALT.has(dealKey)) return;
    DEALT.add(dealKey);
    setDealt({});
    setDealing(true);
  }, [fresh, dealKey]);
  const reveal = useRef(new Animated.Value(1)).current;
  const dealDone = () => {
    setDealing(false);
    revealAll();
    reveal.setValue(0);
    playGameSound('rushFan');
    Animated.timing(reveal, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };

  // ---------- my hand: on my turn the cards that fit open up full size, the rest stay small and tucked in;
  // when it is not my turn the whole hand closes up.
  const [spread, setSpread] = useState(false);
  useEffect(() => setSpread(false), [isMyTurn]);
  const open = useRef(new Animated.Value(isMyTurn ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(open, { toValue: ((isMyTurn && !bannerUp) || spread) && !dealing ? 1 : 0, friction: 7, tension: 60, useNativeDriver: true }).start();
  }, [isMyTurn, spread, dealing, open, bannerUp]);
  const hideFrom = dealing || preDeal ? -1 : shownRef.current;
  const sorted = rushSorted(hand).filter(({ index }) => index < hideFrom);
  const nCards = sorted.length;
  const handAvail = T_ - 12;
  const stepClosed = Math.min(handW * 0.42, nCards > 1 ? (handAvail - handW) / (nCards - 1) : handW);
  const stepFit = Math.max(stepClosed, handW * 0.86);
  const openSteps = sorted.map(({ index }) => (spread || playable(index) ? stepFit : stepClosed));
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
  // the hand never stays scrolled off to one side when it closes / opens / changes size
  const handScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    handScroll.current?.scrollTo({ x: 0, animated: true });
  }, [isMyTurn, spread, nCards, contentW]);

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
  // drawing is the only move: nothing in my hand fits (a +2 / +4 I could stack counts as a fit)
  const mustDraw = isMyTurn && phase === 'play' && fitsNow === 0;

  const drawSheet = !bannerUp && mustDraw && !sending && !dealing && wildIdx === null && !(fly && fly.to === me) && swapIdx === null;
  const drewSheet = !bannerUp && !!drewShow?.fits && phase === 'drawn' && isMyTurn;
  // where the played card flies in from: the player's seat (my hand for me)
  const pileCx = pileX + cardW / 2;
  const byAt = topBy.current === me ? { x: T_ / 2, y: handY } : topBy.current ? seatAt(Math.max(0, ring.indexOf(topBy.current))) : { x: pileCx, y: cy };
  const fromDX = byAt.x - pileCx;
  const fromDY = byAt.y - cy;
  const turnName = s.turn ? (s.turn === me ? t('party.rush.turnBanner') : t('party.board.theirTurn', { name: firstName(nameOf(s.turn)) })) : '';
  const turnP = state.players.find((p) => p.userId === s.turn);
  const navigation = useNavigation();
  // the info line under the top bar: a special card / last card shout, else what just happened (or my hint)
  const info = shout
    ? { icon: '📣', text: t('party.rush.oneLeft', { name: shout.name }), colors: ['#F5B700', '#B45309'] as [string, string] }
    : event
      ? { icon: event.icon, text: event.text, colors: event.colors }
      : isMyTurn
        ? { icon: '⭐', text: turnHint, colors: ['#F5B700', '#B45309'] as [string, string] }
        : { icon: '🃏', art: 'rush' as const, text: status, colors: [deck.back[0], deck.back[1]] as [string, string] };

  return (
    <View onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w > 0 && Math.abs(w - boxW) > 1) setBoxW(w); }}>
      {/* ===== One card on top (no page header): back · whose turn · timer, then the latest info ===== */}
      <PartyTopBar
        onBack={() => navigation.goBack()}
        title={turnName || t('party.rush.start')}
        sub={g.rounds > 1 ? `🏆 ${t('party.board.gameOf', { n: g.roundNo, total: g.rounds })}` : undefined}
        avatarKey={turnP?.avatarKey}
        mine={isMyTurn}
        seconds={s.turn && g.status === 'playing' ? seconds : null}
        turnKey={`${g.turnNo ?? ''}:${s.turn ?? ''}`}
        info={info}
      />

      <View>
        {/* ===== The round table ===== */}
        <View style={{ width: T_, height: H_ }}>
          {/* the table: floor shadow, a mahogany ring between two gold bands with gold studs, then the felt */}
          <View style={[styles.floorShadow, { left: cx - R + 6, top: cy - R + 16, width: R * 2 - 12, height: R * 2 - 12, borderRadius: R }]} />
          <View pointerEvents="none" style={{ position: 'absolute', left: cx - R, top: cy - R, width: R * 2, height: R * 2 }}>
            <Svg width={R * 2} height={R * 2}>
              <Defs>
                <SvgGradient id="tgold" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={deck.band?.[0] ?? '#FFF4C2'} />
                  <Stop offset="0.45" stopColor={deck.band?.[1] ?? '#D4A017'} />
                  <Stop offset="0.7" stopColor={deck.band?.[2] ?? '#8A6100'} />
                  <Stop offset="1" stopColor={deck.band?.[3] ?? '#F5D06F'} />
                </SvgGradient>
                <RadialGradient id="twood" cx="40%" cy="35%" r="70%">
                  <Stop offset="0" stopColor={deck.wood?.[0] ?? '#7A2E12'} />
                  <Stop offset="0.6" stopColor={deck.wood?.[1] ?? '#4A1608'} />
                  <Stop offset="1" stopColor={deck.wood?.[2] ?? '#240802'} />
                </RadialGradient>
                <RadialGradient id="tfelt" cx="50%" cy="46%" r="56%">
                  <Stop offset="0" stopColor={feltA} />
                  <Stop offset="0.55" stopColor={feltB} />
                  <Stop offset="0.92" stopColor={feltC} />
                  <Stop offset="1" stopColor="#000000" />
                </RadialGradient>
                <RadialGradient id="tspot" cx="38%" cy="26%" r="48%">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.16} />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                </RadialGradient>
                <Pattern id="tweave" patternUnits="userSpaceOnUse" width={9} height={9}>
                  <Path d="M0 4.5 L4.5 0 L9 4.5 L4.5 9 Z" fill="none" stroke={deck.edge} strokeOpacity={0.07} strokeWidth={0.7} />
                </Pattern>
              </Defs>
              <Circle cx={R} cy={R} r={R} fill="url(#tgold)" />
              <Circle cx={R} cy={R} r={R - 2.5} fill="url(#twood)" />
              <Circle cx={R} cy={R} r={D / 2 + 3} fill="url(#tgold)" />
              {Array.from({ length: 16 }, (_, k) => {
                const a = (k / 16) * Math.PI * 2;
                const rr = (R - 2.5 + D / 2 + 3) / 2;
                return <Circle key={k} cx={R + Math.cos(a) * rr} cy={R + Math.sin(a) * rr} r={2.2} fill="url(#tgold)" />;
              })}
              {/* the felt: a lit baize in the table deck's colours, a fine woven texture, a soft light from above,
                  a gold inlay ring and a ring of small studs (the old ultra felt picture showed a square frame) */}
              <Circle cx={R} cy={R} r={D / 2} fill="url(#tfelt)" />
              <Circle cx={R} cy={R} r={D / 2} fill="url(#tweave)" />
              <Circle cx={R} cy={R} r={D / 2} fill="url(#tspot)" />
              <Circle cx={R} cy={R} r={D / 2 - 7} fill="none" stroke="url(#tgold)" strokeWidth={1.6} strokeOpacity={0.85} />
              <Circle cx={R} cy={R} r={D / 2 - 11} fill="none" stroke={deck.edge} strokeWidth={0.8} strokeOpacity={0.35} />
              {Array.from({ length: 24 }, (_, k) => {
                const a = (k / 24) * Math.PI * 2;
                const rr = D / 2 - 17;
                return <Circle key={`d${k}`} cx={R + Math.cos(a) * rr} cy={R + Math.sin(a) * rr} r={k % 2 ? 0.9 : 1.5} fill={k % 2 ? deck.edge : '#FDE68A'} fillOpacity={k % 2 ? 0.35 : 0.7} />;
              })}
            </Svg>
          </View>
          {/* the order ring: three glowing arrows turning the way play goes */}
          <Animated.View key={`dir${dir}`} pointerEvents="none" style={{ position: 'absolute', left: cx - D * 0.43, top: cy - D * 0.43, width: D * 0.86, height: D * 0.86, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: dir > 0 ? ['0deg', '360deg'] : ['360deg', '0deg'] }) }] }}>
            <OrderRing size={D * 0.86} dir={dir} color={deck.edge} />
          </Animated.View>

          {/* the draw pile: a squared-up deck left of the centre (tap to draw) */}
          <Pressable onPress={withTap(drawCard)} disabled={!canAct || phase !== 'play'} accessibilityLabel={t('party.rush.draw')} style={{ position: 'absolute', zIndex: 2, left: deckX, top: cy - cardH / 2 - 4 }}>
            <Animated.View style={{ transform: [{ scale: mustDraw && canAct ? pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) : 1 }] }}>
              {[5, 4, 3, 2, 1].map((o) => (
                <View key={o} style={[styles.deckEdge, { left: -o * 0.8, top: o * 1.2, width: cardW, height: cardH, borderRadius: cardW * 0.13 }]} />
              ))}
              {/* the deck in the middle shows whose turn it is in THEIR card look (owner, 2026-12-28) */}
              <RushBack w={cardW} deck={s.turn ? deckOf(s.turn) : myBoard} />
              {canAct && phase === 'play' ? <View style={[styles.pileGlow, { borderRadius: cardW * 0.12 }, mustDraw && { borderColor: '#F87171' }]} /> : null}
            </Animated.View>
          </Pressable>
          {/* the played card beside the deck, flying in from whoever played it */}
          <View style={{ position: 'absolute', zIndex: 3, left: pileX, top: cy - cardH / 2 - 4, width: cardW, height: cardH }}>
            <View style={[styles.pileShadow, { borderRadius: cardW * 0.14 }]} />
            <Animated.View
              style={{
                transform: [
                  { translateX: from.interpolate({ inputRange: [0, 1], outputRange: [0, fromDX] }) },
                  { translateY: from.interpolate({ inputRange: [0, 1], outputRange: [0, fromDY] }) },
                  { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
                  { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', `${(((last?.at ?? 0) * 7) % 10) - 5}deg`] }) },
                ],
              }}
            >
              <RushCard card={top} w={cardW} deck={topDeck} chosenColor={top >= 64 ? color : undefined} />
            </Animated.View>
          </View>

          {/* the colour to match, right under the played card (a wild shows the colour it asked for) */}
          <View pointerEvents="none" style={{ position: 'absolute', zIndex: 4, left: pileX - 14, width: cardW + 28, top: cy + cardH / 2 + 2, alignItems: 'center' }}>
            <Row gap={4} style={{ alignItems: 'center' }}>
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

          {/* the seats */}
          {ring.map((uid, k) => {
            const p = state.players.find((x) => x.userId === uid);
            if (!p) return null;
            const at = seatAt(k);
            const mine = uid === me;
            return (
              <Seat
                key={uid}
                left={at.x - wOf(k) / 2}
                top={at.y - seatH / 2}
                w={wOf(k)}
                h={seatH}
                name={mine ? t('party.you') : firstName(p.name)}
                avatarKey={p.avatarKey}
                // the count goes up only when the flying cards land on that seat
                count={hideCounts ? dealt[uid] ?? 0 : Math.max(0, (counts[uid] ?? 0) - (fly && fly.to === uid && uid !== me ? fly.real : 0))}
                turn={s.turn === uid && g.status === 'playing'}
                seconds={seconds}
                out={outOf(uid)}
                mine={mine}
                misses={s.misses?.[uid] ?? 0}
                wins={g.rounds > 1 ? s.wins?.[uid] ?? 0 : null}
                deck={deckOf(uid)}
                edge={deck.edge}
                pulse={pulse}
                cheer={cheer === uid ? cheerAnim : null}
                cheerText={t('party.rush.iWon')}
                place={(((s as { done?: string[] }).done ?? []).indexOf(uid) + 1) || 0}
                leftText={outOf(uid) ? ((s.misses?.[uid] ?? 0) >= 3 ? t('party.board.out') : t('party.leftGame')) : ''}
              />
            );
          })}
        </View>

        {/* my actions: Last card (two cards left) and Draw when a card fits but I would rather draw */}
        {isMyTurn && phase === 'play' && !mustDraw ? (
          <Row gap={spacing.sm} style={{ justifyContent: 'center', marginTop: 6, marginBottom: 6 }}>
            <ActionPill icon="layers" label={t('party.rush.draw')} colors={[deck.back[0], deck.back[1]]} onPress={drawCard} />
            {hand.length === 2 ? (
              <ActionPill
                icon="megaphone"
                label={t('party.rush.lastCard')}
                colors={armed ? ['#FFF1A8', '#F5B700'] : ['#7C2D12', '#431407']}
                dark={armed}
                onPress={() => {
                  if (!armed) playGameSound('rushFan');
                  setArmed((a) => !a);
                }}
              />
            ) : null}
          </Row>
        ) : (
          <View style={{ height: 10 }} />
        )}

        {/* my hand */}
        <View onLayout={(e) => setHandY(e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2)} style={[styles.handTray, isMyTurn && styles.handTrayOn, { opacity: hideCounts ? 0 : 1 }]}>
          <ScrollView ref={handScroll} horizontal showsHorizontalScrollIndicator={false} scrollEnabled={openW > handAvail}>
            <View style={{ width: contentW, height: handH }}>
              {sorted.map(({ card, index }, i) => {
                const can = playable(index);
                const xOpen = (contentW - openW) / 2 + xOpenRaw[i];
                const xClosed = (contentW - closedW) / 2 + i * stepClosed;
                const mid = (nCards - 1) / 2;
                const a = nCards ? (i / nCards) * 0.55 : 0;
                const fresh = index >= newFrom.current;
                return (
                  <Animated.View
                    key={`${index}-${card}`}
                    style={{
                      position: 'absolute',
                      left: xOpen,
                      bottom: 2,
                      zIndex: can ? 100 + i : i,
                      opacity: fresh ? newIn.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 1] }) : reveal.interpolate({ inputRange: [0, a, Math.min(1, a + 0.12), 1], outputRange: [0, 0, 1, 1] }),
                      transform: [
                        { translateX: open.interpolate({ inputRange: [0, 1], outputRange: [xClosed - xOpen, 0] }) },
                        { translateY: open.interpolate({ inputRange: [0, 1], outputRange: [0, can ? -12 : 0] }) },
                        { rotate: `${(i - mid) * 0.6}deg` },
                        { perspective: 700 },
                        ...(fresh ? [{ translateY: newIn.interpolate({ inputRange: [0, 1], outputRange: [-34, 0] }) }] : []),
                        { rotateY: fresh ? newIn.interpolate({ inputRange: [0, 1], outputRange: ['90deg', '0deg'] }) : reveal.interpolate({ inputRange: [0, a, Math.min(1, a + 0.45), 1], outputRange: ['90deg', '90deg', '0deg', '0deg'] }) },
                      ],
                    }}
                  >
                    <Pressable onPress={() => (can && canAct ? tapCard(index) : setSpread((x) => !x))}>
                      <View style={can ? styles.cardGlow : undefined}>
                        <RushCard card={card} w={handW} deck={myDeck} />
                        {isMyTurn && phase === 'play' && !can && !spread ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: handW * 0.13, backgroundColor: 'rgba(0,0,0,0.24)' }]} /> : null}
                      </View>
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>
          </ScrollView>
          <T variant="tiny" color="rgba(255,255,255,0.75)" style={{ textAlign: 'center', marginBottom: 6 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {t('party.rush.cardsInHand', { count: nCards })}
          </T>
        </View>

        {fly ? (
          <FlyCards
            key={fly.at}
            n={fly.n}
            deck={fly.deck}
            cardW={cardW}
            from={{ x: deckX + cardW / 2, y: cy - 4 }}
            to={fly.to === me ? { x: T_ / 2, y: cy, s: 1.5 } : fanAt(fly.to)}
            onDone={() => {
              setFly((x) => (x && x.at === fly.at ? null : x));
              if (fly.to === me) {
                flyMe.current = false;
                runDrewRef.current();
              }
            }}
          />
        ) : null}

        {/* a big banner in the middle of the table: who swapped with whom (owner, 2026-12-29) */}
        {swapFly ? (
          <SwapBanner
            key={`sw${swapFly.at}`}
            x={cx}
            y={cy}
            a={state.players.find((p) => p.userId === swapFly.a)}
            b={state.players.find((p) => p.userId === swapFly.b)}
            aName={swapFly.a === me ? t('common.you') : firstName(nameOf(swapFly.a))}
            bName={swapFly.b === me ? t('common.you') : firstName(nameOf(swapFly.b))}
          />
        ) : null}
        {swapFly ? (
          <>
            <FlyCards key={`sa${swapFly.at}`} n={4} deck={deckOf(swapFly.a)} cardW={cardW * 0.8} from={posOf(swapFly.a)} to={{ ...posOf(swapFly.b), s: 0.7 }} onDone={() => undefined} />
            <FlyCards
              key={`sb${swapFly.at}`}
              n={4}
              deck={deckOf(swapFly.b)}
              cardW={cardW * 0.8}
              from={posOf(swapFly.b)}
              to={{ ...posOf(swapFly.a), s: 0.7 }}
              onDone={() => {
                const mine = swapFly.a === me || swapFly.b === me;
                setSwapFly((x) => (x && x.at === swapFly.at ? null : x));
                if (mine) {
                  revealAll();
                  reveal.setValue(0);
                  playGameSound('rushFan');
                  Animated.timing(reveal, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
                }
              }}
            />
          </>
        ) : null}

        {dealing ? (
          <DealOverlay
            order={order}
            me={me}
            perPlayer={hand.length}
            from={{ x: cx, y: cy }}
            // everyone's cards (mine too) land on the card fan of their own name card (owner, 2027-01-02: mine flew
            // past my name card to the hidden hand); my hand opens once the deal is done
            target={(uid) => fanAt(uid, handW * 0.82)}
            cardW={handW * 0.82}
            tableDeck={myBoard}
            deckOf={deckOf}
            onCard={(uid) => setDealt((d) => ({ ...d, [uid]: (d[uid] ?? 0) + 1 }))}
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
              opacity: drewAnim.interpolate({ inputRange: [0, 0.15, 2], outputRange: [0, 1, 1] }),
              transform: [
                { translateY: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: [-150, 0, 270] }) },
                { scale: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: [0.35, 1, 0.5] }) },
                { perspective: 700 },
                { rotateY: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: ['180deg', '0deg', '0deg'] }) },
              ],
            }}
          >
            <T style={styles.drewTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {drewShow.cards.length > 1 ? t('party.rush.youDrewN', { count: drewShow.cards.length }) : t('party.rush.youDrew')}
            </T>
            {(() => {
              // any number of cards fits the screen: one or two big, more get smaller and overlap more
              const n = drewShow.cards.length;
              const dw = Math.max(40, Math.min(handW * 1.5, (width - 48) / (1 + (n - 1) * 0.5)));
              const tilt = Math.min(7, 28 / Math.max(1, n));
              return (
                <View style={{ flexDirection: 'row' }}>
                  {drewShow.cards.map((c, i) => (
                    <View key={i} style={{ marginLeft: i ? -dw * 0.5 : 0, transform: [{ rotate: `${(i - (n - 1) / 2) * tilt}deg` }] }}>
                      <RushCard card={c} w={dw} deck={myDeck} />
                    </View>
                  ))}
                </View>
              );
            })()}
          </Animated.View>
        </View>
      ) : null}

      {/* My turn and nothing fits: a sheet slides up from the bottom (like Housie's Choose tickets / I'm ready) */}
      <RushSheet visible={drawSheet} icon="layers" title={t('party.rush.turnBanner')} sub={pending > 0 ? t('party.rush.turnMustDraw', { count: pending }) : t('party.rush.turnNone')}>
        <View style={styles.sheetDeck}>
          {[4, 3, 2, 1].map((o) => (
            <View key={o} style={[styles.deckEdge, { left: -o, top: o * 1.4, width: 92, height: 92 * CARD_RATIO, borderRadius: 12 }]} />
          ))}
          <RushBack w={92} deck={myBoard} />
        </View>
        <MyCards cards={sorted.map((x) => x.card)} deck={myDeck} label={t('party.rush.yourCards')} width={width - 64} />
        <Button title={`${pending > 0 ? t('party.rush.drawN', { count: pending }) : t('party.rush.draw')} · ${seconds}s`} variant="gold" icon="layers" onPress={drawCard} />
      </RushSheet>

      {/* A drawn card that fits: Play it / Keep it (and Last card! when it would leave one) */}
      <RushSheet visible={drewSheet} icon="sparkles" title={t('party.rush.youDrew')} sub={t('party.rush.drewFits')}>
        {drewShow ? (
          <View style={{ alignSelf: 'center' }}>
            <RushCard card={drewShow.cards[0]} w={Math.min(124, width * 0.32)} deck={myDeck} />
          </View>
        ) : null}
        <MyCards cards={sorted.map((x) => x.card)} deck={myDeck} label={t('party.rush.yourCards')} width={width - 64} />
        {hand.length === 2 ? (
          <Pressable
            onPress={withTap(() => {
              if (!armed) playGameSound('rushFan');
              setArmed((a) => !a);
            })}
            style={[styles.lastToggle, armed && styles.lastToggleOn]}
          >
            <Ionicons name={armed ? 'checkmark-circle' : 'megaphone'} size={18} color={armed ? '#3B1D00' : '#FDE68A'} />
            <T style={[styles.lastToggleText, armed && { color: '#3B1D00' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.rush.lastCard')}
            </T>
          </Pressable>
        ) : null}
        <Button title={t('party.rush.playIt')} variant="gold" icon="arrow-up-circle" onPress={() => decideDrawn(true, armed)} />
        <Pressable onPress={withTap(() => decideDrawn(false))} style={({ pressed }) => [styles.keepBtn, pressed && { opacity: 0.8 }]}>
          <Ionicons name="hand-left-outline" size={17} color="#FFFFFF" />
          <T style={styles.keepText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {t('party.rush.keepIt')}
          </T>
        </Pressable>
      </RushSheet>

      {/* Wild: pick the colour (same sheet) */}
      <RushSheet visible={wildIdx !== null} icon="color-palette" title={t('party.rush.pickColour')} onClose={() => setWildIdx(null)}>
        <MyCards cards={sorted.map((x) => x.card)} deck={myDeck} label={t('party.rush.yourCards')} width={width - 64} />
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
      </RushSheet>
      {/* Swap card: pick the player to swap whole hands with, then the colour */}
      <RushSheet visible={swapIdx !== null} icon="swap-horizontal" title={t('party.rush.swapTitle')} sub={t('party.rush.swapSub')} onClose={() => setSwapIdx(null)}>
        <View style={styles.swapGrid}>
          {ring.filter((uid) => uid !== me && !outOf(uid)).map((uid) => {
            const p = state.players.find((x) => x.userId === uid);
            if (!p) return null;
            const on = swapWith === uid;
            return (
              <Pressable key={uid} onPress={withTap(() => setSwapWith(uid))} style={({ pressed }) => [styles.swapPick, on && styles.swapPickOn, pressed && { transform: [{ scale: 0.97 }] }]}>
                <Avatar avatarKey={p.avatarKey} size={38} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T style={[styles.swapName, on && { color: '#3B1D00' }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {firstName(p.name)}
                  </T>
                  <T style={[styles.swapCount, on && { color: '#5B3A00' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {t('party.rush.cardsLeft', { count: counts[uid] ?? 0 })}
                  </T>
                </View>
                {on ? <Ionicons name="checkmark-circle" size={20} color="#3B1D00" /> : null}
              </Pressable>
            );
          })}
        </View>
        <T style={styles.myCardsLabel} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {t('party.rush.pickColour')}
        </T>
        <View style={[styles.pickGrid, !swapWith && { opacity: 0.4 }]}>
          {deck.suits.map((c, i) => (
            <Pressable
              key={i}
              disabled={!swapWith}
              onPress={withTap(() => {
                const idx = swapIdx;
                const who = swapWith;
                setSwapIdx(null);
                if (idx !== null && who) play(idx, i, undefined, who);
              })}
              style={({ pressed }) => [styles.pickBtn, { backgroundColor: c }, pressed && { transform: [{ scale: 0.95 }] }]}
            >
              <T variant="bodyMedium" color="#FFFFFF" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t(`party.rush.colors.${COLOR_KEYS[i]}`)}
              </T>
            </Pressable>
          ))}
        </View>
      </RushSheet>
    </View>
  );
}

/** A card that slides up from the bottom with the app theme header (Housie's step sheets). */
/** The swap in the middle of the table: both photos, arrows going round between them, the names. */
function SwapBanner({ x, y, a, b, aName, bName }: { x: number; y: number; a?: { avatarKey: string }; b?: { avatarKey: string }; aName: string; bName: string }) {
  const v = useRef(new Animated.Value(0)).current;
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.spring(v, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
      Animated.delay(1700),
      Animated.timing(v, { toValue: 2, duration: 320, useNativeDriver: true }),
    ]).start();
    Animated.timing(turn, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  }, [v, turn]);
  const W = 230;
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left: x - W / 2, top: y - 62, width: W, zIndex: 40, opacity: v.interpolate({ inputRange: [0, 0.4, 1, 2], outputRange: [0, 1, 1, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0.5, 1, 0.9] }) }] }}
    >
      <LinearGradient colors={['#FFF1A8', '#F5B700', '#B45309']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 2 }}>
        <LinearGradient colors={[heroGradient[2], heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12, alignItems: 'center', gap: 6 }}>
          <T style={{ fontFamily: fonts.bold, fontSize: 18, lineHeight: 22, color: '#FDE68A', letterSpacing: 1 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            🔀 SWAP!
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ alignItems: 'center', width: 70 }}>
              <Avatar avatarKey={a?.avatarKey ?? ''} size={40} />
              <T style={{ fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 16, color: '#fff' }} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>{aName}</T>
            </View>
            <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
              <Ionicons name="swap-horizontal" size={30} color="#FDE68A" />
            </Animated.View>
            <View style={{ alignItems: 'center', width: 70 }}>
              <Avatar avatarKey={b?.avatarKey ?? ''} size={40} />
              <T style={{ fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 16, color: '#fff' }} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>{bName}</T>
            </View>
          </View>
        </LinearGradient>
      </LinearGradient>
    </Animated.View>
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

/** A player's seat by the table: a wide card in their deck's colours — ringed photo on the left, name, a fan of
 *  their card backs with the count, hearts; gold glow + seconds on their turn, a "I won!" cheer when they win. */
/** My hand, small, inside a sheet: so I can see which colours I hold before I decide. */
function MyCards({ cards, deck, label, width }: { cards: number[]; deck: number; label: string; width: number }) {
  if (!cards.length) return null;
  const w = 38;
  const step = Math.min(w * 0.78, cards.length > 1 ? (width - w) / (cards.length - 1) : w);
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <T style={styles.myCardsLabel} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
        {label}
      </T>
      <View style={{ width: w + step * (cards.length - 1), height: w * CARD_RATIO + 4 }}>
        {cards.map((c, i) => (
          <View key={i} style={{ position: 'absolute', left: i * step, top: 0 }}>
            <RushCard card={c} w={w} deck={deck} />
          </View>
        ))}
      </View>
    </View>
  );
}

function Seat({ left, top, w, h, name, avatarKey, count, turn, seconds, out, mine, misses, wins, deck, edge, pulse, cheer, cheerText, place = 0, leftText = '' }: { place?: number; leftText?: string; left: number; top: number; w: number; h: number; name: string; avatarKey: string; count: number; turn: boolean; seconds: number; out: boolean; mine: boolean; misses: number; wins: number | null; deck: number; edge: string; pulse: Animated.Value; cheer: Animated.Value | null; cheerText: string }) {
  const d = rushDeck(deck);
  const narrow = w < 165;
  const av = narrow ? 30 : 34;
  const cw = narrow ? 18 : 20;
  // the card backs fill the space right of the photo, up to the count pill
  const fanW = w - 3.2 - 16 - (av + 7) - 8 - 24;
  const fan = Math.max(1, Math.min(count, 6, Math.floor(Math.max(0, fanW - cw) / (cw * 0.22)) + 1));
  const step = fan > 1 ? Math.min(cw * 0.9, Math.max(0, fanW - cw) / (fan - 1)) : 0;
  const lit = turn || !!cheer;
  const accent = d.back[0];
  // Name card (owner, 2026-12-29: more attractive): a framed glass plate — the edge in the player's deck colour
  // (white for me, gold on their turn), a lit accent stripe, a ringed photo, the full name, and under it their
  // chances (seconds on their turn) with their own card backs + the count on the right.
  return (
    <View style={{ position: 'absolute', left, top, width: w, height: h, opacity: out ? 0.4 : 1, zIndex: cheer ? 20 : 1 }}>
      {lit ? <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -4, top: -4, width: w + 8, height: h + 8, borderRadius: 20, backgroundColor: 'rgba(253,224,71,0.22)', opacity: pulse }} /> : null}
      <LinearGradient
        colors={lit ? ['#FFF7CC', '#F5B700', '#B45309', '#FDE68A'] : mine ? ['#FFFFFF', 'rgba(255,255,255,0.8)', '#FFFFFF'] : [accent, 'rgba(255,255,255,0.62)', edge]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.seatFrame, { width: w, height: h }]}
      >
        <LinearGradient colors={['#141022', darkOf(d.back[1]), '#07050D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.seatCard}>
          <LinearGradient colors={[accent, darkOf(accent)]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.seatStripe} />
          <LinearGradient colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0)']} style={styles.seatGloss} />
          {/* Name card (owner, 2026-12-29): left the ringed photo with the chances under it; right the name and
              under it the card backs spread over the whole width, the count at the end (no empty space). */}
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ alignItems: 'center', gap: 3 }}>
              <View style={[styles.seatRing, { borderColor: lit ? '#FDE047' : accent }]}>
                <Avatar avatarKey={avatarKey} size={av} />
              </View>
              <Chances misses={misses} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
              <Row gap={4} style={{ alignItems: 'center' }}>
                <T style={[styles.seatName, { flexShrink: 1 }, narrow && { fontSize: 13, lineHeight: 17 }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {name}
                </T>
                {wins ? (
                  <T style={styles.winsText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    🏆{wins}
                  </T>
                ) : null}
              </Row>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1, height: cw * 1.45 }}>
                  {Array.from({ length: fan }, (_, i) => (
                    <View key={i} style={{ position: 'absolute', left: i * step, top: 0, opacity: count ? 1 : 0.35, transform: [{ rotate: `${(i - (fan - 1) / 2) * 6}deg` }] }}>
                      <RushBack w={cw} deck={deck} />
                    </View>
                  ))}
                </View>
                {leftText && !place ? (
                  <T style={{ fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#FECACA', backgroundColor: 'rgba(185,28,28,0.55)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {leftText}
                  </T>
                ) : place ? (
                  // out with an empty hand (play on): their place instead of a count
                  <T style={{ fontSize: 20, lineHeight: 24 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {place === 1 ? '🥇' : place === 2 ? '🥈' : place === 3 ? '🥉' : `#${place}`}
                  </T>
                ) : (
                  <LinearGradient colors={count === 1 ? ['#F87171', '#B91C1C'] : ['#FFF1A8', '#D97706']} style={styles.countPill}>
                    <T style={[styles.countText, count !== 1 && { color: '#3B1D00' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {count}
                    </T>
                  </LinearGradient>
                )}
              </View>
            </View>
          </View>
        </LinearGradient>
      </LinearGradient>
      {cheer ? (
        <Animated.View pointerEvents="none" style={[styles.cheer, { opacity: cheer, transform: [{ translateY: cheer.interpolate({ inputRange: [0, 1], outputRange: [10, -6] }) }, { scale: cheer.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>
          <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.cheerInner}>
            <T style={styles.cheerText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              🏆 {cheerText}
            </T>
          </LinearGradient>
        </Animated.View>
      ) : null}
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
  onCard,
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
  onCard: (uid: string) => void;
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
      seq.forEach(({ uid }, k) => {
        setTimeout(() => playGameSound('rushDeal'), k * STEP);
        setTimeout(() => onCard(uid), k * STEP + 330);
      });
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
  swapGrid: { gap: 8 },
  swapPick: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: 'rgba(255,255,255,0.07)' },
  swapPickOn: { backgroundColor: '#F5B700', borderColor: '#FFF1A8' },
  swapName: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 19, color: '#FFFFFF' },
  swapCount: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.7)' },
  seriesPill: { alignSelf: 'center', marginBottom: spacing.sm, paddingHorizontal: 12, height: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
  rim: { position: 'absolute', shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  felt: { position: 'absolute', overflow: 'hidden' },
  feltLine: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,241,168,0.35)', borderStyle: 'solid' },
  center: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 40 },
  pileShadow: { position: 'absolute', left: 3, top: 5, right: -3, bottom: -5, backgroundColor: 'rgba(0,0,0,0.35)' },
  myCardsLabel: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase' },
  seatGlow: { position: 'absolute', left: -5, top: -3, backgroundColor: '#FDE047', shadowColor: '#FDE047', shadowOpacity: 1, shadowRadius: 12, elevation: 12 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  menuSlot: { minWidth: 42, alignItems: 'center' },
  turnChip: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, borderRadius: 23, paddingLeft: 8, paddingRight: 6, borderWidth: 1.5, borderColor: '#FFF7D6' },
  turnChipText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 19, color: '#FFFFFF' },
  turnChipSub: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: 'rgba(255,255,255,0.75)' },
  secBadge: { minWidth: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFFFFF' },
  secText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#FFFFFF' },
  matchBox: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  matchDot: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 4, elevation: 6 },
  matchPending: { position: 'absolute', right: -4, top: -6, paddingHorizontal: 5, height: 18, borderRadius: 9, justifyContent: 'center', backgroundColor: '#DC2626', borderWidth: 1.5, borderColor: '#FECACA' },
  infoBar: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, borderRadius: 16, paddingHorizontal: 8, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)', marginBottom: 6 },
  infoIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)' },
  infoText: { flex: 1, fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FFFFFF' },
  room: { position: 'absolute', left: -spacing.lg, right: -spacing.lg, top: 0 },
  floorShadow: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.45)' },
  cheer: { position: 'absolute', left: -10, right: -10, top: -30, alignItems: 'center' },
  cheerInner: { paddingHorizontal: 12, height: 28, borderRadius: 14, justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFF7D6' },
  cheerText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#3B1D00' },
  sheetBack: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: spacing.md, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheetCard: { borderRadius: 24, overflow: 'hidden', alignSelf: 'center', width: '100%', maxWidth: 400 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2 },
  sheetHeadIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  sheetDeck: { alignSelf: 'center', marginVertical: 6 },
  lastToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#FDE68A', backgroundColor: 'rgba(253,230,138,0.08)' },
  lastToggleOn: { backgroundColor: '#FDE68A' },
  lastToggleText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 19, color: '#FDE68A' },
  keepBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, height: 46, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', backgroundColor: 'rgba(255,255,255,0.1)' },
  keepText: { fontFamily: fonts.semibold, fontSize: 15, color: '#FFFFFF' },
  seatFrame: { borderRadius: 16, padding: 1.6, shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 7, shadowOffset: { width: 0, height: 3 }, elevation: 9 },
  seatStripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  seatTurn: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, backgroundColor: 'rgba(245,183,0,0.22)', borderWidth: 1, borderColor: 'rgba(253,224,71,0.7)' },
  seatTurnText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#FDE68A' },
  countOnPhoto: { position: 'absolute', right: -6, bottom: -4, minWidth: 20, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1.2, borderColor: '#fff' },
  countPill: { minWidth: 20, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, marginLeft: 3, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  seatCard: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 9, paddingRight: 7, borderRadius: 14.5, overflow: 'hidden' },
  seatHand: { height: 46, justifyContent: 'center' },
  seatGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '55%' },
  seatRing: { borderRadius: 999, borderWidth: 2, padding: 1.5, backgroundColor: 'rgba(0,0,0,0.35)' },
  seatName: { fontFamily: fonts.bold, fontSize: 14.5, lineHeight: 19, color: '#fff', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 },
  seatSecs: { position: 'absolute', right: -9, top: -6, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: '#fff' },
  seatSecsText: { color: '#fff', fontFamily: fonts.bold, fontSize: 10, lineHeight: 13 },
  winsText: { color: '#FDE68A', fontFamily: fonts.bold, fontSize: 11, lineHeight: 14 },
  miniFan: { flexDirection: 'row', alignItems: 'center', marginTop: 1, height: 26 },
  countBadge: { position: 'absolute', right: -2, bottom: -2, minWidth: 22, height: 20, borderRadius: 10, backgroundColor: '#111827', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1.5, borderColor: '#FDE68A' },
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
