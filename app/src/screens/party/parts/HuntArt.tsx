import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { T } from '@/components/ui';
import { HUNT_FLOORS_MAP, HUNT_H, HUNT_W } from '@/game/engine/hunt';
import { fonts } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/**
 * Hide & Hunt drawings in a 3D look (owner, 2026-12-02: "like a real building"): the camera looks
 * down at an angle, so everything with height — walls, furniture, trees, cars, bushes, the fence —
 * is drawn standing up (a lit top + a front face) and the world is drawn row by row from the back,
 * with people slotted between the rows: they walk behind a wall and in front of it.
 */

const rowsOf = (f: number) => HUNT_FLOORS_MAP[f] as readonly string[];
export const huntTileAt = (f: number, x: number, y: number) => rowsOf(f)[y]?.[x] ?? 'V';
const sq = (x: number, y: number, t: number) => `M${x * t} ${y * t}h${t}v${t}h${-t}Z`;

/** Which room a floor tile belongs to (for its floor look). */
function roomOf(x: number, y: number): number {
  if (x < 8 || x > 21 || y < 6 || y > 17) return 7; // outside the building (balconies, shed)
  if (y >= 11 && y <= 12) return 0; // corridor
  const col = x <= 11 ? 0 : x <= 16 ? 1 : 2;
  const row = y <= 9 ? 0 : 1;
  return 1 + row * 3 + col;
}
/** Floors: corridor carpet, then wood / marble / tiles per room. */
const ROOM_FLOOR: { fill: string; line: string; kind: 'plank' | 'tile' }[] = [
  { fill: '#9F1239', line: 'rgba(0,0,0,0.12)', kind: 'tile' },
  { fill: '#C8945E', line: 'rgba(80,45,15,0.35)', kind: 'plank' },
  { fill: '#E5E7EB', line: 'rgba(100,116,139,0.35)', kind: 'tile' },
  { fill: '#B07B4F', line: 'rgba(70,40,15,0.35)', kind: 'plank' },
  { fill: '#D4C4A8', line: 'rgba(90,70,40,0.3)', kind: 'tile' },
  { fill: '#E9D5B7', line: 'rgba(120,90,50,0.3)', kind: 'tile' },
  { fill: '#A97142', line: 'rgba(70,40,15,0.35)', kind: 'plank' },
  { fill: '#C2956B', line: 'rgba(70,40,15,0.35)', kind: 'plank' },
];
const WALL_H = 1.3; // tiles
const ROW_TOP = 2.7; // how far above its tile a row's drawing may reach (tree crowns)

