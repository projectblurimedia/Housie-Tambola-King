import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T, Toggle } from '@/components/ui';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { fonts, radius, spacing } from '@/theme';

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
            style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]}
          >
            <LinearGradient colors={it.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, !on && styles.cardOff]}>
              <LinearGradient colors={['rgba(255,255,255,0.24)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.shine} />
              {!on ? <View style={styles.dim} /> : null}
              {/* A big faded icon on the right edge. */}
              <Ionicons name={it.icon} size={70} color="rgba(255,255,255,0.12)" style={styles.watermark} />
              <View style={styles.icon}>
                <Ionicons name={it.icon} size={20} color={it.colors[0]} />
              </View>
              <T style={styles.title} numberOfLines={1}>
                {t(it.title)}
              </T>
              <View style={[styles.track, on ? styles.trackOn : styles.trackOff]}>
                <View style={[styles.knob, on ? { alignSelf: 'flex-end' } : { alignSelf: 'flex-start', backgroundColor: '#CBD5E1' }]}>
                  {on ? <Ionicons name="checkmark" size={12} color={it.colors[1]} /> : null}
                </View>
              </View>
            </LinearGradient>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: 62, borderRadius: radius.lg, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' },
  cardOff: { opacity: 0.6 },
  shine: { position: 'absolute', left: 0, right: 0, top: 0, height: 30 },
  dim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.4)' },
  watermark: { position: 'absolute', right: 62, top: -6 },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 15.5, lineHeight: 20 },
  track: { width: 46, height: 26, borderRadius: 13, padding: 3, justifyContent: 'center' },
  trackOn: { backgroundColor: 'rgba(255,255,255,0.45)' },
  trackOff: { backgroundColor: 'rgba(15,23,42,0.5)' },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 7 },
  rowIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
