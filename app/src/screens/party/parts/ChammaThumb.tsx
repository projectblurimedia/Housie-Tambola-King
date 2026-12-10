import React from 'react';
import Svg, { Defs, G, Line, LinearGradient as SvgGradient, Rect, Stop } from 'react-native-svg';
import { CHAMMA_LOOKS } from './chammaLooks';

/** A small Ashta Chamma board in the given look (squares, safe squares with crosses, home glow). */
export const ChammaLookThumb = React.memo(function ChammaLookThumb({ index, size = 78, svgRef }: { index: number; size?: number; /** For saving the drawing as a picture. */ svgRef?: React.Ref<Svg> }) {
  const l = CHAMMA_LOOKS[index];
  const cell = size / 5;
  const safe = new Set([2, 10, 14, 22, 12, 6, 8, 16, 18]);
  return (
    <Svg ref={svgRef} width={size} height={size}>
      <Defs>
        <SvgGradient id={`s${index}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={l.sq[0]} />
          <Stop offset="1" stopColor={l.sq[1]} />
        </SvgGradient>
        <SvgGradient id={`f${index}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={l.safe[0]} />
          <Stop offset="1" stopColor={l.safe[1]} />
        </SvgGradient>
      </Defs>
      <Rect x={0} y={0} width={size} height={size} rx={6} fill={l.bg} stroke={l.border} strokeWidth={1.5} />
      {Array.from({ length: 25 }, (_, i) => {
        const x = (i % 5) * cell;
        const y = Math.floor(i / 5) * cell;
        const isSafe = safe.has(i);
        return (
          <G key={i}>
            <Rect x={x + 1.5} y={y + 1.5} width={cell - 3} height={cell - 3} rx={2} fill={i === 12 ? l.home[0] : isSafe ? `url(#f${index})` : `url(#s${index})`} />
            {isSafe && i !== 12 ? (
              <G>
                <Line x1={x + 3} y1={y + 3} x2={x + cell - 3} y2={y + cell - 3} stroke={l.x} strokeWidth={1.1} />
                <Line x1={x + cell - 3} y1={y + 3} x2={x + 3} y2={y + cell - 3} stroke={l.x} strokeWidth={1.1} />
              </G>
            ) : null}
          </G>
        );
      })}
    </Svg>
  );
});
