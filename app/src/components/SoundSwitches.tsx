import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T, Toggle } from '@/components/ui';
import { GlassSheen } from '@/components/GlassSheen';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { fonts, radius, spacing, useThemeColors } from '@/theme';

type Key = 'music' | 'buttonSounds' | 'sounds' | 'strikeSound' | 'voice' | 'haptics';
type Item = { key: Key; icon: keyof typeof Ionicons.glyphMap; colors: [string, string]; title: string };
const SOUND_ITEMS: Item[] = [
  { key: 'music', icon: 'musical-notes', colors: ['#7C3AED', '#DB2777'], title: 'profile.music' },
  { key: 'buttonSounds', icon: 'hand-left', colors: ['#F59E0B', '#EA580C'], title: 'profile.buttonSounds' },
  { key: 'sounds', icon: 'trophy', colors: ['#059669', '#10B981'], title: 'profile.prizeSounds' },
  { key: 'strikeSound', icon: 'radio-button-on', colors: ['#0891B2', '#2563EB'], title: 'profile.strikeSound' },
];
const VOICE_ITEMS: Item[] = [
  { key: 'voice', icon: 'volume-high', colors: ['#DB2777', '#9D174D'], title: 'profile.voice' },
  { key: 'haptics', icon: 'phone-portrait', colors: ['#6366F1', '#4338CA'], title: 'profile.haptics' },
];

/**
 * Sound & voice switches (owner, 2026-12-01): one big card per row, each in its own colours —
 * glowing when on, dimmed when off — with a white icon disc, the name and a switch.
 * cards = Profile (sounds + calling numbers aloud + vibration); rows = the compact party-game menu.
 */
export function SoundSwitches({ variant = 'cards' }: { variant?: 'cards' | 'rows' }) {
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
        {SOUND_ITEMS.map((it) => (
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

  // Owner, 2026-12-01: plain cards — only the icon is coloured; a switch tinted to match.
  return (
    <View style={{ gap: spacing.sm }}>
      {[...SOUND_ITEMS, ...VOICE_ITEMS].map((it) => {
        const on = settings[it.key];
        return (
          <Pressable
            key={it.key}
            onPress={() => flip(it.key)}
            accessibilityRole="switch"
            accessibilityState={{ checked: on }}
            accessibilityLabel={t(it.title)}
            style={({ pressed }) => [styles.card, { borderColor: on ? `${it.colors[0]}55` : colors.border }, pressed && { transform: [{ scale: 0.98 }] }]}
          >
            <GlassSheen radius={radius.lg} />
            <LinearGradient colors={on ? it.colors : ['#CBD5E1', '#94A3B8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
              <LinearGradient colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.iconGloss} />
              <Ionicons name={it.icon} size={20} color="#fff" />
            </LinearGradient>
            <T style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {t(it.title)}
            </T>
            <Toggle value={on} onValueChange={() => flip(it.key)} tint={it.colors[0]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: 62, borderRadius: radius.lg, borderWidth: 1.5, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  iconGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: 20 },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 7 },
  rowIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
