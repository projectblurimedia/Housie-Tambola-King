import React, { memo, useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, Image as SvgImage, LinearGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { PartyOptions } from '@/services/partyService';
import { useSettingsStore } from '@/state/settingsStore';
import { APP_THEMES, currentAppTheme, type AppThemeKey } from '@/theme/colors';
import { packIndexOfTheme } from '@/components/PartyWinArt';
import { THEME_PACKS } from '@/theme/themePacks';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { showItem } from './showItems';

/**
 * A Show card (owner's pick 2026-12-30, https://claude.ai/artifact/5LAq1fkVVvFWBd3pUEHYk7), always in MY app
 * theme: a metal frame (an ultra pack's own metal; free themes a white → theme-colour metal) round the theme's
 * header colours, a plate with the card's name.
 * - Symbols: the symbol drawn in the theme colours (free themes: the frame's metal).
 * - Colours: only the big gem in the middle is the card's colour.
 * - Own names (Premium): the theme symbol (or the name's emoji) in a medallion, the typed name on the plate.
 */

const SYM = [
  'M50 8 L61 37 L92 38 L67 57 L76 88 L50 70 L24 88 L33 57 L8 38 L39 37Z',
  'M50 86 C20 64 8 48 8 32 C8 18 19 10 30 10 C40 10 46 16 50 24 C54 16 60 10 70 10 C81 10 92 18 92 32 C92 48 80 64 50 86Z',
  'M28 14 H72 L92 38 L50 90 L8 38Z',
  'M50 48 C36 48 20 40 22 26 C24 14 38 12 44 20 C46 23 48 26 50 30 C52 26 54 23 56 20 C62 12 76 14 78 26 C80 40 64 48 50 48Z M50 52 C36 52 20 60 22 74 C24 86 38 88 44 80 C46 77 48 74 50 70 C52 74 54 77 56 80 C62 88 76 86 78 74 C80 60 64 52 50 52Z M52 50 C66 50 76 44 78 36 M50 70 L58 96 H52 L46 74Z',
  'M62 10 C40 12 22 30 22 52 C22 74 40 92 62 92 C72 92 80 88 86 82 C60 84 42 68 42 48 C42 30 54 16 62 10Z',
  'M50 28 A22 22 0 1 1 49.9 28Z M47 4 h6 v14 h-6Z M47 82 h6 v14 h-6Z M4 47 v6 h14 v-6Z M82 47 v6 h14 v-6Z M15 19 l4-4 10 10-4 4Z M71 75 l4-4 10 10-4 4Z M81 15 l4 4-10 10-4-4Z M25 71 l4 4-10 10-4-4Z',
  'M58 6 L20 56 H46 L38 94 L80 40 H54Z',
  'M50 6 C56 26 76 36 76 60 C76 78 64 92 50 92 C36 92 24 80 24 62 C24 48 32 40 38 32 C38 44 44 50 48 50 C44 36 46 20 50 6Z',
  'M40 14 L84 6 V66 C84 76 76 82 68 82 C60 82 54 77 54 70 C54 62 62 57 70 57 C72 57 74 57 76 58 V24 L48 29 V74 C48 84 40 90 32 90 C24 90 18 85 18 78 C18 70 26 65 34 65 C36 65 38 65 40 66Z',
  'M10 34 L30 54 L50 18 L70 54 L90 34 L82 80 H18Z M18 84 H82 V92 H18Z',
];
const DROP = 'M50 6 C62 28 80 44 80 62 C80 80 66 92 50 92 C34 92 20 80 20 62 C20 44 38 28 50 6Z';
const LEAF = 'M84 12 C40 12 14 36 14 64 C14 78 22 88 34 88 C64 88 86 58 84 12Z M30 74 C42 56 56 42 72 30';
const FLOWER = 'M50 34 C50 16 70 16 66 34 C82 24 94 42 76 48 C94 54 82 72 66 62 C70 80 50 80 50 64 C50 80 30 80 34 62 C18 72 6 54 24 48 C6 42 18 24 34 34 C30 16 50 16 50 34Z M50 40 A8 8 0 1 0 50.1 40Z';
const SNOW = 'M47 6 h6 v88 h-6Z M10 27 l3-5 77 44-3 5Z M10 73 l-3-5 77-44 3 5Z';
const CUP = 'M16 30 H72 V56 C72 74 60 84 44 84 C28 84 16 74 16 56Z M72 38 H80 C90 38 90 58 80 58 H72 V52 H78 C82 52 82 44 78 44 H72Z M12 88 H76 V94 H12Z';
/** The 10 colours (same order as SHOW_COLORS): light, deep, icon. */
const COLS: [string, string, string][] = [
  ['#EF4444', '#7F1D1D', SYM[1]],
  ['#3B82F6', '#1E3A8A', DROP],
  ['#22C55E', '#14532D', LEAF],
  ['#EAB308', '#713F12', SYM[5]],
  ['#A855F7', '#4C1D95', SYM[2]],
  ['#F97316', '#7C2D12', SYM[7]],
  ['#EC4899', '#831843', FLOWER],
  ['#14B8A6', '#134E4A', SNOW],
  ['#A16207', '#422006', CUP],
  ['#4B5563', '#030712', SYM[4]],
];
const SPARKS: [number, number][] = [[26, 40], [112, 46], [22, 128], [118, 122], [44, 22], [98, 142], [30, 84], [110, 86]];

export type ShowLook = { hero: readonly string[]; metal: readonly string[]; acc: string; create: readonly string[]; sym: number | null };

/** The card look of any app theme (ultra pack: its own metal and symbol). */
export function showLookOf(themeKey: string | null | undefined): ShowLook {
  const i = themeKey ? packIndexOfTheme(themeKey) : null;
  const pack = i != null ? THEME_PACKS[i] : null;
  if (pack && pack.ultra != null) return { hero: pack.hero, metal: pack.metal, acc: pack.acc, create: pack.cards.create, sym: pack.ultra };
  const th = themeKey && themeKey in APP_THEMES ? APP_THEMES[themeKey as AppThemeKey] : currentAppTheme();
  return { hero: th.hero, metal: ['#FFFFFF', th.primaryLight, th.primary, '#FFFFFF', th.primaryDark], acc: th.primaryLight, create: th.createCard, sym: null };
}

/** My theme's card look (ultra pack: its own metal and symbol). */
export function useShowLook(): ShowLook {
  const appTheme = useSettingsStore((s) => s.appTheme);
  const i = packIndexOfTheme(appTheme);
  const pack = i != null ? THEME_PACKS[i] : null;
  if (pack && pack.ultra != null) return { hero: pack.hero, metal: pack.metal, acc: pack.acc, create: pack.cards.create, sym: pack.ultra };
  const th = currentAppTheme();
  return { hero: th.hero, metal: ['#FFFFFF', th.primaryLight, th.primary, '#FFFFFF', th.primaryDark], acc: th.primaryLight, create: th.createCard, sym: null };
}

function Sparkles({ acc }: { acc: string }) {
  return (
    <>
      {SPARKS.map(([x, y], k) => (
        <G key={k}>
          <Circle cx={x} cy={y} r={k % 3 ? 1.2 : 1.9} fill={acc} opacity={k % 2 ? 0.45 : 0.7} />
          {k % 3 === 0 ? <Path d={`M${x} ${y - 5} L${x + 1} ${y - 1} L${x + 5} ${y} L${x + 1} ${y + 1} L${x} ${y + 5} L${x - 1} ${y + 1} L${x - 5} ${y} L${x - 1} ${y - 1}Z`} fill="#fff" opacity={0.55} /> : null}
        </G>
      ))}
    </>
  );
}

function Corners({ d, fill, m }: { d: string; fill: string; m: string }) {
  return (
    <>
      <G transform="translate(16 16) scale(0.16)"><Path d={d} fill={fill} stroke={m} strokeWidth={5} /></G>
      <G transform="translate(108 16) scale(0.16)"><Path d={d} fill={fill} stroke={m} strokeWidth={5} /></G>
    </>
  );
}

function Plate({ text, dark, ink, m }: { text: string; dark: string; ink: string; m: string }) {
  const s = text.toUpperCase();
  const fs = Math.min(13, 92 / Math.max(1, s.length * 0.74));
  return (
    <>
      <Rect x={18} y={160} width={104} height={22} rx={11} fill={dark} stroke={m} strokeWidth={1.6} />
      <SvgText x={70} y={171 + fs * 0.36} textAnchor="middle" fontFamily="serif" fontWeight="700" fontSize={fs} letterSpacing={0.6} fill={ink}>
        {s}
      </SvgText>
    </>
  );
}

export const ShowCard = memo(function ShowCard({ n, options, width, look }: { n: number; options: PartyOptions; width: number; look: ShowLook }) {
  const { t } = useTranslation();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const cat = options.category ?? 'colors';
  const item = showItem(options, n, t);
  const k = ((n % 10) + 10) % 10;
  const L = look;
  const m = `url(#m${id})`;
  const body = (
    <RadialGradient id={`b${id}`} cx="50%" cy="38%" r="80%">
      <Stop offset="0" stopColor={L.hero[2]} />
      <Stop offset="0.55" stopColor={L.hero[1]} />
      <Stop offset="1" stopColor={L.hero[0]} />
    </RadialGradient>
  );
  let art: React.ReactNode;
  const extra: React.ReactNode[] = [];
  if (cat === 'symbols') {
    const d = SYM[k];
    const fill = L.sym != null ? `url(#s${id})` : m;
    extra.push(
      <LinearGradient key="s" id={`s${id}`} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={L.metal[0]} />
        <Stop offset="0.35" stopColor={L.create[1]} />
        <Stop offset="1" stopColor={L.create[0]} />
      </LinearGradient>,
      <RadialGradient key="h" id={`h${id}`} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={L.acc} stopOpacity={0.55} />
        <Stop offset="1" stopColor={L.acc} stopOpacity={0} />
      </RadialGradient>,
    );
    art = (
      <>
        <Circle cx={70} cy={86} r={58} fill={`url(#h${id})`} />
        <Sparkles acc={L.acc} />
        <G transform="translate(26 42) scale(0.88)">
          <Path d={d} fill={fill} stroke={m} strokeWidth={3.4} strokeLinejoin="round" />
        </G>
        <Corners d={d} fill={fill} m={m} />
        <Plate text={item.n} dark={L.hero[0]} ink={L.metal[0]} m={m} />
      </>
    );
  } else if (cat === 'colors') {
    const [hex, dk, ico] = COLS[k];
    extra.push(
      <RadialGradient key="cg" id={`cg${id}`} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={hex} stopOpacity={0.6} />
        <Stop offset="1" stopColor={hex} stopOpacity={0} />
      </RadialGradient>,
      <RadialGradient key="gm" id={`gm${id}`} cx="38%" cy="32%" r="70%">
        <Stop offset="0" stopColor="#FFFFFF" />
        <Stop offset="0.35" stopColor={hex} />
        <Stop offset="1" stopColor={dk} />
      </RadialGradient>,
    );
    art = (
      <>
        <Sparkles acc={L.acc} />
        <Circle cx={70} cy={84} r={66} fill={`url(#cg${id})`} />
        <Circle cx={70} cy={84} r={54} fill={`url(#gm${id})`} stroke={m} strokeWidth={4.5} />
        <Circle cx={70} cy={84} r={46} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={1} />
        <G transform="translate(42 56) scale(0.56)">
          <Path d={ico} fill="#fff" stroke={k === 2 ? dk : undefined} strokeWidth={k === 2 ? 5 : 0} opacity={0.95} />
        </G>
        <Ellipse cx={55} cy={58} rx={17} ry={8} fill="#fff" opacity={0.35} transform="rotate(-25 55 58)" />
        <Corners d={ico} fill={hex} m={m} />
        <Plate text={item.n} dark={L.hero[0]} ink={L.metal[0]} m={m} />
      </>
    );
  } else {
    extra.push(
      <RadialGradient key="hg" id={`hg${id}`} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={L.acc} stopOpacity={0.5} />
        <Stop offset="1" stopColor={L.acc} stopOpacity={0} />
      </RadialGradient>,
      <RadialGradient key="md" id={`md${id}`} cx="50%" cy="42%" r="60%">
        <Stop offset="0" stopColor={L.hero[2]} />
        <Stop offset="1" stopColor={L.hero[0]} />
      </RadialGradient>,
    );
    const studs = [[22, 22], [118, 22], [22, 148], [118, 148]].map(([x, y], i) => (
      <Path key={i} d={`M${x} ${y - 3} L${x + 3} ${y} L${x} ${y + 3} L${x - 3} ${y}Z`} fill={m} opacity={0.8} />
    ));
    // Own names (owner 2026-12-30): the name is the card, so it sits in the middle on a framed cartouche.
    const nm = item.n.toUpperCase();
    const nfs = Math.min(17, 90 / Math.max(1, nm.length * 0.74));
    art = (
      <>
        <Circle cx={70} cy={60} r={40} fill={`url(#hg${id})`} opacity={0.6} />
        {studs}
        <Circle cx={70} cy={60} r={27} fill={`url(#md${id})`} stroke={m} strokeWidth={3} />
        <Circle cx={70} cy={60} r={23} fill="none" stroke={m} strokeWidth={0.7} opacity={0.55} />
        {item.e ? (
          <SvgText x={70} y={69} textAnchor="middle" fontSize={24}>
            {item.e}
          </SvgText>
        ) : L.sym != null ? (
          <SvgImage href={ULTRA_ART[L.sym].strike} x={56} y={46} width={28} height={28} preserveAspectRatio="xMidYMid meet" />
        ) : (
          <G transform="translate(57 47) scale(0.26)"><Path d={SYM[0]} fill={L.acc} stroke="#fff" strokeWidth={4} /></G>
        )}
        {/* the name, centred on a framed cartouche with a diamond either side */}
        <Rect x={14} y={100} width={112} height={42} rx={13} fill={L.hero[0]} stroke={m} strokeWidth={2.2} />
        <Rect x={19} y={105} width={102} height={32} rx={9} fill="none" stroke={m} strokeWidth={0.7} opacity={0.6} />
        <Path d="M14 121 L8 115 L2 121 L8 127Z" fill={m} />
        <Path d="M126 121 L132 115 L138 121 L132 127Z" fill={m} />
        <SvgText x={70} y={121 + nfs * 0.36} textAnchor="middle" fontFamily="serif" fontWeight="700" fontSize={nfs} letterSpacing={0.6} fill={L.metal[0]}>
          {nm}
        </SvgText>
        <Path d="M46 170 H64 M76 170 H94" stroke={m} strokeWidth={1} opacity={0.7} />
        <Path d="M70 166 L74 170 L70 174 L66 170Z" fill={m} />
      </>
    );
  }
  return (
    <Svg width={width} height={(width * 200) / 140} viewBox="0 0 140 200">
      <Defs>
        <LinearGradient id={`m${id}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={L.metal[0]} />
          <Stop offset="0.3" stopColor={L.metal[1]} />
          <Stop offset="0.55" stopColor={L.metal[2]} />
          <Stop offset="0.78" stopColor={L.metal[3]} />
          <Stop offset="1" stopColor={L.metal[1]} />
        </LinearGradient>
        <LinearGradient id={`gl${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#fff" stopOpacity={0.22} />
          <Stop offset="0.45" stopColor="#fff" stopOpacity={0} />
        </LinearGradient>
        {body}
        {extra}
      </Defs>
      <Rect x={4} y={4} width={132} height={192} rx={13} fill={`url(#b${id})`} />
      {art}
      <Rect x={4} y={4} width={132} height={192} rx={13} fill={`url(#gl${id})`} />
      <Rect x={3.5} y={3.5} width={133} height={193} rx={13.5} fill="none" stroke={m} strokeWidth={5} />
      <Rect x={10} y={10} width={120} height={180} rx={9} fill="none" stroke={m} strokeWidth={1} opacity={0.75} />
    </Svg>
  );
});