/** The flat ground: grass, stone path, room floors, the balcony decks, stairs, the drop. */
export const HuntFloor = React.memo(function HuntFloor({ f, t }: { f: number; t: number }) {
  const p: Record<string, string> = {};
  const add = (k: string, d: string) => (p[k] = (p[k] ?? '') + d);
  for (let y = 0; y < HUNT_H; y++)
    for (let x = 0; x < HUNT_W; x++) {
      const c = huntTileAt(f, x, y);
      const X = x * t;
      const Y = y * t;
      if (c === ',' || c === 'B' || c === 'T' || c === 'F' || c === 'K' || (c === 'G' && f === 0)) {
        add('grass', sq(x, y, t));
        if ((x * 7 + y * 13) % 3 === 0) add('blade', `M${X + t * 0.25} ${Y + t * 0.7}l${t * 0.05} ${-t * 0.18}l${t * 0.05} ${t * 0.18}M${X + t * 0.6} ${Y + t * 0.4}l${t * 0.04} ${-t * 0.14}l${t * 0.04} ${t * 0.14}`);
        if ((x * 5 + y * 3) % 11 === 0) add('flower', `M${X + t * 0.7} ${Y + t * 0.75}m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0`);
      } else if (c === '=' || c === 'S' || c === 'O') {
        add('stone', sq(x, y, t));
        add('joint', `M${X} ${Y + t / 2}h${t}M${X + t / 2} ${Y}v${t / 2}M${X + (y % 2 ? t / 4 : (3 * t) / 4)} ${Y + t / 2}v${t / 2}`);
      } else if (c === ':') {
        add('deck', sq(x, y, t));
        add('deckLine', `M${X + t / 3} ${Y}v${t}M${X + (2 * t) / 3} ${Y}v${t}`);
      } else if (c === 'V') {
        add('drop', sq(x, y, t));
        // the garden far below: dark crowns of trees
        if ((x * 3 + y * 5) % 7 === 0) add('below', `M${X + t / 2} ${Y + t / 2}m${-t * 0.45} 0a${t * 0.45} ${t * 0.45} 0 1 0 ${t * 0.9} 0a${t * 0.45} ${t * 0.45} 0 1 0 ${-t * 0.9} 0`);
      } else if (c !== '#') {
        const r = roomOf(x, y);
        add(`room${r}`, sq(x, y, t));
        const look = ROOM_FLOOR[r];
        if (look.kind === 'plank') add(`line${r}`, `M${X} ${Y + t / 3}h${t}M${X} ${Y + (2 * t) / 3}h${t}M${X + ((x + y) % 2 ? t * 0.3 : t * 0.7)} ${Y}v${t / 3}`);
        else add(`line${r}`, `M${X} ${Y}h${t}M${X} ${Y}v${t}`);
      }
      // Soft shadow on the ground just south and east of anything tall
      const tall = c === '#' || c === 'X' || c === 'T' || c === 'K';
      if (tall && huntTileAt(f, x, y + 1) !== '#') add('shade', `M${X + t * 0.15} ${Y + t}h${t}v${t * 0.32}h${-t}Z`);
      if (c === '^' || c === 'v') {
        add('stairBase', sq(x, y, t));
        for (let i = 0; i < 5; i++) add(i % 2 ? 'stairDark' : 'stairLight', `M${X} ${Y + (i * t) / 5}h${t}v${t / 5}h${-t}Z`);
      }
    }
  const W = HUNT_W * t;
  const H = HUNT_H * t;
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="lawn" cx="50%" cy="50%" r="75%">
          <Stop offset="0" stopColor="#6BBF59" />
          <Stop offset="1" stopColor="#3F8F3A" />
        </RadialGradient>
        <SvgGradient id="dropG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1C3A24" />
          <Stop offset="1" stopColor="#0C1E13" />
        </SvgGradient>
      </Defs>
      {p.drop ? <Path d={p.drop} fill="url(#dropG)" /> : null}
      {p.below ? <Path d={p.below} fill="rgba(46,125,50,0.35)" /> : null}
      {p.grass ? <Path d={p.grass} fill="url(#lawn)" /> : null}
      {p.blade ? <Path d={p.blade} stroke="#2E7D32" strokeWidth={Math.max(1, t / 24)} fill="none" /> : null}
      {p.flower ? <Path d={p.flower} fill="#FDE047" /> : null}
      {p.stone ? <Path d={p.stone} fill="#C9CDD3" /> : null}
      {p.joint ? <Path d={p.joint} stroke="#9AA1AB" strokeWidth={1.2} fill="none" /> : null}
      {p.deck ? <Path d={p.deck} fill="#A0632F" /> : null}
      {p.deckLine ? <Path d={p.deckLine} stroke="rgba(0,0,0,0.22)" strokeWidth={1.2} fill="none" /> : null}
      {ROOM_FLOOR.map((r, i) => (p[`room${i}`] ? <Path key={`r${i}`} d={p[`room${i}`]} fill={r.fill} /> : null))}
      {ROOM_FLOOR.map((r, i) => (p[`line${i}`] ? <Path key={`l${i}`} d={p[`line${i}`]} stroke={r.line} strokeWidth={1} fill="none" /> : null))}
      {p.stairBase ? <Path d={p.stairBase} fill="#8D6E63" /> : null}
      {p.stairLight ? <Path d={p.stairLight} fill="#BCAAA4" /> : null}
      {p.stairDark ? <Path d={p.stairDark} fill="#6D4C41" /> : null}
      {p.shade ? <Path d={p.shade} fill="rgba(0,0,0,0.2)" /> : null}
    </Svg>
  );
});

