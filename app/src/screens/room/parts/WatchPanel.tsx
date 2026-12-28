import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Avatar } from '@/components/Avatar';
import { NameBadge } from '@/components/NameBadge';
import { MiniBall } from '@/components/NumberBall';
import { TicketView, type TicketLook } from '@/components/TicketView';
import { useCelebrationStore } from '@/state/celebrationStore';
import { isTicketSet } from '@/theme/premiumTickets';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { T } from '@/components/ui';
import { roomService } from '@/services/roomService';
import { playStrikeSound, withTap } from '@/services/sounds';
import { useSettingsStore } from '@/state/settingsStore';
import { errorMessage } from '@/localization/errorMessages';
import { remainingFor } from '@/game/engine/ticket';
import { APP_THEMES, fonts, heroGradient, radius, spacing, themeTints, useThemeColors } from '@/theme';
import type { RoomMember, RoomState } from '@/types/api';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/**
 * Watching a game (joined mid-game / no tickets this game) — owner, 2026-12-13: a premium "you're
 * watching" card, the players as gold-edged name cards, and tapping one follows that player's tickets
 * live (called numbers struck for them, their prizes on the ticket). A glass ✕ goes back to everyone.
 */
export function WatchPanel({ state, called, last }: { state: RoomState; called: Set<number>; last: number | null }) {
  const { t } = useTranslation();
  const [watching, setWatching] = useState<RoomMember | null>(null);
  const players = state.members.filter((m) => m.tickets > 0);
  // The watched player left the game: back to everyone.
  useEffect(() => {
    if (watching && !players.some((p) => p.userId === watching.userId)) setWatching(null);
  }, [players, watching]);

  const prizesWon = (userId: string) => state.prizes.filter((p) => p.winners.some((w) => w.userId === userId)).length;

  return (
    <View style={{ gap: spacing.md, paddingHorizontal: spacing.xs }}>
      <WatchHero count={players.length} called={called.size} last={last} />
      {watching ? (
        <WatchedPlayer key={watching.userId} state={state} member={watching} called={called} last={last} onClose={() => setWatching(null)} />
      ) : (
        <>
          <View style={styles.listHead}>
            <Ionicons name="people" size={16} color="#F5B700" />
            <T variant="smallBold" style={{ flex: 1 }}>
              {t('watch.playingNow', { count: players.length })}
            </T>
            <T variant="tiny" muted>
              {t('watch.tapToWatch')}
            </T>
          </View>
          <View style={styles.grid}>
            {players.map((m, i) => (
              <PlayerCard key={m.userId} member={m} index={i} prizes={prizesWon(m.userId)} onPress={() => setWatching(m)} />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

/** Dark theme card: a pulsing eye, "You're watching", when you play, and live numbers. */
function WatchHero({ count, called, last }: { count: number; called: number; last: number | null }) {
  const { t } = useTranslation();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <LinearGradient colors={['#FDE68A', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroEdge}>
      <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <HeaderStars few avoid={(w, h) => [{ x1: 0, y1: 0, x2: w * 0.75, y2: h }]} />
        <GoldLine />
        <View style={styles.heroRow}>
          <View>
            <Animated.View
              style={[
                styles.eyeGlow,
                { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.7] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.15] }) }] },
              ]}
            />
            <LinearGradient colors={['#FDE68A', '#F5B700']} style={styles.eye}>
              <Ionicons name="eye" size={24} color="#3B1D00" />
            </LinearGradient>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.liveRow}>
              <View style={styles.liveDot} />
              <T variant="tiny" color="#FCA5A5" style={{ fontFamily: fonts.bold, letterSpacing: 1 }}>
                {t('watch.live')}
              </T>
            </View>
            <T variant="h3" color="#fff">
              {t('watch.title')}
            </T>
            <T variant="tiny" color="rgba(255,255,255,0.8)">
              {t('watch.nextGame')}
            </T>
          </View>
          {last !== null ? <MiniBall n={last} size={44} /> : null}
        </View>
        <View style={styles.heroStats}>
          <Stat icon="people" value={String(count)} label={t('watch.players')} />
          <View style={styles.statDivider} />
          <Stat icon="grid" value={`${called}/90`} label={t('watch.called')} />
        </View>
      </LinearGradient>
    </LinearGradient>
  );
}

