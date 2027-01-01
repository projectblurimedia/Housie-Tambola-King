import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop, Text } from 'react-native-svg';
import { GameArtView } from '@/screens/party/parts/GameArtView';
import type { PartyKind } from '@/services/partyService';
import { APP_THEMES, currentAppTheme, type AppTheme } from '@/theme/colors';
import { THEME_PACKS } from '@/theme/themePacks';

/** A pack index from a theme key ("pk_<id>"), or null for an ordinary theme. */
export function packIndexOfTheme(theme?: string | null): number | null {
  if (!theme || !theme.startsWith('pk_')) return null;
  const i = THEME_PACKS.findIndex((p) => `pk_${p.id}` === theme);
  return i >= 0 ? i : null;
}

/** A pack index from an ultra card number. */
export function packIndexOfUltra(u: number): number | null {
  const i = THEME_PACKS.findIndex((p) => p.ultra === u);
  return i >= 0 ? i : null;
}

const GOLD = ['#FFF1A8', '#F5B700', '#B87400', '#FFE27A'];
const VW = 240;
const VH = 128;
const CX = 120;
const CY = 54;
const JEWELS = ['ruby', 'emer', 'sapp', 'gemA'];

/** Star outline points: n points between radius ro (tips) and ri (dips). */
const starPath = (cx: number, cy: number, n: number, ro: number, ri: number, rot = 0) =>
  'M' + Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 + rot;
    const r = i % 2 ? ri : ro;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(' L') + 'Z';

function Grads({ t, ed }: { t: AppTheme; ed: string[] }) {
  return (
    <Defs>
      <LinearGradient id="m" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={ed[0]} /><Stop offset="0.35" stopColor={ed[1]} /><Stop offset="0.55" stopColor={ed[2]} /><Stop offset="0.78" stopColor={ed[3]} /><Stop offset="1" stopColor={ed[2]} /></LinearGradient>
      <LinearGradient id="mr" x1="1" y1="1" x2="0" y2="0"><Stop offset="0" stopColor={ed[0]} /><Stop offset="0.4" stopColor={ed[1]} /><Stop offset="1" stopColor={ed[2]} /></LinearGradient>
      <LinearGradient id="mv" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={ed[0]} /><Stop offset="0.45" stopColor={ed[1]} /><Stop offset="0.55" stopColor={ed[2]} /><Stop offset="1" stopColor={ed[3]} /></LinearGradient>
      <LinearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={t.hero[2]} /><Stop offset="0.5" stopColor={t.hero[1]} /><Stop offset="1" stopColor={t.hero[0]} /></LinearGradient>
      <RadialGradient id="vig" cx="0.5" cy="0.45" r="0.7"><Stop offset="0.5" stopColor="#000" stopOpacity="0" /><Stop offset="1" stopColor="#000" stopOpacity="0.55" /></RadialGradient>
      <RadialGradient id="gl" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor={t.primaryLight} stopOpacity="0.85" /><Stop offset="0.45" stopColor={t.primaryLight} stopOpacity="0.22" /><Stop offset="1" stopColor={t.primaryLight} stopOpacity="0" /></RadialGradient>
      <RadialGradient id="disc" cx="0.38" cy="0.3" r="0.75"><Stop offset="0" stopColor={t.primaryLight} stopOpacity="0.9" /><Stop offset="0.35" stopColor={t.hero[2]} /><Stop offset="1" stopColor={t.hero[0]} /></RadialGradient>
      <LinearGradient id="gemA" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFFFFF" /><Stop offset="0.3" stopColor={t.primaryLight} /><Stop offset="1" stopColor={t.primary} /></LinearGradient>
      <LinearGradient id="ruby" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFB4C0" /><Stop offset="0.4" stopColor="#E11D48" /><Stop offset="1" stopColor="#7F0A24" /></LinearGradient>
      <LinearGradient id="emer" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#B7F7D8" /><Stop offset="0.4" stopColor="#10B981" /><Stop offset="1" stopColor="#064E3B" /></LinearGradient>
      <LinearGradient id="sapp" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#C7DBFF" /><Stop offset="0.4" stopColor="#2563EB" /><Stop offset="1" stopColor="#1E1B6B" /></LinearGradient>
    </Defs>
  );
}

