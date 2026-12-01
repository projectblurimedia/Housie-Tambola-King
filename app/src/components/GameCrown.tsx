import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Polygon, Rect, Stop } from 'react-native-svg';

/**
 * The app's crown — the same drawing as the game logo's crown (five points, red / cyan jewels,
 * green centre gem, gold gradient, dark outline). Used on the Profile card (owner, 2026-12-01).
 */
export function GameCrown({ width = 54 }: { width?: number }) {
  const h = width * 0.62;
  const W = 100;
  const H = 62;
  const pts = [[0, 1], [0.04, 0.25], [0.27, 0.6], [0.5, 0], [0.73, 0.6], [0.96, 0.25], [1, 1]].map(([x, y]) => `${4 + x * W * 0.92},${8 + y * H * 0.82}`).join(' ');
  return (
    <Svg width={width} height={h + width * 0.16} viewBox={`0 0 ${W} ${H + 16}`}>
      <Defs>
        <LinearGradient id="gcGold" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFF6C2" />
          <Stop offset="0.5" stopColor="#F5C542" />
          <Stop offset="1" stopColor="#B8860B" />
        </LinearGradient>
      </Defs>
      <Polygon points={pts} fill="url(#gcGold)" stroke="#5B3A00" strokeWidth={5} strokeLinejoin="round" />
      <Rect x={2} y={56} width={96} height={17} rx={5} fill="url(#gcGold)" stroke="#5B3A00" strokeWidth={4.5} />
      <Circle cx={7.7} cy={20.7} r={7} fill="#EF4444" stroke="#5B3A00" strokeWidth={2.6} />
      <Circle cx={50} cy={8} r={7} fill="#22D3EE" stroke="#5B3A00" strokeWidth={2.6} />
      <Circle cx={92.3} cy={20.7} r={7} fill="#EF4444" stroke="#5B3A00" strokeWidth={2.6} />
      <Circle cx={50} cy={64.5} r={5.5} fill="#22C55E" stroke="#5B3A00" strokeWidth={2.2} />
    </Svg>
  );
}
