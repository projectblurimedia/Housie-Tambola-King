import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useQuery } from '@tanstack/react-query';
import { CoinIcon } from '@/components/CoinIcon';
import { EmptyCard } from '@/components/EmptyCard';
import { Row, Screen, T } from '@/components/ui';
import { profileService, type GameHistory, type Stake } from '@/services/profileService';
import type { PartyKind } from '@/services/partyService';
import { withTap } from '@/services/sounds';
import { PARTY_LOOK } from '@/screens/party/parts/Premium';
import { accentGradient, fonts, spacing, useThemeColors } from '@/theme';
import type { ScreenProps } from '@/navigation/types';

type Mode = 'games' | 'prizes';
type GameFilter = 'all' | 'housie' | PartyKind;
type ResultFilter = 'all' | 'won' | 'lost';
type PrizeFilter = 'all' | 'full' | 'lines' | 'columns' | 'fast' | 'party';

const num = (n: number) => Math.round(Number(n) || 0).toLocaleString('en-IN');
const day = (at: string) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const GOLD: [string, string] = ['#FFE27A', '#E9A400'];

/** One card in the list, whatever the game. */
type Item = {
  key: string;
  at: string;
  game: 'housie' | PartyKind;
  title: string;
  sub: string;
  chips: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string }[];
  won: boolean;
  stake: Stake;
  amount: number;
  signed: boolean;
  prize?: string;
  /** Prize cards: the room's name and which game in it, on their own labelled lines. */
  room?: string;
  gameNo?: number;
  date?: string;
};

/** An amount the way the game was played: coins (crown coin), ₹ score, or Free. */
function Amount({ stake, value, signed }: { stake: Stake; value: number; signed?: boolean }) {
  const { t } = useTranslation();
  if (stake === 'free') return <T style={[styles.amount, { color: '#94A3B8' }]}>{t('history.free')}</T>;
  const color = !signed ? '#B45309' : value > 0 ? '#16A34A' : value < 0 ? '#DC2626' : '#64748B';
  const text = `${signed && value > 0 ? '+' : signed && value < 0 ? '−' : ''}${stake === 'amount' ? '₹' : ''}${num(Math.abs(value))}`;
  return (
    <Row gap={4}>
      {stake === 'coins' ? <CoinIcon size={15} /> : null}
      <T style={[styles.amount, { color }]}>{text}</T>
    </Row>
  );
}

/**
 * Profile → Games / Prizes (owner, 2026-12-08): one screen (fades in like every screen), newest
 * first, Housie and party games together, each with its own game icon; filters by game and by won /
 * lost (games) or by prize (prizes). Old rooms / games are cleared after a while.
 */
