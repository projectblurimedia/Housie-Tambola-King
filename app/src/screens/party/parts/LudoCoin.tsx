import React, { memo, useRef } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';

let seq = 0;

/** A Home Run token: a flat glossy coin in the player's colour with a gold rim, centred in its square. */
export const LudoCoin = memo(function LudoCoin({ color, dark, size, glow }: { color: string; dark: string; size: number; glow?: boolean }) {
  const id = useRef(`lc${++seq}`).current;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Defs>
          <RadialGradient id={`${id}f`} cx="38%" cy="32%" r="72%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
            <Stop offset="0.3" stopColor={color} />
            <Stop offset="1" stopColor={dark} />
          </RadialGradient>
          <LinearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF1A8" />
            <Stop offset="0.45" stopColor="#D4A017" />
            <Stop offset="0.7" stopColor="#FFE27A" />
            <Stop offset="1" stopColor="#8A5A00" />
          </LinearGradient>
        </Defs>
        {glow ? <Circle cx={20} cy={20} r={19.6} fill="#FDE047" opacity={0.35} /> : null}
        <Circle cx={20.6} cy={21.4} r={16.5} fill="#000" opacity={0.35} />
        <Circle cx={20} cy={20} r={16.5} fill={`url(#${id}g)`} />
        <Circle cx={20} cy={20} r={13.6} fill={`url(#${id}f)`} />
        <Circle cx={20} cy={20} r={9} fill="none" stroke={`url(#${id}g)`} strokeWidth={1.4} />
        <Circle cx={20} cy={20} r={4} fill={`url(#${id}g)`} />
        <Circle cx={15} cy={13.5} r={3.4} fill="#FFFFFF" opacity={0.55} />
      </Svg>
    </View>
  );
});
