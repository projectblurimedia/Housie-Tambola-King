import { Logo105 } from '@/components/LogoTitle';
import { currentAppTheme, mixHex } from '@/theme';
import { ThemeSymbols } from '@/components/ThemeSymbols';
import { useSettingsStore } from '@/state/settingsStore';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { THEME_PACKS, type PackMotif } from '@/theme/themePacks';
import { BALL_SHAPES, packMotifFor } from '@/theme/ballShapes';
import { motif } from '@/theme/packArt';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient as SvgGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** Clean, premium font for the title (loaded in App). */
const BOLD = 'Montserrat_800ExtraBold';
const BLACK = 'Montserrat_900Black';
/** Bold, playful game-title font for the opening screen. */
const GAME = 'LuckiestGuy_400Regular';

const BALL_COLORS: Record<string, [string, string, string]> = {
  red: ['#FF8A8A', '#E11D2E', '#7F0A14'],
  blue: ['#8EC5FF', '#1D6BEB', '#0B2C7A'],
  green: ['#9BF59B', '#16A34A', '#0B4D22'],
  gold: ['#FFF1A8', '#F5B700', '#8A5A00'],
};

/**
 * A glossy bingo ball like the logo's: coloured sphere (lit from the top-left), a white
 * centre with a bold black number, and a soft white reflection.
 */
/** Number size on a BingoBall: a bit smaller for two digits so they fit the white face. */
const ballFont = (n: number | string, size: number) => size * (String(n).length > 1 ? 0.28 : 0.34);

/** A ball in a theme pack's symbol shape (heart, lips, crown …): the body lit like a ball, a gold-ringed white disc with the number. */
function SymbolBall({ n, size, tint, mot }: { n: number | string; size: number; tint: string; mot: PackMotif }) {
  const sh = BALL_SHAPES[mot];
  const [cx, cy, r] = sh.face;
  const id = `sb-${mot}-${tint.slice(1)}`;
  const light = mixHex(tint, '#FFFFFF', 0.6);
  const dark = mixHex(tint, '#000000', 0.55);
  const k = size / 26; // px per shape unit (viewBox −13…13)
  const font = Math.min(r * 2 * k * (String(n).length > 1 ? 0.6 : 0.78), size * 0.3);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="-13 -13 26 26">
        <Defs>
          <RadialGradient id={id} cx="36%" cy="30%" r="75%">
            <Stop offset="0" stopColor={light} />
            <Stop offset="0.5" stopColor={tint} />
            <Stop offset="1" stopColor={dark} />
          </RadialGradient>
          <RadialGradient id={`${id}-f`} cx="42%" cy="38%" r="70%">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#E6E9F2" />
          </RadialGradient>
          <SvgGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF1A8" />
            <Stop offset="0.5" stopColor="#F5B700" />
            <Stop offset="1" stopColor="#B87400" />
          </SvgGradient>
        </Defs>
        <ClipPath id={`${id}-c`}>
          <Path d={sh.d} />
        </ClipPath>
        {/* soft drop shadow, gold edge, lit body */}
        <Path d={sh.d} fill="#000000" opacity={0.3} transform="translate(0.5 1.1)" />
        <Path d={sh.d} fill={`url(#${id})`} />
        {/* glass: shade low-right, a broad shine top-left and a sharp glint — kept inside the shape */}
        <G clipPath={`url(#${id}-c)`}>
          <Ellipse cx={5} cy={7} rx={13} ry={10} fill={dark} opacity={0.35} />
          <Ellipse cx={-4.5} cy={-6.5} rx={8} ry={4.2} fill="#FFFFFF" opacity={0.28} transform="rotate(-32 -4.5 -6.5)" />
          <Ellipse cx={-5.6} cy={-7.4} rx={2.6} ry={1.1} fill="#FFFFFF" opacity={0.85} transform="rotate(-32 -5.6 -7.4)" />
        </G>
        <Path d={sh.d} fill="none" stroke={`url(#${id}-g)`} strokeWidth={0.85} strokeLinejoin="round" />
        <Path d={sh.d} fill="none" stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={0.3} strokeLinejoin="round" transform="translate(-0.25 -0.35)" />
        <Circle cx={cx} cy={cy} r={r + 1} fill={dark} opacity={0.35} />
        <Circle cx={cx} cy={cy} r={r + 0.8} fill={`url(#${id}-g)`} />
        <Circle cx={cx} cy={cy} r={r} fill={`url(#${id}-f)`} />
        <Ellipse cx={cx - r * 0.3} cy={cy - r * 0.5} rx={r * 0.5} ry={r * 0.2} fill="#FFFFFF" opacity={0.95} />
      </Svg>
      {sh.extra ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <SvgXml xml={`<svg viewBox="-13 -13 26 26">${sh.extra}</svg>`} width={size} height={size} />
        </View>
      ) : null}
      <Text
        maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
        numberOfLines={1}
        style={{
          position: 'absolute',
          left: (cx + 13) * k - r * k,
          top: (cy + 13) * k - font / 2,
          width: r * 2 * k,
          fontFamily: GAME,
          fontSize: font,
          lineHeight: font,
          transform: [{ translateY: font * 0.153 }],
          textAlign: 'center',
          color: '#0B1026',
          includeFontPadding: false,
        }}
      >
        {n}
      </Text>
    </View>
  );
}

