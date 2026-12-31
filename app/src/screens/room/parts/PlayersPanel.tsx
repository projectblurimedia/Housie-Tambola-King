import { GlassSheen } from '@/components/GlassSheen';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Avatar } from '@/components/Avatar';
import { NameBadge } from '@/components/NameBadge';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { ConfirmModal } from '@/components/ConfirmModal';
import { ModActions } from '@/components/ModActions';
import { FriendButton } from '@/components/Friends';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { Button, Card, IconButton, Row, Spacer, T } from '@/components/ui';
import { roomKey } from '@/hooks/useRoom';
import { roomService } from '@/services/roomService';
import { withTap } from '@/services/sounds';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { Me, RoomMember, RoomState } from '@/types/api';

/**
 * Players tab (lobby and live game): join requests for the host, every player, and — tapping a
 * player — their profile card. The host's card for another player has "Make host" (owner,
 * 2026-12-09), so the host can hand the room over and then leave mid-series.
 */
export function PlayersPanel({ state, me }: { state: RoomState; me: Me }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const { room } = state;
  const isHost = room.hostId === me.id;
  const respond = useMutation({
    mutationFn: ({ userId, accept }: { userId: string; accept: boolean }) => roomService.respondJoin(room.id, userId, accept),
    onSuccess: () => qc.invalidateQueries({ queryKey: roomKey(room.id) }),
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });
  const running = state.game?.status === 'running';
  const [profile, setProfile] = useState<RoomMember | null>(null);
  const [confirmHost, setConfirmHost] = useState<RoomMember | null>(null);
  const transfer = useMutation({
    mutationFn: (userId: string) => roomService.transferHost(room.id, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: roomKey(room.id) }),
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });
  const canHandOver = isHost && room.status !== 'ended';

  return (
    <View style={{ gap: spacing.sm }}>
      {isHost && state.joinRequests.length ? (
        <>
          <T variant="h3">{t('join.requestsTitle', { count: state.joinRequests.length })}</T>
          {running ? (
            <T variant="tiny" muted>
              {t('join.acceptMidGame')}
            </T>
          ) : null}
          {state.joinRequests.map((r) => (
            <Card key={r.userId} style={{ paddingVertical: spacing.sm, borderColor: colors.pink }}>
              <Row>
                <Avatar avatarKey={r.avatarKey} size={44} />
                <T variant="h3" numberOfLines={1} style={{ flex: 1 }}>
                  {r.name}
                </T>
                <IconButton icon="close-circle" size={32} color={colors.error} onPress={() => respond.mutate({ userId: r.userId, accept: false })} />
                <IconButton icon="checkmark-circle" size={32} color={colors.success} onPress={() => respond.mutate({ userId: r.userId, accept: true })} />
              </Row>
            </Card>
          ))}
          <Spacer h={spacing.sm} />
        </>
      ) : null}

      <T variant="h3">{t('room.players', { count: room.memberCount, max: room.maxPlayers })}</T>
      {state.members.map((m) => (
        <Pressable key={m.userId} onPress={withTap(() => setProfile(m))!} style={({ pressed }) => pressed && { opacity: 0.85 }}>
          <Card style={[{ paddingVertical: spacing.sm }, m.userId === room.hostId ? { borderColor: colors.gold, borderWidth: 1.5, marginTop: 6, paddingTop: spacing.sm + 3 } : null]}>
            {m.userId === room.hostId ? (
              // Host tag sits on the card's top border, at the left (owner, 2026-12-11)
              <LinearGradient colors={['#FDE68A', '#F5B700']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.rowHostTag, { borderColor: colors.surface }]}>
                <T maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={styles.rowHostText}>
                  👑 {t('room.host')}
                </T>
              </LinearGradient>
            ) : null}
            <Row>
              {/* a box with room round the photo, so a premium ring stays inside the card (owner, 2026-12-25) */}
              <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
                <Avatar avatarKey={m.avatarKey} size={44} ring={m.userId === room.hostId ? colors.gold : undefined} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <T variant="h3" numberOfLines={1}>
                  {m.name}
                  {m.userId === me.id ? ` (${t('common.you')})` : ''}
                </T>
                <NameBadge avatarKey={m.avatarKey} size="xs" />
              </View>
              {state.game?.status === 'lobby' ? (
                <T variant="smallBold" color={m.tickets ? colors.success : colors.textMuted}>
                  {m.tickets ? (state.game.phase !== 'ready' && m.userId !== me.id ? `✓ ${t('lobby.ticketsTaken')}` : `🎫 ${m.tickets}`) : t('lobby.noTicketsYet')}
                </T>
              ) : running ? (
                <T variant="tiny" color={m.tickets ? (colors.primaryText ?? colors.primary) : colors.textMuted}>
                  {m.tickets ? `🎫 ${m.tickets}` : t('room.watching')}
                </T>
              ) : null}
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Row>
          </Card>
        </Pressable>
      ))}
      <Spacer />

      <PlayerCard
        member={profile}
        isRoomHost={!!profile && profile.userId === room.hostId}
        isMe={!!profile && profile.userId === me.id}
        hideCount={state.game?.status === 'lobby' && state.game.phase !== 'ready' && !!profile && profile.userId !== me.id}
        canMakeHost={!!profile && canHandOver && profile.userId !== me.id}
        onMakeHost={() => {
          setConfirmHost(profile);
          setProfile(null);
        }}
        onClose={() => setProfile(null)}
      />
      <ConfirmModal
        visible={!!confirmHost}
        icon="ribbon"
        title={t('room.makeHost')}
        message={t('room.makeHostConfirm', { name: confirmHost?.name ?? '' })}
        confirmLabel={t('room.makeHost')}
        onCancel={() => setConfirmHost(null)}
        onConfirm={() => {
          if (confirmHost) transfer.mutate(confirmHost.userId);
          setConfirmHost(null);
        }}
      />
    </View>
  );
}

