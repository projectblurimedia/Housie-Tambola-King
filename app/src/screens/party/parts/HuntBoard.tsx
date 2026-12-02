import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { HUNT_H, HUNT_W, inBush, SEE_IN_BUSH, shoot, spawnPoint, stairs, walk } from '@/game/engine/hunt';
import type { PartyPlayer, PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { fonts } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { HuntFloor, HuntGun, HuntMiniMap, HuntPerson, HuntRows, huntZ, type HuntLook } from './HuntArt';

/** Tiles across the screen. */
const VIEW_TILES = 9;
const MINI = 96;
const SHIRTS = ['#F97316', '#3B82F6', '#EC4899', '#A855F7', '#EAB308', '#14B8A6', '#EF4444', '#84CC16', '#06B6D4', '#F43F5E'];

type Vec = { x: number; y: number };
type Remote = { f: number; x: number; y: number; tx: number; ty: number; fx: number; fy: number; m: boolean; last: number };

/**
 * The circular move pad (left, like BGMI). The direction is measured from the pad's centre on the
 * screen (page coordinates), so it never flips when the finger passes over the knob or the arrows.
 */
function Joystick({ vec, size = 136 }: { vec: React.MutableRefObject<Vec>; size?: number }) {
  const knob = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const centre = useRef({ x: 0, y: 0 });
  const R = size / 2 - 22;
  const measure = () => host.current?.measure((_x: number, _y: number, w: number, h: number, px: number, py: number) => (centre.current = { x: px + w / 2, y: py + h / 2 }));
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          measure();
          move(e.nativeEvent.pageX - centre.current.x, e.nativeEvent.pageY - centre.current.y);
        },
        onPanResponderMove: (e) => move(e.nativeEvent.pageX - centre.current.x, e.nativeEvent.pageY - centre.current.y),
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
    <View ref={host} collapsable={false} onLayout={measure} {...pan.panHandlers} style={[styles.joy, { width: size, height: size, borderRadius: size / 2 }]}>
      <View pointerEvents="none" style={[styles.joyRing, { width: size - 22, height: size - 22, borderRadius: size }]} />
      {(['caret-up', 'caret-down', 'caret-back', 'caret-forward'] as const).map((n, i) => (
        <Ionicons key={n} pointerEvents="none" name={n} size={14} color="rgba(255,255,255,0.6)" style={[styles.joyArrow, [{ top: 5 }, { bottom: 5 }, { left: 5 }, { right: 5 }][i]]} />
      ))}
      <Animated.View pointerEvents="none" style={[styles.knob, { transform: knob.getTranslateTransform() }]}>
        <LinearGradient colors={['#FFFFFF', '#CBD5E1']} style={styles.knobInner} />
      </Animated.View>
    </View>
  );
}

/**
 * Hide & Hunt (owner, 2026-12-02: real time like BGMI, seen from above): a fenced compound with a
 * three-floor apartment (stairs between floors), gardens, a car park, a fountain, a shed. Walk with
 * the move pad; you only see your own floor (minimap top-right). Search — the first to reach the
 * hidden gun is the hunter. Hide — the others, in grass clothes, hide (bushes and plants cover you;
 * moving inside makes them rustle). Hunt — FIRE shoots the way the hunter faces; a hit is out.
 * Positions stream phone to phone; the server rules on the gun, shots and hits.
 */
