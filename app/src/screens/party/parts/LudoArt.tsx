import React from 'react';
import { Image } from 'react-native';
import { ULTRA_ART } from '@/theme/ultraAssets';
import Svg, { Circle, Defs, G, Line, LinearGradient as SvgGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { LUDO_HOME_COL, LUDO_STARS, LUDO_STARTS, LUDO_TRACK, LUDO_YARD } from '@/game/engine/ludo';
import { LUDO_LOOKS, sideColors, type LudoLook } from './ludoLooks';

/** Board margin inside the frame (share of the size). */
export const LUDO_MARGIN = 0.025;

/** A five-point star path centred on (x, y). */
/** Mix a colour toward white (0–1). */
function tint(hex: string, t: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0');
  return '#' + f((n >> 16) & 255) + f((n >> 8) & 255) + f(n & 255);
}

/** Mix a colour toward black (0–1). */
function shade(hex: string, t: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * (1 - t)).toString(16).padStart(2, '0');
  return '#' + f((n >> 16) & 255) + f((n >> 8) & 255) + f(n & 255);
}

function starPath(x: number, y: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${(x + Math.cos(a) * rr).toFixed(2)},${(y + Math.sin(a) * rr).toFixed(2)}`);
  }
  return pts.join(' ');
}

/**
 * The Royal Pachisi board (15 × 15 cross): four yards in the players' colours with token spots,
 * the 52-square track (start squares in the side colour, stars = safe squares), the home columns and
 * the centre with four colour wedges round a gold medallion. Drawn once (memo) — tokens are laid on top.
 */
/** The free board as a ready-made picture (drawn from LudoBoardArt): on screen at once, nothing to draw. */
const FREE_BOARD: number = require('../../../../assets/boards/ludo_free.webp');
const FREE_BOARD_PLAIN: number = require('../../../../assets/boards/ludo_free_plain.webp');
/** The board's picture in a game, or null (older drawn looks). */
export function ludoBoardPic(lookNo: number, stars: boolean): number | null {
  const u = LUDO_LOOKS[lookNo]?.ultra;
  if (u != null) return ULTRA_ART[u].ludo as number;
  return lookNo === 0 ? (stars ? FREE_BOARD : FREE_BOARD_PLAIN) : null;
}

export const LudoBoardArt = React.memo(function LudoBoardArt({
  size,
  lookNo = 0,
  stars = true,
  idPrefix = 'lb',
  svgRef,
}: {
  size: number;
  lookNo?: number;
  stars?: boolean;
  idPrefix?: string;
  /** For saving the drawing as a picture. */
  svgRef?: React.Ref<Svg>;
}) {
  const look: LudoLook = LUDO_LOOKS[lookNo] ?? LUDO_LOOKS[0];
  // Ultra packs: the owner's approved board picture (same 15 × 15 grid and margin as the drawn board).
  if (look.ultra != null) return <Image resizeMethod="scale" fadeDuration={0} source={ULTRA_ART[look.ultra].ludo} style={{ width: size, height: size, borderRadius: size * 0.035 }} />;
  const sides = sideColors(look);
  const m = size * LUDO_MARGIN;
  const cell = (size - 2 * m) / 15;
  const X = (c: number) => m + c * cell;
  const Y = (r: number) => m + r * cell;
  const k = Math.max(0.5, cell / 26);
  // The free board: bold lines (owner, 2026-12-27: "thicker"); premium boards keep their fine lines.
  const lw = look.pawns ? 0.8 * k : 1.6 * k;
  const lo = look.pawns ? 0.6 : 0.9;
  const id = (s: string) => `${idPrefix}_${s}`;
  const startSide = (sq: number) => LUDO_STARTS.indexOf(sq);
  const mid = X(7.5);
  return (
    <Svg ref={svgRef} width={size} height={size}>
      <Defs>
        <SvgGradient id={id('sq')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={look.sq[0]} />
          <Stop offset="1" stopColor={look.sq[1]} />
        </SvgGradient>
        <SvgGradient id={id('safe')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={look.safe[0]} />
          <Stop offset="1" stopColor={look.safe[1]} />
        </SvgGradient>
        <RadialGradient id={id('home')} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={look.home[0]} />
          <Stop offset="1" stopColor={look.home[1]} />
        </RadialGradient>
        {sides.map((c, s) => (
          <SvgGradient key={s} id={id(`side${s}`)} x1="0" y1="0" x2="1" y2="1">
            {/* The free board: full, bright Ludo colours (a light top-left, no dark fade); other looks fade to the dark shade. */}
            <Stop offset="0" stopColor={look.pawns ? c.hex : tint(c.hex, 0.32)} />
            <Stop offset="0.55" stopColor={look.pawns ? c.dark : c.hex} stopOpacity={1} />
            <Stop offset="1" stopColor={look.pawns ? c.dark : shade(c.hex, 0.12)} />
          </SvgGradient>
        ))}
      </Defs>
      {/* Frame */}
      <Rect x={0} y={0} width={size} height={size} rx={size * 0.035} fill={look.bg} />
      <Rect x={1} y={1} width={size - 2} height={size - 2} rx={size * 0.035} fill="none" stroke={look.border} strokeWidth={2 * k} />
      {look.deco === 'inlay' ? <Rect x={m * 0.55} y={m * 0.55} width={size - m * 1.1} height={size - m * 1.1} rx={size * 0.025} fill="none" stroke={look.decoColor} strokeWidth={0.8 * k} opacity={0.8} /> : null}

      {/* Yards */}
      {LUDO_YARD.map(([r, c], s) => {
        const x = X(c);
        const y = Y(r);
        const w = cell * 6;
        return (
          <G key={`y${s}`}>
            <Rect x={x} y={y} width={w} height={w} fill={`url(#${id(`side${s}`)})`} stroke={look.x} strokeOpacity={lo} strokeWidth={lw * 1.2} />
            {/* Gloss on the top half */}
            <Rect x={x} y={y} width={w} height={w * 0.42} fill="#FFFFFF" opacity={look.pawns ? 0.1 : 0.16} />
            {look.pawns ? null : <Rect x={x + lw} y={y + lw} width={w - 2 * lw} height={w - 2 * lw} fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.2 * k} />}
            <Rect x={x + cell * 0.8} y={y + cell * 0.8} width={cell * 4.4} height={cell * 4.4} fill={`url(#${id('sq')})`} stroke={look.border} strokeWidth={look.pawns ? 1.2 * k : 2.2 * k} />
            {look.deco === 'kolam'
              ? [0, 1, 2, 3, 4].map((a) =>
                  [0, 1, 2, 3, 4].map((b) => <Circle key={`${a}${b}`} cx={x + cell * (1.4 + a * 0.8)} cy={y + cell * (1.4 + b * 0.8)} r={0.9 * k} fill={look.decoColor} opacity={0.45} />),
                )
              : null}
            {[
              [2, 2],
              [2, 4],
              [4, 2],
              [4, 4],
            ].map(([a, b], i) => (
              <G key={i}>
                <Circle cx={x + cell * b} cy={y + cell * a} r={cell * 0.62} fill={`url(#${id(`side${s}`)})`} opacity={0.28} />
                <Circle cx={x + cell * b} cy={y + cell * a} r={cell * 0.62} fill="none" stroke={sides[s].dark} strokeWidth={look.pawns ? 1.1 * k : 1.8 * k} opacity={look.pawns ? 0.7 : 0.9} />
              </G>
            ))}
            {look.deco === 'dots'
              ? [
                  [0.4, 0.4],
                  [5.6, 0.4],
                  [0.4, 5.6],
                  [5.6, 5.6],
                ].map(([a, b], i) => <Circle key={`d${i}`} cx={x + cell * a} cy={y + cell * b} r={1.6 * k} fill={look.decoColor} />)
              : null}
          </G>
        );
      })}

      {/* Track */}
      {LUDO_TRACK.map(([r, c], sq) => {
        const st = startSide(sq);
        const isStar = stars && LUDO_STARS.includes(sq);
        return (
          <G key={`t${sq}`}>
            <Rect
              x={X(c)}
              y={Y(r)}
              width={cell}
              height={cell}
              fill={st >= 0 ? `url(#${id(`side${st}`)})` : isStar ? `url(#${id('safe')})` : `url(#${id('sq')})`}
              stroke={look.x}
              strokeOpacity={lo}
              strokeWidth={lw}
            />
            {st >= 0 ? <Polygon points={starPath(X(c + 0.5), Y(r + 0.5), cell * 0.3)} fill="#FFFFFF" opacity={0.9} /> : null}
            {isStar ? <Polygon points={starPath(X(c + 0.5), Y(r + 0.5), cell * 0.32)} fill={look.x} opacity={0.75} /> : null}
          </G>
        );
      })}
      {/* Home columns */}
      {LUDO_HOME_COL.map((col, s) =>
        col.map(([r, c], i) => (
          <Rect
            key={`h${s}${i}`}
            x={X(c)}
            y={Y(r)}
            width={cell}
            height={cell}
            fill={`url(#${id(`side${s}`)})`}
            opacity={look.pawns ? 0.55 + i * 0.09 : 1}
            stroke={look.x}
            strokeOpacity={lo}
            strokeWidth={lw}
          />
        )),
      )}
      {/* Little arrows pointing into each home column */}
      {[
        [7, 0, 0],
        [0, 7, 90],
        [7, 14, 180],
        [14, 7, 270],
      ].map(([r, c, rot], s) => (
        <Path
          key={`a${s}`}
          d={`M ${-cell * 0.22} ${-cell * 0.2} L ${cell * 0.24} 0 L ${-cell * 0.22} ${cell * 0.2} Z`}
          fill={sides[s].hex}
          transform={`translate(${X(c + 0.5)} ${Y(r + 0.5)}) rotate(${rot})`}
        />
      ))}

      {/* Centre: four wedges + medallion */}
      <Polygon points={`${X(6)},${Y(6)} ${mid},${mid} ${X(6)},${Y(9)}`} fill={`url(#${id('side0')})`} />
      <Polygon points={`${X(6)},${Y(6)} ${mid},${mid} ${X(9)},${Y(6)}`} fill={`url(#${id('side1')})`} />
      <Polygon points={`${X(9)},${Y(6)} ${mid},${mid} ${X(9)},${Y(9)}`} fill={`url(#${id('side2')})`} />
      <Polygon points={`${X(6)},${Y(9)} ${mid},${mid} ${X(9)},${Y(9)}`} fill={`url(#${id('side3')})`} />
      <Line x1={X(6)} y1={Y(6)} x2={X(9)} y2={Y(9)} stroke={look.border} strokeWidth={0.8 * k} opacity={0.7} />
      <Line x1={X(9)} y1={Y(6)} x2={X(6)} y2={Y(9)} stroke={look.border} strokeWidth={0.8 * k} opacity={0.7} />
      <Circle cx={mid} cy={mid} r={cell * 0.95} fill={`url(#${id('home')})`} stroke={look.border} strokeWidth={1.4 * k} />
      <Polygon points={starPath(mid, mid, cell * 0.62)} fill={look.petal} opacity={0.9} />
      <Circle cx={mid} cy={mid} r={cell * 0.18} fill={look.petalFill} />
      <Rect x={X(6)} y={Y(6)} width={cell * 3} height={cell * 3} fill="none" stroke={look.border} strokeWidth={1 * k} />
    </Svg>
  );
});

/** A small Royal Pachisi board in the given look (pickers, Store). */
export const LudoLookThumb = React.memo(function LudoLookThumb({ index, size = 78, svgRef }: { index: number; size?: number; svgRef?: React.Ref<Svg> }) {
  return <LudoBoardArt size={size} lookNo={index} idPrefix={`lt${index}_${size}`} svgRef={svgRef} />;
});
