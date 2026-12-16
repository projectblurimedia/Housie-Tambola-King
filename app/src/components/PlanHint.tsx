import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import type { RootStackParamList } from '@/navigation/types';
import type { PlayLimits } from '@/services/limits';
import { withTap } from '@/services/sounds';
import { fonts } from '@/theme';

/** "💎 Premium: up to 20 players" under a limited stepper (free players only) → the Premium page. */
export function PlanHint({ limits, what }: { limits: PlayLimits; what: 'players' | 'tickets' | 'party' }) {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  if (limits.premium || !limits.all) return null;
  const n = what === 'players' ? limits.all.housiePlayers.premium : what === 'tickets' ? limits.all.housieTickets.premium : limits.all.partyPlayers.premium;
  const free = what === 'players' ? limits.housiePlayers : what === 'tickets' ? limits.housieTickets : limits.partyPlayers;
  if (n <= free) return null;
  return (
    <Pressable onPress={withTap(() => navigation.navigate('Premium'))} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
      <Ionicons name="diamond" size={12} color="#B45309" />
      <T variant="tiny" color="#B45309" style={{ fontFamily: fonts.semibold, flex: 1 }} numberOfLines={1}>
        {t(what === 'tickets' ? 'limits.premiumTickets' : 'limits.premiumPlayers', { count: n })}
      </T>
      <Ionicons name="chevron-forward" size={12} color="#B45309" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(245,183,0,0.14)' },
});
