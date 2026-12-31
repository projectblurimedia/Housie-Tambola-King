import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { GlassSheen } from '@/components/GlassSheen';
import { Avatar } from '@/components/Avatar';
import { AdTag } from '@/components/AdTag';
import { formatRupees } from '@/components/Money';
import { Row, T } from '@/components/ui';
import { withTap } from '@/services/sounds';
import { accentGradient, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { PublicRoomSummary } from '@/types/api';

/**
 * A public Housie room as a card (Home row + Join Room list, owner 2026-12-23: the same look as the
 * party games' public cards): mode band, title, host, seats bar, ticket price and Join.
 */
export function PublicRoomCard({ room, onPress, wide = false, ad = false, busy = false }: { room: PublicRoomSummary; onPress: () => void; wide?: boolean; ad?: boolean; busy?: boolean }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const series = room.kind === 'series';
  const live = room.gameStatus === 'running';
  const full = room.memberCount >= room.maxPlayers;
  const fill = Math.min(1, room.memberCount / Math.max(1, room.maxPlayers));
  return (
    <Pressable
      onPress={withTap(onPress)}
      style={({ pressed }) => [
        styles.pubCard,
        wide ? { width: '100%' } : null,
        { backgroundColor: 'transparent', borderColor: colors.border, transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      <GlassSheen radius={radius.lg + 2} />
      {/* Coloured band: mode + status. */}
      <LinearGradient
        colors={accentGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.pubBand}
      >
        <Row gap={6}>
          <View style={styles.pubBandIcon}>
            <Ionicons name={series ? 'layers' : 'grid'} size={14} color="#fff" />
          </View>
          <T variant="smallBold" color="#fff">
            {t(`kind.${room.kind}`)}
          </T>
        </Row>
        <View style={[styles.pubStatus, { backgroundColor: live ? '#16A34A' : 'rgba(255,255,255,0.22)' }]}>
          {live ? <View style={styles.pubLiveDot} /> : null}
          <T variant="tiny" color="#fff">
            {live ? t('game.live') : t('status.open')}
          </T>
        </View>
      </LinearGradient>

      <View style={{ padding: spacing.md, gap: 8 }}>
        <Row gap={8}>
          <Avatar avatarKey={room.hostAvatar ?? 'a1'} size={26} />
          <View style={{ flexShrink: 1 }}>
            <T variant="h3" numberOfLines={1}>
              {room.title}
            </T>
            {room.hostName ? (
              <T variant="tiny" muted numberOfLines={1}>
                {t('join.hostedBy', { name: room.hostName })}
              </T>
            ) : null}
          </View>
        </Row>
        {/* Seats taken. */}
        <View style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={4}>
              <Ionicons name="people" size={13} color={colors.textMuted} />
              <T variant="tiny" muted>
                {t('join.players', { count: room.memberCount, max: room.maxPlayers })}
              </T>
            </Row>
            {full ? (
              <T variant="tiny" color={colors.error}>
                {t('join.full')}
              </T>
            ) : null}
          </Row>
          <View style={[styles.pubBar, { backgroundColor: colors.surfaceAlt }]}>
            <View
              style={{ width: `${fill * 100}%`, height: '100%', borderRadius: 3, backgroundColor: full ? colors.error : colors.success }}
            />
          </View>
        </View>
        <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
          <View style={[styles.pubPrice, { backgroundColor: 'rgba(0,0,0,0.35)', borderColor: 'rgba(253,230,138,0.75)' }]}>
            <T variant="smallBold" color="#FDE68A">
              🎫 {formatRupees(room.ticketPrice)}
            </T>
          </View>
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pubJoin}>
            <T variant="tiny" color="#fff">
              {room.isMember ? t('join.open') : t('join.join')}
            </T>
            {busy ? <ActivityIndicator size="small" color="#fff" /> : ad && !room.isMember ? <AdTag /> : <Ionicons name="chevron-forward" size={12} color="#fff" />}
          </LinearGradient>
        </Row>
      </View>
    </Pressable>
  );
}


const styles = StyleSheet.create({
  pubCard: { width: 240, borderRadius: radius.lg + 2, borderWidth: 1, overflow: 'hidden' },
  pubBand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: 10 },
  pubBandIcon: { width: 24, height: 24, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  pubStatus: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  pubLiveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  pubBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  pubPrice: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1 },
  pubJoin: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
