import { GlassSheen } from '@/components/GlassSheen';
import React, { useState } from 'react';
import { PageBackground } from '@/components/PageBackground';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { NameBadge } from '@/components/NameBadge';
import { EmptyCard } from '@/components/EmptyCard';
import { GoldLine, HeaderStars, StarBox, StarScope } from '@/components/HeaderStars';
import { BackButton, T } from '@/components/ui';
import { FriendProfileModal, InviteCard, RequestRow, useFriendActions, useFriends, useJoinInvite } from '@/components/Friends';
import { SectionHeading } from '@/screens/home/HomeScreen';
import { withTap } from '@/services/sounds';
import type { Friend } from '@/services/friendService';
import { heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { ScreenProps } from '@/navigation/types';

/** Friends: invites to games, requests to answer, my sent requests and every friend (tap = profile). */
export function FriendsScreen({ navigation }: ScreenProps<'Friends'>) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const friends = useFriends();
  const { busy, respond, dismiss } = useFriendActions();
  const join = useJoinInvite();
  const [open, setOpen] = useState<Friend | null>(null);
  const refetch = friends.refetch;
  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch]),
  );
  const d = friends.data;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageBackground />
      <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <StarScope>
          <HeaderStars top={insets.top} />
          <GoldLine />
          <StarBox>
            <BackButton onPress={() => navigation.goBack()} />
          </StarBox>
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            <StarBox>
              <T variant="h2" color="#fff">
                {t('friends.title')}
              </T>
            </StarBox>
            <StarBox>
              <T variant="tiny" color="rgba(255,255,255,0.85)">
                {t('friends.count', { count: d?.friends.length ?? 0 })}
              </T>
            </StarBox>
          </View>
        </StarScope>
      </LinearGradient>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingBottom: insets.bottom + spacing.xl }}>
        {friends.isLoading ? <ActivityIndicator color={colors.primaryText ?? colors.primary} style={{ marginTop: spacing.xl }} /> : null}
        {d?.invites.length ? (
          <>
            <SectionHeading icon="mail-unread" title={t('friends.invites')} count={d.invites.length} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }} style={{ marginHorizontal: -spacing.lg }}>
              <View style={{ width: spacing.lg - spacing.md }} />
              {d.invites.map((inv) => (
                <InviteCard key={inv.id} inv={inv} joining={join.isPending && join.variables?.id === inv.id} onJoin={() => join.mutate(inv)} onDismiss={() => dismiss(inv)} />
              ))}
              <View style={{ width: spacing.lg - spacing.md }} />
            </ScrollView>
          </>
        ) : null}
        {d?.incoming.length ? (
          <>
            <SectionHeading icon="person-add" title={t('friends.requests')} count={d.incoming.length} />
            {d.incoming.map((r) => (
              <RequestRow key={r.id} req={r} busy={busy === r.id} onAccept={() => respond(r, true)} onDecline={() => respond(r, false)} />
            ))}
          </>
        ) : null}
        {d ? <SectionHeading icon="people" title={t('friends.title')} count={d.friends.length || undefined} /> : null}
        {d && !d.friends.length ? <EmptyCard icon="people" title={t('friends.noneYet')} hint={t('friends.howToAdd')} /> : null}
        {d?.friends.map((f) => (
          <Pressable key={f.id} onPress={withTap(() => setOpen(f))} style={({ pressed }) => [styles.row, { backgroundColor: 'transparent', borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}>
            <GlassSheen radius={radius.lg} />
            <View>
              <Avatar avatarKey={f.avatarKey} size={46} />
              {f.playing ? <View style={[styles.dot, { borderColor: colors.surface, backgroundColor: colors.success }]} /> : null}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T variant="bodyMedium" numberOfLines={1}>
                {f.name}
              </T>
              <NameBadge avatarKey={f.avatarKey} size="sm" />
              <T variant="tiny" color={f.playing ? colors.success : colors.textMuted}>
                {f.playing ? `● ${t('friends.playingNow')}` : t('friends.notPlaying')}
              </T>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
        ))}
        {d?.outgoing.length ? (
          <>
            <SectionHeading icon="time" title={t('friends.sentRequests')} count={d.outgoing.length} />
            {d.outgoing.map((r) => (
              <View key={r.id} style={[styles.row, { backgroundColor: 'transparent', borderColor: colors.border }]}>
                <GlassSheen radius={radius.lg} />
                <Avatar avatarKey={r.avatarKey} size={40} />
                <T variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>
                  {r.name}
                </T>
                <T variant="tiny" muted>
                  {t('friends.waiting')}
                </T>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
      <FriendProfileModal friend={open} onClose={() => setOpen(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.sm },
  dot: { position: 'absolute', right: 0, bottom: 0, width: 13, height: 13, borderRadius: 7, borderWidth: 2.5 },
});
