import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { CHAMMA_COLORS, CHAMMA_HOME, chammaCell, chammaIsSafe, chammaOptions, chammaSteps, type ChammaOption } from '@/game/engine/board';
import { playGameSound } from '@/services/sounds';
import type { PartyState } from '@/services/partyService';
import { spacing } from '@/theme';
import { Token } from './BoardBits';
import { GameDock, type DockPlayer } from './GameDock';
import { SeedPad } from './ChammaSeeds';
import { chammaLook, sideColors, type ChammaLook } from './chammaLooks';

/** Spots inside a square when pawns share it (a lone pawn sits in the middle). */
const SPOTS: [number, number][] = [[-0.2, -0.2], [0.2, 0.2], [0.2, -0.2], [-0.2, 0.2], [0, 0], [0, -0.26], [0, 0.26], [-0.26, 0]];
const EXTRA_SAFE = { corners: [6, 8, 16, 18], straight: [7, 11, 13, 17] } as const;
/** Gutter around the board (the semicircles where waiting pawns sit), as a share of the board. */
const GUTTER = 0.14;
/** Frame (padding + border) around the drawn board. */
const FRAME = 6;
const STEP = 200;

/** Turn the board a quarter `turns` times: (r, c) → (4 − c, r). */
function rotateCell(cell: number, turns: number) {
  let c = cell;
  for (let i = 0; i < ((turns % 4) + 4) % 4; i++) c = (4 - (c % 5)) * 5 + Math.floor(c / 5);
  return c;
}

/** Which edge of the screen a start square is on. */
function edgeOf(cell: number): 'bottom' | 'top' | 'left' | 'right' {
  const r = Math.floor(cell / 5);
  return r === 4 ? 'bottom' : r === 0 ? 'top' : cell % 5 === 0 ? 'left' : 'right';
}

/**
 * The board, drawn so MY side is at the bottom: all squares the same dark walnut, only the safe
 * squares a lighter wood, with chalk crosses drawn corner to corner — so the outer crosses run
 * on into the inner ones — each colour's arrow into the inner ring and a flower in the centre.
 */
const BoardArt = React.memo(function BoardArt({
  size,
  sidesInUse,
  safe,
  view,
  look,
}: {
  size: number;
  sidesInUse: number[];
  safe: 'corners' | 'straight';
  view: number;
  look: ChammaLook;
}) {
  const cell = size / 5;
  const at = (cellNo: number) => rotateCell(cellNo, view);
  const safeCells = new Set<number>([12, ...[0, 1, 2, 3].map((side) => at(chammaCell(side, 0))), ...EXTRA_SAFE[safe].map(at)]);
  const mid = size / 2;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id="home" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={look.home[0]} stopOpacity={look.key === 'walnut' ? 0.45 : 0.85} />
          <Stop offset="1" stopColor={look.home[1]} stopOpacity={look.key === 'walnut' ? 0.06 : 0.35} />
        </RadialGradient>
        <LinearGradient id="sq" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={look.sq[0]} />
          <Stop offset="1" stopColor={look.sq[1]} />
        </LinearGradient>
        <LinearGradient id="safe" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={look.safe[0]} />
          <Stop offset="1" stopColor={look.safe[1]} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={size} height={size} fill={look.bg} />
      {Array.from({ length: 25 }, (_, i) => (
        <Rect key={i} x={(i % 5) * cell + 1.5} y={Math.floor(i / 5) * cell + 1.5} width={cell - 3} height={cell - 3} rx={5} fill={safeCells.has(i) ? 'url(#safe)' : 'url(#sq)'} />
      ))}
      <LookDeco look={look} cell={cell} safeCells={safeCells} />
      <Rect x={2 * cell + 1.5} y={2 * cell + 1.5} width={cell - 3} height={cell - 3} rx={5} fill="url(#home)" />
      {/* Crosses corner to corner, kept inside the rounded square. */}
      {[...safeCells].map((n) => {
        const x = (n % 5) * cell;
        const y = Math.floor(n / 5) * cell;
        return (
          <G key={`x${n}`}>
            <Line x1={x + 4} y1={y + 4} x2={x + cell - 4} y2={y + cell - 4} stroke={look.x} strokeWidth={2.4} strokeLinecap="round" opacity={0.9} />
            <Line x1={x + cell - 4} y1={y + 4} x2={x + 4} y2={y + cell - 4} stroke={look.x} strokeWidth={2.4} strokeLinecap="round" opacity={0.9} />
          </G>
        );
      })}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        const r = cell * 0.36;
        return (
          <Path
            key={i}
            d={`M${mid} ${mid} Q${mid + Math.cos(a - 0.45) * r * 0.8} ${mid + Math.sin(a - 0.45) * r * 0.8} ${mid + Math.cos(a) * r} ${mid + Math.sin(a) * r} Q${mid + Math.cos(a + 0.45) * r * 0.8} ${mid + Math.sin(a + 0.45) * r * 0.8} ${mid} ${mid}`}
            stroke={look.petal}
            strokeWidth={1.6}
            fill={look.petalFill}
          />
        );
      })}
      <Circle cx={mid} cy={mid} r={cell * 0.07} fill={look.petal} />
      {sidesInUse.map((side) => {
        const from = at(chammaCell(side, 15));
        const to = at(chammaCell(side, 16));
        const ax = (from % 5) * cell + cell / 2;
        const ay = Math.floor(from / 5) * cell + cell / 2;
        const bx = (to % 5) * cell + cell / 2;
        const by = Math.floor(to / 5) * cell + cell / 2;
        const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
        const len = Math.hypot(bx - ax, by - ay);
        return (
          <G key={`in${side}`} transform={`translate(${ax} ${ay}) rotate(${angle})`} opacity={0.75}>
            {/* Just a small arrow showing the way into the inner ring. */}
            <Path d={`M${len * 0.36} 0 L${len * 0.56} 0`} stroke={sideColors(look)[side].hex} strokeWidth={2.5} strokeLinecap="round" />
            <Path d={`M${len * 0.54} ${-cell * 0.07} L${len * 0.66} 0 L${len * 0.54} ${cell * 0.07} Z`} fill={sideColors(look)[side].hex} />
          </G>
        );
      })}
    </Svg>
  );
});

