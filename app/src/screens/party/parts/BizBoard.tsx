import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { BIZ_BOARD, BIZ_TILES, BIZ_TOKENS, bizCell, bizGroupTiles, bizMapOf, bizRent, bizTileName, bizTokenIcon, type BizMap } from '@/game/engine/biz';
import type { BizLogEntry, PartyPlayer, PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

const TOKEN = ['#FACC15', '#EC4899', '#22D3EE', '#4ADE80', '#F97316', '#A78BFA'];
const money = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const F = FIXED_SHAPE_SCALE;
type Rect = { x: number; y: number; w: number; h: number; side: 'top' | 'right' | 'bottom' | 'left' | 'corner' };

/** The board's geometry: corners are big squares, the 9 tiles between them narrow. */
function useGeometry(width: number) {
  return useMemo(() => {
    const size = Math.min(width - 8, 460);
    const u = size / 12.2; // a side tile's width
    const c = u * 1.6; // a corner (and a side tile's depth)
    const rect = (i: number): Rect => {
      const side = bizCell(i).side;
      if (i === 0) return { x: 0, y: 0, w: c, h: c, side };
      if (i < 10) return { x: c + (i - 1) * u, y: 0, w: u, h: c, side };
      if (i === 10) return { x: c + 9 * u, y: 0, w: c, h: c, side };
      if (i < 20) return { x: c + 9 * u, y: c + (i - 11) * u, w: c, h: u, side };
      if (i === 20) return { x: c + 9 * u, y: c + 9 * u, w: c, h: c, side };
      if (i < 30) return { x: c + (29 - i) * u, y: c + 9 * u, w: u, h: c, side };
      if (i === 30) return { x: 0, y: c + 9 * u, w: c, h: c, side };
      return { x: 0, y: c + (39 - i) * u, w: c, h: u, side };
    };
    return { size, u, c, rect };
  }, [width]);
}

/** A die, drawn as a white cube face with pips; it spins and bounces when rolled. */
function Die({ n, size, spin, delay = 0 }: { n: number; size: number; spin: Animated.Value; delay?: number }) {
  const pips: Record<number, [number, number][]> = {
    1: [[0.5, 0.5]],
    2: [[0.28, 0.28], [0.72, 0.72]],
    3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
    6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
  };
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: [`${-25 + delay * 40}deg`, `${720 + delay * 60}deg`] });
  return (
    <Animated.View
      style={{
        transform: [{ translateY: spin.interpolate({ inputRange: [0, 0.4, 0.7, 1], outputRange: [0, -size * 0.6, 0, 0] }) }, { rotate: rot }, { scale: spin.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.15, 1] }) }],
      }}
    >
      <LinearGradient colors={['#FFFFFF', '#F1E4FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.die, { width: size, height: size, borderRadius: size * 0.22, borderColor: '#F0ABFC', borderWidth: 1.5 }]}>
        {(pips[n] ?? []).map(([x, y], i) => (
          <View key={i} style={{ position: 'absolute', left: x * size - size * 0.085, top: y * size - size * 0.085, width: size * 0.17, height: size * 0.17, borderRadius: size, backgroundColor: '#0F172A' }} />
        ))}
      </LinearGradient>
    </Animated.View>
  );
}

/** A player's token: a round blob in their colour with two eyes. */
function Token({ color, size, jailed, icon }: { color: string; size: number; jailed?: boolean; icon?: string }) {
  if (icon) {
    return (
      <View style={{ width: size, height: size }}>
        <LinearGradient colors={['#FFFFFF', color]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.token, { width: size, height: size, borderRadius: size / 2, borderColor: color }]}>
          <View style={[styles.coinInner, { width: size * 0.78, height: size * 0.78, borderRadius: size, backgroundColor: color }]}>
            <T style={{ fontSize: size * 0.46, lineHeight: size * 0.58 }} maxFontSizeMultiplier={F}>
              {icon}
            </T>
          </View>
        </LinearGradient>
        {jailed ? <View style={[styles.bars, { width: size, height: size, borderRadius: size / 2 }]} /> : null}
      </View>
    );
  }
  return (
    <View style={{ width: size, height: size }}>
      <LinearGradient colors={['rgba(255,255,255,0.65)', color]} start={{ x: 0.2, y: 0 }} end={{ x: 0.7, y: 1 }} style={[styles.token, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
        <View style={{ flexDirection: 'row', gap: size * 0.1, marginTop: size * 0.08 }}>
          {[0, 1].map((e) => (
            <View key={e} style={{ width: size * 0.24, height: size * 0.28, borderRadius: size, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'flex-end' }}>
              <View style={{ width: size * 0.13, height: size * 0.15, borderRadius: size, backgroundColor: '#111827', marginBottom: size * 0.02 }} />
            </View>
          ))}
        </View>
      </LinearGradient>
      {jailed ? <View style={[styles.bars, { width: size, height: size, borderRadius: size / 2 }]} /> : null}
    </View>
  );
}

/** A money change floating up from a player's chip: +56 green, −23 red. */
function Delta({ n, onDone }: { n: number; onDone: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(onDone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Animated.View pointerEvents="none" style={[styles.delta, { opacity: v.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) }, { scale: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0.6, 1.15, 1] }) }] }]}>
      <T style={[styles.deltaText, { color: n >= 0 ? '#4ADE80' : '#F87171' }]} maxFontSizeMultiplier={F}>
        {n >= 0 ? `+${n}` : `−${Math.abs(n)}`}
      </T>
    </Animated.View>
  );
}

/**
 * Business (owner, 2026-12-03: like Richup but richer): a 40-tile board — START top-left, then
 * clockwise: countries of 2–3 cities, airports in the middle of each side, Power / Water Company,
 * treasures, surprises, taxes, In Prison, Vacation (with its cash pot) and Go to prison. Dark tiles
 * with the owner's colour on the outer edge, flags on the inner edge, names turned on the side
 * columns; round tokens with eyes walk tile by tile; the dice tumble in the middle. Under the board:
 * the action button and every player's cash with +/− amounts floating up. Tap a player: trade or
 * vote them out; tap a place: its rents, build, mortgage.
 */