export function BingoBall({ n, size = 54, color = 'red', tint, mot }: { n: number | string; size?: number; color?: keyof typeof BALL_COLORS; tint?: string; mot?: PackMotif | null }) {
  if (mot && tint) return <SymbolBall n={n} size={size} tint={tint} mot={mot} />;
  // tint = any colour (the app theme's); the sphere's light / dark sides are mixed from it
  const [light, mid, dark] = tint ? [mixHex(tint, '#FFFFFF', 0.55), tint, mixHex(tint, '#000000', 0.55)] : BALL_COLORS[color];
  const id = `ball-${tint ? tint.slice(1) : color}`;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={id} cx="36%" cy="30%" r="78%">
            <Stop offset="0" stopColor={light} />
            <Stop offset="0.5" stopColor={mid} />
            <Stop offset="1" stopColor={dark} />
          </RadialGradient>
          <RadialGradient id={`${id}-face`} cx="42%" cy="38%" r="70%">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#E3E7F0" />
          </RadialGradient>
          <SvgGradient id={`${id}-edge`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF1A8" />
            <Stop offset="0.5" stopColor="#F5B700" />
            <Stop offset="1" stopColor="#A86A00" />
          </SvgGradient>
          {/* depth: the sphere darkens toward its rim (glass ball, not a flat disc) */}
          <RadialGradient id={`${id}-v`} cx="50%" cy="50%" r="50%">
            <Stop offset="0.62" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.38} />
          </RadialGradient>
          {/* coloured light passing through the glass, glowing on the lower side */}
          <RadialGradient id={`${id}-c`} cx="62%" cy="78%" r="40%">
            <Stop offset="0" stopColor={light} stopOpacity={0.55} />
            <Stop offset="1" stopColor={light} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {/* body, depth, caustic glow, fine gold edge, reflected light along the lower right, then the face */}
        <Circle cx={50} cy={50} r={47} fill={`url(#${id})`} />
        <Circle cx={50} cy={50} r={47} fill={`url(#${id}-c)`} />
        <Circle cx={50} cy={50} r={47} fill={`url(#${id}-v)`} />
        <Circle cx={50} cy={50} r={46.4} fill="none" stroke={`url(#${id}-edge)`} strokeWidth={1.6} />
        <Circle cx={50} cy={50} r={44.6} fill="none" stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={1} />
        <Path d="M84 60 A36 36 0 0 1 60 85" fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={3.2} strokeLinecap="round" />
        <Circle cx={50} cy={50} r={31.5} fill={dark} opacity={0.35} />
        <Circle cx={50} cy={50} r={30.4} fill={`url(#${id}-edge)`} />
        <Circle cx={50} cy={50} r={28} fill={`url(#${id}-face)`} />
        {/* shine: a broad soft one and a sharp glint, top-left */}
        <Ellipse cx={30} cy={24} rx={15} ry={7} fill="#FFFFFF" opacity={0.3} transform="rotate(-35 30 24)" />
        <Ellipse cx={27} cy={22} rx={5.5} ry={2.4} fill="#FFFFFF" opacity={0.9} transform="rotate(-35 27 22)" />
        <Ellipse cx={42} cy={36} rx={9} ry={3.4} fill="#FFFFFF" opacity={0.85} transform="rotate(-20 42 36)" />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        {/* The opening title's rounded game font, always on ONE line inside the white face
            (it shrinks to fit rather than wrapping — "65" must never show as "6"). */}
        <Text
          maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={{
            width: size * 0.5,
            fontFamily: GAME,
            fontSize: ballFont(n, size),
            // Luckiest Guy's line box (ascent 1440 + descent 608 of 2048) is exactly 1 em; its
            // digits are drawn from about 0 to 1470 above the baseline, so their middle sits
            // 0.153 em above the line's middle. Measured from the font file — shift them down
            // by that so the number is truly centred in the ball.
            lineHeight: ballFont(n, size),
            transform: [{ translateY: ballFont(n, size) * 0.153 }],
            textAlign: 'center',
            textAlignVertical: 'center',
            color: '#0B1026',
            includeFontPadding: false,
          }}
        >
          {n}
        </Text>
      </View>
    </View>
  );
}

