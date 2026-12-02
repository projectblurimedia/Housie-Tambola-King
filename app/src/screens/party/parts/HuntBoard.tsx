import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { HUNT_H, HUNT_MAP, HUNT_W, inBush, SEE_IN_BUSH, shoot, spawnPoint, walk } from '@/game/engine/hunt';
import type { PartyPlayer, PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { fonts } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** Tiles across the screen. */
const VIEW_TILES = 9;
const SHIRTS = ['#F97316', '#3B82F6', '#EC4899', '#A855F7', '#EAB308', '#14B8A6', '#EF4444', '#84CC16', '#06B6D4', '#F43F5E'];

type Vec = { x: number; y: number };
type Remote = { x: number; y: number; tx: number; ty: number; fx: number; m: boolean; last: number };
type Look = 'normal' | 'grass' | 'hunter' | 'ghost';

// ----------------------------------------------------------------------------- the map art

/** Ground: grass, room floors, walls, the fence, tree trunks, the gate (drawn once). */
const Ground = React.memo(function Ground({ T: t }: { T: number }) {
  const W = HUNT_W * t;
  const H = HUNT_H * t;
  let floor = '';
  let wall = '';
  let wallTop = '';
  let fence = '';
  let dots = '';
  HUNT_MAP.forEach((row, y) => {
    [...row].forEach((c, x) => {
      const X = x * t;
      const Y = y * t;
      if (c === '.' || c === 'D' || c === 'S') floor += `M${X} ${Y}h${t}v${t}h${-t}Z`;
      if (c === '#') {
        wall += `M${X} ${Y}h${t}v${t}h${-t}Z`;
        wallTop += `M${X} ${Y}h${t}v${t * 0.28}h${-t}Z`;
      }
      if (c === 'F') fence += `M${X + t * 0.08} ${Y + t * 0.08}h${t * 0.84}v${t * 0.84}h${-t * 0.84}Z`;
      if (c === ',' && (x * 7 + y * 3) % 4 === 0) dots += `M${X + t * 0.3} ${Y + t * 0.6}l${t * 0.06} ${-t * 0.18}l${t * 0.06} ${t * 0.18}M${X + t * 0.62} ${Y + t * 0.35}l${t * 0.05} ${-t * 0.15}l${t * 0.05} ${t * 0.15}`;
    });
  });
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="g" cx="50%" cy="50%" r="70%">
          <Stop offset="0" stopColor="#65C26B" />
          <Stop offset="1" stopColor="#3E9447" />
        </RadialGradient>
        <SvgGradient id="fl" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F3E2BF" />
          <Stop offset="1" stopColor="#DCC499" />
        </SvgGradient>
      </Defs>
      <Rect x={0} y={0} width={W} height={H} fill="url(#g)" />
      <Path d={dots} stroke="#2F7A38" strokeWidth={Math.max(1, t / 22)} fill="none" />
      <Path d={floor} fill="url(#fl)" stroke="rgba(120,90,50,0.25)" strokeWidth={0.6} />
      <Path d={wall} fill="#7C5A3A" />
      <Path d={wallTop} fill="#A47B52" />
      <Path d={fence} fill="#8B5E34" stroke="#5B3A1C" strokeWidth={1.2} />
    </Svg>
  );
});

/** Bush tops + tree canopies, drawn over the people (so they hide inside). */
const Canopy = React.memo(function Canopy({ T: t }: { T: number }) {
  const W = HUNT_W * t;
  const H = HUNT_H * t;
  const items: React.ReactNode[] = [];
  HUNT_MAP.forEach((row, y) => {
    [...row].forEach((c, x) => {
      const cx = x * t + t / 2;
      const cy = y * t + t / 2;
      if (c === 'B' || c === 'G') {
        items.push(
          <G key={`b${x}-${y}`}>
            <Circle cx={cx - t * 0.22} cy={cy + t * 0.08} r={t * 0.36} fill="#15803D" />
            <Circle cx={cx + t * 0.24} cy={cy + t * 0.06} r={t * 0.34} fill="#16A34A" />
            <Circle cx={cx} cy={cy - t * 0.14} r={t * 0.4} fill="url(#bush)" />
            <Circle cx={cx - t * 0.12} cy={cy - t * 0.28} r={t * 0.09} fill="rgba(255,255,255,0.35)" />
          </G>,
        );
      }
      if (c === 'T') {
        items.push(
          <G key={`t${x}-${y}`}>
            <Circle cx={cx + t * 0.12} cy={cy + t * 0.14} r={t * 0.78} fill="rgba(0,0,0,0.18)" />
            <Circle cx={cx} cy={cy} r={t * 0.78} fill="url(#tree)" />
            <Circle cx={cx - t * 0.25} cy={cy - t * 0.25} r={t * 0.22} fill="rgba(255,255,255,0.18)" />
          </G>,
        );
      }
    });
  });
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="bush" cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#86EFAC" />
          <Stop offset="0.55" stopColor="#22C55E" />
          <Stop offset="1" stopColor="#166534" />
        </RadialGradient>
        <RadialGradient id="tree" cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#4ADE80" />
          <Stop offset="0.6" stopColor="#15803D" />
          <Stop offset="1" stopColor="#14532D" />
        </RadialGradient>
      </Defs>
      {items}
    </Svg>
  );
});