export function GameHistoryScreen({ route }: ScreenProps<'GameHistory'>) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  // Games played shows only games, Prizes won only prizes (owner, 2026-12-08) — no switch.
  const mode: Mode = route.params?.mode ?? 'games';
  const [game, setGame] = useState<GameFilter>('all');
  const [result, setResult] = useState<ResultFilter>('all');
  const [prize, setPrize] = useState<PrizeFilter>('all');
  const [open, setOpen] = useState<'game' | 'second' | null>(null);
  const [barH, setBarH] = useState(64);
  const q = useQuery({ queryKey: ['myGameHistory'], queryFn: profileService.gameHistory, staleTime: 15_000 });

  const all = useMemo(() => (q.data ? buildItems(q.data, mode, t) : []), [q.data, mode, t]);
  // Games that appear in this list (for the game filter).
  const kinds = useMemo(() => {
    const seen: ('housie' | PartyKind)[] = [];
    all.forEach((i) => !seen.includes(i.game) && seen.push(i.game));
    return seen;
  }, [all]);
  useEffect(() => {
    if (game !== 'all' && !kinds.includes(game)) setGame('all');
  }, [kinds, game]);

  const items = all.filter((i) => {
    if (game !== 'all' && i.game !== game) return false;
    if (mode === 'games') return result === 'all' || (result === 'won' ? i.won : !i.won);
    if (prize === 'all') return true;
    if (prize === 'party') return i.game !== 'housie';
    const p = i.prize ?? '';
    return prize === 'full' ? p === 'full_house' : prize === 'lines' ? p.startsWith('line') : prize === 'columns' ? p.startsWith('col') : p.startsWith('fast');
  });
  const wins = items.filter((i) => i.won).length;

  // The list fades in when it is ready (and again on every filter change).
  const fade = useRef(new Animated.Value(0)).current;
  const sig = `${game}|${result}|${prize}|${q.isLoading}`;
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [sig, fade]);

  const gameOpts: DropOpt[] = (['all', ...kinds] as GameFilter[]).map((k) => ({
    key: k,
    label: k === 'all' ? t('history.allGames') : k === 'housie' ? t('history.housieName') : t(`party.${k}.title`),
    emoji: k === 'housie' ? '🎱' : k === 'all' ? undefined : PARTY_LOOK[k].emoji,
    icon: k === 'all' ? 'apps' : undefined,
  }));
  const secondOpts: DropOpt[] =
    mode === 'games'
      ? (['all', 'won', 'lost'] as ResultFilter[]).map((r) => ({ key: r, label: t(`history.f_${r}`), icon: r === 'won' ? 'trophy' : r === 'lost' ? 'close-circle' : 'apps' }))
      : (['all', 'full', 'lines', 'columns', 'fast', 'party'] as PrizeFilter[]).map((p) => ({ key: p, label: t(`history.p_${p}`), icon: p === 'full' ? 'trophy' : p === 'party' ? 'sparkles' : p === 'all' ? 'apps' : 'ribbon' }));
  const secondValue = mode === 'games' ? result : prize;
  const list = open === 'game' ? gameOpts : open === 'second' ? secondOpts : [];
  const pick = (k: string) => {
    if (open === 'game') setGame(k as GameFilter);
    else if (mode === 'games') setResult(k as ResultFilter);
    else setPrize(k as PrizeFilter);
    setOpen(null);
  };

  return (
    <Screen title={mode === 'prizes' ? t('history.prizesTitle') : t('history.gamesTitle')}>
      <View style={{ flex: 1 }}>
        {/* Filters: two dropdowns side by side (like the Create game dropdown) */}
        <Row gap={10} style={styles.dropRow} onLayout={(e) => setBarH(e.nativeEvent.layout.height)}>
          <FilterDrop label={t('history.filterGame')} opt={gameOpts.find((o) => o.key === game) ?? gameOpts[0]} open={open === 'game'} onPress={() => setOpen(open === 'game' ? null : 'game')} />
          <FilterDrop
            label={mode === 'games' ? t('history.filterResult') : t('history.filterPrize')}
            opt={secondOpts.find((o) => o.key === secondValue) ?? secondOpts[0]}
            open={open === 'second'}
            onPress={() => setOpen(open === 'second' ? null : 'second')}
          />
        </Row>

        {q.isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primary} />
            <T variant="small" muted style={{ marginTop: 10 }}>
              {t('common.loading')}
            </T>
          </View>
        ) : (
          <Animated.View style={{ flex: 1, opacity: fade }}>
            <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl, gap: 10 }} showsVerticalScrollIndicator={false}>
              {items.length ? (
                <T variant="tiny" muted style={{ marginBottom: 2 }}>
                  {mode === 'games' ? t('history.summaryGames', { count: items.length, wins }) : t('history.summaryPrizes', { count: items.length })} · {t('history.kept')}
                </T>
              ) : null}
              {items.length ? (
                items.map((i) => (mode === 'prizes' ? <PrizeCard key={i.key} item={i} /> : <HistoryCard key={i.key} item={i} />))
              ) : (
                <EmptyCard icon={mode === 'prizes' ? 'trophy' : 'game-controller'} title={mode === 'prizes' ? t('history.noPrizes') : t('history.noGames')} hint={t('history.kept')} />
              )}
            </ScrollView>
          </Animated.View>
        )}

        {/* The open dropdown floats over the list; a tap anywhere else closes it. */}
        {open ? (
          <>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(null)} />
            <View style={[styles.dropList, { top: barH - 4, backgroundColor: colors.surface, borderColor: colors.border }, open === 'game' ? { left: 0 } : { right: 0 }]}>
              <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
                {list.map((o) => {
                  const on = o.key === (open === 'game' ? game : secondValue);
                  return (
                    <Pressable key={o.key} onPress={withTap(() => pick(o.key))} style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
                      {on ? (
                        <LinearGradient colors={accentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dropItem}>
                          <OptIcon opt={o} color="#fff" />
                          <T variant="small" color="#fff" style={{ flex: 1, fontFamily: fonts.semibold }} numberOfLines={1}>
                            {o.label}
                          </T>
                          <Ionicons name="checkmark-circle" size={16} color="#fff" />
                        </LinearGradient>
                      ) : (
                        <View style={styles.dropItem}>
                          <OptIcon opt={o} color={colors.textMuted} />
                          <T variant="small" style={{ flex: 1, fontFamily: fonts.semibold }} numberOfLines={1}>
                            {o.label}
                          </T>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </>
        ) : null}
      </View>
    </Screen>
  );
}

type DropOpt = { key: string; label: string; emoji?: string; icon?: React.ComponentProps<typeof Ionicons>['name'] };

function OptIcon({ opt, color }: { opt: DropOpt; color: string }) {
  if (opt.emoji)
    return (
      <T style={{ fontSize: 15, lineHeight: 19 }} maxFontSizeMultiplier={1}>
        {opt.emoji}
      </T>
    );
  return opt.icon ? <Ionicons name={opt.icon} size={15} color={color} /> : null;
}

/** One filter: a small caption and the chosen value in a pill with a chevron. */
function FilterDrop({ label, opt, open, onPress }: { label: string; opt: DropOpt; open: boolean; onPress: () => void }) {
  const { colors } = useThemeColors();
  return (
    <Pressable onPress={withTap(onPress)} style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.98 }] }]}>
      <View style={[styles.drop, { backgroundColor: colors.surface, borderColor: open ? colors.primary : colors.border }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="tiny" muted style={{ fontFamily: fonts.semibold, letterSpacing: 0.6 }} numberOfLines={1}>
            {label.toUpperCase()}
          </T>
          <Row gap={6}>
            <OptIcon opt={opt} color={colors.primary} />
            <T variant="small" style={{ flex: 1, fontFamily: fonts.bold }} numberOfLines={1}>
              {opt.label}
            </T>
          </Row>
        </View>
        <LinearGradient colors={accentGradient} style={styles.chevron}>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={15} color="#fff" />
        </LinearGradient>
      </View>
    </Pressable>
  );
}

