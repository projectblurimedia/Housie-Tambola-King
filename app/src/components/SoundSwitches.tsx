import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T, Toggle } from '@/components/ui';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { fonts, radius, spacing, useThemeColors } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

type Key = 'music' | 'buttonSounds' | 'sounds' | 'strikeSound';
const ITEMS: { key: Key; icon: keyof typeof Ionicons.glyphMap; colors: [string, string]; title: string; desc: string }[] = [
  { key: 'music', icon: 'musical-notes', colors: ['#7C3AED', '#DB2777'], title: 'profile.music', desc: 'profile.musicDesc' },
  { key: 'buttonSounds', icon: 'hand-left', colors: ['#F59E0B', '#EA580C'], title: 'profile.buttonSounds', desc: 'profile.buttonSoundsDesc' },
  { key: 'sounds', icon: 'trophy', colors: ['#059669', '#10B981'], title: 'profile.prizeSounds', desc: 'profile.prizeSoundsDesc' },
  { key: 'strikeSound', icon: 'radio-button-on', colors: ['#0891B2', '#2563EB'], title: 'profile.strikeSound', desc: 'profile.strikeSoundDesc' },
];

/**
 * The four sound switches, each on its own (owner, 2026-12-01): background music, button sounds,
 * prize & game sounds, strike sound. tiles = Profile's 2 × 2 cards (lit in their colour when on);
 * rows = a compact list (the party game menu).
 */
export function SoundSwitches({ variant = 'tiles' }: { variant?: 'tiles' | 'rows' }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const settings = useSettingsStore();
  const flip = (key: Key) => {
    const on = !settings[key];
    settings.set({ [key]: on } as Partial<Record<Key, boolean>>);
    if (key === 'buttonSounds' && on) setTimeout(() => playUiSound('tap'), 0);
  };

  if (variant === 'rows') {
    return (
      <View style={{ gap: 2 }}>
        {ITEMS.map((it) => (
          <View key={it.key} style={styles.row}>
            <LinearGradient colors={it.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.rowIcon}>
              <Ionicons name={it.icon} size={16} color="#fff" />
            </LinearGradient>
            <T variant="bodyMedium" style={{ flex: 1 }} numberOfLines={1}>
              {t(it.title)}
            </T>
            <Toggle value={settings[it.key]} onValueChange={() => flip(it.key)} />
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {ITEMS.map((it) => {
        const on = settings[it.key];
        const body = (
          <>
            <View style={[styles.tileIcon, { backgroundColor: on ? 'rgba(255,255,255,0.22)' : colors.surface }]}>
              <Ionicons name={it.icon} size={20} color={on ? '#fff' : colors.textMuted} />
            </View>
            <T style={[styles.tileTitle, { color: on ? '#fff' : colors.text }]} numberOfLines={1}>
              {t(it.title)}
            </T>
            <T variant="tiny" color={on ? 'rgba(255,255,255,0.88)' : colors.textMuted} numberOfLines={2} style={{ minHeight: 30 }}>
              {t(it.desc)}
            </T>
            <View style={[styles.state, { backgroundColor: on ? 'rgba(255,255,255,0.25)' : colors.surface, borderColor: on ? 'rgba(255,255,255,0.5)' : colors.border }]}>
              <View style={[styles.dot, { backgroundColor: on ? '#BBF7D0' : colors.textMuted }]} />
              <T style={[styles.stateText, { color: on ? '#fff' : colors.textMuted }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {on ? t('profile.on') : t('profile.off')}
              </T>
            </View>
          </>
        );
        return (
          <Pressable key={it.key} onPress={() => flip(it.key)} accessibilityRole="switch" accessibilityState={{ checked: on }} style={({ pressed }) => [styles.tileWrap, pressed && { transform: [{ scale: 0.97 }] }]}>
            {on ? (
              <LinearGradient colors={it.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tile}>
                {body}
              </LinearGradient>
            ) : (
              <View style={[styles.tile, { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border }]}>{body}</View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  tileWrap: { width: '48.5%' },
  tile: { borderRadius: radius.lg, padding: 12, gap: 6 },
  tileIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  tileTitle: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19 },
  state: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, height: 22, borderRadius: 11, borderWidth: 1 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  stateText: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 14, letterSpacing: 0.6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 7 },
  rowIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