/** Everything with height on one row y of the floor: drawn standing up, lit from the top-left. */
const HuntRow = React.memo(function HuntRow({ f, y, t }: { f: number; y: number; t: number }) {
  const oy = ROW_TOP * t; // the row's ground line sits this far down the drawing
  const items: React.ReactNode[] = [];
  const base = oy + t; // the bottom edge of the row's tiles
  const wh = WALL_H * t;
  for (let x = 0; x < HUNT_W; x++) {
    const c = huntTileAt(f, x, y);
    const X = x * t;
    const key = `${x}`;
    if (c === '#') {
      const open = huntTileAt(f, x, y + 1) !== '#';
      items.push(
        <G key={key}>
          {open ? <Rect x={X} y={base - wh} width={t} height={wh} fill="url(#wallFace)" /> : null}
          {open ? <Path d={`M${X} ${base - wh * 0.66}h${t}M${X} ${base - wh * 0.33}h${t}M${X + t / 2} ${base - wh}v${wh * 0.34}M${X + t / 4} ${base - wh * 0.66}v${wh * 0.33}M${X + (3 * t) / 4} ${base - wh * 0.33}v${wh * 0.33}`} stroke="rgba(0,0,0,0.18)" strokeWidth={1} /> : null}
          {open ? <Rect x={X} y={base - t * 0.08} width={t} height={t * 0.08} fill="#3F3A36" /> : null}
          <Rect x={X} y={oy - wh} width={t} height={t} fill="url(#wallTop)" />
          <Path d={`M${X} ${oy - wh}h${t}`} stroke="rgba(255,255,255,0.55)" strokeWidth={1.5} />
          {/* Side edges where the wall ends left / right: its thickness shows */}
          {huntTileAt(f, x - 1, y) !== '#' ? <Rect x={X} y={oy - wh} width={t * 0.1} height={open ? t + wh : t} fill="rgba(60,45,30,0.45)" /> : null}
          {huntTileAt(f, x + 1, y) !== '#' ? <Rect x={X + t * 0.9} y={oy - wh} width={t * 0.1} height={open ? t + wh : t} fill="rgba(40,30,20,0.55)" /> : null}
          {huntTileAt(f, x, y - 1) !== '#' ? <Rect x={X} y={oy - wh} width={t} height={t * 0.06} fill="rgba(255,255,255,0.7)" /> : null}
        </G>,
      );
    } else if (c === 'F') {
      const h = t * 0.75;
      items.push(
        <G key={key}>
          <Rect x={X} y={base - h * 0.75} width={t} height={t * 0.1} fill="#A0703F" />
          <Rect x={X} y={base - h * 0.35} width={t} height={t * 0.1} fill="#A0703F" />
          <Rect x={X + t * 0.4} y={base - h} width={t * 0.2} height={h} fill="#6D4425" />
          <Path d={`M${X + t * 0.4} ${base - h} l${t * 0.1} ${-t * 0.12} l${t * 0.1} ${t * 0.12}Z`} fill="#8B5A2B" />
        </G>,
      );
    } else if (c === 'X') {
      // furniture as boxes with height: bed, sofa or table
      const kind = (x * 3 + y) % 3;
      const h = t * (kind === 2 ? 0.42 : 0.5);
      const X0 = X + t * 0.06;
      const w = t * 0.88;
      const topY = oy + t * 0.06 - h;
      const colors = kind === 0 ? ['#F8FAFC', '#CBD5E1'] : kind === 1 ? ['#7C3AED', '#5B21B6'] : ['#A16207', '#713F12'];
      items.push(
        <G key={key}>
          <Rect x={X0} y={topY + t * 0.88} width={w} height={h} fill={colors[1]} />
          <Rect x={X0} y={topY} width={w} height={t * 0.88} rx={t * 0.08} fill={colors[0]} stroke="rgba(0,0,0,0.25)" strokeWidth={1} />
          {kind === 0 ? (
            <>
              <Rect x={X0} y={topY + t * 0.35} width={w} height={t * 0.53} rx={t * 0.06} fill="#3B82F6" />
              <Rect x={X0 + w * 0.15} y={topY + t * 0.07} width={w * 0.7} height={t * 0.2} rx={t * 0.06} fill="#fff" stroke="#CBD5E1" strokeWidth={1} />
            </>
          ) : kind === 1 ? (
            <>
              <Rect x={X0} y={topY} width={w} height={t * 0.25} rx={t * 0.08} fill="#6D28D9" />
              <Rect x={X0 + w * 0.08} y={topY + t * 0.3} width={w * 0.38} height={t * 0.5} rx={t * 0.06} fill="#A78BFA" />
              <Rect x={X0 + w * 0.54} y={topY + t * 0.3} width={w * 0.38} height={t * 0.5} rx={t * 0.06} fill="#A78BFA" />
            </>
          ) : (
            <>
              <Circle cx={X0 + w / 2} cy={topY + t * 0.44} r={t * 0.16} fill="#F8FAFC" />
              <Circle cx={X0 + w / 2} cy={topY + t * 0.44} r={t * 0.08} fill="#F97316" />
            </>
          )}
        </G>,
      );
    } else if (c === 'T') {
      const cx = X + t / 2;
      items.push(
        <G key={key}>
          <Rect x={cx - t * 0.12} y={base - t * 1.5} width={t * 0.24} height={t * 1.35} rx={t * 0.08} fill="url(#trunk)" />
          <Circle cx={cx + t * 0.15} cy={base - t * 1.75} r={t * 0.9} fill="rgba(0,0,0,0.15)" />
          <Circle cx={cx - t * 0.45} cy={base - t * 1.55} r={t * 0.6} fill="#1B5E20" />
          <Circle cx={cx + t * 0.45} cy={base - t * 1.6} r={t * 0.6} fill="#2E7D32" />
          <Circle cx={cx} cy={base - t * 2.0} r={t * 0.78} fill="url(#crown)" />
          <Circle cx={cx - t * 0.25} cy={base - t * 2.3} r={t * 0.22} fill="rgba(255,255,255,0.18)" />
        </G>,
      );
    } else if (c === 'B' || (c === 'G' && f === 0)) {
      const cx = X + t / 2;
      items.push(
        <G key={key}>
          <Ellipse cx={cx} cy={base - t * 0.12} rx={t * 0.55} ry={t * 0.18} fill="rgba(0,0,0,0.22)" />
          <Circle cx={cx - t * 0.3} cy={base - t * 0.42} r={t * 0.4} fill="#1B5E20" />
          <Circle cx={cx + t * 0.3} cy={base - t * 0.45} r={t * 0.4} fill="#2E7D32" />
          <Circle cx={cx} cy={base - t * 0.75} r={t * 0.48} fill="url(#leaf)" />
          <Circle cx={cx - t * 0.18} cy={base - t * 0.95} r={t * 0.11} fill="rgba(255,255,255,0.28)" />
          <Circle cx={cx + t * 0.22} cy={base - t * 0.6} r={t * 0.05} fill="#F9A8D4" />
          <Circle cx={cx - t * 0.32} cy={base - t * 0.5} r={t * 0.045} fill="#FDE047" />
        </G>,
      );
    } else if (c === 'P' || (c === 'G' && f > 0)) {
      const cx = X + t / 2;
      items.push(
        <G key={key}>
          <Path d={`M${cx - t * 0.24} ${base - t * 0.42} h${t * 0.48} l${-t * 0.07} ${t * 0.36} h${-t * 0.34} Z`} fill="url(#pot)" />
          <Rect x={cx - t * 0.27} y={base - t * 0.46} width={t * 0.54} height={t * 0.08} rx={t * 0.03} fill="#9A3412" />
          {[-0.34, -0.14, 0.1, 0.32].map((k, i) => (
            <Ellipse key={i} cx={cx + k * t} cy={base - t * (0.85 + (i % 2) * 0.12)} rx={t * 0.14} ry={t * 0.42} fill={i % 2 ? '#15803D' : '#22C55E'} transform={`rotate(${k * 70} ${cx + k * t} ${base - t * 0.6})`} />
          ))}
          <Circle cx={cx} cy={base - t * 1.05} r={t * 0.24} fill="url(#leaf)" />
        </G>,
      );
    } else if (c === 'K' && huntTileAt(f, x - 1, y) !== 'K' && huntTileAt(f, x, y - 1) !== 'K') {
      // a car (2 × 2), drawn once from its back-left tile
      const n = (x + y) % 4;
      const body = ['#DC2626', '#2563EB', '#F59E0B', '#059669'][n];
      const top = oy - t * 0.45;
      items.push(
        <G key={key}>
          <Ellipse cx={X + t} cy={base + t * 1.0} rx={t * 1.0} ry={t * 0.3} fill="rgba(0,0,0,0.25)" />
          <Rect x={X + t * 0.1} y={top + t * 1.6} width={t * 1.8} height={t * 0.55} rx={t * 0.1} fill={body} stroke="rgba(0,0,0,0.35)" strokeWidth={1} />
          <Rect x={X + t * 0.1} y={top} width={t * 1.8} height={t * 1.7} rx={t * 0.35} fill={body} stroke="rgba(0,0,0,0.35)" strokeWidth={1} />
          <Rect x={X + t * 0.35} y={top + t * 0.3} width={t * 1.3} height={t * 1.05} rx={t * 0.2} fill="#1E293B" />
          <Rect x={X + t * 0.45} y={top + t * 0.38} width={t * 1.1} height={t * 0.3} rx={t * 0.1} fill="#7DD3FC" />
          <Rect x={X + t * 0.25} y={top + t * 2.0} width={t * 0.3} height={t * 0.12} rx={t * 0.05} fill="#FDE68A" />
          <Rect x={X + t * 1.45} y={top + t * 2.0} width={t * 0.3} height={t * 0.12} rx={t * 0.05} fill="#FDE68A" />
          <Circle cx={X + t * 0.45} cy={top + t * 2.18} r={t * 0.16} fill="#111827" />
          <Circle cx={X + t * 1.55} cy={top + t * 2.18} r={t * 0.16} fill="#111827" />
        </G>,
      );
    } else if (c === 'O' && huntTileAt(f, x - 1, y) !== 'O' && huntTileAt(f, x, y - 1) !== 'O') {
      // the fountain (4 × 2)
      const cx = X + t * 2;
      const cy = oy + t;
      items.push(
        <G key={key}>
          <Ellipse cx={cx} cy={cy + t * 0.25} rx={t * 2} ry={t * 1.0} fill="#94A3B8" />
          <Ellipse cx={cx} cy={cy} rx={t * 2} ry={t * 1.0} fill="#CBD5E1" />
          <Ellipse cx={cx} cy={cy} rx={t * 1.7} ry={t * 0.8} fill="url(#water)" />
          <Rect x={cx - t * 0.15} y={cy - t * 1.1} width={t * 0.3} height={t * 1.1} rx={t * 0.1} fill="#E2E8F0" />
          <Ellipse cx={cx} cy={cy - t * 1.1} rx={t * 0.5} ry={t * 0.2} fill="#BAE6FD" />
          <Path d={`M${cx} ${cy - t * 1.15} q${-t * 0.6} ${-t * 0.4} ${-t * 0.9} ${t * 0.6} M${cx} ${cy - t * 1.15} q${t * 0.6} ${-t * 0.4} ${t * 0.9} ${t * 0.6}`} stroke="#E0F2FE" strokeWidth={2} fill="none" />
        </G>,
      );
    } else if (c === ':' && huntTileAt(f, x, y + 1) === 'V') {
      // balcony railing over the drop
      items.push(<Rect key={key} x={X} y={base - t * 0.55} width={t} height={t * 0.08} fill="#E5E7EB" />);
    }
  }
  if (!items.length) return null;
  return (
    <Svg width={HUNT_W * t} height={(ROW_TOP + 1.4) * t} style={{ position: 'absolute', left: 0, top: (y - ROW_TOP) * t }} pointerEvents="none">
      <Defs>
        <SvgGradient id="wallFace" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={f === 0 ? '#D6C3A5' : '#CFC6B8'} />
          <Stop offset="1" stopColor={f === 0 ? '#A68B6A' : '#9C9283'} />
        </SvgGradient>
        <SvgGradient id="wallTop" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F5F0E6" />
          <Stop offset="1" stopColor="#D9CFBF" />
        </SvgGradient>
        <SvgGradient id="trunk" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#8D6E63" />
          <Stop offset="1" stopColor="#4E342E" />
        </SvgGradient>
        <RadialGradient id="crown" cx="38%" cy="32%" r="70%">
          <Stop offset="0" stopColor="#81C784" />
          <Stop offset="0.55" stopColor="#388E3C" />
          <Stop offset="1" stopColor="#1B5E20" />
        </RadialGradient>
        <RadialGradient id="leaf" cx="38%" cy="32%" r="70%">
          <Stop offset="0" stopColor="#A5D6A7" />
          <Stop offset="0.5" stopColor="#43A047" />
          <Stop offset="1" stopColor="#1B5E20" />
        </RadialGradient>
        <SvgGradient id="pot" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#EA580C" />
          <Stop offset="1" stopColor="#9A3412" />
        </SvgGradient>
        <RadialGradient id="water" cx="45%" cy="40%" r="65%">
          <Stop offset="0" stopColor="#7DD3FC" />
          <Stop offset="1" stopColor="#0369A1" />
        </RadialGradient>
      </Defs>
      {items}
    </Svg>
  );
});

