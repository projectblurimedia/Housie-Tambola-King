import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useRef, useState } from 'react';
import { withTap } from '@/services/sounds';
import { openPlayerCard } from '@/state/playerCardStore';
import { Animated, Easing, Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as Clipboard from 'expo-clipboard';
import { potShares } from '@/game/engine/party';
import { Avatar } from '@/components/Avatar';
import { CoinIcon } from '@/components/CoinIcon';
import { showToast } from '@/state/toastStore';
import { GOLD_EDGE, PARTY_LOOK, PARTY_THEME, ShineSweep } from './Premium';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Button, Card, Row, T } from '@/components/ui';
import { InviteFriendsButton } from '@/components/Friends';
import { PLAY_LINK_BASE } from '@/constants/config';
import { isBoardGame, PARTY_LIMITS, type PartyPlayer, type PartyState } from '@/services/partyService';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { GameCodeCard } from '@/components/GameCodeCard';

/** Re-renders every half second (countdowns). */
export function useNow(active = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

/** Round x / y + a countdown pill that turns red in the last 5 s. */
export function RoundBar({ state, seconds, label }: { state: PartyState; seconds: number; label?: string }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const urgent = seconds <= 5;
  return (
    <Row style={{ justifyContent: 'space-between', marginBottom: spacing.md }}>
      <View style={[styles.roundPill, { backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name="flag" size={13} color={colors.primaryText ?? colors.primary} />
        <T variant="smallBold">{t('party.roundOf', { n: state.game.roundNo, total: state.game.rounds })}</T>
      </View>
      {label ? (
        <View pointerEvents="none" style={styles.roundLabel}>
          <T variant="smallBold" color="#fff" center numberOfLines={1} style={styles.roundLabelText}>
            {label}
          </T>
        </View>
      ) : null}
      {state.game.deadline ? (
        <View style={[styles.roundPill, { backgroundColor: urgent ? colors.error : colors.primary }]}>
          <Ionicons name="time" size={13} color="#fff" />
          <T variant="smallBold" color="#fff" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {seconds}s
          </T>
        </View>
      ) : null}
    </Row>
  );
}

/** Running totals, best first. */
const MEDALS = ['🥇', '🥈', '🥉'];
const RANK_RING: [string, string][] = [
  ['#FFF1A8', '#D4A017'],
  ['#F1F5F9', '#94A3B8'],
  ['#FED7AA', '#C2410C'],
];

/**
 * The scores (Find the Spy, Show) as a leaderboard: the leader on a gold card with 🥇 and a ring
 * round the photo, 🥈 🥉 next, then the rest; my own row is highlighted; scores sit in gold pills.
 */
export function ScoreStrip({ players, meId, format }: { players: PartyPlayer[]; meId: string; format?: (score: number) => string }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const ranked = [...players].filter((p) => p.active).sort((x, y) => y.score - x.score);
  return (
    <View style={[styles.lbCard, { backgroundColor: 'transparent', borderColor: colors.border }]}>
      <GlassSheen radius={18} />
      <Row gap={6} style={{ marginBottom: 8 }}>
        <Ionicons name="trophy" size={16} color="#D4A017" />
        <T variant="smallBold" muted style={{ letterSpacing: 0.8, flex: 1 }}>
          {t('party.scores').toUpperCase()}
        </T>
      </Row>
      <View style={{ gap: 6 }}>
        {ranked.map((p, i) => {
          const mine = p.userId === meId;
          const lead = i === 0 && p.score > 0;
          const row = (
            <>
              <View style={styles.lbRank}>
                {i < 3 && p.score > 0 ? (
                  <T style={{ fontSize: 18, lineHeight: 22 }} maxFontSizeMultiplier={1}>
                    {MEDALS[i]}
                  </T>
                ) : (
                  <T variant="smallBold" color={lead ? '#3B1D00' : colors.textMuted} maxFontSizeMultiplier={1}>
                    {i + 1}
                  </T>
                )}
              </View>
              <LinearGradient colors={i < 3 && p.score > 0 ? RANK_RING[i] : [colors.border, colors.border]} style={styles.lbRing}>
                <Avatar avatarKey={p.avatarKey} size={30} />
              </LinearGradient>
              <T variant="smallBold" style={{ flex: 1 }} numberOfLines={1} color={lead ? '#3B1D00' : mine ? (colors.primaryText ?? colors.primary) : colors.text}>
                {p.name}
                {mine ? ` (${t('party.you')})` : ''}
              </T>
              <LinearGradient colors={lead ? ['#3B1D00', '#78350F'] : ['#FFF1A8', '#F5B700']} style={styles.lbScore}>
                <T style={[styles.lbScoreText, { color: lead ? '#FDE68A' : '#3B1D00' }]} maxFontSizeMultiplier={1}>
                  {format ? format(p.score) : p.score.toLocaleString('en-IN')}
                </T>
              </LinearGradient>
            </>
          );
          return lead ? (
            <LinearGradient key={p.userId} colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.lbRow}>
              {row}
            </LinearGradient>
          ) : (
            <View key={p.userId} style={[styles.lbRow, { backgroundColor: mine ? colors.surfaceAlt : 'transparent', borderColor: mine ? (colors.primaryText ?? colors.primary) : colors.border }]}>
              {row}
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Lobby: the code to share, who's in, and Start (host, 3+) or "waiting for the host". */
/**
 * 1 vs 1 (board games with two, owner 2026-12-01): me and my opponent face each other across a
 * glowing VS on the game's colours; an empty side pulses "Waiting for an opponent…".
 */
function VsCard({
  players,
  meId,
  hostId,
  colors: bg,
  onRemove,
}: {
  players: PartyPlayer[];
  meId: string;
  hostId: string | null;
  colors: readonly [string, string];
  onRemove?: (p: PartyPlayer) => void;
}) {
  const { t } = useTranslation();
  const mine = players.find((p) => p.userId === meId) ?? players[0];
  const other = players.find((p) => p !== mine);
  const pop = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pop, pulse]);
  const side = (p: PartyPlayer | undefined, ring: [string, string], align: 'left' | 'right') => (
    <View style={styles.vsSide}>
      {p ? (
        <>
          <LinearGradient colors={ring} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.vsRing}>
            <Avatar avatarKey={p.avatarKey} size={68} />
          </LinearGradient>
          {p.userId === hostId ? (
            <View style={[styles.vsCrown, align === 'left' ? { left: 6 } : { right: 6 }]}>
              <T style={{ fontSize: 16, lineHeight: 20 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                👑
              </T>
            </View>
          ) : null}
          {onRemove && p.userId !== meId ? (
            <Pressable onPress={() => onRemove(p)} hitSlop={8} style={[styles.vsRemove, align === 'left' ? { left: 4 } : { right: 4 }]}>
              <Ionicons name="close" size={12} color="#fff" />
            </Pressable>
          ) : null}
          <T style={styles.vsName} numberOfLines={1}>
            {p.userId === meId ? t('party.you') : p.name}
          </T>
        </>
      ) : (
        <>
          <Animated.View style={[styles.vsEmpty, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }]}>
            <Ionicons name="person-add" size={28} color="rgba(255,255,255,0.85)" />
          </Animated.View>
          <T style={[styles.vsName, { color: 'rgba(255,255,255,0.8)', fontSize: 12 }]} numberOfLines={2}>
            {t('party.waitingOpponent')}
          </T>
        </>
      )}
    </View>
  );
  return (
    <LinearGradient colors={['#FFF1A8', '#D4A017', '#8A6100', '#F5D06F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.vsEdge}>
      <LinearGradient colors={[bg[0], bg[1], bg[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.vsCard}>
        {/* Two halves: red on my side, blue on theirs, meeting at the VS */}
        <LinearGradient colors={['rgba(239,68,68,0.45)', 'rgba(239,68,68,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[StyleSheet.absoluteFill, { right: '50%' }]} />
        <LinearGradient colors={['rgba(59,130,246,0)', 'rgba(59,130,246,0.45)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[StyleSheet.absoluteFill, { left: '50%' }]} />
        <T style={styles.vsTitle}>{t('party.vsTitle')}</T>
        <View style={styles.vsRow}>
          {side(mine, ['#FECACA', '#DC2626'], 'left')}
          <Animated.View style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '0deg'] }) }] }}>
            <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.vsBadge}>
              <T style={styles.vsText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                VS
              </T>
            </LinearGradient>
          </Animated.View>
          {side(other, ['#BFDBFE', '#2563EB'], 'right')}
        </View>
      </LinearGradient>
    </LinearGradient>
  );
}

export function PartyLobby({
  state,
  title,
  busy,
  onStart,
  onLeave,
  onRemove,
  extra,
}: {
  state: PartyState;
  title: string;
  /** Game-specific lobby settings (Show: card category). */
  extra?: React.ReactNode;
  busy: boolean;
  onStart: () => void;
  onLeave: () => void;
  onRemove: (p: PartyPlayer) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const [removing, setRemoving] = useState<PartyPlayer | null>(null);
  const isHost = state.game.hostId === state.me.userId;
  const players = state.players.filter((p) => p.active);
  // Home Run seats up to 4 (or the host's max): the empty seats show, so it never looks like a 1 vs 1 game.
  const seatMax = state.game.kind === 'ludo' ? Number((state.game.options as { maxPlayers?: number }).maxPlayers ?? 4) : 0;
  // Players still needed to start (Home Run: 2–4, so 2 is enough); open seats are only shown.
  const need = Math.max(0, PARTY_LIMITS[state.game.kind][0] - players.length);
  const openSeats = Math.max(need, (seatMax || 0) - players.length);
  const look = PARTY_LOOK[state.game.kind];
  // Copy: the icon turns into a green tick and the button says Copied ✓ for 2 s (plus a toast).
  const [copied, setCopied] = useState(false);
  // Tiles shrink on narrow phones so the code and the copy button always fit on one line.
  const { width: screenW } = useWindowDimensions();
  const tileW = Math.max(26, Math.min(36, Math.floor((screenW - 32 - 48 - 46 - 30) / 6)));
  const copyPop = useRef(new Animated.Value(0)).current;
  const tilePop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(tilePop, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();
  }, [tilePop]);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);
  const copy = () =>
    Clipboard.setStringAsync(state.game.code).then(() => {
      setCopied(true);
      copyPop.setValue(0);
      Animated.timing(copyPop, { toValue: 1, duration: 320, useNativeDriver: true }).start();
      showToast({ variant: 'success', title: t('common.copied') });
    });
  // The game's own name in the message and the link (never "Housie"); the room name too when it has one.
  const gameName = t(`party.${state.game.kind}.title`);
  const link = `${PLAY_LINK_BASE}${state.game.kind}/${state.game.code}`;
  const shareMessage = state.game.title
    ? t('party.shareMessageRoom', { game: gameName, room: state.game.title, code: state.game.code, link })
    : t('party.shareMessage', { game: gameName, code: state.game.code, link });
  const share = () => Share.share({ message: shareMessage }).catch(() => undefined);

  return (
    <View>
      <GameCodeCard
        code={state.game.code}
        colors={look.colors}
        emoji={look.emoji}
        label={t('party.gameCode')}
        shareMessage={shareMessage}
      />
      <InviteFriendsButton kind="party" targetId={state.game.id} memberIds={state.players.map((p) => p.userId)} style={{ marginTop: spacing.sm }} />

      {/* Entry + pot, and the game's rules */}
      <View style={[styles.infoCard, { backgroundColor: 'transparent', borderColor: colors.border }]}>
        <GlassSheen radius={radius.lg} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={6}>
            <CoinIcon size={18} />
            <T variant="smallBold">
              {state.game.options?.stake === 'amount'
                ? t('party.amountEach', { amount: state.game.options.amount ?? 0 })
                : state.game.entryCoins
                  ? t('party.entryEach', { count: state.game.entryCoins })
                  : t('party.freeGame')}
            </T>
          </Row>
          {state.game.options?.stake === 'amount' ? (
            <T variant="smallBold" color={colors.goldDark}>
              {t('party.amountPot', { amount: (state.game.options.amount ?? 0) * players.length })}
            </T>
          ) : state.game.entryCoins ? (
            <T variant="smallBold" color={colors.goldDark}>
              {t('party.potWillBe', { count: state.game.entryCoins * players.length })}
            </T>
          ) : null}
        </Row>
        {(() => {
          // who gets what: by place, for the players here now
          const money = state.game.options?.stake === 'amount';
          const pot = (money ? state.game.options.amount ?? 0 : state.game.entryCoins) * players.length;
          if (!pot || players.length < 2) return null;
          return (
            <View style={styles.ruleChips}>
              {potShares(pot, players.length).map((v, i) => (
                <View key={i} style={styles.ruleChip}>
                  <T variant="smallBold">{`${['🥇', '🥈', '🥉'][i]} ${money ? '₹' : ''}${v}`}</T>
                </View>
              ))}
            </View>
          );
        })()}
        {state.game.kind === 'draw' || state.game.kind === 'biz' ? (
          <View style={styles.ruleChips}>
            {(state.game.kind === 'draw'
              ? [
                  `👥 ${state.game.options.maxPlayers ?? 8}`,
                  `⏱ ${state.game.options.drawTime ?? 80}s`,
                  `💡 ${state.game.options.hints ?? 2}`,
                  `📝 ${state.game.options.choices ?? 3}`,
                ]
              : [
                  t(`party.biz.map_${state.game.options.map ?? 'world'}`),
                  `👥 ${state.game.options.maxPlayers ?? 4}`,
                  `💰 ₹${(state.game.options.cash ?? 1500).toLocaleString('en-IN')}`,
                  state.game.options.maxRounds ? t('party.biz.roundsN', { count: state.game.options.maxRounds }) : t('party.biz.noLimit'),
                ]
            ).map((label) => (
              <View key={label} style={[styles.ruleChip, { backgroundColor: colors.surfaceAlt }]}>
                <T variant="tiny">{label}</T>
              </View>
            ))}
          </View>
        ) : null}
        {state.game.kind === 'ludo' || state.game.kind === 'rush' || state.game.kind === 'show' ? (
          <View style={styles.ruleChips}>
            {(state.game.kind === 'ludo'
              ? [`👥 ${state.game.options.maxPlayers ?? 4}`, state.game.options.stars === false ? t('party.ludo.noStars') : t('party.ludo.optStars'), state.game.rounds > 1 ? t('party.board.gamesN', { count: state.game.rounds }) : null]
              : state.game.kind === 'rush'
                ? [`👥 ${state.game.options.maxPlayers ?? 6}`, t('party.rush.handN', { count: state.game.options.hand ?? 7 }), state.game.options.stack === false ? t('party.rush.noStack') : t('party.rush.optStack'), state.game.rounds > 1 ? t('party.board.gamesN', { count: state.game.rounds }) : null]
                : [t('party.show.cardsN', { count: state.game.options.cards ?? 4 })]
            )
              .filter(Boolean)
              .map((label) => (
                <View key={label as string} style={[styles.ruleChip, { backgroundColor: colors.surfaceAlt }]}>
                  <T variant="tiny">{label}</T>
                </View>
              ))}
          </View>
        ) : null}
      </View>

      <Row style={{ justifyContent: 'space-between', marginTop: spacing.lg, marginBottom: spacing.sm }}>
        <T variant="smallBold" muted style={{ letterSpacing: 0.6 }}>
          {t('party.inLobby', { count: players.length }).toUpperCase()}
        </T>
        {isBoardGame(state.game.kind) || state.game.kind === 'biz' ? null : (
          <T variant="tiny" muted>
            {t('party.roundsCount', { count: state.game.rounds })}
          </T>
        )}
      </Row>
      {/* Home Run set to 2 players: a 1 vs 1 card (owner). 3–4 seats: every seat, empty ones waiting. */}
      {state.game.kind === 'ludo' && seatMax <= 2 ? (
        <VsCard
          players={players}
          meId={state.me.userId}
          hostId={state.game.hostId}
          colors={look.colors}
          onRemove={isHost ? (p) => setRemoving(p) : undefined}
        />
      ) : (
      <View style={styles.grid}>
        {players.map((p) => (
          <PlayerChip key={p.userId} player={p} host={p.userId === state.game.hostId} me={p.userId === state.me.userId}>
            {isHost && p.userId !== state.me.userId ? (
              <Pressable onPress={() => setRemoving(p)} hitSlop={8} style={[styles.removeBtn, { backgroundColor: colors.error }]}>
                <Ionicons name="close" size={12} color="#fff" />
              </Pressable>
            ) : null}
          </PlayerChip>
        ))}
        {Array.from({ length: openSeats }, (_, i) => (
          <View key={`empty${i}`} style={styles.chip}>
            <View style={[styles.emptySeat, { borderColor: colors.border }]}>
              <Ionicons name="person-add" size={18} color={colors.textMuted} />
            </View>
            <T variant="tiny" muted numberOfLines={1}>
              {t('party.waiting')}
            </T>
          </View>
        ))}
      </View>
      )}

      {extra}

      <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
        {isHost ? (
          <>
            <Button title={t('party.start')} variant="gold" icon="play" loading={busy} disabled={need > 0} onPress={onStart} />
            {need > 0 ? (
              <T variant="tiny" muted center>
                {t('party.needMore', { count: need })}
              </T>
            ) : null}
          </>
        ) : (
          <Card style={{ alignItems: 'center' }}>
            <PulseDot />
            <T variant="small" muted center style={{ marginTop: 6 }}>
              {need > 0 ? t('party.needMore', { count: need }) : t('party.waitingHost')}
            </T>
          </Card>
        )}
        <Button title={t('party.leave')} variant="ghost" icon="exit-outline" onPress={onLeave} />
      </View>

      <ConfirmModal
        visible={removing !== null}
        icon="person-remove"
        gradient={look.colors}
        title={t('party.removeTitle')}
        message={t('party.removeMessage', { name: removing?.name ?? '' })}
        confirmLabel={t('party.remove')}
        onConfirm={() => {
          if (removing) onRemove(removing);
          setRemoving(null);
        }}
        onCancel={() => setRemoving(null)}
      />
    </View>
  );
}

export function PlayerChip({
  player,
  host,
  me,
  children,
}: {
  player: PartyPlayer;
  host?: boolean;
  me?: boolean;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  return (
    <Pressable style={styles.chip} disabled={me} onPress={withTap(() => openPlayerCard({ userId: player.userId, name: player.name, avatarKey: player.avatarKey }))}>
      {/* room above and below the photo, so a profile ring never touches the title or the name (owner, 2026-12-29) */}
      <View style={{ marginTop: 12, marginBottom: 8 }}>
        <Avatar avatarKey={player.avatarKey} size={52} ring={me ? '#FDE68A' : undefined} />
        {host ? (
          <View style={styles.hostBadge}>
            <Ionicons name="star" size={10} color="#3B1D00" />
          </View>
        ) : null}
        {children}
      </View>
      <T variant="tiny" numberOfLines={1} color={me ? (colors.primaryText ?? colors.primary) : undefined} style={{ marginTop: 2, maxWidth: 70 }}>
        {me ? t('party.you') : player.name}
      </T>
    </Pressable>
  );
}

function PulseDot() {
  const { colors } = useThemeColors();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      style={{
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: colors.primary,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.2] }) }],
      }}
    />
  );
}

/** Game over: podium for the top three, then everyone; host plays again or ends. */
export function PartyFinished({
  state,
  busy,
  onAgain,
  onLeave,
}: {
  state: PartyState;
  busy: boolean;
  onAgain: () => void;
  onEnd: () => void;
  onLeave: () => void;
}) {
  const { t } = useTranslation();
  const g = state.game;
  const me = state.me.userId;
  const isHost = g.hostId === me;
  const board = isBoardGame(g.kind);
  const winnerIds: string[] = g.state.winners ?? (g.state.winnerId ? [g.state.winnerId] : []);
  const wins = (g.state as { wins?: Record<string, number> }).wins ?? {};
  // Best first: winners, then series wins, then score.
  // Everyone who was in the game when it ended (state.final), even if they have left since.
  const final = g.state.final ?? [];
  const all: PartyPlayer[] = [
    ...state.players,
    ...final.filter((f) => !state.players.some((p) => p.userId === f.userId)).map((f) => ({ ...f, paid: 0, picked: false }) as PartyPlayer),
  ].map((p) => {
    const f = final.find((x) => x.userId === p.userId);
    return f ? { ...p, score: f.score } : p;
  });
  // First out = last place (owner, 2026-12-23): players still in first, then the latest out.
  const outTime = (p: PartyPlayer) => { const o = final.find((x) => x.userId === p.userId)?.outAt; return o ? new Date(o).getTime() : Number.MAX_SAFE_INTEGER; };
  const stillIn = (p: PartyPlayer) => (outTime(p) === Number.MAX_SAFE_INTEGER ? 1 : 0);
  const ranked = all
    .filter((p) => p.active || p.score > 0 || winnerIds.includes(p.userId) || final.some((f) => f.userId === p.userId))
    .sort((a, b) => Number(winnerIds.includes(b.userId)) - Number(winnerIds.includes(a.userId)) || (wins[b.userId] ?? 0) - (wins[a.userId] ?? 0) || stillIn(b) - stillIn(a) || b.score - a.score || outTime(b) - outTime(a));
  const champs = (winnerIds.length ? winnerIds.map((id) => all.find((p) => p.userId === id)) : ranked.slice(0, 1)).filter(Boolean) as PartyPlayer[];
  const iWon = champs.some((p) => p.userId === me);
  const payout = g.state.payout;

  const pop = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }).start();
    const loops = [
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 18000, easing: Easing.linear, useNativeDriver: true })),
      Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 1000, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 1000, useNativeDriver: true })])),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [pop, spin, pulse]);
  const nameOf = (p: PartyPlayer) => (p.userId === me ? t('party.you') : p.name.split(' ')[0]);
  const scoreText = (p: PartyPlayer) => (board ? (wins[p.userId] ? `🏆 ${wins[p.userId]}` : winnerIds.includes(p.userId) ? '🏆' : '') : g.kind === 'biz' ? `₹${p.score.toLocaleString('en-IN')}` : p.score ? p.score.toLocaleString('en-IN') : ''); // a 0 is never shown (owner, 2027-01-02)

  return (
    <View>
      {/* The result card (owner, 2026-12-29: no crown, a clean premium card): the app theme's header colours
          inside a fine gold edge, the game name, the result, the winner's photo in a gold ring with a soft glow,
          their name, then three facts (players, rounds, coins / points) */}
      <Animated.View style={{ opacity: pop, transform: [{ translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>
        <LinearGradient colors={['#FFF1A8', '#B87400', '#FFE27A', '#8A5A00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.resEdge}>
          <LinearGradient colors={[heroGradient[0], heroGradient[1], heroGradient[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.resCard}>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Svg width="100%" height="100%">
                <Defs>
                  <RadialGradient id="resSpot" cx="50%" cy="38%" r="60%">
                    <Stop offset="0" stopColor="#FFE27A" stopOpacity={0.22} />
                    <Stop offset="0.6" stopColor="#FFE27A" stopOpacity={0.04} />
                    <Stop offset="1" stopColor="#000000" stopOpacity={0.3} />
                  </RadialGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#resSpot)" />
              </Svg>
            </View>
            <View style={styles.resGame}>
              <T style={styles.resGameText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {PARTY_LOOK[g.kind].emoji}  {t(`party.${g.kind}.title`)}
              </T>
            </View>
            <T style={styles.resTitle} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {iWon ? t('party.congrats') : t('party.gameOver')}
            </T>
            <Row gap={14} style={{ marginTop: spacing.md }}>
              {champs.map((w) => (
                <View key={w.userId} style={{ alignItems: 'center' }}>
                  <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                    <Animated.View pointerEvents="none" style={[styles.resHalo, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.7] }) }]} />
                    <LinearGradient colors={['#FFF7CC', '#F5B700', '#8A5A00', '#FFE27A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.resRing}>
                      <Avatar avatarKey={w.avatarKey} size={champs.length > 2 ? 62 : 80} />
                    </LinearGradient>
                    <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={styles.resTag}>
                      <Ionicons name="trophy" size={11} color="#3B1D00" />
                      <T style={styles.resTagText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                        {t('party.winnerTag').toUpperCase()}
                      </T>
                    </LinearGradient>
                  </View>
                </View>
              ))}
            </Row>
            <T style={styles.resName} numberOfLines={2} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {champs.map(nameOf).join(' & ')}
            </T>
            <T style={styles.resSub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {champs.length > 1 ? t('party.winTeam') : t('party.wins')}
            </T>
            <View style={styles.resFacts}>
              {[
                { icon: 'people' as const, value: String(ranked.length), label: t('party.factPlayers') },
                { icon: 'repeat' as const, value: String(Math.max(1, g.rounds ?? 1)), label: t('party.factRounds') },
                payout?.pot
                  ? { icon: 'cash' as const, value: payout.coins === false ? `₹${payout.pot}` : String(payout.pot), label: t('party.factPot') }
                  : champs[0] && scoreText(champs[0])
                    ? { icon: 'star' as const, value: scoreText(champs[0]), label: t('party.factScore') }
                    : null,
              ].filter((f) => f !== null).map((f, i) => (
                <View key={i} style={[styles.resFact, i > 0 && styles.resFactLine]}>
                  <Ionicons name={f.icon} size={15} color="#FDE68A" />
                  <T style={styles.resFactValue} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {f.value}
                  </T>
                  <T style={styles.resFactLabel} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {f.label}
                  </T>
                </View>
              ))}
            </View>
            {payout?.pot ? (
              <LinearGradient colors={['#FFF1A8', '#F5B700']} style={styles.payoutPill}>
                {payout.coins === false ? null : <CoinIcon size={18} />}
                <T variant="smallBold" color="#3B1D00">
                  {payout.coins === false ? `+₹${payout.each}` : champs.length > 1 ? t('party.wonEach', { count: payout.each }) : t('party.wonCoins', { count: payout.each })}
                </T>
              </LinearGradient>
            ) : null}
          </LinearGradient>
        </LinearGradient>
      </Animated.View>

      {/* Standings: one card in the app's look, best first, mine highlighted */}
      <View style={styles.standCard}>
        <GlassSheen radius={22} />
        <Row gap={8} style={{ alignItems: 'center', paddingHorizontal: 14, paddingTop: 12, paddingBottom: 6 }}>
          <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={styles.standIcon}>
            <Ionicons name="podium" size={15} color="#3B1D00" />
          </LinearGradient>
          <T style={styles.standTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {t('party.standings')}
          </T>
        </Row>
        {ranked.map((p, i) => {
          const mine = p.userId === me;
          const won = winnerIds.includes(p.userId) || (!winnerIds.length && i === 0);
          const left = g.kind === 'rush' ? (g.state as { counts?: Record<string, number> }).counts?.[p.userId] : undefined;
          return (
            <Pressable key={p.userId} disabled={mine} onPress={withTap(() => openPlayerCard({ userId: p.userId, name: p.name, avatarKey: p.avatarKey, chips: scoreText(p) ? [scoreText(p) as string] : undefined }))}>
              <View style={[styles.standRow, i > 0 && styles.standLine, mine && styles.standMine]}>
                <LinearGradient
                  colors={i === 0 ? ['#FFF1A8', '#F5B700', '#B87400'] : i === 1 ? ['#F8FAFC', '#CBD5E1', '#64748B'] : i === 2 ? ['#FED7AA', '#F97316', '#9A3412'] : ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.08)']}
                  style={styles.medal}
                >
                  <T style={[styles.medalText, i > 2 && { color: '#FFFFFF' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {i + 1}
                  </T>
                </LinearGradient>
                <View style={[styles.standAv, { borderColor: won ? '#FDE68A' : 'rgba(255,255,255,0.45)' }]}>
                  <Avatar avatarKey={p.avatarKey} size={40} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T style={styles.standName} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {mine ? t('party.you') : p.name}
                  </T>
                  <T style={[styles.standSub, won && { color: '#FDE68A' }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {won ? `🏆 ${t('party.winnerTag')}` : left != null ? t('party.rush.cardsLeft', { count: left }) : ' '}
                  </T>
                </View>
                {/* the share of the pot each place got (owner, 2027-01-02) */}
                {payout?.split?.[p.userId] ? (
                  <LinearGradient colors={['#FFF1A8', '#F5B700']} style={styles.sharePill}>
                    {payout.coins === false ? null : <CoinIcon size={14} />}
                    <T style={styles.shareText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {payout.coins === false ? `+₹${payout.split[p.userId]}` : `+${payout.split[p.userId]}`}
                    </T>
                  </LinearGradient>
                ) : null}
                {scoreText(p) && !(won && board) ? (
                  <View style={styles.finScore}>
                    <T style={styles.finScoreText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {scoreText(p)}
                    </T>
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}
        <View style={{ height: 6 }} />
      </View>

      {/* Play again (host) / waiting for the host, then Leave */}
      <View style={{ marginTop: spacing.lg, gap: 10 }}>
        {isHost ? (
          <Pressable disabled={busy} onPress={onAgain} style={({ pressed }) => [styles.againBtn, pressed && { transform: [{ scale: 0.97 }] }]}>
            <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.againFill}>
              <ShineSweep width={360} />
              <View style={styles.againIcon}>
                <Ionicons name="refresh" size={16} color="#F5B700" />
              </View>
              <T style={styles.againText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.playAgain')}
              </T>
            </LinearGradient>
          </Pressable>
        ) : (
          <View style={styles.waitPill}>
            <Animated.View style={[styles.waitDot, { opacity: pulse }]} />
            <T style={styles.waitText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.waitingAgain')}
            </T>
          </View>
        )}
        <Pressable onPress={onLeave} style={({ pressed }) => [styles.leaveBig, pressed && { opacity: 0.8 }]}>
          <Ionicons name="exit-outline" size={17} color="#FCA5A5" />
          <T style={styles.leaveBigText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {t('party.leave')}
          </T>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  resEdge: { borderRadius: 26, padding: 1.6, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  resCard: { borderRadius: 24.5, paddingHorizontal: spacing.md, paddingTop: 16, paddingBottom: spacing.lg, alignItems: 'center', overflow: 'hidden' },
  resGame: { paddingHorizontal: 12, height: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  resGameText: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 16, color: '#FDE68A', letterSpacing: 0.5 },
  resTitle: { alignSelf: 'stretch', textAlign: 'center', fontFamily: fonts.bold, fontSize: 26, lineHeight: 34, color: '#FFFFFF', marginTop: 10, letterSpacing: 0.5 },
  resHalo: { position: 'absolute', width: 112, height: 112, borderRadius: 56, backgroundColor: 'rgba(253,224,71,0.28)' },
  resRing: { borderRadius: 999, padding: 3 },
  resTag: { position: 'absolute', bottom: -10, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, height: 20, borderRadius: 10, borderWidth: 1, borderColor: '#FFF7CC' },
  resTagText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, letterSpacing: 1, color: '#3B1D00' },
  resName: { marginTop: 18, fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, color: '#FDE68A', textAlign: 'center' },
  resSub: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  resFacts: { flexDirection: 'row', alignSelf: 'stretch', marginTop: spacing.md, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', paddingVertical: 10 },
  resFact: { flex: 1, alignItems: 'center', gap: 2 },
  resFactLine: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: 'rgba(255,255,255,0.2)' },
  resFactValue: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, color: '#FFFFFF' },
  resFactLabel: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14, color: 'rgba(255,255,255,0.65)' },
  winRibbon: { marginTop: 10, paddingHorizontal: 18, height: 26, borderRadius: 13, justifyContent: 'center', borderWidth: 1, borderColor: '#FFF7CC' },
  winRibbonText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, letterSpacing: 2, color: '#3B1D00' },
  finEdge: { borderRadius: 28, padding: 2.5, shadowColor: '#F5B700', shadowOpacity: 0.55, shadowRadius: 18, elevation: 12 },
  finInner: { position: 'absolute', left: 6, right: 6, top: 6, bottom: 6, borderRadius: 21, borderWidth: 1, borderColor: 'rgba(255,241,168,0.45)' },
  finSpark: { position: 'absolute', color: '#FFE27A', textShadowColor: '#F5B700', textShadowRadius: 8 },
  champHalo: { position: 'absolute', width: 118, height: 118, borderRadius: 59, backgroundColor: 'rgba(253,230,138,0.35)', borderWidth: 2, borderColor: 'rgba(255,241,168,0.7)' },
  standCard: { marginTop: spacing.md, borderRadius: 22, overflow: 'hidden' },
  standIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  standTitle: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20, color: '#FFFFFF', letterSpacing: 0.5 },
  standRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 14 },
  standLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.18)' },
  standMine: { backgroundColor: 'rgba(253,230,138,0.12)' },
  medal: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  medalText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 16, color: '#1F1300' },
  standAv: { borderRadius: 999, borderWidth: 2, padding: 1 },
  standName: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 19, color: '#FFFFFF' },
  standSub: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 15, color: 'rgba(255,255,255,0.7)' },
  finCard: { borderRadius: 26, paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.lg, alignItems: 'center', overflow: 'hidden' },
  finRays: { position: 'absolute', top: -300, left: 0, right: 0, alignItems: 'center' },
  finGlow: { position: 'absolute', top: 40, width: 220, height: 220, borderRadius: 110, opacity: 0.16 },
  finKicker: { fontFamily: fonts.bold, fontSize: 11.5, lineHeight: 15, color: 'rgba(255,255,255,0.8)', letterSpacing: 2 },
  // Room above / beside the letters so the glow and the tall glyphs are never cut.
  finTitle: { alignSelf: 'stretch', textAlign: 'center', fontFamily: 'LuckiestGuy_400Regular', fontSize: 32, lineHeight: 46, paddingTop: 6, paddingHorizontal: 10, color: '#FFD43B', letterSpacing: 1, marginTop: 2, includeFontPadding: false, textShadowColor: 'rgba(255,196,0,0.7)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 14 },
  podiumRow: { flexDirection: 'row', alignItems: 'flex-end', alignSelf: 'stretch', gap: 8, marginTop: spacing.lg },
  podiumCol: { flex: 1, alignItems: 'center' },
  crown: { fontSize: 26, lineHeight: 32, marginBottom: -4 },
  podRing: { padding: 3, borderRadius: 50 },
  podName: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff', marginTop: 5, maxWidth: '100%' },
  podStep: { alignSelf: 'stretch', marginTop: 6, borderTopLeftRadius: 14, borderTopRightRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  podGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%' },
  podPlace: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, color: 'rgba(31,19,0,0.85)' },
  podScore: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 16, color: '#1F1300', paddingHorizontal: 4 },
  trophy: { fontSize: 58, lineHeight: 70 },
  champPlate: { marginTop: 10, paddingHorizontal: 22, paddingVertical: 7, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.45)', borderWidth: 1.5, borderColor: '#FDE68A', shadowColor: '#F5B700', shadowOpacity: 0.6, shadowRadius: 10, elevation: 6 },
  champName: { fontFamily: fonts.display, fontSize: 22, lineHeight: 30, color: '#fff', textAlign: 'center' },
  champSub: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  finList: { marginTop: spacing.md, gap: 7 },
  finRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  finRank: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
  finRankText: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 16, color: '#fff' },
  finAv: { borderWidth: 2, borderRadius: 20, padding: 1 },
  finName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14.5, lineHeight: 19, color: '#fff' },
  finScore: { paddingHorizontal: 10, height: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(253,230,138,0.18)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.5)' },
  finScoreText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FDE68A' },
  againBtn: { height: 50, borderRadius: 25, overflow: 'hidden', borderWidth: 1, borderColor: '#FFF1A8', shadowColor: '#F5B700', shadowOpacity: 0.35, shadowRadius: 8, elevation: 4 },
  againFill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  againIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#3B1D00' },
  againText: { fontFamily: fonts.semibold, fontSize: 15.5, lineHeight: 21, color: '#3B1D00' },
  waitPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  waitDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#4ADE80' },
  waitText: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: 'rgba(255,255,255,0.9)' },
  leaveBig: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 23, borderWidth: 1, borderColor: 'rgba(248,113,113,0.7)', backgroundColor: 'rgba(127,29,29,0.25)' },
  leaveBigText: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 20, color: '#FCA5A5' },
  vsEdge: { borderRadius: 24, padding: 2, marginBottom: spacing.sm },
  vsCard: { borderRadius: 22, paddingVertical: spacing.lg, paddingHorizontal: spacing.md, overflow: 'hidden' },
  vsTitle: { fontFamily: fonts.display, fontSize: 14, lineHeight: 18, color: '#FDE68A', letterSpacing: 3, textAlign: 'center', marginBottom: spacing.md },
  vsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  vsSide: { flex: 1, alignItems: 'center', gap: 8 },
  vsRing: { padding: 3, borderRadius: 40 },
  vsEmpty: { width: 74, height: 74, borderRadius: 37, borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.2)' },
  vsName: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: '#fff', textAlign: 'center', maxWidth: '100%' },
  vsCrown: { position: 'absolute', top: -10 },
  vsRemove: { position: 'absolute', top: 0, width: 22, height: 22, borderRadius: 11, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff' },
  vsBadge: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFFFFF', shadowColor: '#FACC15', shadowOpacity: 0.9, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  vsText: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: '#3B1D00', letterSpacing: 1 },
  roundLabel: { position: 'absolute', left: 96, right: 96, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  roundLabelText: { backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 3, overflow: 'hidden' },
  lbCard: { marginTop: spacing.lg, borderRadius: 18, borderWidth: 1, padding: spacing.md },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 6, borderWidth: 1, borderColor: 'transparent' },
  lbRank: { width: 26, alignItems: 'center' },
  lbRing: { padding: 2, borderRadius: 18 },
  lbScore: { minWidth: 46, height: 26, borderRadius: 13, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  lbScoreText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17 },
  roundPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  codeEdge: { borderRadius: 22, padding: 1.5 },
  codeCard: { borderRadius: 21, padding: spacing.md, alignItems: 'center', overflow: 'hidden' },
  codeBadge: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  codePill: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 8, height: 62, marginTop: spacing.sm, borderRadius: 31, paddingLeft: 9, paddingRight: 7, backgroundColor: 'rgba(0,0,0,0.4)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.16)' },
  codeKey: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  codeBig: { flex: 1, textAlign: 'center', color: '#FDE68A', fontFamily: fonts.display, fontSize: 30, lineHeight: 38, letterSpacing: 7, includeFontPadding: false, textAlignVertical: 'center' },
  codeInvite: { height: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: '#92400E' },
  codeWatermark: { position: 'absolute', right: -10, bottom: -20, fontSize: 110, lineHeight: 130, opacity: 0.18 },
  copyBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#F5B700', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFF1A8' },
  copyBtnDone: { backgroundColor: '#86EFAC' },
  codeActionDone: { backgroundColor: '#86EFAC' },
  codeTile: { width: 36, height: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  codeTileShine: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.6)' },
  codeChar: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30 },
  codeAction: { flex: 1, height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' },
  codeActionMain: { backgroundColor: '#fff' },
  infoCard: { marginTop: spacing.md, borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, gap: spacing.sm },
  ruleChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ruleChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  code: { fontFamily: fonts.display, fontSize: 40, lineHeight: 50, letterSpacing: 8, color: '#fff', marginTop: 2 },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
    backgroundColor: '#FDE68A',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  chip: { width: 70, alignItems: 'center' },
  emptySeat: { width: 52, height: 52, borderRadius: 26, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  hostBadge: {
    position: 'absolute',
    left: -2,
    top: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtn: { position: 'absolute', right: -2, top: -2, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  winnerCard: { borderRadius: 24, padding: spacing.lg, alignItems: 'center', overflow: 'hidden' },
  winnerName: { fontFamily: fonts.display, fontSize: 26, lineHeight: 34, color: '#fff', marginTop: spacing.sm },
  sharePill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, height: 26, borderRadius: 13, marginRight: 6 },
  shareText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, color: '#3B1D00' },
  payoutPill: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md, backgroundColor: '#FDE68A', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  finishCard: { borderRadius: radius.xl, padding: spacing.lg, alignItems: 'center' },
  podium: { width: '100%', marginTop: 6, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
