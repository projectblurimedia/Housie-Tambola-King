import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGradient, Path, Rect, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { Row, T } from '@/components/ui';
import { colOf, floorOf, HUNT_COLS, HUNT_FLOORS, HUNT_SPOTS, huntPointAt, huntTravel, isCorner } from '@/game/engine/hunt';
import type { HuntWalk, PartyPlayer, PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { RoundBar } from './PartyCommon';
import { GoldFrame } from './Premium';

const AV = 30;

/** The building's measurements for a given width. */
function useLayout(width: number) {
  return useMemo(() => {
    const W = Math.min(width - spacing.md * 2, 420);
    const padX = 14;
    const colW = (W - padX * 2) / HUNT_COLS;
    const FH = Math.round(colW * 1.5);
    const roof = 38;
    const ground = 34;
    const H = roof + FH * HUNT_FLOORS + ground;
    /** Pixel x of a column (2.5 = the stairs / door). */
    const px = (x: number) => padX + (x + 0.5) * colW;
    /** Pixel y of the floor line where people stand (f may be fractional on the stairs). */
    const floorY = (f: number) => roof + (HUNT_FLOORS - f) * FH - 8;
    return { W, H, padX, colW, FH, roof, ground, px, floorY };
  }, [width]);
}
type Layout = ReturnType<typeof useLayout>;

/** A small cartoon gun (badge on the hunter, and where it lay). */
function GunIcon({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M2 8 h15 l2 -2 h3 v5 h-3 l-1 1 h-5 l-1 2 h-3 l-1 5 h-4 l1 -6 h-3 Z" fill="#1F2937" stroke="#F8FAFC" strokeWidth={1.2} strokeLinejoin="round" />
      <Rect x={4} y={9} width={9} height={1.6} rx={0.8} fill="#94A3B8" />
    </Svg>
  );
}

/**
 * The apartment (drawn once): sky, trees, a three-floor building covered in creepers with lit
 * windows, a stairwell in the middle, a bush at every spot (bigger ones with flowers at the
 * corners), the grass and the front door.
 */
const Building = React.memo(function Building({ L }: { L: Layout }) {
  const { W, H, padX, colW, FH, roof, px, floorY } = L;
  const left = padX - 6;
  const right = W - padX + 6;
  const groundY = roof + FH * HUNT_FLOORS;
  const bush = (cx: number, cy: number, r: number, corner: boolean, key: string) => (
    <G key={key}>
      <Ellipse cx={cx} cy={cy + 2} rx={r * 1.5} ry={r * 0.35} fill="rgba(0,0,0,0.18)" />
      <Circle cx={cx - r * 0.85} cy={cy - r * 0.45} r={r * 0.75} fill="#15803D" />
      <Circle cx={cx + r * 0.85} cy={cy - r * 0.45} r={r * 0.75} fill="#15803D" />
      <Circle cx={cx} cy={cy - r * 0.8} r={r} fill="url(#bush)" />
      <Circle cx={cx - r * 0.5} cy={cy - r * 0.3} r={r * 0.65} fill="url(#bush)" />
      <Circle cx={cx + r * 0.55} cy={cy - r * 0.3} r={r * 0.6} fill="url(#bush)" />
      <Circle cx={cx - r * 0.3} cy={cy - r * 1.15} r={r * 0.22} fill="rgba(255,255,255,0.35)" />
      {corner ? (
        <>
          <Circle cx={cx - r * 0.6} cy={cy - r * 0.9} r={2.2} fill="#F472B6" />
          <Circle cx={cx + r * 0.4} cy={cy - r * 1.2} r={2.2} fill="#FDE047" />
          <Circle cx={cx + r * 0.9} cy={cy - r * 0.5} r={2.2} fill="#F472B6" />
        </>
      ) : null}
    </G>
  );
  return (
    <Svg width={W} height={H}>
      <Defs>
        <SvgGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#38BDF8" />
          <Stop offset="1" stopColor="#BAE6FD" />
        </SvgGradient>
        <SvgGradient id="wall" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#E9D8B4" />
          <Stop offset="0.5" stopColor="#FBF3E0" />
          <Stop offset="1" stopColor="#E2CFA6" />
        </SvgGradient>
        <SvgGradient id="stair" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#B59A6A" />
          <Stop offset="1" stopColor="#9C8152" />
        </SvgGradient>
        <SvgGradient id="bush" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#86EFAC" />
          <Stop offset="0.5" stopColor="#22C55E" />
          <Stop offset="1" stopColor="#166534" />
        </SvgGradient>
        <SvgGradient id="grass" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#4ADE80" />
          <Stop offset="1" stopColor="#15803D" />
        </SvgGradient>
        <SvgGradient id="win" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FEF9C3" />
          <Stop offset="1" stopColor="#FDE68A" />
        </SvgGradient>
      </Defs>
      <Rect x={0} y={0} width={W} height={H} rx={18} fill="url(#sky)" />
      {/* Clouds + trees behind */}
      <G fill="rgba(255,255,255,0.85)">
        <Ellipse cx={W * 0.18} cy={18} rx={22} ry={8} />
        <Ellipse cx={W * 0.25} cy={14} rx={14} ry={8} />
        <Ellipse cx={W * 0.8} cy={22} rx={20} ry={7} />
      </G>
      <G>
        <Circle cx={6} cy={groundY - FH * 0.9} r={FH * 0.55} fill="#16A34A" />
        <Circle cx={W - 6} cy={groundY - FH * 1.1} r={FH * 0.6} fill="#16A34A" />
        <Circle cx={W - 2} cy={groundY - FH * 0.4} r={FH * 0.45} fill="#15803D" />
      </G>
      {/* Roof: parapet with pots */}
      <Rect x={left - 4} y={roof - 12} width={right - left + 8} height={12} rx={3} fill="#B45309" />
      <Rect x={left - 4} y={roof - 12} width={right - left + 8} height={3} rx={1.5} fill="#F59E0B" />
      {[0.15, 0.4, 0.62, 0.85].map((k, i) => (
        <G key={`pot${i}`}>
          <Path d={`M${left + (right - left) * k - 7} ${roof - 12} l2 -9 h10 l2 9 Z`} fill="#C2410C" />
          <Circle cx={left + (right - left) * k} cy={roof - 24} r={8} fill="url(#bush)" />
        </G>
      ))}
      {/* Walls */}
      <Rect x={left} y={roof} width={right - left} height={FH * HUNT_FLOORS} fill="url(#wall)" stroke="#8B6B3E" strokeWidth={2} />
      {/* Stairwell in the middle */}
      <Rect x={px(2.5) - colW * 0.42} y={roof} width={colW * 0.84} height={FH * HUNT_FLOORS} fill="url(#stair)" />
      {Array.from({ length: HUNT_FLOORS }, (_, f) => {
        const top = floorY(f + 1) + 8;
        const bottom = floorY(f);
        const steps = 6;
        const x0 = px(2.5) - colW * 0.36;
        const x1 = px(2.5) + colW * 0.36;
        let d = `M${x0} ${bottom}`;
        for (let i = 0; i < steps; i++) {
          const y = bottom - ((bottom - top) * (i + 1)) / steps;
          const x = x0 + ((x1 - x0) * (i + 1)) / steps;
          d += ` V${y} H${x}`;
        }
        return <Path key={`st${f}`} d={d} fill="none" stroke="#6B4F2A" strokeWidth={2} strokeLinejoin="round" />;
      })}
      {/* Windows behind each spot (not the stairs) */}
      {Array.from({ length: HUNT_SPOTS }, (_, s) => {
        const f = floorOf(s);
        const x = px(colOf(s));
        const y = floorY(f) - FH * 0.78;
        return (
          <G key={`w${s}`}>
            <Rect x={x - colW * 0.26} y={y} width={colW * 0.52} height={FH * 0.38} rx={3} fill="url(#win)" stroke="#8B6B3E" strokeWidth={1.4} />
            <Path d={`M${x} ${y} V${y + FH * 0.38} M${x - colW * 0.26} ${y + FH * 0.19} H${x + colW * 0.26}`} stroke="#8B6B3E" strokeWidth={1} />
          </G>
        );
      })}
      {/* Floor slabs */}
      {Array.from({ length: HUNT_FLOORS }, (_, f) => (
        <G key={`sl${f}`}>
          <Rect x={left - 3} y={floorY(f) + 2} width={right - left + 6} height={7} rx={2} fill="#92400E" />
          <Rect x={left - 3} y={floorY(f) + 2} width={right - left + 6} height={2} rx={1} fill="#D97706" />
        </G>
      ))}
      {/* Creepers hanging from the slabs */}
      {Array.from({ length: HUNT_FLOORS }, (_, f) =>
        [0.06, 0.32, 0.68, 0.94].map((k, i) => {
          const x = left + (right - left) * k;
          const y0 = (f === HUNT_FLOORS - 1 ? roof : floorY(f + 1) + 9);
          const len = FH * (0.35 + ((i + f) % 3) * 0.12);
          return (
            <G key={`v${f}${i}`}>
              <Path d={`M${x} ${y0} q4 ${len / 3} -2 ${len * 0.66} q-3 ${len / 4} 1 ${len / 3}`} stroke="#15803D" strokeWidth={2} fill="none" />
              <Circle cx={x + 2} cy={y0 + len * 0.3} r={3} fill="#22C55E" />
              <Circle cx={x - 2} cy={y0 + len * 0.62} r={3} fill="#4ADE80" />
              <Circle cx={x} cy={y0 + len * 0.95} r={2.6} fill="#22C55E" />
            </G>
          );
        }),
      )}
      {/* Grass + the front door */}
      <Rect x={0} y={groundY + 6} width={W} height={H - groundY - 6} rx={0} fill="url(#grass)" />
      <Path
        d={Array.from({ length: Math.floor(W / 7) }, (_, i) => `M${i * 7 + 2} ${groundY + 10} l2 -7 l2 7`).join(' ')}
        fill="#16A34A"
      />
      <Path d={`M${px(2.5) - 13} ${groundY + 8} V${floorY(0) - FH * 0.5} a13 13 0 0 1 26 0 V${groundY + 8} Z`} fill="#7C2D12" stroke="#451A03" strokeWidth={1.5} />
      <Circle cx={px(2.5) + 7} cy={floorY(0) - FH * 0.2} r={1.6} fill="#FDE68A" />
      {/* Bushes at every spot */}
      {Array.from({ length: HUNT_SPOTS }, (_, s) => bush(px(colOf(s)), floorY(floorOf(s)), Math.min(colW * 0.24, 14), isCorner(s), `b${s}`))}
    </Svg>
  );
});

type Walker = { id: string; walk: HuntWalk; kind: 'hunter' | 'player' | 'hiding' | 'out' };

/** Everyone who stands or walks on the building; moves smoothly in step with the server clock. */
function Walkers({ L, walkers, players, meId, serverSec }: { L: Layout; walkers: Walker[]; players: PartyPlayer[]; meId: string; serverSec: (now: number) => number }) {
  const [, setFrame] = useState(0);
  const moving = walkers.some((w) => w.walk.arrive > serverSec(Date.now()));
  useEffect(() => {
    if (!moving) return;
    let raf = 0;
    const step = () => {
      setFrame((n) => (n + 1) % 1000000);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [moving]);
  const now = serverSec(Date.now());
  // People on the same spot stand side by side.
  const placed = walkers.map((w) => ({ w, p: huntPointAt(w.walk.from, w.walk.to, now - w.walk.at) }));
  return (
    <>
      {placed.map(({ w, p }, i) => {
        const same = placed.filter((o) => Math.abs(o.p.x - p.x) < 0.2 && Math.abs(o.p.f - p.f) < 0.05);
        const k = same.findIndex((o) => o.w.id === w.id);
        const off = (k - (same.length - 1) / 2) * (AV * 0.55);
        const player = players.find((x) => x.userId === w.id);
        const isMe = w.id === meId;
        const ring = w.kind === 'hunter' ? ['#FCA5A5', '#DC2626'] : w.kind === 'hiding' ? ['#86EFAC', '#15803D'] : w.kind === 'out' ? ['#9CA3AF', '#4B5563'] : isMe ? ['#FFF1A8', '#D4A017'] : ['#FFFFFF', '#CBD5E1'];
        return (
          <View
            key={w.id + i}
            pointerEvents="none"
            style={[styles.walker, { left: L.px(p.x) - AV / 2 + off, top: L.floorY(p.f) - AV - 6, zIndex: isMe ? 3 : 2 }]}
          >
            <LinearGradient colors={ring as [string, string]} style={[styles.walkerRing, w.kind === 'out' && { opacity: 0.8 }]}>
              <Avatar avatarKey={player?.avatarKey ?? 'a1'} size={AV - 4} />
            </LinearGradient>
            {w.kind === 'hiding' ? (
              <T style={styles.leaf} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                🌿
              </T>
            ) : null}
            {w.kind === 'hunter' ? (
              <View style={styles.gunBadge}>
                <GunIcon size={16} />
              </View>
            ) : null}
            {w.kind === 'out' ? (
              <View style={styles.outBadge}>
                <Ionicons name="close" size={12} color="#fff" />
              </View>
            ) : null}
            <View style={[styles.nameTag, isMe && { backgroundColor: '#B45309' }]}>
              <T style={styles.nameTagText} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {isMe ? '★' : (player?.name ?? '').split(' ')[0]}
              </T>
            </View>
          </View>
        );
      })}
    </>
  );
}

/** A shot: a flash + 💥 on the bush. */
function ShotBurst({ x, y }: { x: number; y: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(a, { toValue: 1, duration: 750, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [a]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.burst,
        { left: x - 30, top: y - 44, opacity: a.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }), transform: [{ scale: a.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.3, 1.3, 1] }) }] },
      ]}
    >
      <T style={{ fontSize: 34, lineHeight: 42 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
        💥
      </T>
    </Animated.View>
  );
}