/** Every row of one floor, each at its depth (zIndex 2y + 1; people stand at 2y + 2). */
export const HuntRows = React.memo(function HuntRows({ f, t }: { f: number; t: number }) {
  return (
    <>
      {Array.from({ length: HUNT_H }, (_, y) => (
        <View key={y} pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 2 * y + 1 }]}>
          <HuntRow f={f} y={y} t={t} />
        </View>
      ))}
    </>
  );
});
/** The zIndex of someone standing at tile row y (just in front of that row's walls and trees). */
export const huntZ = (y: number) => 2 * Math.floor(y) + 2;

/** A small map of my floor (top-right). */
export const HuntMiniMap = React.memo(function HuntMiniMap({ f, size }: { f: number; size: number }) {
  const t = size / HUNT_W;
  const p: Record<string, string> = {};
  const add = (k: string, d: string) => (p[k] = (p[k] ?? '') + d);
  for (let y = 0; y < HUNT_H; y++)
    for (let x = 0; x < HUNT_W; x++) {
      const c = huntTileAt(f, x, y);
      const k = c === '#' || c === 'F' ? 'wall' : c === 'V' ? 'drop' : c === 'B' || c === 'P' || c === 'G' || c === 'T' ? 'green' : c === ',' ? 'grass' : c === '^' || c === 'v' ? 'stairs' : 'floor';
      add(k, sq(x, y, t));
    }
  return (
    <Svg width={size} height={size}>
      {p.drop ? <Path d={p.drop} fill="#0B1F15" /> : null}
      {p.grass ? <Path d={p.grass} fill="#4CAF50" /> : null}
      {p.green ? <Path d={p.green} fill="#1B5E20" /> : null}
      {p.floor ? <Path d={p.floor} fill="#E7D3B0" /> : null}
      {p.stairs ? <Path d={p.stairs} fill="#FDE047" /> : null}
      {p.wall ? <Path d={p.wall} fill="#3F3F46" /> : null}
    </Svg>
  );
});

