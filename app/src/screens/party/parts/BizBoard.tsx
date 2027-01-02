import React, { useEffect, useMemo, useRef, useState } from 'react';
import { heroGradient } from '@/theme/colors';
import { Animated, Easing, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View , Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { BIZ_BOARD, BIZ_COLORS, bizNice, BIZ_MAPS, BIZ_TILES, bizCell, bizColors, bizGroupTiles, bizMapOf, bizRent, bizTileGroup, bizTileName, type BizMap, type BizMapId } from '@/game/engine/biz';
import type { BizLogEntry, PartyPlayer, PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { showToast } from '@/state/toastStore';
import { ConfirmModal } from '@/components/ConfirmModal';
import { LeaveRoomButton } from '@/components/LeaveRoomButton';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { ShineSweep } from './Premium';
import Svg, { Circle as SCircle, Defs as SDefs, LinearGradient as SLinear, Path as SPath, RadialGradient as SRadial, Rect as SRect, Stop as SStop, SvgXml } from 'react-native-svg';
import { BizHouses, HouseIcon, HotelIcon } from './BizHouses';
import { bizLook, inkOn, type BizLook } from './bizLooks';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { DIE_BOX, ULTRA_DICE } from '@/theme/ultraPieces';

const money = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const F = FIXED_SHAPE_SCALE;
/** The dark gap between two squares, so each square's edges are clear. */
const GAP = 2;
type Rect = { x: number; y: number; w: number; h: number; side: 'top' | 'right' | 'bottom' | 'left' | 'corner' };

/** The board's geometry: corners are big squares, the 9 tiles between them narrow. */
const BORDER = 1.5;

function useGeometry(width: number) {
  return useMemo(() => {
    // Squares fill the space inside the 1.5 px frame exactly (the frame used to clip 3 px off).
    const size = Math.min(width - 9, 557);
    // Squares a little deeper (owner, 2026-12-27: names ran into the flag): depth 2 tiles, corners the same.
    const u = size / 13; // a side tile's width
    const c = u * 2; // a corner (and a side tile's depth)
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
function Die({ n, size, spin, delay = 0, look }: { n: number; size: number; spin: Animated.Value; delay?: number; look?: BizLook | null }) {
  const pips: Record<number, [number, number][]> = {
    1: [[0.5, 0.5]],
    2: [[0.28, 0.28], [0.72, 0.72]],
    3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
    6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
  };
    // Both dice rest straight (owner, 2026-12-23); they turn only while rolling.
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${delay > 0 ? -720 : 720}deg`] });
  return (
    <Animated.View
      style={{
        transform: [{ translateY: spin.interpolate({ inputRange: [0, 0.4, 0.7, 1], outputRange: [0, -size * 0.6, 0, 0] }) }, { rotate: rot }, { scale: spin.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 1.15, 1] }) }],
      }}
    >
      {look?.ultra ? (
        // Ultra packs: the approved die picture (shadow included), same as on the Home Run board.
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Image source={ULTRA_DICE[look.ultra.u][(n >= 1 && n <= 6 ? n : 1) - 1]} resizeMode="contain" resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', width: size * DIE_BOX, height: size * DIE_BOX }} />
        </View>
      ) : (
      <View style={[styles.die, { width: size, height: size, borderRadius: size * 0.2 }, look && { borderColor: look.ultra ? ULTRA_ART[look.ultra.u].rushRim : look.dieEdge }]}>
        <LinearGradient colors={look?.ultra ? ['#2E0D1A', '#12050A'] : look ? [look.die, look.die] : ['#FFFFFF', '#F1E4FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {/* Ultra packs: the approved dice — dark face, the pack symbol as pips. */}
        {look?.ultra ? (pips[n] ?? []).map(([x, y], i) => (
          <Image key={i} source={ULTRA_ART[look.ultra!.u].strike} resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', left: x * size - size * 0.11 - 2, top: y * size - size * 0.11 - 2, width: size * 0.22, height: size * 0.22 }} />
        )) : (pips[n] ?? []).map(([x, y], i) => (
          <View key={i} style={{ position: 'absolute', left: x * size - size * 0.085 - 2, top: y * size - size * 0.085 - 2, width: size * 0.17, height: size * 0.17, borderRadius: size, backgroundColor: look?.pip ?? '#0F172A' }} />
        ))}
      </View>
      )}
    </Animated.View>
  );
}

/** A premium look's drawing in the middle of the board (stretched to fill it, behind the dice). */
const CentreArt = React.memo(function CentreArt({ look }: { look: BizLook }) {
  if (look.centreImg != null)
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]}>
        <Image resizeMethod="scale" fadeDuration={0} source={look.centreImg} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      </View>
    );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <SvgXml xml={`<svg viewBox="16 16 118 118" preserveAspectRatio="xMidYMid slice">${look.centreArt}</svg>`} width="100%" height="100%" />
    </View>
  );
});

/** The square I stand on: a pulsing ring + light in my colour (owner: "easily understand I am in that box"). */
function MySquare({ r, color, radius }: { r: Rect; color: string; radius: number }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, zIndex: 1 }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: color, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.05, 0.16] }) }]} />
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 1.5, borderColor: color, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.95] }) }]} />
    </View>
  );
}

/** A player's token: a round glossy face in their colour — two eyes and a smile. */
export function Token({ color, size, jailed }: { color: string; size: number; jailed?: boolean }) {
  return (
    <View style={{ width: size, height: size }}>
      <LinearGradient colors={['rgba(255,255,255,0.75)', color, color]} locations={[0, 0.45, 1]} start={{ x: 0.2, y: 0 }} end={{ x: 0.75, y: 1 }} style={[styles.token, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
        <View style={{ flexDirection: 'row', gap: size * 0.14, marginTop: size * 0.02 }}>
          {[0, 1].map((e) => (
            <View key={e} style={{ width: size * 0.22, height: size * 0.26, borderRadius: size, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'flex-end' }}>
              <View style={{ width: size * 0.12, height: size * 0.14, borderRadius: size, backgroundColor: '#111827', marginBottom: size * 0.02 }} />
            </View>
          ))}
        </View>
        <View style={{ width: size * 0.36, height: size * 0.16, marginTop: size * 0.05, borderBottomLeftRadius: size, borderBottomRightRadius: size, borderWidth: Math.max(1.2, size * 0.05), borderTopWidth: 0, borderColor: '#111827' }} />
      </LinearGradient>
      {jailed ? <View style={[styles.bars, { width: size, height: size, borderRadius: size / 2 }]} /> : null}
    </View>
  );
}

/** A glossy gradient action button that fills its bar exactly (owner: "not just a background colour"). */
function GlowButton({ colors, icon, label, onPress, disabled, style, shine }: { colors: readonly [string, string, ...string[]]; icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void; disabled?: boolean; style?: object; shine?: boolean }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.glowBtn, style, disabled && { opacity: 0.45 }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.glowFill}>
        <LinearGradient colors={['rgba(255,255,255,0.42)', 'rgba(255,255,255,0)']} style={styles.glowGloss} pointerEvents="none" />
        {shine && !disabled ? <ShineSweep width={360} every={2400} /> : null}
        <Ionicons name={icon} size={19} color="#fff" />
        <T style={[styles.actionText, { flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
          {label}
        </T>
      </LinearGradient>
    </Pressable>
  );
}

/**
 * The prison corner (owner, 2026-12-03: "jail should be empty, and when someone goes to jail show them
 * inside"): a stone window, dark and empty; jailed tokens stand inside it and the iron bars are drawn
 * again over them (PrisonBars, above the token layer).
 */
function PrisonBack({ w, h }: { w: number; h: number }) {
  return (
    <View style={{ width: w, height: h, borderRadius: w * 0.12, backgroundColor: '#A8A29E', padding: w * 0.07, borderWidth: 1.5, borderColor: '#E7E5E4' }}>
      <LinearGradient colors={['#0C0A09', '#292524', '#44403C']} style={{ flex: 1, borderRadius: w * 0.06 }} />
    </View>
  );
}
function PrisonBars({ r }: { r: Rect }) {
  const pad = r.w * 0.07 + 1.5;
  const bar = Math.max(2, r.w * 0.06);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: r.x + pad, top: r.y + pad, width: r.w - pad * 2, height: r.h - pad * 2, zIndex: 4, borderRadius: r.w * 0.06, overflow: 'hidden' }}>
      <View style={[StyleSheet.absoluteFill, { flexDirection: 'row', justifyContent: 'space-evenly' }]}>
        {[0, 1, 2, 3].map((k) => (
          <LinearGradient key={k} colors={['#F5F5F4', '#78716C', '#E7E5E4']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: bar, height: '100%' }} />
        ))}
      </View>
      <LinearGradient colors={['#F5F5F4', '#78716C']} style={{ position: 'absolute', left: 0, right: 0, top: '28%', height: bar }} />
    </View>
  );
}

/**
 * The free board's corner dressing (owner, 2026-12-27: "start, jail, vacation, go to jail more attractive"):
 * soft light rays from the middle, a glow, a gloss on the top half, a fine white inner edge and a theme
 * touch per corner (gold chevrons on START, a setting sun on Vacation, police stripes on Go to jail,
 * stone bricks round the prison window).
 */
function CornerFx({ w, h, kind }: { w: number; h: number; kind: 'start' | 'jail' | 'vacation' | 'gojail' }) {
  const id = `cfx_${kind}`;
  const cx = w / 2;
  const cy = kind === 'jail' ? h * 0.42 : h * 0.4;
  const R = Math.max(w, h);
  const rays: string[] = [];
  for (let k = 0; k < 12; k++) {
    const a0 = (k / 12) * Math.PI * 2;
    const a1 = a0 + Math.PI / 24;
    rays.push(`M${cx} ${cy}L${cx + Math.cos(a0) * R} ${cy + Math.sin(a0) * R}L${cx + Math.cos(a1) * R} ${cy + Math.sin(a1) * R}Z`);
  }
  const bricks: React.ReactNode[] = [];
  if (kind === 'jail') {
    const bh = h / 7;
    for (let r = 0; r < 7; r++) {
      bricks.push(<SRect key={`h${r}`} x={0} y={r * bh} width={w} height={0.6} fill="#FFFFFF" opacity={0.1} />);
      for (let c = 0; c < 4; c++) bricks.push(<SRect key={`v${r}${c}`} x={((c + (r % 2 ? 0.5 : 0)) * w) / 4} y={r * bh} width={0.6} height={bh} fill="#FFFFFF" opacity={0.1} />);
    }
  }
  return (
    <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
      <SDefs>
        <SRadial id={`${id}g`} cx={cx} cy={cy} r={R * 0.62} gradientUnits="userSpaceOnUse">
          <SStop offset="0" stopColor="#FFFFFF" stopOpacity={kind === 'jail' ? 0.18 : 0.34} />
          <SStop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </SRadial>
        <SLinear id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <SStop offset="0" stopColor="#FFFFFF" stopOpacity={0.28} />
          <SStop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </SLinear>
      </SDefs>
      {kind === 'jail' ? bricks : <SPath d={rays.join('')} fill="#FFFFFF" opacity={0.12} />}
      {kind === 'vacation' ? <SCircle cx={w * 0.78} cy={h * 0.2} r={w * 0.13} fill="#FEF3C7" opacity={0.55} /> : null}
      {kind === 'vacation' ? <SPath d={`M0 ${h * 0.86}Q${w * 0.25} ${h * 0.8} ${w * 0.5} ${h * 0.86}T${w} ${h * 0.86}V${h}H0Z`} fill="#7C2D12" opacity={0.35} /> : null}
      {kind === 'gojail'
        ? [0, 1, 2, 3, 4].map((k) => <SPath key={k} d={`M${k * w * 0.26 - w * 0.1} ${h}L${k * w * 0.26 + w * 0.06} ${h * 0.88}L${k * w * 0.26 + w * 0.16} ${h * 0.88}L${k * w * 0.26} ${h}Z`} fill={k % 2 ? '#FFFFFF' : '#EF4444'} opacity={0.5} />)
        : null}
      {kind === 'start'
        ? [0, 1, 2].map((k) => <SPath key={k} d={`M${w * (0.1 + k * 0.1)} ${h * 0.9}l${w * 0.06} -${h * 0.05}l-${w * 0.06} -${h * 0.05}`} stroke="#FDE68A" strokeWidth={1.4} fill="none" opacity={0.75} />)
        : null}
      <SRect x={0} y={0} width={w} height={h} fill={`url(#${id}g)`} />
      <SRect x={0} y={0} width={w} height={h * 0.48} fill={`url(#${id}s)`} />
      <SRect x={1.5} y={1.5} width={w - 3} height={h - 3} rx={Math.min(w, h) * 0.12} fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={0.8} />
    </Svg>
  );
}

/** A gold-rimmed round medallion for a corner's picture. */
function CornerMedal({ d, inner, children }: { d: number; inner: [string, string]; children: React.ReactNode }) {
  return (
    <LinearGradient colors={['#FFF1A8', '#F5B700', '#B45309', '#FDE68A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: d, height: d, borderRadius: d / 2, padding: Math.max(1.5, d * 0.07), shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 3, elevation: 3 }}>
      <LinearGradient colors={inner} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ flex: 1, borderRadius: d, alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </LinearGradient>
    </LinearGradient>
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
  onLeave,
}: {
  state: PartyState;
  seconds: number;
  busy: boolean;
  /** Leave game, drawn beside Bankrupt. */
  onLeave?: () => void;
  act: {
    roll: () => void;
    buy: (yes: boolean) => void;
    build: (tile: number, up: boolean) => void;
    mortgage: (tile: number, on: boolean) => void;
    bail: () => void;
    end: () => void;
    /** Give up: out now, at any time (first out = last place). */
    resign: () => void;
    /** A double: end this move and roll again in one tap. */
    again: () => void;
    /** Mortgage off: sell a place back to the bank for half. */
    sell: (tile: number) => void;
    trade: (to: string, give: number[], giveCash: number, get: number[], getCash: number) => Promise<boolean>;
    reply: (accept: boolean) => void;
    kick: (target: string) => void;
    bid: (amount: number) => void;
  };
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const G = useGeometry(width);
  // Name cards line up with the buttons (page padding 16 each side), not the full-width board.
  const cardsW = Math.min(width - 32, G.size);
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const map: BizMap = bizMapOf(g.options.map);
  const order = s.order ?? [];
  const players = useMemo(() => order.map((id) => state.players.find((p) => p.userId === id)).filter(Boolean) as PartyPlayer[], [order, state.players]);
  // Everyone's colour = the colour of their token (each colour once).
  const colors = useMemo(() => bizColors(order, g.options.tokens), [order, g.options.tokens]);
  const colorOf = (id?: string) => colors[id ?? ''] ?? '#94A3B8';
  const nameOf = (id?: string) => (id === me ? t('party.you') : players.find((p) => p.userId === id)?.name.split(' ')[0] ?? '');
  const owner = s.owner ?? {};
  const level = s.level ?? {};
  const mort = s.mort ?? {};
  const cash = s.cash ?? {};
  const out = s.out ?? [];
  const jail = s.jail ?? {};
  // Vacation: turns still to sit out.
  const vac = (s as { vac?: Record<string, number> }).vac ?? {};
  const misses = (s as { misses?: Record<string, number> }).misses ?? {};
  // Board look chosen at create: 'grout' = neon squares with dark gaps, 'gold' = gold lines.
  const gold = g.options.board === 'gold';
  // Squares joined on sharp lines, no rounding (owner, 2026-12-27), on every look.
  const tileGap = 0;
  const tileRad = 0;
  // Premium board look (options.look 1–16): its own squares, frame, middle and dice.
  const L = bizLook((g.options as { look?: number }).look);
  const UB = L?.ultra;
  const edge = UB ? { borderWidth: 1, borderColor: L!.line + 'B3' } : L ? { borderWidth: gold ? 0.8 : 1, borderColor: L.line } : gold ? styles.edgeGold : styles.edgeNeon;
  const inset = (r0: Rect): Rect => ({ ...r0, x: r0.x + tileGap / 2, y: r0.y + tileGap / 2, w: r0.w - tileGap, h: r0.h - tileGap });
  const auctionOn = g.options.auction !== false;
  const mortgageOn = g.options.mortgage !== false;
  const outWhy = (s as { outWhy?: Record<string, string> }).outWhy ?? {};
  const kickVotes = (s as { kick?: Record<string, string[]> }).kick ?? {};
  const pot = (s as { pot?: number }).pot ?? 0;
  // While a token is still walking (dice first, then the walk) the board keeps showing the mover's turn.
  const [walking, setWalking] = useState<string | null>(null);
  const shown = useRef<Record<string, number>>({});
  const pos = (s.pos ?? {}) as Record<string, number>;
  // A token whose new square has arrived but has not started walking yet (the walk starts in an effect,
  // after this render): counts as walking already, so Buy / Auction never flash up before the walk.
  const pendingWalk = order.find((id) => shown.current[id] !== undefined && shown.current[id] !== (pos[id] ?? 0)) ?? null;
  const moving = walking ?? pendingWalk;
  const turnShown = moving ?? s.turn;
  const myTurn = turnShown === me && g.status === 'playing' && !out.includes(me);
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
  const tokenSize = G.u * 0.5;
  const jailRect = G.rect(10);
  const cellW = G.c * 0.56;
  const cell: Rect = { ...jailRect, x: jailRect.x + (jailRect.w - cellW) / 2, y: jailRect.y + jailRect.h * 0.06, w: cellW, h: cellW * 0.86 };
  const jailed = order.filter((id) => (pos[id] ?? 0) === 10 && (jail[id] ?? 0) > 0 && !out.includes(id));
  const visiting = order.filter((id) => (pos[id] ?? 0) === 10 && !(jail[id] ?? 0) && !out.includes(id));
  const xyOf = (i: number, id: string) => {
    const r = G.rect(i);
    if (i === 10) {
      // In prison: inside the window, behind the bars. Just visiting: along the corner's lower edge.
      if ((jail[id] ?? 0) > 0) {
        const j = Math.max(0, jailed.indexOf(id));
        return { x: cell.x + (cell.w * (j + 1)) / (jailed.length + 1) - tokenSize / 2, y: cell.y + cell.h / 2 - tokenSize / 2 + 1 };
      }
      const v = Math.max(0, visiting.indexOf(id));
      return { x: r.x + (r.w * (v + 1)) / (visiting.length + 1) - tokenSize / 2, y: r.y + r.h - tokenSize - 2 };
    }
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
        setWalking(id);
        Animated.timing(a, { toValue: xyOf(to, id), duration: 500, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start(() => setWalking((w) => (w === id ? null : w)));
        continue;
      }
      setWalking(id);
      Animated.sequence([
        Animated.delay(800), // the dice land first
        ...Array.from({ length: steps }, (_, j) =>
          Animated.parallel([
            Animated.timing(a, { toValue: xyOf((from + j + 1) % BIZ_TILES, id), duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: false }),
            Animated.sequence([Animated.timing(hop, { toValue: 1, duration: 75, useNativeDriver: false }), Animated.timing(hop, { toValue: 0, duration: 75, useNativeDriver: false })]),
          ]),
        ),
      ]).start(() => setWalking((w) => (w === id ? null : w)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(pos), JSON.stringify(jail), G.u]);

  // ------------------------------------------------------------ a whole country is mine: fanfare
  const ownedSets = useRef<Set<number> | null>(null);
  useEffect(() => {
    const mine = new Set<number>();
    map.groups.forEach((_, gi) => {
      const tiles = bizGroupTiles(map, gi);
      if (tiles.length && tiles.every((j) => owner[j] === me)) mine.add(gi);
    });
    const before = ownedSets.current;
    ownedSets.current = mine;
    if (!before) return;
    const fresh = [...mine].filter((gi) => !before.has(gi));
    if (fresh.length) {
      playGameSound('bizSet');
      showToast({ variant: 'success', title: t('party.biz.wholeCountry', { country: map.groups[fresh[0]].name, flag: map.groups[fresh[0]].flag }) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(owner)]);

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
    const sound = top.t === 'buy' || (top.t as string) === 'auction' ? 'bizBuy' : top.t === 'rent' || top.t === 'start' || top.t === 'vacation' ? 'bizCoins' : top.t === 'jail' ? 'bizJail' : top.t === 'build' ? 'bizBuild' : top.t === 'trade' ? 'bizTrade' : top.t === 'card' ? 'bizCard' : null;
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
  const [card, setCard] = useState<{ d: string; c: number; u: string; to?: number; n?: number } | null>(null);
  const cardTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const cardAt = useRef((s.card as { at?: number } | undefined)?.at);
  useEffect(() => {
    const c = s.card as { d?: string; c: number; u: string; to?: number; n?: number; at: number } | undefined;
    if (!c || c.at === cardAt.current) return;
    cardAt.current = c.at;
    // after the dice and the walk to the card square
    // timers in a ref: a refetch gives s.card a new object, which must not cancel them
    cardTimers.current.forEach(clearTimeout);
    cardTimers.current = [setTimeout(() => setCard({ d: c.d ?? 's', c: c.c, u: c.u, to: c.to, n: c.n }), 1700), setTimeout(() => setCard(null), 1700 + 2500)];
  }, [s.card]);
  useEffect(() => () => cardTimers.current.forEach(clearTimeout), []);
  const cardText = (d: string, c: number, to?: number, n?: number) =>
    d === 't' ? t(`party.biz.treasure${c}`) : c === 4 ? t('party.biz.surpriseTrip', { place: tileName(to ?? 0) }) : c === 8 ? t('party.biz.surprise8', { amount: money(n ?? 0) }) : t(`party.biz.surprise${c}`);

  // ------------------------------------------------------------ sheets
  const [tile, setTile] = useState<number | null>(null);
  const [who, setWho] = useState<string | null>(null);
  const [tradeWith, setTradeWith] = useState<string | null>(null);
  // Asked first (owner, 2026-12-04): going bankrupt, mortgaging / paying back, selling to the bank.
  const [ask, setAsk] = useState<{ kind: 'broke' | 'mortgage' | 'unmortgage' | 'sell'; tile?: number } | null>(null);
  const incoming = s.trade && s.trade.to === me ? s.trade : null;
  const outgoing = s.trade && s.trade.from === me ? s.trade : null;
  // An offer can be closed and looked at later (owner, 2026-12-03); a new offer opens again.
  const offerKey = incoming ? JSON.stringify(incoming) : '';
  const [laterKey, setLaterKey] = useState('');
  const offerOpen = !!incoming && laterKey !== offerKey;
  // Out of date: a place changed hands / got houses / a mortgage, or the money is gone since it was made.
  const offerStale = (() => {
    if (!incoming) return false;
    const bad = (tl: number, who: string) => owner[tl] !== who || (level[tl] ?? 0) > 0 || !!mort[tl];
    return (
      (incoming.give ?? []).some((tl) => bad(tl, incoming.from)) ||
      (incoming.get ?? []).some((tl) => bad(tl, me)) ||
      (cash[incoming.from] ?? 0) < (incoming.giveCash ?? 0) ||
      (cash[me] ?? 0) < (incoming.getCash ?? 0) ||
      out.includes(incoming.from)
    );
  })();

  const logText = (e: BizLogEntry & { d?: string; why?: string }) => {
    const n = e.n ?? 0;
    switch (e.t as string) {
      case 'start':
        return t('party.biz.logStart', { name: nameOf(e.u), amount: money(n || 200) });
      case 'rent':
        return t('party.biz.logRent', { name: nameOf(e.u), to: nameOf(e.to), amount: money(n), place: tileName(e.tile ?? 0) });
      case 'tax':
        return t('party.biz.logTax', { name: nameOf(e.u), amount: money(n) });
      case 'vacation':
        return t('party.biz.logVacation', { name: nameOf(e.u), amount: money(n) });
      case 'card':
        return `${nameOf(e.u)}: ${cardText(e.d ?? 's', e.c ?? 0, e.tile, e.n)}`;
      case 'vacskip':
        return t('party.biz.logVacSkip', { name: nameOf(e.u), n });
      case 'sell':
        return t('party.biz.logSell', { name: nameOf(e.u), place: tileName(e.tile ?? 0), amount: money(n) });
      case 'buy':
        return t('party.biz.logBuy', { name: nameOf(e.u), place: tileName(e.tile ?? 0), amount: money(n) });
      case 'auction':
        return t('party.biz.logAuction', { name: nameOf(e.u), place: tileName(e.tile ?? 0), amount: money(n) });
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

  // ------------------------------------------------------------ ultra square (approved board look)
  // Dark square with a thin light edge; a rounded pill on the outer edge in the country's colour (the
  // owner's colour once bought, with the houses); name + price small in the middle; treasure /
  // surprise / tax / airports / companies show the pack symbol.
  const renderUltraTile = (i: number, r: Rect & { side: string }, grp: { color: string; flag: string } | null, vertical: boolean) => {
    const tl = BIZ_BOARD[i];
    const own = owner[i];
    const ownCol = own ? colorOf(own) : null;
    const lv = level[i] ?? 0;
    const across = vertical ? r.h : r.w;
    const deep = vertical ? r.w : r.h;
    // The outer strip (owner, 2026-12-23: like before): the buyer's colour across the whole edge with
    // the houses on it once bought, else the price; the flag and the name sit centred in the square.
    const bt = G.c * 0.22;
    const bandStyle =
      r.side === 'top' ? { left: 0, right: 0, top: 0, height: bt } : r.side === 'bottom' ? { left: 0, right: 0, bottom: 0, height: bt } : r.side === 'left' ? { left: 0, top: 0, bottom: 0, width: bt } : { right: 0, top: 0, bottom: 0, width: bt };
    const priceText = 'price' in tl ? `₹${tl.price}` : tl.k === 'tax' ? (tl.pct ? `${tl.pct}%` : `₹${tl.tax}`) : '';
    const sym = !grp; // specials carry the pack symbol
    const hasBand = !!ownCol || !!priceText;
    // Room at the inner edge for the half of the flag that sits on the square.
    const fr = grp ? G.u * 0.38 : 0;
    const inner = deep - (hasBand ? bt : 0) - 4 - fr;
    const ink = L!.ink;
    const inBand = (node: React.ReactNode) =>
      vertical ? (
        <View style={{ position: 'absolute', width: across, height: bt, left: (bt - across) / 2, top: (across - bt) / 2, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: r.side === 'left' ? '90deg' : '-90deg' }] }}>{node}</View>
      ) : (
        <View style={{ width: across, height: bt, alignItems: 'center', justifyContent: 'center' }}>{node}</View>
      );
    return (
      <Pressable key={i} onPress={() => (tl.k === 'city' || tl.k === 'air' || tl.k === 'util' ? setTile(i) : undefined)} style={[styles.tile, { left: r.x, top: r.y, width: r.w, height: r.h }, mort[i] && { opacity: 0.45 }]}>
        <View style={[StyleSheet.absoluteFill, { borderRadius: tileRad, overflow: 'hidden', borderWidth: 1, borderColor: L!.line + '99' }]}>
          {UB!.brush && ULTRA_ART[UB!.u]?.brush ? (
            <>
              <Image source={ULTRA_ART[UB!.u].brush!} resizeMode="cover" resizeMethod="scale" fadeDuration={0} style={[StyleSheet.absoluteFill, { width: undefined, height: undefined }]} />
              <LinearGradient colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.16)']} locations={[0, 0.45, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            </>
          ) : (
            <LinearGradient colors={[L!.tile, UB!.tile2]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
          )}
          {ownCol ? <View style={[StyleSheet.absoluteFill, { backgroundColor: ownCol + '22' }]} /> : null}
          {ownCol ? (
            <LinearGradient colors={[lighten(ownCol), ownCol, shade(ownCol)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ position: 'absolute' }, bandStyle]}>
              {lv > 0 ? inBand(<BizHouses level={lv} length={across * 0.92} thick={bt} />) : null}
            </LinearGradient>
          ) : priceText ? (
            <View style={[{ position: 'absolute', backgroundColor: L!.line + '22' }, bandStyle]}>
              {inBand(
                <T style={{ color: ink, fontFamily: fonts.bold, fontSize: bt * 0.5, lineHeight: bt * 0.64, maxWidth: across - 4 }} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
                  {priceText}
                </T>,
              )}
            </View>
          ) : null}
        </View>
        <View style={{ position: 'absolute', left: r.side === 'left' && hasBand ? bt + 2 : r.side === 'right' ? 2 + fr : 2, right: r.side === 'right' && hasBand ? bt + 2 : r.side === 'left' ? 2 + fr : 2, top: r.side === 'top' && hasBand ? bt + 2 : r.side === 'bottom' ? 2 + fr : 2, bottom: r.side === 'bottom' && hasBand ? bt + 2 : r.side === 'top' ? 2 + fr : 2, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: inner, height: across - 4, alignItems: 'center', justifyContent: 'center', gap: 1, transform: [{ rotate: vertical ? '0deg' : '-90deg' }] }}>
            {sym ? (
              <Image source={ULTRA_ART[UB!.u].strike} style={{ width: Math.min(inner, across) * 0.62, height: Math.min(inner, across) * 0.44 }} resizeMode="contain" resizeMethod="scale" />
            ) : null}
            <T style={{ color: ink, fontFamily: fonts.bold, fontSize: G.u * 0.24, lineHeight: G.u * 0.3, maxWidth: inner - 2, textAlign: 'center' }} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
              {tileName(i)}
            </T>
          </View>
        </View>
        {mort[i] ? <Ionicons name="lock-closed" size={G.u * 0.3} color="#F87171" style={{ position: 'absolute', right: 2, bottom: 2 }} /> : null}
      </Pressable>
    );
  };

  // ------------------------------------------------------------ one tile
  const renderTile = (i: number) => {
    const tl = BIZ_BOARD[i];
    const r = inset(G.rect(i));
    const rad = tileRad;
    const own = owner[i];
    const gi = bizTileGroup(map, i);
    const grp = gi >= 0 ? map.groups[gi] : null;
    const band = G.c * 0.22;
    const vertical = r.side === 'left' || r.side === 'right';
    if (r.side === 'corner' && i === 10) {
      return (
        <LinearGradient key={i} colors={UB ? [lighten(UB.corners[1]), UB.corners[1], shade(UB.corners[1])] : ['#64748B', '#334155', '#0F172A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.tile, edge, { left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: rad, overflow: 'hidden' }]}>
          {UB ? null : <CornerFx w={r.w} h={r.h} kind="jail" />}
          <View style={{ position: 'absolute', left: cell.x - r.x, top: cell.y - r.y }}>
            <PrisonBack w={cell.w} h={cell.h} />
          </View>
          <T style={[styles.cornerTitle, { position: 'absolute', left: 2, right: 2, top: cell.y - r.y + cell.h + 1, fontSize: G.c * 0.13, lineHeight: G.c * 0.17 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
            {t('party.biz.jail')}
          </T>
        </LinearGradient>
      );
    }
    if (r.side === 'corner') {
      const look: { colors: readonly [string, string, ...string[]]; art: React.ReactNode; title: string; sub: string } =
        i === 0
          ? {
              colors: ['#34D399', '#059669', '#064E3B'],
              art: <CornerMedal d={G.c * 0.42} inner={['#10B981', '#065F46']}><Ionicons name="play-forward" size={G.c * 0.2} color="#FFFFFF" /></CornerMedal>,
              title: t('party.biz.start'),
              sub: '+₹200 · ₹300',
            }
          : i === 10
            ? { colors: ['#57534E', '#292524', '#1C1917'], art: null, title: '', sub: '' }
            : i === 20
              ? {
                  colors: ['#FCD34D', '#F97316', '#BE185D'], // sunset (owner, 2026-12-27: the sea-to-brown looked off)
                  art: <CornerMedal d={G.c * 0.42} inner={['#FDBA74', '#C2410C']}><T style={{ fontSize: G.c * 0.22, lineHeight: G.c * 0.28 }} maxFontSizeMultiplier={F}>🏝️</T></CornerMedal>,
                  title: t('party.biz.vacation'),
                  sub: pot ? money(pot) : g.options.vacationCash === false ? '' : '₹0',
                }
              : { colors: ['#60A5FA', '#1D4ED8', '#172554'], art: <CornerMedal d={G.c * 0.42} inner={['#EF4444', '#7F1D1D']}><T style={{ fontSize: G.c * 0.22, lineHeight: G.c * 0.28 }} maxFontSizeMultiplier={F}>👮</T></CornerMedal>, title: t('party.biz.gojail'), sub: '' };
      const uc = UB ? UB.corners[i === 0 ? 0 : i === 20 ? 2 : 3] : null;
      return (
        <LinearGradient key={i} colors={uc ? [lighten(uc), uc, shade(uc)] : look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.tile, styles.corner, edge, { left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: rad, overflow: 'hidden' }]}>
          {UB ? null : <CornerFx w={r.w} h={r.h} kind={i === 0 ? 'start' : i === 20 ? 'vacation' : 'gojail'} />}
          {UB ? <Image source={ULTRA_ART[UB.u].strike} style={{ width: r.w * 0.5, height: r.w * 0.36 }} tintColor="#FFFFFF" resizeMode="contain" resizeMethod="scale" /> : look.art}
          <T style={[styles.cornerTitle, { fontSize: G.c * 0.15, lineHeight: G.c * 0.19, marginTop: UB ? 0 : 1 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
            {look.title}
          </T>
          {look.sub ? (
            <View style={styles.cornerPill}>
              <T style={[styles.cornerSub, { fontSize: G.c * 0.12, lineHeight: G.c * 0.16 }, i === 0 || (i === 20 && !!pot) ? { color: '#FDE68A' } : null]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
                {look.sub}
              </T>
            </View>
          ) : null}
        </LinearGradient>
      );
    }
    if (UB) return renderUltraTile(i, r, grp, vertical);
    // The strip on the outer edge: the owner's colour (only once someone buys it), else the price.
    const bandStyle =
      r.side === 'top' ? { left: 0, right: 0, top: 0, height: band } : r.side === 'bottom' ? { left: 0, right: 0, bottom: 0, height: band } : r.side === 'left' ? { left: 0, top: 0, bottom: 0, width: band } : { right: 0, top: 0, bottom: 0, width: band };
    const priceText = 'price' in tl ? `₹${tl.price}` : tl.k === 'tax' ? (tl.pct ? `${tl.pct}%` : `₹${tl.tax}`) : '';
    const lv = level[i] ?? 0;
    const across = vertical ? r.h : r.w; // the tile's short side
    const bandIn = own || priceText ? band : 0; // squares without a strip use their whole depth
    const along = (vertical ? r.w : r.h) - bandIn; // from the strip to the inner edge
    // Text in the strip runs along the short side; on the side columns it is turned a quarter in a box
    // centred on the strip (it used to sit off-centre).
    const inBand = (node: React.ReactNode) =>
      vertical ? (
        <View style={{ position: 'absolute', width: across, height: band, left: (band - across) / 2, top: (across - band) / 2, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: r.side === 'left' ? '90deg' : '-90deg' }] }}>{node}</View>
      ) : (
        node
      );
    // Name + icon run along the tile's depth on ONE line: across on the side columns, turned on the
    // top / bottom rows; the inner end is kept for the flag / icon.
    const turned = !vertical;
    const rowDir = r.side === 'right' || r.side === 'top' ? 'row-reverse' : 'row';
    const flagRoom = grp ? G.u * 0.38 : 0; // the half of the flag that sits on the square
    const icon = tileIcon(i);
    const ownCol = own ? colorOf(own) : null;
    return (
      <Pressable key={i} onPress={() => (tl.k === 'city' || tl.k === 'air' || tl.k === 'util' ? setTile(i) : undefined)} style={[styles.tile, { left: r.x, top: r.y, width: r.w, height: r.h }, mort[i] && { opacity: 0.45 }]}>
        <View style={[StyleSheet.absoluteFill, edge, { borderRadius: rad, overflow: 'hidden' }]}>
        <LinearGradient colors={ownCol ? [ownCol + '30', L ? L.tile : '#120624'] : L ? (grp ? [L.tile, L.tile] : [L.special, L.special]) : ['#120624', '#05010F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {ownCol ? (
          <LinearGradient colors={[lighten(ownCol), ownCol, shade(ownCol)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.band, bandStyle]}>
            {lv > 0
              ? inBand(
                  <View style={{ width: across, height: band, alignItems: 'center', justifyContent: 'center' }}>
                    <BizHouses level={lv} length={across} thick={band} />
                  </View>,
                )
              : null}
          </LinearGradient>
        ) : priceText ? (
          <View style={[styles.band, styles.bandFree, L && { backgroundColor: L.line + '30' }, UB && { backgroundColor: L!.line + '22', borderColor: L!.line + '66', borderWidth: 0.6, margin: 1.5, borderRadius: band }, bandStyle]}>
            {inBand(
              <T style={[styles.price, L && { color: L.ink }, { fontSize: band * 0.5, lineHeight: band * 0.64, maxWidth: across - 2 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
                {priceText}
              </T>,
            )}
          </View>
        ) : null}
        <View style={{ position: 'absolute', left: r.side === 'left' ? bandIn : 0, top: r.side === 'top' ? bandIn : 0, width: vertical ? along : across, height: vertical ? across : along, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: along, height: across, flexDirection: rowDir, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 2, transform: [{ rotate: turned ? '-90deg' : '0deg' }] }}>
            <T style={[styles.tileName, L && { color: L.ink }, { fontSize: G.u * 0.27, lineHeight: G.u * 0.34, flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
              {tileName(i)}
            </T>
            {icon ? (
              <T style={{ fontSize: G.u * (bandIn ? 0.36 : 0.46), lineHeight: G.u * (bandIn ? 0.44 : 0.56) }} maxFontSizeMultiplier={F}>
                {icon}
              </T>
            ) : null}
            {flagRoom ? <View style={{ width: flagRoom }} /> : null}
          </View>
        </View>
        </View>
        {mort[i] ? <Ionicons name="lock-closed" size={G.u * 0.3} color="#F87171" style={{ position: 'absolute', right: 2, bottom: 2 }} /> : null}
      </Pressable>
    );
  };

  return (
    <View>
      {/* Round · timer (whose turn shows in the middle of the board) */}
      <View style={styles.topRow}>
        {/* No round limit (owner, 2026-12-04): play till one is left — the pill shows only for old limited games */}
        {s.maxRounds ? (
          <View style={styles.roundPill}>
            <T style={styles.roundText} maxFontSizeMultiplier={F}>
              {rounds}
            </T>
          </View>
        ) : (
          <View />
        )}
        {/* The clock is only in the header now (owner, 2026-12-29: it showed twice). */}
      </View>

      {/* The board */}
      <View nativeID="boardShot" style={[styles.board, { width: G.size + BORDER * 2, height: G.size + BORDER * 2, borderRadius: gold ? 3 : tileRad + 2.5, borderColor: L ? L.edge : gold ? '#D4A017' : '#F0ABFC' }, L && { shadowColor: L.edge }]}>
        <LinearGradient colors={L ? [L.bg, L.bg] : ['#05010F', '#1A0533']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {Array.from({ length: BIZ_TILES }, (_, i) => renderTile(i))}

        {/* The middle: map, dice, the latest moves */}
        <View style={[styles.centre, { left: G.c + 6, top: G.c + 6, width: G.size - 2 * G.c - 12, height: G.size - 2 * G.c - 12 }, L && { backgroundColor: L.centre, borderRadius: 8, overflow: 'hidden' }, UB && { left: G.c + 2, top: G.c + 2, width: G.size - 2 * G.c - 4, height: G.size - 2 * G.c - 4, justifyContent: 'flex-end', paddingBottom: 6, gap: 4 }]}>
          {L ? <CentreArt look={L} /> : <View pointerEvents="none" style={styles.glow} />}
          {/* Ultra packs: the approved middle (title + emblem) fills the whole centre in HD; dice, turn and
              the last moves sit in its lower part. */}
          {UB ? null : (
            <>
              <T style={[styles.mapTitle, L && { color: L.title, textShadowColor: L.titleEdge, textShadowRadius: 3 }]} maxFontSizeMultiplier={F}>
                {t('party.biz.title').toUpperCase()}
              </T>
              <T style={[styles.mapSub, L && { color: inkOn(L.centre) }]} maxFontSizeMultiplier={F}>
                {t(`party.biz.map_${g.options.map ?? 'world'}`)}
              </T>
            </>
          )}
          <View style={styles.diceRow}>
            <Die n={dice[0] || 1} size={G.u * 1.25} spin={spin} look={L} />
            <Die n={dice[1] || 1} size={G.u * 1.25} spin={spin} delay={1} look={L} />
          </View>
          {g.status === 'playing' && turnShown ? (
            <View style={[styles.turnLine, { borderColor: colorOf(turnShown) }]}>
              <Token color={colorOf(turnShown)} size={G.u * 0.5} />
              <T style={[styles.turnLineText, myTurn && { color: '#FDE68A' }]} numberOfLines={1} maxFontSizeMultiplier={F}>
                {myTurn ? t('party.board.yourTurn') : t('party.board.theirTurn', { name: nameOf(turnShown) })}
              </T>
            </View>
          ) : null}
          <View style={[styles.logBox, UB && { backgroundColor: "rgba(0,0,0,0.42)", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3 }]}>
            {log.slice(0, UB ? 2 : 4).map((e, i) => (
              <T key={i} style={[styles.logLine, L && { color: inkOn(L.centre) }, UB && { color: '#FFFFFF', textShadowColor: '#000', textShadowRadius: 3 }, { opacity: 1 - i * 0.18 }]} numberOfLines={1} maxFontSizeMultiplier={F}>
                <T style={{ color: colorOf(e.u), fontFamily: fonts.bold }}>●</T> {logText(e as BizLogEntry)}
              </T>
            ))}
          </View>
        </View>

        {/* Flags (owner, 2026-12-27): on each city's inner edge, half on the square, half over the middle */}
        {Array.from({ length: BIZ_TILES }, (_, i) => {
          const gi = bizTileGroup(map, i);
          if (gi < 0) return null;
          const r = inset(G.rect(i));
          const d = G.u * 0.66;
          const at = r.side === 'top' ? { left: r.x + r.w / 2 - d / 2, top: r.y + r.h - d / 2 } : r.side === 'bottom' ? { left: r.x + r.w / 2 - d / 2, top: r.y - d / 2 } : r.side === 'left' ? { left: r.x + r.w - d / 2, top: r.y + r.h / 2 - d / 2 } : { left: r.x - d / 2, top: r.y + r.h / 2 - d / 2 };
          return (
            <View key={`f${i}`} pointerEvents="none" style={[styles.flag, { width: d, height: d, borderRadius: d }, at, mort[i] && { opacity: 0.45 }]}>
              <T style={{ fontSize: G.u * 0.42, lineHeight: G.u * 0.52 }} maxFontSizeMultiplier={F}>
                {map.groups[gi].flag}
              </T>
            </View>
          );
        })}

        {/* My square: a glowing ring in my colour, so I always see where I am */}
        {/* only once my token stands on it: the square lit up before the token got there (owner, 2027-01-02) */}
        {order.includes(me) && !out.includes(me) && moving !== me ? <MySquare r={inset(G.rect(pos[me] ?? 0))} color={colorOf(me)} radius={tileRad} /> : null}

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
                zIndex: turnShown === id ? 3 : 2,
              }}
            >
              <Token color={colorOf(id)} size={tokenSize} />
            </Animated.View>
          ))}
        <PrisonBars r={cell} />
      </View>

      {/* What I can do now: an auction is for everyone still in */}
      {g.phase === 'auction' && s.auction ? (
        <AuctionPanel
          tile={s.auction.tile}
          name={tileName(s.auction.tile)}
          flag={(() => {
            const gi = bizTileGroup(map, s.auction.tile);
            return gi >= 0 ? map.groups[gi].flag : tileIcon(s.auction.tile);
          })()}
          bid={s.auction.bid}
          leader={s.auction.by ? nameOf(s.auction.by) : ''}
          leaderColor={colorOf(s.auction.by ?? undefined)}
          iLead={s.auction.by === me}
          bids={(s.auction.bids ?? []).map((b) => ({ ...b, me: b.by === me, name: nameOf(b.by), color: colorOf(b.by) }))}
          seconds={seconds}
          myCash={cash[me] ?? 0}
          canBid={!out.includes(me) && cash[me] !== undefined}
          busy={busy}
          onBid={act.bid}
        />
      ) : myTurn && !moving ? (
        <View style={styles.actionBar}>
          {g.phase === 'roll' ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {inJail ? <GlowButton colors={['#94A3B8', '#475569', '#1E293B']} icon="key" label={t('party.biz.bail')} onPress={act.bail} disabled={busy} style={{ flex: 1 }} /> : null}
              <GlowButton shine colors={['#FBCFE8', '#F472B6', '#C026D3', '#6D28D9']} icon="dice" label={inJail ? t('party.biz.rollDouble') : t('party.biz.roll')} onPress={act.roll} disabled={busy} style={{ flex: 1 }} />
            </View>
          ) : g.phase === 'buy' ? (
            <View style={{ gap: 8 }}>
              <T style={styles.buyAsk} maxFontSizeMultiplier={F}>
                {t('party.biz.buyAsk', { place: tileName(myPos), price: money(buyPrice) })}
              </T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <GlowButton shine colors={['#A7F3D0', '#34D399', '#059669', '#065F46']} icon="cart" label={`${t('party.biz.buy')} · ${money(buyPrice)}`} onPress={() => act.buy(true)} disabled={busy || (cash[me] ?? 0) < buyPrice} style={{ flex: 1 }} />
                <GlowButton
                  colors={auctionOn ? ['#FEF3C7', '#FBBF24', '#EA580C', '#9A3412'] : ['#94A3B8', '#475569', '#1E293B']}
                  icon={auctionOn ? 'hammer' : 'close'}
                  label={auctionOn ? t('party.biz.auction') : t('party.biz.skip')}
                  onPress={() => act.buy(false)}
                  disabled={busy}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          ) : g.phase === 'act' && s.autoEnd === g.turnNo && (cash[me] ?? 0) >= 0 ? (
            <View style={styles.autoEnd}>
              <T style={{ fontSize: 22, lineHeight: 28 }} maxFontSizeMultiplier={F}>
                {myPos === 20 ? '🏝️' : '🔒'}
              </T>
              <T style={styles.autoEndText} maxFontSizeMultiplier={F}>
                {myPos === 20 ? t('party.biz.autoEndVacation') : t('party.biz.autoEndJail')}
              </T>
            </View>
          ) : (cash[me] ?? 0) < 0 ? (
            <GlowButton colors={['#FCA5A5', '#DC2626', '#7F1D1D']} icon="alert-circle" label={t('party.biz.bankrupt')} onPress={() => setAsk({ kind: 'broke' })} disabled={busy} />
          ) : (s.doubles ?? 0) > 0 && !inJail ? (
            <GlowButton colors={['#67E8F9', '#0EA5E9', '#6D28D9']} icon="dice" label={t('party.biz.rollAgain')} onPress={act.again} disabled={busy} />
          ) : (
            <GlowButton shine colors={['#F5D0FE', '#C084FC', '#7C3AED', '#312E81']} icon="checkmark-done" label={t('party.biz.endTurn')} onPress={act.end} disabled={busy} />
          )}
        </View>
      ) : !out.includes(me) && g.status === 'playing' ? (
        // The bar never goes away (owner, 2026-12-23: the rows under it jumped up and down): while the token
        // walks or someone else plays, the same bar shows a faded button saying what is happening.
        <View style={styles.actionBar}>
          <GlowButton
            colors={['#FBCFE8', '#F472B6', '#C026D3', '#6D28D9']}
            icon={myTurn ? 'walk' : 'hourglass'}
            label={myTurn ? t('party.biz.waitMove') : t('party.biz.waitTurn', { name: nameOf(turnShown ?? '') })}
            onPress={() => {}}
            disabled
          />
        </View>
      ) : out.includes(me) ? (
        <View style={styles.watchBar}>
          <T style={styles.watchText} maxFontSizeMultiplier={F}>
            👀 {t(`party.biz.youAreOut_${outWhy[me] ?? 'broke'}`)}
          </T>
        </View>
      ) : null}


      {incoming && !offerOpen ? (
        <Pressable onPress={() => setLaterKey('')} style={({ pressed }) => [styles.tradeBanner, pressed && { opacity: 0.8 }]}>
          <Ionicons name="swap-horizontal" size={18} color="#FDE68A" />
          <T style={styles.tradeText} maxFontSizeMultiplier={F}>
            {t('party.biz.offerWaiting', { name: nameOf(incoming.from) })}
          </T>
          <View style={styles.tradeCancel}>
            <T style={styles.actionGhostText} maxFontSizeMultiplier={F}>
              {t('party.biz.offerView')}
            </T>
          </View>
        </Pressable>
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

      {/* A vote to remove someone who is not playing: everyone sees it and can vote right here */}
      {g.status === 'playing' && !out.includes(me) && order.includes(me)
        ? Object.keys(kickVotes)
            .filter((u) => (kickVotes[u]?.length ?? 0) > 0 && order.includes(u) && !out.includes(u))
            .map((u) => {
              const need = order.filter((x) => !out.includes(x) && x !== u);
              return <KickCard key={u} name={nameOf(u)} avatar={players.find((p) => p.userId === u)?.avatarKey ?? 'a1'} mine={u === me} votes={need.filter((x) => kickVotes[u].includes(x)).length} needed={need.length} voted={kickVotes[u].includes(me)} onVote={() => act.kick(u)} />;
            })
        : null}

      {/* Players: cash with money floating up; tap one for trade / vote out */}
      {/* Up to 4 players: 2 a row (2 × 2); more: 3 a row, each card standing up (owner, 2026-12-27). */}
      <View style={[styles.players, { width: cardsW, alignSelf: 'center' }]}>
        {[...players.filter((p) => p.userId === me), ...players.filter((p) => p.userId !== me)].map((p) => {
          const isOut = out.includes(p.userId);
          const three = players.length > 4;
          // Width from the board itself (onLayout gave 0 on the first frame and the % widths wrapped one a row).
          const cardW = Math.floor((cardsW - 6 * (three ? 2 : 1)) / (three ? 3 : 2));
          return (
            <Pressable key={p.userId} onPress={() => setWho(p.userId)} style={({ pressed }) => [styles.pCard, three && styles.pCard3, { width: cardW }, isOut && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.97 }] }]}>
              <LinearGradient
                colors={[colorOf(p.userId) + (turnShown === p.userId && !isOut ? '88' : '44'), heroGradient[1], heroGradient[0]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.pFill, three && styles.pFill3, { borderColor: turnShown === p.userId && !isOut ? colorOf(p.userId) : 'transparent' }]}
              >
                <LinearGradient colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0)']} style={styles.pGloss} pointerEvents="none" />
                <View style={[styles.pRing, { borderColor: colorOf(p.userId) }]}>
                  <Token color={colorOf(p.userId)} size={32} jailed={(jail[p.userId] ?? 0) > 0} />
                </View>
                <View style={three ? { alignSelf: 'stretch', alignItems: 'center' } : { flex: 1, minWidth: 0 }}>
                  <T style={styles.pName} numberOfLines={1} maxFontSizeMultiplier={F}>
                    {nameOf(p.userId)}
                    {misses[p.userId] ? ` ⏱${misses[p.userId]}/3` : ''}
                  </T>
                  <T style={[styles.pCash, (cash[p.userId] ?? 0) < 0 && { color: '#F87171' }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
                    {isOut ? (p.active ? t('party.biz.out') : `🚪 ${t('party.leftGame')}`) : money(cash[p.userId] ?? 0)}
                  </T>
                  <View style={styles.pMeta}>
                    <T style={styles.pMetaText} maxFontSizeMultiplier={F}>
                      🏙️ {Object.values(owner).filter((o) => o === p.userId).length}
                    </T>
                    {(jail[p.userId] ?? 0) > 0 ? (
                      <T style={styles.pMetaText} maxFontSizeMultiplier={F}>
                        🔒
                      </T>
                    ) : null}
                    {!isOut && (vac[p.userId] ?? 0) > 0 ? (
                      <T style={styles.pMetaText} maxFontSizeMultiplier={F}>
                        🏝️ {vac[p.userId]}
                      </T>
                    ) : null}
                    {turnShown === p.userId && !isOut ? <View style={[styles.pTurnDot, { backgroundColor: colorOf(p.userId) }]} /> : null}
                  </View>
                </View>
              </LinearGradient>
              {deltas
                .filter((d) => d.id === p.userId)
                .map((d) => (
                  <Delta key={d.key} n={d.n} onDone={() => setDeltas((all) => all.filter((x) => x.key !== d.key))} />
                ))}
            </Pressable>
          );
        })}
      </View>

      {/* Bankrupt sits at the bottom, just above Leave game (owner, 2026-12-23). */}
      {/* Bankrupt and Leave game side by side (owner, 2026-12-29). */}
      {g.status === 'playing' && players.some((p) => p.userId === me) && !out.includes(me) ? (
        <View style={styles.bottomRow}>
          {(cash[me] ?? 0) >= 0 ? <LeaveRoomButton compact icon="flag" label={t('party.biz.bankrupt')} onPress={() => !busy && setAsk({ kind: 'broke' })} /> : null}
          {onLeave ? <LeaveRoomButton compact label={t('party.leaveGame')} onPress={onLeave} /> : null}
        </View>
      ) : null}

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
        wholeCountry={tile !== null && BIZ_BOARD[tile].k === 'city' ? bizGroupTiles(map, bizTileGroup(map, tile)).every((j) => owner[j] === me && !mort[j]) : false}
        rentNow={tile !== null ? bizRent(map, tile, owner, level, 7) : 0}
        busy={busy}
        onBuild={(up) => tile !== null && act.build(tile, up)}
        onMortgage={(on) => tile !== null && setAsk({ kind: on ? 'mortgage' : 'unmortgage', tile })}
        mortgageOn={mortgageOn}
        onSell={() => tile !== null && setAsk({ kind: 'sell', tile })}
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
      <Modal visible={offerOpen} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setLaterKey(offerKey)}>
        <View style={styles.sheetBack}>
          <LinearGradient colors={['#2E0F52', '#120624']} style={styles.offerCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T style={[styles.sheetTitleLight, { flex: 1 }]} maxFontSizeMultiplier={F}>
                🤝 {t('party.biz.offerFrom', { name: nameOf(incoming?.from) })}
              </T>
              <Pressable onPress={() => setLaterKey(offerKey)} hitSlop={8} style={styles.offerClose}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </View>
            {offerStale ? (
              <View style={styles.offerStale}>
                <Ionicons name="warning" size={18} color="#FCA5A5" />
                <T style={styles.offerStaleText} maxFontSizeMultiplier={F}>
                  {t('party.biz.offerStale')}
                </T>
              </View>
            ) : null}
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
              <Pressable disabled={offerStale} onPress={() => act.reply(true)} style={[styles.actionBtn, { flex: 1 }, offerStale && { opacity: 0.35 }]}>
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

      <ConfirmModal
        visible={ask !== null}
        icon={ask?.kind === 'broke' ? 'alert-circle' : ask?.kind === 'sell' ? 'cash' : 'document-lock'}
        gradient={ask?.kind === 'broke' ? ['#F87171', '#B91C1C'] : ['#F0ABFC', '#7C3AED']}
        title={ask ? t(`party.biz.ask_${ask.kind}`) : ''}
        message={
          ask?.kind === 'broke'
            ? t('party.biz.ask_brokeMsg')
            : ask && ask.tile !== undefined
              ? t(`party.biz.ask_${ask.kind}Msg`, {
                  place: tileName(ask.tile),
                  amount: money(bizNice((('price' in BIZ_BOARD[ask.tile] ? (BIZ_BOARD[ask.tile] as { price: number }).price : 0) * (ask.kind === 'unmortgage' ? 0.55 : 0.5)))),
                })
              : ''
        }
        confirmLabel={ask ? t(`party.biz.ask_${ask.kind}Yes`) : ''}
        onCancel={() => setAsk(null)}
        onConfirm={() => {
          const a = ask;
          setAsk(null);
          if (!a) return;
          if (a.kind === 'broke') act.resign();
          else if (a.kind === 'sell' && a.tile !== undefined) act.sell(a.tile);
          else if (a.tile !== undefined) act.mortgage(a.tile, a.kind === 'mortgage');
        }}
      />

      {/* Treasure / surprise card */}
      {card ? <ChanceCard key={card.u + card.c + (card.to ?? '') + (card.n ?? '')} kind={card.d === 't' ? 't' : 's'} title={card.d === 't' ? t('party.biz.treasure') : t('party.biz.surprise')} who={card.u === me ? t('party.biz.youDrew') : t('party.biz.drewBy', { name: nameOf(card.u) })} color={colorOf(card.u)} text={cardText(card.d, card.c, card.to, card.n)} onClose={() => setCard(null)} /> : null}
    </View>
  );
}

/** Treasure / surprise card: dims the board, flips in, says clearly who drew it and what happens. */
function ChanceCard({ kind, title, who, color, text, onClose }: { kind: 't' | 's'; title: string; who: string; color: string; text: string; onClose: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.spring(v, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }),
      Animated.delay(1700),
      Animated.timing(v, { toValue: 2, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [v]);
  const gold = kind === 't';
  const frame: [string, string, string] = gold ? ['#FFF1A8', '#F5B700', '#92400E'] : ['#F5D0FE', '#C026D3', '#4A044E'];
  // In its own full-screen layer, so the dim covers the whole phone (it stopped at the board's edges).
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
    <Animated.View pointerEvents="box-none" style={[styles.cardWrap, { opacity: v.interpolate({ inputRange: [0, 0.3, 1, 2], outputRange: [0, 1, 1, 0] }) }]}>
      <Pressable style={styles.cardDim} onPress={onClose} />
      <Animated.View style={{ transform: [{ perspective: 800 }, { rotateY: v.interpolate({ inputRange: [0, 1, 2], outputRange: ['90deg', '0deg', '0deg'] }) }, { scale: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0.7, 1, 0.92] }) }] }}>
        <LinearGradient colors={frame} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cardFrame}>
          <LinearGradient colors={gold ? ['#3B2106', '#1C1003'] : ['#2E0636', '#14021A']} style={styles.cardPop}>
            <LinearGradient colors={frame} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.cardBand}>
              <T style={styles.cardKind} maxFontSizeMultiplier={F}>
                {title.toUpperCase()}
              </T>
            </LinearGradient>
            <View style={[styles.cardBadge, { borderColor: frame[1] }]}>
              <T style={{ fontSize: 40, lineHeight: 48 }} maxFontSizeMultiplier={F}>
                {gold ? '💰' : '🎁'}
              </T>
            </View>
            <View style={[styles.cardWho, { borderColor: color }]}>
              <View style={[styles.cardDot, { backgroundColor: color }]} />
              <T style={styles.cardWhoText} numberOfLines={1} maxFontSizeMultiplier={F}>
                {who}
              </T>
            </View>
            <T style={styles.cardText} maxFontSizeMultiplier={F}>
              {text}
            </T>
          </LinearGradient>
          {/* Close (glass button like the Draw & Guess undo), top-right on the card */}
          <Pressable onPress={onClose} hitSlop={10} style={({ pressed }) => [styles.cardClose, pressed && { opacity: 0.7 }]}>
            <Ionicons name="close" size={18} color="#fff" />
          </Pressable>
        </LinearGradient>
      </Animated.View>
    </Animated.View>
    </Modal>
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
  const gi = bizTileGroup(map, i);
  const c = gi >= 0 ? map.groups[gi].color : tl.k === 'air' ? '#64748B' : '#0EA5E9';
  const icon = gi >= 0 ? map.groups[gi].flag : tl.k === 'air' ? '✈️' : i === 12 ? '⚡' : '💧';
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
          <LinearGradient colors={[heroGradient[2], heroGradient[1], heroGradient[0]]} style={styles.playerCard}>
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
              <Pressable disabled={props.iVoted} onPress={props.onKick} style={({ pressed }) => [styles.actionBtn, { marginTop: 8 }, props.iVoted && { opacity: 0.6 }, pressed && { transform: [{ scale: 0.97 }] }]}>
                <LinearGradient colors={['#FCA5A5', '#DC2626', '#7F1D1D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.actionFill}>
                <Ionicons name="person-remove" size={17} color="#fff" />
                <T style={[styles.actionText, { color: '#fff' }]} maxFontSizeMultiplier={F}>
                  {props.iVoted ? t('party.biz.voted', { n: props.votes.length, total: props.needed }) : t('party.biz.voteOut', { n: props.votes.length, total: props.needed })}
                </T>
                </LinearGradient>
              </Pressable>
            ) : null}
          </LinearGradient>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** A running vote to remove a player (3+ players; everyone else must agree). */
function KickCard({ name, avatar, mine, votes, needed, voted, onVote }: { name: string; avatar: string; mine: boolean; votes: number; needed: number; voted: boolean; onVote: () => void }) {
  const { t } = useTranslation();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }).start();
  }, [v]);
  useEffect(() => {
    playGameSound('bizTrade');
  }, [votes]);
  return (
    <Animated.View style={{ marginTop: 10, opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }}>
      <LinearGradient colors={['#FCA5A5', '#DC2626', '#7F1D1D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 18, padding: 1.5 }}>
        <LinearGradient colors={[heroGradient[2], heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.kickCard}>
          <View style={styles.kickAv}>
            <Avatar avatarKey={avatar} size={40} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <T style={styles.kickTitle} numberOfLines={2} maxFontSizeMultiplier={F}>
              {mine ? t('party.biz.kickYou') : t('party.biz.kickAsk', { name })}
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 }}>
              {Array.from({ length: needed }, (_, i) => (
                <View key={i} style={[styles.kickDot, i < votes && { backgroundColor: '#F87171', borderColor: '#FECACA' }]} />
              ))}
              <T style={styles.kickCount} maxFontSizeMultiplier={F}>
                {votes}/{needed}
              </T>
            </View>
          </View>
          {mine ? null : voted ? (
            <T style={styles.kickDone} maxFontSizeMultiplier={F}>
              ✓ {t('party.biz.kickVoted')}
            </T>
          ) : (
            <Pressable onPress={onVote} style={({ pressed }) => pressed && { transform: [{ scale: 0.95 }] }}>
              <LinearGradient colors={['#FCA5A5', '#DC2626', '#991B1B']} style={styles.kickGo}>
                <Ionicons name="person-remove" size={15} color="#fff" />
                <T style={styles.kickGoText} maxFontSizeMultiplier={F}>
                  {t('party.biz.kickVote')}
                </T>
              </LinearGradient>
            </Pressable>
          )}
        </LinearGradient>
      </LinearGradient>
    </Animated.View>
  );
}

/** One action in the place sheet: glossy icon, a clear name and what it costs / pays. */
function ActTile({ icon, colors, title, sub, disabled, onPress }: { icon: keyof typeof Ionicons.glyphMap; colors: [string, string, string]; title: string; sub: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.actTile, disabled && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <LinearGradient colors={[colors[1] + '55', '#1A0B33', '#0D0520']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.actFill, { borderColor: colors[0] + '99' }]}>
        <LinearGradient colors={colors} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.actIcon}>
          <Ionicons name={icon} size={20} color="#fff" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T style={styles.actTitle} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={F}>
            {title}
          </T>
          <T style={[styles.actSub, { color: colors[0] }]} numberOfLines={1} maxFontSizeMultiplier={F}>
            {sub}
          </T>
        </View>
      </LinearGradient>
    </Pressable>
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
  mortgageOn,
  onSell,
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
  mortgageOn: boolean;
  onSell: () => void;
}) {
  const { t } = useTranslation();
  if (tile === null) return null;
  const tl = BIZ_BOARD[tile];
  const gi = bizTileGroup(map, tile);
  const grp = gi >= 0 ? map.groups[gi] : null;
  const price = 'price' in tl ? tl.price : 0;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.sheetBack} onPress={onClose}>
        <Pressable style={styles.tileCard} onPress={(e) => e.stopPropagation()}>
          <LinearGradient colors={grp ? [grp.color, '#2E0F52'] : ['#475569', '#2E0F52']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tileHead}>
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
              <View style={styles.rentBox}>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <View key={i} style={[styles.rentRow, level === i && owner ? styles.rentOn : null]}>
                    <View style={styles.rentIcons}>
                      {i === 0 ? (
                        <T style={styles.rentLabel} maxFontSizeMultiplier={F}>
                          {t('party.biz.rentBase')}
                        </T>
                      ) : i === 5 ? (
                        <HotelIcon size={18} />
                      ) : (
                        Array.from({ length: i }, (_, k) => <HouseIcon key={k} size={16} />)
                      )}
                    </View>
                    <T style={styles.rentVal} maxFontSizeMultiplier={F}>
                      {money(tl.rent[i])}
                      {i === 0 ? `  (${t('party.biz.doubleWhole')})` : ''}
                    </T>
                  </View>
                ))}
                <T style={styles.houseCost} maxFontSizeMultiplier={F}>
                  {t('party.biz.houseCost', { amount: money(tl.house) })}
                </T>
              </View>
            ) : (
              <T style={styles.houseCost} maxFontSizeMultiplier={F}>
                {tl.k === 'air' ? t('party.biz.airRent') : t('party.biz.utilRent')}
              </T>
            )}
            {owner ? (
              <View style={styles.rentNowPill}>
                <T style={styles.rentNowText} maxFontSizeMultiplier={F}>
                  {t('party.biz.rentNow', { amount: money(rentNow) })}
                </T>
              </View>
            ) : null}
            {mine && canAct ? (
              <View style={styles.actGrid}>
                {tl.k === 'city' ? (
                  <>
                    <ActTile
                      icon={level >= 4 ? 'business' : 'home'}
                      colors={['#6EE7B7', '#059669', '#064E3B']}
                      title={level >= 4 ? t('party.biz.act_addHotel') : t('party.biz.act_addHouse')}
                      sub={t('party.biz.act_pay', { amount: money(tl.house) })}
                      disabled={busy || !wholeCountry || level >= 5}
                      onPress={() => onBuild(true)}
                    />
                    <ActTile
                      icon="remove-circle"
                      colors={['#FDE68A', '#D97706', '#78350F']}
                      title={level >= 5 ? t('party.biz.act_removeHotel') : t('party.biz.act_removeHouse')}
                      sub={t('party.biz.act_get', { amount: money(bizNice(tl.house / 2)) })}
                      disabled={busy || level <= 0}
                      onPress={() => onBuild(false)}
                    />
                  </>
                ) : null}
                {mortgageOn || mortgaged ? (
                  <ActTile
                    icon={mortgaged ? 'lock-open' : 'cash'}
                    colors={mortgaged ? ['#A5F3FC', '#0891B2', '#164E63'] : ['#C4B5FD', '#7C3AED', '#3B0764']}
                    title={mortgaged ? t('party.biz.act_repay') : t('party.biz.act_borrow')}
                    sub={mortgaged ? t('party.biz.act_pay', { amount: money(bizNice(price * 0.55)) }) : t('party.biz.act_get', { amount: money(bizNice(price / 2)) })}
                    disabled={busy || (!mortgaged && level > 0)}
                    onPress={() => onMortgage(!mortgaged)}
                  />
                ) : (
                  <ActTile
                    icon="storefront"
                    colors={['#FDA4AF', '#E11D48', '#4C0519']}
                    title={t('party.biz.act_sell')}
                    sub={t('party.biz.act_get', { amount: money(bizNice(price / 2)) })}
                    disabled={busy || level > 0}
                    onPress={onSell}
                  />
                )}
              </View>
            ) : null}
            {mine && canAct && !wholeCountry && tl.k === 'city' ? (
              <T style={styles.hint} maxFontSizeMultiplier={F}>
                {t('party.biz.needWhole')}
              </T>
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
      <Pressable onPress={() => set(Math.max(0, value - 50))} hitSlop={4} style={({ pressed }) => [styles.stepBtn, pressed && { opacity: 0.6 }]}>
        <Ionicons name="remove" size={18} color="#fff" />
      </Pressable>
      <View style={styles.cashBox}>
        <T style={styles.cashSign} maxFontSizeMultiplier={F}>
          ₹
        </T>
        <TextInput
          value={value ? String(value) : ''}
          placeholder="0"
          placeholderTextColor="rgba(253,230,138,0.45)"
          keyboardType="number-pad"
          selectTextOnFocus
          maxLength={6}
          onChangeText={(v) => set(Math.min(Math.max(0, max), parseInt(v.replace(/[^0-9]/g, '') || '0', 10)))}
          style={styles.cashInput}
        />
      </View>
      <Pressable onPress={() => set(Math.min(Math.max(0, max), value + 50))} hitSlop={4} style={({ pressed }) => [styles.stepBtn, pressed && { opacity: 0.6 }]}>
        <Ionicons name="add" size={18} color="#fff" />
      </Pressable>
    </View>
  );
  const column = (title: string, color: string, list: number[], picked: number[], set: (v: number[]) => void, cashValue: number, setCash: (v: number) => void, max: number) => (
    <View style={[styles.side, { borderColor: color, flex: 1 }]}>
      <LinearGradient colors={[color, shade(color)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tradeSideHead}>
        <Token color={color} size={24} />
        <T style={styles.sideTitle} numberOfLines={1} maxFontSizeMultiplier={F}>
          {title}
        </T>
      </LinearGradient>
      <View style={{ padding: 6, gap: 6 }}>
        <T style={styles.tradeLabel} maxFontSizeMultiplier={F}>
          {t('party.biz.cash')}
        </T>
        {cashRow(cashValue, setCash, max, color)}
        <T style={styles.tradeLabel} maxFontSizeMultiplier={F}>
          {t('party.biz.places')}
        </T>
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
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Pressable style={styles.sheetBack} onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <LinearGradient colors={['#F0ABFC', '#22D3EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tradeEdge}>
          <LinearGradient colors={['#2E0F52', '#120624']} style={styles.tradeCard}>
            <View style={styles.tradeHead}>
              <LinearGradient colors={['#F0ABFC', '#C026D3']} style={styles.tradeHeadIcon}>
                <Ionicons name="swap-horizontal" size={22} color="#fff" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <T style={styles.sheetTitleLight} numberOfLines={1} maxFontSizeMultiplier={F}>
                  {t('party.biz.tradeWith', { name: theirName })}
                </T>
                <T style={styles.tradeHelp} maxFontSizeMultiplier={F}>
                  {t('party.biz.tradeHelp')}
                </T>
              </View>
              <Pressable onPress={onClose} hitSlop={10} accessibilityLabel={t('common.close')} style={({ pressed }) => [styles.closeRound, pressed && { transform: [{ scale: 0.92 }] }]}>
                <Ionicons name="close" size={22} color="#fff" />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
                {column(`${myName} ${t('party.biz.give')}`, myColor, tradable(me), give, setGive, giveCash, setGiveCash, myCash)}
                {column(`${theirName} ${t('party.biz.give')}`, theirColor, tradable(to), get, setGet, getCash, setGetCash, theirCash)}
              </View>
            </ScrollView>
            <Pressable disabled={empty} onPress={() => onSend(give, giveCash, get, getCash)} style={[styles.actionBtn, { marginTop: 12 }, empty && { opacity: 0.5 }]}>
              <LinearGradient colors={['#FDE68A', '#F59E0B']} style={styles.actionFill}>
                <Ionicons name="send" size={18} color="#1E1B4B" />
                <T style={[styles.actionText, { color: '#1E1B4B' }]} maxFontSizeMultiplier={F}>
                  {t('party.biz.sendOffer')}
                </T>
              </LinearGradient>
            </Pressable>
          </LinearGradient>
          </LinearGradient>
        </Pressable>
      </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 8 },
  roundPill: { paddingHorizontal: 10, height: 30, borderRadius: 15, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.4)' },
  roundText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#FDE68A' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.5)' },
  timerText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff' },
  board: { alignSelf: 'center', borderRadius: 14, overflow: 'hidden', borderWidth: 1.5, borderColor: '#F0ABFC', marginHorizontal: -spacing.lg + 3, shadowColor: '#F0ABFC', shadowOpacity: 0.6, shadowRadius: 12, elevation: 10 },
  ownerEdge: { position: 'absolute', zIndex: 1 },
  glow: { position: 'absolute', alignSelf: 'center', top: '18%', width: '78%', aspectRatio: 1, borderRadius: 999, backgroundColor: '#F0ABFC', opacity: 0.16 },
  mapSub: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: '#F0ABFC', marginTop: -6 },
  bandFree: { backgroundColor: 'rgba(240,171,252,0.08)', overflow: 'visible' },
  turnLine: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '92%', paddingLeft: 3, paddingRight: 10, paddingVertical: 3, borderRadius: 999, borderWidth: 1.5, backgroundColor: 'rgba(5,1,15,0.6)' },
  turnLineText: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 17, color: '#fff', flexShrink: 1 },
  auction: { marginTop: 12, borderRadius: 22, padding: 2, overflow: 'hidden' },
  auctionCard: { borderRadius: 20, padding: 12, gap: 8 },
  auctionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  auctionTag: { fontFamily: fonts.display, fontSize: 15, lineHeight: 20, color: '#F0ABFC', letterSpacing: 1.5 },
  auctionPlace: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  auctionFlag: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  auctionName: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#fff' },
  auctionSub: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.7)' },
  auctionBid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 10, borderWidth: 1.5, borderRadius: 14, backgroundColor: 'rgba(5,1,15,0.55)', borderColor: 'rgba(240,171,252,0.35)' },
  auctionBidText: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: '#FDE68A' },
  auctionBy: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: '#fff' },
  bidRow: { flexDirection: 'row', gap: 8 },
  auctionLead: { fontFamily: fonts.bold, fontSize: 14.5, lineHeight: 19 },
  bidList: { gap: 3, paddingHorizontal: 6 },
  bidLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  bidLineText: { flex: 1, fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.72)' },
  bidBtn: { flex: 1, height: 46, borderRadius: 23, overflow: 'hidden' },
  colorBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
  colorCard: { borderRadius: 24, padding: spacing.md, borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.6)' },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, marginTop: 6 },
  colorItem: { width: '19%', alignItems: 'center' },
  colorRing: { padding: 3, borderRadius: 40, borderWidth: 2.5, borderColor: 'transparent' },
  colorName: { fontFamily: fonts.semibold, fontSize: 10.5, lineHeight: 14, color: 'rgba(255,255,255,0.85)', marginTop: 3, maxWidth: 60 },
  previewCard: { borderRadius: 24, padding: spacing.md, borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.6)', alignItems: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1 },
  legendText: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 15, color: '#fff' },
  tile: { position: 'absolute', overflow: 'visible' },
  edgeNeon: { borderWidth: 1, borderColor: 'rgba(240,171,252,0.55)' },
  edgeGold: { borderWidth: 0.8, borderColor: '#D4A017' },
  corner: { alignItems: 'center', justifyContent: 'center', padding: 3 },
  cornerTitle: { fontFamily: fonts.bold, color: '#fff', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  cornerPill: { marginTop: 2, maxWidth: '92%', paddingHorizontal: 6, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.35)' },
  cornerSub: { fontFamily: fonts.semibold, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  band: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  price: { fontFamily: fonts.bold, color: '#F5D0FE', textAlign: 'center' },
  tileName: { fontFamily: fonts.bold, color: '#F8FAFC', textAlign: 'center' },
  // A round flag badge: white face, gold ring, soft shadow.
  flag: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#F5C451', zIndex: 2, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 4 },
  centre: { position: 'absolute', alignItems: 'center', justifyContent: 'space-around', paddingVertical: 8 },
  mapTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#22D3EE', letterSpacing: 2 },
  diceRow: { flexDirection: 'row', gap: 16 },
  die: { overflow: 'hidden', borderWidth: 2, borderColor: '#F0ABFC' },
  logBox: { width: '96%', gap: 2 },
  logLine: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15, color: '#E2E8F0', textAlign: 'center' },
  token: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 3, elevation: 6 },
  bars: { position: 'absolute', left: 0, top: 0, borderWidth: 2, borderColor: '#94A3B8', borderStyle: 'dashed', backgroundColor: 'rgba(15,23,42,0.35)' },
  actionBar: { marginTop: 12, padding: 8, borderRadius: 34, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(240,171,252,0.4)' },
  glowBtn: { height: 52, borderRadius: 26, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
  glowFill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16, borderRadius: 26 },
  glowGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '52%', borderTopLeftRadius: 26, borderTopRightRadius: 26 },
  actionBtn: { height: 50, borderRadius: 25, overflow: 'hidden', justifyContent: 'center' },
  actionFill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14 },
  actionText: { fontFamily: fonts.bold, fontSize: 15.5, lineHeight: 20, color: '#fff' },
  actionGhost: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', alignItems: 'center', paddingHorizontal: 16 },
  actionGhostText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff', textAlign: 'center' },
  buyAsk: { fontFamily: fonts.semibold, fontSize: 13.5, lineHeight: 18, color: '#fff', textAlign: 'center' },
  autoEnd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 52, borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  autoEndText: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 13.5, lineHeight: 18, color: '#FDE68A' },
  offerClose: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  offerStale: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 14, backgroundColor: 'rgba(220,38,38,0.2)', borderWidth: 1, borderColor: '#F87171' },
  offerStaleText: { flex: 1, fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: '#FECACA' },
  bottomRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  giveUp: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(248,113,113,0.55)', backgroundColor: 'rgba(127,29,29,0.35)' },
  giveUpText: { fontFamily: fonts.bold, fontSize: 14.5, lineHeight: 19, color: '#FCA5A5' },
  watchBar: { marginTop: 12, padding: 12, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center' },
  watchText: { fontFamily: fonts.semibold, fontSize: 13.5, lineHeight: 18, color: '#E2E8F0', textAlign: 'center' },
  tradeBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, padding: 10, borderRadius: 14, backgroundColor: 'rgba(245,158,11,0.18)', borderWidth: 1, borderColor: '#F59E0B' },
  tradeText: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, color: '#fff' },
  tradeCancel: { paddingHorizontal: 12, height: 32, borderRadius: 16, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  players: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, columnGap: 6, justifyContent: 'center' },
  pCard: { width: '48.5%' },
  pCard3: { width: '31.8%' },
  pFill3: { flexDirection: 'column', gap: 4, paddingVertical: 10, paddingHorizontal: 6 },
  pFill: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 8, paddingRight: 10, borderRadius: 18, borderWidth: 1.5, overflow: 'hidden' },
  pGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '50%' },
  pRing: { padding: 2, borderRadius: 30, borderWidth: 2, backgroundColor: 'rgba(0,0,0,0.3)' },
  pMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 },
  pMetaText: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: 'rgba(255,255,255,0.75)' },
  pTurnDot: { width: 7, height: 7, borderRadius: 4, marginLeft: 'auto' },
  pChip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 6, paddingRight: 12, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 2, borderColor: 'transparent', minWidth: '46%' },
  pName: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 16, color: '#fff' },
  pCash: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, color: '#FDE68A' },
  delta: { position: 'absolute', right: 8, top: -6 },
  deltaText: { fontFamily: fonts.display, fontSize: 16, lineHeight: 20, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3 },
  sheetBack: { flex: 1, backgroundColor: 'rgba(5,3,20,0.7)', justifyContent: 'center', padding: spacing.md },
  sheetTitleLight: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#fff' },
  playerCard: { borderRadius: 22, padding: spacing.md, borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.6)' },
  playerHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  ring: { borderWidth: 3, borderRadius: 30, padding: 2 },
  playerSub: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: '#C4B5FD' },
  kickCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16.5 },
  kickAv: { borderRadius: 999, borderWidth: 2, borderColor: '#F87171', padding: 1 },
  kickTitle: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#FFFFFF' },
  kickDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)', backgroundColor: 'rgba(0,0,0,0.3)' },
  kickCount: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#FECACA', marginLeft: 3 },
  kickDone: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FECACA' },
  kickGo: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 40, borderRadius: 20 },
  kickGoText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#FFFFFF' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 8, paddingLeft: 12, borderRadius: 10, borderWidth: 1.5, backgroundColor: 'rgba(255,255,255,0.95)', overflow: 'hidden' },
  placeStripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  placeName: { flex: 1, fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 16, color: '#0F172A' },
  side: { borderRadius: 14, borderWidth: 2, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.06)' },
  sideHead: { paddingVertical: 6, paddingHorizontal: 8, alignItems: 'center' },
  sideTitle: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 3 },
  sides: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', marginVertical: 12 },
  swapIcon: { alignSelf: 'center', width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FDE68A' },
  cashCard: { padding: 8, borderRadius: 10, backgroundColor: 'rgba(253,230,138,0.2)', borderWidth: 1, borderColor: '#FDE68A' },
  cashText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FDE68A' },
  nothing: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: '#94A3B8', textAlign: 'center', paddingVertical: 6 },
  offerCard: { borderRadius: 22, padding: spacing.md, borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.6)' },
  tradeCard: { borderRadius: 24.5, padding: spacing.md },
  tradeHelp: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: '#E9D5FF' },
  cashRow: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 14, borderWidth: 1.5, padding: 4, backgroundColor: 'rgba(5,1,15,0.45)' },
  stepBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(240,171,252,0.25)', borderWidth: 1, borderColor: 'rgba(240,171,252,0.6)' },
  cashBox: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 36, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.08)' },
  cashSign: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: '#FDE68A' },
  cashInput: { minWidth: 34, maxWidth: 80, paddingVertical: 0, paddingHorizontal: 2, color: '#FDE68A', fontFamily: fonts.bold, fontSize: 16, textAlign: 'center', includeFontPadding: false },
  tradeEdge: { borderRadius: 26, padding: 1.5 },
  tradeHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  tradeHeadIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  closeRound: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)' },
  tradeSideHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 8 },
  tradeLabel: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: 'rgba(255,255,255,0.6)', letterSpacing: 1, marginTop: 2 },
  cashVal: { flex: 1, fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FDE68A', textAlign: 'center' },
  tileCard: { borderRadius: 22, overflow: 'hidden', backgroundColor: '#12082A', borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.45)' },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: spacing.md },
  tileFlag: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  tileTitle: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: '#fff' },
  tileSub: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.9)' },
  ownerPill: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14, borderWidth: 1.5 },
  ownerDot: { width: 10, height: 10, borderRadius: 5 },
  ownerLine: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#F5F3FF' },
  rentBox: { borderRadius: 14, padding: 6, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  rentIcons: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  rentNowPill: { alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(253,230,138,0.12)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.5)' },
  rentNowText: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 18, color: '#FDE68A' },
  actGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  actTile: { flexGrow: 1, flexBasis: '46%', borderRadius: 16, overflow: 'hidden' },
  actFill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1.2 },
  actIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  actTitle: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 18, color: '#fff' },
  actSub: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },
  rentRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 10, minHeight: 28 },
  rentOn: { backgroundColor: 'rgba(240,171,252,0.18)', borderWidth: 1, borderColor: 'rgba(240,171,252,0.5)' },
  rentLabel: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: '#E9D5FF' },
  rentVal: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FDE68A' },
  houseCost: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: '#C4B5FD', textAlign: 'center', marginTop: 4 },
  hint: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: '#FCD34D', textAlign: 'center' },
  lightBtn: { borderWidth: 1.5, borderColor: '#CBD5E1', alignItems: 'center', backgroundColor: '#F8FAFC' },
  lightText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#334155' },
  cardWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 50 },
  cardDim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5,2,15,0.55)' },
  cardFrame: { width: 270, borderRadius: 22, padding: 3 },
  cardClose: { position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  cardPop: { borderRadius: 19, alignItems: 'center', gap: 10, paddingBottom: 18, overflow: 'hidden' },
  cardBand: { alignSelf: 'stretch', paddingVertical: 7, alignItems: 'center' },
  cardKind: { fontFamily: fonts.display, fontSize: 15, lineHeight: 20, color: '#1A0B05', letterSpacing: 2 },
  cardBadge: { width: 76, height: 76, borderRadius: 38, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  cardWho: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, borderWidth: 1.5, maxWidth: 230 },
  cardDot: { width: 10, height: 10, borderRadius: 5 },
  cardWhoText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff', flexShrink: 1 },
  cardText: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: '#FFF7E6', textAlign: 'center', paddingHorizontal: 16 },
});

