import { Ionicons } from '@expo/vector-icons';
import { FriendMark } from '@/components/Friends';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { NameBadge } from '@/components/NameBadge';
import { T } from '@/components/ui';
import { withTap } from '@/services/sounds';
import { openPlayerCard } from '@/state/playerCardStore';
import { fonts, radius, spacing, useThemeColors } from '@/theme';
import type { StandingRow } from '@/types/api';

/**
 * Everyone who played in a room I have left (owner, 2026-12-16): tap a player → their card with
 * Add friend / report, as in the room's Players tab.
 */
export function PastPlayers({ rows, meId }: { rows: StandingRow[]; meId: string }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const played = rows.filter((r) => r.games > 0);
  return (
    <View style={{ gap: spacing.sm }}>
      {played.map((r) => {
        const mine = r.userId === meId;
        const chips = [t('history.playersGames', { count: r.games }), `🏆 ${r.wins}`];
        return (
          <Pressable
            key={r.userId}
            disabled={mine}
            onPress={withTap(() => openPlayerCard({ userId: r.userId, name: r.name, avatarKey: r.avatarKey, chips }))}
            style={({ pressed }) => [styles.row, { backgroundColor: colors.surface, borderColor: mine ? (colors.primaryText ?? colors.primary) : colors.border }, pressed && { opacity: 0.85 }]}
          >
            <Avatar avatarKey={r.avatarKey} size={44} />
            <View style={{ flex: 1, gap: 4 }}>
              <T variant="h3" numberOfLines={1}>
                {mine ? `${r.name} (${t('common.you')})` : r.name}
              </T>
              <NameBadge avatarKey={r.avatarKey} size="sm" />
              <T variant="tiny" muted style={{ fontFamily: fonts.medium }}>
                {chips.join('  ·  ')}
              </T>
            </View>
            {mine ? null : <FriendMark userId={r.userId} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.lg, borderWidth: 1 },
});