export function BizBoard({
  state,
  seconds,
  busy,
  act,
}: {
  state: PartyState;
  seconds: number;
  busy: boolean;
  act: {
    roll: () => void;
    buy: (yes: boolean) => void;
    build: (tile: number, up: boolean) => void;
    mortgage: (tile: number, on: boolean) => void;
    bail: () => void;
    end: () => void;
    trade: (to: string, give: number[], giveCash: number, get: number[], getCash: number) => Promise<boolean>;
    reply: (accept: boolean) => void;
    kick: (target: string) => void;
  };
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const G = useGeometry(width);
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const map: BizMap = bizMapOf(g.options.map);
  const tokenOf = (id?: string) => bizTokenIcon(g.options.tokens?.[id ?? '']);
  const order = s.order ?? [];
  const players = useMemo(() => order.map((id) => state.players.find((p) => p.userId === id)).filter(Boolean) as PartyPlayer[], [order, state.players]);
  const colorOf = (id?: string) => TOKEN[Math.max(0, order.indexOf(id ?? '')) % TOKEN.length];
  const nameOf = (id?: string) => (id === me ? t('party.you') : players.find((p) => p.userId === id)?.name.split(' ')[0] ?? '');
  const owner = s.owner ?? {};
  const level = s.level ?? {};
  const mort = s.mort ?? {};
  const cash = s.cash ?? {};
  const out = s.out ?? [];
  const jail = s.jail ?? {};
  const misses = (s as { misses?: Record<string, number> }).misses ?? {};
  const outWhy = (s as { outWhy?: Record<string, string> }).outWhy ?? {};
  const kickVotes = (s as { kick?: Record<string, string[]> }).kick ?? {};
  const pot = (s as { pot?: number }).pot ?? 0;
  const myTurn = s.turn === me && g.status === 'playing' && !out.includes(me);
  const pos = (s.pos ?? {}) as Record<string, number>;
  const myPos = pos[me] ?? 0;
  const here = BIZ_BOARD[myPos];
  const inJail = (jail[me] ?? 0) > 0;

  const tileName = (i: number) => {
    const tl = BIZ_BOARD[i];
    if (tl.k === 'city' || tl.k === 'air' || tl.k === 'util') return bizTileName(map, i);
    if (tl.k === 'tax') return tl.pct ? t('party.biz.earningsTax') : t('party.biz.premiumTax');
    return t(`party.biz.${tl.k}`);
  };
  const tileIcon = (i: number) => {
    const tl = BIZ_BOARD[i];
    if (tl.k === 'air') return '✈️';
    if (tl.k === 'util') return i === 12 ? '⚡' : '💧';
    if (tl.k === 'treasure') return '🧰';
    if (tl.k === 'surprise') return '❓';
    if (tl.k === 'tax') return '💸';
    return '';
  };

  // ------------------------------------------------------------ tokens walk tile by tile
  const anims = useRef<Record<string, Animated.ValueXY>>({}).current;
  const hops = useRef<Record<string, Animated.Value>>({}).current;
  const shown = useRef<Record<string, number>>({});
  const tokenSize = G.u * 0.62;
  const xyOf = (i: number, id: string) => {
    const r = G.rect(i);
    const k = Math.max(0, order.indexOf(id));
    const ox = ((k % 3) - 1) * tokenSize * 0.42;
    const oy = (Math.floor(k / 3) - 0.5) * tokenSize * 0.42;
    return { x: r.x + r.w / 2 + ox - tokenSize / 2, y: r.y + r.h / 2 + oy - tokenSize / 2 };
  };
  useEffect(() => {
    for (const id of order) {
      const to = pos[id] ?? 0;
      const a = (anims[id] ??= new Animated.ValueXY(xyOf(to, id)));
      const hop = (hops[id] ??= new Animated.Value(0));
      const from = shown.current[id];
      shown.current[id] = to;
      if (from === undefined || from === to) {
        a.setValue(xyOf(to, id));
        continue;
      }
      const steps = (to - from + BIZ_TILES) % BIZ_TILES;
      if (steps > 12 || (to === 10 && jail[id])) {
        Animated.timing(a, { toValue: xyOf(to, id), duration: 500, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
        continue;
      }
      Animated.sequence(
        Array.from({ length: steps }, (_, j) =>
          Animated.parallel([
            Animated.timing(a, { toValue: xyOf((from + j + 1) % BIZ_TILES, id), duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: false }),
            Animated.sequence([Animated.timing(hop, { toValue: 1, duration: 75, useNativeDriver: false }), Animated.timing(hop, { toValue: 0, duration: 75, useNativeDriver: false })]),
          ]),
        ),
      ).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(pos), G.u]);

  // ------------------------------------------------------------ dice
  const spin = useRef(new Animated.Value(1)).current;
  const lastAt = (s as { last?: { at?: number } }).last?.at;
  useEffect(() => {
    if (!lastAt) return;
    spin.setValue(0);
    Animated.timing(spin, { toValue: 1, duration: 750, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    playGameSound('bizDice');
  }, [lastAt, spin]);

  // ------------------------------------------------------------ sounds from the log
  const lastLog = useRef<string>('');
  const log = s.log ?? [];
  useEffect(() => {
    const top = log[0];
    const key = top ? JSON.stringify(top) : '';
    if (!top || key === lastLog.current) return;
    const first = lastLog.current === '';
    lastLog.current = key;
    if (first) return;
    const sound = top.t === 'buy' ? 'bizBuy' : top.t === 'rent' || top.t === 'start' || top.t === 'vacation' ? 'bizCoins' : top.t === 'jail' ? 'bizJail' : top.t === 'build' ? 'bizBuild' : top.t === 'trade' ? 'bizTrade' : top.t === 'card' ? 'bizCard' : null;
    if (sound) playGameSound(sound);
  }, [log]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (myTurn && g.phase === 'roll') playGameSound('bizTurn');
  }, [myTurn, g.phase, s.turn]);

  // ------------------------------------------------------------ money floating up
  const prevCash = useRef<Record<string, number>>({});
  const [deltas, setDeltas] = useState<{ key: number; id: string; n: number }[]>([]);
  useEffect(() => {
    const add: { key: number; id: string; n: number }[] = [];
    for (const id of order) {
      const now = cash[id] ?? 0;
      const before = prevCash.current[id];
      if (before !== undefined && before !== now) add.push({ key: Date.now() + Math.random(), id, n: now - before });
      prevCash.current[id] = now;
    }
    if (add.length) setDeltas((d) => [...d, ...add]);
  }, [JSON.stringify(cash)]); // eslint-disable-line react-hooks/exhaustive-deps

  // ------------------------------------------------------------ cards
  const [card, setCard] = useState<{ d: string; c: number; u: string; to?: number } | null>(null);
  const cardAt = useRef((s.card as { at?: number } | undefined)?.at);
  useEffect(() => {
    const c = s.card as { d?: string; c: number; u: string; to?: number; at: number } | undefined;
    if (!c || c.at === cardAt.current) return;
    cardAt.current = c.at;
    setCard({ d: c.d ?? 's', c: c.c, u: c.u, to: c.to });
    const id = setTimeout(() => setCard(null), 3400);
    return () => clearTimeout(id);
  }, [s.card]);
  const cardText = (d: string, c: number, to?: number) => (d === 't' ? t(`party.biz.treasure${c}`) : c === 4 ? t('party.biz.surpriseTrip', { place: tileName(to ?? 0) }) : t(`party.biz.surprise${c}`));

  // ------------------------------------------------------------ sheets
  const [tile, setTile] = useState<number | null>(null);
  const [who, setWho] = useState<string | null>(null);
  const [tradeWith, setTradeWith] = useState<string | null>(null);
  const incoming = s.trade && s.trade.to === me ? s.trade : null;
  const outgoing = s.trade && s.trade.from === me ? s.trade : null;

  const logText = (e: BizLogEntry & { d?: string; why?: string }) => {
    const n = e.n ?? 0;
    switch (e.t as string) {
      case 'start':
        return t('party.biz.logStart', { name: nameOf(e.u) });
      case 'rent':
        return t('party.biz.logRent', { name: nameOf(e.u), to: nameOf(e.to), amount: money(n), place: tileName(e.tile ?? 0) });
      case 'tax':
        return t('party.biz.logTax', { name: nameOf(e.u), amount: money(n) });
      case 'vacation':
        return t('party.biz.logVacation', { name: nameOf(e.u), amount: money(n) });
      case 'card':
        return `${nameOf(e.u)}: ${cardText(e.d ?? 's', e.c ?? 0, e.tile)}`;
      case 'buy':
        return t('party.biz.logBuy', { name: nameOf(e.u), place: tileName(e.tile ?? 0), amount: money(n) });
      case 'build':
        return t('party.biz.logBuild', { name: nameOf(e.u), place: tileName(e.tile ?? 0), level: n === 5 ? '🏨' : '🏠'.repeat(n) });
      case 'jail':
        return t('party.biz.logJail', { name: nameOf(e.u) });
      case 'out':
        return t(`party.biz.logOut_${e.why ?? 'broke'}`, { name: nameOf(e.u) });
      case 'trade':
        return t('party.biz.logTrade', { name: nameOf(e.u), to: nameOf(e.to) });
      default:
        return '';
    }
  };

  const dice = s.dice ?? [1, 1];
  const buyPrice = here && 'price' in here ? here.price : 0;
  const rounds = s.maxRounds ? t('party.biz.roundOf', { n: s.round ?? 1, total: s.maxRounds }) : t('party.biz.round', { n: s.round ?? 1 });

  // ------------------------------------------------------------ one tile
  const renderTile = (i: number) => {
    const tl = BIZ_BOARD[i];
    const r = G.rect(i);
    const own = owner[i];
    const grp = tl.k === 'city' ? map.groups[tl.g] : null;
    const band = G.c * 0.26;
    const vertical = r.side === 'left' || r.side === 'right';
    if (r.side === 'corner') {
      const look =
        i === 0
          ? { colors: ['#065F46', '#047857'] as [string, string], icon: '▶▶', title: t('party.biz.start'), sub: '+₹200', iconColor: '#4ADE80' }
          : i === 10
            ? { colors: ['#334155', '#1E293B'] as [string, string], icon: '🚔', title: t('party.biz.jail'), sub: t('party.biz.passingBy'), iconColor: '#fff' }
            : i === 20
              ? { colors: ['#0E7490', '#155E75'] as [string, string], icon: '🏝️', title: t('party.biz.vacation'), sub: pot ? money(pot) : g.options.vacationCash === false ? '' : '₹0', iconColor: '#fff' }
              : { colors: ['#7F1D1D', '#991B1B'] as [string, string], icon: '👮', title: t('party.biz.gojail'), sub: '', iconColor: '#fff' };
      return (
        <LinearGradient key={i} colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.tile, styles.corner, { left: r.x, top: r.y, width: r.w, height: r.h }]}>
          <T style={{ fontSize: G.c * 0.3, lineHeight: G.c * 0.38, color: look.iconColor, fontFamily: fonts.display }} maxFontSizeMultiplier={F}>
            {look.icon}
          </T>
          <T style={[styles.cornerTitle, { fontSize: G.c * 0.15, lineHeight: G.c * 0.19 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
            {look.title}
          </T>
          {look.sub ? (
            <T style={[styles.cornerSub, { fontSize: G.c * 0.12, lineHeight: G.c * 0.16 }, i === 20 && pot ? { color: '#FDE68A' } : null]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
              {look.sub}
            </T>
          ) : null}
        </LinearGradient>
      );
    }
    // Owner / price strip on the outer edge
    const bandStyle =
      r.side === 'top' ? { left: 0, right: 0, top: 0, height: band } : r.side === 'bottom' ? { left: 0, right: 0, bottom: 0, height: band } : r.side === 'left' ? { left: 0, top: 0, bottom: 0, width: band } : { right: 0, top: 0, bottom: 0, width: band };
    const priceText = 'price' in tl ? `${tl.price}` : tl.k === 'tax' ? (tl.pct ? `${tl.pct}%` : `${tl.tax}`) : '';
    const lv = level[i] ?? 0;
    // Name + icon: laid out like a top-row tile, and on the side columns turned a quarter.
    const across = vertical ? r.h : r.w; // the tile's short side
    const along = (vertical ? r.w : r.h) - band; // from the strip to the inner edge
    const boxLeft = r.side === 'left' ? band : 0;
    const boxTop = r.side === 'top' ? band : 0;
    const rotate = r.side === 'left' ? '90deg' : r.side === 'right' ? '-90deg' : '0deg';
    return (
      <Pressable key={i} onPress={() => (tl.k === 'city' || tl.k === 'air' || tl.k === 'util' ? setTile(i) : undefined)} style={[styles.tile, { left: r.x, top: r.y, width: r.w, height: r.h }, mort[i] && { opacity: 0.45 }]}>
        <LinearGradient colors={['#120624', '#05010F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* the strip: owner's colour, or the price */}
        {own ? (
          <View
            style={[
              styles.ownerEdge,
              { backgroundColor: colorOf(own) },
              r.side === 'top' ? { left: 2, right: 2, bottom: 0, height: 3 } : r.side === 'bottom' ? { left: 2, right: 2, top: 0, height: 3 } : r.side === 'left' ? { top: 2, bottom: 2, right: 0, width: 3 } : { top: 2, bottom: 2, left: 0, width: 3 },
            ]}
          />
        ) : null}
        <View style={[styles.band, bandStyle, { backgroundColor: grp ? grp.color : own ? colorOf(own) : 'rgba(255,255,255,0.07)' }]}>
          {own ? (
            lv > 0 ? (
              <T style={{ fontSize: band * 0.5, lineHeight: band * 0.62 }} maxFontSizeMultiplier={F}>
                {lv === 5 ? '🏨' : '🏠'.repeat(Math.min(4, lv))}
              </T>
            ) : null
          ) : priceText ? (
            <T style={[styles.price, { fontSize: band * 0.46, lineHeight: band * 0.6 }, vertical && { transform: [{ rotate }], width: r.h }]} numberOfLines={1} maxFontSizeMultiplier={F}>
              {priceText}
            </T>
          ) : null}
        </View>
        <View style={{ position: 'absolute', left: boxLeft, top: boxTop, width: vertical ? along : across, height: vertical ? across : along, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: across, height: along, alignItems: 'center', justifyContent: 'center', transform: [{ rotate }] }}>
            {tileIcon(i) ? (
              <T style={{ fontSize: G.u * 0.42, lineHeight: G.u * 0.52 }} maxFontSizeMultiplier={F}>
                {tileIcon(i)}
              </T>
            ) : null}
            <T style={[styles.tileName, { fontSize: G.u * 0.2, lineHeight: G.u * 0.25, maxWidth: across - 2 }]} numberOfLines={2} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
              {tileName(i)}
            </T>
          </View>
        </View>
        {/* flag badge on the inner edge */}
        {grp ? (
          <View
            style={[
              styles.flag,
              { width: G.u * 0.5, height: G.u * 0.5, borderRadius: G.u },
              r.side === 'top' ? { bottom: -G.u * 0.18, left: r.w / 2 - G.u * 0.25 } : r.side === 'bottom' ? { top: -G.u * 0.18, left: r.w / 2 - G.u * 0.25 } : r.side === 'left' ? { right: -G.u * 0.18, top: r.h / 2 - G.u * 0.25 } : { left: -G.u * 0.18, top: r.h / 2 - G.u * 0.25 },
            ]}
          >
            <T style={{ fontSize: G.u * 0.3, lineHeight: G.u * 0.38 }} maxFontSizeMultiplier={F}>
              {grp.flag}
            </T>
          </View>
        ) : null}
        {mort[i] ? <Ionicons name="lock-closed" size={G.u * 0.3} color="#F87171" style={{ position: 'absolute', right: 2, bottom: 2 }} /> : null}
      </Pressable>
    );
  };

  return (
    <View>
      {/* Round · whose turn · timer */}
      <View style={styles.topRow}>
        <View style={styles.roundPill}>
          <T style={styles.roundText} maxFontSizeMultiplier={F}>
            {rounds}
          </T>
        </View>
        <LinearGradient colors={myTurn ? ['#FDE68A', '#F59E0B'] : [colorOf(s.turn), colorOf(s.turn)]} style={styles.turnPill}>
          <T style={[styles.turnText, { color: '#1E1B4B' }]} numberOfLines={1} maxFontSizeMultiplier={F}>
            {myTurn ? `⭐ ${t('party.board.yourTurn')}` : t('party.board.theirTurn', { name: nameOf(s.turn) })}
          </T>
        </LinearGradient>
        <View style={[styles.timer, seconds <= 5 && { backgroundColor: '#DC2626' }]}>
          <Ionicons name="time" size={12} color="#fff" />
          <T style={styles.timerText} maxFontSizeMultiplier={F}>
            {seconds}
          </T>
        </View>
      </View>

      {/* The board */}
      <View style={[styles.board, { width: G.size, height: G.size }]}>
        <LinearGradient colors={['#05010F', '#1A0533']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {Array.from({ length: BIZ_TILES }, (_, i) => renderTile(i))}

        {/* The middle: map, dice, the latest moves */}
        <View style={[styles.centre, { left: G.c + 6, top: G.c + 6, width: G.size - 2 * G.c - 12, height: G.size - 2 * G.c - 12 }]}>
          <View pointerEvents="none" style={styles.glow} />
          <T style={styles.mapTitle} maxFontSizeMultiplier={F}>
            {t('party.biz.title').toUpperCase()}
          </T>
          <T style={styles.mapSub} maxFontSizeMultiplier={F}>
            {t(`party.biz.map_${g.options.map ?? 'world'}`)}
          </T>
          <View style={styles.diceRow}>
            <Die n={dice[0] || 1} size={G.u * 1.25} spin={spin} />
            <Die n={dice[1] || 1} size={G.u * 1.25} spin={spin} delay={1} />
          </View>
          <View style={styles.logBox}>
            {log.slice(0, 5).map((e, i) => (
              <T key={i} style={[styles.logLine, { opacity: 1 - i * 0.18 }]} numberOfLines={1} maxFontSizeMultiplier={F}>
                <T style={{ color: colorOf(e.u), fontFamily: fonts.bold }}>●</T> {logText(e as BizLogEntry)}
              </T>
            ))}
          </View>
        </View>

        {/* Tokens */}
        {order
          .filter((id) => !out.includes(id))
          .map((id) => (
            <Animated.View
              key={id}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: [
                  ...(anims[id] ??= new Animated.ValueXY(xyOf(pos[id] ?? 0, id))).getTranslateTransform(),
                  { translateY: (hops[id] ??= new Animated.Value(0)).interpolate({ inputRange: [0, 1], outputRange: [0, -tokenSize * 0.45] }) },
                ],
                zIndex: s.turn === id ? 3 : 2,
              }}
            >
              <Token color={colorOf(id)} size={tokenSize} jailed={(jail[id] ?? 0) > 0} icon={tokenOf(id)} />
            </Animated.View>
          ))}
      </View>

      {/* What I can do now */}
      {myTurn ? (
        <View style={styles.actionBar}>
          {g.phase === 'roll' ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {inJail ? (
                <Pressable disabled={busy} onPress={act.bail} style={[styles.actionBtn, styles.actionGhost]}>
                  <T style={styles.actionGhostText} maxFontSizeMultiplier={F}>
                    {t('party.biz.bail')}
                  </T>
                </Pressable>
              ) : null}
              <Pressable disabled={busy} onPress={act.roll} style={[styles.actionBtn, { flex: 1 }]}>
                <LinearGradient colors={['#8B5CF6', '#6D28D9']} style={styles.actionFill}>
                  <Ionicons name="dice" size={20} color="#fff" />
                  <T style={styles.actionText} maxFontSizeMultiplier={F}>
                    {inJail ? t('party.biz.rollDouble') : t('party.biz.roll')}
                  </T>
                </LinearGradient>
              </Pressable>
            </View>
          ) : g.phase === 'buy' ? (
            <View style={{ gap: 6 }}>
              <T style={styles.buyAsk} maxFontSizeMultiplier={F}>
                {t('party.biz.buyAsk', { place: tileName(myPos), price: money(buyPrice) })}
              </T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable disabled={busy || (cash[me] ?? 0) < buyPrice} onPress={() => act.buy(true)} style={[styles.actionBtn, { flex: 1 }, (cash[me] ?? 0) < buyPrice && { opacity: 0.5 }]}>
                  <LinearGradient colors={['#34D399', '#059669']} style={styles.actionFill}>
                    <Ionicons name="cart" size={18} color="#fff" />
                    <T style={styles.actionText} maxFontSizeMultiplier={F}>
                      {t('party.biz.buy')} · {money(buyPrice)}
                    </T>
                  </LinearGradient>
                </Pressable>
                <Pressable disabled={busy} onPress={() => act.buy(false)} style={[styles.actionBtn, styles.actionGhost]}>
                  <T style={styles.actionGhostText} maxFontSizeMultiplier={F}>
                    {t('party.biz.skip')}
                  </T>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable disabled={busy} onPress={act.end} style={styles.actionBtn}>
              <LinearGradient colors={(cash[me] ?? 0) < 0 ? ['#F87171', '#DC2626'] : ['#818CF8', '#4F46E5']} style={styles.actionFill}>
                <Ionicons name={(s.doubles ?? 0) > 0 && !inJail ? 'refresh' : 'checkmark-done'} size={18} color="#fff" />
                <T style={styles.actionText} maxFontSizeMultiplier={F}>
                  {(cash[me] ?? 0) < 0 ? t('party.biz.endBroke') : (s.doubles ?? 0) > 0 && !inJail ? t('party.biz.rollAgain') : t('party.biz.endTurn')}
                </T>
              </LinearGradient>
            </Pressable>
          )}
        </View>
      ) : out.includes(me) ? (
        <View style={styles.watchBar}>
          <T style={styles.watchText} maxFontSizeMultiplier={F}>
            👀 {t(`party.biz.youAreOut_${outWhy[me] ?? 'broke'}`)}
          </T>
        </View>
      ) : null}

      {outgoing ? (
        <View style={styles.tradeBanner}>
          <Ionicons name="swap-horizontal" size={18} color="#FDE68A" />
          <T style={styles.tradeText} maxFontSizeMultiplier={F}>
            {t('party.biz.waitingTrade', { name: nameOf(outgoing.to) })}
          </T>
          <Pressable onPress={() => act.reply(false)} style={styles.tradeCancel}>
            <T style={styles.actionGhostText} maxFontSizeMultiplier={F}>
              {t('common.cancel')}
            </T>
          </Pressable>
        </View>
      ) : null}

      {/* Players: cash with money floating up; tap one for trade / vote out */}
      <View style={styles.players}>
        {players.map((p) => {
          const isOut = out.includes(p.userId);
          return (
            <Pressable key={p.userId} onPress={() => setWho(p.userId)} style={[styles.pChip, s.turn === p.userId && !isOut && { borderColor: colorOf(p.userId), backgroundColor: 'rgba(255,255,255,0.12)' }, isOut && { opacity: 0.4 }]}>
              <View>
                <Token color={colorOf(p.userId)} size={30} jailed={(jail[p.userId] ?? 0) > 0} icon={tokenOf(p.userId)} />
              </View>
              <View style={{ flexShrink: 1 }}>
                <T style={styles.pName} numberOfLines={1} maxFontSizeMultiplier={F}>
                  {nameOf(p.userId)}
                  {misses[p.userId] ? ` ⏱${misses[p.userId]}/3` : ''}
                </T>
                <T style={[styles.pCash, (cash[p.userId] ?? 0) < 0 && { color: '#F87171' }]} maxFontSizeMultiplier={F}>
                  {isOut ? t('party.biz.out') : money(cash[p.userId] ?? 0)}
                </T>
              </View>
              {deltas
                .filter((d) => d.id === p.userId)
                .map((d) => (
                  <Delta key={d.key} n={d.n} onDone={() => setDeltas((all) => all.filter((x) => x.key !== d.key))} />
                ))}
            </Pressable>
          );
        })}
      </View>

      {/* A player's card */}
      <PlayerSheet
        id={who}
        onClose={() => setWho(null)}
        me={me}
        name={nameOf(who ?? undefined)}
        avatar={players.find((p) => p.userId === who)?.avatarKey ?? 'a1'}
        color={colorOf(who ?? undefined)}
        cash={cash[who ?? ''] ?? 0}
        worth={players.find((p) => p.userId === who)?.score ?? 0}
        places={Object.keys(owner).filter((k) => owner[k] === who).map(Number).sort((a, b) => a - b)}
        tileName={tileName}
        map={map}
        isOut={out.includes(who ?? '')}
        canTrade={!!who && who !== me && !out.includes(me) && !out.includes(who) && g.status === 'playing' && !s.trade}
        canKick={!!who && who !== me && !out.includes(me) && !out.includes(who) && order.filter((x) => !out.includes(x)).length >= 3 && g.status === 'playing'}
        votes={kickVotes[who ?? ''] ?? []}
        needed={order.filter((x) => !out.includes(x) && x !== who).length}
        iVoted={(kickVotes[who ?? ''] ?? []).includes(me)}
        onTrade={() => {
          setTradeWith(who);
          setWho(null);
        }}
        onKick={() => who && act.kick(who)}
        onTile={(i) => {
          setWho(null);
          setTile(i);
        }}
      />

      <TileSheet
        tile={tile}
        onClose={() => setTile(null)}
        map={map}
        name={tile !== null ? tileName(tile) : ''}
        owner={tile !== null ? owner[tile] : undefined}
        ownerName={tile !== null ? nameOf(owner[tile]) : ''}
        ownerColor={tile !== null ? colorOf(owner[tile]) : '#fff'}
        level={tile !== null ? (level[tile] ?? 0) : 0}
        mortgaged={tile !== null ? !!mort[tile] : false}
        mine={tile !== null && owner[tile] === me}
        canAct={myTurn && (g.phase === 'roll' || g.phase === 'act')}
        wholeCountry={tile !== null && BIZ_BOARD[tile].k === 'city' ? bizGroupTiles((BIZ_BOARD[tile] as { g: number }).g).every((j) => owner[j] === me && !mort[j]) : false}
        rentNow={tile !== null ? bizRent(tile, owner, level, 7) : 0}
        busy={busy}
        onBuild={(up) => tile !== null && act.build(tile, up)}
        onMortgage={(on) => tile !== null && act.mortgage(tile, on)}
      />

      <TradeSheet
        to={tradeWith}
        onClose={() => setTradeWith(null)}
        me={me}
        myName={t('party.you')}
        theirName={nameOf(tradeWith ?? undefined)}
        myColor={colorOf(me)}
        theirColor={colorOf(tradeWith ?? undefined)}
        owner={owner}
        level={level}
        myCash={cash[me] ?? 0}
        theirCash={tradeWith ? (cash[tradeWith] ?? 0) : 0}
        tileName={tileName}
        map={map}
        onSend={async (give, giveCash, get, getCash) => {
          if (!tradeWith) return;
          const ok = await act.trade(tradeWith, give, giveCash, get, getCash);
          if (ok) setTradeWith(null);
        }}
      />

      {/* An offer for me: the two sides */}
      <Modal visible={!!incoming} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.sheetBack}>
          <LinearGradient colors={['#1E1B4B', '#312E81']} style={styles.offerCard}>
            <T style={styles.sheetTitleLight} maxFontSizeMultiplier={F}>
              🤝 {t('party.biz.offerFrom', { name: nameOf(incoming?.from) })}
            </T>
            <View style={styles.sides}>
              <TradeSide title={nameOf(incoming?.from)} color={colorOf(incoming?.from)} cash={incoming?.giveCash ?? 0} tiles={incoming?.give ?? []} tileName={tileName} map={map} />
              <View style={styles.swapIcon}>
                <Ionicons name="swap-horizontal" size={20} color="#1E1B4B" />
              </View>
              <TradeSide title={t('party.you')} color={colorOf(me)} cash={incoming?.getCash ?? 0} tiles={incoming?.get ?? []} tileName={tileName} map={map} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={() => act.reply(false)} style={[styles.actionBtn, styles.actionGhost, { flex: 1 }]}>
                <T style={styles.actionGhostText} maxFontSizeMultiplier={F}>
                  {t('party.biz.decline')}
                </T>
              </Pressable>
              <Pressable onPress={() => act.reply(true)} style={[styles.actionBtn, { flex: 1 }]}>
                <LinearGradient colors={['#34D399', '#059669']} style={styles.actionFill}>
                  <T style={styles.actionText} maxFontSizeMultiplier={F}>
                    {t('party.biz.accept')}
                  </T>
                </LinearGradient>
              </Pressable>
            </View>
          </LinearGradient>
        </View>
      </Modal>

      {/* Treasure / surprise card */}
      {card ? (
        <View pointerEvents="none" style={styles.cardWrap}>
          <LinearGradient colors={card.d === 't' ? ['#F59E0B', '#B45309'] : ['#EC4899', '#9333EA']} style={styles.cardPop}>
            <T style={{ fontSize: 38, lineHeight: 46 }} maxFontSizeMultiplier={F}>
              {card.d === 't' ? '🧰' : '❓'}
            </T>
            <T style={styles.cardKind} maxFontSizeMultiplier={F}>
              {(card.d === 't' ? t('party.biz.treasure') : t('party.biz.surprise')).toUpperCase()} · {nameOf(card.u)}
            </T>
            <T style={styles.cardText} maxFontSizeMultiplier={F}>
              {cardText(card.d, card.c, card.to)}
            </T>
          </LinearGradient>
        </View>
      ) : null}
    </View>
  );
}

/** One side of a trade: who, their cash and places as little coloured cards. */
function TradeSide({ title, color, cash, tiles, tileName, map }: { title: string; color: string; cash: number; tiles: number[]; tileName: (i: number) => string; map: BizMap }) {
  const { t } = useTranslation();
  return (
    <View style={[styles.side, { borderColor: color }]}>
      <View style={[styles.sideHead, { backgroundColor: color }]}>
        <T style={styles.sideTitle} numberOfLines={1} maxFontSizeMultiplier={F}>
          {title}
        </T>
      </View>
      <View style={{ padding: 8, gap: 5 }}>
        {cash ? (
          <View style={styles.cashCard}>
            <T style={styles.cashText} maxFontSizeMultiplier={F}>
              💰 {money(cash)}
            </T>
          </View>
        ) : null}
        {tiles.map((i) => (
          <PlaceCard key={i} i={i} name={tileName(i)} map={map} />
        ))}
        {!cash && !tiles.length ? (
          <T style={styles.nothing} maxFontSizeMultiplier={F}>
            {t('party.biz.nothing')}
          </T>
        ) : null}
      </View>
    </View>
  );
}

function PlaceCard({ i, name, map, on, onPress }: { i: number; name: string; map: BizMap; on?: boolean; onPress?: () => void }) {
  const tl = BIZ_BOARD[i];
  const c = tl.k === 'city' ? map.groups[tl.g].color : tl.k === 'air' ? '#64748B' : '#0EA5E9';
  const icon = tl.k === 'city' ? map.groups[tl.g].flag : tl.k === 'air' ? '✈️' : i === 12 ? '⚡' : '💧';
  const body = (
    <View style={[styles.place, { borderColor: c }, on && { backgroundColor: c }]}>
      <View style={[styles.placeStripe, { backgroundColor: c }]} />
      <T style={{ fontSize: 14, lineHeight: 18 }} maxFontSizeMultiplier={F}>
        {icon}
      </T>
      <T style={[styles.placeName, on && { color: '#fff' }]} numberOfLines={1} maxFontSizeMultiplier={F}>
        {name}
      </T>
      {onPress ? <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={on ? '#fff' : '#94A3B8'} /> : null}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{body}</Pressable> : body;
}

function PlayerSheet(props: {
  id: string | null;
  onClose: () => void;
  me: string;
  name: string;
  avatar: string;
  color: string;
  cash: number;
  worth: number;
  places: number[];
  tileName: (i: number) => string;
  map: BizMap;
  isOut: boolean;
  canTrade: boolean;
  canKick: boolean;
  votes: string[];
  needed: number;
  iVoted: boolean;
  onTrade: () => void;
  onKick: () => void;
  onTile: (i: number) => void;
}) {
  const { t } = useTranslation();
  if (!props.id) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={props.onClose} statusBarTranslucent>
      <Pressable style={styles.sheetBack} onPress={props.onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <LinearGradient colors={['#1E1B4B', '#312E81']} style={styles.playerCard}>
            <View style={styles.playerHead}>
              <View style={[styles.ring, { borderColor: props.color }]}>
                <Avatar avatarKey={props.avatar} size={46} />
              </View>
              <View style={{ flex: 1 }}>
                <T style={styles.sheetTitleLight} numberOfLines={1} maxFontSizeMultiplier={F}>
                  {props.name}
                </T>
                <T style={styles.playerSub} maxFontSizeMultiplier={F}>
                  {props.isOut ? t('party.biz.out') : `${money(props.cash)} · ${t('party.biz.worth')} ${money(props.worth)}`}
                </T>
              </View>
              <Pressable onPress={props.onClose} hitSlop={8}>
                <Ionicons name="close" size={22} color="#fff" />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 220 }} contentContainerStyle={{ gap: 5 }}>
              {props.places.length ? (
                props.places.map((i) => <PlaceCard key={i} i={i} name={props.tileName(i)} map={props.map} onPress={() => props.onTile(i)} />)
              ) : (
                <T style={[styles.nothing, { color: 'rgba(255,255,255,0.6)' }]} maxFontSizeMultiplier={F}>
                  {t('party.biz.noPlaces')}
                </T>
              )}
            </ScrollView>
            {props.canTrade ? (
              <Pressable onPress={props.onTrade} style={[styles.actionBtn, { marginTop: 10 }]}>
                <LinearGradient colors={['#FDE68A', '#F59E0B']} style={styles.actionFill}>
                  <Ionicons name="swap-horizontal" size={18} color="#1E1B4B" />
                  <T style={[styles.actionText, { color: '#1E1B4B' }]} maxFontSizeMultiplier={F}>
                    {t('party.biz.tradeWith', { name: props.name })}
                  </T>
                </LinearGradient>
              </Pressable>
            ) : null}
            {props.canKick ? (
              <Pressable disabled={props.iVoted} onPress={props.onKick} style={[styles.actionBtn, styles.kickBtn, props.iVoted && { opacity: 0.6 }]}>
                <T style={styles.kickText} maxFontSizeMultiplier={F}>
                  🚫 {props.iVoted ? t('party.biz.voted', { n: props.votes.length, total: props.needed }) : t('party.biz.voteOut', { n: props.votes.length, total: props.needed })}
                </T>
              </Pressable>
            ) : null}
          </LinearGradient>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function TileSheet({
  tile,
  onClose,
  map,
  name,
  owner,
  ownerName,
  ownerColor,
  level,
  mortgaged,
  mine,
  canAct,
  wholeCountry,
  rentNow,
  busy,
  onBuild,
  onMortgage,
}: {
  tile: number | null;
  onClose: () => void;
  map: BizMap;
  name: string;
  owner?: string;
  ownerName: string;
  ownerColor: string;
  level: number;
  mortgaged: boolean;
  mine: boolean;
  canAct: boolean;
  wholeCountry: boolean;
  rentNow: number;
  busy: boolean;
  onBuild: (up: boolean) => void;
  onMortgage: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  if (tile === null) return null;
  const tl = BIZ_BOARD[tile];
  const grp = tl.k === 'city' ? map.groups[tl.g] : null;
  const price = 'price' in tl ? tl.price : 0;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.sheetBack} onPress={onClose}>
        <Pressable style={styles.tileCard} onPress={(e) => e.stopPropagation()}>
          <LinearGradient colors={grp ? [grp.color, '#1E1B4B'] : ['#475569', '#1E1B4B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tileHead}>
            <View style={styles.tileFlag}>
              <T style={{ fontSize: 28, lineHeight: 34 }} maxFontSizeMultiplier={F}>
                {grp ? grp.flag : tl.k === 'air' ? '✈️' : tile === 12 ? '⚡' : '💧'}
              </T>
            </View>
            <View style={{ flex: 1 }}>
              <T style={styles.tileTitle} maxFontSizeMultiplier={F}>
                {name}
              </T>
              <T style={styles.tileSub} maxFontSizeMultiplier={F}>
                {grp ? grp.name : tl.k === 'air' ? t('party.biz.airport') : t('party.biz.utility')} · {money(price)}
              </T>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color="#fff" />
            </Pressable>
          </LinearGradient>
          <View style={{ padding: spacing.md, gap: 6 }}>
            <View style={[styles.ownerPill, { borderColor: owner ? ownerColor : '#CBD5E1' }]}>
              <View style={[styles.ownerDot, { backgroundColor: owner ? ownerColor : '#CBD5E1' }]} />
              <T style={styles.ownerLine} maxFontSizeMultiplier={F}>
                {owner ? t('party.biz.ownedBy', { name: ownerName }) : t('party.biz.forSale')}
                {mortgaged ? ` · ${t('party.biz.mortgaged')}` : ''}
              </T>
            </View>
            {tl.k === 'city' ? (
              <>
                {[t('party.biz.rentBase'), '🏠', '🏠🏠', '🏠🏠🏠', '🏠🏠🏠🏠', '🏨'].map((label, i) => (
                  <View key={i} style={[styles.rentRow, level === i && owner ? styles.rentOn : null]}>
                    <T style={styles.rentLabel} maxFontSizeMultiplier={F}>
                      {label}
                    </T>
                    <T style={styles.rentVal} maxFontSizeMultiplier={F}>
                      {money(tl.rent[i])}
                      {i === 0 ? `  (${t('party.biz.doubleWhole')})` : ''}
                    </T>
                  </View>
                ))}
                <T style={styles.houseCost} maxFontSizeMultiplier={F}>
                  {t('party.biz.houseCost', { amount: money(tl.house) })}
                </T>
              </>
            ) : (
              <T style={styles.houseCost} maxFontSizeMultiplier={F}>
                {tl.k === 'air' ? t('party.biz.airRent') : t('party.biz.utilRent')}
              </T>
            )}
            {owner ? (
              <T style={[styles.houseCost, { fontFamily: fonts.bold, color: '#0F172A' }]} maxFontSizeMultiplier={F}>
                {t('party.biz.rentNow', { amount: money(rentNow) })}
              </T>
            ) : null}
            {mine && canAct ? (
              <View style={{ gap: 6, marginTop: 4 }}>
                {tl.k === 'city' ? (
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable disabled={busy || !wholeCountry || level >= 5} onPress={() => onBuild(true)} style={[styles.actionBtn, { flex: 1 }, (!wholeCountry || level >= 5) && { opacity: 0.45 }]}>
                      <LinearGradient colors={['#34D399', '#059669']} style={styles.actionFill}>
                        <T style={styles.actionText} maxFontSizeMultiplier={F}>
                          {level >= 4 ? t('party.biz.buildHotel') : t('party.biz.buildHouse')}
                        </T>
                      </LinearGradient>
                    </Pressable>
                    <Pressable disabled={busy || level <= 0} onPress={() => onBuild(false)} style={[styles.actionBtn, styles.lightBtn, { flex: 1 }, level <= 0 && { opacity: 0.45 }]}>
                      <T style={styles.lightText} maxFontSizeMultiplier={F}>
                        {t('party.biz.sellHouse')}
                      </T>
                    </Pressable>
                  </View>
                ) : null}
                {!wholeCountry && tl.k === 'city' ? (
                  <T style={styles.hint} maxFontSizeMultiplier={F}>
                    {t('party.biz.needWhole')}
                  </T>
                ) : null}
                <Pressable disabled={busy} onPress={() => onMortgage(!mortgaged)} style={[styles.actionBtn, styles.lightBtn]}>
                  <T style={styles.lightText} maxFontSizeMultiplier={F}>
                    {mortgaged ? t('party.biz.unmortgage', { amount: money(Math.ceil(price * 0.55)) }) : t('party.biz.mortgage', { amount: money(price / 2) })}
                  </T>
                </Pressable>
              </View>
            ) : null}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Make an offer: my side on the left, theirs on the right — pick places and cash on each. */
function TradeSheet({
  to,
  onClose,
  me,
  myName,
  theirName,
  myColor,
  theirColor,
  owner,
  level,
  myCash,
  theirCash,
  tileName,
  map,
  onSend,
}: {
  to: string | null;
  onClose: () => void;
  me: string;
  myName: string;
  theirName: string;
  myColor: string;
  theirColor: string;
  owner: Record<string, string>;
  level: Record<string, number>;
  myCash: number;
  theirCash: number;
  tileName: (i: number) => string;
  map: BizMap;
  onSend: (give: number[], giveCash: number, get: number[], getCash: number) => void;
}) {
  const { t } = useTranslation();
  const [give, setGive] = useState<number[]>([]);
  const [get, setGet] = useState<number[]>([]);
  const [giveCash, setGiveCash] = useState(0);
  const [getCash, setGetCash] = useState(0);
  useEffect(() => {
    setGive([]);
    setGet([]);
    setGiveCash(0);
    setGetCash(0);
  }, [to]);
  if (!to) return null;
  const tradable = (who: string) => Object.keys(owner).filter((k) => owner[k] === who && !(level[k] > 0)).map(Number).sort((a, b) => a - b);
  const toggle = (list: number[], set: (v: number[]) => void, i: number) => set(list.includes(i) ? list.filter((x) => x !== i) : [...list, i]);
  const cashRow = (value: number, set: (v: number) => void, max: number, color: string) => (
    <View style={[styles.cashRow, { borderColor: color }]}>
      <Pressable onPress={() => set(Math.max(0, value - 50))} style={styles.stepBtn}>
        <Ionicons name="remove" size={16} color="#fff" />
      </Pressable>
      <T style={styles.cashVal} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
        💰 {money(value)}
      </T>
      <Pressable onPress={() => set(Math.min(Math.max(0, max), value + 50))} style={styles.stepBtn}>
        <Ionicons name="add" size={16} color="#fff" />
      </Pressable>
    </View>
  );
  const column = (title: string, color: string, list: number[], picked: number[], set: (v: number[]) => void, cashValue: number, setCash: (v: number) => void, max: number) => (
    <View style={[styles.side, { borderColor: color, flex: 1 }]}>
      <View style={[styles.sideHead, { backgroundColor: color }]}>
        <T style={styles.sideTitle} numberOfLines={1} maxFontSizeMultiplier={F}>
          {title}
        </T>
      </View>
      <View style={{ padding: 6, gap: 5 }}>
        {cashRow(cashValue, setCash, max, color)}
        {list.length ? (
          list.map((i) => <PlaceCard key={i} i={i} name={tileName(i)} map={map} on={picked.includes(i)} onPress={() => toggle(picked, set, i)} />)
        ) : (
          <T style={[styles.nothing, { color: 'rgba(255,255,255,0.6)' }]} maxFontSizeMultiplier={F}>
            {t('party.biz.noPlaces')}
          </T>
        )}
      </View>
    </View>
  );
  const empty = !give.length && !get.length && !giveCash && !getCash;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.sheetBack} onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <LinearGradient colors={['#1E1B4B', '#312E81']} style={styles.tradeCard}>
            <View style={styles.playerHead}>
              <T style={[styles.sheetTitleLight, { flex: 1 }]} maxFontSizeMultiplier={F}>
                🤝 {t('party.biz.tradeWith', { name: theirName })}
              </T>
              <Pressable onPress={onClose} hitSlop={8}>
                <Ionicons name="close" size={22} color="#fff" />
              </Pressable>
            </View>
            <T style={styles.tradeHelp} maxFontSizeMultiplier={F}>
              {t('party.biz.tradeHelp')}
            </T>
            <ScrollView style={{ maxHeight: 400 }}>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
                {column(`${myName} ${t('party.biz.give')}`, myColor, tradable(me), give, setGive, giveCash, setGiveCash, myCash)}
                {column(`${theirName} ${t('party.biz.give')}`, theirColor, tradable(to), get, setGet, getCash, setGetCash, theirCash)}
              </View>
            </ScrollView>
            <Pressable disabled={empty} onPress={() => onSend(give, giveCash, get, getCash)} style={[styles.actionBtn, { marginTop: 10 }, empty && { opacity: 0.5 }]}>
              <LinearGradient colors={['#FDE68A', '#F59E0B']} style={styles.actionFill}>
                <Ionicons name="paper-plane" size={18} color="#1E1B4B" />
                <T style={[styles.actionText, { color: '#1E1B4B' }]} maxFontSizeMultiplier={F}>
                  {t('party.biz.sendOffer')}
                </T>
              </LinearGradient>
            </Pressable>
          </LinearGradient>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  roundPill: { paddingHorizontal: 10, height: 30, borderRadius: 15, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.4)' },
  roundText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#FDE68A' },
  turnPill: { flex: 1, height: 30, borderRadius: 15, justifyContent: 'center', paddingHorizontal: 12 },
  turnText: { fontFamily: fonts.display, fontSize: 14, lineHeight: 19 },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.5)' },
  timerText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff' },
  board: { alignSelf: 'center', borderRadius: 14, overflow: 'hidden', borderWidth: 1.5, borderColor: '#F0ABFC', marginHorizontal: -spacing.lg + 4 },
  ownerEdge: { position: 'absolute', zIndex: 1 },
  pickWrap: { marginTop: spacing.lg, padding: spacing.md, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(240,171,252,0.35)' },
  pickTitle: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: '#fff', marginBottom: 10 },
  pickGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  pickItem: { width: '16%', alignItems: 'center' },
  pickCoin: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  pickCoinOn: { borderColor: '#FFF7D6', borderWidth: 3 },
  pickName: { fontFamily: fonts.semibold, fontSize: 10, lineHeight: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2, maxWidth: 56 },
  glow: { position: 'absolute', alignSelf: 'center', top: '18%', width: '78%', aspectRatio: 1, borderRadius: 999, backgroundColor: '#F0ABFC', opacity: 0.16 },
  mapSub: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: '#F0ABFC', marginTop: -6 },
  coinInner: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  tile: { position: 'absolute', overflow: 'visible', borderWidth: 0.6, borderColor: 'rgba(15,12,41,0.9)' },
  corner: { alignItems: 'center', justifyContent: 'center', padding: 3 },
  cornerTitle: { fontFamily: fonts.bold, color: '#fff', textAlign: 'center' },
  cornerSub: { fontFamily: fonts.semibold, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  band: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  price: { fontFamily: fonts.bold, color: '#E2E8F0' },
  tileName: { fontFamily: fonts.semibold, color: '#F1F5F9', textAlign: 'center' },
  flag: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#1C1840', zIndex: 2 },
  centre: { position: 'absolute', alignItems: 'center', justifyContent: 'space-around', paddingVertical: 8 },
  mapTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#22D3EE', letterSpacing: 2 },
  diceRow: { flexDirection: 'row', gap: 16 },
  die: { borderWidth: 1, borderColor: '#94A3B8', shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 6, shadowOffset: { width: 2, height: 4 }, elevation: 8 },
  logBox: { width: '96%', gap: 2 },
  logLine: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15, color: '#E2E8F0', textAlign: 'center' },
  token: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 3, elevation: 6 },
  bars: { position: 'absolute', left: 0, top: 0, borderWidth: 2, borderColor: '#94A3B8', borderStyle: 'dashed', backgroundColor: 'rgba(15,23,42,0.35)' },
  actionBar: { marginTop: 12, padding: 10, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(167,139,250,0.4)' },
  actionBtn: { height: 50, borderRadius: 25, overflow: 'hidden', justifyContent: 'center' },
  actionFill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14 },
  actionText: { fontFamily: fonts.bold, fontSize: 15.5, lineHeight: 20, color: '#fff' },
  actionGhost: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', alignItems: 'center', paddingHorizontal: 16 },
  actionGhostText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff', textAlign: 'center' },
  buyAsk: { fontFamily: fonts.semibold, fontSize: 13.5, lineHeight: 18, color: '#fff', textAlign: 'center' },
  watchBar: { marginTop: 12, padding: 12, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center' },
  watchText: { fontFamily: fonts.semibold, fontSize: 13.5, lineHeight: 18, color: '#E2E8F0', textAlign: 'center' },
  tradeBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, padding: 10, borderRadius: 14, backgroundColor: 'rgba(245,158,11,0.18)', borderWidth: 1, borderColor: '#F59E0B' },
  tradeText: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, color: '#fff' },
  tradeCancel: { paddingHorizontal: 12, height: 32, borderRadius: 16, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  players: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  pChip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 6, paddingRight: 12, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 2, borderColor: 'transparent', minWidth: '46%' },
  pName: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.8)' },
  pCash: { fontFamily: fonts.display, fontSize: 16, lineHeight: 21, color: '#fff' },
  delta: { position: 'absolute', right: 8, top: -6 },
  deltaText: { fontFamily: fonts.display, fontSize: 16, lineHeight: 20, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 },
  sheetBack: { flex: 1, backgroundColor: 'rgba(5,3,20,0.7)', justifyContent: 'center', padding: spacing.md },
  sheetTitleLight: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#fff' },
  playerCard: { borderRadius: 22, padding: spacing.md, borderWidth: 1.5, borderColor: 'rgba(167,139,250,0.6)' },
  playerHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  ring: { borderWidth: 3, borderRadius: 30, padding: 2 },
  playerSub: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: '#C4B5FD' },
  kickBtn: { marginTop: 8, borderWidth: 1.5, borderColor: '#F87171', alignItems: 'center', backgroundColor: 'rgba(127,29,29,0.35)' },
  kickText: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 18, color: '#FCA5A5' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 8, paddingLeft: 12, borderRadius: 10, borderWidth: 1.5, backgroundColor: 'rgba(255,255,255,0.95)', overflow: 'hidden' },
  placeStripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  placeName: { flex: 1, fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 16, color: '#0F172A' },
  side: { borderRadius: 14, borderWidth: 2, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.06)' },
  sideHead: { paddingVertical: 6, paddingHorizontal: 8, alignItems: 'center' },
  sideTitle: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#1E1B4B' },
  sides: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', marginVertical: 12 },
  swapIcon: { alignSelf: 'center', width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FDE68A' },
  cashCard: { padding: 8, borderRadius: 10, backgroundColor: 'rgba(253,230,138,0.2)', borderWidth: 1, borderColor: '#FDE68A' },
  cashText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FDE68A' },
  nothing: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: '#94A3B8', textAlign: 'center', paddingVertical: 6 },
  offerCard: { borderRadius: 22, padding: spacing.md, borderWidth: 1.5, borderColor: 'rgba(167,139,250,0.6)' },
  tradeCard: { borderRadius: 22, padding: spacing.md, borderWidth: 1.5, borderColor: 'rgba(167,139,250,0.6)' },
  tradeHelp: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: '#C4B5FD', marginBottom: 8 },
  cashRow: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 12, borderWidth: 1.5, padding: 4 },
  stepBtn: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  cashVal: { flex: 1, fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FDE68A', textAlign: 'center' },
  tileCard: { borderRadius: 22, overflow: 'hidden', backgroundColor: '#fff' },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: spacing.md },
  tileFlag: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  tileTitle: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: '#fff' },
  tileSub: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.9)' },
  ownerPill: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14, borderWidth: 1.5 },
  ownerDot: { width: 10, height: 10, borderRadius: 5 },
  ownerLine: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#0F172A' },
  rentRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3, paddingHorizontal: 8, borderRadius: 8 },
  rentOn: { backgroundColor: '#EDE9FE' },
  rentLabel: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: '#334155' },
  rentVal: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#0F172A' },
  houseCost: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: '#475569' },
  hint: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: '#B45309', textAlign: 'center' },
  lightBtn: { borderWidth: 1.5, borderColor: '#CBD5E1', alignItems: 'center', backgroundColor: '#F8FAFC' },
  lightText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#334155' },
  cardWrap: { position: 'absolute', left: 0, right: 0, top: '22%', alignItems: 'center' },
  cardPop: { width: 260, padding: 18, borderRadius: 20, alignItems: 'center', gap: 4, borderWidth: 2.5, borderColor: '#fff' },
  cardKind: { fontFamily: fonts.bold, fontSize: 11.5, lineHeight: 15, color: 'rgba(255,255,255,0.9)', letterSpacing: 1 },
  cardText: { fontFamily: fonts.display, fontSize: 17, lineHeight: 23, color: '#fff', textAlign: 'center' },
});

