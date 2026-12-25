import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { T } from '@/components/ui';
import { withTap } from '@/services/sounds';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * Leave / end the room — the same card at the bottom of every room tab (owner, 2026-12-16), so a
 * player never has to go back to the Play tab to get out.
 */
export function LeaveRoomButton({ label, sub, onPress, icon = 'exit-outline', compact }: { label: string; sub?: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap; /** half width, side by side with another (host: Leave + End) */ compact?: boolean }) {
  const { colors } = useThemeColors();
  if (compact) {
    return (
      <Pressable
        onPress={withTap(onPress)}
        style={({ pressed }) => [styles.half, { borderColor: 'rgba(239,68,68,0.55)', backgroundColor: 'rgba(239,68,68,0.08)', transform: [{ scale: pressed ? 0.98 : 1 }] }]}
      >
        <LinearGradient colors={['#F87171', '#DC2626']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.iconSm}>
          <Ionicons name={icon} size={17} color="#fff" />
        </LinearGradient>
        <T variant="smallBold" color="#F87171" numberOfLines={1} style={{ flexShrink: 1 }}>
          {label}
        </T>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={withTap(onPress)}
      style={({ pressed }) => [styles.card, { borderColor: 'rgba(239,68,68,0.55)', backgroundColor: 'rgba(239,68,68,0.08)', transform: [{ scale: pressed ? 0.98 : 1 }] }]}
    >
      <LinearGradient colors={['#F87171', '#DC2626']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
        <Ionicons name={icon} size={20} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <T variant="h3" color="#DC2626" numberOfLines={1}>
          {label}
        </T>
        {sub ? (
          <T variant="tiny" color={colors.textMuted} numberOfLines={1}>
            {sub}
          </T>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color="#DC2626" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12, marginTop: 18, marginBottom: 6 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  half: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 10 },
  iconSm: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
