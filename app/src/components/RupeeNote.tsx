import React from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

/**
 * A rupee banknote (owner, 2026-12-03: the ₹ Amount tiles get a real money icon): two notes fanned,
 * the front one green with a pale border, a watermark circle and a bold ₹.
 */
export function RupeeNote({ size = 26 }: { size?: number }) {
  const w = size * 1.35;
  return (
    <Svg width={w} height={size} viewBox="0 0 54 40">
      <Defs>
        <LinearGradient id="rnFront" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#4ADE80" />
          <Stop offset="0.55" stopColor="#16A34A" />
          <Stop offset="1" stopColor="#14532D" />
        </LinearGradient>
        <LinearGradient id="rnBack" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#BBF7D0" />
          <Stop offset="1" stopColor="#15803D" />
        </LinearGradient>
      </Defs>
      {/* the note behind, turned a little */}
      <G rotation={-12} origin="27, 20">
        <Rect x={6} y={6} width={42} height={24} rx={3.5} fill="url(#rnBack)" stroke="#14532D" strokeWidth={1.2} />
      </G>
      {/* the front note */}
      <Rect x={5} y={11} width={44} height={25} rx={3.5} fill="url(#rnFront)" stroke="#052E16" strokeWidth={1.4} />
      <Rect x={8} y={14} width={38} height={19} rx={2} fill="none" stroke="#DCFCE7" strokeWidth={1} strokeOpacity={0.85} />
      <Circle cx={39} cy={23.5} r={5} fill="#DCFCE7" fillOpacity={0.35} />
      <Path d="M11 17h6M11 30h6" stroke="#DCFCE7" strokeWidth={1.2} strokeLinecap="round" strokeOpacity={0.8} />
      <SvgText x={25} y={29.5} fontSize={15} fontWeight="bold" fill="#FFFFFF" stroke="#052E16" strokeWidth={0.6} textAnchor="middle">
        ₹
      </SvgText>
    </Svg>
  );
}