const lighten = (hex: string) => mix(hex, '#FFFFFF', 0.45);
const shade = (hex: string) => mix(hex, '#000000', 0.35);
function mix(hex: string, to: string, k: number) {
  const p = (h: string) => [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16));
  const [a, b] = [p(hex), p(to)];
  return '#' + a.map((v, j) => Math.round(v + (b[j] - v) * k).toString(16).padStart(2, '0')).join('');
}

/** The auction (owner, 2026-12-03): a place nobody buys — everyone still in bids; the top bid buys it. */
function AuctionPanel(p: {
  tile: number;
  name: string;
  flag: string;
  bid: number;
  leader: string;
  leaderColor: string;
  iLead: boolean;
  bids: { by: string; n: number; me: boolean; name: string; color: string }[];
  seconds: number;
  myCash: number;
  canBid: boolean;
  busy: boolean;
  onBid: (amount: number) => void;
}) {
  const { t } = useTranslation();
  const tl = BIZ_BOARD[p.tile];
  const price = 'price' in tl ? tl.price : 0;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pulse.setValue(0);
    Animated.timing(pulse, { toValue: 1, duration: 600, easing: Easing.out(Easing.back(2)), useNativeDriver: true }).start();
  }, [p.bid, pulse]);
  return (
    <LinearGradient colors={['#F0ABFC', '#22D3EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.auction}>
      <LinearGradient colors={['#2E0F52', '#120624']} style={styles.auctionCard}>
        <View style={styles.auctionHead}>
          <T style={styles.auctionTag} maxFontSizeMultiplier={F}>
            🔨 {t('party.biz.auction').toUpperCase()}
          </T>
          <View style={[styles.timer, p.seconds <= 3 && { backgroundColor: '#DC2626' }]}>
            <Ionicons name="time" size={12} color="#fff" />
            <T style={styles.timerText} maxFontSizeMultiplier={F}>
              {p.seconds}
            </T>
          </View>
        </View>
        <View style={styles.auctionPlace}>
          <View style={styles.auctionFlag}>
            <T style={{ fontSize: 22, lineHeight: 28 }} maxFontSizeMultiplier={F}>
              {p.flag}
            </T>
          </View>
          <View style={{ flex: 1 }}>
            <T style={styles.auctionName} numberOfLines={1} maxFontSizeMultiplier={F}>
              {p.name}
            </T>
            <T style={styles.auctionSub} maxFontSizeMultiplier={F}>
              {t('party.biz.auctionPrice', { amount: money(price) })}
            </T>
          </View>
        </View>
        {/* Who is winning, in plain words: me (green) or someone else (their colour) */}
        <Animated.View
          style={[
            styles.auctionBid,
            p.leader ? { borderColor: p.iLead ? '#4ADE80' : p.leaderColor, backgroundColor: p.iLead ? 'rgba(22,163,74,0.22)' : 'rgba(5,1,15,0.55)' } : null,
            { transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] },
          ]}
        >
          {p.leader ? (
            <>
              <Token color={p.leaderColor} size={30} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T style={[styles.auctionLead, { color: p.iLead ? '#86EFAC' : '#fff' }]} numberOfLines={1} maxFontSizeMultiplier={F}>
                  {p.iLead ? t('party.biz.youLead') : t('party.biz.leads', { name: p.leader })}
                </T>
                <T style={styles.auctionSub} numberOfLines={1} maxFontSizeMultiplier={F}>
                  {p.iLead ? t('party.biz.youLeadHint') : t('party.biz.beatHint')}
                </T>
              </View>
              <T style={styles.auctionBidText} maxFontSizeMultiplier={F}>
                {money(p.bid)}
              </T>
            </>
          ) : (
            <T style={styles.auctionBy} maxFontSizeMultiplier={F}>
              {t('party.biz.noBids')}
            </T>
          )}
        </Animated.View>
        {/* Every bid so far, newest first */}
        {p.bids.length > 1 ? (
          <View style={styles.bidList}>
            {p.bids.slice(1, 5).map((b, k) => (
              <View key={k} style={styles.bidLine}>
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: b.color }} />
                <T style={[styles.bidLineText, b.me && { color: '#86EFAC' }]} numberOfLines={1} maxFontSizeMultiplier={F}>
                  {t('party.biz.bidBy', { name: b.name, amount: money(b.n) })}
                </T>
              </View>
            ))}
          </View>
        ) : null}
        {p.canBid ? (
          <View style={styles.bidRow}>
            {[10, 50, 100].map((inc) => {
              const v = p.bid + inc;
              const ok = !p.iLead && v <= p.myCash;
              return (
                <Pressable key={inc} disabled={!ok || p.busy} onPress={() => p.onBid(v)} style={({ pressed }) => [styles.bidBtn, !ok && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.95 }] }]}>
                  <LinearGradient colors={['#F0ABFC', '#C026D3']} style={styles.actionFill}>
                    <T style={styles.actionText} maxFontSizeMultiplier={F}>
                      {money(v)}
                    </T>
                  </LinearGradient>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </LinearGradient>
    </LinearGradient>
  );
}

/**
 * My colour, top-right in the header (owner, 2026-12-03): a face in my colour; tap to change it (10
 * colours, each taken once). With none yet, a free colour is taken for me at random.
 */
export function BizColorButton({ state, onPick }: { state: PartyState; onPick: (color: string, silent?: boolean) => void | Promise<unknown> }) {
  const { t } = useTranslation();
  const me = state.me.userId;
  const tokens = useMemo(() => state.game.options.tokens ?? {}, [state.game.options.tokens]);
  const ids = state.game.state.order?.length ? state.game.state.order : state.players.filter((p) => p.active).map((p) => p.userId);
  const colors = bizColors(ids, tokens);
  const [open, setOpen] = useState(false);
  const asking = useRef(false);
  const key = JSON.stringify(tokens);
  useEffect(() => {
    if (tokens[me] || asking.current) return;
    const used = new Set(Object.values(tokens));
    const free = BIZ_COLORS.filter((c) => !used.has(c.id));
    if (!free.length) return;
    asking.current = true;
    Promise.resolve(onPick(free[Math.floor(Math.random() * free.length)].id, true)).finally(() => {
      asking.current = false;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, me]);
  const takenBy = (id: string) => Object.keys(tokens).find((u) => tokens[u] === id && u !== me);
  const nameOf = (u?: string) => state.players.find((p) => p.userId === u)?.name.split(' ')[0] ?? '';
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityLabel={t('party.biz.pickColor')} hitSlop={4} style={({ pressed }) => [styles.colorBtn, pressed && { opacity: 0.8 }]}>
        <Token color={colors[me] ?? '#94A3B8'} size={32} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable style={styles.sheetBack} onPress={() => setOpen(false)}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <LinearGradient colors={['#2E0F52', '#120624']} style={styles.colorCard}>
              <View style={styles.playerHead}>
                <T style={[styles.sheetTitleLight, { flex: 1 }]} maxFontSizeMultiplier={F}>
                  {t('party.biz.pickColor')}
                </T>
                <Pressable onPress={() => setOpen(false)} hitSlop={8}>
                  <Ionicons name="close" size={22} color="#fff" />
                </Pressable>
              </View>
              <View style={styles.colorGrid}>
                {BIZ_COLORS.map((c) => {
                  const other = takenBy(c.id);
                  const on = tokens[me] === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      disabled={!!other || on}
                      onPress={() => {
                        onPick(c.id);
                        setOpen(false);
                      }}
                      style={({ pressed }) => [styles.colorItem, pressed && { transform: [{ scale: 0.92 }] }]}
                    >
                      <View style={[styles.colorRing, on && { borderColor: '#FDE68A' }, other ? { opacity: 0.35 } : null]}>
                        <Token color={c.color} size={46} />
                      </View>
                      <T style={styles.colorName} numberOfLines={1} maxFontSizeMultiplier={F}>
                        {on ? t('party.you') : other ? nameOf(other) : ''}
                      </T>
                    </Pressable>
                  );
                })}
              </View>
            </LinearGradient>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/** A small picture of a map's board: every city in its country's colour with the flag, the rest dark. */
export function BizMapPreview({ id, size, look, lookNo, dice }: { id: BizMapId; size: number; /** Board look to show (Create preview). */ look?: 'grout' | 'gold'; /** Premium board look 1–12. */ lookNo?: number; /** Show two dice in the middle (Store preview). */ dice?: boolean }) {
  const { t } = useTranslation();
  const L = bizLook(lookNo);
  const still = useRef(new Animated.Value(0)).current;
  const map = BIZ_MAPS[id];
  // The squares fit inside the frame; the frame's corners follow the squares' corners.
  const inner = size - BORDER * 2;
  const u = inner / 13;
  const c = u * 2;
  const rect = (i: number) => {
    if (i === 0) return { x: 0, y: 0, w: c, h: c };
    if (i < 10) return { x: c + (i - 1) * u, y: 0, w: u, h: c };
    if (i === 10) return { x: c + 9 * u, y: 0, w: c, h: c };
    if (i < 20) return { x: c + 9 * u, y: c + (i - 11) * u, w: c, h: u };
    if (i === 20) return { x: c + 9 * u, y: c + 9 * u, w: c, h: c };
    if (i < 30) return { x: c + (29 - i) * u, y: c + 9 * u, w: u, h: c };
    if (i === 30) return { x: 0, y: c + 9 * u, w: c, h: c };
    return { x: 0, y: c + (39 - i) * u, w: c, h: u };
  };
  const icon = (i: number) => {
    const k = BIZ_BOARD[i].k;
    return k === 'air' ? '✈️' : k === 'util' ? (i === 12 ? '⚡' : '💧') : k === 'treasure' ? '🧰' : k === 'surprise' ? '❓' : k === 'tax' ? '💸' : i === 0 ? '▶' : i === 10 ? '🚔' : i === 20 ? '🏝️' : i === 30 ? '👮' : '';
  };
  return (
    <View>
      <View style={{ width: size, height: size, borderRadius: look === 'grout' ? u * 0.16 + 2.5 : look === 'gold' ? 3 : 12, overflow: 'hidden', borderWidth: BORDER, borderColor: L ? L.edge : look === 'gold' ? '#D4A017' : '#F0ABFC' }}>
        <LinearGradient colors={L ? [L.bg, L.bg] : ['#05010F', '#1A0533']} style={StyleSheet.absoluteFill} />
        {BIZ_BOARD.map((_, i) => {
          const r = rect(i);
          const gi = bizTileGroup(map, i);
          const grp = gi >= 0 ? map.groups[gi] : null;
          return (
            <View
              key={i}
              style={[
                { position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, borderWidth: 0.5, borderColor: '#05010F', backgroundColor: grp ? grp.color : '#1A0B33', alignItems: 'center', justifyContent: 'center' },
                look === 'grout' ? { left: r.x + 1, top: r.y + 1, width: r.w - 2, height: r.h - 2, borderRadius: u * 0.16, borderWidth: 1, borderColor: L ? L.line : '#F0ABFC' } : look === 'gold' ? { borderWidth: 0.8, borderColor: L ? L.line : '#D4A017' } : null,
                L && { backgroundColor: grp ? L.tile : i % 10 === 0 ? L.corner : L.special, borderColor: L.line, overflow: 'hidden' },
              ]}
            >
              {L && grp ? <View style={[{ position: 'absolute', backgroundColor: grp.color }, i < 10 ? { left: 0, right: 0, top: 0, height: u * 0.3 } : i < 20 ? { right: 0, top: 0, bottom: 0, width: u * 0.3 } : i < 30 ? { left: 0, right: 0, bottom: 0, height: u * 0.3 } : { left: 0, top: 0, bottom: 0, width: u * 0.3 }]} /> : null}
              <T style={{ fontSize: u * 0.5, lineHeight: u * 0.62 }} maxFontSizeMultiplier={F}>
                {grp ? grp.flag : icon(i)}
              </T>
            </View>
          );
        })}
        <View style={[{ position: 'absolute', left: c, top: c, width: inner - 2 * c, height: inner - 2 * c, alignItems: 'center', justifyContent: 'center' }, L && { backgroundColor: L.centre, overflow: 'hidden' }]}>
          {L ? <CentreArt look={L} /> : null}
          <T style={[styles.mapTitle, L && { color: L.title, textShadowColor: L.titleEdge, textShadowRadius: 3 }, { fontSize: size * 0.07, lineHeight: size * 0.09 }]} maxFontSizeMultiplier={F}>
            {t('party.biz.title').toUpperCase()}
          </T>
          {dice ? (
            <View style={[styles.diceRow, { marginVertical: u * 0.3 }]}>
              <Die n={5} size={u * 1.15} spin={still} look={L} />
              <Die n={3} size={u * 1.15} spin={still} look={L} />
            </View>
          ) : (
            <T style={[styles.mapSub, L && { color: inkOn(L.centre) }, { marginTop: 0 }]} maxFontSizeMultiplier={F}>
              {t(`party.biz.map_${id}`)}
            </T>
          )}
        </View>
      </View>
    </View>
  );
}