/**
 * Hide & Hunt (owner, 2026-12-02): everyone starts at the door of a three-floor apartment covered
 * in grass. Search: tap a spot to walk there — the gun is in one of the corners. Whoever gets it
 * hunts; everyone else dresses in grass and hides (tap a bush). The hunter walks to bushes and
 * shoots: whoever hides there is out. Most hits after the rounds wins.
 */
export function HuntBoard({
  state,
  seconds,
  serverSec,
  onGo,
}: {
  state: PartyState;
  seconds: number;
  serverSec: (now: number) => number;
  onGo: (spot: number) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const L = useLayout(width);
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const players = state.players;
  const nameOf = (id?: string | null) => (id === me ? t('party.you') : players.find((p) => p.userId === id)?.name ?? '');
  const pos = (s.pos ?? {}) as unknown as Record<string, HuntWalk>;
  const hunter = s.hunter;
  const iHunt = hunter === me;
  const killed = s.killed ?? [];
  const iOut = killed.includes(me);
  // My hiding spot (secret, from the server) — a tap changes it at once here.
  const [myHide, setMyHide] = useState<number | null>(null);
  useEffect(() => setMyHide(null), [g.roundNo, g.phase]);
  const hideSpot = myHide ?? state.me.pick;
  // My walk shows at once on a tap (the server's copy takes over when it arrives).
  const [local, setLocal] = useState<HuntWalk | null>(null);
  const serverMine = pos[me];
  const myWalk = local && (!serverMine || serverMine.to !== local.to || serverMine.at < local.at - 1) ? local : serverMine;
  useEffect(() => setLocal(null), [g.roundNo, g.phase]);
  const nowSec = serverSec(Date.now());
  const walking = !!myWalk && myWalk.arrive > nowSec + 0.2;

  // Shots: a 💥 on the bush for each new one (and a sound).
  const log = s.log ?? [];
  const [burst, setBurst] = useState<{ spot: number; key: number } | null>(null);
  const seenShots = useRef(log.length);
  useEffect(() => {
    if (log.length > seenShots.current) {
      const last = log[log.length - 1];
      setBurst({ spot: last.spot, key: Date.now() });
      playGameSound('cut');
      if (last.hits.length) setTimeout(() => playGameSound(last.hits.includes(me) ? 'wrong' : 'right'), 350);
    }
    seenShots.current = log.length;
  }, [log.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (g.phase === 'hide') playGameSound('reveal');
  }, [g.phase, g.roundNo]);

  // Who stands where.
  const walkers: Walker[] = [];
  const stand = (spot: number): HuntWalk => ({ from: spot, to: spot, at: 0, arrive: 0 });
  if (g.phase === 'search') {
    for (const p of players.filter((x) => x.active)) {
      const w = p.userId === me ? myWalk : pos[p.userId];
      if (w) walkers.push({ id: p.userId, walk: w, kind: 'player' });
    }
  } else {
    if (hunter && pos[hunter]) walkers.push({ id: hunter, walk: iHunt && myWalk ? myWalk : pos[hunter], kind: 'hunter' });
    if (g.phase === 'reveal') {
      for (const [id, spot] of Object.entries(s.hides ?? {})) {
        if (spot === null || spot === undefined) continue;
        walkers.push({ id, walk: stand(spot), kind: killed.includes(id) ? 'out' : 'hiding' });
      }
    } else {
      // Found players show where they were found.
      for (const e of log) for (const id of e.hits) if (id !== me) walkers.push({ id, walk: stand(e.spot), kind: 'out' });
      if (!iHunt && hideSpot !== null && hideSpot !== undefined) walkers.push({ id: me, walk: stand(hideSpot), kind: iOut ? 'out' : 'hiding' });
    }
  }

  const canTap =
    (g.phase === 'search' && !walking) ||
    (g.phase === 'hide' && !iHunt) ||
    (g.phase === 'hunt' && iHunt && !walking && s.aim == null && (s.shots ?? 0) > 0);

  const tap = (spot: number) => {
    if (!canTap) return;
    if (g.phase === 'hide') {
      if (spot === s.gunAt) return;
      setMyHide(spot);
      playGameSound('step');
      onGo(spot).then((ok) => {
        if (!ok) setMyHide(null);
      });
      return;
    }
    const from = myWalk?.to ?? -1;
    if (from === spot) return;
    const at = serverSec(Date.now());
    setLocal({ from, to: spot, at, arrive: at + huntTravel(from, spot) });
    playGameSound('step');
    onGo(spot).then((ok) => {
      if (!ok) setLocal(null);
    });
  };

  const hiders = players.filter((p) => p.active && p.userId !== hunter);
  const left = hiders.filter((p) => !killed.includes(p.userId)).length;
  const banner = (() => {
    if (g.phase === 'search') return { icon: '🔍', title: t('party.hunt.searchTitle'), sub: t('party.hunt.searchSub') };
    if (g.phase === 'hide') return iHunt ? { icon: '🙈', title: t('party.hunt.youGotGun'), sub: t('party.hunt.countSub') } : { icon: '🌿', title: t('party.hunt.hideTitle', { name: nameOf(hunter) }), sub: t('party.hunt.hideSub') };
    if (g.phase === 'hunt')
      return iHunt
        ? { icon: '🎯', title: t('party.hunt.huntTitle'), sub: t('party.hunt.huntSub', { count: left }) }
        : iOut
          ? { icon: '😵', title: t('party.hunt.youFound'), sub: t('party.hunt.watchSub') }
          : { icon: '🤫', title: t('party.hunt.stayStill'), sub: t('party.hunt.stillSub', { name: nameOf(hunter) }) };
    return { icon: '🏁', title: t('party.hunt.roundOver'), sub: t('party.hunt.roundSummary', { name: nameOf(hunter), count: killed.length }) };
  })();

  const spotTop = (spot: number) => L.floorY(floorOf(spot)) - L.FH * 0.62;

  return (
    <View>
      <RoundBar state={state} seconds={seconds} label={g.phase === 'reveal' ? t('party.nextRoundIn', { count: seconds }) : undefined} />

      {/* What to do now */}
      <LinearGradient colors={g.phase === 'hunt' ? ['#7F1D1D', '#B91C1C'] : ['#14532D', '#15803D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner}>
        <T style={{ fontSize: 26, lineHeight: 32 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {banner.icon}
        </T>
        <View style={{ flex: 1 }}>
          <T style={styles.bannerTitle} numberOfLines={1}>
            {banner.title}
          </T>
          <T variant="tiny" color="rgba(255,255,255,0.88)" numberOfLines={2}>
            {banner.sub}
          </T>
        </View>
        {g.phase === 'hunt' ? (
          <View style={styles.shots}>
            {Array.from({ length: Math.max(0, s.shots ?? 0) }, (_, i) => (
              <View key={i} style={styles.bullet} />
            ))}
          </View>
        ) : null}
      </LinearGradient>

      {/* The building */}
      <View style={{ width: L.W, height: L.H, alignSelf: 'center', marginTop: spacing.md, borderRadius: 18, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(253,230,138,0.7)' }}>
        <Building L={L} />
        {/* Searched corners (no gun there) and where the gun lay */}
        {(s.searched ?? []).map((spot) => (
          <View key={`x${spot}`} pointerEvents="none" style={[styles.searched, { left: L.px(colOf(spot)) - 9, top: spotTop(spot) - 4 }]}>
            <Ionicons name="close" size={12} color="#fff" />
          </View>
        ))}
        {/* Tap areas */}
        {Array.from({ length: HUNT_SPOTS }, (_, spot) => {
          const mine = g.phase === 'hide' && !iHunt && hideSpot === spot;
          return (
            <Pressable
              key={`t${spot}`}
              disabled={!canTap}
              onPress={() => tap(spot)}
              style={({ pressed }) => [
                styles.spot,
                { left: L.px(colOf(spot)) - L.colW * 0.45, top: spotTop(spot), width: L.colW * 0.9, height: L.FH * 0.68 },
                (pressed || mine) && canTap && { backgroundColor: 'rgba(255,255,255,0.22)', borderColor: '#FDE68A' },
              ]}
            />
          );
        })}
        <Walkers L={L} walkers={walkers} players={players} meId={me} serverSec={serverSec} />
        {burst ? <ShotBurst key={burst.key} x={L.px(colOf(burst.spot))} y={L.floorY(floorOf(burst.spot))} /> : null}
        {/* The hunter counts with eyes shut while the others hide */}
        {g.phase === 'hide' && iHunt ? (
          <View style={styles.eyesShut}>
            <T style={{ fontSize: 54, lineHeight: 64 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              🙈
            </T>
            <T style={styles.count} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {seconds}
            </T>
            <T variant="small" color="#fff" center>
              {t('party.hunt.counting')}
            </T>
          </View>
        ) : null}
      </View>

      {g.phase === 'reveal' ? (
        <GoldFrame radius={18} style={{ marginTop: spacing.md }} colors={['#052E16', '#14532D', '#166534']} innerStyle={{ padding: spacing.md, gap: 6 }}>
          <Row gap={spacing.sm}>
            <View style={styles.revealGun}>
              <GunIcon size={20} />
            </View>
            <T variant="bodyMedium" color="#fff" style={{ flex: 1 }}>
              {t('party.hunt.hunterGot', { name: nameOf(hunter), count: killed.length })}
            </T>
          </Row>
          {hiders.map((p) => {
            const out = killed.includes(p.userId);
            return (
              <Row key={p.userId} gap={spacing.sm}>
                <Avatar avatarKey={p.avatarKey} size={26} />
                <T variant="small" color="#fff" style={{ flex: 1 }} numberOfLines={1}>
                  {nameOf(p.userId)}
                </T>
                <T variant="smallBold" color={out ? '#FCA5A5' : '#86EFAC'}>
                  {out ? t('party.hunt.found') : t('party.hunt.survived')}
                </T>
              </Row>
            );
          })}
        </GoldFrame>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.6)' },
  bannerTitle: { fontFamily: fonts.display, fontSize: 16, lineHeight: 21, color: '#fff' },
  shots: { flexDirection: 'row', flexWrap: 'wrap', width: 56, gap: 3, justifyContent: 'flex-end' },
  bullet: { width: 6, height: 13, borderRadius: 3, backgroundColor: '#FBBF24', borderWidth: 1, borderColor: '#92400E' },
  spot: { position: 'absolute', borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent' },
  walker: { position: 'absolute', width: AV, alignItems: 'center' },
  walkerRing: { padding: 2, borderRadius: AV / 2 },
  leaf: { position: 'absolute', top: -10, fontSize: 14, lineHeight: 18 },
  gunBadge: { position: 'absolute', right: -10, top: -6, backgroundColor: '#FDE68A', borderRadius: 10, padding: 1, borderWidth: 1, borderColor: '#92400E' },
  outBadge: { position: 'absolute', right: -4, top: -4, width: 16, height: 16, borderRadius: 8, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff' },
  nameTag: { marginTop: -3, paddingHorizontal: 4, borderRadius: 5, backgroundColor: 'rgba(15,23,42,0.85)', maxWidth: AV + 26 },
  nameTagText: { fontFamily: fonts.bold, fontSize: 8.5, lineHeight: 11, color: '#fff' },
  searched: { position: 'absolute', width: 18, height: 18, borderRadius: 9, backgroundColor: 'rgba(127,29,29,0.85)', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff' },
  burst: { position: 'absolute', width: 60, alignItems: 'center', zIndex: 9 },
  eyesShut: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5,15,8,0.86)', alignItems: 'center', justifyContent: 'center', gap: 4, zIndex: 10 },
  count: { fontFamily: fonts.display, fontSize: 40, lineHeight: 48, color: '#FDE68A' },
  revealGun: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
});
