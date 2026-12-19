import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { blurModule, REAL_BLUR, useBlurTarget } from '@/state/blurTarget';
import { currentAppTheme, mixHex } from '@/theme/colors';
import { useSettingsStore } from '@/state/settingsStore';

/**
 * The glass on a card (owner, 2026-12-19: premium frosted glass like NearbyU's tab bar). With the
 * blur module (new builds, Android 12+): the page scene behind the card, really blurred, under a light
 * tint of the theme colour. Without it: the card's frosted colour shows. Either way a soft white sheen
 * from the top-left, a bright highlight along the top edge and a faint darker foot.
 * Put it first inside the card; give it the card's corner radius.
 */
export const GlassSheen = memo(function GlassSheen({ radius = 16 }: { radius?: number }) {
  useSettingsStore((s) => s.appTheme);
  const target = useBlurTarget((s) => (s.stack.length ? s.stack[s.stack.length - 1].ref : undefined));
  const Blur = REAL_BLUR && target ? blurModule()?.BlurView : undefined;
  const t = currentAppTheme();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      {Blur ? (
        <>
          <Blur
            blurTarget={target}
            blurMethod="dimezisBlurViewSdk31Plus"
            intensity={24}
            blurReductionFactor={0.35}
            tint="default"
            style={StyleSheet.absoluteFill}
          />
          {/* Light frosted tint (dark tints made the glass muddy): white with a touch of the theme colour. */}
          <LinearGradient
            colors={[mixHex(t.primaryLight, '#FFFFFF', 0.6) + '3D', mixHex(t.primaryLight, '#FFFFFF', 0.4) + '1F', mixHex(t.hero[1], '#FFFFFF', 0.2) + '2E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </>
      ) : null}
      <LinearGradient
        colors={['#FFFFFF40', '#FFFFFF14', '#FFFFFF00', '#FFFFFF0D']}
        locations={[0, 0.35, 0.6, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['#FFFFFF00', '#FFFFFFE6', '#FFFFFF00']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', top: 0, left: radius * 0.6, right: radius * 0.6, height: 1 }}
      />
    </View>
  );
});
