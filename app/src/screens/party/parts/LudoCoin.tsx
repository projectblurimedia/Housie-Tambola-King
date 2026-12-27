import React, { memo, useRef } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop, Path, Ellipse } from 'react-native-svg';

let seq = 0;

/** A Home Run token: a flat glossy coin in the player's colour with a gold rim, centred in its square. */
export const LudoCoin = memo(function LudoCoin({ color, dark, size, glow, sym, rim, pic, picSide }: { color: string; dark: string; size: number; glow?: boolean; sym?: number; rim?: string; pic?: number; picSide?: number }) {
  const id = useRef(`lc${++seq}`).current;
  // Ultra packs: the approved piece itself (a picture rendered from the approved design, shadow included),
  // centred on the square.
  if (pic != null) {
    const side = picSide ?? size * 1.3;
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {glow ? <View style={{ position: 'absolute', width: size * 1.05, height: size * 1.05, borderRadius: size, backgroundColor: '#FDE047', opacity: 0.32 }} /> : null}
        <Image source={pic} resizeMode="contain" resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', width: side, height: side }} />
      </View>
    );
  }
  // Ultra packs (approved boards, owner 2026-12-23): a metal-rimmed coin in the player's colour with a
  // fine dotted ring and the pack symbol in gold in the middle, exactly like the approved Home Run board.
  if (sym != null) {
    const r1 = rim ?? '#D4A017';
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox="0 0 40 40" style={{ position: 'absolute' }}>
          <Defs>
            <RadialGradient id={`${id}f`} cx="40%" cy="34%" r="70%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.4} />
              <Stop offset="0.3" stopColor={color} />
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
          <Circle cx={20.8} cy={22} r={17.2} fill="#000" opacity={0.45} />
          {/* polished rim, a dark groove, then the domed colour face */}
          <Circle cx={20} cy={20} r={17.4} fill={`url(#${id}g)`} stroke="#4A2E00" strokeWidth={0.5} />
          <Circle cx={20} cy={20} r={14.9} fill="#2A1A00" opacity={0.7} />
          <Circle cx={20} cy={20} r={14.2} fill={`url(#${id}f)`} />
          <Path d="M8.2 17.5 A12 12 0 0 1 28.5 9.6" fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={1} strokeLinecap="round" />
          <Circle cx={20} cy={20} r={11.6} fill="none" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={0.75} strokeDasharray="1.1 1.3" />
          <Ellipse cx={15} cy={12.6} rx={4.2} ry={2.2} fill="#FFFFFF" opacity={0.38} transform="rotate(-28 15 12.6)" />
        </Svg>
        {/* the pack symbol in gold with a dark edge, as on the approved coins */}
        <Image source={sym} tintColor="#3A2200" resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', width: size * 0.52, height: size * 0.52, opacity: 0.8, transform: [{ translateY: size * 0.015 }] }} />
        <Image source={sym} tintColor="#FFD54A" resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', width: size * 0.46, height: size * 0.46 }} />
        <Image source={sym} tintColor="#FFF6C8" resizeMode="contain" resizeMethod="scale" style={{ position: 'absolute', width: size * 0.46, height: size * 0.46, opacity: 0.35, transform: [{ translateX: -size * 0.012 }, { translateY: -size * 0.015 }, { scale: 0.8 }] }} />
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
        <Circle cx={20.8} cy={22} r={17.4} fill="#000" opacity={0.4} />
        {/* polished gold rim with a fine dark edge, a dark groove, the domed colour face (owner, 2026-12-27) */}
        <Circle cx={20} cy={20} r={17.6} fill={`url(#${id}g)`} stroke="#5A3A00" strokeWidth={0.7} />
        <Circle cx={20} cy={20} r={15.1} fill="#2A1A00" opacity={0.75} />
        <Circle cx={20} cy={20} r={14.3} fill={`url(#${id}f)`} stroke={dark} strokeWidth={0.6} />
        <Path d="M8.2 17.5 A12 12 0 0 1 28.5 9.6" fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.1} strokeLinecap="round" />
        <Circle cx={20} cy={20} r={11.4} fill="none" stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={0.8} strokeDasharray="1.1 1.3" />
        <Circle cx={20} cy={20} r={5.2} fill={`url(#${id}g)`} stroke="#5A3A00" strokeWidth={0.5} />
        <Circle cx={18.6} cy={18.6} r={1.6} fill="#FFFFFF" opacity={0.7} />
        <Ellipse cx={15} cy={12.6} rx={4.2} ry={2.2} fill="#FFFFFF" opacity={0.45} transform="rotate(-28 15 12.6)" />
      </Svg>
    </View>
  );
});
