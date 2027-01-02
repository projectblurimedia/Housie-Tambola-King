import { GlassSheen } from '@/components/GlassSheen';
import { EmptyCard } from '@/components/EmptyCard';
import { FriendMark } from '@/components/Friends';
import { openPlayerCard } from '@/state/playerCardStore';
import { useMe } from '@/hooks/useMe';
import { AdTag } from '@/components/AdTag';
import { GoldLine, HeaderStars, StarBox, StarScope } from '@/components/HeaderStars';
import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import type { ScreenProps } from '@/navigation/types';
import { ConfirmModal } from '@/components/ConfirmModal';
import { partyService } from '@/services/partyService';
import { showToast } from '@/state/toastStore';
import { errorMessage } from '@/localization/errorMessages';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { BackButton, Card, Row, T } from '@/components/ui';
import { SectionHeading } from '@/screens/home/HomeScreen';
import { fonts, radius, spacing, ThemeOverride, useThemeColors } from '@/theme';
import { useSessionStore } from '@/state/sessionStore';
import type { MyParty, PartyKind, PublicParty } from '@/services/partyService';
import { PARTY_LOOK, PARTY_THEME } from './Premium';
import { withTap } from '@/services/sounds';

/**
 * Party games' lists drawn like Housie's Home (owner, 2026-11-30): a public game = Housie's public
 * room card (coloured band, title, seats bar, price chip, Join), my game = Housie's My rooms row
 * (gradient tile, title, chips, status pill). Colours are the game's own.
 */

/** What a game costs to play: Free, 🪙 entry coins or ₹ amount (score only). */
function priceOf(p: PublicParty, t: (k: string) => string) {
  if (p.stake === 'coins') return `🪙 ${p.entry}`;
  if (p.stake === 'amount') return `₹${p.amount ?? 0}`;
  return t('create.stake_free');
}

