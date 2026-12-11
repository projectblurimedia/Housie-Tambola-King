import React, { useRef } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

let seq = 0;

/**
 * The store currency (owner, 2026-12-11: prices in gems, 1 gem = ₹1, never rupees in the Store):
 * a cut gem — table, crown facets and pavilion, lit from the top-left with a white sparkle.
 */
export function GemIcon({ size = 16 }: { size?: number }) {
  const id = useRef(`gem${++seq}`).current;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <SvgGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#E0F2FE" />
            <Stop offset="0.45" stopColor="#38BDF8" />
            <Stop offset="1" stopColor="#7C3AED" />
          </SvgGradient>
          <SvgGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0EA5E9" />
            <Stop offset="1" stopColor="#4C1D95" />
          </SvgGradient>
        </Defs>
        {/* body */}
        <Path d="M18 36 L32 16 H68 L82 36 L50 88 Z" fill={`url(#${id}b)`} stroke="#1E1B4B" strokeWidth={3} strokeLinejoin="round" />
        {/* crown (top facets) */}
        <Path d="M18 36 L32 16 H68 L82 36 Z" fill={`url(#${id}a)`} />
        <Path d="M32 16 L40 36 L50 16 L60 36 L68 16" fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={2} strokeLinejoin="round" />
        <Path d="M18 36 H82" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={2} />
        {/* pavilion facets */}
        <Path d="M40 36 L50 88 L60 36" fill="#FFFFFF" fillOpacity={0.16} />
        <Path d="M18 36 L50 88 M82 36 L50 88" stroke="#1E1B4B" strokeOpacity={0.35} strokeWidth={1.5} />
        {/* sparkle */}
        <Path d="M30 22 L32 28 L38 30 L32 32 L30 38 L28 32 L22 30 L28 28 Z" fill="#FFFFFF" />
      </Svg>
    </View>
  );
}
