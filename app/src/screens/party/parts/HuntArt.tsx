import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { HUNT_FLOORS_MAP, HUNT_H, HUNT_W } from '@/game/engine/hunt';
import { fonts } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** Hide & Hunt drawings: each floor (ground + things over people), the minimap, the gun, people. */

const rowsOf = (f: number) => HUNT_FLOORS_MAP[f] as readonly string[];
const at = (f: number, x: number, y: number) => rowsOf(f)[y]?.[x] ?? 'V';
const sq = (x: number, y: number, t: number, inset = 0) => `M${x * t + inset} ${y * t + inset}h${t - inset * 2}v${t - inset * 2}h${-(t - inset * 2)}Z`;

/** Which room a floor tile belongs to (for its floor colour): left / middle / right × top / bottom, corridor. */
function roomOf(x: number, y: number): number {
  if (y >= 11 && y <= 12) return 0; // corridor
  const col = x <= 11 ? 0 : x <= 16 ? 1 : 2;
  const row = y <= 9 ? 0 : 1;
  return 1 + row * 3 + col;
}
const ROOM_FLOORS = ['#B91C1C', '#E7C9A0', '#CBD5E1', '#D6B98C', '#C7D2FE', '#E2C6A8', '#BBF7D0'];

/** The floor itself: grass / path / rooms / walls / fence / cars / fountain / stairs / the drop. */
export const HuntGround = React.memo(function HuntGround({ f, t }: { f: number; t: number }) {
  const W = HUNT_W * t;
  const H = HUNT_H * t;
  const paths: Record<string, string> = {};
  const add = (k: string, d: string) => (paths[k] = (paths[k] ?? '') + d);
  const extras: React.ReactNode[] = [];
  for (let y = 0; y < HUNT_H; y++) {
    for (let x = 0; x < HUNT_W; x++) {
      const c = at(f, x, y);
      if (c === ',' || c === 'B' || (c === 'G' && f === 0) || c === 'T') {
        add('grass', sq(x, y, t));
        if ((x * 7 + y * 13) % 5 === 0) add('blade', `M${x * t + t * 0.3} ${y * t + t * 0.62}l${t * 0.05} ${-t * 0.16}l${t * 0.05} ${t * 0.16}M${x * t + t * 0.64} ${y * t + t * 0.34}l${t * 0.04} ${-t * 0.13}l${t * 0.04} ${t * 0.13}`);
      } else if (c === '=' || c === 'S' || c === 'O') {
        add('path', sq(x, y, t));
        add('joint', `M${x * t} ${y * t + t / 2}h${t}M${x * t + t / 2} ${y * t}v${t / 2}M${x * t + ((y % 2) * t) / 4} ${y * t + t / 2}v${t / 2}`);
      } else if (c === '.' || c === 'D' || c === 'X' || c === 'P' || c === '^' || c === 'v' || (c === 'G' && f > 0)) {
        const r = x < 8 || x > 21 || y < 6 || y > 17 ? 6 : roomOf(x, y);
        add(`room${r}`, sq(x, y, t));
        if (r !== 0) add('plank', `M${x * t} ${y * t + t / 3}h${t}M${x * t} ${y * t + (2 * t) / 3}h${t}`);
      } else if (c === ':') {
        add('deck', sq(x, y, t));
        add('plank', `M${x * t + t / 4} ${y * t}v${t}M${x * t + (3 * t) / 4} ${y * t}v${t}`);
      } else if (c === 'V') {
        add('drop', sq(x, y, t));
      }
      if (c === '#') {
        add('wall', sq(x, y, t));
        add('wallTop', `M${x * t} ${y * t}h${t}v${t * 0.3}h${-t}Z`);
        if (at(f, x, y + 1) !== '#' && at(f, x, y + 1) !== 'V') add('shadow', `M${x * t} ${(y + 1) * t}h${t}v${t * 0.22}h${-t}Z`);
      }
      if (c === 'F') {
        add('post', `M${x * t + t * 0.38} ${y * t + t * 0.05}h${t * 0.24}v${t * 0.9}h${-t * 0.24}Z`);
        add('rail', `M${x * t} ${y * t + t * 0.3}h${t}v${t * 0.12}h${-t}ZM${x * t} ${y * t + t * 0.62}h${t}v${t * 0.12}h${-t}Z`);
      }
      if (c === 'T') add('trunk', `M${x * t + t / 2} ${y * t + t / 2}m${-t * 0.14} 0a${t * 0.14} ${t * 0.14} 0 1 0 ${t * 0.28} 0a${t * 0.14} ${t * 0.14} 0 1 0 ${-t * 0.28} 0`);
      if (c === '^' || c === 'v') {
        for (let i = 1; i < 5; i++) add('step', `M${x * t + t * 0.1} ${y * t + (i * t) / 5}h${t * 0.8}`);
        extras.push(
          <G key={`st${x}-${y}`}>
            <Path d={`M${x * t + t / 2} ${y * t + (c === '^' ? t * 0.2 : t * 0.8)} l${t * 0.2} ${c === '^' ? t * 0.3 : -t * 0.3} h${-t * 0.4} Z`} fill="#FDE047" stroke="#713F12" strokeWidth={1} />
          </G>,
        );
      }
      // Furniture: a bed, a sofa or a table (by place)
      if (c === 'X') {
        const kind = (x * 3 + y) % 3;
        const X0 = x * t + t * 0.08;
        const Y0 = y * t + t * 0.08;
        const s = t * 0.84;
        extras.push(
          kind === 0 ? (
            <G key={`x${x}-${y}`}>
              <Rect x={X0} y={Y0} width={s} height={s} rx={t * 0.1} fill="#F8FAFC" stroke="#64748B" strokeWidth={1.2} />
              <Rect x={X0} y={Y0 + s * 0.4} width={s} height={s * 0.6} rx={t * 0.08} fill="#60A5FA" />
              <Rect x={X0 + s * 0.15} y={Y0 + s * 0.08} width={s * 0.7} height={s * 0.24} rx={t * 0.06} fill="#fff" stroke="#CBD5E1" strokeWidth={1} />
            </G>
          ) : kind === 1 ? (
            <G key={`x${x}-${y}`}>
              <Rect x={X0} y={Y0} width={s} height={s} rx={t * 0.16} fill="#7C3AED" stroke="#4C1D95" strokeWidth={1.2} />
              <Rect x={X0 + s * 0.12} y={Y0 + s * 0.3} width={s * 0.76} height={s * 0.55} rx={t * 0.1} fill="#A78BFA" />
            </G>
          ) : (
            <G key={`x${x}-${y}`}>
              <Circle cx={x * t + t / 2} cy={y * t + t / 2} r={s / 2} fill="#92400E" stroke="#451A03" strokeWidth={1.2} />
              <Circle cx={x * t + t / 2} cy={y * t + t / 2} r={s / 4} fill="#F8FAFC" />
            </G>
          ),
        );
      }
    }
  }
  // Cars (2 × 2) and the fountain (4 × 2) drawn once each
  if (f === 0) {
    const carColors = ['#EF4444', '#3B82F6', '#F59E0B', '#10B981'];
    let n = 0;
    for (let y = 0; y < HUNT_H; y++)
      for (let x = 0; x < HUNT_W; x++)
        if (at(f, x, y) === 'K' && at(f, x - 1, y) !== 'K' && at(f, x, y - 1) !== 'K') {
          const col = carColors[n++ % carColors.length];
          extras.push(
            <G key={`car${x}-${y}`}>
              <Rect x={x * t + t * 0.18} y={y * t + t * 0.08} width={t * 1.64} height={t * 1.84} rx={t * 0.35} fill="rgba(0,0,0,0.25)" />
              <Rect x={x * t + t * 0.12} y={y * t + t * 0.02} width={t * 1.64} height={t * 1.84} rx={t * 0.35} fill={col} stroke="#1F2937" strokeWidth={1.5} />
              <Rect x={x * t + t * 0.34} y={y * t + t * 0.3} width={t * 1.2} height={t * 0.42} rx={t * 0.12} fill="#BAE6FD" />
              <Rect x={x * t + t * 0.34} y={y * t + t * 1.2} width={t * 1.2} height={t * 0.34} rx={t * 0.12} fill="#BAE6FD" />
            </G>,
          );
        }
    extras.push(
      <G key="fountain">
        <Ellipse cx={15 * t} cy={22 * t} rx={t * 2} ry={t * 1} fill="#94A3B8" stroke="#475569" strokeWidth={2} />
        <Ellipse cx={15 * t} cy={22 * t} rx={t * 1.7} ry={t * 0.78} fill="url(#water)" />
        <Circle cx={15 * t} cy={22 * t} r={t * 0.3} fill="#E2E8F0" stroke="#64748B" strokeWidth={1.5} />
        <Circle cx={15 * t - t * 0.6} cy={22 * t - t * 0.2} r={t * 0.08} fill="#fff" />
        <Circle cx={15 * t + t * 0.7} cy={22 * t + t * 0.25} r={t * 0.06} fill="#fff" />
      </G>,
    );
  }
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="water" cx="45%" cy="40%" r="65%">
          <Stop offset="0" stopColor="#7DD3FC" />
          <Stop offset="1" stopColor="#0284C7" />
        </RadialGradient>
        <SvgGradient id="drop" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#0F2E1F" />
          <Stop offset="1" stopColor="#081A12" />
        </SvgGradient>
      </Defs>
      {paths.drop ? <Path d={paths.drop} fill="url(#drop)" /> : null}
      {paths.grass ? <Path d={paths.grass} fill="#4CAF50" /> : null}
      {paths.blade ? <Path d={paths.blade} stroke="#2E7D32" strokeWidth={Math.max(1, t / 22)} fill="none" /> : null}
      {paths.path ? <Path d={paths.path} fill="#CBD5E1" /> : null}
      {paths.joint ? <Path d={paths.joint} stroke="#94A3B8" strokeWidth={1} fill="none" /> : null}
      {ROOM_FLOORS.map((col, i) => (paths[`room${i}`] ? <Path key={i} d={paths[`room${i}`]} fill={col} /> : null))}
      {paths.deck ? <Path d={paths.deck} fill="#B45309" /> : null}
      {paths.plank ? <Path d={paths.plank} stroke="rgba(0,0,0,0.12)" strokeWidth={1} fill="none" /> : null}
      {paths.step ? <Path d={paths.step} stroke="#713F12" strokeWidth={2} fill="none" /> : null}
      {paths.shadow ? <Path d={paths.shadow} fill="rgba(0,0,0,0.22)" /> : null}
      {paths.trunk ? <Path d={paths.trunk} fill="#5D4037" /> : null}
      {paths.rail ? <Path d={paths.rail} fill="#A0703F" /> : null}
      {paths.post ? <Path d={paths.post} fill="#6D4425" stroke="#3E2414" strokeWidth={1} /> : null}
      {extras}
      {paths.wall ? <Path d={paths.wall} fill="#57534E" /> : null}
      {paths.wallTop ? <Path d={paths.wallTop} fill="#A8A29E" /> : null}
    </Svg>
  );
});