function Stat({ icon, value, label }: { icon: keyof typeof Ionicons.glyphMap; value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={14} color="#FDE68A" />
      <T variant="smallBold" color="#fff">
        {value}
      </T>
      <T variant="tiny" color="rgba(255,255,255,0.7)">
        {label}
      </T>
    </View>
  );
}

/** A player as a premium card: theme-gradient edge, ringed photo, name, badge, tickets, prizes, Watch. */
function PlayerCard({ member, index, prizes, onPress }: { member: RoomMember; index: number; prizes: number; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const tint = themeTints()[index % 4];
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 320, delay: Math.min(index, 8) * 60, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [enter, index]);
  return (
    <Animated.View style={[styles.cardWrap, { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>
      <Pressable onPress={withTap(onPress)} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
        <LinearGradient colors={tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cardEdge}>
          <View style={[styles.card, { backgroundColor: 'transparent' }]}>
            <GlassSheen radius={radius.lg - 1.5} />
            <LinearGradient colors={[tint[0] + '33', 'transparent']} style={styles.cardGlow} />
            {prizes > 0 ? (
              <LinearGradient colors={['#FDE68A', '#F5B700']} style={styles.trophy}>
                <T maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={styles.trophyText}>
                  🏆 {prizes}
                </T>
              </LinearGradient>
            ) : null}
            <LinearGradient colors={tint} style={styles.ring}>
              <View style={[styles.ringInner, { backgroundColor: colors.surface }]}>
                <Avatar avatarKey={member.avatarKey} size={50} />
              </View>
            </LinearGradient>
            <T variant="smallBold" numberOfLines={1} center style={{ alignSelf: 'stretch' }}>
              {member.name}
            </T>
            {/* A fixed slot, so every card is the same height with or without a badge. */}
            <View style={styles.badgeSlot}>
              <NameBadge avatarKey={member.avatarKey} size="xs" center />
            </View>
            <View style={[styles.ticketChip, { backgroundColor: colors.surfaceAlt }]}>
              <T variant="tiny" style={{ fontFamily: fonts.semibold }}>
                🎫 {t('watch.tickets', { count: member.tickets })}
              </T>
            </View>
            <LinearGradient colors={tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.watchPill}>
              <Ionicons name="eye" size={13} color="#fff" />
              <T variant="tiny" color="#fff" style={{ fontFamily: fonts.bold }}>
                {t('watch.watch')}
              </T>
            </LinearGradient>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

/** One player's tickets, followed live: called numbers struck for them, prizes won on the ticket. */
function WatchedPlayer({ state, member, called, last, onClose }: { state: RoomState; member: RoomMember; called: Set<number>; last: number | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const tickets = useQuery({
    queryKey: ['watchTickets', state.room.id, state.game?.id, member.userId],
    queryFn: () => roomService.playerTickets(state.room.id, member.userId),
    staleTime: Infinity,
  });
  const marked = useMemo(() => (tickets.data ?? []).map((tk) => new Set(tk.cells.filter((n) => n > 0 && called.has(n)))), [tickets.data, called]);
  const won = (serial: number) =>
    state.prizes
      .filter((p) => p.winners.some((w) => w.userId === member.userId && w.ticketSerial === serial))
      .map((p) => t(`prizes.${p.prize}`))
      .join(' · ');
  // How close they are: the fewest numbers any of their tickets still needs for Full Housie.
  // Shown in the WATCHED player's own look (owner, 2026-12-25): their app theme for the card, and their
  // theme pack's tickets when they use one.
  const theirTheme = useCelebrationStore((st) => st.themeByUser[member.userId]);
  useEffect(() => {
    void useCelebrationStore.getState().load([member.userId]);
  }, [member.userId]); // eslint-disable-line react-hooks/exhaustive-deps
  const th = theirTheme ? (APP_THEMES as Record<string, { hero: [string, string, string] } | undefined>)[theirTheme] : undefined;
  // their own ticket look (set / colour / strike / shape) when their phone saved it, else their pack's tickets
  const saved = useCelebrationStore((st) => st.ticketByUser[member.userId]);
  const theirLook: TicketLook | undefined = saved
    ? ({ set: saved.set ?? null, theme: saved.theme ?? null, strike: saved.strike ?? null, shape: saved.shape ?? null } as unknown as TicketLook)
    : theirTheme && theirTheme.startsWith('pk_') && isTicketSet(theirTheme)
      ? { set: theirTheme, theme: null, strike: null, shape: null }
      : undefined;
  // the strike sound plays when a called number lands on the watched player's tickets (only for them)
  const heardLast = useRef<number | null>(last);
  useEffect(() => {
    if (last == null || heardLast.current === last) return;
    heardLast.current = last;
    if (!useSettingsStore.getState().strikeSound) return;
    if ((tickets.data ?? []).some((tk) => tk.cells.includes(last))) playStrikeSound();
  }, [last, tickets.data]);
  const toGo = tickets.data?.length ? Math.min(...tickets.data.map((tk, i) => remainingFor(tk.cells, marked[i], 'full_house'))) : null;
  return (
    <View style={{ gap: spacing.md }}>
      <LinearGradient colors={th?.hero ?? heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.watchHead}>
        <HeaderStars few avoid={(w, h) => [{ x1: 0, y1: 0, x2: w - 50, y2: h }]} />
        <GoldLine />
        <Avatar avatarKey={member.avatarKey} size={42} ring="#FDE68A" />
        <View style={{ flex: 1 }}>
          <T variant="tiny" color="rgba(255,255,255,0.75)">
            {t('watch.watchingPlayer')}
          </T>
          <T variant="h3" color="#fff" numberOfLines={1}>
            {member.name}
          </T>
          {toGo !== null ? (
            <T variant="tiny" color="#FDE68A" style={{ fontFamily: fonts.semibold }}>
              {toGo === 0 ? t('watch.fullHouseDone') : t('watch.toGo', { count: toGo })}
            </T>
          ) : null}
        </View>
        {/* Glass close button, like the Draw & Guess undo button. */}
        <Pressable onPress={withTap(onClose)} hitSlop={8} accessibilityLabel={t('common.close')} style={({ pressed }) => [styles.glassBtn, pressed && { opacity: 0.75 }]}>
          <Ionicons name="close" size={20} color="#fff" />
        </Pressable>
      </LinearGradient>
      {tickets.isLoading ? <ActivityIndicator color={colors.primaryText ?? colors.primary} style={{ marginVertical: spacing.lg }} /> : null}
      {tickets.error ? (
        <T variant="small" muted center>
          {errorMessage(tickets.error)}
        </T>
      ) : null}
      {(tickets.data ?? []).map((tk, i) => (
        <TicketView key={tk.id} cells={tk.cells} marked={marked[i]} lastCalled={last} label={`#${tk.serial}`} badge={won(tk.serial) || undefined} look={theirLook} />
      ))}
      <T variant="tiny" muted center>
        {t('watch.autoMarked')}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  heroEdge: { borderRadius: radius.xl, padding: 1.5 },
  hero: { borderRadius: radius.xl - 1.5, padding: spacing.md, gap: spacing.md, overflow: 'hidden' },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  eyeGlow: { position: 'absolute', left: -8, top: -8, width: 64, height: 64, borderRadius: 32, backgroundColor: '#F5B700' },
  eye: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#EF4444' },
  heroStats: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)', paddingVertical: 8 },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  statDivider: { width: 1, alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.2)' },
  listHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  cardWrap: { width: '48.5%' },
  cardEdge: { borderRadius: radius.lg, padding: 1.5 },
  card: { borderRadius: radius.lg - 1.5, alignItems: 'center', gap: 5, paddingTop: spacing.md, paddingBottom: spacing.sm, paddingHorizontal: spacing.sm, overflow: 'hidden' },
  cardGlow: { position: 'absolute', left: 0, right: 0, top: 0, height: 70 },
  trophy: { position: 'absolute', top: 6, right: 6, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1 },
  trophyText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 14, color: '#3B1D00' },
  ring: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  ringInner: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  badgeSlot: { height: 22, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  ticketChip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  watchPill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5, marginTop: 2 },
  watchHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.lg, padding: spacing.sm, paddingLeft: spacing.md, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(253,230,138,0.55)' },
  glassBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
});

