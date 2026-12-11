import React, { useRef } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

let seq = 0;

/**
 * Aurex (AX) — the store currency (owner, 2026-12-12; "gold of the king", 1 AX = ₹1, never rupees in
 * the Store): a cut gold gem lit from the top-left, with a small crown set on its table and a sparkle.
 */
export function AurexIcon({ size = 16 }: { size?: number }) {
  const id = useRef(`aurex${++seq}`).current;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <SvgGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF7CC" />
            <Stop offset="0.5" stopColor="#F5C542" />
            <Stop offset="1" stopColor="#C8901A" />
          </SvgGradient>
          <SvgGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#E9A400" />
            <Stop offset="1" stopColor="#7A4A00" />
          </SvgGradient>
        </Defs>
        {/* gem body */}
        <Path d="M14 40 L30 20 H70 L86 40 L50 92 Z" fill={`url(#${id}b)`} stroke="#5A3400" strokeWidth={3} strokeLinejoin="round" />
        <Path d="M14 40 L30 20 H70 L86 40 Z" fill={`url(#${id}t)`} />
        <Path d="M14 40 H86" stroke="#FFF7CC" strokeOpacity={0.8} strokeWidth={2} />
        <Path d="M38 40 L50 92 L62 40" fill="#FFFFFF" fillOpacity={0.18} />
        <Path d="M14 40 L50 92 M86 40 L50 92" stroke="#5A3400" strokeOpacity={0.35} strokeWidth={1.5} />
        {/* the king's crown on the table */}
        <Path d="M36 36 L34 22 L43 29 L50 18 L57 29 L66 22 L64 36 Z" fill="#B91C1C" stroke="#5A3400" strokeWidth={2} strokeLinejoin="round" />
        <Path d="M36 36 H64" stroke="#FFF7CC" strokeWidth={2.5} />
        {/* sparkle */}
        <Path d="M78 8 L80 14 L86 16 L80 18 L78 24 L76 18 L70 16 L76 14 Z" fill="#FFFFFF" />
      </Svg>
    </View>
  );
}
