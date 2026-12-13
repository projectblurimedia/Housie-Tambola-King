import React from 'react';
import Svg, { Defs, G, LinearGradient, Path, Polygon, RadialGradient, Stop, Circle, Ellipse } from 'react-native-svg';
import { CrownArt } from '@/components/Wordmark';

/**
 * Store icon (owner, 2026-12-13: the round icon badges did not feel premium): a brilliant-cut
 * diamond drawn facet by facet — table, crown and pavilion facets in icy white / blue, a gold
 * girdle line, a sparkle on the table. 40 × 40 box.
 */
export function DiamondArt({ size = 40, id = 'dm' }: { size?: number; id?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={`${id}-glow`} cx="50%" cy="48%" r="50%">
          <Stop offset="0" stopColor="#BAE6FD" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#BAE6FD" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={`${id}-a`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#BAE6FD" />
        </LinearGradient>
        <LinearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#7DD3FC" />
          <Stop offset="1" stopColor="#1E3A8A" />
        </LinearGradient>
        <LinearGradient id={`${id}-c`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#E0F2FE" />
          <Stop offset="1" stopColor="#38BDF8" />
        </LinearGradient>
        <LinearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFF1A8" />
          <Stop offset="0.5" stopColor="#F5B700" />
          <Stop offset="1" stopColor="#B87400" />
        </LinearGradient>
      </Defs>
      <Circle cx={20} cy={19} r={19} fill={`url(#${id}-glow)`} />
      <Ellipse cx={20} cy={36.5} rx={9} ry={1.6} fill="#000" opacity={0.3} />
      {/* crown (top) facets */}
      <Polygon points="13,8 27,8 33,15 7,15" fill={`url(#${id}-a)`} />
      <Polygon points="13,8 7,15 15,15" fill="#E0F2FE" />
      <Polygon points="27,8 33,15 25,15" fill="#7DD3FC" />
      <Polygon points="13,8 20,15 15,15" fill="#FFFFFF" opacity={0.85} />
      <Polygon points="27,8 20,15 25,15" fill="#BAE6FD" />
      {/* pavilion (bottom) facets */}
      <Polygon points="7,15 20,35 15,15" fill={`url(#${id}-c)`} />
      <Polygon points="15,15 20,35 20,15" fill="#7DD3FC" />
      <Polygon points="20,15 20,35 25,15" fill={`url(#${id}-b)`} />
      <Polygon points="25,15 20,35 33,15" fill="#1D4ED8" />
      {/* gold girdle + outline */}
      <Path d="M7 15 H33" stroke={`url(#${id}-g)`} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M13 8 H27 L33 15 L20 35 L7 15 Z" fill="none" stroke={`url(#${id}-g)`} strokeWidth={1.1} strokeLinejoin="round" />
      {/* sparkle */}
      <G transform="translate(15 10.5)">
        <Path d="M0 -3.2 L0.7 -0.7 L3.2 0 L0.7 0.7 L0 3.2 L-0.7 0.7 L-3.2 0 L-0.7 -0.7 Z" fill="#FFFFFF" />
      </G>
    </Svg>
  );
}

/** Premium icon: the app's own shiny crown (the opening scene's), in a 40 px box with a soft gold glow. */
export function CrownIcon({ size = 40, id = 'pc' }: { size?: number; id?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <RadialGradient id={`${id}-glow`} cx="50%" cy="55%" r="50%">
          <Stop offset="0" stopColor="#FDE68A" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#FDE68A" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={60} cy={62} r={58} fill={`url(#${id}-glow)`} />
      <G transform="translate(0 14)">
        <CrownArt id={`${id}-cr`} />
      </G>
    </Svg>
  );
}