/** Things drawn over people: bush tops, plants in pots, tree crowns — people inside them hide. */
export const HuntCanopy = React.memo(function HuntCanopy({ f, t }: { f: number; t: number }) {
  const items: React.ReactNode[] = [];
  for (let y = 0; y < HUNT_H; y++) {
    for (let x = 0; x < HUNT_W; x++) {
      const c = at(f, x, y);
      const cx = x * t + t / 2;
      const cy = y * t + t / 2;
      if (c === 'B' || (c === 'G' && f === 0)) {
        items.push(
          <G key={`b${x}-${y}`}>
            <Circle cx={cx - t * 0.24} cy={cy + t * 0.1} r={t * 0.4} fill="#1B5E20" />
            <Circle cx={cx + t * 0.26} cy={cy + t * 0.08} r={t * 0.38} fill="#2E7D32" />
            <Circle cx={cx} cy={cy - t * 0.14} r={t * 0.44} fill="url(#leaf)" />
            <Circle cx={cx - t * 0.14} cy={cy - t * 0.3} r={t * 0.1} fill="rgba(255,255,255,0.3)" />
            <Circle cx={cx + t * 0.2} cy={cy - t * 0.05} r={t * 0.05} fill="#F9A8D4" />
          </G>,
        );
      } else if (c === 'P' || (c === 'G' && f > 0)) {
        items.push(
          <G key={`p${x}-${y}`}>
            <Path d={`M${cx - t * 0.2} ${cy + t * 0.18} h${t * 0.4} l${-t * 0.06} ${t * 0.28} h${-t * 0.28} Z`} fill="#C2410C" stroke="#7C2D12" strokeWidth={1} />
            {[-0.32, -0.12, 0.1, 0.3].map((k, i) => (
              <Ellipse key={i} cx={cx + k * t} cy={cy - t * 0.12 + (i % 2) * t * 0.1} rx={t * 0.2} ry={t * 0.34} fill={i % 2 ? '#15803D' : '#22C55E'} transform={`rotate(${k * 90} ${cx + k * t} ${cy})`} />
            ))}
            <Circle cx={cx} cy={cy - t * 0.22} r={t * 0.22} fill="url(#leaf)" />
          </G>,
        );
      } else if (c === 'T') {
        items.push(
          <G key={`t${x}-${y}`}>
            <Circle cx={cx + t * 0.14} cy={cy + t * 0.16} r={t * 0.95} fill="rgba(0,0,0,0.18)" />
            <Circle cx={cx} cy={cy} r={t * 0.95} fill="url(#tree)" />
            <Circle cx={cx - t * 0.3} cy={cy - t * 0.3} r={t * 0.26} fill="rgba(255,255,255,0.16)" />
            <Circle cx={cx + t * 0.35} cy={cy + t * 0.2} r={t * 0.3} fill="rgba(0,0,0,0.12)" />
          </G>,
        );
      }
    }
  }
  return (
    <Svg width={HUNT_W * t} height={HUNT_H * t} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="leaf" cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#A5D6A7" />
          <Stop offset="0.5" stopColor="#43A047" />
          <Stop offset="1" stopColor="#1B5E20" />
        </RadialGradient>
        <RadialGradient id="tree" cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#66BB6A" />
          <Stop offset="0.6" stopColor="#2E7D32" />
          <Stop offset="1" stopColor="#1B5E20" />
        </RadialGradient>
      </Defs>
      {items}
    </Svg>
  );
});

