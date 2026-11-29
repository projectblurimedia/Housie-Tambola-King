import React, { useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { playGameSound } from '@/services/sounds';
import { Die3D } from './Die3D';

/**
 * The die in the middle of the dock: the code-drawn 3D die (Die3D) in the board design's own skin.
 * While waiting for the server it spins in the air; on the result it tumbles, bounces twice and
 * lands flat with the number facing the player, then a soft gold flash.
 */
export function RollingDie({ value, rollKey, rolling, size = 54, design }: { value: number; rollKey?: number; rolling: boolean; size?: number; design?: number }) {
  const flash = useRef(new Animated.Value(0)).current;
  const box = size * 1.5;
  const landed = () => {
    flash.setValue(0);
    Animated.sequence([
      Animated.timing(flash, { toValue: 1, duration: 160, useNativeDriver: true }),
      Animated.timing(flash, { toValue: 0, duration: 420, useNativeDriver: true }),
    ]).start();
  };
  return (
    <View style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[
          styles.flash,
          {
            width: size * 1.4,
            height: size * 1.4,
            borderRadius: size,
            opacity: flash,
            transform: [{ scale: flash.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.05] }) }],
          },
        ]}
      />
      <Die3D value={value || 1} rollKey={rollKey} rolling={rolling} size={box} design={design} onStart={() => playGameSound('dice')} onLanded={landed} />
    </View>
  );
}

const styles = StyleSheet.create({
  flash: { position: 'absolute', backgroundColor: 'rgba(253,224,71,0.45)' },
});