/**
 * The app icon for headers, drawn in code: a purple tile with a gold edge, a glossy gold
 * crown on top and three little numbered bingo balls (7 red, 31 blue, 65 green) — a tiny
 * version of the logo.
 */
/** The 7 · 31 · 65 balls in the app theme's own colours (opening scene, app icon). */
export { themeBallTints } from '@/theme/ballTints';
import { themeBallTints } from '@/theme/ballTints';
const ballShades = (c: string): [string, string, string] => [mixHex(c, '#FFFFFF', 0.55), c, mixHex(c, '#000000', 0.55)];

export function AppIcon({ size = 46 }: { size?: number }) {
  useSettingsStore((st) => st.appTheme);
  const [t1, t2, t3] = themeBallTints().map(ballShades);
  const mot = packMotifFor(useSettingsStore.getState().appTheme);
  const ball = (cx: number, n: number, light: string, mid: string, dark: string, key: string) =>
    mot ? (
      // a theme pack: the ball takes the pack's symbol shape, like the opening (owner, 2026-12-12)
      <G key={key}>
        <Defs>
          <RadialGradient id={`ic-${key}`} cx="36%" cy="30%" r="75%">
            <Stop offset="0" stopColor={light} />
            <Stop offset="0.5" stopColor={mid} />
            <Stop offset="1" stopColor={dark} />
          </RadialGradient>
        </Defs>
        <G transform={`translate(${cx} 73) scale(1.05)`}>
          <Path d={BALL_SHAPES[mot].d} fill="#000000" opacity={0.3} transform="translate(0.5 1.2)" />
          <Path d={BALL_SHAPES[mot].d} fill={`url(#ic-${key})`} stroke="#F5B700" strokeWidth={0.9} strokeLinejoin="round" />
          <Ellipse cx={-5} cy={-6.5} rx={3.4} ry={1.4} fill="#FFFFFF" opacity={0.7} transform="rotate(-32 -5 -6.5)" />
          <Circle cx={BALL_SHAPES[mot].face[0]} cy={BALL_SHAPES[mot].face[1]} r={BALL_SHAPES[mot].face[2]} fill="#FFFFFF" stroke="#F5B700" strokeWidth={0.7} />
          <SvgText
            x={BALL_SHAPES[mot].face[0]}
            y={BALL_SHAPES[mot].face[1] + BALL_SHAPES[mot].face[2] * 0.42}
            textAnchor="middle"
            fontSize={BALL_SHAPES[mot].face[2] * (n > 9 ? 1.05 : 1.3)}
            fontWeight="bold"
            fill="#111827"
          >
            {n}
          </SvgText>
        </G>
      </G>
    ) : (
      <G key={key}>
        <Defs>
          <RadialGradient id={`ic-${key}`} cx="36%" cy="30%" r="78%">
            <Stop offset="0" stopColor={light} />
            <Stop offset="0.5" stopColor={mid} />
            <Stop offset="1" stopColor={dark} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={cx} cy={86} rx={9} ry={2} fill="#000000" opacity={0.3} />
        <Circle cx={cx} cy={74} r={11} fill={`url(#ic-${key})`} stroke="#F5B700" strokeWidth={0.9} />
        <Path d={`M${cx + 8.6} ${76.5} A9 9 0 0 1 ${cx + 2.5} ${83}`} fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={1} strokeLinecap="round" />
        <Circle cx={cx} cy={74} r={7.4} fill="#F5B700" />
        <Circle cx={cx} cy={74} r={6.6} fill="#FFFFFF" />
        <Ellipse cx={cx - 5} cy={68} rx={3.2} ry={1.4} fill="#FFFFFF" opacity={0.75} transform={`rotate(-35 ${cx - 5} 68)`} />
        <SvgText x={cx} y={77.2} textAnchor="middle" fontSize={n > 9 ? 7 : 8.4} fontWeight="bold" fill="#111827">
          {n}
        </SvgText>
      </G>
    );
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="ic-tile" cx="50%" cy="40%" r="70%">
          {/* Follows the app theme (owner, 2026-12-01). */}
          <Stop offset="0" stopColor={currentAppTheme().primaryLight} />
          <Stop offset="0.6" stopColor={currentAppTheme().hero[1]} />
          <Stop offset="1" stopColor={currentAppTheme().hero[0]} />
        </RadialGradient>
        <SvgGradient id="ic-edge" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF1B8" />
          <Stop offset="0.5" stopColor="#F5B700" />
          <Stop offset="1" stopColor="#B87400" />
        </SvgGradient>
        <SvgGradient id="ic-gold" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFF8D6" />
          <Stop offset="0.45" stopColor="#FFD84D" />
          <Stop offset="1" stopColor="#C98A04" />
        </SvgGradient>
      </Defs>
      <Rect x={3} y={3} width={94} height={94} rx={24} fill="url(#ic-tile)" stroke="url(#ic-edge)" strokeWidth={4} />
      {/* Crown — the same shiny crown as the opening screen. */}
      <G transform="translate(17 7) scale(0.55)">
        <CrownArt id="ic-cr" />
      </G>
      {/* Three balls */}
      {ball(28, 7, ...t1, 'r')}
      {ball(50, 31, ...t2, 'b')}
      {ball(72, 65, ...t3, 'g')}
    </Svg>
  );
}

