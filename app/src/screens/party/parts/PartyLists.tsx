import { EmptyCard } from '@/components/EmptyCard';
import { GoldLine, HeaderStars, StarBox, StarScope } from '@/components/HeaderStars';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { BackButton, Card, Row, T } from '@/components/ui';
import { SectionHeading } from '@/screens/home/HomeScreen';
import { radius, spacing, useThemeColors } from '@/theme';
import type { MyParty, PartyKind, PublicParty } from '@/services/partyService';
import { PARTY_LOOK } from './Premium';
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

export function PartyPublicCard({ game, onJoin, wide = false }: { game: PublicParty; onJoin: () => void; wide?: boolean }) {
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
        { backgroundColor: colors.surface, borderColor: colors.border, transform: [{ scale: pressed ? 0.97 : 1 }] },
      ]}
    >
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
            {t('status.open')}
          </T>
        </View>
      </LinearGradient>

      <View style={{ padding: spacing.md, gap: 8 }}>
        <Row gap={8}>
          <Avatar avatarKey={game.hostAvatar} size={26} />
          <T variant="h3" numberOfLines={1} style={{ flexShrink: 1 }}>
            {t('party.hostedBy', { name: game.host })}
          </T>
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
          <View style={[styles.pubPrice, { backgroundColor: 'rgba(245,183,0,0.14)' }]}>
            <T variant="smallBold" color={colors.goldDark}>
              {priceOf(game, t)}
            </T>
          </View>
          <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pubJoin}>
            <T variant="tiny" color="#fff">
              {t('join.join')}
            </T>
            <Ionicons name="chevron-forward" size={12} color="#fff" />
          </LinearGradient>
        </Row>
      </View>
    </Pressable>
  );
}

export function PartyGameRow({ game, onPress }: { game: MyParty; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const look = PARTY_LOOK[game.kind as PartyKind];
  const live = game.status === 'playing';
  // Live = green, ended = grey, waiting in the lobby = the game's colour (like Housie).
  const statusColor = live ? colors.success : game.status === 'finished' ? colors.textMuted : colors.primary;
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
              {t(`party.${game.kind}.title`)}
            </T>
            {game.isHost ? <T style={{ fontSize: 14, lineHeight: 18 }}>👑</T> : null}
          </Row>
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="key" size={10} color={colors.textMuted} />
              <T variant="tiny" muted>
                {game.code}
              </T>
            </View>
            <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="people" size={11} color={colors.textMuted} />
              <T variant="tiny" muted>
                {game.players}
              </T>
            </View>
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
export function PartyGamesStack({ kind, games, onOpen }: { kind: PartyKind; games: MyParty[]; onOpen: (g: MyParty) => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const look = PARTY_LOOK[kind];
  const [listOpen, setListOpen] = useState(false);
  const [frontHeight, setFrontHeight] = useState(0);
  const front = games[0];
  const behind = games.slice(1, 1 + PEEK_CARDS);
  return (
    <View style={{ marginTop: spacing.xl }}>
      <SectionHeading
        icon="albums"
        title={t('party.yourGames')}
        count={games.length || undefined}
        gradient={look.colors}
        onSeeAll={games.length ? () => setListOpen(true) : undefined}
      />
      {front ? (
        <View style={{ paddingBottom: behind.length * PEEK_OFFSET }}>
          {frontHeight > 0
            ? behind
                .map((g, index) => {
                  const depth = index + 1;
                  return (
                    <View
                      key={g.id}
                      pointerEvents="none"
                      style={[
                        styles.peek,
                        {
                          height: frontHeight,
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                          opacity: depth === 1 ? 0.9 : 0.7,
                          transform: [{ translateY: depth * PEEK_OFFSET }, { scaleX: 1 - depth * PEEK_SHRINK }],
                        },
                      ]}
                    />
                  );
                })
                .reverse()
            : null}
          <View onLayout={(e) => setFrontHeight(e.nativeEvent.layout.height)}>
            <PartyGameRow game={front} onPress={() => (games.length > 1 ? setListOpen(true) : onOpen(front))} />
          </View>
        </View>
      ) : (
        <EmptyCard icon="albums" title={t('party.yourGamesEmptyTitle')} hint={t('party.yourGamesEmpty')} gradient={look.colors} />
      )}

      <Modal visible={listOpen} transparent animationType="fade" onRequestClose={() => setListOpen(false)} statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: colors.background }}>
          <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.listHeader, { paddingTop: insets.top + 12 }]}>
            <StarScope>
              <HeaderStars top={insets.top} />
              <GoldLine />
              <StarBox>
                <BackButton onPress={() => setListOpen(false)} />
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
            {games.map((g) => (
              <PartyGameRow
                key={g.id}
                game={g}
                onPress={() => {
                  setListOpen(false);
                  onOpen(g);
                }}
              />
            ))}
          </ScrollView>
        </View>
      </Modal>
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
  pubPrice: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  pubJoin: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  roomCard: { paddingVertical: spacing.md, paddingHorizontal: spacing.md },
  roomTile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
});
