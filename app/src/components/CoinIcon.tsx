import React, { useRef } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { fonts } from '@/theme';
import { T } from '@/components/ui';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import type { typography } from '@/theme/typography';

let seq = 0;

/**
 * A play coin — owner's pick T2 (2026-12-12): a silver rim round a gold centre with a bold C, kept plain
 * so it never looks like the gold Aurex coin (AurexIcon).
 */
export function CoinIcon({ size = 20, style }: { size?: number; style?: StyleProp<ViewStyle> }) {
  const id = useRef(`coin${++seq}`).current;
  return (
    <View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="14 14 92 94">
        <Defs>
          <SvgGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="0.4" stopColor="#CBD5E1" />
            <Stop offset="0.75" stopColor="#64748B" />
            <Stop offset="1" stopColor="#E2E8F0" />
          </SvgGradient>
          <SvgGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFE9A0" />
            <Stop offset="1" stopColor="#A86A00" />
          </SvgGradient>
        </Defs>
        <Circle cx={60} cy={64} r={44} fill="#475569" />
        <Circle cx={60} cy={60} r={44} fill={`url(#${id}-rim)`} stroke="#4B5563" strokeWidth={2.5} />
        <Circle cx={60} cy={60} r={34} fill={`url(#${id}-face)`} stroke="#4B5563" strokeOpacity={0.6} strokeWidth={1.5} />
        <SvgText x={60} y={73} textAnchor="middle" fontFamily={fonts.bold} fontSize={38} fill="#6B4200">
          C
        </SvgText>
        <Path d="M28 42 A36 36 0 0 1 58 22" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}

/** A coin amount: crown coin + the number, e.g. a balance or a pot. */
export function CoinAmount({
  value,
  variant = 'smallBold',
  color,
  size,
  gap = 5,
}: {
  value: number | string;
  variant?: keyof typeof typography;
  color?: string;
  size?: number;
  gap?: number;
}) {
  const v = Number(value) || 0;
  const text = v.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
  const icon = size ?? (variant === 'h1' ? 26 : variant === 'h2' ? 22 : variant === 'h3' ? 19 : 16);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap }}>
      <CoinIcon size={icon} />
      <T variant={variant} color={color} maxFontSizeMultiplier={variant === 'h1' ? FIXED_SHAPE_SCALE : undefined} numberOfLines={1}>
        {text}
      </T>
    </View>
  );
}
