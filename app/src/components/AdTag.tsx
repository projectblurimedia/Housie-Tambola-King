import { StyleSheet, Text, View } from 'react-native';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** Small "AD" tag on a Create / Join button: tapping it plays a short ad first (owner, 2026-12-16). */
export function AdTag({ dark }: { dark?: boolean }) {
  return (
    <View style={[styles.tag, dark ? styles.dark : styles.light]}>
      <Text maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={[styles.text, { color: dark ? '#3B1D00' : '#fff' }]}>
        AD
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { marginLeft: 8, paddingHorizontal: 6, height: 18, borderRadius: 5, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  light: { borderColor: 'rgba(255,255,255,0.85)', backgroundColor: 'rgba(255,255,255,0.18)' },
  dark: { borderColor: 'rgba(59,29,0,0.7)', backgroundColor: 'rgba(59,29,0,0.12)' },
  text: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, includeFontPadding: false },
});
