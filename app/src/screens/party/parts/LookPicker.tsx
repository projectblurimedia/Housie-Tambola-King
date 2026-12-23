import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { T } from '@/components/ui';
import { fonts } from '@/theme';

/**
 * A row of board-look tiles (free first, premium ones with a diamond). Used for the premium board
 * looks of the party games (admin preview for now).
 */
export function LookPicker({
  count,
  premiumFrom,
  value,
  onChange,
  name,
  renderPreview,
  allowed,
  ids,
  selectedFirst,
}: {
  count: number;
  /** The look numbers to list (sparse sets, e.g. Colour Rush decks); else 0 … count − 1. */
  ids?: number[];
  premiumFrom: number;
  value: number;
  onChange: (i: number) => void;
  name: (i: number) => string;
  renderPreview: (i: number) => React.ReactNode;
  /** Only looks this player may use (owned, its pack, the pass, admin). */
  allowed?: (i: number) => boolean;
  /** List the chosen look first (it is in view straight away). */
  selectedFirst?: boolean;
}) {
  const all = ids ?? Array.from({ length: count }, (_, i) => i);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const order = React.useMemo(() => (selectedFirst && all.includes(value) ? [value, ...all.filter((i) => i !== value)] : all), [selectedFirst, count, ids]);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4, paddingRight: 8 }}>
      {order.map((i) => {
        if (allowed && !allowed(i)) return null;
        const active = value === i;
        return (
          <Pressable key={i} onPress={() => onChange(i)} style={({ pressed }) => [styles.tile, pressed && { transform: [{ scale: 0.96 }] }]} accessibilityRole="radio" accessibilityState={{ selected: active }}>
            <LinearGradient colors={active ? ['#FFF1A8', '#F5B700', '#B87400'] : ['transparent', 'transparent']} style={styles.ring}>
              <View style={styles.inner}>{renderPreview(i)}</View>
              {i >= premiumFrom ? (
                <View style={styles.gem}>
                  <Ionicons name="diamond" size={10} color="#3B1D00" />
                </View>
              ) : null}
              {active ? (
                <View style={styles.tick}>
                  <Ionicons name="checkmark" size={12} color="#fff" />
                </View>
              ) : null}
            </LinearGradient>
            <T variant="tiny" style={{ fontFamily: active ? fonts.bold : fonts.medium, textAlign: 'center' }} numberOfLines={1}>
              {name(i)}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  tile: { width: 92, alignItems: 'center', gap: 4 },
  ring: { padding: 3, borderRadius: 12 },
  inner: { borderRadius: 9, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', width: 84, height: 84 },
  gem: { position: 'absolute', left: 6, top: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  tick: { position: 'absolute', right: 4, top: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFFFFF' },
});
