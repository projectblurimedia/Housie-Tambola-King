import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Avatar } from '@/components/Avatar';
import { CoinIcon } from '@/components/CoinIcon';
import { NameBadge } from '@/components/NameBadge';
import { ConfirmModal } from '@/components/ConfirmModal';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { Button, IconButton, Row, T } from '@/components/ui';
import { friendService, friendsKey, type Friend, type FriendInvite, type FriendRequest, type FriendStatus } from '@/services/friendService';
import { withTap } from '@/services/sounds';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { PARTY_LOOK } from '@/screens/party/parts/Premium';
import { accentGradient, fonts, heroGradient, radius, spacing, themeTints, useThemeColors } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

/**
 * Friends (owner, 2026-12-13): add a friend from a player's card, see friends / requests / invites on
 * Home, open a friend's profile, and invite friends straight into a Housie room or a party game.
 */

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** The friends list, requests and invites — refreshed every 20 s while a screen shows it. */
export function useFriends(enabled = true) {
  return useQuery({ queryKey: friendsKey, queryFn: friendService.list, enabled, refetchInterval: enabled ? 20000 : false, staleTime: 5000 });
}

/**
 * The little icon beside a player in any players list (owner, 2026-12-18: friends showed "add friend"
 * again): friends = green people, request sent = hourglass, asked me = add in gold, else add.
 */
export function FriendMark({ userId, size = 18, color }: { userId: string; size?: number; color?: string }) {
  const { colors } = useThemeColors();
  const q = useQuery({ queryKey: friendsKey, queryFn: friendService.list, staleTime: 30000 });
  const d = q.data;
  if (d?.friends.some((f) => f.id === userId)) return <Ionicons name="people" size={size} color={colors.success} />;
  if (d?.outgoing.some((f) => f.id === userId)) return <Ionicons name="hourglass-outline" size={size} color={colors.textMuted} />;
  if (d?.incoming.some((f) => f.id === userId)) return <Ionicons name="person-add" size={size} color="#F5B700" />;
  return <Ionicons name="person-add" size={size} color={color ?? (colors.primaryText ?? colors.primary)} />;
}

/** Join from an invite: straight into the room / game, or the join-request wait (private, not the host's invite). */
export function useJoinInvite() {
  const navigation = useNavigation<Nav>();
  const qc = useQueryClient();
  const { t } = useTranslation();
  return useMutation({
    mutationFn: (inv: FriendInvite) => friendService.acceptInvite(inv.id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: friendsKey });
      qc.invalidateQueries({ queryKey: ['myRooms'] });
      if (res.status === 'pending') {
        navigation.navigate('JoinRoom', { code: res.code, auto: true });
      } else if (res.kind === 'room') {
        navigation.navigate('Room', { roomId: res.id });
      } else {
        navigation.navigate('Party', { partyId: res.id, kind: res.partyKind });
      }
    },
    onError: (e) => {
      qc.invalidateQueries({ queryKey: friendsKey });
      showToast({ variant: 'error', title: t('friends.inviteGone'), message: errorMessage(e) });
    },
  });
}

// ─────────────────────────────────────────────────────────────── player card button