function buildItems(d: GameHistory, mode: Mode, t: TFunction): Item[] {
  const partyName = (p: GameHistory['party'][number]) => p.title || (p.host ? t('party.hostGame', { name: p.host }) : t(`party.${p.kind}.title`));
  const list: Item[] = [];
  if (mode === 'games') {
    d.housie.forEach((r) =>
      list.push({
        key: `h${r.roomId}`,
        at: r.at,
        game: 'housie',
        title: r.title,
        sub: `${t('history.housieName')} · ${day(r.at)}`,
        chips: [
          { icon: r.kind === 'series' ? 'layers' : 'grid', text: r.kind === 'series' ? t('kind.series') : t('kind.normal') },
          { icon: 'albums', text: t('history.gamesCount', { count: r.games }) },
          ...(r.players ? [{ icon: 'people' as const, text: String(r.players) }] : []),
          ...(r.prizes ? [{ icon: 'trophy' as const, text: String(r.prizes) }] : []),
        ],
        won: r.prizes > 0,
        stake: r.stake,
        amount: r.won - r.spent,
        signed: true,
      }),
    );
    d.party.forEach((p) =>
      list.push({
        key: `p${p.id}`,
        at: p.at,
        game: p.kind as PartyKind,
        title: partyName(p),
        sub: `${t(`party.${p.kind}.title`)} · ${day(p.at)}`,
        chips: [
          { icon: 'people', text: String(p.players) },
          ...(p.place ? [{ icon: 'podium' as const, text: t('history.place', { place: p.place, count: p.players }) }] : []),
          ...(p.rounds > 1 ? [{ icon: 'repeat' as const, text: t('history.rounds', { count: p.rounds }) }] : []),
        ],
        won: p.won,
        stake: p.stake,
        amount: p.stake === 'coins' ? p.earned - p.entry : p.stake === 'amount' ? p.earned - p.amount : 0,
        signed: true,
      }),
    );
  } else {
    d.prizes.forEach((w, i) =>
      list.push({
        key: `w${i}${w.at}`,
        at: w.at,
        game: 'housie',
        title: t(`prizes.${w.prize}`),
        sub: '',
        chips: [],
        room: w.title,
        gameNo: w.gameNo,
        date: day(w.at),
        won: true,
        stake: w.stake,
        amount: w.amount,
        signed: false,
        prize: w.prize,
      }),
    );
    d.party
      .filter((p) => p.won)
      .forEach((p) =>
        list.push({
          key: `pw${p.id}`,
          at: p.at,
          game: p.kind as PartyKind,
          title: t(`party.${p.kind}.title`),
          sub: '',
          chips: [{ icon: 'people', text: t('history.ofPlayers', { count: p.players }) }],
          room: partyName(p),
          date: day(p.at),
          won: true,
          stake: p.stake,
          amount: p.earned,
          signed: false,
        }),
      );
  }
  // Newest first, Housie and party together.
  return list.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

/** A game's own icon: Housie = a gold-rimmed ball tile; party games = their emoji in their colours. */
function GameIcon({ game, prize }: { game: Item['game']; prize?: string }) {
  if (game === 'housie') {
    return (
      <LinearGradient colors={prize ? GOLD : accentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
        {prize ? <Ionicons name={prize === 'full_house' ? 'trophy' : 'ribbon'} size={22} color="#3B1D00" /> : <T style={styles.iconEmoji} maxFontSizeMultiplier={1}>🎱</T>}
      </LinearGradient>
    );
  }
  const look = PARTY_LOOK[game];
  return (
    <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
      <T style={styles.iconEmoji} maxFontSizeMultiplier={1}>
        {look.emoji}
      </T>
    </LinearGradient>
  );
}

function HistoryCard({ item }: { item: Item }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: item.won ? '#E9A400' : colors.border }]}>
      <GameIcon game={item.game} prize={item.prize} />
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <T variant="bodyMedium" numberOfLines={1}>
          {item.title}
        </T>
        <T variant="tiny" muted numberOfLines={1}>
          {item.sub}
        </T>
        <Row gap={5} style={{ flexWrap: 'wrap', marginTop: 2 }}>
          {item.chips.map((c, i) => (
            <View key={i} style={[styles.info, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name={c.icon} size={10} color={colors.textMuted} />
              <T variant="tiny" muted numberOfLines={1}>
                {c.text}
              </T>
            </View>
          ))}
        </Row>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 5 }}>
        {item.won ? (
            <LinearGradient colors={GOLD} style={styles.result}>
              <Ionicons name="trophy" size={11} color="#3B1D00" />
              <T variant="tiny" color="#3B1D00" style={{ fontFamily: fonts.bold }}>
                {t('history.f_won')}
              </T>
            </LinearGradient>
          ) : (
            <View style={[styles.result, { backgroundColor: colors.surfaceAlt }]}>
              <T variant="tiny" muted style={{ fontFamily: fonts.bold }}>
                {t('history.f_lost')}
              </T>
            </View>
        )}
        <Amount stake={item.stake} value={item.amount} signed={item.signed} />
      </View>
    </View>
  );
}