export function HuntBoard({
  state,
  seconds,
  onPickup,
  onFire,
}: {
  state: PartyState;
  seconds: number;
  serverSec?: (now: number) => number;
  onPickup: (f: number, x: number, y: number) => Promise<boolean>;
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
  const SIZE = tile * 0.72;

  const lookOf = (id: string): HuntLook => (killed.includes(id) ? 'ghost' : phase === 'search' || !hunter ? 'normal' : id === hunter ? 'hunter' : 'grass');
  const canMove = phase === 'search' || phase === 'reveal' || (phase === 'hide' && !iHunt) || (phase === 'hunt' && !iOut);

  // --------------------------------------------------------------- positions
  const seatIndex = (id: string) => Math.max(0, players.findIndex((p) => p.userId === id));
  const mePos = useRef<Vec>(spawnPoint(seatIndex(me)));
  const myFloor = useRef(0);
  const onStair = useRef(false);
  const [floor, setFloor] = useState(0);
  const facing = useRef<Vec>({ x: 0, y: -1 });
  const joy = useRef<Vec>({ x: 0, y: 0 });
  const remote = useRef<Record<string, Remote>>({});
  const anims = useRef<Record<string, Animated.ValueXY>>({});
  const opac = useRef<Record<string, Animated.Value>>({});
  const rustle = useRef<Record<string, Animated.Value>>({});
  const cam = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const miniDot = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const animOf = (id: string) => (anims.current[id] ??= new Animated.ValueXY({ x: 0, y: 0 }));
  const opacOf = (id: string) => (opac.current[id] ??= new Animated.Value(1));
  const rustleOf = (id: string) => (rustle.current[id] ??= new Animated.Value(0));
  const [moving, setMoving] = useState<Record<string, boolean>>({});
  const [left, setLeft] = useState<Record<string, boolean>>({});
  /** Facing away from the camera (walking up the screen) and the tile row each person stands on (depth). */
  const [back, setBack] = useState<Record<string, boolean>>({});
  const [rows, setRows] = useState<Record<string, number>>({});
  const [gunNear, setGunNear] = useState(false);
  const [hunterFloor, setHunterFloor] = useState(0);
  const [shots, setShots] = useState<{ key: number; f: number; a: Vec; b: Vec }[]>([]);
  const [bubbles, setBubbles] = useState<{ key: number; id: string; text: string }[]>([]);
  const floorFlash = useRef(new Animated.Value(0)).current;

  // Back to the gate at the start of every round.
  useEffect(() => {
    mePos.current = spawnPoint(seatIndex(me));
    myFloor.current = 0;
    onStair.current = false;
    setFloor(0);
    remote.current = {};
    for (const p of players) {
      const sp = spawnPoint(seatIndex(p.userId));
      if (p.userId !== me) remote.current[p.userId] = { f: 0, x: sp.x, y: sp.y, tx: sp.x, ty: sp.y, fx: 0, fy: 1, m: false, last: Date.now() };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey]);

  // --------------------------------------------------------------- the live channel
  const channel = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const addShot = (f: number, a: Vec, b: Vec) => {
    const key = Date.now() + Math.random();
    setShots((l) => [...l.slice(-4), { key, f, a, b }]);
    setTimeout(() => setShots((l) => l.filter((x) => x.key !== key)), 260);
  };
  useEffect(() => {
    const ch = supabase.channel(`hunt:${g.id}`, { config: { private: true, broadcast: { self: false } } });
    ch.on('broadcast', { event: 'pos' }, ({ payload }) => {
      const p = payload as { u: string; f?: number; x: number; y: number; fx: number; fy?: number; m: boolean };
      if (!p?.u || p.u === me) return;
      const f = p.f ?? 0;
      const r = remote.current[p.u];
      // A floor change jumps (no gliding through the ceiling).
      if (r && r.f === f) Object.assign(r, { tx: p.x, ty: p.y, fx: p.fx, fy: p.fy ?? 1, m: p.m, last: Date.now() });
      else remote.current[p.u] = { f, x: p.x, y: p.y, tx: p.x, ty: p.y, fx: p.fx, fy: p.fy ?? 1, m: p.m, last: Date.now() };
    });
    ch.on('broadcast', { event: 'shot' }, ({ payload }) => {
      const p = payload as { f?: number; a: Vec; b: Vec };
      if (p?.a && p?.b) {
        addShot(p.f ?? 0, p.a, p.b);
        if ((p.f ?? 0) === myFloor.current) playGameSound('cut');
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
  const live = useRef({ phase, canMove, iHunt, hunter, killed, gun: s.gun, tile, view });
  live.current = { phase, canMove, iHunt, hunter, killed, gun: s.gun, tile, view };
  const pickingUp = useRef(0);
  const movingRef = useRef<Record<string, boolean>>({});
  const leftRef = useRef<Record<string, boolean>>({});
  const backRef = useRef<Record<string, boolean>>({});
  const rowRef = useRef<Record<string, number>>({});
  const gunNearRef = useRef(false);
  const hunterFloorRef = useRef(0);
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
      const tl = L.tile;
      // Me: walk, then the stairs
      const j = joy.current;
      const want = L.canMove && Math.hypot(j.x, j.y) > 0.12;
      if (want) {
        mePos.current = walk(myFloor.current, mePos.current, j.x, j.y, dt);
        const n = Math.hypot(j.x, j.y);
        facing.current = { x: j.x / n, y: j.y / n };
      }
      const st = stairs(myFloor.current, mePos.current, onStair.current);
      onStair.current = st.onStair;
      if (st.f !== myFloor.current) {
        myFloor.current = st.f;
        setFloor(st.f);
        playGameSound('step');
        floorFlash.setValue(1);
        Animated.timing(floorFlash, { toValue: 0, duration: 1400, delay: 500, useNativeDriver: true }).start();
      }
      const p = mePos.current;
      const f = myFloor.current;
      animOf(me).setValue({ x: p.x * tl, y: p.y * tl });
      miniDot.setValue({ x: (p.x / HUNT_W) * MINI - 4, y: (p.y / HUNT_H) * MINI - 4 });
      // Camera follows me (kept inside the map)
      if (L.view.w) {
        const cx = Math.min(Math.max(p.x * tl - L.view.w / 2, 0), Math.max(0, HUNT_W * tl - L.view.w));
        const cy = Math.min(Math.max(p.y * tl - L.view.h / 2, 0), Math.max(0, HUNT_H * tl - L.view.h));
        cam.setValue({ x: -cx, y: -cy });
      }
      // Others glide to where they said they are; only people on my floor show.
      const k = 1 - Math.exp(-dt * 12);
      let changed = false;
      for (const [id, r] of Object.entries(remote.current)) {
        r.x += (r.tx - r.x) * k;
        r.y += (r.ty - r.y) * k;
        if (now - r.last > 1500) r.m = false;
        animOf(id).setValue({ x: r.x * tl, y: r.y * tl });
        const hider = L.hunter && id !== L.hunter && !L.killed.includes(id) && L.phase !== 'search' && L.phase !== 'reveal';
        const hidden = !!(L.iHunt && hider && inBush(r.f, r.x, r.y) && Math.hypot(r.x - p.x, r.y - p.y) > SEE_IN_BUSH);
        const sameFloor = r.f === f;
        opacOf(id).setValue(sameFloor && !hidden ? 1 : 0);
        rustleOf(id).setValue(sameFloor && hidden && r.m ? 1 : 0);
        if (id === L.hunter && r.f !== hunterFloorRef.current) {
          hunterFloorRef.current = r.f;
          setHunterFloor(r.f);
        }
        // Depth: in front of my row's walls and trees — but inside a bush / behind a plant, behind its leaves.
        const rRow = inBush(r.f, r.x, r.y) ? huntZ(r.y) - 2 : huntZ(r.y);
        if (movingRef.current[id] !== r.m || leftRef.current[id] !== r.fx < -0.1 || backRef.current[id] !== r.fy < -0.3 || rowRef.current[id] !== rRow) {
          movingRef.current[id] = r.m;
          leftRef.current[id] = r.fx < -0.1;
          backRef.current[id] = r.fy < -0.3;
          rowRef.current[id] = rRow;
          changed = true;
        }
      }
      const myLeft = facing.current.x < -0.1;
      const myBack = facing.current.y < -0.3;
      const myRow = inBush(f, p.x, p.y) ? huntZ(p.y) - 2 : huntZ(p.y);
      if (movingRef.current[me] !== want || leftRef.current[me] !== myLeft || backRef.current[me] !== myBack || rowRef.current[me] !== myRow) {
        movingRef.current[me] = want;
        leftRef.current[me] = myLeft;
        backRef.current[me] = myBack;
        rowRef.current[me] = myRow;
        changed = true;
      }
      if (changed) {
        setMoving({ ...movingRef.current });
        setLeft({ ...leftRef.current });
        setBack({ ...backRef.current });
        setRows({ ...rowRef.current });
      }
      // Search: the gun glints when I'm close on its floor; reaching it picks it up.
      if (L.phase === 'search' && L.gun) {
        const same = (L.gun.f ?? 0) === f;
        const d = same ? Math.hypot(L.gun.x - p.x, L.gun.y - p.y) : 99;
        const near = d < 2.6;
        if (near !== gunNearRef.current) {
          gunNearRef.current = near;
          setGunNear(near);
        }
        if (d < 0.9 && now - pickingUp.current > 1500) {
          pickingUp.current = now;
          onPickup(f, p.x, p.y);
        }
      } else if (gunNearRef.current) {
        gunNearRef.current = false;
        setGunNear(false);
      }
      // Tell the others where I am (often while walking, now and then while still)
      if (channel.current && (now - lastSend > (want ? 140 : 1200) || (sentMoving && !want))) {
        lastSend = now;
        sentMoving = want;
        channel.current.send({ type: 'broadcast', event: 'pos', payload: { u: me, f, x: +p.x.toFixed(2), y: +p.y.toFixed(2), fx: +facing.current.x.toFixed(2), fy: +facing.current.y.toFixed(2), m: want } });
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
    const f = myFloor.current;
    const from = mePos.current;
    const dir = facing.current;
    const targets = Object.entries(remote.current)
      .filter(([id, r]) => id !== hunter && !killed.includes(id) && r.f === f)
      .map(([id, r]) => ({ id, x: r.x, y: r.y }));
    const r = shoot(f, from, dir, targets);
    playGameSound('cut');
    addShot(f, from, r.end);
    channel.current?.send({ type: 'broadcast', event: 'shot', payload: { f, a: from, b: r.end } });
    onFire(from.x, from.y, dir.x, dir.y, r.hit);
  };

  // --------------------------------------------------------------- HUD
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
  const floorName = (f: number) => t(`party.hunt.floor${f}`);

  return (
    <View style={styles.wrap}>
      <View style={styles.viewport} onLayout={(e) => setView({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {view.w ? (
          <Animated.View style={{ width: HUNT_W * tile, height: HUNT_H * tile, transform: cam.getTranslateTransform() }}>
            <HuntFloor key={`g${floor}`} f={floor} t={tile} />
            <HuntRows key={`r${floor}`} f={floor} t={tile} />
            {phase === 'search' && s.gun && gunNear ? (
              <View pointerEvents="none" style={[styles.abs, { zIndex: huntZ(s.gun.y), left: s.gun.x * tile - tile * 0.4, top: s.gun.y * tile - tile * 0.3 }]}>
                <HuntGun size={tile * 0.8} />
              </View>
            ) : null}
            {players.map((p: PartyPlayer) => (
              <Animated.View
                key={p.userId}
                pointerEvents="none"
                style={[styles.abs, { zIndex: rows[p.userId] ?? 58, opacity: p.userId === me ? 1 : opacOf(p.userId), transform: [...animOf(p.userId).getTranslateTransform(), { translateX: -SIZE / 2 }, { translateY: -SIZE * 1.9 }] }]}
              >
                <HuntPerson
                  size={SIZE}
                  seat={seatIndex(p.userId)}
                  back={!!back[p.userId]}
                  shirt={shirtOf(p.userId)}
                  look={lookOf(p.userId)}
                  moving={!!moving[p.userId]}
                  left={!!left[p.userId]}
                  label={p.userId === me ? t('party.you') : p.name.split(' ')[0]}
                  me={p.userId === me}
                />
              </Animated.View>
            ))}
            {iHunt
              ? hiders.map((p) => (
                  <Animated.View key={`r${p.userId}`} pointerEvents="none" style={[styles.abs, { zIndex: 900, opacity: rustleOf(p.userId), transform: [...animOf(p.userId).getTranslateTransform(), { translateX: -tile * 0.3 }, { translateY: -tile * 0.55 }] }]}>
                    <T style={{ fontSize: tile * 0.5, lineHeight: tile * 0.6 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      🍃
                    </T>
                  </Animated.View>
                ))
              : null}
            <Animated.View pointerEvents="none" style={[styles.abs, { zIndex: 950, transform: [...animOf(me).getTranslateTransform(), { translateX: -8 }, { translateY: -SIZE * 2.3 }] }]}>
              <Ionicons name="caret-down" size={16} color="#FDE047" />
            </Animated.View>
            {shots
              .filter((sh) => sh.f === floor)
              .map((sh) => {
                const dx = (sh.b.x - sh.a.x) * tile;
                const dy = (sh.b.y - sh.a.y) * tile;
                const len = Math.hypot(dx, dy);
                return (
                  <View
                    key={sh.key}
                    pointerEvents="none"
                    style={[styles.tracer, { zIndex: 960, width: len, left: sh.a.x * tile + dx / 2 - len / 2, top: sh.a.y * tile - tile * 0.45 + dy / 2, transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }] }]}
                  />
                );
              })}
            {bubbles.map((b) => (
              <Animated.View key={b.key} pointerEvents="none" style={[styles.abs, { zIndex: 970, transform: [...animOf(b.id).getTranslateTransform(), { translateX: -40 }, { translateY: -SIZE * 2.6 }] }]}>
                <View style={styles.bubble}>
                  <T style={styles.bubbleText} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {b.text}
                  </T>
                </View>
              </Animated.View>
            ))}
          </Animated.View>
        ) : null}

        {/* HUD: what to do + timer (top), floor + minimap (top-right) */}
        <View style={styles.hudTop} pointerEvents="none">
          <LinearGradient colors={phase === 'hunt' ? ['rgba(127,29,29,0.94)', 'rgba(185,28,28,0.88)'] : ['rgba(20,83,45,0.94)', 'rgba(21,128,61,0.88)']} style={styles.hudPill}>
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
        <View style={styles.miniWrap} pointerEvents="none">
          <View style={styles.mini}>
            <HuntMiniMap key={`m${floor}`} f={floor} size={MINI} />
            <Animated.View style={[styles.miniDot, { transform: miniDot.getTranslateTransform() }]} />
          </View>
          <View style={styles.floorBadge}>
            <Ionicons name="business" size={11} color="#FDE68A" />
            <T style={styles.floorText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {floorName(floor)}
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
            ) : hunter ? (
              <View style={[styles.chip, { backgroundColor: 'rgba(127,29,29,0.88)' }]}>
                <T style={styles.chipText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  🔫 {floorName(hunterFloor)}
                </T>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Changing floor */}
        <Animated.View pointerEvents="none" style={[styles.floorToast, { opacity: floorFlash }]}>
          <T style={styles.floorToastText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {floorName(floor)}
          </T>
        </Animated.View>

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
  viewport: { flex: 1, overflow: 'hidden', backgroundColor: '#0B1F15' },
  abs: { position: 'absolute', left: 0, top: 0 },
  tracer: { position: 'absolute', height: 3, borderRadius: 2, backgroundColor: '#FDE047', shadowColor: '#F59E0B', shadowOpacity: 1, shadowRadius: 6, elevation: 4 },
  bubble: { minWidth: 80, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#0F172A', alignItems: 'center' },
  bubbleText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#0F172A' },
  hudTop: { position: 'absolute', top: 10, left: 10, right: MINI + 22, flexDirection: 'row', alignItems: 'center', gap: 6 },
  hudPill: { flex: 1, height: 36, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.7)' },
  hudTitle: { fontFamily: fonts.display, fontSize: 14, lineHeight: 19, color: '#fff' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 10, borderRadius: 18, backgroundColor: 'rgba(15,23,42,0.85)' },
  timerText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff' },
  miniWrap: { position: 'absolute', top: 10, right: 10, alignItems: 'center', gap: 4 },
  mini: { width: MINI, height: MINI, borderRadius: 10, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(253,230,138,0.8)', backgroundColor: '#0B1F15' },
  miniDot: { position: 'absolute', left: 0, top: 0, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FDE047', borderWidth: 1.5, borderColor: '#7C2D12' },
  floorBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, height: 22, borderRadius: 11, backgroundColor: 'rgba(15,23,42,0.88)' },
  floorText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#FDE68A' },
  hudRow: { position: 'absolute', top: 54, left: 10, flexDirection: 'row', gap: 6 },
  chip: { paddingHorizontal: 10, height: 28, borderRadius: 14, justifyContent: 'center', backgroundColor: 'rgba(15,23,42,0.82)' },
  chipText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff' },
  floorToast: { position: 'absolute', top: '38%', alignSelf: 'center', paddingHorizontal: 22, paddingVertical: 10, borderRadius: 16, backgroundColor: 'rgba(15,23,42,0.85)', borderWidth: 2, borderColor: '#FDE68A' },
  floorToastText: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FDE68A' },
  cover: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(4,20,10,0.93)', alignItems: 'center', justifyContent: 'center', gap: 4 },
  count: { fontFamily: fonts.display, fontSize: 48, lineHeight: 58, color: '#FDE68A' },
  coverText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: '#fff' },
  revealCard: { position: 'absolute', left: 24, right: 24, top: '22%', padding: 16, borderRadius: 18, backgroundColor: 'rgba(5,46,22,0.95)', borderWidth: 2, borderColor: '#FDE68A', gap: 8 },
  revealTitle: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#FDE68A', textAlign: 'center' },
  revealRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  revealName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: '#fff' },
  revealState: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17 },
  revealNext: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.8)', textAlign: 'center' },
  joyWrap: { position: 'absolute', left: 18, bottom: 22 },
  joy: { backgroundColor: 'rgba(15,23,42,0.4)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center' },
  joyRing: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  joyArrow: { position: 'absolute' },
  knob: { width: 58, height: 58, borderRadius: 29, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, elevation: 6 },
  knobInner: { flex: 1, borderRadius: 29, borderWidth: 2, borderColor: '#fff' },
  fire: { position: 'absolute', right: 22, bottom: 30, width: 96, height: 96, borderRadius: 48, elevation: 8 },
  fireInner: { flex: 1, borderRadius: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FECACA' },
  fireText: { fontFamily: fonts.display, fontSize: 13, lineHeight: 16, color: '#fff', letterSpacing: 1 },
});