/** The premium boards' extra touch: a thin inlay line, corner dots or kolam dots on plain squares. */
function LookDeco({ look, cell, safeCells }: { look: ChammaLook; cell: number; safeCells: Set<number> }) {
  if (look.deco === 'none') return null;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 25; i++) {
    const x = (i % 5) * cell;
    const y = Math.floor(i / 5) * cell;
    if (look.deco === 'inlay') {
      out.push(<Rect key={i} x={x + 5} y={y + 5} width={cell - 10} height={cell - 10} rx={3} fill="none" stroke={look.decoColor} strokeWidth={0.9} opacity={0.6} />);
    } else if (look.deco === 'dots') {
      const d = cell * 0.13;
      out.push(
        <G key={i} opacity={0.55}>
          {[[d, d], [cell - d, d], [d, cell - d], [cell - d, cell - d]].map(([dx, dy], k) => (
            <Circle key={k} cx={x + dx} cy={y + dy} r={cell * 0.025} fill={look.decoColor} />
          ))}
        </G>,
      );
    } else if (!safeCells.has(i)) {
      // Kolam: a 3 × 3 dot grid with a loop round the middle one.
      const c = cell / 2;
      const g = cell * 0.18;
      out.push(
        <G key={i} opacity={0.75}>
          {[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => <Circle key={`${a}${b}`} cx={x + c + a * g} cy={y + c + b * g} r={cell * 0.022} fill={look.decoColor} />))}
          <Path d={`M${x + c} ${y + c - g * 1.5} Q${x + c + g * 1.5} ${y + c - g * 1.5} ${x + c + g * 1.5} ${y + c} Q${x + c + g * 1.5} ${y + c + g * 1.5} ${x + c} ${y + c + g * 1.5} Q${x + c - g * 1.5} ${y + c + g * 1.5} ${x + c - g * 1.5} ${y + c} Q${x + c - g * 1.5} ${y + c - g * 1.5} ${x + c} ${y + c - g * 1.5} Z`} fill="none" stroke={look.decoColor} strokeWidth={1} />
        </G>,
      );
    }
  }
  return <>{out}</>;
}

/**
 * Ashta Chamma: the board turned so my side is at the bottom; each player's waiting pawns sit
 * in a half-circle just outside their start square. Throw by tapping the seeds under the board
 * (names either side). Tapping a pawn moves it at once (the server confirms behind it); when
 * only one move is possible it is made for you, like in Ludo.
 */