/** A small map of my floor (top-right). */
export const HuntMiniMap = React.memo(function HuntMiniMap({ f, size }: { f: number; size: number }) {
  const t = size / HUNT_W;
  const p: Record<string, string> = {};
  const add = (k: string, d: string) => (p[k] = (p[k] ?? '') + d);
  for (let y = 0; y < HUNT_H; y++)
    for (let x = 0; x < HUNT_W; x++) {
      const c = at(f, x, y);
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

/** A cartoon gun. */
export function HuntGun({ size }: { size: number }) {
  return (
    <Svg width={size} height={size * 0.6} viewBox="0 0 40 24">
      <Path d="M2 6 h28 l3 -3 h5 v8 h-5 l-2 2 h-9 l-2 3 h-5 l-2 7 h-7 l2 -9 h-6 Z" fill="#111827" stroke="#F8FAFC" strokeWidth={1.6} strokeLinejoin="round" />
      <Rect x={5} y={8} width={16} height={2.4} rx={1.2} fill="#64748B" />
    </Svg>
  );
}

export type HuntLook = 'normal' | 'grass' | 'hunter' | 'ghost';

/**
 * A cartoon person seen from above-front: swinging legs when walking, a shirt in their colour, their
 * photo as the face. Grass clothes = leafy body + leaf crown; the hunter = red cap + gun; hit = a
 * floating ghost.
 */
export function HuntPerson({ size, avatarKey, shirt, look, moving, left, label, me }: { size: number; avatarKey: string; shirt: string; look: HuntLook; moving: boolean; left: boolean; label: string; me: boolean }) {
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
        Animated.timing(swing, { toValue: 1, duration: 130, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(swing, { toValue: -1, duration: 260, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(swing, { toValue: 0, duration: 130, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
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
          <View style={{ position: 'absolute', top: s * 0.86, flexDirection: 'row', gap: s * 0.08 }}>
            <Animated.View style={[styles.leg, { width: s * 0.15, height: s * 0.36, borderRadius: s * 0.08, transform: [{ translateY: -s * 0.15 }, { rotate: legA }, { translateY: s * 0.15 }] }]} />
            <Animated.View style={[styles.leg, { width: s * 0.15, height: s * 0.36, borderRadius: s * 0.08, transform: [{ translateY: -s * 0.15 }, { rotate: legB }, { translateY: s * 0.15 }] }]} />
          </View>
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
              <HuntGun size={s * 0.62} />
            </View>
          ) : null}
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

const styles = StyleSheet.create({
  shadow: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.25)' },
  leg: { backgroundColor: '#1E293B' },
  arm: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(0,0,0,0.3)' },
  head: { borderWidth: 2, overflow: 'hidden', backgroundColor: '#fff' },
  leaf: { position: 'absolute', backgroundColor: '#4ADE80', borderWidth: 1, borderColor: '#166534' },
  cap: { position: 'absolute', backgroundColor: '#DC2626', borderWidth: 1, borderColor: '#7F1D1D' },
  ghost: { backgroundColor: 'rgba(255,255,255,0.88)', alignItems: 'center', borderBottomLeftRadius: 8, borderBottomRightRadius: 8, borderWidth: 1.5, borderColor: 'rgba(148,163,184,0.8)' },
  tag: { position: 'absolute', top: -14, paddingHorizontal: 5, borderRadius: 6, backgroundColor: 'rgba(15,23,42,0.85)', maxWidth: 90 },
  tagText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#fff' },
});