/** Soft light rays fanning out from the centre, drawn in vector. */
/** Light rays from the centre (opening screen, winner card). */
export function Rays({ size, color = '#FFFFFF', opacity = 0.1, count = 18 }: { size: number; color?: string; opacity?: number; count?: number }) {
  const c = size / 2;
  const rays = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    const b = a + Math.PI / count;
    return `M${c} ${c} L${c + Math.cos(a) * size} ${c + Math.sin(a) * size} L${c + Math.cos(b) * size} ${c + Math.sin(b) * size} Z`;
  });
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <G opacity={opacity}>
        {rays.map((d, i) => (
          <Path key={i} d={d} fill={color} />
        ))}
      </G>
    </Svg>
  );
}

/** A glossy gold crown: metal bands, highlights and sparkling jewels. */
/** The shiny crown from the opening scene (also on the Profile card). */
export function ShinyCrown({ width, id = 'cr' }: { width: number; id?: string }) {
  return (
    <Svg width={width} height={width * 0.78} viewBox="0 0 120 94">
      <CrownArt id={id} />
    </Svg>
  );
}

/** The shiny crown's shapes in a 120 × 94 box (ids prefixed so two crowns never clash). */
export function CrownArt({ id, jewels = true }: { id: string; jewels?: boolean }) {
  return (
    <G>
      <Defs>
        <SvgGradient id={`${id}-metal`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFF8D6" />
          <Stop offset="0.25" stopColor="#FFD84D" />
          <Stop offset="0.5" stopColor="#E9A400" />
          <Stop offset="0.72" stopColor="#FFE27A" />
          <Stop offset="1" stopColor="#B87400" />
        </SvgGradient>
        <SvgGradient id={`${id}-band`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE992" />
          <Stop offset="0.5" stopColor="#D99100" />
          <Stop offset="1" stopColor="#FFD24A" />
        </SvgGradient>
        <RadialGradient id={`${id}-ruby`} cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#FFB3C1" />
          <Stop offset="1" stopColor="#C1121F" />
        </RadialGradient>
        <RadialGradient id={`${id}-sapphire`} cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#B3D4FF" />
          <Stop offset="1" stopColor="#1D4ED8" />
        </RadialGradient>
        <RadialGradient id={`${id}-emerald`} cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#B9F5D8" />
          <Stop offset="1" stopColor="#0E9F6E" />
        </RadialGradient>
      </Defs>
      {/* Shadow */}
      <Path d="M14 74 L8 26 L38 50 L60 12 L82 50 L112 26 L106 74 Z" fill="#0F172A" opacity={0.35} transform="translate(0 4)" />
      {/* Body */}
      <Path d="M14 74 L8 26 L38 50 L60 12 L82 50 L112 26 L106 74 Z" fill={`url(#${id}-metal)`} stroke="#8A5A00" strokeWidth={2.2} strokeLinejoin="round" />
      {/* Highlights on the spikes */}
      <Path d="M16 66 L12 34 L30 50" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <Path d="M52 44 L60 24" stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={2.4} strokeLinecap="round" />
      {/* Band */}
      <Rect x={12} y={72} width={96} height={16} rx={5} fill={`url(#${id}-band)`} stroke="#8A5A00" strokeWidth={2.2} />
      <Rect x={18} y={75} width={84} height={3.5} rx={1.8} fill="#FFFFFF" opacity={0.55} />
      {/* Ball tips */}
      {[
        [8, 24],
        [60, 10],
        [112, 24],
      ].map(([x, y]) => (
        <G key={x}>
          <Circle cx={x} cy={y} r={6.5} fill={`url(#${id}-metal)`} stroke="#8A5A00" strokeWidth={1.6} />
          <Circle cx={x - 2} cy={y - 2.2} r={2} fill="#FFFFFF" opacity={0.85} />
        </G>
      ))}
      {/* Jewels (left off on the coin: plain gold reads better at small sizes) */}
      {jewels ? (
        <>
          <Path d="M60 48 L67 58 L60 68 L53 58 Z" fill={`url(#${id}-ruby)`} stroke="#7A0010" strokeWidth={1.2} />
          <Circle cx={36} cy={80} r={4.4} fill={`url(#${id}-sapphire)`} />
          <Circle cx={60} cy={80} r={4.8} fill={`url(#${id}-ruby)`} />
          <Circle cx={84} cy={80} r={4.4} fill={`url(#${id}-emerald)`} />
        </>
      ) : null}
      {/* Sparkles */}
      <Path d="M92 36 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 Z" fill="#FFFFFF" opacity={0.9} />
      <Path d="M24 58 l1.4 -4 l1.4 4 l4 1.4 l-4 1.4 l-1.4 4 l-1.4 -4 l-4 -1.4 Z" fill="#FFFFFF" opacity={0.85} />
    </G>
  );
}

/**
 * The header title: a glossy bingo ball icon (drawn, not a picture) and "Housie Tambola King"
 * on one line in Montserrat ExtraBold — King in gold. Shrinks to fit narrow phones.
 */
export function Wordmark({ size = 'large', subtitle, extra }: { size?: 'large' | 'small'; subtitle?: string; extra?: React.ReactNode }) {
  const large = size === 'large';
  const font = large ? 26 : 20;
  return (
    <View style={[styles.row, large && { justifyContent: 'center' }]}>
      <AppIcon size={large ? 52 : 48} />
      <View style={{ flexShrink: 1 }}>
        <Text style={[styles.line, { fontSize: font, lineHeight: font * 1.25 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          Housie Tambola <Text style={styles.king}>King</Text>
        </Text>
        {/* e.g. "Hi, Manikanta 👋" — right under the title, beside the icon. */}
        {subtitle || extra ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {subtitle ? (
              <Text style={[styles.subtitle, { flexShrink: 1 }]} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
            {extra}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Opening screen, built in code: a radial gradient (bright glow in the middle, one solid dark
 * purple outside), a glossy gold crown, the title in a clean bold font, and glossy 7 · 31 · 65
 * balls bouncing in — then it fades into the app.
 */
/** Opening ball size (owner, 2026-12-13: a little smaller than before). */
const BALL = 52;

export function LaunchIntro({ onDone, ready = true }: { onDone: () => void; ready?: boolean }) {
  const { width, height } = useWindowDimensions();
  // Re-render when the saved theme arrives, so the balls and symbols follow it.
  useSettingsStore((st) => st.appTheme);
  // The three balls in the theme's own colours (owner, 2026-12-11).
  const ballTints = themeBallTints();
  const appThemeKey = useSettingsStore.getState().appTheme;
  const packMot = packMotifFor(appThemeKey);
  // ONE timeline drives the whole opening on the native driver. It used to be a sequence of
  // steps, and each next step is started from the JS thread — busy loading Home — so the
  // opening sometimes stalled half-way (owner, 2026-12-11).
  const tl = useRef(new Animated.Value(0)).current;
  const TOTAL = 2700;
  const at = (ms: number) => ms / TOTAL;
  const crown = tl.interpolate({
    inputRange: [0, at(380), at(520), at(640)],
    outputRange: [0, 1.04, 0.99, 1],
    extrapolate: 'clamp',
  });
  const title = tl.interpolate({
    inputRange: [at(150), at(600)],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  // Each ball drops in from above, lands, bounces twice and settles (one after another).
  const balls = [0, 1, 2].map((i) => {
    const s0 = 560 + i * 120;
    return {
      y: tl.interpolate({
        inputRange: [at(s0), at(s0 + 260), at(s0 + 360), at(s0 + 440), at(s0 + 500), at(s0 + 540)],
        outputRange: [-150, 0, -22, 0, -6, 0],
        extrapolate: 'clamp',
      }),
      o: tl.interpolate({ inputRange: [at(s0), at(s0 + 120)], outputRange: [0, 1], extrapolate: 'clamp' }),
      // squash on landing
      sq: tl.interpolate({
        inputRange: [at(s0 + 240), at(s0 + 270), at(s0 + 320)],
        outputRange: [1, 0.86, 1],
        extrapolate: 'clamp',
      }),
    };
  });
  const fade = tl.interpolate({
    inputRange: [at(2320), at(TOTAL)],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const spin = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Before the fonts / session are in, only the still background shows (it replaces the splash).
    if (!ready) return;
    const turning = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 14000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    turning.start();
    // The crown keeps glowing softly once it lands.
    const glowing = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    glowing.start();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      onDone();
    };
    Animated.timing(tl, {
      toValue: 1,
      duration: TOTAL,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start(finish);
    // Never keep the app behind the opening, whatever happens.
    const safety = setTimeout(finish, TOTAL + 1500);
    return () => {
      clearTimeout(safety);
      turning.stop();
      glowing.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, tl, spin, glow, onDone]);

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: fade,
          zIndex: 100,
          elevation: 100,
          backgroundColor: currentAppTheme().hero[1],
        },
      ]}
      pointerEvents="none"
    >
      {/* The theme's header colours across the whole page (diagonal, like the headers — no round
          glow, which looked like an oval), with a light dark shade on top (owner, 2026-12-01). */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id="glow" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={currentAppTheme().hero[0]} />
            <Stop offset="0.45" stopColor={currentAppTheme().hero[1]} />
            <Stop offset="0.8" stopColor={currentAppTheme().hero[2]} />
            <Stop offset="1" stopColor={currentAppTheme().createCard[0]} />
          </SvgGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#glow)" />
        <Rect x={0} y={0} width={width} height={height} fill="#000000" opacity={0.08} />
      </Svg>

      {/* The theme's own symbols (a pack's hearts, kisses, crowns …; stars otherwise) twinkling all over, clear of the logo. */}
      <ThemeSymbols width={width} height={height} />

      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Animated.View
          style={[
            styles.rays,
            {
              transform: [
                {
                  rotate: spin.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg'],
                  }),
                },
              ],
            },
          ]}
        >
          <Rays size={1000} color={currentAppTheme().ray} />
        </Animated.View>
      </View>

      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Animated.View
          style={{
            opacity: crown,
            transform: [
              {
                translateY: crown.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-60, 0],
                }),
              },
            ],
          }}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.crownGlow,
              {
                opacity: glow.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.25, 0.85],
                }),
              },
            ]}
          >
            <Svg width={230} height={230}>
              <Defs>
                <RadialGradient id="crownGlow" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#FFD84D" stopOpacity={0.9} />
                  <Stop offset="0.5" stopColor="#FFB020" stopOpacity={0.35} />
                  <Stop offset="1" stopColor="#FFB020" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx={115} cy={115} r={115} fill="url(#crownGlow)" />
            </Svg>
          </Animated.View>
          <Animated.View
            style={{
              transform: [
                {
                  scale: glow.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.05],
                  }),
                },
              ],
            }}
          >
            <ShinyCrown width={150} />
          </Animated.View>
        </Animated.View>
        <Animated.View
          style={{
            alignItems: 'center',
            // Close under the crown (the logo drawing has its own top margin).
            marginTop: -8,
            opacity: title,
            transform: [
              {
                translateY: title.interpolate({
                  inputRange: [0, 1],
                  outputRange: [16, 0],
                }),
              },
            ],
          }}
        >
          {ready ? (
            <>
              {/* The same game-style logo as the Home header (owner, 2026-12-01). */}
              <Logo105 height={118} />
            </>
          ) : null}
        </Animated.View>
        <View style={[styles.ballsRow, !ready && { opacity: 0 }]}>
          {(
            [
              [7, 'red'],
              [31, 'blue'],
              [65, 'green'],
            ] as const
          ).map(([n, c], i) => (
            <Animated.View
              key={n}
              style={{
                opacity: balls[i].o,
                transform: [
                  { translateY: balls[i].y },
                  { translateY: i === 1 ? -8 : 0 },
                  // a gentle float once they have landed (the middle one the other way)
                  { translateY: glow.interpolate({ inputRange: [0, 1], outputRange: i === 1 ? [2, -2] : [-2, 2] }) },
                  { scaleY: balls[i].sq },
                  ...(packMot
                    ? [{ rotate: glow.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? ['5deg', '-5deg'] : ['-5deg', '5deg'] }) }]
                    : []),
                ],
              }}
            >
              {/* a soft halo in the ball's own theme colour */}
              <View pointerEvents="none" style={styles.ballHalo}>
                <Svg width={BALL + 36} height={BALL + 36}>
                  <Defs>
                    <RadialGradient id={`halo-${i}`} cx="50%" cy="50%" r="50%">
                      <Stop offset="0" stopColor={ballTints[i]} stopOpacity={0.55} />
                      <Stop offset="1" stopColor={ballTints[i]} stopOpacity={0} />
                    </RadialGradient>
                  </Defs>
                  <Circle cx={(BALL + 36) / 2} cy={(BALL + 36) / 2} r={(BALL + 36) / 2} fill={`url(#halo-${i})`} />
                </Svg>
              </View>
              <BingoBall n={n} size={packMot ? BALL + 6 : BALL} color={c} tint={ballTints[i]} mot={packMot} />
            </Animated.View>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: {
    flexShrink: 1,
    fontFamily: BOLD,
    color: '#FFFFFF',
    includeFontPadding: false,
    textShadowColor: 'rgba(30,0,60,0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  king: { color: '#FFD43B' },
  subtitle: {
    fontFamily: 'Poppins_600SemiBold',
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    includeFontPadding: false,
    marginTop: 2,
  },
  rays: { position: 'absolute', width: 1000, height: 1000 },
  introTop: {
    fontFamily: GAME,
    fontSize: 30,
    letterSpacing: 2,
    color: '#FFFFFF',
    includeFontPadding: false,
    textShadowColor: 'rgba(59,7,100,0.9)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 2,
  },
  introKing: {
    fontFamily: GAME,
    fontSize: 64,
    letterSpacing: 4,
    color: '#FFD43B',
    includeFontPadding: false,
    textShadowColor: 'rgba(255,196,0,0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
  },
  crownGlow: {
    position: 'absolute',
    left: -40,
    top: -60,
    width: 230,
    height: 230,
  },
  ballsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 20 },
  ballHalo: { position: 'absolute', left: -18, top: -18 },
});
