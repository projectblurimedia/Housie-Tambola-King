import React, { useMemo } from 'react';
import { Dimensions, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { PrizeWin } from '@/state/winnerStore';
import { fonts } from '@/theme';
import { ULTRA_WIN_CARDS, type WinText } from '@/theme/ultraWinCards';
import { THEME_PACKS, packFrameCode } from '@/theme/themePacks';
import { splitAvatarKey } from '@/theme/premiumFrames';
import { ULTRA_TICKET_CELLS } from '@/theme/ultraTicketCells';
import { fastCount, type PrizeType } from '@/game/engine/ticket';
import { Avatar } from './Avatar';
import { APP_THEMES, type AppThemeKey } from '@/theme/colors';
import { formatRupees } from './Money';
import { isFreeRoom } from '@/state/stakeStore';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import Svg, { Defs, Path, Rect, Stop, LinearGradient as SvgGradient, Text as SvgText, TextPath } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { PartyWinArt, packIndexOfUltra } from '@/components/PartyWinArt';


/** The box the picture's own label (ribbon / plate) takes, in card units — covered by a plain rounded label. */
const labelBox = (u: number) => (u <= 5 ? { x: 82, y: 57, w: 256, h: 45 } : u === 6 ? { x: 92, y: 55, w: 236, h: 48 } : { x: 86, y: 52, w: 248, h: 52 });

/** The prize label on top of an ultra card: a plain rounded box in the pack's metal (owner, 2026-12-29). */
/** The label fits its text (owner, 2026-12-30): the picture's own ribbon is painted out (u5 / u6 keep the old cover). */
const RIBBON_OUT = (u: number) => u !== 5 && u !== 6;
export function labelFit(u: number, spec: WinText, text: string): { x: number; y: number; w: number; h: number } {
  const b0 = labelBox(u);
  if (!RIBBON_OUT(u)) return b0;
  const h = 34;
  const w = Math.min(b0.w, Math.max(120, text.length * (spec.fs * 0.7 + (spec.ls ?? 0)) + 34));
  return { x: spec.cx - w / 2, y: spec.cy - h / 2, w, h };
}
function LabelPlate({ u, s, metal, ink, dark, b }: { u: number; s: number; metal: string[]; ink: string; dark: string; b: { x: number; y: number; w: number; h: number } }) {
  const lumH = (h: string) => { const n = parseInt(h.slice(1, 7).padEnd(6, h.slice(1, 4)), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const inkHex = ink.length === 4 ? '#' + ink.slice(1).split('').map((x) => x + x).join('') : ink;
  const metalBody = lumH(inkHex) < 0.5; // dark letters sit on polished metal, light letters on the pack's dark
  const W = b.w * s, H = b.h * s, r = RIBBON_OUT(u) ? H / 2 : 12 * s, sw = 2.2 * s;
  return (
    <Svg pointerEvents="none" width={W} height={H} style={{ position: 'absolute', left: b.x * s, top: b.y * s }}>
      <Defs>
        <SvgGradient id={`lr${u}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={metal[0]} />
          <Stop offset="0.45" stopColor={metal[1]} />
          <Stop offset="0.7" stopColor={metal[3] ?? metal[0]} />
          <Stop offset="1" stopColor={metal[2]} />
        </SvgGradient>
        <SvgGradient id={`lb${u}`} x1="0" y1="0" x2="0" y2="1">
          {(metalBody ? [[0, metal[0]], [0.5, metal[1]], [1, metal[2]]] : [[0, metal[2]], [0.18, dark], [1, dark]]).map(([o, c]) => (
            <Stop key={String(o)} offset={String(o)} stopColor={String(c)} />
          ))}
        </SvgGradient>
      </Defs>
      <Rect x={sw / 2} y={sw / 2} width={W - sw} height={H - sw} rx={r} fill={`url(#lb${u})`} stroke={`url(#lr${u})`} strokeWidth={sw} />
      <Rect x={sw * 2} y={sw * 1.6} width={W - sw * 4} height={H * 0.32} rx={r * 0.7} fill="#FFFFFF" opacity={metalBody ? 0.28 : 0.08} />
    </Svg>
  );
}

/** The ultra pack of an app theme key ("pk_uhearts" → 0), else null. */
export const ultraOfTheme = (appTheme: string | undefined): number | null =>
  THEME_PACKS.find((p) => `pk_${p.id}` === appTheme)?.ultra ?? null;

/** The ultra pack of a player's photo ring (an ultra pack ring), else null. */
export const ultraOfAvatar = (avatarKey: string | null | undefined): number | null => {
  const f = splitAvatarKey(avatarKey).frame;
  if (!f) return null;
  const p = THEME_PACKS.find((_, i) => packFrameCode(i) === f);
  return p?.ultra ?? null;
};

/** The sample ticket on the winner card (same 15 numbers as the approved drawing). */
const SAMPLE = [3, 0, 24, 0, 45, 51, 0, 72, 0, 0, 15, 0, 33, 0, 58, 64, 0, 88, 8, 0, 27, 39, 0, 0, 67, 79, 0];

/** Which sample numbers the won prizes strike: Jaldi 5 = five at random, a line = that row, a column
 *  prize = its column group, Full Housie = all of them. */
function struckFor(prizes: PrizeType[]): Set<number> {
  const nums = SAMPLE.map((n, i) => ({ n, r: Math.floor(i / 9), c: i % 9 })).filter((x) => x.n);
  const out = new Set<number>();
  for (const p of prizes) {
    const fast = fastCount(p);
    if (p === 'full_house') nums.forEach((x) => out.add(x.n));
    else if (fast) [...nums].sort(() => Math.random() - 0.5).slice(0, fast).forEach((x) => out.add(x.n));
    else if (p.startsWith('line_')) nums.filter((x) => x.r === Number(p.slice(5)) - 1).forEach((x) => out.add(x.n));
    else {
      const g = p === 'col_left' ? 0 : p === 'col_center' ? 1 : 2;
      nums.filter((x) => Math.floor(x.c / 3) === g).forEach((x) => out.add(x.n));
    }
  }
  return out;
}

function SheetCell({ src, n, side, x, y }: { src: number; n: number; side: number; x: number; y: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - side / 2, top: y - side / 2, width: side, height: side, overflow: 'hidden' }}>
      <Image source={src} resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', width: side * 10, height: side * 9, left: -((n - 1) % 10) * side, top: -Math.floor((n - 1) / 10) * side }} />
    </View>
  );
}

/** The small ticket drawn live over the card's own: the pack's ticket with only the won prize struck. */
function WinTicket({ u, s, y0, prizes }: { u: number; s: number; y0: number; prizes: PrizeType[] }) {
  const c = ULTRA_WIN_CARDS[u];
  const cells = ULTRA_TICKET_CELLS[u];
  const key = prizes.join('|');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const struck = useMemo(() => struckFor(prizes), [key]);
  // Fit the card's sample spots: x = a + b · column, one y per row.
  const spots = c.nums.map(([x, y, n]) => ({ x, y, i: SAMPLE.indexOf(n) })).filter((p) => p.i >= 0);
  if (spots.length < 4) return null;
  const cs = spots.map((p) => p.i % 9);
  const mc = cs.reduce((a, v) => a + v, 0) / cs.length;
  const mx = spots.reduce((a, p) => a + p.x, 0) / spots.length;
  const b = spots.reduce((a, p, j) => a + (cs[j] - mc) * (p.x - mx), 0) / cs.reduce((a, v) => a + (v - mc) ** 2, 0);
  const x4 = mx + b * (4 - mc);
  const r1 = spots.filter((p) => Math.floor(p.i / 9) === 1);
  const y1 = r1.reduce((a, p) => a + p.y, 0) / Math.max(1, r1.length);
  const k = b / (c.cell ?? 56); // the approved cell is 56 units (60.9 on the 2026-12-24 packs)
  const left = x4 - cells.cols[4] * k;
  const top = y1 - cells.rows[1] * k;
  const X = (v: number) => (left + v * k) * s;
  const Y = (v: number) => (top + v * k - y0) * s;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={cells.bg} resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', left: X(0), top: Y(0), width: cells.W * k * s, height: cells.H * k * s }} />
      {SAMPLE.map((n, i) => {
        const x = X(cells.cols[i % 9]);
        const y = Y(cells.rows[Math.floor(i / 9)]);
        if (!n) {
          const e = cells.eC * k * s;
          return <Image key={i} source={cells.empty} resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', left: x - e / 2, top: y - e / 2, width: e, height: e }} />;
        }
        return struck.has(n) ? (
          <SheetCell key={i} src={cells.struck} n={n} side={cells.sC * k * s} x={x} y={y} />
        ) : (
          <SheetCell key={i} src={cells.plain} n={n} side={cells.nC * k * s} x={x} y={y} />
        );
      })}
    </View>
  );
}


/**
 * The title set on an arch under the emblem (owner, 2026-12-25: the fireworks-night top of U3-N10).
 * Drawn live so it follows the language and "won / someone won".
 */
function ArcTitle({ u, spec, s, text, h }: { u: number; spec: WinText; s: number; text: string; h: number }) {
  const c = ULTRA_WIN_CARDS[u];
  const tall = c.H / c.W > 1.4;
  const y = tall ? 312 : 258;
  const ctrl = tall ? 228 : 186;
  const fs = (tall ? 24 : 21) * (text.length > 12 ? 1 : 1.15);
  const id = `arc${u}`;
  const d = `M40 ${y} Q${c.W / 2} ${ctrl} ${c.W - 40} ${y}`;
  const stroke = spec.stroke ?? '#000000';
  const common = { fontFamily: fonts.bold, fontWeight: '700' as const, fontSize: fs, letterSpacing: 2, textAnchor: 'middle' as const };
  return (
    <Svg pointerEvents="none" width={c.W * s} height={h * s} viewBox={`0 0 ${c.W} ${h}`} style={StyleSheet.absoluteFill}>
      <Defs>
        <Path id={id} d={d} />
      </Defs>
      <SvgText {...common} fill="#000000" opacity={0.5} y={3}>
        <TextPath href={`#${id}`} startOffset="50%">{text}</TextPath>
      </SvgText>
      <SvgText {...common} fill={stroke} stroke={stroke} strokeWidth={3} strokeLinejoin="round">
        <TextPath href={`#${id}`} startOffset="50%">{text}</TextPath>
      </SvgText>
      <SvgText {...common} fill={spec.fill}>
        <TextPath href={`#${id}`} startOffset="50%">{text}</TextPath>
      </SvgText>
    </Svg>
  );
}

/** Text placed on the picture: centred on (cx, cy) unless `left` is given. */
function PicText({ spec, s, text, left, width }: { spec: WinText; s: number; text: string; left?: number; width?: number }) {
  const fs = spec.fs * s;
  const w = (width ?? 360) * s;
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
      style={{
        position: 'absolute',
        left: left != null ? left * s : spec.cx * s - w / 2,
        width: w,
        top: spec.cy * s - fs * 0.75,
        height: fs * 1.5,
        lineHeight: fs * 1.5,
        textAlign: left != null ? 'left' : 'center',
        fontSize: fs,
        color: spec.fill,
        fontFamily: spec.serif ? 'serif' : fonts.bold,
        fontWeight: spec.w === '800' ? '800' : '700',
        letterSpacing: spec.ls * s,
        includeFontPadding: false,
        // small text gets a crisp 1 px shadow, no blur (owner, 2026-12-26: "won 50" looked blurry)
        textShadowColor: spec.stroke ?? 'rgba(0,0,0,0.45)',
        textShadowRadius: fs >= 22 && spec.stroke ? 3 : 0.01,
        textShadowOffset: { width: 0, height: fs >= 22 ? 1 : 1 },
      }}
    >
      {text}
    </Text>
  );
}

/** The name plate's flat colour on the three packs whose picture has an amount pill. */
const PLATE_FILL: Record<number, string> = { 0: '#190207', 1: '#190212', 2: '#0E0901' };

/** One horizontal band [y0, y1) of the card picture. */
function Band({ img, W, H, y0, y1, s }: { img: number; W: number; H: number; y0: number; y1: number; s: number }) {
  return (
    <View style={{ width: W * s, height: (y1 - y0) * s, overflow: 'hidden' }}>
      <Image source={img} resizeMethod="scale" style={{ position: 'absolute', top: -y0 * s, left: 0, width: W * s, height: H * s }} />
    </View>
  );
}

/**
 * The winner card of an ultra pack, exactly the approved picture: top part (ribbon, emblem,
 * title), one name plate per winner (the plate band repeats) and the bottom with the approved
 * small ticket.
 */

/** The pack's own header colours (a letter avatar on its card shows in them). */
function packHero(u: number): readonly string[] | undefined {
  const p = THEME_PACKS.find((x) => x.ultra === u);
  return p ? APP_THEMES[`pk_${p.id}` as AppThemeKey]?.hero : undefined;
}

export function UltraWinCard({ u, items, meId, iWon, onClose, width }: { u: number; items: PrizeWin[]; meId?: string; iWon: boolean; onClose: () => void; width?: number }) {
  const { t } = useTranslation();
  const c = ULTRA_WIN_CARDS[u];
  const win = Dimensions.get('window');

  const people = new Map<string, { winner: PrizeWin['winners'][number]; prizes: string[]; total: number }>();
  items.forEach((item) => {
    const count = item.winners.length || 1;
    const each = Math.floor((item.amount / count) * 100) / 100;
    item.winners.forEach((w) => {
      const p = people.get(w.userId) ?? { winner: w, prizes: [], total: 0 };
      p.prizes.push(item.label ?? t(`prizes.${item.prize}`));
      p.total += each;
      people.set(w.userId, p);
    });
  });
  const rows = [...people.values()];
  const party = items[0]?.party;
  const partyPill = items[0]?.pill;
  const free = party ? !partyPill : isFreeRoom();

  const top = c.plate.y;
  const plateH = c.plate.h + 8; // the band holds the plate and a little of the card round it
  const plateY0 = c.plate.y - 4;
  const bottomY0 = plateY0 + plateH;
  const shownRows = Math.min(rows.length, 3);
  const totalH = top - 4 + plateH * shownRows + (c.H - bottomY0);
  // nearly the full screen width (owner, 2026-12-26: the card was too narrow)
  const s = width ? width / c.W : Math.min((win.width * 0.98) / c.W, (win.height * 0.92) / totalH);
  // the amount pill on the right of each name plate: the picture's own (first three packs) or one drawn live in the pack's metal
  const metal = THEME_PACKS.find((p) => p.ultra === u)?.metal;
  const lum = (h: string) => { const n = parseInt(h.slice(1, 7), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const pillInk = metal && lum(metal[1]) > 0.6 ? '#1A1206' : '#FFFFFF';
  // (owner, 2027-01-02: long names were cut to "Bab…") the name has the whole first line, the prize and the
  // amount share the second one. The first three packs have a pill in the picture, in the
  // name's way: it is covered in the plate's own flat colour and drawn live like the others.
  const cover = c.amountPill ? PLATE_FILL[u] : null;
  const nameY = c.plate.y + c.plate.h * 0.31;
  const lineY = c.plate.y + c.plate.h * 0.7;
  const pillH = Math.min(26, c.plate.h * 0.43);
  const pillW = party ? 104 : 84;
  const livePill = metal ? { w: pillW, h: pillH, x: c.plate.x + c.plate.w - pillW - 12, y: lineY - pillH / 2 } : null;
  const plateRight = c.plate.x + c.plate.w - 12;
  const prizeNames = items.map((i) => i.label ?? t(`prizes.${i.prize}`)).join(' · ');

  return (
    <View style={{ width: c.W * s }}>
      {/* top: ribbon, emblem, title */}
      <View>
        <Band img={c.img} W={c.W} H={c.H} y0={0} y1={plateY0} s={s} />
        {metal ? <LabelPlate u={u} s={s} metal={metal} ink={c.ribbon.fill} dark={c.title.stroke ?? '#0A0A0E'} b={labelFit(u, c.ribbon, prizeNames.toUpperCase())} /> : null}
        <PicText spec={c.ribbon} s={s} text={prizeNames.toUpperCase()} width={Math.max(90, labelFit(u, c.ribbon, prizeNames.toUpperCase()).w - 22)} />
        <ArcTitle u={u} spec={c.title} s={s} h={plateY0} text={(iWon ? t('winner.congrats') : t('winner.title')).toUpperCase()} />
        <Pressable
          onPress={onClose}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          style={{ position: 'absolute', left: ((c.close?.draw ? 390 - ((c.close.cy ?? 106) - 70) : c.close?.cx ?? 360) - 40) * s, top: ((c.close?.cy ?? 106) - 40) * s, width: 80 * s, height: 80 * s, alignItems: 'center', justifyContent: 'center' }}
        >
          {c.close?.draw ? (
            <View style={{ width: 30 * s, height: 30 * s, borderRadius: 15 * s, borderWidth: Math.max(1, 2 * s), borderColor: c.title.fill, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' }}>
              <Text maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={{ color: c.title.fill, fontSize: 17 * s, lineHeight: 20 * s, fontWeight: '700', includeFontPadding: false }}>✕</Text>
            </View>
          ) : null}
        </Pressable>
      </View>
      {/* one plate per winner (3 shown, the rest scroll) */}
      <ScrollView style={{ maxHeight: plateH * shownRows * s }} showsVerticalScrollIndicator={false} bounces={false} nestedScrollEnabled>
        {rows.map(({ winner, prizes, total }) => {
          const leftX = c.avatar.cx + c.avatar.r + 10;
          const pillShown = !free && (!party || !!partyPill);
          const rightX = livePill && pillShown ? livePill.x - 6 : c.plate.x + c.plate.w - 12;
          const amountText = party ? partyPill ?? '' : formatRupees(Math.round(total * 100) / 100);
          const sub = prizes.join(' · ');
          return (
            <View key={winner.userId}>
              <Band img={c.img} W={c.W} H={c.H} y0={plateY0} y1={plateY0 + plateH} s={s} />
              {cover && c.amountPill ? <View style={{ position: 'absolute', left: (c.amountPill.x - 3) * s, top: (c.amountPill.y - 3 - plateY0) * s, width: (c.amountPill.w + 6) * s, height: (c.amountPill.h + 6) * s, backgroundColor: cover }} /> : null}
              <View style={{ position: 'absolute', left: (c.avatar.cx - c.avatar.r) * s, top: (c.avatar.cy - c.avatar.r - plateY0) * s, width: c.avatar.r * 2 * s, height: c.avatar.r * 2 * s, alignItems: 'center', justifyContent: 'center' }}>
                <Avatar avatarKey={winner.avatarKey} size={c.avatar.r * 2 * s * 0.82} hero={packHero(u)} />
              </View>
              <PicText spec={{ ...c.name, fs: Math.min(c.name.fs, cover ? 19 : 17), cy: (pillShown ? nameY : c.name.cy) - plateY0 }} s={s} left={leftX} width={plateRight - leftX} text={winner.userId === meId ? t('winner.you') : winner.name} />
              <PicText spec={{ ...c.sub, cy: (pillShown ? lineY : c.name.cy + (c.sub.cy - c.name.cy) * 0.78) - plateY0 }} s={s} left={leftX} width={rightX - leftX} text={sub} />
              {livePill && pillShown && metal ? (
                <LinearGradient
                  colors={[metal[3], metal[1], metal[2]]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0.4, y: 1.4 }}
                  style={{ position: 'absolute', left: livePill.x * s, top: (livePill.y - plateY0) * s, width: livePill.w * s, height: livePill.h * s, borderRadius: (livePill.h / 2) * s, borderWidth: Math.max(1, 1.2 * s), borderColor: metal[0], alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 * s }}
                >
                  <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={{ fontFamily: fonts.bold, fontWeight: '800', fontSize: 13.5 * s, color: pillInk, includeFontPadding: false, textAlign: 'center', textShadowColor: pillInk === '#FFFFFF' ? 'rgba(0,0,0,0.55)' : 'transparent', textShadowRadius: 0.01, textShadowOffset: { width: 0, height: 1 } }}>
                    {amountText}
                  </Text>
                </LinearGradient>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
      {/* bottom: the pack's small ticket with only the won prize struck */}
      <View>
        <Band img={c.img} W={c.W} H={c.H} y0={bottomY0} y1={c.H} s={s} />
        {party ? (
          // the party game itself in the winner's pack (its cards / board), where the Housie ticket sits
          (() => {
            const box = c.ticket ?? { x: 60, y: bottomY0 + 14, w: 300, h: Math.max(60, c.H - bottomY0 - 70) };
            // the picture has the Housie ticket drawn in: a framed panel in the pack's colours covers it fully,
            // and the game sits on it (owner, 2026-12-30)
            const pk = packIndexOfUltra(u);
            const pp = pk != null ? THEME_PACKS[pk] : null;
            const px = box.x - 12, py = box.y - bottomY0 - 14, pw = box.w + 24, ph = box.h + 28;
            return (
              <View pointerEvents="none" style={{ position: 'absolute', left: px * s, top: py * s, width: pw * s, height: ph * s, borderRadius: 12 * s, overflow: 'hidden', borderWidth: Math.max(1, 2 * s), borderColor: pp?.metal[1] ?? '#D4A017' }}>
                <LinearGradient colors={pp ? [pp.hero[2], pp.hero[1], pp.hero[0]] : ['#2A1A3E', '#160C24', '#08040F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                  <PartyWinArt kind={items[0].party ?? ''} pack={pk} label={items[0].label} w={(box.w + 4) * s} h={(box.h + 8) * s} />
                </View>
              </View>
            );
          })()
        ) : (
          <WinTicket u={u} s={s} y0={bottomY0} prizes={items.map((i) => i.prize)} />
        )}
        {c.caption ? <PicText spec={{ ...c.caption, cy: c.caption.cy - bottomY0 }} s={s} text={prizeNames} width={300} /> : null}
      </View>
    </View>
  );
}