/** A player's profile card: big ringed photo, name, host badge, tickets; the host sees Make host. */
function PlayerCard({
  member,
  isRoomHost,
  isMe,
  hideCount,
  canMakeHost,
  onMakeHost,
  onClose,
}: {
  member: RoomMember | null;
  isRoomHost: boolean;
  isMe: boolean;
  /** others' ticket counts stay private until the prizes are set (lobby ready step) */
  hideCount?: boolean;
  canMakeHost: boolean;
  onMakeHost: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  return (
    <Modal visible={!!member} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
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
          {member ? (
            <View style={styles.body}>
              <View style={isRoomHost ? { marginBottom: 8 } : null}>
                <View style={[styles.photo, { borderColor: isRoomHost ? colors.gold : colors.surface, backgroundColor: colors.surface }]}>
                  <Avatar avatarKey={member.avatarKey} size={86} />
                </View>
                {isRoomHost ? (
                  <>
                    {/* crown on the ring's top-left, Host tag on the middle of its bottom edge */}
                    <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={[styles.crown, { borderColor: colors.surface }]}>
                      <T maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={{ fontSize: 15, lineHeight: 19 }}>
                        👑
                      </T>
                    </LinearGradient>
                    <View style={styles.hostTagWrap} pointerEvents="none">
                      <LinearGradient colors={['#FDE68A', '#F5B700']} style={[styles.hostTag, { borderColor: colors.surface }]}>
                        <T maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={styles.hostTagText}>
                          {t('room.host')}
                        </T>
                      </LinearGradient>
                    </View>
                  </>
                ) : null}
              </View>
              <T variant="h2" center numberOfLines={2}>
                {member.name}
                {isMe ? ` (${t('common.you')})` : ''}
              </T>
              <View style={{ marginTop: 6 }}>
                <NameBadge avatarKey={member.avatarKey} size="md" center />
              </View>
              <Row gap={8} style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
                  <T variant="tiny" style={{ fontFamily: fonts.semibold }}>
                    {member.tickets ? (hideCount ? `✓ ${t('lobby.ticketsTaken')}` : `🎫 ${member.tickets}`) : t('lobby.noTicketsYet')}
                  </T>
                </View>
              </Row>
              {!isMe ? (
                <View style={{ alignSelf: 'stretch', marginTop: spacing.sm }}>
                  <FriendButton userId={member.userId} name={member.name} />
                </View>
              ) : null}
              {canMakeHost ? (
                <>
                  <Button title={t('room.makeHost')} variant="gold" icon="ribbon" onPress={onMakeHost} style={{ alignSelf: 'stretch', marginTop: spacing.md }} />
                  <T variant="tiny" muted center>
                    {t('room.makeHostTip')}
                  </T>
                </>
              ) : null}
              {!isMe ? (
                <View style={{ alignSelf: 'stretch', marginTop: spacing.sm }}>
                  <ModActions compact target={{ kind: 'player', targetId: member.userId, name: member.name, avatarKey: member.avatarKey }} onBefore={onClose} />
                </View>
              ) : null}
            </View>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  card: { borderRadius: radius.xl, overflow: 'hidden' },
  cover: { height: 92 },
  close: { position: 'absolute', top: 4, right: 4 },
  body: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, marginTop: -48 },
  photo: { borderWidth: 3, borderRadius: 999, padding: 3 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  crown: { position: 'absolute', top: -2, left: -2, width: 32, height: 32, borderRadius: 16, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  rowHostTag: { position: 'absolute', top: -8, left: 14, borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 8, paddingVertical: 0 },
  rowHostText: { fontFamily: fonts.bold, fontSize: 9, lineHeight: 12, color: '#5A2E00', letterSpacing: 0.4 },
  hostTagWrap: { position: 'absolute', left: 0, right: 0, bottom: -11, alignItems: 'center' },
  hostTag: { borderRadius: 999, borderWidth: 2, paddingHorizontal: 12, paddingVertical: 1 },
  hostTagText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, color: '#5A2E00', letterSpacing: 0.6 },
});