/** A prize: the medal + prize name, then the room and which game in it on their own labelled lines. */
function PrizeCard({ item }: { item: Item }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const full = item.prize === 'full_house';
  const party = item.game !== 'housie';
  return (
    <View style={[styles.prizeCard, { backgroundColor: colors.surface, borderColor: full || party ? '#E9A400' : colors.border }]}>
      <LinearGradient colors={['rgba(245,183,0,0.18)', 'rgba(245,183,0,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.6 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['#FFE27A', '#E9A400', '#B45309']} style={styles.prizeBar} />
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <View style={styles.medal}>
          <GameIcon game={item.game} prize={item.prize ?? (party ? undefined : 'x')} />
          {party ? (
            <LinearGradient colors={GOLD} style={styles.medalBadge}>
              <Ionicons name="trophy" size={10} color="#3B1D00" />
            </LinearGradient>
          ) : null}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
          <Row gap={8} style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="tiny" style={{ color: '#B45309', fontFamily: fonts.bold, letterSpacing: 0.8 }} numberOfLines={1}>
                {(party ? t('history.partyWinner') : full ? t('history.p_full') : t('history.won')).toUpperCase()}
              </T>
              <T variant="bodyMedium" style={{ fontFamily: fonts.bold }} numberOfLines={1}>
                {item.title}
              </T>
            </View>
            <View style={[styles.amountPill, { backgroundColor: colors.surfaceAlt }]}>
              <Amount stake={item.stake} value={item.amount} />
            </View>
          </Row>
          <View style={[styles.prizeInfo, { backgroundColor: colors.surfaceAlt }]}>
            <InfoLine icon="home" label={t('history.room')} value={item.room ?? ''} />
            {item.gameNo ? <InfoLine icon="albums" label={t('history.filterGame')} value={t('history.gameInRoom', { n: item.gameNo })} /> : null}
            {item.chips.map((c, i) => (
              <InfoLine key={i} icon={c.icon} label="" value={c.text} />
            ))}
            <InfoLine icon="calendar" label={t('history.date')} value={item.date ?? ''} />
          </View>
        </View>
      </Row>
    </View>
  );
}

function InfoLine({ icon, label, value }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string }) {
  const { colors } = useThemeColors();
  return (
    <Row gap={6}>
      <Ionicons name={icon} size={12} color={colors.textMuted} />
      {label ? (
        <T variant="tiny" muted style={{ width: 46 }} numberOfLines={1}>
          {label}
        </T>
      ) : null}
      <T variant="tiny" style={{ flex: 1, fontFamily: fonts.semibold }} numberOfLines={1}>
        {value}
      </T>
    </Row>
  );
}

const styles = StyleSheet.create({
  dropRow: { paddingVertical: spacing.sm + 2 },
  drop: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 8, paddingVertical: 8, borderRadius: 16, borderWidth: 1.5 },
  chevron: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dropList: { position: 'absolute', width: '49%', borderRadius: 16, borderWidth: 1, padding: 6, elevation: 12, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  dropItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 10, borderRadius: 11 },
  prizeCard: { borderRadius: 18, borderWidth: 1.5, padding: 12, paddingLeft: 16, overflow: 'hidden' },
  prizeBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  medal: { width: 48, height: 48 },
  medalBadge: { position: 'absolute', right: -4, bottom: -4, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  amountPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  prizeInfo: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7, gap: 4 },
  loading: { alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1 },
  icon: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  iconEmoji: { fontSize: 24, lineHeight: 30 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  amount: { fontFamily: fonts.bold, fontSize: 14.5, lineHeight: 19 },
});
