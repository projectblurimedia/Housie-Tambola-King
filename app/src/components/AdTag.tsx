import { StyleSheet, Text, View } from 'react-native';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** "· AD" after a button's label (Create game · AD, Get 50 🪙 · AD): tapping it plays an ad first (owner, 2026-12-16). */
/** inRow: inside a row that already spaces its children (gap), so no extra space before the dot. */
export function AdTag({ dark, inRow }: { dark?: boolean; inRow?: boolean }) {
  return (
    <View style={[styles.wrap, inRow && { marginLeft: 0 }]}>
    <Text maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={[styles.dot, { color: dark ? '#3B1D00' : '#fff' }]}>
      ·
    </Text>
    <View style={[styles.tag, dark ? styles.dark : styles.light]}>
      <Text maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={[styles.text, { color: dark ? '#3B1D00' : '#fff' }]}>
        AD
      </Text>
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', marginLeft: 6 },
  dot: { fontSize: 18, lineHeight: 20, fontWeight: '900', marginRight: 6, includeFontPadding: false },
  tag: { paddingHorizontal: 6, height: 18, borderRadius: 5, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  light: { borderColor: 'rgba(255,255,255,0.85)', backgroundColor: 'rgba(255,255,255,0.18)' },
  dark: { borderColor: 'rgba(59,29,0,0.7)', backgroundColor: 'rgba(59,29,0,0.12)' },
  text: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, includeFontPadding: false },
});
