import React from 'react';
import Svg, { ClipPath, Defs, G, Image as SvgImage, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { DRAW_LOOKS, glitterPath, paperDeco } from './drawLooks';

// A little drawing (house, sun, flower) in canvas units 0–1000, drawn in the look's brush.
const DOODLE: { p: number[]; w: number; ink?: string }[] = [
  { p: [180, 560, 180, 820, 560, 820, 560, 560, 370, 380, 180, 560, 560, 560], w: 26 },
  { p: [320, 820, 320, 680, 420, 680, 420, 820], w: 22 },
  { p: [700, 300, 760, 240, 840, 240, 880, 300, 860, 380, 780, 410, 710, 370, 700, 300], w: 24, ink: 'b' },
  { p: [690, 820, 690, 640, 650, 600, 690, 560, 730, 600, 690, 640], w: 20, ink: 'c' },
];
const pathOf = (p: number[], k: number) => {
  let d = `M${(p[0] * k).toFixed(1)} ${(p[1] * k).toFixed(1)}`;
  for (let i = 2; i + 1 < p.length; i += 2) d += `L${(p[i] * k).toFixed(1)} ${(p[i + 1] * k).toFixed(1)}`;
  return d;
};

/** A canvas look as a small picture: its paper, pattern and a doodle in its brush (picker / Store). */
export const DrawLookThumb = React.memo(function DrawLookThumb({ index, size = 78, svgRef }: { index: number; size?: number; svgRef?: React.Ref<Svg> }) {
  const look = DRAW_LOOKS[index] ?? DRAW_LOOKS[0];
  const k = size / 1000;
  const id = `dl${index}_${size}`;
  const inks: Record<string, string> = { a: look.grad ? `url(#${id}i)` : look.ink, b: '#F59E0B', c: '#EC4899' };
  return (
    <Svg ref={svgRef} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Defs>
        <RadialGradient id={`${id}p`} cx="30%" cy="30%" r="85%">
          <Stop offset="0" stopColor={look.paper[0]} />
          <Stop offset="1" stopColor={look.paper[look.paper.length - 1]} />
        </RadialGradient>
        {look.grad ? (
          <LinearGradient id={`${id}i`} x1={0} y1={0} x2={size} y2={size} gradientUnits="userSpaceOnUse">
            {look.grad.map((c, i) => (
              <Stop key={i} offset={i / (look.grad!.length - 1)} stopColor={c} />
            ))}
          </LinearGradient>
        ) : null}
        <ClipPath id={`${id}c`}>
          <Rect x={0} y={0} width={size} height={size} rx={size * 0.08} />
        </ClipPath>
      </Defs>
      {look.pic != null ? (
        <SvgImage href={look.pic} x={0} y={0} width={size} height={size} preserveAspectRatio="none" clipPath={`url(#${id}c)`} />
      ) : (
        <Rect x={0} y={0} width={size} height={size} rx={size * 0.08} fill={`url(#${id}p)`} />
      )}
      {look.deco ? <Path d={paperDeco(look, size)} {...(look.deco === 'grid' ? { stroke: look.decoColor, strokeWidth: 0.5, strokeOpacity: 0.5, fill: 'none' } : { fill: look.decoColor, fillOpacity: look.deco === 'dust' ? 0.15 : 0.75 })} /> : null}
      {DOODLE.map((s, i) => {
        const d = pathOf(s.p, k);
        const w = Math.max(1, s.w * k);
        const col = s.ink ? (look.key === 'plain' ? inks[s.ink] : look.ink) : inks.a;
        return (
          <G key={i}>
            {look.glow ? <Path d={d} stroke={col} strokeWidth={w * 2.6} strokeOpacity={0.3} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
            <Path d={d} stroke={col} strokeWidth={w} strokeOpacity={look.opacity ?? 1} strokeDasharray={look.chalk ? [w * 1.7, w * 0.55] : undefined} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {look.glitter ? <Path d={glitterPath(s.p, k, Math.max(0.6, w * 0.22))} fill={look.glitter} /> : null}
          </G>
        );
      })}
    </Svg>
  );
});