/** A cartoon-free gun (dark metal, wooden grip). */
export function HuntGun({ size }: { size: number }) {
  return (
    <Svg width={size} height={size * 0.6} viewBox="0 0 40 24">
      <Path d="M2 7 h27 l3 -3 h6 v7 h-6 l-2 2 h-9 l-2 3 h-5 l-2 6 h-7 l2 -8 h-5 Z" fill="#1F2937" stroke="#0B0F19" strokeWidth={1} strokeLinejoin="round" />
      <Path d="M13 13 h5 l-2 3 h-5 l-2 6 h-7 l2 -8 Z" fill="#7C4A1E" />
      <Rect x={4} y={8.5} width={20} height={1.6} rx={0.8} fill="#64748B" />
    </Svg>
  );
}

export type HuntLook = 'normal' | 'grass' | 'hunter' | 'ghost';

const SKINS = ['#F1C27D', '#E0AC69', '#C68642', '#8D5524', '#FFDBAC', '#D9A066'];
const HAIRS = ['#2B1B10', '#1A1A1A', '#5A3825', '#3B2A1A', '#7B4B2A', '#111111'];

/**
 * A person standing up (seen at the camera's angle): shoes, trousers, a shirt in their colour, skin,
 * hair, a face — arms and legs swing when they walk; facing away shows the back of the head.
 * Grass clothes = a leafy ghillie suit with a hood; the hunter = dark vest, cap and the gun held
 * out; hit = a see-through ghost floating up.
 */
