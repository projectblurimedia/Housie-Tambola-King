import React, { useEffect, useRef, useState } from 'react';
import { FlatList, View } from 'react-native';
import { PullToRefresh } from '@/components/PullToRefresh';
import { partyService } from '@/services/partyService';
import { toAppError } from '@/services/errors';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@/components/Avatar';
import { BRAND_GRADIENT, ConfirmModal } from '@/components/ConfirmModal';
import { formatRupees } from '@/components/Money';
import { PublicRoomCard } from '@/components/PublicRoomCard';
import { Button, Card, EmptyState, Pill, Row, Screen, Spacer, T, TextField } from '@/components/ui';
import { roomService } from '@/services/roomService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { fonts, radius, spacing, useThemeColors } from '@/theme';
import type { PublicRoomSummary } from '@/types/api';
import { AdBanner } from '@/components/AdBanner';
import { AdTag } from '@/components/AdTag';
import { GlassSheen } from '@/components/GlassSheen';
import { CodeInput } from '@/screens/party/parts/CodeInput';
import { SponsoredCard } from '@/components/SponsoredCard';
import { isSponsored, useAdsStore, withSponsored } from '@/services/ads';
import type { ScreenProps } from '@/navigation/types';
import { showActionAd, useActionAd } from '@/services/ads';

export function JoinRoomScreen({ navigation, route }: ScreenProps<'JoinRoom'>) {
  useAdsStore((s) => s.ready && s.config?.enabled); // sponsored cards appear once ads are ready
  const { t } = useTranslation();
  const showAd = useActionAd();
  const { colors } = useThemeColors();
  const [code, setCode] = useState(route.params?.code ?? '');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [joining, setJoining] = useState<string | null>(null);
  /** Public room waiting for "Join this room?" confirmation. */
  const [confirmRoom, setConfirmRoom] = useState<PublicRoomSummary | null>(null);
  const rooms = useQuery({ queryKey: ['publicRooms'], queryFn: roomService.listPublic, refetchInterval: 8000 });

  // Opened from a shared room link: ask to join at once (then "waiting for the host" as usual).
  const autoJoined = useRef(false);
  useEffect(() => {
    if (route.params?.auto && route.params.code && !autoJoined.current) {
      autoJoined.current = true;
      joinCode();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const joinCode = async () => {
    setError(undefined);
    setLoading(true);
    try {
      const res = await roomService.joinByCode(code);
      if (res.status === 'pending') showToast({ variant: 'info', title: t('join.requestSent') });
      await showActionAd();
      navigation.replace('Room', { roomId: res.roomId });
    } catch (err) {
      // Not a Housie room? It may be a party game's code — same links.
      if (toAppError(err).code === 'ROOM_NOT_FOUND') {
        try {
          const res = await partyService.join(code);
          if (res.status === 'pending') showToast({ variant: 'info', title: t('join.requestSent') });
          await showActionAd();
          navigation.replace('Party', { partyId: res.id, kind: res.kind });
          return;
        } catch (partyErr) {
          if (toAppError(partyErr).code !== 'PARTY_NOT_FOUND') {
            setError(errorMessage(partyErr));
            return;
          }
        }
      }
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const joinPublic = async (room: PublicRoomSummary) => {
    setJoining(room.id);
    try {
      if (!room.isMember) {
        const res = await roomService.joinPublic(room.id);
        if (res.status === 'pending') showToast({ variant: 'info', title: t('join.requestSent') });
      }
      await showActionAd();
      navigation.replace('Room', { roomId: room.id });
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
      rooms.refetch();
    } finally {
      setJoining(null);
      setConfirmRoom(null);
    }
  };

  return (
    <Screen title={t('join.title')}>
      <PullToRefresh refreshing={rooms.isRefetching} onRefresh={() => rooms.refetch()}>
      <FlatList
        data={withSponsored(rooms.data ?? [])}
        keyExtractor={(r) => (isSponsored(r) ? `ad-${r.sponsored}` : r.id)}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        ListHeaderComponent={
          <>
            {/* The same code box as the party games (owner, 2026-12-23): glass card, hint, the dark code pill. */}
            <View style={{ borderRadius: radius.lg, padding: spacing.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
              <GlassSheen radius={radius.lg} />
              <Row style={{ alignItems: 'center', marginBottom: spacing.sm }}>
                <T variant="h3" style={{ flex: 1 }}>{t('join.codeTitle')}</T>
                {showAd ? <AdTag inRow /> : null}
              </Row>
              <T variant="tiny" muted style={{ marginBottom: spacing.sm }}>
                {t('party.joinHint')}
              </T>
              <CodeInput value={code} onChange={(v) => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} onSubmit={joinCode} busy={loading} accent={(colors.primaryText ?? colors.primary)} />
              {error ? (
                <T variant="small" color={colors.error} style={{ marginTop: spacing.sm }}>
                  {error}
                </T>
              ) : null}
            </View>
            <T variant="h2" style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>
              {t('join.publicTitle')}
            </T>
          </>
        }
        ListEmptyComponent={rooms.isLoading ? undefined : <EmptyState icon="earth-outline" title={t('join.empty')} />}
        renderItem={({ item }) =>
          isSponsored(item) ? (
            <SponsoredCard />
          ) : (
            // Same card as the party games' public list (owner, 2026-12-23).
            <PublicRoomCard room={item} wide ad={showAd} busy={joining === item.id} onPress={() => (item.isMember ? joinPublic(item) : setConfirmRoom(item))} />
          )
        }
      />
      </PullToRefresh>
      <AdBanner placement="lists_banner" />
      <ConfirmModal
        visible={confirmRoom !== null}
        icon="enter-outline"
        gradient={BRAND_GRADIENT}
        title={t('join.confirmTitle', { title: confirmRoom?.title ?? '' })}
        message={t('join.confirmMessage', { host: confirmRoom?.hostName ?? '—', price: formatRupees(confirmRoom?.ticketPrice ?? 0), count: confirmRoom?.memberCount ?? 0, max: confirmRoom?.maxPlayers ?? 0 })}
        confirmLabel={t('join.join')}
        loading={joining !== null}
        confirmAd={showAd}
        onConfirm={() => confirmRoom && joinPublic(confirmRoom)}
        onCancel={() => setConfirmRoom(null)}
      />
    </Screen>
  );
}