const Corner = ({ x, y, sx, sy, c }: { x: number; y: number; sx: 1 | -1; sy: 1 | -1; c: string }) => (
  <G transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
    <Path d="M0 18 C0 6 6 0 18 0 M4 18 C4 9 9 4 18 4 M0 18 C6 14 10 12 10 6" fill="none" stroke="url(#m)" strokeWidth={1.3} />
    <Circle cx={10} cy={10} r={1.8} fill={c} />
  </G>
);

/** A four-point sparkle that twinkles on the native driver. */
function Sparkle({ x, y, size, delay, clock }: { x: number; y: number; size: number; delay: number; clock: Animated.Value }) {
  const p = (delay % 1000) / 1000;
  const op = clock.interpolate({ inputRange: [0, p, Math.min(1, p + 0.18), Math.min(1, p + 0.36), 1], outputRange: [0.25, 0.25, 1, 0.25, 0.25], extrapolate: 'clamp' });
  const sc = clock.interpolate({ inputRange: [0, p, Math.min(1, p + 0.18), Math.min(1, p + 0.36), 1], outputRange: [0.6, 0.6, 1.15, 0.6, 0.6], extrapolate: 'clamp' });
  const s = size;
  return (
    <Animated.View style={{ position: 'absolute', left: x - s, top: y - s, width: s * 2, height: s * 2, opacity: op, transform: [{ scale: sc }] }}>
      <Svg width={s * 2} height={s * 2} viewBox="-1 -1 2 2">
        <Path d="M0 -1 Q0.18 -0.18 1 0 Q0.18 0.18 0 1 Q-0.18 0.18 -1 0 Q-0.18 -0.18 0 -1Z" fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

/**
 * The party game on its winner card (owner's pick Q6, 2027-01-01): a layered gold star with coloured
 * jewels round the game's medal, hanging ribbons, confetti and the game name on a ribbon, in the
 * winner's theme colours and metal. Rays and star turn slowly, the glow breathes and sparkles
 * twinkle — all on the native driver (one drawing each, nothing redrawn while it moves).
 */
export const PartyWinArt = React.memo(function PartyWinArt({ kind, pack, theme, label, w, h }: { kind: string; pack: number | null; theme?: string | null; label?: string; w: number; h: number }) {
  const t: AppTheme = useMemo(() => {
    const key = theme ?? (pack != null ? `pk_${THEME_PACKS[pack].id}` : null);
    return (key && (APP_THEMES as Record<string, AppTheme | undefined>)[key]) || currentAppTheme();
  }, [theme, pack]);
  const ed = t.edge ?? GOLD;
  const name = (label ?? '').toUpperCase();
  // the drawing keeps its 240 × 128 shape inside w × h
  const s = Math.min(w / VW, h / VH);
  const dw = VW * s;
  const dh = VH * s;

  const spin = useRef(new Animated.Value(0)).current;
  const clock = useRef(new Animated.Value(0)).current;
  const intro = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 24000, easing: Easing.linear, useNativeDriver: true }));
    const b = Animated.loop(Animated.timing(clock, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: true }));
    const c = Animated.spring(intro, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true });
    a.start();
    b.start();
    c.start();
    return () => { a.stop(); b.stop(); c.stop(); };
  }, [spin, clock, intro]);
  const turn = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const back = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-180deg'] });
  const glow = clock.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.65, 1, 0.65] });
  const pop = intro.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });

  // static pictures, drawn once per theme / size
  const base = useMemo(() => {
    const conf = Array.from({ length: 18 }, (_, i) => {
      const x = 14 + ((i * 71) % 212), y = 10 + ((i * 37) % 100);
      return <Rect key={i} x={x} y={y} width={5} height={2.4} rx={0.8} fill={`url(#${['ruby', 'emer', 'sapp', 'm'][i % 4]})`} transform={`rotate(${(i * 47) % 180} ${x} ${y})`} opacity={0.85} />;
    });
    const dust = Array.from({ length: 26 }, (_, i) => <Circle key={i} cx={(i * 97) % 236 + 2} cy={(i * 53) % 122 + 3} r={(i % 3) * 0.35 + 0.35} fill="#FFFFFF" opacity={0.25 + (i % 4) * 0.12} />);
    return (
      <Svg width={dw} height={dh} viewBox={`0 0 ${VW} ${VH}`} style={{ position: 'absolute' }}>
        <Grads t={t} ed={ed} />
        <Rect x={1} y={1} width={VW - 2} height={VH - 2} rx={13} fill="url(#bg)" />
        <Rect x={1} y={1} width={VW - 2} height={VH - 2} rx={13} fill="url(#vig)" />
        {dust}
        {conf}
        <Rect x={1} y={1} width={VW - 2} height={VH - 2} rx={13} fill="none" stroke="url(#m)" strokeWidth={2} />
        <Rect x={4.5} y={4.5} width={VW - 9} height={VH - 9} rx={10} fill="none" stroke={ed[0]} strokeOpacity={0.35} strokeWidth={0.7} />
        <Corner x={7} y={7} sx={1} sy={1} c={ed[0]} />
        <Corner x={VW - 7} y={7} sx={-1} sy={1} c={ed[0]} />
        <Corner x={7} y={VH - 7} sx={1} sy={-1} c={ed[0]} />
        <Corner x={VW - 7} y={VH - 7} sx={-1} sy={-1} c={ed[0]} />
        {/* hanging ribbon tails */}
        <Path d="M104 80 L92 118 L104 112 L110 122 L118 86Z" fill={t.primary} stroke="url(#m)" strokeWidth={0.8} />
        <Path d="M136 80 L148 118 L136 112 L130 122 L122 86Z" fill={t.primary} stroke="url(#m)" strokeWidth={0.8} />
      </Svg>
    );
  }, [t, ed, dw, dh]);

  const glowPic = useMemo(() => (
    <Svg width={132 * s} height={132 * s} viewBox="0 0 132 132"><Grads t={t} ed={ed} /><Circle cx={66} cy={66} r={66} fill="url(#gl)" /></Svg>
  ), [t, ed, s]);

  const RR = 150; // rays layer radius (viewBox units)
  const raysPic = useMemo(() => (
    <Svg width={RR * 2 * s} height={RR * 2 * s} viewBox={`0 0 ${RR * 2} ${RR * 2}`}>
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2, a2 = a + (Math.PI / 24) * 0.55;
        return <Path key={i} d={`M${RR} ${RR} L${RR + Math.cos(a) * RR} ${RR + Math.sin(a) * RR} L${RR + Math.cos(a2) * RR} ${RR + Math.sin(a2) * RR}Z`} fill={t.primaryLight} opacity={0.14} />;
      })}
    </Svg>
  ), [t, s]);

  const SR = 48;
  const starPic = useMemo(() => (
    <Svg width={SR * 2 * s} height={SR * 2 * s} viewBox={`0 0 ${SR * 2} ${SR * 2}`}>
      <Grads t={t} ed={ed} />
      <Path d={starPath(SR, SR, 12, 46, 38, 0.13)} fill="url(#mr)" opacity={0.85} />
      <Path d={starPath(SR, SR, 16, 42, 35)} fill="url(#m)" stroke="#00000055" strokeWidth={0.6} />
      <Circle cx={SR} cy={SR} r={32} fill="none" stroke={ed[0]} strokeWidth={0.8} strokeDasharray="1 2" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2, x = SR + Math.cos(a) * 34.5, y = SR + Math.sin(a) * 34.5;
        return (
          <G key={i}>
            <Circle cx={x} cy={y} r={3.8} fill="url(#m)" />
            <Circle cx={x} cy={y} r={2.6} fill={`url(#${JEWELS[i % 4]})`} />
            <Ellipse cx={x - 0.8} cy={y - 0.9} rx={1} ry={0.62} fill="#FFFFFF" opacity={0.7} />
          </G>
        );
      })}
    </Svg>
  ), [t, ed, s]);

  const MR = 29; // medal outer radius incl. rim
  const medalPic = useMemo(() => (
    <Svg width={MR * 2 * s} height={(MR * 2 + 3) * s} viewBox={`0 0 ${MR * 2} ${MR * 2 + 3}`}>
      <Grads t={t} ed={ed} />
      <Circle cx={MR} cy={MR + 3} r={29} fill="#000" opacity={0.35} />
      <Circle cx={MR} cy={MR} r={29} fill="url(#m)" />
      <Circle cx={MR} cy={MR} r={26.5} fill="url(#mr)" />
      <Circle cx={MR} cy={MR} r={25} fill="none" stroke={ed[0]} strokeOpacity={0.9} strokeWidth={0.6} strokeDasharray="1.2 1.6" />
      <Circle cx={MR} cy={MR} r={23} fill={t.hero[0]} />
      <Circle cx={MR} cy={MR} r={22} fill="url(#disc)" />
    </Svg>
  ), [t, ed, s]);

  const ribbonPic = useMemo(() => {
    const wd = 96, y = 100, fs = name.length > 10 ? 8 : 9.5;
    return (
      <Svg width={dw} height={dh} viewBox={`0 0 ${VW} ${VH}`} style={{ position: 'absolute' }}>
        <Grads t={t} ed={ed} />
        <Path d={`M${CX - wd / 2 - 14} ${y + 4} l12 0 0 15 -12 0 6 -7.5Z`} fill={ed[2]} />
        <Path d={`M${CX + wd / 2 + 14} ${y + 4} l-12 0 0 15 12 0 -6 -7.5Z`} fill={ed[2]} />
        <Rect x={CX - wd / 2} y={y} width={wd} height={18} rx={2} fill="url(#mv)" />
        <Rect x={CX - wd / 2 + 2} y={y + 2} width={wd - 4} height={14} rx={1.5} fill="none" stroke={t.hero[0]} strokeOpacity={0.35} strokeWidth={0.6} />
        <Rect x={CX - wd / 2} y={y} width={wd} height={6} rx={2} fill="#FFFFFF" opacity={0.28} />
        <Text x={CX} y={y + 12.6} fontSize={fs} fontWeight="900" fill={t.hero[0]} textAnchor="middle" letterSpacing={1.8}>{name}</Text>
      </Svg>
    );
  }, [t, ed, dw, dh, name]);

  const at = (cx: number, cy: number, size: number) => ({ position: 'absolute' as const, left: (cx - size / 2) * s, top: (cy - size / 2) * s, width: size * s, height: size * s, alignItems: 'center' as const, justifyContent: 'center' as const });
  const ir = 22 * 0.8; // game icon half width inside the medal

  return (
    <View pointerEvents="none" style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: dw, height: dh, borderRadius: 13 * s, overflow: 'hidden' }}>
        {base}
        <Animated.View style={[at(CX, CY, 132), { opacity: glow }]}>{glowPic}</Animated.View>
        <Animated.View renderToHardwareTextureAndroid shouldRasterizeIOS style={[at(CX, CY, RR * 2), { transform: [{ rotate: back }] }]}>{raysPic}</Animated.View>
        <Animated.View style={[at(CX, CY, 96), { transform: [{ scale: pop }] }]}>
          <Animated.View renderToHardwareTextureAndroid shouldRasterizeIOS style={{ transform: [{ rotate: turn }] }}>{starPic}</Animated.View>
        </Animated.View>
        <Animated.View style={[at(CX, CY + 1.5, MR * 2 + 3), { transform: [{ scale: pop }] }]}>
          <View style={{ position: 'absolute', top: 0 }}>{medalPic}</View>
          <View style={{ position: 'absolute', top: (MR - ir * 0.9) * s, left: (MR - ir) * s }}>
            <GameArtView kind={kind as PartyKind} width={ir * 2 * s} height={ir * 1.8 * s} />
          </View>
        </Animated.View>
        {ribbonPic}
        <Sparkle x={22 * s} y={24 * s} size={4.5 * s} delay={0} clock={clock} />
        <Sparkle x={214 * s} y={20 * s} size={3.5 * s} delay={330} clock={clock} />
        <Sparkle x={206 * s} y={100 * s} size={5 * s} delay={610} clock={clock} />
        <Sparkle x={30 * s} y={104 * s} size={3 * s} delay={480} clock={clock} />
        <Sparkle x={58 * s} y={14 * s} size={2.4 * s} delay={800} clock={clock} />
        <Sparkle x={186 * s} y={112 * s} size={2.6 * s} delay={150} clock={clock} />
      </View>
    </View>
  );
});
