import { GlassSheen } from '@/components/GlassSheen';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Avatar } from '@/components/Avatar';
import { PrizeList } from '@/components/PrizeList';
import { formatRupees } from '@/components/Money';
import { isFreeRoom } from '@/state/stakeStore';
import { Card, Loading, Row, T } from '@/components/ui';
import { roomService } from '@/services/roomService';
import { accentGradient, fonts, radius, spacing, useThemeColors } from '@/theme';
import { withTap } from '@/services/sounds';
import { NetAmount } from './StandingsList';

/** One finished game: each player's +/− first, then who won which prize. */
export function ResultsCard({ gameId, meId, highlight, bare }: { gameId: string; meId?: string; highlight?: string; bare?: boolean }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const results = useQuery({ queryKey: ['results', gameId], queryFn: () => roomService.getResults(gameId) });
  if (results.isLoading) return <Loading />;
  if (!results.data) return null;
  const r = results.data;
  const Wrap = bare ? View : Card;
  return (
    <Wrap style={bare ? { gap: spacing.sm } : { borderColor: colors.gold, borderWidth: 2, gap: spacing.sm }}>
      {highlight ? (
        <T variant="smallBold" color={colors.pink}>
          {highlight}
        </T>
      ) : null}
      <Row style={{ justifyContent: bare ? 'flex-end' : 'space-between' }}>
        {bare ? null : <T variant="h2">🏁 {t('results.title', { n: r.gameNo })}</T>}
        {isFreeRoom() ? null : (
          <T variant="smallBold" color={colors.goldDark}>
            {t('lobby.pot')} {formatRupees(r.pot)}
          </T>
        )}
      </Row>
      <View style={{ gap: 6 }}>
        {(r.players ?? []).map((p) => (
          <Row key={p.userId}>
            <Avatar avatarKey={p.avatarKey} size={28} />
            <T variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }} color={p.userId === meId ? (colors.primaryText ?? colors.primary) : undefined}>
              {p.userId === meId ? t('common.you') : p.name}
            </T>
            <T variant="tiny" muted>
              🎫 {p.tickets}
            </T>
            {isFreeRoom() ? null : <NetAmount value={p.net} size={16} />}
          </Row>
        ))}
      </View>
      <PrizeList
        compact
        rows={r.prizes.map((p) => ({
          prize: p.prize,
          amount: Number(p.amount),
          status: p.status,
          winners: p.winners.map((w) => ({ name: w.name, avatarKey: w.avatarKey, isMe: w.userId === meId, amount: Number(w.amount ?? 0) })),
        }))}
      />
    </Wrap>
  );
}

/**
 * Every finished game of a room, newest first (owner, 2026-12-13): one card per game with a
 * dropdown — Game N, its date and my net on the header, the full results inside. All start closed.
 */
export function GameResultsList({ roomId, meId, onlyMine }: { roomId: string; meId?: string; /** Only the games I played (a room I left). */ onlyMine?: boolean }) {
  const { t, i18n } = useTranslation();
  const ledger = useQuery({ queryKey: ['standings', roomId, 'ledger'], queryFn: () => roomService.getLedger(roomId) });
  const [open, setOpen] = useState<string | null>(null);
  if (ledger.isLoading) return <Loading />;
  const games = [...(ledger.data ?? [])]
    .filter((g) => !onlyMine || g.rows.some((r) => r.userId === meId))
    .sort((a, b) => b.gameNo - a.gameNo);
  if (!games.length) return null;
  const openId = open;
  return (
    <View style={{ gap: spacing.sm }}>
      <T variant="h2">{t('results.allGames')}</T>
      {games.map((g) => (
        <GameFold
          key={g.gameId}
          gameId={g.gameId}
          gameNo={g.gameNo}
          date={new Date(g.finishedAt).toLocaleString(i18n.language === 'te' ? 'te-IN' : 'en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
          net={meId ? g.rows.find((r) => r.userId === meId)?.net : undefined}
          open={openId === g.gameId}
          onToggle={() => setOpen(openId === g.gameId ? null : g.gameId)}
          meId={meId}
        />
      ))}
    </View>
  );
}

/**
 * The last game's results in the next game's lobby (owner, 2026-12-25): a dropdown like the ended-room
 * list — Game N, "next game" line and my net on the header, closed at first, the results open inside it.
 */
export function LastGameResults({ gameId, meId, highlight }: { gameId: string; meId?: string; highlight?: string }) {
  const results = useQuery({ queryKey: ['results', gameId], queryFn: () => roomService.getResults(gameId) });
  const [open, setOpen] = useState(false);
  if (results.isLoading) return <Loading />;
  const r = results.data;
  if (!r) return null;
  const net = meId ? r.players?.find((p) => p.userId === meId)?.net : undefined;
  return <GameFold gameId={gameId} gameNo={r.gameNo} date={highlight ?? ''} net={net} open={open} onToggle={() => setOpen((o) => !o)} meId={meId} />;
}

function GameFold({ gameId, gameNo, date, net, open, onToggle, meId }: { gameId: string; gameNo: number; date: string; net?: number; open: boolean; onToggle: () => void; meId?: string }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  return (
    <View style={[styles.fold, { backgroundColor: 'transparent', borderColor: open ? colors.gold : colors.border }]}>
      <GlassSheen radius={radius.lg} />
      <Pressable onPress={withTap(onToggle)} style={({ pressed }) => [styles.foldHead, pressed && { opacity: 0.8 }]}>
        <LinearGradient colors={[accentGradient[0], accentGradient[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.foldNo}>
          <T style={styles.foldNoText} maxFontSizeMultiplier={1}>
            {gameNo}
          </T>
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T variant="h3" numberOfLines={1}>
            {t('results.title', { n: gameNo })}
          </T>
          <T variant="tiny" muted numberOfLines={1}>
            {date}
          </T>
        </View>
        {net !== undefined && !isFreeRoom() ? <NetAmount value={net} size={15} /> : null}
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
      </Pressable>
      {open ? (
        <View style={[styles.foldBody, { borderTopColor: colors.border }]}>
          <ResultsCard gameId={gameId} meId={meId} bare />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fold: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  foldHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  foldNo: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  foldNoText: { color: '#fff', fontFamily: fonts.bold, fontSize: 16, includeFontPadding: false },
  foldBody: { borderTopWidth: 1, padding: spacing.md },
});
