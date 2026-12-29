import React, { memo, useEffect, useRef } from 'react';
import { Animated, Text } from 'react-native';
import { fonts } from '@/theme';
import Svg, { Defs, LinearGradient as SvgLinear, Path, Rect, Stop, Circle } from 'react-native-svg';

/** A premium house: polished gold roof, ivory walls with glowing windows, a garnet door. */
const House = memo(function House({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <SvgLinear id="hr" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF4B8" />
          <Stop offset="0.45" stopColor="#F5B700" />
          <Stop offset="1" stopColor="#8A5A00" />
        </SvgLinear>
        <SvgLinear id="hw" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#E9DCC0" />
        </SvgLinear>
        <SvgLinear id="hd" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#E11D48" />
          <Stop offset="1" stopColor="#7F1D1D" />
        </SvgLinear>
      </Defs>
      <Rect x="16.2" y="4.5" width="2.6" height="5" rx="0.5" fill="url(#hr)" stroke="#6B4400" strokeWidth="0.7" />
      <Rect x="4.8" y="11" width="14.4" height="11" rx="1" fill="url(#hw)" stroke="#6B4400" strokeWidth="1" />
      <Path d="M2 12.8 L12 3.2 L22 12.8 Z" fill="url(#hr)" stroke="#6B4400" strokeWidth="1.1" strokeLinejoin="round" />
      <Path d="M5.5 10 L12 4.6" stroke="#FFFBEA" strokeWidth="1" strokeLinecap="round" opacity={0.9} />
      <Rect x="6.8" y="13.4" width="3" height="3" rx="0.5" fill="#FDE68A" stroke="#B45309" strokeWidth="0.5" />
      <Rect x="14.2" y="13.4" width="3" height="3" rx="0.5" fill="#FDE68A" stroke="#B45309" strokeWidth="0.5" />
      <Path d="M10.2 22 L10.2 16.6 Q12 15 13.8 16.6 L13.8 22 Z" fill="url(#hd)" stroke="#6B4400" strokeWidth="0.6" />
      <Circle cx="13" cy="19.3" r="0.45" fill="#FDE68A" />
    </Svg>
  );
});

/** The top level: a royal palace with a gold dome and a jewel. */
const Hotel = memo(function Hotel({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Defs>
        <SvgLinear id="tg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF4B8" />
          <Stop offset="0.45" stopColor="#F5B700" />
          <Stop offset="1" stopColor="#8A5A00" />
        </SvgLinear>
        <SvgLinear id="tb" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#7C3AED" />
          <Stop offset="1" stopColor="#2E1065" />
        </SvgLinear>
      </Defs>
      <Rect x="3" y="13" width="22" height="13" rx="1.2" fill="url(#tb)" stroke="#FDE68A" strokeWidth="1.1" />
      <Path d="M8 13 Q8 5.5 14 4 Q20 5.5 20 13 Z" fill="url(#tg)" stroke="#6B4400" strokeWidth="0.9" />
      <Path d="M14 4 L14 1.2" stroke="#F5B700" strokeWidth="1.2" strokeLinecap="round" />
      <Circle cx="14" cy="1.4" r="1.2" fill="#F43F5E" stroke="#FDE68A" strokeWidth="0.5" />
      <Path d="M10.2 9.5 Q11 6.5 14 5.6" stroke="#FFFBEA" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity={0.9} />
      {[6, 11.5, 17, 22].map((x) => (
        <Path key={x} d={`M${x - 1.4} 22 L${x - 1.4} 17.6 Q${x} 16 ${x + 1.4} 17.6 L${x + 1.4} 22 Z`} fill="#FDE68A" />
      ))}
      <Rect x="3" y="24" width="22" height="2" fill="url(#tg)" />
    </Svg>
  );
});

/**
 * Houses on a bought place (owner, 2026-12-29): one premium house with "×N" for 1–4 houses, the palace
 * with "MAX" at level 5, so it never runs onto a second line. Pops in when the level goes up.
 */
export const BizHouses = memo(function BizHouses({ level, length, thick }: { level: number; length: number; thick: number }) {
  const s = Math.max(6, Math.min(thick * 0.9, (length - 3) / (level >= 5 ? 2.6 : 2.0)));
  const pop = useRef(new Animated.Value(1)).current;
  const prev = useRef(level);
  useEffect(() => {
    if (prev.current === level) return;
    const up = level > prev.current;
    prev.current = level;
    pop.setValue(up ? 0.2 : 1.35);
    Animated.spring(pop, { toValue: 1, friction: up ? 4 : 6, tension: 140, useNativeDriver: true }).start();
  }, [level, pop]);
  if (level <= 0) return null;
  const max = level >= 5;
  return (
    <Animated.View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: s * 0.08, transform: [{ scale: pop }] }}>
      {max ? <Hotel size={s} /> : <House size={s} />}
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={{ fontFamily: fonts.bold, fontSize: s * (max ? 0.62 : 0.78), lineHeight: s * 1.0, color: max ? '#FDE68A' : '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.75)', textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 }, includeFontPadding: false }}
      >
        {max ? 'MAX' : `×${level}`}
      </Text>
    </Animated.View>
  );
});

export const HouseIcon = House;
export const HotelIcon = Hotel;