/** Add friend / Request sent / Accept / Friends — under a player's name on their card. */
export function FriendButton({ userId, name }: { userId: string; name: string }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const status = useQuery({ queryKey: ['friendStatus', userId], queryFn: () => friendService.status(userId) });
  const [confirmRemove, setConfirmRemove] = useState(false);
  const done = (s: FriendStatus) => {
    qc.setQueryData(['friendStatus', userId], s);
    qc.invalidateQueries({ queryKey: friendsKey });
  };
  const send = useMutation({
    mutationFn: () => friendService.request(userId),
    onSuccess: (s) => {
      done(s);
      showToast({ variant: 'success', title: s === 'friends' ? t('friends.nowFriends', { name }) : t('friends.requestSent', { name }) });
    },
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });
  const accept = useMutation({
    mutationFn: () => friendService.respond(userId, true),
    onSuccess: (s) => {
      done(s);
      showToast({ variant: 'success', title: t('friends.nowFriends', { name }) });
    },
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });
  const remove = useMutation({
    mutationFn: () => friendService.remove(userId),
    onSuccess: () => done('none'),
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });
  const s = status.data;
  if (!s || s === 'self' || s === 'blocked') {
    return status.isLoading ? <ActivityIndicator color={colors.primaryText ?? colors.primary} style={{ height: 44 }} /> : null;
  }
  const busy = send.isPending || accept.isPending || remove.isPending;
  return (
    <View style={{ alignSelf: 'stretch' }}>
      {s === 'none' ? <Button title={t('friends.add')} icon="person-add" loading={busy} onPress={() => send.mutate()} /> : null}
      {s === 'received' ? <Button title={t('friends.accept')} icon="checkmark-circle" variant="gold" loading={busy} onPress={() => accept.mutate()} /> : null}
      {s === 'sent' ? <Button title={t('friends.sentCancel')} icon="time-outline" variant="secondary" loading={busy} onPress={() => remove.mutate()} /> : null}
      {s === 'friends' ? <Button title={t('friends.isFriend')} icon="people" variant="secondary" loading={busy} onPress={() => setConfirmRemove(true)} /> : null}
      <ConfirmModal
        visible={confirmRemove}
        icon="person-remove"
        title={t('friends.removeTitle', { name })}
        message={t('friends.removeMessage')}
        confirmLabel={t('friends.remove')}
        gradient={['#F87171', '#B91C1C']}
        onCancel={() => setConfirmRemove(false)}
        onConfirm={() => {
          setConfirmRemove(false);
          remove.mutate();
        }}
      />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────── friend profile

export function FriendProfileModal({ friend, onClose }: { friend: Pick<Friend, 'id' | 'name' | 'avatarKey'> | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const profile = useQuery({ queryKey: ['friendProfile', friend?.id], queryFn: () => friendService.profile(friend!.id), enabled: !!friend });
  const [confirmRemove, setConfirmRemove] = useState(false);
  const remove = useMutation({
    mutationFn: () => friendService.remove(friend!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: friendsKey });
      qc.setQueryData(['friendStatus', friend!.id], 'none');
      onClose();
    },
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });
  const p = profile.data;
  const tints = themeTints();
  const stats: [string, number, readonly [string, string]][] = p
    ? [
        [t('friends.statGames'), p.gamesPlayed, tints[0]],
        [t('friends.statPrizes'), p.prizesWon, tints[1]],
        [t('friends.statParty'), p.partyGames, tints[2]],
        [t('friends.statMutual'), p.mutual, tints[3]],
        [t('friends.statCoins'), p.coinsWon ?? 0, tints[4] ?? tints[0]],
      ]
    : [];
  return (
    <Modal visible={!!friend} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable style={[styles.card, { backgroundColor: 'transparent' }]} onPress={(e) => e.stopPropagation()}>
          <GlassSheen radius={radius.xl} />
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cover}>
            <HeaderStars few avoid={(w, h) => [{ x1: w / 2 - 60, y1: h - 60, x2: w / 2 + 60, y2: h }, { x1: w - 52, y1: 0, x2: w, y2: 52 }]} />
            <GoldLine />
            <View style={styles.close}>
              <IconButton icon="close" color="#fff" onPress={onClose} />
            </View>
          </LinearGradient>
          {friend ? (
            <View style={styles.body}>
              <View style={[styles.photo, { borderColor: colors.surface, backgroundColor: colors.surface }]}>
                <Avatar avatarKey={p?.avatarKey ?? friend.avatarKey} size={86} />
              </View>
              <T variant="h2" center numberOfLines={2}>
                {p?.name ?? friend.name}
              </T>
              <NameBadge avatarKey={p?.avatarKey ?? friend.avatarKey} size="md" center />
              {p ? (
                <Row gap={6} style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                  <View style={[styles.chip, { backgroundColor: p.playing ? 'rgba(34,197,94,0.15)' : colors.surfaceAlt }]}>
                    <T variant="tiny" color={p.playing ? colors.success : colors.textMuted} style={{ fontFamily: fonts.semibold }}>
                      {p.playing ? `● ${t('friends.playingNow')}` : t('friends.notPlaying')}
                    </T>
                  </View>
                  <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
                    <T variant="tiny" muted style={{ fontFamily: fonts.semibold }}>
                      🤝 {t('friends.since', { date: new Date(p.since).toLocaleDateString() })}
                    </T>
                  </View>
                </Row>
              ) : null}
              {profile.isLoading ? <ActivityIndicator color={colors.primaryText ?? colors.primary} style={{ marginVertical: spacing.lg }} /> : null}
              {p ? (
                <View style={styles.stats}>
                  {stats.map(([label, value, grad]) => (
                    <View key={label} style={[styles.stat, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
                      <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.statBar} />
                      {label === t('friends.statCoins') ? (
                        <Row gap={6}>
                          <CoinIcon size={20} />
                          <T variant="h2" style={{ fontFamily: fonts.bold }}>
                            {value.toLocaleString('en-IN')}
                          </T>
                        </Row>
                      ) : (
                        <T variant="h2" style={{ fontFamily: fonts.bold }}>
                          {value}
                        </T>
                      )}
                      <T variant="tiny" muted numberOfLines={1}>
                        {label}
                      </T>
                    </View>
                  ))}
                </View>
              ) : null}
              {p ? (
                <Pressable onPress={withTap(() => setConfirmRemove(true))} style={({ pressed }) => [styles.removeBtn, pressed && { transform: [{ scale: 0.97 }], opacity: 0.85 }]}>
                  <LinearGradient colors={['rgba(248,113,113,0.22)', 'rgba(185,28,28,0.12)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                  <LinearGradient colors={['#F87171', '#B91C1C']} style={styles.removeIcon}>
                    <Ionicons name="person-remove" size={14} color="#fff" />
                  </LinearGradient>
                  <T variant="smallBold" color="#FCA5A5">
                    {t('friends.remove')}
                  </T>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          <ConfirmModal
            visible={confirmRemove}
            icon="person-remove"
            title={t('friends.removeTitle', { name: friend?.name ?? '' })}
            message={t('friends.removeMessage')}
            confirmLabel={t('friends.remove')}
            gradient={['#F87171', '#B91C1C']}
            loading={remove.isPending}
            onCancel={() => setConfirmRemove(false)}
            onConfirm={() => {
              setConfirmRemove(false);
              remove.mutate();
            }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────── invite sheet

/** "Invite friends" button for a room / party lobby; opens the friends list with an Invite per friend. */
export function InviteFriendsButton({ kind, targetId, memberIds, style }: { kind: 'room' | 'party'; targetId: string; memberIds: string[]; style?: object }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // A premium invite card (owner, 2027-01-02: the plain button looked odd): theme card with a gold edge,
  // a few friends' photos (those not here yet), how many can be invited, and a gold Invite pill.
  const friends = useFriends(true);
  const free = (friends.data?.friends ?? []).filter((f) => !memberIds.includes(f.id));
  const online = free.filter((f) => f.playing).length;
  const faces = [...free].sort((a, b) => Number(b.playing) - Number(a.playing)).slice(0, 3);
  return (
    <>
      <Pressable onPress={withTap(() => setOpen(true))} style={({ pressed }) => [style, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
        <LinearGradient colors={['#FFF1A8', '#D4A017', '#FFE27A', '#8A5A00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.invEdge}>
          <View style={styles.invCard}>
            <GlassSheen radius={radius.lg} />
            <View style={styles.invFaces}>
              {faces.length ? (
                faces.map((f, i) => (
                  <View key={f.id} style={[styles.invFace, { marginLeft: i ? -14 : 0, zIndex: 3 - i }]}>
                    <Avatar avatarKey={f.avatarKey} size={34} />
                    {f.playing ? <View style={styles.invDot} /> : null}
                  </View>
                ))
              ) : (
                <LinearGradient colors={accentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.invIcon}>
                  <Ionicons name="people" size={20} color="#fff" />
                </LinearGradient>
              )}
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="smallBold" color="#fff" numberOfLines={1}>
                {t('friends.inviteFriends')}
              </T>
              <T variant="tiny" color="rgba(255,255,255,0.75)" numberOfLines={1}>
                {free.length ? (online ? t('friends.inviteOnline', { count: online }) : t('friends.inviteCount', { count: free.length })) : t('friends.inviteNone')}
              </T>
            </View>
            <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.invPill}>
              <Ionicons name="paper-plane" size={13} color="#3B1D00" />
              <T style={styles.invPillText}>{t('friends.invite')}</T>
            </LinearGradient>
          </View>
        </LinearGradient>
      </Pressable>
      <InviteFriendsSheet visible={open} kind={kind} targetId={targetId} memberIds={memberIds} onClose={() => setOpen(false)} />
    </>
  );
}

function InviteFriendsSheet({ visible, kind, targetId, memberIds, onClose }: { visible: boolean; kind: 'room' | 'party'; targetId: string; memberIds: string[]; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const navigation = useNavigation<Nav>();
  const friends = useFriends(visible);
  const sent = useQuery({ queryKey: ['sentInvites', targetId], queryFn: () => friendService.sentInvites(targetId), enabled: visible });
  const [invited, setInvited] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    if (sent.data) setInvited(Object.fromEntries(sent.data.map((id) => [id, true])));
  }, [sent.data]);
  const invite = async (f: Friend) => {
    setBusy(f.id);
    try {
      await friendService.invite(f.id, kind, targetId);
      setInvited((m) => ({ ...m, [f.id]: true }));
      showToast({ variant: 'success', title: t('friends.invited', { name: f.name }) });
    } catch (e) {
      showToast({ variant: 'error', title: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };
  const list = (friends.data?.friends ?? []).filter((f) => !memberIds.includes(f.id));
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[styles.sheetBackdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: 'transparent' }]} onPress={(e) => e.stopPropagation()}>
          <GlassSheen radius={radius.xl} />
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sheetHead}>
            <HeaderStars few avoid={(w) => [{ x1: w - 52, y1: 0, x2: w, y2: 56 }]} />
            <GoldLine />
            <Ionicons name="people" size={20} color="#FDE68A" />
            <T variant="h3" color="#fff" style={{ flex: 1 }}>
              {t('friends.inviteFriends')}
            </T>
            <IconButton icon="close" color="#fff" onPress={onClose} />
          </LinearGradient>
          <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}>
            {friends.isLoading ? <ActivityIndicator color={colors.primaryText ?? colors.primary} /> : null}
            {!friends.isLoading && !list.length ? (
              <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg }}>
                <T variant="smallBold" center>
                  {friends.data?.friends.length ? t('friends.allHere') : t('friends.noneYet')}
                </T>
                {!friends.data?.friends.length ? (
                  <T variant="tiny" muted center>
                    {t('friends.howToAdd')}
                  </T>
                ) : null}
              </View>
            ) : null}
            {list.map((f) => (
              <View key={f.id} style={[styles.inviteRow, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
                <Avatar avatarKey={f.avatarKey} size={40} />
                <View style={{ flex: 1 }}>
                  <T variant="bodyMedium" numberOfLines={1}>
                    {f.name}
                  </T>
                  <T variant="tiny" color={f.playing ? colors.success : colors.textMuted}>
                    {f.playing ? `● ${t('friends.playingNow')}` : t('friends.notPlaying')}
                  </T>
                </View>
                {invited[f.id] ? (
                  <View style={[styles.invitedPill, { borderColor: colors.success }]}>
                    <Ionicons name="checkmark" size={14} color={colors.success} />
                    <T variant="tiny" color={colors.success} style={{ fontFamily: fonts.bold }}>
                      {t('friends.invitedShort')}
                    </T>
                  </View>
                ) : (
                  <Button small title={t('friends.invite')} icon="paper-plane" loading={busy === f.id} onPress={() => invite(f)} />
                )}
              </View>
            ))}
            {!friends.isLoading ? (
              <Pressable
                onPress={withTap(() => {
                  onClose();
                  // the full list keeps the Invite buttons for this game (owner, 2026-12-29)
                  navigation.navigate('Friends', { invite: { kind, targetId, memberIds } });
                })}
                style={styles.manageLink}
              >
                <T variant="smallBold" color={colors.primaryText ?? colors.primary}>
                  {t('friends.manage')}
                </T>
                <Ionicons name="chevron-forward" size={14} color={colors.primaryText ?? colors.primary} />
              </Pressable>
            ) : null}
            <T variant="tiny" muted center>
              {kind === 'room' ? t('friends.inviteNoteRoom') : t('friends.inviteNoteParty')}
            </T>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────── lists (Home + Friends screen)

export function InviteCard({ inv, onJoin, joining, onDismiss }: { inv: FriendInvite; onJoin: () => void; joining: boolean; onDismiss: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const look = inv.partyKind ? PARTY_LOOK[inv.partyKind] : null;
  const game = inv.kind === 'room' ? t('friends.housie') : t(`party.${inv.partyKind}.title`);
  const place = inv.title || (inv.kind === 'room' ? game : t('friends.theirGame', { name: inv.fromName }));
  return (
    <LinearGradient colors={look ? [look.colors[0], look.colors[1]] : [...accentGradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.inviteCard}>
      <View style={styles.inviteTop}>
        <Avatar avatarKey={inv.fromAvatar} size={38} ring="#FDE68A" />
        <View style={{ flex: 1 }}>
          <T variant="tiny" color="rgba(255,255,255,0.85)" numberOfLines={1}>
            {t('friends.invitedYou', { name: inv.fromName })}
          </T>
          <T variant="bodyMedium" color="#fff" numberOfLines={1}>
            {look ? `${look.emoji} ` : '🎱 '}
            {place}
          </T>
          <T variant="tiny" color="rgba(255,255,255,0.8)" numberOfLines={1}>
            {game}
          </T>
        </View>
        <Pressable onPress={withTap(onDismiss)} hitSlop={10} style={styles.inviteX}>
          <Ionicons name="close" size={16} color="#fff" />
        </Pressable>
      </View>
      <Button small title={t('friends.joinNow')} icon="enter" variant="gold" loading={joining} onPress={onJoin} />
    </LinearGradient>
  );
}

export function RequestRow({ req, onAccept, onDecline, busy }: { req: FriendRequest; onAccept: () => void; onDecline: () => void; busy: boolean }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  return (
    <View style={[styles.requestRow, { borderColor: colors.border }]}>
      <GlassSheen radius={radius.lg} />
      <Avatar avatarKey={req.avatarKey} size={42} />
      <View style={{ flex: 1 }}>
        <T variant="bodyMedium" numberOfLines={1}>
          {req.name}
        </T>
        <T variant="tiny" muted>
          {t('friends.wantsToBeFriend')}
        </T>
      </View>
      {busy ? (
        <ActivityIndicator color={colors.primaryText ?? colors.primary} />
      ) : (
        <Row gap={6}>
          <Pressable onPress={withTap(onDecline)} style={[styles.roundBtn, { borderColor: colors.border }]} hitSlop={4}>
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </Pressable>
          <Pressable onPress={withTap(onAccept)} hitSlop={4}>
            <LinearGradient colors={['#FDE68A', '#F5B700']} style={styles.roundBtn}>
              <Ionicons name="checkmark" size={18} color="#3B1D00" />
            </LinearGradient>
          </Pressable>
        </Row>
      )}
    </View>
  );
}

/** A friend as a small card (Home row) — photo with a "playing" dot, first name. */
export function FriendChip({ friend, onPress }: { friend: Friend; onPress: () => void }) {
  const { colors } = useThemeColors();
  return (
    <Pressable onPress={withTap(onPress)} style={({ pressed }) => [styles.friendChip, { borderColor: colors.border }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <GlassSheen radius={radius.lg} />
      {/* A fixed box with room round the photo, so a premium ring (it reaches past the photo) is never cut. */}
      <View style={styles.chipPhoto}>
        <Avatar avatarKey={friend.avatarKey} size={44} />
        {friend.playing ? <View style={[styles.liveDot, { borderColor: colors.surface, backgroundColor: colors.success }]} /> : null}
      </View>
      <T variant="smallBold" numberOfLines={1} style={{ maxWidth: 78 }} center>
        {friend.name.split(' ')[0]}
      </T>
    </Pressable>
  );
}

/** Accept / decline requests and accept / dismiss invites, shared by Home and the Friends screen. */
export function useFriendActions() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const [busy, setBusy] = useState<string | null>(null);
  const respond = async (req: FriendRequest, accept: boolean) => {
    setBusy(req.id);
    try {
      await friendService.respond(req.id, accept);
      qc.setQueryData(['friendStatus', req.id], accept ? 'friends' : 'none');
      if (accept) showToast({ variant: 'success', title: t('friends.nowFriends', { name: req.name }) });
    } catch (e) {
      showToast({ variant: 'error', title: errorMessage(e) });
    } finally {
      setBusy(null);
      qc.invalidateQueries({ queryKey: friendsKey });
    }
  };
  const dismiss = async (inv: FriendInvite) => {
    qc.setQueryData(friendsKey, (old: Awaited<ReturnType<typeof friendService.list>> | undefined) =>
      old ? { ...old, invites: old.invites.filter((i) => i.id !== inv.id) } : old,
    );
    await friendService.dismissInvite(inv.id).catch(() => undefined);
  };
  return { busy, respond, dismiss };
}

const styles = StyleSheet.create({
  invEdge: { borderRadius: radius.lg + 2, padding: 1.5 },
  invCard: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingHorizontal: 12, paddingVertical: 10, borderRadius: radius.lg, overflow: 'hidden' },
  invFaces: { flexDirection: 'row', alignItems: 'center', minWidth: 40 },
  invFace: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1.5, borderColor: '#FDE68A' },
  invDot: { position: 'absolute', right: -1, bottom: -1, width: 11, height: 11, borderRadius: 6, backgroundColor: '#22C55E', borderWidth: 2, borderColor: '#0B0B12' },
  invIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FDE68A' },
  invPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, height: 32, borderRadius: 16, borderWidth: 1, borderColor: '#FFF7CC' },
  invPillText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#3B1D00' },
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  card: { borderRadius: radius.xl, overflow: 'hidden' },
  cover: { height: 92 },
  close: { position: 'absolute', top: 4, right: 4 },
  body: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, marginTop: -48 },
  photo: { borderWidth: 3, borderRadius: 999, padding: 3 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch', marginTop: spacing.xs },
  stat: { flexGrow: 1, flexBasis: '45%', borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, paddingVertical: 10, paddingHorizontal: 12, overflow: 'hidden' },
  statBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  chipPhoto: { width: 72, height: 70, alignItems: 'center', justifyContent: 'center' },
  removeBtn: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 46, marginTop: spacing.sm, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(248,113,113,0.6)', overflow: 'hidden' },
  removeIcon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  removeLink: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: spacing.sm },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, overflow: 'hidden', maxHeight: '75%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.lg, paddingRight: spacing.sm, paddingVertical: spacing.sm },
  inviteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.sm },
  invitedPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6 },
  manageLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: spacing.sm },
  inviteCard: { width: 260, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm, borderWidth: 1, borderColor: 'rgba(253,230,138,0.55)' },
  inviteTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  inviteX: { width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  requestRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.sm },
  roundBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  friendChip: { width: 92, alignItems: 'center', gap: 6, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, paddingVertical: spacing.sm, paddingHorizontal: 6 },
  liveDot: { position: 'absolute', right: 12, bottom: 10, width: 14, height: 14, borderRadius: 7, borderWidth: 2.5 },
});