export function ChammaBoard({
  state,
  seconds,
  busy,
  onThrow,
  onMove,
}: {
  state: PartyState;
  seconds: number;
  busy: boolean;
  onThrow: () => void;
  /** Move a pawn (or count pawns from its square); resolves true when the server accepted it. */
  onMove: (pawn: number, count: number) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const g = state.game;
  const s = g.state;
  const look = chammaLook(g.options?.look);
  const size = Math.round(Math.min((width - 16 - FRAME * 2) / (1 + GUTTER * 2), 440));
  const gut = Math.round(size * GUTTER);
  const off = gut + FRAME;
  const total = size + 2 * off;
  const cell = size / 5;
  const pawnSize = cell * 0.4;
  const order = s.order ?? [];
  const sides = s.sides ?? {};
  const pawns = s.pawns ?? {};
  const cut = s.cut ?? {};
  const teams = !!s.teams;
  const me = state.me.userId;
  const mySide = sides[me] ?? 0;
  const view = (4 - mySide) % 4;
  const isMyTurn = s.turn === me;
  const colorOf = (uid?: string) => sideColors(look)[(sides[uid ?? ''] ?? 0) % 4];
  const throwValue = s.throw ?? null;
  const canMove = isMyTurn && g.phase === 'move' && throwValue !== null;
  const myPawns = pawns[me] ?? [];
  const myCut = !!cut[me] || s.needCut === false;
  const options = canMove ? chammaOptions(myPawns, throwValue!, myCut, mySide, s.safe ?? 'corners') : [];
  /** The moves for the pawns on pawn k's square (one pawn / the group / bring 1 or 2 in). */
  const optionsFor = (k: number) => options.filter((o) => myPawns[o.pawn] === myPawns[k]);
  const legal = myPawns.map((_, k) => optionsFor(k).length > 0);
  const outOf = (uid: string) => !state.players.find((p) => p.userId === uid)?.active;
  const nameOf = (uid?: string) => (uid === me ? t('party.you') : state.players.find((p) => p.userId === uid)?.name ?? '');

  /** The pawn I tapped (moving already, waiting for the server). */
  const [pending, setPending] = useState<number | null>(null);
  const optimistic = useRef<{ keys: string[]; from: number; to: number; endAt: number } | null>(null);
  /** Several moves possible for the tapped square: ask (bring 1 or 2 in / one pawn or the group). */
  const [chooser, setChooser] = useState<{ k: number; list: ChammaOption[] } | null>(null);
  useEffect(() => {
    setPending(null);
    setChooser(null);
  }, [s.thrownAt, s.last?.at]);

  // Positions, in the wrap's coordinates (board + gutter).
  const cellOf = (uid: string, idx: number) => rotateCell(chammaCell(sides[uid] ?? 0, idx), view);
  const cellXY = (n: number, ox = 0, oy = 0) => ({ x: off + (n % 5) * cell + cell / 2 + ox * cell - pawnSize / 2, y: off + Math.floor(n / 5) * cell + cell / 2 + oy * cell - pawnSize / 2 });
  const semiR = gut * 0.98;
  /** Centre of a side's half-circle (on the frame's outer edge, outside its start square). */
  const semiCentre = (uid: string) => {
    const start = cellOf(uid, 0);
    const e = edgeOf(start);
    const cx = off + (start % 5) * cell + cell / 2;
    const cy = off + Math.floor(start / 5) * cell + cell / 2;
    const edge = { bottom: { x: cx, y: off + size + FRAME, dx: 0, dy: 1 }, top: { x: cx, y: gut, dx: 0, dy: -1 }, left: { x: gut, y: cy, dx: -1, dy: 0 }, right: { x: off + size + FRAME, y: cy, dx: 1, dy: 0 } }[e];
    return edge;
  };
  const semiSpot = (uid: string, i: number) => {
    const c = semiCentre(uid);
    const base = Math.atan2(c.dy, c.dx);
    const a = base + [-1.2, -0.4, 0.4, 1.2][i % 4];
    const r = semiR * 0.58;
    const ps = pawnSize * 0.7;
    return { x: c.x + Math.cos(a) * r - ps / 2, y: c.y + Math.sin(a) * r - ps / 2 };
  };

  const occupancy: Record<number, string[]> = {};
  for (const uid of order) {
    if (outOf(uid)) continue;
    (pawns[uid] ?? []).forEach((idx, k) => {
      if (idx < 0) return;
      (occupancy[cellOf(uid, idx)] ??= []).push(`${uid}:${k}`);
    });
  }
  const targets: Record<string, { x: number; y: number }> = {};
  /** Pawns sharing a square: all the same smaller size. */
  const scaleOf: Record<string, number> = {};
  /** My / their pairs and triples on plain squares get a count badge. */
  const groups: { x: number; y: number; n: number; color: string }[] = [];
  for (const [cellNo, keys] of Object.entries(occupancy)) {
    const shared = keys.length > 1;
    keys.forEach((key, i) => {
      const [ox, oy] = shared ? SPOTS[i % SPOTS.length] : [0, 0];
      const sc = shared ? 0.74 : 1;
      scaleOf[key] = sc;
      const xy = cellXY(Number(cellNo), ox * 0.95, oy * 0.95);
      targets[key] = { x: xy.x + (pawnSize * (1 - sc)) / 2, y: xy.y + (pawnSize * (1 - sc)) / 2 };
    });
    const byOwner: Record<string, number> = {};
    keys.forEach((key) => (byOwner[key.split(':')[0]] = (byOwner[key.split(':')[0]] ?? 0) + 1));
    for (const [uid, n] of Object.entries(byOwner)) {
      if (n < 2) continue;
      const c = Number(cellNo);
      if (chammaIsSafe(rotateCell(c, -view), s.safe ?? 'corners')) continue;
      groups.push({ x: off + (c % 5) * cell + cell * 0.82, y: off + Math.floor(c / 5) * cell + cell * 0.18, n, color: colorOf(uid).hex });
    }
  }

  const anims = useRef<Record<string, Animated.ValueXY>>({});
  const lifts = useRef<Record<string, Animated.Value>>({});
  const seenAt = useRef<number | undefined>(s.last?.at);
  const ensure = (key: string, xy: { x: number; y: number }) => {
    if (!anims.current[key]) anims.current[key] = new Animated.ValueXY(xy);
    if (!lifts.current[key]) lifts.current[key] = new Animated.Value(0);
  };
  for (const [key, xy] of Object.entries(targets)) ensure(key, xy);

  /** Walk a pawn square by square (from its half-circle if it is coming in). Returns the time. */
  const walk = (key: string, uid: string, from: number, to: number, delay: number) => {
    const [, k] = key.split(':');
    ensure(key, semiSpot(uid, Number(k)));
    const a = anims.current[key];
    const lift = lifts.current[key];
    const wrapped = from >= 0 && to < from;
    const steps = chammaSteps(from, to, !wrapped);
    if (from < 0) a.setValue(semiSpot(uid, Number(k)));
    Animated.sequence([
      Animated.delay(delay),
      ...steps.map((idx) =>
        Animated.parallel([
          Animated.timing(a, { toValue: cellXY(cellOf(uid, idx)), duration: STEP, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
          Animated.sequence([
            Animated.timing(lift, { toValue: 1, duration: STEP / 2, easing: Easing.out(Easing.quad), useNativeDriver: false }),
            Animated.timing(lift, { toValue: 0, duration: STEP / 2, easing: Easing.in(Easing.quad), useNativeDriver: false }),
          ]),
        ]),
      ),
    ]).start();
    return { steps: steps.length, ms: delay + steps.length * STEP };
  };

  // Seeds sound for every throw (anyone's).
  const thrownSeen = useRef(s.thrownAt);
  const [throwing, setThrowing] = useState(false);
  useEffect(() => {
    setThrowing(false);
    if (s.thrownAt && s.thrownAt !== thrownSeen.current) playGameSound('seeds');
    thrownSeen.current = s.thrownAt;
  }, [s.thrownAt]);
  useEffect(() => {
    if (!throwing) return;
    const t1 = setTimeout(() => setThrowing(false), 6000);
    return () => clearTimeout(t1);
  }, [throwing]);

  const last = s.last;
  /** Where every pawn was drawn last (for the cut pawns' flight home). */
  const lastXY = useRef<Record<string, { x: number; y: number }>>({});
  const [burst, setBurst] = useState<{ x: number; y: number; at: number } | null>(null);
  /** A move is still playing out: the turn shown stays with the mover until it is done (owner). */
  const [settling, setSettling] = useState(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const settleFor = (ms: number) => {
    setSettling(true);
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => setSettling(false), ms);
  };
  useEffect(() => () => clearTimeout(settleTimer.current), []);
  const [flying, setFlying] = useState<{ key: string; color: { hex: string; dark: string }; from: { x: number; y: number }; to: { x: number; y: number } }[]>([]);
  /**
   * Cut pawns stay drawn on their square until the attacker has walked there (owner, 2026-12-01:
   * they used to jump home at once and then fly) — only then they fly home and appear there.
   */
  const [held, setHeld] = useState<{ key: string; color: { hex: string; dark: string }; xy: { x: number; y: number } }[]>([]);
  const cutKeys = useRef<string[]>([]);
  const cutFrom = useRef<Record<string, { x: number; y: number }>>({});
  useEffect(() => {
    if (!held.length) return;
    const id = setTimeout(() => {
      setHeld([]);
      cutKeys.current = [];
    }, 8000);
    return () => clearTimeout(id);
  }, [held]);
  useEffect(() => {
    const isNew = last && last.at !== seenAt.current && last.pawn !== undefined;
    const movers = isNew ? (last!.pawns ?? [last!.pawn!, ...(last!.pawn2 != null ? [last!.pawn2] : [])]).map((k) => `${last!.userId}:${k}`) : [];
    const capKeys = isNew && last?.captured?.length ? last.captured.map((c) => `${c.userId}:${c.pawn}`) : [];
    if (capKeys.length) {
      cutKeys.current = capKeys;
      const n0 = cellOf(last!.userId, last!.to);
      cutFrom.current = Object.fromEntries(capKeys.map((k) => [k, lastXY.current[k] ?? cellXY(n0)]));
      setHeld(last!.captured!.map((c) => ({ key: `${c.userId}:${c.pawn}`, color: colorOf(c.userId), xy: lastXY.current[`${c.userId}:${c.pawn}`] ?? cellXY(n0) })));
    }
    const opt = optimistic.current;
    for (const [key, xy] of Object.entries(targets)) {
      if (movers.includes(key) || opt?.keys.includes(key) || cutKeys.current.includes(key)) continue;
      Animated.spring(anims.current[key], { toValue: xy, friction: 8, useNativeDriver: false }).start();
    }
    if (!isNew || !last || !movers.length) return;
    seenAt.current = last.at;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const finish = (wait: number) => {
      settleFor(wait + 350);
      timers.push(
        setTimeout(() => {
          for (const key of movers) {
            const xy = targets[key];
            if (xy && anims.current[key]) Animated.spring(anims.current[key], { toValue: xy, friction: 7, useNativeDriver: false }).start();
          }
          if (last.captured?.length) {
            // A cut: a burst on the square and the cut pawns fly back to their half-circle.
            playGameSound('cut');
            const n = cellOf(last.userId, last.to);
            setBurst({ x: off + (n % 5) * cell + cell / 2, y: off + Math.floor(n / 5) * cell + cell / 2, at: Date.now() });
            setFlying(
              last.captured.map((c) => {
                const key = `${c.userId}:${c.pawn}`;
                return { key, color: colorOf(c.userId), from: cutFrom.current[key] ?? cellXY(n), to: semiSpot(c.userId, c.pawn) };
              }),
            );
            setHeld([]);
            timers.push(
              setTimeout(() => {
                setFlying([]);
                // Pawns sent back to the start square (start on the board) appear there now.
                for (const key of cutKeys.current) {
                  const xy = targets[key];
                  if (xy && anims.current[key]) anims.current[key].setValue(xy);
                }
                cutKeys.current = [];
              }, 900),
            );
          } else if (last.to === CHAMMA_HOME) playGameSound('home');
        }, wait),
      );
    };
    if (opt && movers.every((k) => opt.keys.includes(k)) && opt.from === last.from && opt.to === last.to) {
      // My own move: already walking — just settle it when the walk ends.
      optimistic.current = null;
      finish(Math.max(0, opt.endAt - Date.now()));
    } else {
      optimistic.current = null;
      let longest = 0;
      movers.forEach((key, i) => {
        const { steps, ms } = walk(key, last.userId, last.from, last.to, i * 90);
        longest = Math.max(longest, ms);
        if (i === 0) for (let j = 0; j < steps; j++) timers.push(setTimeout(() => playGameSound('move'), j * STEP + STEP - 30));
      });
      finish(longest);
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last?.at, JSON.stringify(pawns), size, view]);
  // Remember where pawns stand (for the next cut).
  useEffect(() => {
    lastXY.current = { ...lastXY.current, ...targets };
  });
  /** Cut pawns not drawn in their usual place yet (still on the square, or in the air). */
  const hiddenCut = new Set([...held.map((h) => h.key), ...flying.map((f) => f.key)]);

  /** Move pawn k (and count − 1 more from its square) at once; the server confirms behind it. */
  const doMove = (k: number, count: number) => {
    const opt = optionsFor(k).find((o) => o.count === count);
    if (!opt) return;
    setChooser(null);
    const from = myPawns[k];
    const group = [k, ...myPawns.map((p, i) => (p === from && i !== k ? i : -1)).filter((i) => i >= 0)].slice(0, count);
    const keys = group.map((i) => `${me}:${i}`);
    setPending(k);
    let longest = 0;
    group.forEach((i, n) => {
      const { steps, ms } = walk(`${me}:${i}`, me, from, opt.to, n * 90);
      longest = Math.max(longest, ms);
      if (n === 0) for (let j = 0; j < steps; j++) setTimeout(() => playGameSound('move'), j * STEP + STEP - 30);
    });
    optimistic.current = { keys, from, to: opt.to, endAt: Date.now() + longest };
    onMove(k, count).then((ok) => {
      if (ok) return;
      // Refused: put everything back where the server has it.
      optimistic.current = null;
      setPending(null);
      group.forEach((i) => {
        const key = `${me}:${i}`;
        if (from < 0) anims.current[key]?.setValue(semiSpot(me, i));
        else if (targets[key]) Animated.spring(anims.current[key], { toValue: targets[key], friction: 8, useNativeDriver: false }).start();
      });
    });
  };
  /** Tap a pawn: one way to move → it moves; more (bring 1 or 2 in, one pawn or the group) → ask. */
  const tapPawn = (k: number) => {
    if (!canMove || pending !== null) return;
    const list = optionsFor(k);
    if (!list.length) return;
    if (list.length === 1) doMove(k, list[0].count);
    else setChooser({ k, list });
  };

  // Only one possible move: make it for me, like in Ludo.
  const autoFor = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!canMove || pending !== null || autoFor.current === s.thrownAt) return;
    if (options.length !== 1) return;
    autoFor.current = s.thrownAt;
    const id = setTimeout(() => doMove(options[0].pawn, options[0].count), 850);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canMove, s.thrownAt, pending]);

  // A 4 (Chamma) or an 8 (Ashta): a lucky jingle.
  const luckyFor = useRef(s.thrownAt);
  useEffect(() => {
    if (!s.thrownAt || luckyFor.current === s.thrownAt) return;
    luckyFor.current = s.thrownAt;
    const v = (s.seeds ?? []).filter(Boolean).length || 8;
    if (v === 4 || v === 8) {
      const id = setTimeout(() => playGameSound('lucky'), 650);
      return () => clearTimeout(id);
    }
  }, [s.thrownAt, s.seeds]);

  const glow = useRef(new Animated.Value(0)).current;
  const showGlow = canMove && pending === null;
  useEffect(() => {
    if (!showGlow) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 450, useNativeDriver: false }),
        Animated.timing(glow, { toValue: 0, duration: 450, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [showGlow, glow]);

  const sidesInUse = order.map((u) => sides[u] ?? 0);
  const lastValue = s.thrownAt ? (s.seeds ?? []).filter(Boolean).length || 8 : null;
  const canThrow = isMyTurn && g.phase === 'throw' && !throwing && !settling;
  /** Whose turn to show: the mover until their move has played out, then the next player. */
  const shownTurn = settling && last ? last.userId : s.turn;
  const pendingKey = pending !== null ? `${me}:${pending}` : null;
  const boardKeys = Object.keys(targets);
  if (pendingKey && !boardKeys.includes(pendingKey)) boardKeys.push(pendingKey);

  const status = (() => {
    if (throwing) return t('party.chamma.throwing');
    if (canMove && pending === null) return t('party.chamma.tapPawn', { count: seconds });
    if (canThrow) return t('party.chamma.yourThrow');
    if (last?.captured?.length) return t('party.chamma.cutMsg', { name: nameOf(last.userId) });
    if (s.thrownAt && lastValue) {
      const label = lastValue === 8 ? ` · ${t('party.chamma.ashta')}` : lastValue === 4 ? ` · ${t('party.chamma.chamma')}` : '';
      return `${nameOf(s.thrownBy)} ${t('party.chamma.threwN', { count: lastValue })}${label}`;
    }
    return t('party.chamma.firstThrow');
  })();

  const dockPlayers: DockPlayer[] = order.flatMap((uid) => {
    const p = state.players.find((x) => x.userId === uid);
    if (!p) return [];
    const home = (pawns[uid] ?? []).filter((x) => x === CHAMMA_HOME).length;
    return [
      {
        userId: uid,
        name: nameOf(uid),
        avatarKey: p.avatarKey,
        color: colorOf(uid),
        value: outOf(uid) ? t('party.board.out') : g.rounds > 1 ? `🏆 ${s.wins?.[uid] ?? 0}` : '',
        misses: s.misses?.[uid] ?? 0,
        out: outOf(uid),
        badge: cut[uid] ? '⚔️' : undefined,
        sub: teams ? { text: t((sides[uid] ?? 0) % 2 ? 'party.chamma.teamB' : 'party.chamma.teamA'), color: (sides[uid] ?? 0) % 2 ? '#93C5FD' : '#FCA5A5' } : undefined,
      },
    ];
  });

  return (
    <View>
      <View style={{ width: total, height: total, alignSelf: 'center', marginHorizontal: -(spacing.lg - 8) }}>
        {/* Half-circles outside each start square (behind the frame, so only the outer half shows) */}
        <Svg width={total} height={total} style={StyleSheet.absoluteFill}>
          {order.map((uid) => {
            if (outOf(uid)) return null;
            const c = semiCentre(uid);
            const col = colorOf(uid);
            return (
              <G key={uid}>
                <Circle cx={c.x} cy={c.y} r={semiR} fill={col.dark} stroke={col.hex} strokeWidth={2} opacity={uid === s.turn ? 1 : 0.85} />
                <Circle cx={c.x} cy={c.y} r={semiR * 0.8} fill="rgba(0,0,0,0.25)" />
              </G>
            );
          })}
        </Svg>
        <View style={[styles.frame, { left: gut, top: gut, width: size + FRAME * 2, height: size + FRAME * 2, backgroundColor: look.bg, borderColor: look.border }]}>
          <BoardArt size={size} sidesInUse={sidesInUse} safe={s.safe ?? 'corners'} view={view} look={look} />
        </View>

        {/* Waiting pawns in each half-circle (mine glow when a 4 / 8 lets one in) */}
        {order.map((uid) => {
          if (outOf(uid)) return null;
          const c = colorOf(uid);
          return (pawns[uid] ?? []).map((idx, k) => {
            if (idx !== -1 || (uid === me && pending === k) || hiddenCut.has(`${uid}:${k}`)) return null;
            const spot = semiSpot(uid, k);
            const movable = uid === me && legal[k] && pending === null;
            return (
              <Pressable key={`w${uid}${k}`} onPress={() => tapPawn(k)} disabled={!movable} hitSlop={6} style={[styles.abs, { left: spot.x, top: spot.y }]}>
                {movable ? <Animated.View style={[styles.halo, haloStyle(pawnSize * 0.7, glow)]} /> : null}
                <Token color={c.hex} dark={c.dark} size={pawnSize * 0.7} />
              </Pressable>
            );
          });
        })}

        {/* Pawns on the board */}
        {boardKeys.map((key) => {
          const [uid, k] = key.split(':');
          const c = colorOf(uid);
          const idx = (pawns[uid] ?? [])[Number(k)];
          const movable = uid === me && legal[Number(k)] && idx >= 0 && pending === null;
          const chosen = key === pendingKey;
          const a = anims.current[key];
          const lift = lifts.current[key];
          if (!a || !lift || hiddenCut.has(key)) return null;
          return (
            <Animated.View
              key={key}
              style={[
                styles.abs,
                {
                  zIndex: chosen ? 5 : 1,
                  transform: [...a.getTranslateTransform(), { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [chosen ? 1.12 : 1, 1.3] }) }],
                },
              ]}
            >
              <Pressable onPress={() => tapPawn(Number(k))} disabled={!movable} hitSlop={10}>
                {movable ? <Animated.View style={[styles.halo, haloStyle(pawnSize * (scaleOf[key] ?? 1), glow)]} /> : null}
                <Token color={c.hex} dark={c.dark} size={pawnSize * (scaleOf[key] ?? 1)} glow={idx === CHAMMA_HOME || chosen} />
              </Pressable>
            </Animated.View>
          );
        })}

        {/* Pairs / triples on plain squares: a small count badge in the owner's colour. */}
        {groups.map((gr, i) => (
          <View key={`g${i}`} pointerEvents="none" style={[styles.groupBadge, { left: gr.x - 9, top: gr.y - 9, borderColor: gr.color }]}>
            <T style={styles.groupText} maxFontSizeMultiplier={1}>
              ×{gr.n}
            </T>
          </View>
        ))}

        {/* Cut pawns waiting on their square for the attacker to arrive */}
        {held.map((h) => (
          <View key={`held${h.key}`} pointerEvents="none" style={[styles.abs, { left: h.xy.x, top: h.xy.y }]}>
            <Token color={h.color.hex} dark={h.color.dark} size={pawnSize} />
          </View>
        ))}
        {/* A cut: a burst on the square… */}
        {burst ? <CutBurst key={burst.at} x={burst.x} y={burst.y} size={cell} onDone={() => setBurst(null)} /> : null}
        {/* …and the cut pawns fly back to their half-circle, spinning. */}
        {flying.map((fp) => (
          <FlyHome key={fp.key} from={fp.from} to={fp.to} color={fp.color} size={pawnSize * 0.8} />
        ))}

        {/* More than one way to move: choose (bring 1 or 2 in / one pawn or the group). */}
        {chooser ? (
          <View style={styles.chooser}>
            <T style={styles.chooserTitle} maxFontSizeMultiplier={1}>
              {t('party.chamma.chooseMove')}
            </T>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {chooser.list.map((o) => (
                <Pressable key={o.count} onPress={() => doMove(chooser.k, o.count)} style={({ pressed }) => [styles.chooserBtn, pressed && { opacity: 0.8 }]}>
                  <T style={styles.chooserBig} maxFontSizeMultiplier={1}>
                    {myPawns[chooser.k] < 0 ? t('party.chamma.bringIn', { count: o.count }) : o.count === 1 ? t('party.chamma.moveOne') : t('party.chamma.moveGroup', { count: o.count })}
                  </T>
                  {myPawns[chooser.k] >= 0 ? (
                    <T style={styles.chooserSmall} maxFontSizeMultiplier={1}>
                      {t('party.chamma.squares', { count: (throwValue ?? 0) / o.count })}
                    </T>
                  ) : null}
                </Pressable>
              ))}
            </View>
            <Pressable onPress={() => setChooser(null)} hitSlop={8}>
              <T style={styles.chooserCancel} maxFontSizeMultiplier={1}>
                {t('common.cancel')}
              </T>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* A series: which game this is. */}
      {g.rounds > 1 ? (
        <View style={styles.seriesPill}>
          <T style={styles.seriesText} maxFontSizeMultiplier={1}>
            🏆 {t('party.chamma.gameOf', { n: g.roundNo, total: g.rounds })}
          </T>
        </View>
      ) : null}
      <GameDock
        players={dockPlayers}
        meId={me}
        turnId={shownTurn}
        canAct={canThrow}
        busy={busy}
        onAct={() => {
          if (!canThrow) return;
          setThrowing(true);
          onThrow();
        }}
        actLabel={t('party.board.tapThrow')}
        seconds={seconds}
        felt="rgba(42,27,18,0.92)"
        hideTimer={pending !== null || settling}
        status={status}
        center={<SeedPad seeds={s.seeds ?? [true, false, true, false]} throwKey={s.thrownAt} throwing={throwing} value={lastValue} />}
      />
      <T variant="tiny" muted center>
        {s.needCut === false ? t('party.chamma.noCutNeeded') : myCut ? t('party.chamma.innerOpen') : t('party.chamma.needCut')}
      </T>
    </View>
  );
}

/** A cut: a bright ring bursts out of the square with a 💥 that pops and fades. */
function CutBurst({ x, y, size, onDone }: { x: number; y: number; size: number; onDone: () => void }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(p, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(onDone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View pointerEvents="none" style={[styles.abs, { left: x - size, top: y - size, width: size * 2, height: size * 2, alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View
        style={{
          position: 'absolute',
          width: size * 1.6,
          height: size * 1.6,
          borderRadius: size,
          borderWidth: 5,
          borderColor: '#FDE047',
          backgroundColor: 'rgba(239,68,68,0.35)',
          opacity: p.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1.4] }) }],
        }}
      />
      <Animated.Text
        style={{
          fontSize: size * 0.7,
          opacity: p.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
          transform: [{ scale: p.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.3, 1.3, 1] }) }],
        }}
      >
        💥
      </Animated.Text>
    </View>
  );
}

