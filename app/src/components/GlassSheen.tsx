import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/**
 * The glass finish on a card (owner, 2026-12-19): a soft white sheen from the top-left corner fading
 * across, a bright highlight along the top edge and a faint darker foot — drawn over the card's frosted
 * colour, under its content. Put it first inside the card; give it the card's corner radius.
 */
export const GlassSheen = memo(function GlassSheen({ radius = 16 }: { radius?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      <LinearGradient
        colors={['#FFFFFF33', '#FFFFFF10', '#FFFFFF00', '#00000014']}
        locations={[0, 0.35, 0.6, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['#FFFFFF00', '#FFFFFFB3', '#FFFFFF00']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', top: 0, left: radius * 0.6, right: radius * 0.6, height: 1 }}
      />
    </View>
  );
});
