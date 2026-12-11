import React, { memo } from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import type { MarkKind } from '@/theme/premiumTickets';

const f = (n: number) => Math.round(n * 10) / 10;

function star5(cx: number, cy: number, r: number) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${f(cx + rr * Math.cos(ang))} ${f(cy + rr * Math.sin(ang))}`;
  }
  return d + 'Z';
}
const HEART = 'M25 42S7 30 7 18a9 9 0 0 1 18-2 9 9 0 0 1 18 2c0 12-18 24-18 24z';

/** The drawn strike of a premium ticket set (50 × 50 design, scales to the cell). */
function Mark({ kind, c }: { kind: MarkKind; c: [string, string] }) {
  const [m, d] = c;
  switch (kind) {
    case 'coin':
      return (
        <G>
          <Circle cx={25} cy={25} r={19} fill={m} opacity={0.92} />
          <Circle cx={25} cy={25} r={15} fill="none" stroke={d} strokeWidth={2} />
          <Path d="M17 30l1.5-9 4 4 2.5-6 2.5 6 4-4 1.5 9z" fill={d} />
        </G>
      );
    case 'star':
      return <Path d={star5(25, 26, 21)} fill={m} opacity={0.9} stroke={d} strokeWidth={1.5} strokeLinejoin="round" />;
    case 'kiss':
      // A lipstick kiss sealed on the number, with two little hearts flying off.
      return (
        <G>
          <Path d="M6 25C10 18 17 12 22 14C23.5 14.6 24.4 15.6 25 16.4C25.6 15.6 26.5 14.6 28 14C33 12 40 18 44 25C36 24 30 23.5 25 25C20 23.5 14 24 6 25Z" fill={m} />
          <Path d="M6 26C14 27 20 26.5 25 27.6C30 26.5 36 27 44 26C41 34 33 38 25 38C17 38 9 34 6 26Z" fill={m} />
          <Path d="M12 24.6C17 23.6 21 23.8 25 25M38 24.6C33 23.6 29 23.8 25 25" stroke={d} strokeWidth={1.1} opacity={0.6} fill="none" />
          <Ellipse cx={18} cy={18.5} rx={3.2} ry={1.3} fill="#fff" opacity={0.45} />
          <Ellipse cx={30} cy={33} rx={4} ry={1.4} fill="#fff" opacity={0.35} />
          <Path d="M41 9.5c-1.6-2.2-4.6-.6-3.2 1.6L41 14l3.2-2.9c1.4-2.2-1.6-3.8-3.2-1.6z" fill="#FF4F7B" />
          <Path d="M8.5 39c-1.1-1.5-3.2-.4-2.2 1.1L8.5 42l2.2-1.9c1-1.5-1.1-2.6-2.2-1.1z" fill="#FFC2D4" />
        </G>
      );
    case 'heart':
      return (
        <G>
          <Path d={HEART} fill={m} opacity={0.88} />
          <Ellipse cx={16} cy={17} rx={3} ry={4.5} fill="#fff" opacity={0.5} />
        </G>
      );
    case 'crown':
      return (
        <G>
          <Path d="M9 34l3-18 8 8 5-12 5 12 8-8 3 18z" fill={m} opacity={0.92} stroke={d} strokeWidth={1.5} strokeLinejoin="round" />
          <Circle cx={25} cy={29} r={2.6} fill={d} />
        </G>
      );
    case 'flame':
      return (
        <G>
          <Path d="M25 6c4 8 12 12 12 22a12 12 0 0 1-24 0c0-6 4-9 5-14 2 4 3 6 5 7 1-5 0-10 2-15z" fill={m} opacity={0.88} />
          <Path d="M25 26c2 3 5 5 5 9a5 5 0 0 1-10 0c0-3 3-5 5-9z" fill={d} />
        </G>
      );
    case 'petal':
      return (
        <G>
          <G fill={m} opacity={0.9}>
            {[0, 60, 120, 180, 240, 300].map((r) => (
              <Ellipse key={r} cx={25} cy={13} rx={5} ry={10} transform={`rotate(${r} 25 25)`} />
            ))}
          </G>
          <Circle cx={25} cy={25} r={5} fill={d} />
        </G>
      );
    case 'snow':
      return (
        <G stroke={m} strokeWidth={3} strokeLinecap="round" fill="none">
          {[0, 60, 120].map((r) => (
            <Line key={r} x1={25} y1={7} x2={25} y2={43} transform={`rotate(${r} 25 25)`} />
          ))}
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <Path key={`v${r}`} d="M21 12l4 4 4-4" strokeWidth={2} transform={`rotate(${r} 25 25)`} />
          ))}
        </G>
      );
    case 'gem':
      return (
        <G>
          <Path d="M12 18l6-8h14l6 8-13 22z" fill={m} opacity={0.9} stroke={d} strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M12 18h26M18 10l7 30 7-30" stroke={d} strokeWidth={1} fill="none" />
          <Path d="M19 12l-3 5h6z" fill="#fff" opacity={0.6} />
        </G>
      );
    case 'sparkle':
      return (
        <G>
          <Path d="M25 4C27 18 32 23 46 25 32 27 27 32 25 46 23 32 18 27 4 25 18 23 23 18 25 4z" fill={m} opacity={0.95} stroke={d} strokeWidth={1} />
          <Circle cx={38} cy={11} r={2.5} fill={m} />
          <Circle cx={12} cy={39} r={2} fill={m} />
        </G>
      );
    case 'butterfly':
      return (
        <G>
          <Path
            d="M25 25C18 8 5 8 7 20s14 8 18 5zM25 25C32 8 45 8 43 20s-14 8-18 5zM25 26c-6 2-15 6-12 13s10-4 12-11zM25 26c6 2 15 6 12 13s-10-4-12-11z"
            fill={m}
            opacity={0.9}
            stroke={d}
            strokeWidth={1}
          />
          <Rect x={23.5} y={14} width={3} height={22} rx={1.5} fill={d} />
        </G>
      );
    case 'rose':
      return (
        <G>
          <Circle cx={25} cy={24} r={15} fill={m} opacity={0.92} />
          <Path d="M25 24c0-4 5-4 5 0s-6 7-10 3-1-11 6-11 11 6 9 11" fill="none" stroke={d} strokeWidth={2} strokeLinecap="round" />
          <Path d="M14 38c4-2 6-4 7-7M36 38c-4-2-6-4-7-7" stroke="#16A34A" strokeWidth={3} strokeLinecap="round" />
        </G>
      );
    case 'diya':
      return (
        <G>
          <Path d="M8 30c4 9 30 9 34 0z" fill={d} opacity={0.95} />
          <Path d="M25 6c4 7 7 10 7 15a7 7 0 0 1-14 0c0-5 3-8 7-15z" fill={m} />
          <Path d="M25 14c2 3 3 5 3 7a3 3 0 0 1-6 0c0-2 1-4 3-7z" fill="#FFF8DB" />
        </G>
      );
    case 'eye':
      return (
        <G>
          <Ellipse cx={25} cy={25} rx={13} ry={18} fill="#16A34A" opacity={0.9} />
          <Ellipse cx={25} cy={26} rx={9} ry={12} fill={d} />
          <Ellipse cx={25} cy={27} rx={5.5} ry={7} fill={m} />
          <Ellipse cx={25} cy={28} rx={2.5} ry={3.5} fill="#0B1020" />
        </G>
      );
    case 'pearl':
      return (
        <G>
          <Circle cx={25} cy={25} r={16} fill={m} />
          <Circle cx={25} cy={25} r={16} fill="none" stroke={d} strokeWidth={1.5} />
          <Ellipse cx={19} cy={18} rx={5} ry={3.5} fill="#fff" opacity={0.85} />
        </G>
      );
    case 'leaf':
      return (
        <G>
          <Path d="M25 4C40 12 42 31 25 46C8 31 10 12 25 4Z" fill={m} opacity={0.94} stroke={d} strokeWidth={1.4} />
          <Path d="M25 7V45M25 19L33 13M25 27L34 21M25 19L17 13M25 27L16 21M25 35L33 30M25 35L17 30" stroke={d} strokeWidth={1.3} fill="none" opacity={0.75} />
        </G>
      );
    case 'gear':
      return (
        <G>
          <Path d="" fill={m} opacity={0.94} stroke={d} strokeWidth={1.2} strokeLinejoin="round" />
          <Circle cx={25} cy={25} r={6.5} fill={d} />
          <Circle cx={25} cy={25} r={3} fill="#fff" opacity={0.6} />
        </G>
      );
    case 'bolt':
      return (
        <G>
          <Path d="M30 3L11 27H22L18 47L39 20H28L33 3Z" fill={d} opacity={0.35} transform="translate(1.5 1.5)" />
          <Path d="M30 3L11 27H22L18 47L39 20H28L33 3Z" fill={m} stroke="#fff" strokeWidth={1.2} strokeLinejoin="round" />
        </G>
      );
    case 'moon':
      return <Path d="M31 8a17 17 0 1 0 11 27A14 14 0 0 1 31 8z" fill={m} opacity={0.94} stroke={d} strokeWidth={1.5} />;
    case 'planet':
      return (
        <G>
          <Circle cx={25} cy={25} r={12} fill={m} />
          <Ellipse cx={25} cy={25} rx={21} ry={6} fill="none" stroke={d} strokeWidth={2.5} transform="rotate(-20 25 25)" />
          <Circle cx={20} cy={20} r={3} fill="#fff" opacity={0.5} />
        </G>
      );
  }
}

export const StrikeMark = memo(function StrikeMark({ kind, colors, size }: { kind: MarkKind; colors: [string, string]; size?: number | string }) {
  return (
    <Svg viewBox="0 0 50 50" width={size ?? '100%'} height={size ?? '100%'}>
      <Mark kind={kind} c={colors} />
    </Svg>
  );
});

