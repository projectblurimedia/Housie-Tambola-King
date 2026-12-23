import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, View, ViewStyle , Image } from 'react-native';
import Svg, { Circle, SvgXml } from 'react-native-svg';
import { useSettingsStore } from '@/state/settingsStore';
import { THEME_PACKS } from '@/theme/themePacks';
import { motif } from '@/theme/packArt';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { LinearGradient } from 'expo-linear-gradient';

/** The native element behind a <View> (for measuring). */
type NativeView = React.ComponentRef<typeof View>;

/** A box (px, inside the header) where no star may sit. */
/** Fewer pictures, spread evenly: keep a spot only when no kept spot (in any layer) is close. */
function spreadPics<T extends { x: number; y: number; s: number }>(layers: T[][], gap: number): T[][] {
  const kept: T[] = [];
  const all = layers.flatMap((l, g) => l.map((p, i) => ({ p, g, i })));
  // A fixed shuffle-free order: alternate layers so both twinkle groups get spots everywhere.
  all.sort((a, b) => a.i - b.i || a.g - b.g);
  const out: T[][] = layers.map(() => []);
  for (const { p, g } of all) {
    if (kept.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > Math.max(q.s, p.s) * gap)) {
      kept.push(p);
      out[g].push(p);
    }
  }
  return out;
}

const NO_MOTIFS = true;

export type StarRect = { x1: number; y1: number; x2: number; y2: number };

/**
 * Smart header stars (owner, 2026-12-01): every title, subtitle and button inside a header is
 * wrapped in <StarBox>; <HeaderStars> measures where they really are (all at the same moment, so a
 * screen sliding in does not throw it off) and fills every empty spot with stars — around the
 * text, between buttons, and on the right when nothing is there — never on them.
 */
type Scope = { add: (id: number, ref: React.RefObject<NativeView | null>) => void; remove: (id: number) => void; changed: () => void; refs: Map<number, React.RefObject<NativeView | null>>; version: number };
const StarCtx = createContext<Scope | null>(null);
let nextId = 1;

/** Wrap a header's contents: the stars and every <StarBox> inside share it. */
export function StarScope({ children }: { children: React.ReactNode }) {
  const refs = useRef(new Map<number, React.RefObject<NativeView | null>>()).current;
  const [version, setVersion] = useState(0);
  const changed = useCallback(() => setVersion((v) => v + 1), []);
  const value = useMemo<Scope>(
    () => ({
      refs,
      version,
      changed,
      add: (id, ref) => {
        refs.set(id, ref);
        changed();
      },
      remove: (id) => {
        refs.delete(id);
        changed();
      },
    }),
    [refs, version, changed],
  );
  return <StarCtx.Provider value={value}>{children}</StarCtx.Provider>;
}

