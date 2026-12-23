import React, { memo, useRef } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';

let seq = 0;

/** A Home Run token: a flat glossy coin in the player's colour with a gold rim, centred in its square. */
export const LudoCoin = memo(function LudoCoin({ color, dark, size, glow, sym }: { color: string; dark: string; size: number; glow?: boolean; sym?: number }) {
  const id = useRef(`lc${++seq}`).current;
  // Ultra packs (approved boards): the coin IS the pack symbol (lips, heart, crown …) in the player's
  // colour with a white outline and a gloss, like the approved Home Run board.
  if (sym != null) {
    const s2 = size * 1.08;
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {glow ? <View style={{ position: 'absolute', width: size * 1.1, height: size * 1.1, borderRadius: size, backgroundColor: 'rgba(253,224,71,0.35)' }} /> : null}
        <Image source={sym} tintColor="#000000" resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', width: s2, height: s2, opacity: 0.35, transform: [{ translateY: size * 0.06 }] }} />
        <Image source={sym} tintColor="#FFFFFF" resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', width: s2, height: s2 }} />
        <Image source={sym} tintColor={color} resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', width: s2 * 0.84, height: s2 * 0.84 }} />
        <Image source={sym} resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', width: s2 * 0.84, height: s2 * 0.84, opacity: 0.28 }} />
        <View style={{ position: 'absolute', left: size * 0.3, top: size * 0.3, width: size * 0.18, height: size * 0.1, borderRadius: size, backgroundColor: 'rgba(255,255,255,0.75)', transform: [{ rotate: '-20deg' }] }} />
      </View>
    );
  }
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
