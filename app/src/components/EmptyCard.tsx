import React from 'react';
import { StyleSheet, View } from 'react-native';
import { GlassSheen } from './GlassSheen';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { T } from '@/components/ui';
import { accentGradient, fonts, radius, spacing, useThemeColors } from '@/theme';

/**
 * An empty list shown as a card (owner, 2026-12-01): a glossy icon, a short title and one line on
 * what to do — instead of plain grey text.
 */
export function EmptyCard({ icon, title, hint, gradient = accentGradient }: { icon: keyof typeof Ionicons.glyphMap; title: string; hint: string; gradient?: readonly [string, string, ...string[]] }) {
  const { colors } = useThemeColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <GlassSheen radius={radius.lg} />
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
        <LinearGradient colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.gloss} />
        <Ionicons name={icon} size={24} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <T style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {title}
        </T>
        <T variant="small" muted numberOfLines={2}>
          {hint}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed' },
  icon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  gloss: { position: 'absolute', left: 0, right: 0, top: 0, height: 24 },
  title: { fontFamily: fonts.semibold, fontSize: 15.5, lineHeight: 21, marginBottom: 2 },
});
