import React from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

/** The ₹ sign drawn as strokes in a 10 × 10 box (no font needed). */
const RUPEE = 'M2.2 1.6H8 M2.2 4.1H8 M3.2 1.6C7 1.6 7 6.2 3.2 6.2H2.6L7.4 9.6';

/**
 * Money (owner, 2026-12-03: "the amount icon still not good — make it real money"): a bundle of
 * banknotes with its paper band, and a gold ₹ coin in front.
 */
export function RupeeNote({ size = 26 }: { size?: number }) {
  return (
    <Svg width={size * 1.3} height={size} viewBox="0 0 52 40">
      <Defs>
        <LinearGradient id="rnNote" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#A7F3D0" />
          <Stop offset="0.5" stopColor="#34D399" />
          <Stop offset="1" stopColor="#047857" />
        </LinearGradient>
        <LinearGradient id="rnEdge" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#6EE7B7" />
          <Stop offset="1" stopColor="#065F46" />
        </LinearGradient>
        <LinearGradient id="rnBand" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FDE68A" />
          <Stop offset="0.5" stopColor="#FFFBEB" />
          <Stop offset="1" stopColor="#F59E0B" />
        </LinearGradient>
        <RadialGradient id="rnCoin" cx="0.35" cy="0.3" r="0.8">
          <Stop offset="0" stopColor="#FFF7C2" />
          <Stop offset="0.45" stopColor="#FBBF24" />
          <Stop offset="1" stopColor="#B45309" />
        </RadialGradient>
      </Defs>
      {/* the bundle: note edges stacked under the top note */}
      <Rect x={3} y={13} width={38} height={21} rx={3} fill="url(#rnEdge)" />
      <Rect x={3} y={10.5} width={38} height={21} rx={3} fill="#10B981" stroke="#064E3B" strokeWidth={0.8} />
      <Rect x={3} y={8} width={38} height={21} rx={3} fill="url(#rnNote)" stroke="#064E3B" strokeWidth={1.1} />
      {/* note print: inner frame, watermark, corner numbers */}
      <Rect x={6} y={11} width={32} height={15} rx={1.8} fill="none" stroke="#ECFDF5" strokeWidth={0.9} strokeOpacity={0.85} />
      <Circle cx={11.5} cy={18.5} r={3.6} fill="#ECFDF5" fillOpacity={0.45} stroke="#ECFDF5" strokeWidth={0.6} />
      <Path d="M29 14h6M29 23h6" stroke="#ECFDF5" strokeWidth={1.1} strokeLinecap="round" strokeOpacity={0.8} />
      {/* the paper band round the bundle */}
      <Rect x={18} y={7} width={7.5} height={27.5} rx={1.2} fill="url(#rnBand)" stroke="#B45309" strokeWidth={0.8} />
      {/* gold ₹ coin in front */}
      <Circle cx={38} cy={27} r={11} fill="#92400E" />
      <Circle cx={38} cy={26} r={11} fill="url(#rnCoin)" stroke="#92400E" strokeWidth={1.1} />
      <Circle cx={38} cy={26} r={8} fill="none" stroke="#FFFBEB" strokeWidth={0.8} strokeOpacity={0.7} />
      <G transform="translate(33.2 21.2) scale(0.96)">
        <Path d={RUPEE} fill="none" stroke="#78350F" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
      </G>
    </Svg>
  );
}
