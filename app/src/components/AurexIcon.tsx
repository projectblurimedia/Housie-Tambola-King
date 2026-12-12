import React, { memo, useRef } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGradient, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { fonts } from '@/theme';

let seq = 0;

// Geometry made once (40 beads on the rim, 40 sun rays on the face, the five lotus petals).
const BEADS = 'M98.4 60a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M97.91 66.26a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M96.44 72.36a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M94.04 78.16a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M90.76 83.51a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M86.68 88.28a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M81.91 92.36a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M76.56 95.64a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M70.76 98.04a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M64.66 99.51a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M58.4 100a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M52.14 99.51a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M46.04 98.04a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M40.24 95.64a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M34.89 92.36a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M30.12 88.28a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M26.04 83.51a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M22.76 78.16a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M20.36 72.36a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M18.89 66.26a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M18.4 60a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M18.89 53.74a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M20.36 47.64a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M22.76 41.84a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M26.04 36.49a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M30.12 31.72a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M34.89 27.64a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M40.24 24.36a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M46.04 21.96a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M52.14 20.49a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M58.4 20a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M64.66 20.49a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M70.76 21.96a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M76.56 24.36a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M81.91 27.64a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M86.68 31.72a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M90.76 36.49a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M94.04 41.84a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M96.44 47.64a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M97.91 53.74a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0';
const RAYS = 'M66 60L95 60M65.93 60.94L94.57 65.48M65.71 61.85L93.29 70.82M65.35 62.72L91.19 75.89M64.85 63.53L88.32 80.57M64.24 64.24L84.75 84.75M63.53 64.85L80.57 88.32M62.72 65.35L75.89 91.19M61.85 65.71L70.82 93.29M60.94 65.93L65.48 94.57M60 66L60 95M59.06 65.93L54.52 94.57M58.15 65.71L49.18 93.29M57.28 65.35L44.11 91.19M56.47 64.85L39.43 88.32M55.76 64.24L35.25 84.75M55.15 63.53L31.68 80.57M54.65 62.72L28.81 75.89M54.29 61.85L26.71 70.82M54.07 60.94L25.43 65.48M54 60L25 60M54.07 59.06L25.43 54.52M54.29 58.15L26.71 49.18M54.65 57.28L28.81 44.11M55.15 56.47L31.68 39.43M55.76 55.76L35.25 35.25M56.47 55.15L39.43 31.68M57.28 54.65L44.11 28.81M58.15 54.29L49.18 26.71M59.06 54.07L54.52 25.43M60 54L60 25M60.94 54.07L65.48 25.43M61.85 54.29L70.82 26.71M62.72 54.65L75.89 28.81M63.53 55.15L80.57 31.68M64.24 55.76L84.75 35.25M64.85 56.47L88.32 39.43M65.35 57.28L91.19 44.11M65.71 58.15L93.29 49.18M65.93 59.06L94.57 54.52';
const PETALS = ["M60 96 Q30 90 18 62 Q44 64 60 96Z","M60 96 Q90 90 102 62 Q76 64 60 96Z","M60 96 Q36 74 38 46 Q58 62 60 96Z","M60 96 Q84 74 82 46 Q62 62 60 96Z","M60 96 Q48 70 60 36 Q72 70 60 96Z"];
const SPARK = 'M98 12 Q99.2 18.8 106 20 Q99.2 21.2 98 28 Q96.8 21.2 90 20 Q96.8 18.8 98 12Z';

/**
 * Aurex (AX) — the store currency. Owner's pick R4 (2026-12-12): a minted gold coin (beaded rim,
 * antique-gold sunburst face), a gold lotus holding a ruby, and a heavy modern AX in gold with a
 * dark edge. Same drawing on the admin site (admin-web/src/components/AurexIcon.tsx).
 */
export const AurexIcon = memo(function AurexIcon({ size = 16 }: { size?: number }) {
  const id = useRef(`ax${++seq}`).current;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="12 12 98 98">
        <Defs>
          <SvgGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF7CF" />
            <Stop offset="0.3" stopColor="#FFD34D" />
            <Stop offset="0.62" stopColor="#C98A06" />
            <Stop offset="0.85" stopColor="#8A5A00" />
            <Stop offset="1" stopColor="#F8D978" />
          </SvgGradient>
          <SvgGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFE9A0" />
            <Stop offset="1" stopColor="#A86A00" />
          </SvgGradient>
          <SvgGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFBE0" />
            <Stop offset="0.5" stopColor="#FFD24A" />
            <Stop offset="1" stopColor="#C78500" />
          </SvgGradient>
          <RadialGradient id={`${id}g`} cx="0.35" cy="0.3" r="0.8">
            <Stop offset="0" stopColor="#FF8FA3" />
            <Stop offset="0.5" stopColor="#D0103A" />
            <Stop offset="1" stopColor="#5A0018" />
          </RadialGradient>
        </Defs>
        <Circle cx={60} cy={65} r={46} fill="#6B4300" />
        <Circle cx={60} cy={60} r={46} fill={`url(#${id}r)`} stroke="#4A2C00" strokeWidth={2.5} />
        <Circle cx={60} cy={60} r={42.5} fill="none" stroke="#FFF3B0" strokeOpacity={0.5} strokeWidth={1} />
        <Path d={BEADS} fill="#FFF6C9" />
        <Circle cx={60} cy={60} r={36} fill={`url(#${id}f)`} stroke="#6B4200" strokeWidth={2} />
        <Path d={RAYS} stroke="#FFFFFF" strokeOpacity={0.2} strokeWidth={1.2} />
        <G transform="translate(60 53) scale(0.64) translate(-60 -60)">
          {PETALS.map((d) => (
            <Path key={d} d={d} fill={`url(#${id}r)`} stroke="#6B4200" strokeWidth={2} strokeLinejoin="round" />
          ))}
        </G>
        <Circle cx={60} cy={45.5} r={9} fill={`url(#${id}r)`} stroke="#6B4200" strokeWidth={1.5} />
        <Circle cx={60} cy={45.5} r={6} fill={`url(#${id}g)`} />
        <Ellipse cx={57.9} cy={43.1} rx={1.9} ry={1.3} fill="#FFFFFF" opacity={0.8} />
        <SvgText x={60} y={93} textAnchor="middle" fontFamily={fonts.bold} fontSize={16} letterSpacing={1} stroke="#2A1400" strokeWidth={2.6} strokeLinejoin="round" fill="#2A1400">
          AX
        </SvgText>
        <SvgText x={60} y={93} textAnchor="middle" fontFamily={fonts.bold} fontSize={16} letterSpacing={1} fill={`url(#${id}t)`}>
          AX
        </SvgText>
        <Path d="M24 42 A40 40 0 0 1 58 18" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={3} fill="none" strokeLinecap="round" />
        <Path d={SPARK} fill="#FFFFFF" />
      </Svg>
    </View>
  );
});