/** A cut pawn flies back to its half-circle in an arc, spinning. */
function FlyHome({ from, to, color, size }: { from: { x: number; y: number }; to: { x: number; y: number }; color: { hex: string; dark: string }; size: number }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(p, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  }, [p]);
  const midY = Math.min(from.y, to.y) - 60;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.abs,
        {
          zIndex: 9,
          transform: [
            { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [from.x, to.x] }) },
            { translateY: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [from.y, midY, to.y] }) },
            { rotate: p.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '720deg'] }) },
            { scale: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.4, 0.8] }) },
          ],
        },
      ]}
    >
      <Token color={color.hex} dark={color.dark} size={size} />
    </Animated.View>
  );
}

const haloStyle = (size: number, glow: Animated.Value) => ({
  width: size + 14,
  height: size + 14,
  borderRadius: size,
  left: -7,
  top: -7,
  opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.95] }),
  transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.2] }) }],
});

const styles = StyleSheet.create({
  seriesPill: { alignSelf: 'center', marginTop: spacing.sm, paddingHorizontal: 12, height: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
  seriesText: { color: '#FDE68A', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  frame: { position: 'absolute', padding: FRAME - 2, borderRadius: 12, backgroundColor: '#1C120C', borderWidth: 2, borderColor: '#F5D06F' },
  abs: { position: 'absolute', left: 0, top: 0 },
  halo: { position: 'absolute', backgroundColor: 'rgba(253,230,138,0.6)' },
  groupBadge: { position: 'absolute', minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 3, backgroundColor: '#1C120C', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', zIndex: 6 },
  groupText: { color: '#FDE68A', fontSize: 10, lineHeight: 13, fontWeight: '800' },
  chooser: { position: 'absolute', left: 16, right: 16, bottom: '38%', zIndex: 10, alignItems: 'center', gap: 10, padding: 14, borderRadius: 18, backgroundColor: 'rgba(28,18,12,0.95)', borderWidth: 2, borderColor: '#F5D06F' },
  chooserTitle: { color: '#FDE68A', fontSize: 14, lineHeight: 18, fontWeight: '800' },
  chooserBtn: { minWidth: 110, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, alignItems: 'center', backgroundColor: '#F5B700', borderWidth: 1.5, borderColor: '#FFF1A8' },
  chooserBig: { color: '#3B1D00', fontSize: 14, lineHeight: 18, fontWeight: '800', textAlign: 'center' },
  chooserSmall: { color: 'rgba(59,29,0,0.8)', fontSize: 11, lineHeight: 14, fontWeight: '600' },
  chooserCancel: { color: 'rgba(255,255,255,0.75)', fontSize: 12, lineHeight: 16, fontWeight: '600' },
});
