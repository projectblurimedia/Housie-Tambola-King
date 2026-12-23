import React, { memo, useRef } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';

let seq = 0;

/** A Home Run token: a flat glossy coin in the player's colour with a gold rim, centred in its square. */
export const LudoCoin = memo(function LudoCoin({ color, dark, size, glow, sym, rim }: { color: string; dark: string; size: number; glow?: boolean; sym?: number; rim?: string }) {
  const id = useRef(`lc${++seq}`).current;
  // Ultra packs (approved boards, owner 2026-12-23): a metal-rimmed coin in the player's colour with a
  // fine dotted ring and the pack symbol in gold in the middle, exactly like the approved Home Run board.
  if (sym != null) {
    const r1 = rim ?? '#D4A017';
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox="0 0 40 40" style={{ position: 'absolute' }}>
          <Defs>
            <RadialGradient id={`${id}f`} cx="40%" cy="34%" r="70%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
              <Stop offset="0.35" stopColor={color} />
              <Stop offset="1" stopColor={dark} />
            </RadialGradient>
            <LinearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFF4C2" />
              <Stop offset="0.4" stopColor={r1} />
              <Stop offset="0.7" stopColor="#FFE9A0" />
              <Stop offset="1" stopColor="#7A4E00" />
            </LinearGradient>
          </Defs>
          {glow ? <Circle cx={20} cy={20} r={19.6} fill="#FDE047" opacity={0.35} /> : null}
          <Circle cx={20.6} cy={21.8} r={17} fill="#000" opacity={0.4} />
          <Circle cx={20} cy={20} r={17} fill={`url(#${id}g)`} />
          <Circle cx={20} cy={20} r={14.2} fill={`url(#${id}f)`} stroke="#5A3A00" strokeWidth={0.6} />
          <Circle cx={20} cy={20} r={11.2} fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={0.7} strokeDasharray="1.2 1.4" />
          <Circle cx={15.5} cy={13.5} r={3} fill="#FFFFFF" opacity={0.4} />
        </Svg>
        <Image source={sym} tintColor="#5A3A00" resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', width: size * 0.42, height: size * 0.42, opacity: 0.55, transform: [{ translateY: size * 0.02 }] }} />
        <Image source={sym} tintColor="#F7C948" resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', width: size * 0.4, height: size * 0.4 }} />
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
