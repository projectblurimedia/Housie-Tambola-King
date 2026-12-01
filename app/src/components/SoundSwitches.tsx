import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T, Toggle } from '@/components/ui';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { fonts, radius, spacing } from '@/theme';

type Key = 'music' | 'buttonSounds' | 'sounds' | 'strikeSound';
const ITEMS: { key: Key; icon: keyof typeof Ionicons.glyphMap; colors: [string, string]; title: string }[] = [
  { key: 'music', icon: 'musical-notes', colors: ['#4338CA', '#DB2777'], title: 'profile.music' },
  { key: 'buttonSounds', icon: 'hand-left', colors: ['#F59E0B', '#EA580C'], title: 'profile.buttonSounds' },
  { key: 'sounds', icon: 'trophy', colors: ['#059669', '#10B981'], title: 'profile.prizeSounds' },
  { key: 'strikeSound', icon: 'radio-button-on', colors: ['#0891B2', '#2563EB'], title: 'profile.strikeSound' },
];

/**
 * The four sound switches, each on its own (owner, 2026-12-01): background music, button sounds,
 * prize & game sounds, strike sound. tiles = Profile's 2 × 2 short cards, always in their own
 * colour (bright when on, dimmed when off) with a small switch; rows = a compact list (party menu).
 */
export function SoundSwitches({ variant = 'tiles' }: { variant?: 'tiles' | 'rows' }) {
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
        return (
          <Pressable
            key={it.key}
            onPress={() => flip(it.key)}
            accessibilityRole="switch"
            accessibilityState={{ checked: on }}
            accessibilityLabel={t(it.title)}
            style={({ pressed }) => [styles.tileWrap, pressed && { transform: [{ scale: 0.97 }] }]}
          >
            <LinearGradient colors={it.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.tile, !on && styles.tileOff]}>
              {/* A soft shine across the top. */}
              <LinearGradient colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.shine} />
              {!on ? <View style={styles.dim} /> : null}
              <View style={styles.icon}>
                <Ionicons name={it.icon} size={18} color={it.colors[0]} />
              </View>
              <T style={styles.title} numberOfLines={2}>
                {t(it.title)}
              </T>
              {/* Small switch: knob right + bright when on. */}
              <View style={[styles.knobTrack, on ? styles.trackOn : styles.trackOff]}>
                <View style={[styles.knob, on ? { alignSelf: 'flex-end' } : { alignSelf: 'flex-start', backgroundColor: '#CBD5E1' }]} />
              </View>
            </LinearGradient>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  tileWrap: { width: '48.5%' },
  tile: { height: 64, borderRadius: radius.lg, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 8, overflow: 'hidden' },
  tileOff: { opacity: 0.55 },
  shine: { position: 'absolute', left: 0, right: 0, top: 0, height: 30 },
  dim: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.35)' },
  icon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 13, lineHeight: 17 },
  knobTrack: { width: 30, height: 18, borderRadius: 9, padding: 2, justifyContent: 'center' },
  trackOn: { backgroundColor: 'rgba(255,255,255,0.45)' },
  trackOff: { backgroundColor: 'rgba(15,23,42,0.45)' },
  knob: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#FFFFFF' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 7 },
  rowIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