/** Something the stars must stay off (a title, a subtitle, a button). Shrinks to its content. */
export function StarBox({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const ctx = useContext(StarCtx);
  const ref = useRef<NativeView>(null);
  const id = useRef(nextId++).current;
  useEffect(() => {
    ctx?.add(id, ref);
    return () => ctx?.remove(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View ref={ref} collapsable={false} style={style} onLayout={() => ctx?.changed()}>
      {children}
    </View>
  );
}

/** Candidate star spots (x, y as 0–1 of the area under the status bar, radius), scattered evenly. */
const FIELD: [number, number, number][] = [
  [0.03, 0.2, 1.3], [0.09, 0.62, 1.6], [0.14, 0.9, 1.2], [0.2, 0.35, 1.5], [0.25, 0.75, 1.2], [0.31, 0.12, 1.4], [0.36, 0.52, 1.7], [0.41, 0.88, 1.3],
  [0.46, 0.28, 1.2], [0.51, 0.66, 1.6], [0.56, 0.08, 1.3], [0.61, 0.45, 1.4], [0.66, 0.82, 1.7], [0.71, 0.22, 1.2], [0.76, 0.58, 1.5], [0.81, 0.92, 1.3],
  [0.86, 0.32, 1.6], [0.91, 0.7, 1.2], [0.96, 0.15, 1.4], [0.98, 0.5, 1.3], [0.06, 0.42, 1.1], [0.17, 0.12, 1.2], [0.28, 0.55, 1.1], [0.44, 0.48, 1.1],
  [0.53, 0.94, 1.2], [0.63, 0.25, 1.1], [0.73, 0.72, 1.1], [0.88, 0.05, 1.1], [0.33, 0.95, 1.1], [0.94, 0.88, 1.2], [0.79, 0.45, 1.2], [0.69, 0.05, 1.1],
  [0.84, 0.62, 1.1], [0.92, 0.38, 1.1], [0.58, 0.78, 1.1], [0.23, 0.9, 1.1],
];
/** A few stars in the status-bar strip (x 0–1, y 0–1 of the strip, radius) — the middle only, clear of the clock and battery. */
const TOP: [number, number, number][] = [[0.32, 0.55, 1.1], [0.45, 0.3, 1.2], [0.58, 0.65, 1.1], [0.7, 0.35, 1.2]];
/** A light sprinkle for small cards (x %, y %, radius). */
const FEW: [number, number, number][] = [[14, 70, 1.4], [42, 84, 1.2], [70, 64, 1.5], [88, 86, 1.1], [58, 40, 1]];

const measure = (r: React.RefObject<NativeView | null>) =>
  new Promise<{ x: number; y: number; w: number; h: number } | null>((res) => {
    if (!r.current) return res(null);
    r.current.measureInWindow((x: number, y: number, w: number, h: number) => res(w || h ? { x, y, w, h } : null));
  });

export function HeaderStars({
  opacity = 1,
  few = false,
  top = 0,
  avoid,
  dense = false,
}: {
  opacity?: number;
  few?: boolean;
  /** Home: the full field; other headers get about half as many stars */
  dense?: boolean;
  /** keep this many px at the top clear (the status bar) */
  top?: number;
  /** extra boxes to keep clear (rarely needed — prefer <StarBox>) */
  avoid?: (w: number, h: number) => StarRect[];
}) {
  const ctx = useContext(StarCtx);
  // A theme pack's own picture (hearts, kisses, crowns, snowflakes …) instead of plain stars.
  const appTheme = useSettingsStore((st) => st.appTheme);
  const pack = useMemo(() => THEME_PACKS.find((p) => `pk_${p.id}` === appTheme) ?? null, [appTheme]);
  const v = useRef(new Animated.Value(0)).current;
  const host = useRef<NativeView>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [boxes, setBoxes] = useState<StarRect[]>([]);
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);

  // Measure the header and every StarBox together (again after the slide-in settles).
  const version = ctx?.version ?? 0;
  useEffect(() => {
    if (few || !ctx) return;
    let alive = true;
    const run = async () => {
      const h = await measure(host);
      if (!h || !alive) return;
      const items = await Promise.all([...ctx.refs.values()].map(measure));
      if (!alive) return;
      setBoxes(items.filter(Boolean).map((b) => ({ x1: b!.x - h.x, y1: b!.y - h.y, x2: b!.x - h.x + b!.w, y2: b!.y - h.y + b!.h })));
    };
    const t1 = setTimeout(run, 60);
    const t2 = setTimeout(run, 700);
    return () => {
      alive = false;
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [few, ctx, version, size.w, size.h]);

  const spots = useMemo(() => {
    if (few) return FEW.map(([x, y, r]) => ({ x: `${x}%` as string | number, y: `${y}%` as string | number, r }));
    const { w, h } = size;
    if (!w || !h) return [];
    const y0 = top + 4;
    const span = Math.max(0, h - 3 - y0);
    const rects = [...boxes, ...(avoid ? avoid(w, h) : [])];
    const pad = 5;
    const up = top > 12 ? (dense ? TOP.filter((_, i) => i % 2 === 1) : TOP.filter((_, i) => i % 4 === 1)).map(([fx, fy, r]) => ({ px: fx * w, py: 4 + fy * (top - 8), r })) : [];
    return [...up, ...(dense ? FIELD.filter((_, i) => i % 2 === 0) : FIELD.filter((_, i) => i % 3 === 0)).map(([fx, fy, r]) => ({ px: fx * w, py: y0 + fy * span, r }))]
      .filter(({ px, py }) => !rects.some((b) => px > b.x1 - pad && px < b.x2 + pad && py > b.y1 - pad && py < b.y2 + pad))
      .map(({ px, py, r }) => ({ x: px as string | number, y: py as string | number, r }));
  }, [few, size, top, boxes, avoid, dense]);

  // Pack motifs: spread over the whole header on a jittered grid (not the star spots), each kept a full
  // motif-width away from every title / button, one SVG per twinkle group, built once per layout.
  // Ultra packs: their own approved symbol picture (owner, 2026-12-20).
  const ultraPic = pack?.ultra != null ? ULTRA_ART[pack.ultra].strike : null;
  const motifXml = useMemo(() => {
    // Owner (2026-12-23): headers always show plain shining dots, never theme symbols.
    if (NO_MOTIFS || !pack || !size.w || !size.h) return null;
    const { w, h } = size;
    const cols = [pack.acc, pack.acc2, pack.metal[1]];
    const rects = [...boxes, ...(avoid ? avoid(w, h) : [])];
    const y0 = Math.max(4, top - 6);
    // Smaller shapes, spread wider (owner, 2026-12-11: they were too big).
    const cell = dense ? 26 : 30;
    const body: [string, string] = ['', ''];
    const pics: { x: number; y: number; s: number }[][] = [[], []];
    let seed = 7;
    const R = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    let n = 0;
    for (let y = y0 + cell * 0.4; y < h - 4; y += cell * 0.8) {
      for (let x = (n % 2 ? cell / 2 : 0) + cell * 0.35; x < w - 4; x += cell) {
        const px = x + (R() - 0.5) * cell * 0.55;
        const py = y + (R() - 0.5) * cell * 0.4;
        const sz = 4.5 + R() * 3;
        // a quarter of the spots left empty, so the shapes read as scattered, not as a wallpaper
        if (R() < 0.25) continue;
        const pad = sz * 0.9 + 3;
        // keep the status-bar clock / battery corners clear
        if (top > 12 && py < top && (px < w * 0.28 || px > w * 0.72)) continue;
        if (py > h - 3 || px < 3 || px > w - 3) continue;
        if (rects.some((r) => px > r.x1 - pad && px < r.x2 + pad && py > r.y1 - pad && py < r.y2 + pad)) continue;
        const g = (Math.round(px / cell) + n) % 2;
        const piece = motif(pack.mot, px, py, sz, cols[(Math.round(px) + n) % cols.length], pack.metal[4], 0.55 + R() * 0.4);
        body[g] += piece;
        pics[g].push({ x: px, y: py, s: sz * 2.8 });
      }
      n++;
    }
    return [0, 1].map((g) => ({ xml: `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body[g]}</svg>`, pics: pics[g] }));
  }, [pack, boxes, avoid, size, top, few, dense]);

  const ultraSpots = useMemo(() => (motifXml && ultraPic != null ? spreadPics(motifXml.map((m) => m.pics), 2.4) : [[], []]), [motifXml, ultraPic]);
  // Small cards (few) show no stars / shapes at all — they covered the card text (owner, 2026-12-11).
  if (few) return null;

  return (
    <View
      ref={host}
      collapsable={false}
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { opacity }]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (Math.abs(width - size.w) > 1 || Math.abs(height - size.h) > 1) setSize({ w: width, h: height });
      }}
    >
      {[0, 1].map((g) => (
        <Animated.View key={g} style={[StyleSheet.absoluteFill, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: g ? [1, 0.3] : [0.3, 1] }) }]}>
          {motifXml && ultraPic != null ? (
            ultraSpots[g].map((p, k) => <Image key={k} source={ultraPic} style={{ position: 'absolute', left: p.x - p.s / 2, top: p.y - p.s / 2, width: p.s, height: p.s }} />)
          ) : motifXml ? (
            <SvgXml xml={motifXml[g].xml} width="100%" height="100%" />
          ) : (
            <Svg width="100%" height="100%">
              {spots
                .filter((_, i) => i % 2 === g)
                .map((s, i) => (
                  <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" />
                ))}
            </Svg>
          )}
        </Animated.View>
      ))}
    </View>
  );
}

/** The thin gold line along the bottom of every header (owner, 2026-12-01). */
export function GoldLine() {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={['rgba(253,230,138,0)', '#FDE68A', '#F5B700', '#FDE68A', 'rgba(253,230,138,0)']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ position: 'absolute', left: '10%', right: '10%', bottom: 0, height: 2, borderRadius: 1 }}
    />
  );
}