/** The lobby: every player picks a coin token (each one once); it walks the board for them. */
export function BizTokenPicker({ state, onPick }: { state: PartyState; onPick: (token: string) => void }) {
  const { t } = useTranslation();
  const me = state.me.userId;
  const tokens = state.game.options.tokens ?? {};
  const mine = tokens[me];
  const takenBy = (id: string) => Object.keys(tokens).find((u) => tokens[u] === id && u !== me);
  const nameOf = (u?: string) => state.players.find((p) => p.userId === u)?.name.split(' ')[0] ?? '';
  return (
    <View style={styles.pickWrap}>
      <T style={styles.pickTitle} maxFontSizeMultiplier={F}>
        🪙 {t('party.biz.pickToken')}
      </T>
      <View style={styles.pickGrid}>
        {BIZ_TOKENS.map((tk) => {
          const other = takenBy(tk.id);
          const on = mine === tk.id;
          return (
            <Pressable key={tk.id} disabled={!!other} onPress={() => onPick(tk.id)} style={({ pressed }) => [styles.pickItem, pressed && { transform: [{ scale: 0.92 }] }]}>
              <LinearGradient colors={on ? ['#FDE68A', '#F59E0B'] : ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.06)']} style={[styles.pickCoin, on && styles.pickCoinOn, other ? { opacity: 0.35 } : null]}>
                <T style={{ fontSize: 24, lineHeight: 30 }} maxFontSizeMultiplier={F}>
                  {tk.icon}
                </T>
              </LinearGradient>
              <T style={styles.pickName} numberOfLines={1} maxFontSizeMultiplier={F}>
                {on ? t('party.you') : other ? nameOf(other) : ''}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