export function HuntPerson({
  size,
  seat,
  shirt,
  look,
  moving,
  left,
  back,
  label,
  me,
}: {
  size: number;
  seat: number;
  shirt: string;
  look: HuntLook;
  moving: boolean;
  left: boolean;
  back: boolean;
  label: string;
  me: boolean;
}) {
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
        Animated.timing(swing, { toValue: 1, duration: 150, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(swing, { toValue: -1, duration: 300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(swing, { toValue: 0, duration: 150, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [moving, look, swing]);
  useEffect(() => {
    if (look !== 'ghost') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [look, bob]);

  // Units: a 40 × 80 figure; k = pixels per unit.
  const k = size / 40;
  const W = 40 * k;
  const H = 80 * k;
  const skin = SKINS[seat % SKINS.length];
  const hair = HAIRS[(seat * 3) % HAIRS.length];
  const longHair = seat % 3 === 1;
  const grass = look === 'grass';
  const hunt = look === 'hunter';
  const top = grass ? '#4D7C0F' : hunt ? '#1F2937' : shirt;
  const pants = grass ? '#3F6212' : hunt ? '#111827' : '#1E3A8A';
  const legRot = (dir: 1 | -1) => swing.interpolate({ inputRange: [-1, 1], outputRange: [`${-24 * dir}deg`, `${24 * dir}deg`] });
  const pivot = (len: number, rot: Animated.AnimatedInterpolation<string>) => [{ translateY: -len / 2 }, { rotate: rot }, { translateY: len / 2 }];
  const leaves = (w: number, h: number, n: number) =>
    Array.from({ length: n }, (_, i) => (
      <Path key={i} d={`M${(i * 7.3) % w} ${(i * 11.7) % h} q2 -4 4 0 q-2 3 -4 0`} fill={i % 2 ? '#65A30D' : '#84CC16'} stroke="#365314" strokeWidth={0.4} />
    ));

  const leg = (x: number, dir: 1 | -1) => (
    <Animated.View style={{ position: 'absolute', left: x * k, top: 44 * k, width: 7 * k, height: 32 * k, transform: pivot(32 * k, legRot(dir)) }}>
      <Svg width={7 * k} height={32 * k} viewBox="0 0 7 32">
        <Rect x={0.3} y={0} width={6.4} height={27} rx={2.6} fill={pants} />
        <Rect x={0.3} y={0} width={2.2} height={27} rx={1} fill="rgba(255,255,255,0.12)" />
        {grass ? leaves(7, 26, 5) : null}
        <Path d="M-0.5 26 h7.5 q1.5 0 1.5 2.5 v2 h-9 Z" fill={hunt ? '#000' : '#3F2A1D'} />
      </Svg>
    </Animated.View>
  );
  const arm = (x: number, dir: 1 | -1, holding: boolean) => (
    <Animated.View
      style={{
        position: 'absolute',
        left: x * k,
        top: 23 * k,
        width: 6 * k,
        height: 22 * k,
        transform: holding ? [{ translateY: -11 * k }, { rotate: '-70deg' }, { translateY: 11 * k }] : pivot(22 * k, legRot(dir)),
      }}
    >
      <Svg width={6 * k} height={22 * k} viewBox="0 0 6 22">
        <Rect x={0.4} y={0} width={5.2} height={15} rx={2.4} fill={top} />
        {grass ? leaves(6, 14, 4) : null}
        <Rect x={1} y={14} width={4} height={5} rx={1.8} fill={grass ? '#4D7C0F' : skin} />
        <Circle cx={3} cy={19.5} r={2.4} fill={grass ? '#4D7C0F' : skin} />
      </Svg>
    </Animated.View>
  );

  return (
    <View style={{ width: W, height: H }} pointerEvents="none">
      {/* shadow on the ground */}
      <View style={[styles.shadow, { width: 26 * k, height: 7 * k, left: 7 * k, top: 73 * k, borderRadius: 13 * k }]} />
      {look === 'ghost' ? (
        <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: 0.8, transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6 * k] }) }] }}>
          <Svg width={W} height={H} viewBox="0 0 40 80">
            <Ellipse cx={20} cy={4} rx={8} ry={2.2} fill="none" stroke="#FDE047" strokeWidth={1.6} />
            <Path d="M8 22 q0 -14 12 -14 q12 0 12 14 v38 l-4 -4 l-4 4 l-4 -4 l-4 4 l-4 -4 l-4 4 Z" fill="rgba(241,245,249,0.92)" stroke="#94A3B8" strokeWidth={1} />
            <Circle cx={16} cy={20} r={2.2} fill="#334155" />
            <Circle cx={24} cy={20} r={2.2} fill="#334155" />
            <Ellipse cx={20} cy={28} rx={3} ry={2.2} fill="#334155" />
          </Svg>
        </Animated.View>
      ) : (
        <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: [{ scaleX: left ? -1 : 1 }] }}>
          {leg(13, 1)}
          {leg(20, -1)}
          {back ? arm(29, 1, hunt) : arm(5, -1, false)}
          {/* torso, neck, head */}
          <Svg width={W} height={H} viewBox="0 0 40 80" style={StyleSheet.absoluteFill}>
            <Defs>
              <SvgGradient id={`sh${seat}`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={top} />
                <Stop offset="1" stopColor="rgba(0,0,0,0.35)" />
              </SvgGradient>
            </Defs>
            <Rect x={17} y={17} width={6} height={6} rx={2} fill={grass ? '#4D7C0F' : skin} />
            <Path d="M10 25 q0 -3 4 -3.5 h12 q4 0.5 4 3.5 l-1.5 19 q-0.5 2 -2.5 2 h-12 q-2 0 -2.5 -2 Z" fill={top} />
            <Path d="M10 25 q0 -3 4 -3.5 h12 q4 0.5 4 3.5 l-1.5 19 q-0.5 2 -2.5 2 h-12 q-2 0 -2.5 -2 Z" fill={`url(#sh${seat})`} opacity={0.45} />
            {hunt ? <Path d="M13 24 h14 v14 h-14 Z" fill="#374151" stroke="#111827" strokeWidth={0.6} /> : null}
            {!grass && !hunt && !back ? <Path d="M17 22 l3 4 l3 -4" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={1} /> : null}
            <Rect x={12} y={42} width={16} height={3} rx={1} fill={hunt ? '#000' : '#3F2A1D'} />
            {grass ? <G>{leaves(28, 24, 14).map((l, i) => <G key={i} transform="translate(8 22)">{l}</G>)}</G> : null}
            {/* head */}
            <Ellipse cx={20} cy={11} rx={7} ry={8} fill={grass ? '#4D7C0F' : skin} />
            {grass ? (
              <G>
                <Path d="M12 12 q-1 -10 8 -11 q9 1 8 11 q-2 -4 -8 -4 q-6 0 -8 4 Z" fill="#3F6212" />
                {leaves(16, 10, 8).map((l, i) => (
                  <G key={i} transform="translate(12 2)">
                    {l}
                  </G>
                ))}
                {!back ? (
                  <>
                    <Circle cx={17.2} cy={12} r={1.1} fill="#111" />
                    <Circle cx={22.8} cy={12} r={1.1} fill="#111" />
                  </>
                ) : null}
              </G>
            ) : back ? (
              <Path d="M12.6 12 q-1 -10 7.4 -10.5 q8.4 0.5 7.4 10.5 q0.6 5 -2 7 q-5.4 1.5 -10.8 0 q-2.6 -2 -2 -7 Z" fill={hair} />
            ) : (
              <G>
                <Path d={longHair ? 'M12.5 13 q-1.5 -12 7.5 -12 q9 0 7.5 12 l0.5 7 q-1 1 -2 0 l-0.5 -9 q-3 -4 -11 -2 l-0.5 11 q-1 1 -2 0 Z' : 'M12.8 11 q-0.5 -10 7.2 -10 q7.7 0 7.2 10 q-2 -5 -7.2 -5 q-5.2 0 -7.2 5 Z'} fill={hair} />
                <Path d="M15.5 10 h3 M21.5 10 h3" stroke={hair} strokeWidth={0.9} strokeLinecap="round" />
                <Circle cx={17} cy={12} r={1} fill="#1F2937" />
                <Circle cx={23} cy={12} r={1} fill="#1F2937" />
                <Path d="M20 13 v2.4" stroke="rgba(0,0,0,0.25)" strokeWidth={0.8} />
                <Path d="M17.6 16.4 q2.4 1.6 4.8 0" stroke="#9F1239" strokeWidth={0.9} fill="none" strokeLinecap="round" />
                <Circle cx={13} cy={12.5} r={1.1} fill={skin} />
                <Circle cx={27} cy={12.5} r={1.1} fill={skin} />
              </G>
            )}
            {hunt ? (
              <G>
                <Path d="M12.5 8 q0 -6.5 7.5 -6.5 q7.5 0 7.5 6.5 Z" fill="#B91C1C" />
                {!back ? <Path d="M20 8 h10 q1 0 0.5 1.4 h-10.5 Z" fill="#7F1D1D" /> : null}
              </G>
            ) : null}
          </Svg>
          {back ? arm(5, -1, false) : arm(29, 1, hunt)}
          {hunt ? (
            <View style={{ position: 'absolute', left: 26 * k, top: 30 * k }}>
              <HuntGun size={20 * k} />
            </View>
          ) : null}
        </View>
      )}
      <View style={{ position: 'absolute', top: -14, left: -30, right: -30, alignItems: 'center' }}>
        <View style={[styles.tag, me && { backgroundColor: '#B45309' }]}>
          <T style={styles.tagText} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {label}
          </T>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.28)' },
  tag: { paddingHorizontal: 5, borderRadius: 6, backgroundColor: 'rgba(15,23,42,0.85)', maxWidth: 90 },
  tagText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#fff' },
});
