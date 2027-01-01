import React, { memo } from 'react';
import { Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { withTap } from '@/services/sounds';

/**
 * Drawn header icons for the Housie game (owner, 2027-01-01: the camera and the raised hand were
 * plain icons that looked like emojis). Polished gold metal like the Store crown / diamond, in the
 * same round glass button as Back and Settings.
 */
export type HeaderArtKind = 'camera' | 'hand';

const GOLD = [
    <Stop key="0" offset="0" stopColor="#FFF6C8" />,
    <Stop key="0.35" offset="0.35" stopColor="#FFD54A" />,
    <Stop key="0.7" offset="0.7" stopColor="#E0A100" />,
    <Stop key="1" offset="1" stopColor="#9A6400" />,
];

export const CameraArt = memo(function CameraArt({ size = 26 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <LinearGradient id="hcG" x1="0" y1="0" x2="0.4" y2="1">
          {GOLD}
        </LinearGradient>
        <RadialGradient id="hcL" cx="40%" cy="35%" r="65%">
          <Stop offset="0" stopColor="#E0F2FE" />
          <Stop offset="0.25" stopColor="#38BDF8" />
          <Stop offset="0.65" stopColor="#1E3A8A" />
          <Stop offset="1" stopColor="#0B1030" />
        </RadialGradient>
      </Defs>
      {/* top bump + body */}
      <Path d="M11 7.5 L12.6 5 H19.4 L21 7.5 Z" fill="url(#hcG)" stroke="#6B4300" strokeWidth={0.6} />
      <Rect x={3} y={7.5} width={26} height={19} rx={4.5} fill="url(#hcG)" stroke="#6B4300" strokeWidth={0.8} />
      <Rect x={4.6} y={9} width={22.8} height={3} rx={1.5} fill="#FFFFFF" opacity={0.35} />
      {/* lens: dark ring, gold rim, glass */}
      <Circle cx={16} cy={17.2} r={7.4} fill="#2A1600" />
      <Circle cx={16} cy={17.2} r={6.3} fill="url(#hcG)" />
      <Circle cx={16} cy={17.2} r={4.9} fill="url(#hcL)" stroke="#0B1030" strokeWidth={0.6} />
      <Circle cx={14.3} cy={15.4} r={1.4} fill="#FFFFFF" opacity={0.85} />
      {/* flash */}
      <Rect x={22.6} y={10.2} width={3.4} height={2.2} rx={1} fill="#FFF8D6" stroke="#6B4300" strokeWidth={0.4} />
    </Svg>
  );
});

export const HandArt = memo(function HandArt({ size = 26 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Defs>
        <LinearGradient id="hhG" x1="0" y1="0" x2="0.5" y2="1">
          {GOLD}
        </LinearGradient>
      </Defs>
      <G>
        {/* raised open hand, palm towards the player */}
        <Path
          d="M10.2 17.5 V8.4 a1.9 1.9 0 0 1 3.8 0 V15 V5.6 a1.9 1.9 0 0 1 3.8 0 V15 V6.6 a1.9 1.9 0 0 1 3.8 0 V15.5 V9.8 a1.8 1.8 0 0 1 3.6 0 V19.5 c0 5.2 -3.6 9 -8.6 9 c-3.4 0 -5.4 -1.5 -7.2 -4 l-3.6 -5.2 a1.9 1.9 0 0 1 3 -2.3 Z"
          fill="url(#hhG)"
          stroke="#6B4300"
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        {/* finger shine */}
        <Path d="M11.4 9 V15 M15.2 6.4 V14 M19 7.4 V14.4" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={0.9} strokeLinecap="round" />
      </G>
    </Svg>
  );
});

export function HeaderArtButton({
  kind,
  onPress,
  accessibilityLabel,
  style,
}: {
  kind: HeaderArtKind;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={withTap(onPress)}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.btn, pressed && { opacity: 0.6 }, style]}
    >
      {kind === 'camera' ? <CameraArt size={25} /> : <HandArt size={25} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,226,122,0.55)',
  },
});
