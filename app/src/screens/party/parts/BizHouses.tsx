import React, { memo, useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinear, Path, Rect, Stop, Circle } from 'react-native-svg';

/** One little house: green roof, cream walls, a door — drawn so 4 always fit on one line. */
const House = memo(function House({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <SvgLinear id="hr" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#4ADE80" />
          <Stop offset="1" stopColor="#15803D" />
        </SvgLinear>
        <SvgLinear id="hw" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFBEB" />
          <Stop offset="1" stopColor="#E7D3A8" />
        </SvgLinear>
      </Defs>
      <Rect x="5" y="11" width="14" height="11" rx="1.2" fill="url(#hw)" stroke="#5B3A12" strokeWidth="1.2" />
      <Path d="M2.5 12.5 L12 3.5 L21.5 12.5 Z" fill="url(#hr)" stroke="#14532D" strokeWidth="1.3" strokeLinejoin="round" />
      <Rect x="10" y="15" width="4" height="7" rx="0.8" fill="#92400E" />
      <Path d="M5 8 L12 4.6" stroke="#BBF7D0" strokeWidth="1" strokeLinecap="round" opacity={0.8} />
    </Svg>
  );
});

/** The top level: a gold-crowned tower hotel. */
const Hotel = memo(function Hotel({ size }: { size: number }) {
  return (
    <Svg width={size * 1.15} height={size * 1.15} viewBox="0 0 28 28">
      <Defs>
        <SvgLinear id="tg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF1A8" />
          <Stop offset="0.45" stopColor="#F5B700" />
          <Stop offset="1" stopColor="#92400E" />
        </SvgLinear>
        <SvgLinear id="tb" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F43F5E" />
          <Stop offset="1" stopColor="#7F1D1D" />
        </SvgLinear>
      </Defs>
      {/* tower */}
      <Rect x="7" y="8" width="14" height="18" rx="1.5" fill="url(#tb)" stroke="#FDE68A" strokeWidth="1.2" />
      {/* windows */}
      {[11, 15, 19].map((y) => (
        <React.Fragment key={y}>
          <Rect x="9.5" y={y} width="3" height="2.4" rx="0.5" fill="#FEF3C7" />
          <Rect x="15.5" y={y} width="3" height="2.4" rx="0.5" fill="#FEF3C7" />
        </React.Fragment>
      ))}
      <Rect x="12" y="22" width="4" height="4" rx="0.6" fill="#FDE68A" />
      {/* crown on top */}
      <Path d="M6.5 8.5 L8 3 L11 6 L14 1.8 L17 6 L20 3 L21.5 8.5 Z" fill="url(#tg)" stroke="#78350F" strokeWidth="0.9" strokeLinejoin="round" />
      <Circle cx="14" cy="1.9" r="1.1" fill="#FFF7D6" />
    </Svg>
  );
});

/**
 * Houses on a bought place: 1–4 houses in a row (always one line), or the hotel at level 5.
 * Pops in when the level goes up, shrinks when it goes down.
 */
export const BizHouses = memo(function BizHouses({ level, length, thick }: { level: number; length: number; thick: number }) {
  const s = Math.max(6, Math.min(thick * 0.86, (length - 4) / (level >= 5 ? 1.3 : Math.max(1, level) * 1.08)));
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
  return (
    <Animated.View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: s * 0.06, transform: [{ scale: pop }] }}>
      {level >= 5 ? <Hotel size={s} /> : Array.from({ length: level }, (_, k) => <House key={k} size={s} />)}
    </Animated.View>
  );
});

export const HouseIcon = House;
export const HotelIcon = Hotel;