export function PartyPublicCard({ game, onJoin, wide = false, ad = false, mine }: { game: PublicParty; onJoin: () => void; wide?: boolean; ad?: boolean; mine?: 'lobby' | 'playing' }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const look = PARTY_LOOK[game.kind];
  const full = game.players >= game.max;
  const fill = Math.min(1, game.players / Math.max(1, game.max));
  return (
    <Pressable
      onPress={withTap(onJoin)}
      style={({ pressed }) => [
        styles.pubCard,
        wide ? { width: '100%' } : null,
        { backgroundColor: 'transparent', borderColor: colors.border, transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
      <GlassSheen radius={radius.lg + 2} />
      <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pubBand}>
        <Row gap={6}>
          <View style={styles.pubBandIcon}>
            <T style={{ fontSize: 13, lineHeight: 17 }} maxFontSizeMultiplier={1}>
              {look.emoji}
            </T>
          </View>
          <T variant="smallBold" color="#fff">
            {t(`party.${game.kind}.title`)}
          </T>
        </Row>
        <View style={[styles.pubStatus, { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
          <T variant="tiny" color="#fff">
            {mine === 'playing' ? t('status.running') : mine ? t('status.lobby') : t('status.open')}
          </T>
        </View>
      </LinearGradient>

      <View style={{ padding: spacing.md, gap: 8 }}>
        <Row gap={8}>
          <Avatar avatarKey={game.hostAvatar} size={26} />
          <View style={{ flexShrink: 1 }}>
            <T variant="h3" numberOfLines={1}>
              {game.title || t('party.hostedBy', { name: game.host })}
            </T>
            {game.title ? (
              <T variant="tiny" muted numberOfLines={1}>
                {t('party.hostedBy', { name: game.host })}
              </T>
            ) : null}
          </View>
        </Row>
        <View style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={4}>
              <Ionicons name="people" size={13} color={colors.textMuted} />
              <T variant="tiny" muted>
                {t('join.players', { count: game.players, max: game.max })}
              </T>
            </Row>
            {full ? (
              <T variant="tiny" color={colors.error}>
                {t('join.full')}
              </T>
            ) : null}
          </Row>
          <View style={[styles.pubBar, { backgroundColor: colors.surfaceAlt }]}>
            <View style={{ width: `${fill * 100}%`, height: '100%', borderRadius: 3, backgroundColor: full ? colors.error : colors.success }} />
          </View>
        </View>
        <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
          <View style={[styles.pubPrice, { backgroundColor: 'rgba(0,0,0,0.35)', borderColor: 'rgba(253,230,138,0.75)' }]}>
            <T variant="smallBold" color="#FDE68A">
              {priceOf(game, t)}
            </T>
          </View>
          <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pubJoin}>
            <T variant="tiny" color="#fff">
              {mine ? t('party.openGame') : t('join.join')}
            </T>
            {ad && !mine ? <AdTag /> : <Ionicons name="chevron-forward" size={12} color="#fff" />}
          </LinearGradient>
        </Row>
      </View>
    </Pressable>
  );
}

/** "02/12 · 18:40" */
const when = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} · ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const winnerNames = (g: MyParty) =>
  (g.winners ?? [])
    .map((id) => g.standings?.find((s) => s.userId === id)?.name ?? '')
    .filter(Boolean)
    .join(' & ');
const keyOf = (g: MyParty) => g.historyId ?? g.id ?? g.code;

/**
 * A finished game's result (owner, 2026-12-01: party games are kept like Housie rooms): who
 * played, places and scores (or game wins), and Remove from Your games.
 */
function PartyResult({ game, onClose }: { game: MyParty | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const kind = (game?.kind ?? 'show') as PartyKind;
  const look = PARTY_LOOK[kind];
  const board = kind === 'ludo' || kind === 'rush';
  const rows = game?.standings ?? [];
  const meId = useMe().data?.id;
  const winners = game?.winners ?? [];
  const MEDAL = ['🥇', '🥈', '🥉'];
  const remove = async () => {
    if (!game?.historyId) return;
    setBusy(true);
    try {
      await partyService.hideHistory(game.historyId);
      qc.setQueryData<MyParty[]>(['myParties'], (old) => (old ?? []).filter((g) => g.historyId !== game.historyId));
      qc.invalidateQueries({ queryKey: ['myParties'] });
      setAsk(false);
      onClose();
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal visible={game !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.resBackdrop} onPress={onClose}>
        <Pressable style={[styles.resCard, { backgroundColor: 'transparent', marginBottom: insets.bottom + spacing.lg }]} onPress={(e) => e.stopPropagation()}>
          <GlassSheen radius={22} />
          <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.resHead}>
            <HeaderStars few />
            <GoldLine />
            <View style={styles.resBadge}>
              <T style={{ fontSize: 22, lineHeight: 28 }} maxFontSizeMultiplier={1}>
                {look.emoji}
              </T>
            </View>
            <View style={{ flex: 1 }}>
              <T variant="h3" color="#fff" numberOfLines={1}>
                {game?.title || (game?.host ? t('party.hostGame', { name: game.host }) : t(`party.${kind}.title`))}
              </T>
              <T variant="tiny" color="rgba(255,255,255,0.85)">
                {t(`party.${kind}.title`)} · {t('party.resultTitle')}
                {game?.finishedAt ? ` · ${when(game.finishedAt)}` : ''}
              </T>
            </View>
            <Pressable onPress={withTap(onClose)} hitSlop={8} style={styles.resClose} accessibilityLabel={t('common.close')}>
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>
          </LinearGradient>
          <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ padding: spacing.md, gap: 6 }}>
            {rows.map((r, i) => {
              const won = winners.includes(r.userId);
              return (
                <Pressable
                  key={r.userId}
                  disabled={r.userId === meId}
                  onPress={withTap(() => openPlayerCard({ userId: r.userId, name: r.name, avatarKey: r.avatarKey }))}
                  style={({ pressed }) => (pressed ? { opacity: 0.85 } : null)}
                >
                <Row gap={spacing.sm} style={[styles.resRow, { backgroundColor: won ? 'rgba(245,183,0,0.12)' : colors.surfaceAlt, borderColor: won ? 'rgba(245,183,0,0.6)' : 'transparent' }]}>
                  <T style={{ width: 28, textAlign: 'center', fontSize: 18, lineHeight: 24 }} maxFontSizeMultiplier={1}>
                    {won ? '🏆' : !board && i < 3 && !r.left ? MEDAL[i] : `${i + 1}`}
                  </T>
                  <Avatar avatarKey={r.avatarKey} size={32} />
                  <View style={{ flex: 1 }}>
                    <T variant="bodyMedium" numberOfLines={1}>
                      {r.name}
                    </T>
                    {r.left ? (
                      <T variant="tiny" color={colors.error}>
                        {t('party.leftGame')}
                      </T>
                    ) : null}
                  </View>
                  <T variant="smallBold" color={won ? colors.goldDark : colors.text}>
                    {board ? (game?.rounds ?? 1) > 1 ? t('party.winsN', { count: r.wins }) : '' : r.score ? r.score.toLocaleString('en-IN') : ''}
                  </T>
                  {r.userId !== meId ? <FriendMark userId={r.userId} size={15} /> : null}
                </Row>
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable onPress={withTap(() => setAsk(true))} style={({ pressed }) => [styles.resRemove, pressed && { opacity: 0.85 }]}>
            <Ionicons name="trash-outline" size={18} color="#EF4444" />
            <T variant="bodyMedium" color="#EF4444">
              {t('party.removeFromList')}
            </T>
          </Pressable>
        </Pressable>
      </Pressable>
      <ConfirmModal
        visible={ask}
        icon="trash"
        gradient={look.colors}
        title={t('party.removeGameTitle')}
        message={t('party.removeGameMessage')}
        confirmLabel={t('party.remove')}
        loading={busy}
        onConfirm={remove}
        onCancel={() => setAsk(false)}
      />
    </Modal>
  );
}

export function PartyGameRow({ game, onPress }: { game: MyParty; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const look = PARTY_LOOK[game.kind as PartyKind];
  const live = game.status === 'playing';
  const meId = useSessionStore((x) => x.session?.user.id);
  // A finished game: my result (🏆 You won / #2 of 4) or who won — like Housie's kind chip.
  const result = (() => {
    if (!game.historyId) return null;
    const rows = game.standings ?? [];
    if (meId && (game.winners ?? []).includes(meId)) return { won: true, text: `🏆 ${t('party.youWon').replace(/!$/, '')}` };
    const board = game.kind === 'ludo' || game.kind === 'rush';
    const at = rows.findIndex((r) => r.userId === meId);
    if (!board && at >= 0) return { won: false, text: t('party.placeOf', { n: at + 1, total: rows.length }) };
    const w = winnerNames(game);
    return w ? { won: false, text: `🏆 ${w}` } : null;
  })();
  // Live = green, ended = grey, waiting in the lobby = the game's colour (like Housie).
  const statusColor = live ? colors.success : game.status === 'finished' ? colors.textMuted : (colors.primaryText ?? colors.primary);
  return (
    <Card onPress={onPress} style={styles.roomCard}>
      <Row gap={spacing.md}>
        <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.roomTile}>
          <T style={{ fontSize: 22, lineHeight: 28 }} maxFontSizeMultiplier={1}>
            {look.emoji}
          </T>
        </LinearGradient>
        <View style={{ flex: 1, gap: 5 }}>
          <Row gap={6}>
            <T variant="h3" numberOfLines={1} style={{ flexShrink: 1 }}>
              {game.title || (game.host ? t('party.hostGame', { name: game.host }) : t(`party.${game.kind}.title`))}
            </T>
            {game.isHost ? <T style={{ fontSize: 14, lineHeight: 18 }}>👑</T> : null}
          </Row>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {game.title || game.host ? (
              <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
                <T variant="tiny" color="#fff" style={{ fontFamily: fonts.semibold }}>
                  {t(`party.${game.kind}.title`)}
                </T>
              </LinearGradient>
            ) : null}
            <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="people" size={11} color={colors.textMuted} />
              <T variant="tiny" muted>
                {game.players}
              </T>
            </View>
            {result ? (
              <LinearGradient colors={result.won ? ['#F5B700', '#B87400'] : look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
                <T variant="tiny" color="#fff" numberOfLines={1} style={{ fontFamily: fonts.semibold }}>
                  {result.text}
                </T>
              </LinearGradient>
            ) : null}
          </Row>
        </View>
        <View style={[styles.statusPill, { borderColor: statusColor }]}>
          {live ? <View style={[styles.liveDot, { backgroundColor: statusColor }]} /> : null}
          <T variant="tiny" color={statusColor}>
            {live ? t('game.live') : t(`party.status_${game.status}`)}
          </T>
        </View>
      </Row>
    </Card>
  );
}

// Cards peeking out under the front one, like a stack of iPhone notifications (as Housie's My rooms).
const PEEK_CARDS = 2;
const PEEK_OFFSET = 9;
const PEEK_SHRINK = 0.05;

/** "Your games": heading with See all · N, the latest game in front and up to two peeking behind. */
export function PartyGamesStack({ kind, games, onOpen, onSeeAll }: { kind: PartyKind; games: MyParty[]; onOpen: (g: MyParty) => void; onSeeAll: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const look = PARTY_LOOK[kind];
  const [frontHeight, setFrontHeight] = useState(0);
  const [result, setResult] = useState<MyParty | null>(null);
  const open = (g: MyParty) => (g.historyId ? setResult(g) : onOpen(g));
  const front = games[0];
  const behind = games.slice(1, 1 + PEEK_CARDS);
  return (
    <View style={{ marginTop: spacing.xl }}>
      <SectionHeading
        icon="albums"
        title={t('party.yourGames')}
        count={games.length || undefined}
        gradient={look.colors}
        onSeeAll={games.length ? onSeeAll : undefined}
      />
      {front ? (
        <View style={{ paddingBottom: behind.length * PEEK_OFFSET }}>
          {frontHeight > 0
            ? behind
                .map((g, index) => {
                  const depth = index + 1;
                  return (
                    <View
                      key={keyOf(g)}
                      pointerEvents="none"
                      style={[
                        styles.peek,
                        {
                          height: frontHeight,
                          backgroundColor: 'transparent',
                          borderColor: 'transparent',
                          opacity: depth === 1 ? 0.9 : 0.75,
                          transform: [{ translateY: depth * PEEK_OFFSET }, { scaleX: 1 - depth * PEEK_SHRINK }],
                        },
                      ]}
                    >
                      <GlassSheen radius={radius.lg} />
                    </View>
                  );
                })
                .reverse()
            : null}
          <View onLayout={(e) => setFrontHeight(e.nativeEvent.layout.height)}>
            <PartyGameRow game={front} onPress={() => (games.length > 1 ? onSeeAll() : open(front))} />
          </View>
        </View>
      ) : (
        <EmptyCard icon="albums" title={t('party.yourGamesEmptyTitle')} hint={t('party.yourGamesEmpty')} gradient={look.colors} />
      )}

      <PartyResult game={result} onClose={() => setResult(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  peek: { position: 'absolute', left: 0, right: 0, top: 0, borderRadius: radius.lg, borderWidth: 1.5 },
  listHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.lg },
  pubCard: { width: 240, borderRadius: radius.lg + 2, borderWidth: 1, overflow: 'hidden' },
  pubBand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: 10 },
  pubBandIcon: { width: 24, height: 24, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  pubStatus: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  pubBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  pubPrice: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1 },
  pubJoin: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  roomCard: { paddingVertical: spacing.md, paddingHorizontal: spacing.md },
  roomTile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  resBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', paddingHorizontal: spacing.lg },
  resCard: { borderRadius: 22, overflow: 'hidden' },
  resHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: spacing.md, paddingBottom: spacing.md + 2, overflow: 'hidden' },
  resBadge: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.32)', alignItems: 'center', justifyContent: 'center' },
  resClose: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.32)', alignItems: 'center', justifyContent: 'center' },
  resRow: { borderRadius: 14, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 10 },
  resRemove: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(148,163,184,0.4)' },
});

/**
 * Your games, the full list for one party game (owner, 2026-12-05: Back must undo one step) — a
 * real screen, so Back from a game opened here comes back to this list. A finished game opens its
 * result window here.
 */
export function PartyGamesScreen({ navigation, route }: ScreenProps<'PartyGames'>) {
  const { kind } = route.params;
  return (
    <ThemeOverride colors={PARTY_THEME[kind].palette}>
      <PartyGamesList kind={kind} onBack={() => navigation.goBack()} onOpen={(g) => (g.id ? navigation.navigate('Party', { partyId: g.id, kind: g.kind }) : undefined)} />
    </ThemeOverride>
  );
}

function PartyGamesList({ kind, onBack, onOpen }: { kind: PartyKind; onBack: () => void; onOpen: (g: MyParty) => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const look = PARTY_LOOK[kind];
  const [result, setResult] = useState<MyParty | null>(null);
  const mine = useQuery({ queryKey: ['myParties'], queryFn: partyService.mine });
  const refetch = mine.refetch;
  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch]),
  );
  const games = (mine.data ?? []).filter((g) => g.kind === kind);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.listHeader, { paddingTop: insets.top + 12 }]}>
        <StarScope>
          <HeaderStars top={insets.top} />
          <GoldLine />
          <StarBox>
            <BackButton onPress={onBack} />
          </StarBox>
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            <StarBox>
              <T variant="h2" color="#fff">
                {t('party.yourGames')}
              </T>
            </StarBox>
            <StarBox>
              <T variant="tiny" color="rgba(255,255,255,0.85)">
                {t(`party.${kind}.title`)} · {games.length}
              </T>
            </StarBox>
          </View>
        </StarScope>
      </LinearGradient>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingBottom: insets.bottom + spacing.xl }}>
        {mine.isLoading ? <ActivityIndicator color={colors.primaryText ?? colors.primary} style={{ marginTop: spacing.xl }} /> : null}
        {!mine.isLoading && !games.length ? <EmptyCard icon="albums" title={t('party.yourGamesEmptyTitle')} hint={t('party.yourGamesEmpty')} gradient={look.colors} /> : null}
        {games.map((g) => (
          <PartyGameRow key={keyOf(g)} game={g} onPress={() => (g.historyId ? setResult(g) : onOpen(g))} />
        ))}
      </ScrollView>
      <PartyResult game={result} onClose={() => setResult(null)} />
    </View>
  );
}