/** A cartoon gun. */
function Gun({ size }: { size: number }) {
  return (
    <Svg width={size} height={size * 0.6} viewBox="0 0 40 24">
      <Path d="M2 6 h28 l3 -3 h5 v8 h-5 l-2 2 h-9 l-2 3 h-5 l-2 7 h-7 l2 -9 h-6 Z" fill="#111827" stroke="#F8FAFC" strokeWidth={1.6} strokeLinejoin="round" />
      <Rect x={5} y={8} width={16} height={2.4} rx={1.2} fill="#64748B" />
    </Svg>
  );
}

// ----------------------------------------------------------------------------- people

/**
 * A cartoon person seen from the front: swinging legs when walking, a shirt in their colour, their
 * photo as the face. Grass clothes = leafy body + leaf crown; the hunter = red cap + gun; hit = a
 * floating ghost.
 */
function Person({ size, avatarKey, shirt, look, moving, left, label, me }: { size: number; avatarKey: string; shirt: string; look: Look; moving: boolean; left: boolean; label: string; me: boolean }) {
  const swing = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!moving || look === 'ghost') {
      swing.stopAnimation();
      swing.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(swing, { toValue: 1, duration: 140, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(swing, { toValue: -1, duration: 280, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(swing, { toValue: 0, duration: 140, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [moving, look, swing]);
  useEffect(() => {
    if (look !== 'ghost') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [look, bob]);
  const s = size;
  const head = s * 0.56;
  const legA = swing.interpolate({ inputRange: [-1, 1], outputRange: ['-28deg', '28deg'] });
  const legB = swing.interpolate({ inputRange: [-1, 1], outputRange: ['28deg', '-28deg'] });
  const body = look === 'grass' ? '#16A34A' : look === 'ghost' ? 'rgba(255,255,255,0.85)' : shirt;
  return (
    <View style={{ width: s, height: s * 1.35, alignItems: 'center' }} pointerEvents="none">
      <View style={[styles.shadow, { width: s * 0.7, height: s * 0.2, borderRadius: s, top: s * 1.2 }]} />
      {look === 'ghost' ? (
        <Animated.View style={{ alignItems: 'center', transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -s * 0.12] }) }] }}>
          <View style={[styles.ghost, { width: s * 0.8, height: s * 1.05, borderTopLeftRadius: s * 0.4, borderTopRightRadius: s * 0.4 }]}>
            <T style={{ fontSize: s * 0.42, lineHeight: s * 0.52, marginTop: s * 0.14 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              😵
            </T>
          </View>
        </Animated.View>
      ) : (
        <View style={{ alignItems: 'center', transform: [{ scaleX: left ? -1 : 1 }] }}>
          {/* legs */}
          <View style={{ position: 'absolute', top: s * 0.86, flexDirection: 'row', gap: s * 0.08 }}>
            <Animated.View style={[styles.leg, { width: s * 0.15, height: s * 0.36, borderRadius: s * 0.08, transform: [{ translateY: -s * 0.15 }, { rotate: legA }, { translateY: s * 0.15 }] }]} />
            <Animated.View style={[styles.leg, { width: s * 0.15, height: s * 0.36, borderRadius: s * 0.08, transform: [{ translateY: -s * 0.15 }, { rotate: legB }, { translateY: s * 0.15 }] }]} />
          </View>
          {/* body + arms */}
          <View style={{ marginTop: head * 0.82, width: s * 0.62, height: s * 0.5, borderRadius: s * 0.2, backgroundColor: body, borderWidth: 1.5, borderColor: 'rgba(0,0,0,0.35)' }}>
            {look === 'grass' ? (
              <>
                <View style={[styles.leaf, { left: -s * 0.06, top: s * 0.04, width: s * 0.26, height: s * 0.2, borderRadius: s * 0.1 }]} />
                <View style={[styles.leaf, { right: -s * 0.06, top: s * 0.16, width: s * 0.26, height: s * 0.2, borderRadius: s * 0.1 }]} />
                <View style={[styles.leaf, { left: s * 0.18, bottom: -s * 0.05, width: s * 0.26, height: s * 0.2, borderRadius: s * 0.1 }]} />
              </>
            ) : null}
          </View>
          <Animated.View style={[styles.arm, { top: head * 0.85, left: -s * 0.02, width: s * 0.13, height: s * 0.38, borderRadius: s * 0.07, backgroundColor: body, transform: [{ rotate: legB }] }]} />
          <View style={[styles.arm, { top: head * 0.85, right: -s * 0.02, width: s * 0.13, height: s * 0.38, borderRadius: s * 0.07, backgroundColor: body }]} />
          {look === 'hunter' ? (
            <View style={{ position: 'absolute', top: head * 1.05, right: -s * 0.42 }}>
              <Gun size={s * 0.62} />
            </View>
          ) : null}
          {/* head = their photo */}
          <View style={{ position: 'absolute', top: 0 }}>
            <View style={[styles.head, { borderRadius: head, borderColor: look === 'hunter' ? '#DC2626' : look === 'grass' ? '#15803D' : '#fff' }]}>
              <Avatar avatarKey={avatarKey} size={head} />
            </View>
            {look === 'grass' ? (
              <T style={{ position: 'absolute', top: -head * 0.42, left: head * 0.12, fontSize: head * 0.55, lineHeight: head * 0.7 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                🌿
              </T>
            ) : null}
            {look === 'hunter' ? <View style={[styles.cap, { width: head * 0.9, height: head * 0.3, top: -head * 0.08, left: head * 0.05, borderRadius: head * 0.2 }]} /> : null}
          </View>
        </View>
      )}
      <View style={[styles.tag, me && { backgroundColor: '#B45309' }]}>
        <T style={styles.tagText} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {label}
        </T>
      </View>
    </View>
  );
}

// ----------------------------------------------------------------------------- controls

/** The circular move pad (left, like BGMI): drag the knob any way to walk. */
function Joystick({ vec, size = 132 }: { vec: React.MutableRefObject<Vec>; size?: number }) {
  const knob = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const R = size / 2 - 24;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const { locationX, locationY } = e.nativeEvent;
          move(locationX - size / 2, locationY - size / 2);
        },
        onPanResponderMove: (e) => {
          const { locationX, locationY } = e.nativeEvent;
          move(locationX - size / 2, locationY - size / 2);
        },
        onPanResponderRelease: () => stop(),
        onPanResponderTerminate: () => stop(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  function move(dx: number, dy: number) {
    const d = Math.hypot(dx, dy);
    const k = d > R ? R / d : 1;
    knob.setValue({ x: dx * k, y: dy * k });
    vec.current = { x: (dx * k) / R, y: (dy * k) / R };
  }
  function stop() {
    vec.current = { x: 0, y: 0 };
    Animated.spring(knob, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: false }).start();
  }
  return (
    <View {...pan.panHandlers} style={[styles.joy, { width: size, height: size, borderRadius: size / 2 }]}>
      <View style={[styles.joyRing, { width: size - 20, height: size - 20, borderRadius: size }]} />
      {(['chevron-up', 'chevron-down', 'chevron-back', 'chevron-forward'] as const).map((n, i) => (
        <Ionicons key={n} name={n} size={14} color="rgba(255,255,255,0.55)" style={[styles.joyArrow, [{ top: 6 }, { bottom: 6 }, { left: 6 }, { right: 6 }][i]]} />
      ))}
      <Animated.View pointerEvents="none" style={[styles.knob, { transform: knob.getTranslateTransform() }]}>
        <LinearGradient colors={['rgba(255,255,255,0.95)', 'rgba(203,213,225,0.9)']} style={styles.knobInner} />
      </Animated.View>
    </View>
  );
}

// ----------------------------------------------------------------------------- the game

/**
 * Hide & Hunt (owner, 2026-12-02: a real-time game like BGMI, seen from above): walk anywhere with
 * the move pad through an apartment compound full of bushes. Search — the first to reach the hidden
 * gun becomes the hunter. Hide — everyone else, now in grass clothes, hides (bushes cover you; moving
 * inside one makes it rustle). Hunt — the hunter's FIRE button shoots where he faces; whoever the shot
 * hits is out. Positions stream phone to phone; the server rules on the gun, shots and hits.
 */
export function HuntBoard({
  state,
  seconds,
  serverSec,
  onPickup,
  onFire,
}: {
  state: PartyState;
  seconds: number;
  serverSec: (now: number) => number;
  onPickup: (x: number, y: number) => Promise<boolean>;
  onFire: (x: number, y: number, dx: number, dy: number, target: string | null) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const players = useMemo(() => state.players.filter((p) => p.active).sort((a, b) => a.seat - b.seat), [state.players]);
  const hunter = s.hunter;
  const iHunt = hunter === me;
  const killed = s.killed ?? [];
  const iOut = killed.includes(me);
  const phase = g.phase;
  const roundKey = `${g.id}:${g.roundNo}`;

  const [view, setView] = useState({ w: 0, h: 0 });
  const tile = view.w ? view.w / VIEW_TILES : 40;
  const SIZE = tile * 0.95;

  const lookOf = (id: string): Look => (killed.includes(id) ? 'ghost' : phase === 'search' || !hunter ? 'normal' : id === hunter ? 'hunter' : 'grass');
  const canMove = phase === 'search' || phase === 'reveal' || (phase === 'hide' && !iHunt) || (phase === 'hunt' && !iOut);

  // --------------------------------------------------------------- positions
  const seatIndex = (id: string) => Math.max(0, players.findIndex((p) => p.userId === id));
  const mePos = useRef<Vec>(spawnPoint(seatIndex(me)));
  const facing = useRef<Vec>({ x: 0, y: -1 });
  const joy = useRef<Vec>({ x: 0, y: 0 });
  const remote = useRef<Record<string, Remote>>({});
  const anims = useRef<Record<string, Animated.ValueXY>>({});
  const opac = useRef<Record<string, Animated.Value>>({});
  const rustle = useRef<Record<string, Animated.Value>>({});
  const cam = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const animOf = (id: string) => (anims.current[id] ??= new Animated.ValueXY({ x: 0, y: 0 }));
  const opacOf = (id: string) => (opac.current[id] ??= new Animated.Value(1));
  const rustleOf = (id: string) => (rustle.current[id] ??= new Animated.Value(0));
  const [moving, setMoving] = useState<Record<string, boolean>>({});
  const [left, setLeft] = useState<Record<string, boolean>>({});
  const [gunNear, setGunNear] = useState(false);
  const [shots, setShots] = useState<{ key: number; a: Vec; b: Vec }[]>([]);
  const [bubbles, setBubbles] = useState<{ key: number; id: string; text: string }[]>([]);

  // Back to the gate at the start of every round.
  useEffect(() => {
    mePos.current = spawnPoint(seatIndex(me));
    remote.current = {};
    for (const p of players) {
      const sp = spawnPoint(seatIndex(p.userId));
      if (p.userId !== me) remote.current[p.userId] = { x: sp.x, y: sp.y, tx: sp.x, ty: sp.y, fx: 0, m: false, last: Date.now() };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey]);

  // --------------------------------------------------------------- the live channel
  const channel = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const addShot = (a: Vec, b: Vec) => {
    const key = Date.now() + Math.random();
    setShots((l) => [...l.slice(-4), { key, a, b }]);
    setTimeout(() => setShots((l) => l.filter((x) => x.key !== key)), 260);
  };
  useEffect(() => {
    const ch = supabase.channel(`hunt:${g.id}`, { config: { private: true, broadcast: { self: false } } });
    ch.on('broadcast', { event: 'pos' }, ({ payload }) => {
      const p = payload as { u: string; x: number; y: number; fx: number; m: boolean };
      if (!p?.u || p.u === me) return;
      const r = remote.current[p.u];
      if (r) Object.assign(r, { tx: p.x, ty: p.y, fx: p.fx, m: p.m, last: Date.now() });
      else remote.current[p.u] = { x: p.x, y: p.y, tx: p.x, ty: p.y, fx: p.fx, m: p.m, last: Date.now() };
    });
    ch.on('broadcast', { event: 'shot' }, ({ payload }) => {
      const p = payload as { a: Vec; b: Vec };
      if (p?.a && p?.b) {
        addShot(p.a, p.b);
        playGameSound('cut');
      }
    });
    (async () => {
      await supabase.realtime.setAuth();
      ch.subscribe();
    })();
    channel.current = ch;
    return () => {
      channel.current = null;
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.id, me]);

  // --------------------------------------------------------------- the game loop
  const live = useRef({ phase, canMove, iHunt, hunter, killed, gun: s.gun, T: tile, view });
  live.current = { phase, canMove, iHunt, hunter, killed, gun: s.gun, T: tile, view };
  const pickingUp = useRef(0);
  const movingRef = useRef<Record<string, boolean>>({});
  const leftRef = useRef<Record<string, boolean>>({});
  const gunNearRef = useRef(false);
  useEffect(() => {
    let raf = 0;
    let last = Date.now();
    let lastSend = 0;
    let sentMoving = false;
    const step = () => {
      const now = Date.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const L = live.current;
      const t = L.T;
      // Me
      const j = joy.current;
      const want = L.canMove && Math.hypot(j.x, j.y) > 0.12;
      if (want) {
        mePos.current = walk(mePos.current, j.x, j.y, dt);
        const n = Math.hypot(j.x, j.y);
        facing.current = { x: j.x / n, y: j.y / n };
      }
      const p = mePos.current;
      animOf(me).setValue({ x: p.x * t, y: p.y * t });
      // Camera follows me (kept inside the map)
      if (L.view.w) {
        const cx = Math.min(Math.max(p.x * t - L.view.w / 2, 0), Math.max(0, HUNT_W * t - L.view.w));
        const cy = Math.min(Math.max(p.y * t - L.view.h / 2, 0), Math.max(0, HUNT_H * t - L.view.h));
        cam.setValue({ x: -cx, y: -cy });
      }
      // Others glide to where they said they are
      const k = 1 - Math.exp(-dt * 12);
      for (const [id, r] of Object.entries(remote.current)) {
        r.x += (r.tx - r.x) * k;
        r.y += (r.ty - r.y) * k;
        if (now - r.last > 1500) r.m = false;
        animOf(id).setValue({ x: r.x * t, y: r.y * t });
        // The hunter cannot see a hider inside a bush unless right next to it — only the bush rustles.
        const hider = L.hunter && id !== L.hunter && !L.killed.includes(id) && L.phase !== 'search' && L.phase !== 'reveal';
        const hidden = !!(L.iHunt && hider && inBush(r.x, r.y) && Math.hypot(r.x - p.x, r.y - p.y) > SEE_IN_BUSH);
        opacOf(id).setValue(hidden ? 0 : 1);
        rustleOf(id).setValue(hidden && r.m ? 1 : 0);
        if (movingRef.current[id] !== r.m || leftRef.current[id] !== r.fx < -0.1) {
          movingRef.current[id] = r.m;
          leftRef.current[id] = r.fx < -0.1;
          setMoving({ ...movingRef.current });
          setLeft({ ...leftRef.current });
        }
      }
      // My walking + facing flags
      const myLeft = facing.current.x < -0.1;
      if (movingRef.current[me] !== want || leftRef.current[me] !== myLeft) {
        movingRef.current[me] = want;
        leftRef.current[me] = myLeft;
        setMoving({ ...movingRef.current });
        setLeft({ ...leftRef.current });
      }
      // Search: the gun glints when I'm close; reaching it picks it up.
      if (L.phase === 'search' && L.gun) {
        const d = Math.hypot(L.gun.x - p.x, L.gun.y - p.y);
        const near = d < 2.6;
        if (near !== gunNearRef.current) {
          gunNearRef.current = near;
          setGunNear(near);
        }
        if (d < 0.9 && now - pickingUp.current > 1500) {
          pickingUp.current = now;
          onPickup(p.x, p.y);
        }
      } else if (gunNearRef.current) {
        gunNearRef.current = false;
        setGunNear(false);
      }
      // Tell the others where I am (often while walking, now and then while still)
      if (channel.current && (now - lastSend > (want ? 140 : 1200) || (sentMoving && !want))) {
        lastSend = now;
        sentMoving = want;
        channel.current.send({ type: 'broadcast', event: 'pos', payload: { u: me, x: +p.x.toFixed(2), y: +p.y.toFixed(2), fx: +facing.current.x.toFixed(2), m: want } });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  // --------------------------------------------------------------- events: hunter found, hits
  const prevHunter = useRef(hunter);
  useEffect(() => {
    if (hunter && hunter !== prevHunter.current) {
      playGameSound(hunter === me ? 'lucky' : 'reveal');
      say(hunter, hunter === me ? t('party.hunt.gotIt') : '🔫');
    }
    prevHunter.current = hunter;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hunter]);
  const prevKilled = useRef(killed.length);
  useEffect(() => {
    if (killed.length > prevKilled.current) {
      const id = killed[killed.length - 1];
      playGameSound(id === me ? 'wrong' : 'right');
      say(id, t('party.hunt.ouch'));
    }
    prevKilled.current = killed.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [killed.length]);
  function say(id: string, text: string) {
    const key = Date.now() + Math.random();
    setBubbles((b) => [...b, { key, id, text }]);
    setTimeout(() => setBubbles((b) => b.filter((x) => x.key !== key)), 1600);
  }

  // --------------------------------------------------------------- fire
  const lastFire = useRef(0);
  const fire = () => {
    const now = Date.now();
    if (now - lastFire.current < 450 || (s.shots ?? 0) <= 0) return;
    lastFire.current = now;
    const from = mePos.current;
    const dir = facing.current;
    const targets = Object.entries(remote.current)
      .filter(([id]) => id !== hunter && !killed.includes(id))
      .map(([id, r]) => ({ id, x: r.x, y: r.y }));
    const r = shoot(from, dir, targets);
    playGameSound('cut');
    addShot(from, r.end);
    channel.current?.send({ type: 'broadcast', event: 'shot', payload: { a: from, b: r.end } });
    onFire(from.x, from.y, dir.x, dir.y, r.hit);
  };

  // --------------------------------------------------------------- HUD text
  const hiders = players.filter((p) => p.userId !== hunter);
  const leftCount = hiders.filter((p) => !killed.includes(p.userId)).length;
  const nameOf = (id?: string | null) => (id === me ? t('party.you') : players.find((p) => p.userId === id)?.name.split(' ')[0] ?? '');
  const hud =
    phase === 'search'
      ? t('party.hunt.searchTitle')
      : phase === 'hide'
        ? iHunt
          ? t('party.hunt.youGotGun')
          : t('party.hunt.hideTitle', { name: nameOf(hunter) })
        : phase === 'hunt'
          ? iHunt
            ? t('party.hunt.huntTitle')
            : iOut
              ? t('party.hunt.youFound')
              : t('party.hunt.stayStill')
          : t('party.hunt.roundOver');
  const shirtOf = (id: string) => SHIRTS[seatIndex(id) % SHIRTS.length];

  return (
    <View style={styles.wrap}>
      {/* The world, following me */}
      <View style={styles.viewport} onLayout={(e) => setView({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {view.w ? (
          <Animated.View style={{ width: HUNT_W * tile, height: HUNT_H * tile, transform: cam.getTranslateTransform() }}>
            <Ground T={tile} />
            {/* The gun glints in its bush when someone is close (search) */}
            {phase === 'search' && s.gun && gunNear ? (
              <View pointerEvents="none" style={[styles.abs, { left: s.gun.x * tile - tile * 0.4, top: s.gun.y * tile - tile * 0.3 }]}>
                <Gun size={tile * 0.8} />
              </View>
            ) : null}
            {/* People */}
            {players.map((p: PartyPlayer) => (
              <Animated.View
                key={p.userId}
                pointerEvents="none"
                style={[styles.abs, { opacity: p.userId === me ? 1 : opacOf(p.userId), transform: [...animOf(p.userId).getTranslateTransform(), { translateX: -SIZE / 2 }, { translateY: -SIZE * 1.15 }] }]}
              >
                <Person
                  size={SIZE}
                  avatarKey={p.avatarKey}
                  shirt={shirtOf(p.userId)}
                  look={lookOf(p.userId)}
                  moving={!!moving[p.userId]}
                  left={!!left[p.userId]}
                  label={p.userId === me ? t('party.you') : p.name.split(' ')[0]}
                  me={p.userId === me}
                />
              </Animated.View>
            ))}
            <Canopy T={tile} />
            {/* A hidden hider moving in a bush: the leaves shake (the hunter sees only that) */}
            {iHunt
              ? hiders.map((p) => (
                  <Animated.View key={`r${p.userId}`} pointerEvents="none" style={[styles.abs, { opacity: rustleOf(p.userId), transform: [...animOf(p.userId).getTranslateTransform(), { translateX: -tile * 0.3 }, { translateY: -tile * 0.55 }] }]}>
                    <T style={{ fontSize: tile * 0.5, lineHeight: tile * 0.6 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      🍃
                    </T>
                  </Animated.View>
                ))
              : null}
            {/* Me above the bushes: a marker so I never lose myself */}
            <Animated.View pointerEvents="none" style={[styles.abs, { transform: [...animOf(me).getTranslateTransform(), { translateX: -8 }, { translateY: -SIZE * 1.55 }] }]}>
              <Ionicons name="caret-down" size={16} color="#FDE047" />
            </Animated.View>
            {/* Shots */}
            {shots.map((sh) => {
              const dx = (sh.b.x - sh.a.x) * tile;
              const dy = (sh.b.y - sh.a.y) * tile;
              const len = Math.hypot(dx, dy);
              return (
                <View
                  key={sh.key}
                  pointerEvents="none"
                  style={[styles.tracer, { width: len, left: sh.a.x * tile + dx / 2 - len / 2, top: sh.a.y * tile - tile * 0.45 + dy / 2, transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }] }]}
                />
              );
            })}
            {/* Speech bubbles */}
            {bubbles.map((b) => (
              <Animated.View key={b.key} pointerEvents="none" style={[styles.abs, { transform: [...animOf(b.id).getTranslateTransform(), { translateX: -40 }, { translateY: -SIZE * 1.95 }] }]}>
                <View style={styles.bubble}>
                  <T style={styles.bubbleText} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {b.text}
                  </T>
                </View>
              </Animated.View>
            ))}
          </Animated.View>
        ) : null}

        {/* HUD */}
        <View style={styles.hudTop} pointerEvents="none">
          <LinearGradient colors={phase === 'hunt' ? ['rgba(127,29,29,0.92)', 'rgba(185,28,28,0.85)'] : ['rgba(20,83,45,0.92)', 'rgba(21,128,61,0.85)']} style={styles.hudPill}>
            <T style={styles.hudTitle} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {hud}
            </T>
          </LinearGradient>
          <View style={[styles.timer, seconds <= 10 && phase !== 'reveal' && { backgroundColor: '#B91C1C' }]}>
            <Ionicons name="time" size={13} color="#fff" />
            <T style={styles.timerText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {seconds}s
            </T>
          </View>
        </View>
        {phase === 'hunt' || phase === 'hide' ? (
          <View style={styles.hudRow} pointerEvents="none">
            <View style={styles.chip}>
              <T style={styles.chipText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                🌿 {leftCount}
              </T>
            </View>
            {iHunt ? (
              <View style={styles.chip}>
                <T style={styles.chipText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  🔫 {s.shots ?? 0}
                </T>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* The hunter counts with eyes shut */}
        {phase === 'hide' && iHunt ? (
          <View style={styles.cover}>
            <T style={{ fontSize: 64, lineHeight: 76 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              🙈
            </T>
            <T style={styles.count} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {seconds}
            </T>
            <T style={styles.coverText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.hunt.counting')}
            </T>
          </View>
        ) : null}
        {/* Round over */}
        {phase === 'reveal' ? (
          <View style={styles.revealCard}>
            <T style={styles.revealTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.hunt.hunterGot', { name: nameOf(hunter), count: killed.length })}
            </T>
            {hiders.map((p) => (
              <View key={p.userId} style={styles.revealRow}>
                <Avatar avatarKey={p.avatarKey} size={24} />
                <T style={styles.revealName} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {nameOf(p.userId)}
                </T>
                <T style={[styles.revealState, { color: killed.includes(p.userId) ? '#FCA5A5' : '#86EFAC' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {killed.includes(p.userId) ? t('party.hunt.found') : t('party.hunt.survived')}
                </T>
              </View>
            ))}
            <T style={styles.revealNext} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.nextRoundIn', { count: seconds })}
            </T>
          </View>
        ) : null}

        {/* Controls */}
        {canMove ? (
          <View style={styles.joyWrap}>
            <Joystick vec={joy} />
          </View>
        ) : null}
        {phase === 'hunt' && iHunt ? (
          <Pressable onPressIn={fire} style={({ pressed }) => [styles.fire, pressed && { transform: [{ scale: 0.92 }] }]}>
            <LinearGradient colors={['#F87171', '#DC2626', '#7F1D1D']} style={styles.fireInner}>
              <Ionicons name="locate" size={34} color="#fff" />
              <T style={styles.fireText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.hunt.fire')}
              </T>
            </LinearGradient>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  viewport: { flex: 1, overflow: 'hidden', backgroundColor: '#2F7A38' },
  abs: { position: 'absolute', left: 0, top: 0 },
  shadow: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.25)' },
  leg: { backgroundColor: '#1E293B' },
  arm: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(0,0,0,0.3)' },
  head: { borderWidth: 2, overflow: 'hidden', backgroundColor: '#fff' },
  leaf: { position: 'absolute', backgroundColor: '#4ADE80', borderWidth: 1, borderColor: '#166534' },
  cap: { position: 'absolute', backgroundColor: '#DC2626', borderWidth: 1, borderColor: '#7F1D1D' },
  ghost: { backgroundColor: 'rgba(255,255,255,0.88)', alignItems: 'center', borderBottomLeftRadius: 8, borderBottomRightRadius: 8, borderWidth: 1.5, borderColor: 'rgba(148,163,184,0.8)' },
  tag: { position: 'absolute', top: -14, paddingHorizontal: 5, borderRadius: 6, backgroundColor: 'rgba(15,23,42,0.85)', maxWidth: 90 },
  tagText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#fff' },
  tracer: { position: 'absolute', height: 3, borderRadius: 2, backgroundColor: '#FDE047', shadowColor: '#F59E0B', shadowOpacity: 1, shadowRadius: 6, elevation: 4 },
  bubble: { minWidth: 80, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#0F172A', alignItems: 'center' },
  bubbleText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#0F172A' },
  hudTop: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 8 },
  hudPill: { flex: 1, height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.7)' },
  hudTitle: { fontFamily: fonts.display, fontSize: 15, lineHeight: 20, color: '#fff' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: 'rgba(15,23,42,0.85)' },
  timerText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff' },
  hudRow: { position: 'absolute', top: 54, left: 10, flexDirection: 'row', gap: 6 },
  chip: { paddingHorizontal: 10, height: 28, borderRadius: 14, justifyContent: 'center', backgroundColor: 'rgba(15,23,42,0.8)' },
  chipText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff' },
  cover: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(4,20,10,0.92)', alignItems: 'center', justifyContent: 'center', gap: 4 },
  count: { fontFamily: fonts.display, fontSize: 48, lineHeight: 58, color: '#FDE68A' },
  coverText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: '#fff' },
  revealCard: { position: 'absolute', left: 24, right: 24, top: '22%', padding: 16, borderRadius: 18, backgroundColor: 'rgba(5,46,22,0.95)', borderWidth: 2, borderColor: '#FDE68A', gap: 8 },
  revealTitle: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#FDE68A', textAlign: 'center' },
  revealRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  revealName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: '#fff' },
  revealState: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17 },
  revealNext: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.8)', textAlign: 'center' },
  joyWrap: { position: 'absolute', left: 18, bottom: 22 },
  joy: { backgroundColor: 'rgba(15,23,42,0.35)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
  joyRing: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  joyArrow: { position: 'absolute' },
  knob: { width: 56, height: 56, borderRadius: 28, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, elevation: 6 },
  knobInner: { flex: 1, borderRadius: 28, borderWidth: 2, borderColor: '#fff' },
  fire: { position: 'absolute', right: 22, bottom: 30, width: 96, height: 96, borderRadius: 48, elevation: 8 },
  fireInner: { flex: 1, borderRadius: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FECACA' },
  fireText: { fontFamily: fonts.display, fontSize: 13, lineHeight: 16, color: '#fff', letterSpacing: 1 },
});
