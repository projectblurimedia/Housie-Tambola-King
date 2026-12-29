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
import { BackButton, Button, T } from '@/components/ui';
import { FriendProfileModal, InviteCard, RequestRow, useFriendActions, useFriends, useJoinInvite } from '@/components/Friends';
import { SectionHeading } from '@/screens/home/HomeScreen';
import { withTap } from '@/services/sounds';
import { friendService, friendsKey, type Friend, type FriendRequest, type FriendsData } from '@/services/friendService';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ConfirmModal } from '@/components/ConfirmModal';
import { showToast } from '@/state/toastStore';
import { errorMessage } from '@/localization/errorMessages';
import { heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { ScreenProps } from '@/navigation/types';

/** Friends: invites to games, requests to answer, my sent requests and every friend (tap = profile). */
export function FriendsScreen({ navigation, route }: ScreenProps<'Friends'>) {
  const inviteTo = route.params?.invite;
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const friends = useFriends();
  const { busy, respond, dismiss } = useFriendActions();
  const join = useJoinInvite();
  const [open, setOpen] = useState<Friend | null>(null);
  const qc = useQueryClient();
  const [cancel, setCancel] = useState<FriendRequest | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);
  // take back a request I sent (the same call as "Request sent → cancel" on a player card)
  const cancelRequest = async (r: FriendRequest) => {
    setCancelling(r.id);
    try {
      await friendService.remove(r.id);
      qc.setQueryData(['friendStatus', r.id], 'none');
      qc.setQueryData(friendsKey, (old: FriendsData | undefined) => (old ? { ...old, outgoing: old.outgoing.filter((x) => x.id !== r.id) } : old));
      showToast({ variant: 'success', title: t('friends.requestCancelled', { name: r.name }) });
    } catch (e) {
      showToast({ variant: 'error', title: errorMessage(e) });
    } finally {
      setCancelling(null);
      qc.invalidateQueries({ queryKey: friendsKey });
    }
  };
  const refetch = friends.refetch;
  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch]),
  );
  const d = friends.data;
  // opened from a game's Invite friends: each friend not in the game gets an Invite button
  const sent = useQuery({ queryKey: ['sentInvites', inviteTo?.targetId], queryFn: () => friendService.sentInvites(inviteTo!.targetId), enabled: !!inviteTo });
  const [invited, setInvited] = useState<Record<string, boolean>>({});
  const [inviting, setInviting] = useState<string | null>(null);
  React.useEffect(() => {
    if (sent.data) setInvited((m) => ({ ...Object.fromEntries(sent.data.map((id) => [id, true])), ...m }));
  }, [sent.data]);
  const inviteFriend = async (fr: Friend) => {
    if (!inviteTo) return;
    setInviting(fr.id);
    try {
      await friendService.invite(fr.id, inviteTo.kind, inviteTo.targetId);
      setInvited((m) => ({ ...m, [fr.id]: true }));
      showToast({ variant: 'success', title: t('friends.invited', { name: fr.name }) });
    } catch (e) {
      showToast({ variant: 'error', title: errorMessage(e) });
    } finally {
      setInviting(null);
    }
  };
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
            {/* a fixed box with room round the photo, so a premium ring is never cut or pushed out */}
            <View style={styles.photoBox}>
              <Avatar avatarKey={f.avatarKey} size={42} />
              {f.playing ? <View style={[styles.dot, { borderColor: colors.surface, backgroundColor: colors.success }]} /> : null}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T variant="bodyMedium" numberOfLines={1}>
                {f.name}
              </T>
              <NameBadge avatarKey={f.avatarKey} size="sm" />
            </View>
            {inviteTo && !inviteTo.memberIds.includes(f.id) ? (
              invited[f.id] ? (
                <View style={[styles.state, { borderColor: colors.success }]}>
                  <Ionicons name="checkmark" size={14} color={colors.success} />
                  <T variant="tiny" color={colors.success} numberOfLines={1}>
                    {t('friends.invitedShort')}
                  </T>
                </View>
              ) : (
                <Button small title={t('friends.invite')} icon="paper-plane" loading={inviting === f.id} onPress={() => inviteFriend(f)} />
              )
            ) : (
              <>
                <View style={[styles.state, { borderColor: f.playing ? colors.success : colors.border }]}>
                  {f.playing ? <View style={[styles.stateDot, { backgroundColor: colors.success }]} /> : null}
                  <T variant="tiny" color={f.playing ? colors.success : colors.textMuted} numberOfLines={1}>
                    {f.playing ? t('friends.playingNow') : t('friends.notPlaying')}
                  </T>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </>
            )}
          </Pressable>
        ))}
        {d?.outgoing.length ? (
          <>
            <SectionHeading icon="time" title={t('friends.sentRequests')} count={d.outgoing.length} />
            {d.outgoing.map((r) => (
              <View key={r.id} style={[styles.row, { backgroundColor: 'transparent', borderColor: colors.border }]}>
                <GlassSheen radius={radius.lg} />
                <View style={styles.photoBox}>
                  <Avatar avatarKey={r.avatarKey} size={40} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <T variant="bodyMedium" numberOfLines={1}>
                    {r.name}
                  </T>
                  <T variant="tiny" muted>
                    {t('friends.waiting')}
                  </T>
                </View>
                {cancelling === r.id ? (
                  <ActivityIndicator color={colors.primaryText ?? colors.primary} />
                ) : (
                  <Pressable onPress={withTap(() => setCancel(r))} style={styles.cancel} hitSlop={4}>
                    <Ionicons name="close-circle" size={16} color="#FCA5A5" />
                    <T variant="tiny" style={{ color: '#FCA5A5', fontWeight: '700' }}>
                      {t('friends.cancelRequest')}
                    </T>
                  </Pressable>
                )}
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
      <FriendProfileModal friend={open} onClose={() => setOpen(null)} />
      <ConfirmModal
        visible={!!cancel}
        icon="person-remove"
        title={t('friends.cancelRequestTitle', { name: cancel?.name ?? '' })}
        message={t('friends.cancelRequestMessage')}
        confirmLabel={t('friends.cancelRequestConfirm')}
        cancelLabel={t('common.back')}
        gradient={['#F87171', '#B91C1C']}
        onCancel={() => setCancel(null)}
        onConfirm={() => {
          const r = cancel;
          setCancel(null);
          if (r) cancelRequest(r);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.sm },
  photoBox: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', right: 4, bottom: 4, width: 13, height: 13, borderRadius: 7, borderWidth: 2.5 },
  state: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, maxWidth: 120 },
  stateDot: { width: 7, height: 7, borderRadius: 4 },
  cancel: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: 'rgba(248,113,113,0.6)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
});
