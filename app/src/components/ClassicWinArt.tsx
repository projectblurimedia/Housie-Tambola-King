import React, { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient as SvgLinear, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

/**
 * The free "Classic" winner celebration picture: a gold-framed card with a glowing gold trophy,
 * soft light rays, sparkles and a WINNER plate (owner, 2027-01-01: the plain trophy tile looked bare).
 * Drawn in a 100 × 115 box and scaled, so it stays sharp at any size.
 */
function ClassicWinArtBase({ w, h, play }: { w: number; h: number; play?: boolean }) {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const a2 = a + Math.PI / 32;
    const r = 90;
    return `M50 46 L${50 + Math.cos(a) * r} ${46 + Math.sin(a) * r} L${50 + Math.cos(a2) * r} ${46 + Math.sin(a2) * r}Z`;
  });
  const sparks: [number, number, number][] = [
    [18, 22, 2.2], [82, 26, 2.6], [14, 64, 1.6], [86, 66, 2], [30, 12, 1.4], [72, 10, 1.5], [24, 86, 1.3], [78, 88, 1.4],
  ];
  return (
    <View style={{ width: w, height: h, borderRadius: Math.max(10, w * 0.09), overflow: 'hidden' }}>
      <Svg width={w} height={h} viewBox="0 0 100 115" preserveAspectRatio="none">
        <Defs>
          <SvgLinear id="cwFrame" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF1A8" />
            <Stop offset="0.35" stopColor="#F5B700" />
            <Stop offset="0.6" stopColor="#FFE27A" />
            <Stop offset="1" stopColor="#8A5A00" />
          </SvgLinear>
          <RadialGradient id="cwBg" cx="50%" cy="38%" r="75%">
            <Stop offset="0" stopColor="#7A4E06" />
            <Stop offset="0.45" stopColor="#3B2A05" />
            <Stop offset="1" stopColor="#140C01" />
          </RadialGradient>
          <RadialGradient id="cwGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFE27A" stopOpacity="0.75" />
            <Stop offset="0.5" stopColor="#F5B700" stopOpacity="0.22" />
            <Stop offset="1" stopColor="#F5B700" stopOpacity="0" />
          </RadialGradient>
          <SvgLinear id="cwCup" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF7CC" />
            <Stop offset="0.4" stopColor="#FACC15" />
            <Stop offset="0.75" stopColor="#D97706" />
            <Stop offset="1" stopColor="#92400E" />
          </SvgLinear>
          <SvgLinear id="cwPlate" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFF1A8" />
            <Stop offset="0.5" stopColor="#F5B700" />
            <Stop offset="1" stopColor="#B87400" />
          </SvgLinear>
        </Defs>
        <Rect x="0" y="0" width="100" height="115" rx="9" fill="url(#cwFrame)" />
        <Rect x="3" y="3" width="94" height="109" rx="7" fill="url(#cwBg)" />
        <G opacity="0.12">
          {rays.map((d, i) => (
            <Path key={i} d={d} fill="#FFE27A" />
          ))}
        </G>
        <Circle cx="50" cy="46" r="34" fill="url(#cwGlow)" />
        {/* trophy */}
        <Path d="M33 24 h34 v6 c0 14 -7 24 -17 26 c-10 -2 -17 -12 -17 -26z" fill="url(#cwCup)" stroke="#7C4A03" strokeWidth="0.8" />
        <Path d="M33 28 c-8 0 -9 12 1 14" fill="none" stroke="url(#cwCup)" strokeWidth="3" strokeLinecap="round" />
        <Path d="M67 28 c8 0 9 12 -1 14" fill="none" stroke="url(#cwCup)" strokeWidth="3" strokeLinecap="round" />
        <Path d="M38 27 c1 9 4 16 8 20" fill="none" stroke="#FFFBEB" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round" />
        <Rect x="46.5" y="55" width="7" height="9" fill="url(#cwCup)" />
        <Rect x="38" y="63" width="24" height="6" rx="1.5" fill="url(#cwCup)" stroke="#7C4A03" strokeWidth="0.6" />
        <Rect x="35" y="68.5" width="30" height="5" rx="1.5" fill="#5B3A02" />
        <Path d="M50 32 l2 4.2 4.6 .6 -3.3 3.2 .8 4.6 -4.1 -2.2 -4.1 2.2 .8 -4.6 -3.3 -3.2 4.6 -.6z" fill="#FFFBEB" opacity="0.92" />
        {sparks.map(([x, y, r], i) => (
          <Path key={i} d={`M${x} ${y - r * 2} Q${x} ${y} ${x + r * 2} ${y} Q${x} ${y} ${x} ${y + r * 2} Q${x} ${y} ${x - r * 2} ${y} Q${x} ${y} ${x} ${y - r * 2}Z`} fill="#FFF3B0" opacity="0.9" />
        ))}
        {/* WINNER plate */}
        <Rect x="20" y="82" width="60" height="15" rx="7.5" fill="url(#cwPlate)" />
        <Rect x="21.2" y="83.2" width="57.6" height="12.6" rx="6.3" fill="none" stroke="#FFFBEB" strokeOpacity="0.6" strokeWidth="0.6" />
        <SvgText x="50" y="93" fontSize="8.2" fontWeight="bold" fill="#3B2A05" textAnchor="middle" letterSpacing="1.6">
          WINNER
        </SvgText>
        {play ? (
          <G>
            <Circle cx="84" cy="101" r="8" fill="#000" fillOpacity="0.5" stroke="#FFF" strokeOpacity="0.7" strokeWidth="0.8" />
            <Path d="M81.5 97 L88 101 L81.5 105z" fill="#FFF" />
          </G>
        ) : null}
      </Svg>
    </View>
  );
}

export const ClassicWinArt = memo(ClassicWinArtBase);
