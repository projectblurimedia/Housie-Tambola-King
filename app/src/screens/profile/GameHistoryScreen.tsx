import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useQuery } from '@tanstack/react-query';
import { CoinIcon } from '@/components/CoinIcon';
import { EmptyCard } from '@/components/EmptyCard';
import { Row, Screen, Segmented, T } from '@/components/ui';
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
  const [mode, setMode] = useState<Mode>(route.params?.mode ?? 'games');
  const [game, setGame] = useState<GameFilter>('all');
  const [result, setResult] = useState<ResultFilter>('all');
  const [prize, setPrize] = useState<PrizeFilter>('all');
  const q = useQuery({ queryKey: ['myGameHistory'], queryFn: profileService.gameHistory, staleTime: 15_000 });

  const all = useMemo(() => (q.data ? buildItems(q.data, mode, t) : []), [q.data, mode, t]);
  // Games that appear in this list (for the game filter chips).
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
  const sig = `${mode}|${game}|${result}|${prize}|${q.isLoading}`;
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [sig, fade]);

  const gameChip = (k: GameFilter) => {
    const look = k !== 'all' && k !== 'housie' ? PARTY_LOOK[k] : null;
    return {
      key: k,
      label: k === 'all' ? t('history.allGames') : k === 'housie' ? t('history.housieName') : t(`party.${k}.title`),
      icon: k === 'housie' ? '🎱' : look?.emoji,
    };
  };

  return (
    <Screen title={t('history.title')}>
      <View style={{ paddingTop: spacing.sm }}>
        <Segmented
          options={[
            { value: 'games', label: t('history.gamesTitle') },
            { value: 'prizes', label: t('history.prizesTitle') },
          ]}
          value={mode}
          onChange={(v) => setMode(v as Mode)}
        />
      </View>

      {/* Filters: game, then won / lost or prize type */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow} style={{ flexGrow: 0 }}>
        {(['all', ...kinds] as GameFilter[]).map((k) => {
          const c = gameChip(k);
          return <FilterChip key={k} active={game === k} label={c.label} emoji={c.icon} onPress={() => setGame(k)} />;
        })}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chipRow, { paddingTop: 0 }]} style={{ flexGrow: 0 }}>
        {mode === 'games'
          ? (['all', 'won', 'lost'] as ResultFilter[]).map((r) => (
              <FilterChip key={r} small active={result === r} label={t(`history.f_${r}`)} icon={r === 'won' ? 'trophy' : r === 'lost' ? 'close-circle' : 'apps'} onPress={() => setResult(r)} />
            ))
          : (['all', 'full', 'lines', 'columns', 'fast', 'party'] as PrizeFilter[]).map((p) => (
              <FilterChip key={p} small active={prize === p} label={t(`history.p_${p}`)} icon={p === 'full' ? 'trophy' : p === 'party' ? 'sparkles' : p === 'all' ? 'apps' : 'ribbon'} onPress={() => setPrize(p)} />
            ))}
      </ScrollView>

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
              items.map((i) => <HistoryCard key={i.key} item={i} mode={mode} />)
            ) : (
              <EmptyCard icon={mode === 'prizes' ? 'trophy' : 'game-controller'} title={mode === 'prizes' ? t('history.noPrizes') : t('history.noGames')} hint={t('history.kept')} />
            )}
          </ScrollView>
        </Animated.View>
      )}
    </Screen>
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
        sub: `${w.title} · ${day(w.at)}`,
        chips: [{ icon: 'albums', text: t('history.gameNo', { n: w.gameNo }) }],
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
          title: partyName(p),
          sub: `${t(`party.${p.kind}.title`)} · ${day(p.at)}`,
          chips: [{ icon: 'people', text: String(p.players) }],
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

function FilterChip({ active, label, emoji, icon, small, onPress }: { active: boolean; label: string; emoji?: string; icon?: React.ComponentProps<typeof Ionicons>['name']; small?: boolean; onPress: () => void }) {
  const { colors } = useThemeColors();
  const body = (
    <>
      {emoji ? (
        <T style={{ fontSize: 14, lineHeight: 18 }} maxFontSizeMultiplier={1}>
          {emoji}
        </T>
      ) : icon ? (
        <Ionicons name={icon} size={13} color={active ? '#fff' : colors.textMuted} />
      ) : null}
      <T variant={small ? 'tiny' : 'small'} color={active ? '#fff' : colors.text} style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
        {label}
      </T>
    </>
  );
  return (
    <Pressable onPress={withTap(onPress)} style={({ pressed }) => [pressed && { transform: [{ scale: 0.96 }] }]}>
      {active ? (
        <LinearGradient colors={accentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.chip, small && styles.chipSmall, { borderColor: 'transparent' }]}>
          {body}
        </LinearGradient>
      ) : (
        <View style={[styles.chip, small && styles.chipSmall, { backgroundColor: colors.surface, borderColor: colors.border }]}>{body}</View>
      )}
    </Pressable>
  );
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

function HistoryCard({ item, mode }: { item: Item; mode: Mode }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: item.won && mode === 'games' ? '#E9A400' : colors.border }]}>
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
        {mode === 'games' ? (
          item.won ? (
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
          )
        ) : null}
        <Amount stake={item.stake} value={item.amount} signed={item.signed} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chipRow: { gap: 8, paddingVertical: spacing.sm + 2, paddingRight: spacing.md },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 36, paddingHorizontal: 13, borderRadius: 18, borderWidth: 1 },
  chipSmall: { height: 30, paddingHorizontal: 11, borderRadius: 15 },
  loading: { alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1 },
  icon: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  iconEmoji: { fontSize: 24, lineHeight: 30 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  amount: { fontFamily: fonts.bold, fontSize: 14.5, lineHeight: 19 },
});
