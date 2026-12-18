import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, IconButton, Screen, Segmented, T } from '@/components/ui';
import { standingsKey } from '@/hooks/useRoom';
import { PastPlayers } from './parts/PastPlayers';
import { useStandingsShare } from '@/components/StandingsShare';
import { useMe } from '@/hooks/useMe';
import { roomService } from '@/services/roomService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { spacing } from '@/theme';
import type { ScreenProps } from '@/navigation/types';
import { StandingsList } from './parts/StandingsList';
import { GameResultsList } from './parts/ResultsCard';

/**
 * A room this player played in but has left (or was removed from): their standings and the
 * game-by-game table stay visible here — read only — until the room is cleaned up.
 */
export function RoomHistoryScreen({ route, navigation }: ScreenProps<'RoomHistory'>) {
  const { roomId, title, stakeMode } = route.params;
  const { t } = useTranslation();
  const qc = useQueryClient();
  const me = useMe();
  const standings = useStandingsShare(roomId, title);
  const rows = useQuery({ queryKey: standingsKey(roomId), queryFn: () => roomService.getStandings(roomId) });
  // Played at least one game here: the Players tab too (add friends from the room's players).
  const played = !!me.data && !!rows.data?.some((r) => r.userId === me.data!.id && r.games > 0);
  // Game (every played game as a folding card) · Players · Standings, like the room itself (owner, 2026-12-17).
  const [tab, setTab] = useState<'game' | 'standings' | 'players'>('game');
  const remove = useMutation({
    mutationFn: () => roomService.hideRoom(roomId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['myRooms'] });
      showToast({ variant: 'success', title: t('room.removedFromMine') });
      navigation.goBack();
    },
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });
  return (
    <Screen scroll title={title} right={<IconButton icon="share-social" color="#fff" onPress={standings.share} />}>
      {standings.element}
      <Card style={{ padding: spacing.md, marginBottom: spacing.md }}>
        <T variant="small" muted>
          {t('room.historyNote')}
        </T>
      </Card>
      <View style={{ marginBottom: spacing.md }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'game', label: t('room.tabPlay') },
            ...(played ? [{ value: 'players' as const, label: `${t('room.tabPlayers')} (${rows.data?.filter((r) => r.games > 0).length ?? 0})` }] : []),
            { value: 'standings', label: t('room.tabStandings') },
          ]}
        />
      </View>
      {me.data && tab === 'game' ? <GameResultsList roomId={roomId} meId={me.data.id} onlyMine /> : null}
      {me.data && played && tab === 'players' ? <PastPlayers rows={rows.data ?? []} meId={me.data.id} /> : null}
      {me.data && tab === 'standings' ? <StandingsList roomId={roomId} meId={me.data.id} settle roomName={title} stakeMode={stakeMode} /> : null}
      <View style={{ marginTop: spacing.lg }}>
        <Button title={t('room.delete')} variant="ghost" icon="trash-outline" loading={remove.isPending} onPress={() => remove.mutate()} />
      </View>
    </Screen>
  );
}
