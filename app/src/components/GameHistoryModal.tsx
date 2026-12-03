import React from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CoinIcon } from '@/components/CoinIcon';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { T } from '@/components/ui';
import { profileService, type Stake } from '@/services/profileService';
import { PARTY_LOOK } from '@/screens/party/parts/Premium';
import { accentGradient, fonts, heroGradient, spacing, useThemeColors } from '@/theme';

const num = (n: number) => Math.round(Number(n) || 0).toLocaleString('en-IN');
const day = (at: string) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** An amount the way the game was played: coins (crown coin), ₹ score, or Free. */
function Amount({ stake, value, signed }: { stake: Stake; value: number; signed?: boolean }) {
  const { t } = useTranslation();
  if (stake === 'free') return <T style={[styles.amount, { color: '#94A3B8' }]}>{t('history.free')}</T>;
  const color = !signed ? '#B45309' : value > 0 ? '#16A34A' : value < 0 ? '#DC2626' : '#64748B';
  const text = `${signed && value > 0 ? '+' : signed && value < 0 ? '−' : ''}${stake === 'amount' ? '₹' : ''}${num(Math.abs(value))}`;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {stake === 'coins' ? <CoinIcon size={16} /> : null}
      <T style={[styles.amount, { color }]}>{text}</T>
    </View>
  );
}

/**
 * Profile → Games / Prizes (owner, 2026-12-03): every Housie room and party game I played with what
 * I won, or every prize I won. Old rooms / games are cleared after a while, so they drop out here too.
 */
export function GameHistoryModal({ mode, onClose }: { mode: 'games' | 'prizes' | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const q = useQuery({ queryKey: ['myGameHistory'], queryFn: profileService.gameHistory, enabled: mode !== null, staleTime: 15_000 });
  const d = q.data;
  const partyTitle = (kind: string) => (kind in PARTY_LOOK ? t(`party.${kind}.title`) : kind);
  const partyEmoji = (kind: string) => (kind in PARTY_LOOK ? PARTY_LOOK[kind as keyof typeof PARTY_LOOK].emoji : '🎲');

  const rows: React.ReactNode[] = [];
  if (d && mode === 'games') {
    if (d.housie.length) rows.push(<Heading key="h1" icon="grid" text={t('history.housie')} />);
    d.housie.forEach((r) =>
      rows.push(
        <View key={r.roomId} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <LinearGradient colors={accentGradient} style={styles.badge}>
            <Ionicons name={r.kind === 'series' ? 'albums' : 'grid'} size={17} color="#fff" />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <T variant="bodyMedium" numberOfLines={1}>
              {r.title}
            </T>
            <T variant="tiny" muted numberOfLines={1}>
              {day(r.at)} · {t('history.gamesCount', { count: r.games })} · 🏆 {r.prizes}
            </T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Amount stake={r.stake} value={r.won - r.spent} signed />
            {r.stake !== 'free' ? (
              <T variant="tiny" muted>
                {t('history.won')} {r.stake === 'amount' ? '₹' : ''}
                {num(r.won)}
              </T>
            ) : null}
          </View>
        </View>,
      ),
    );
    if (d.party.length) rows.push(<Heading key="h2" icon="sparkles" text={t('history.party')} />);
    d.party.forEach((p) =>
      rows.push(
        <View key={p.id} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <LinearGradient colors={p.kind in PARTY_LOOK ? PARTY_LOOK[p.kind as keyof typeof PARTY_LOOK].colors : accentGradient} style={styles.badge}>
            <T style={{ fontSize: 18, lineHeight: 23 }} maxFontSizeMultiplier={1}>
              {partyEmoji(p.kind)}
            </T>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <T variant="bodyMedium" numberOfLines={1}>
              {partyTitle(p.kind)}
            </T>
            <T variant="tiny" muted numberOfLines={1}>
              {day(p.at)} · {p.won ? t('history.youWon') : p.place ? t('history.place', { place: p.place, count: p.players }) : t('history.played')}
            </T>
          </View>
          <Amount stake={p.stake} value={p.stake === 'coins' ? p.earned - p.entry : p.stake === 'amount' ? p.earned - p.amount : 0} signed />
        </View>,
      ),
    );
  }
  if (d && mode === 'prizes') {
    const partyWins = d.party.filter((p) => p.won);
    if (d.prizes.length) rows.push(<Heading key="h1" icon="grid" text={t('history.housie')} />);
    d.prizes.forEach((w, i) =>
      rows.push(
        <View key={`p${i}`} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <LinearGradient colors={['#FFE27A', '#E9A400']} style={styles.badge}>
            <Ionicons name={w.prize === 'full_house' ? 'trophy' : 'ribbon'} size={17} color="#3B1D00" />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <T variant="bodyMedium" numberOfLines={1}>
              {t(`prizes.${w.prize}`)}
            </T>
            <T variant="tiny" muted numberOfLines={1}>
              {w.title} · {t('history.gameNo', { n: w.gameNo })} · {day(w.at)}
            </T>
          </View>
          <Amount stake={w.stake} value={w.amount} />
        </View>,
      ),
    );
    if (partyWins.length) rows.push(<Heading key="h2" icon="sparkles" text={t('history.party')} />);
    partyWins.forEach((p) =>
      rows.push(
        <View key={p.id} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <LinearGradient colors={p.kind in PARTY_LOOK ? PARTY_LOOK[p.kind as keyof typeof PARTY_LOOK].colors : accentGradient} style={styles.badge}>
            <T style={{ fontSize: 18, lineHeight: 23 }} maxFontSizeMultiplier={1}>
              {partyEmoji(p.kind)}
            </T>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <T variant="bodyMedium" numberOfLines={1}>
              🏆 {partyTitle(p.kind)}
            </T>
            <T variant="tiny" muted numberOfLines={1}>
              {day(p.at)} · {t('history.ofPlayers', { count: p.players })}
            </T>
          </View>
          <Amount stake={p.stake} value={p.earned} />
        </View>,
      ),
    );
  }

  return (
    <Modal visible={mode !== null} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.back}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.background, paddingBottom: insets.bottom + spacing.md }]}>
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
            <HeaderStars few />
            <GoldLine />
            <LinearGradient colors={mode === 'prizes' ? ['#FFE27A', '#E9A400'] : accentGradient} style={styles.headIcon}>
              <Ionicons name={mode === 'prizes' ? 'trophy' : 'game-controller'} size={20} color={mode === 'prizes' ? '#3B1D00' : '#fff'} />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <T style={styles.headTitle}>{mode === 'prizes' ? t('history.prizesTitle') : t('history.gamesTitle')}</T>
              <T variant="tiny" color="rgba(255,255,255,0.75)">
                {t('history.kept')}
              </T>
            </View>
            <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityLabel={t('common.close')}>
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>
          </LinearGradient>
          <ScrollView contentContainerStyle={{ padding: spacing.md, gap: 8 }}>
            {q.isLoading ? (
              <ActivityIndicator style={{ marginTop: 30 }} color={colors.primary} />
            ) : rows.length ? (
              rows
            ) : (
              <T muted center style={{ marginTop: 30 }}>
                {mode === 'prizes' ? t('history.noPrizes') : t('history.noGames')}
              </T>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Heading({ icon, text }: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string }) {
  const { colors } = useThemeColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
      <Ionicons name={icon} size={14} color={colors.primary} />
      <T variant="smallBold" color={colors.primary}>
        {text}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(5,3,20,0.6)' },
  sheet: { maxHeight: '86%', borderTopLeftRadius: 26, borderTopRightRadius: 26, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: spacing.md, paddingVertical: spacing.lg },
  headIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  headTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: '#fff' },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, borderWidth: 1 },
  badge: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  amount: { fontFamily: fonts.bold, fontSize: 14.5, lineHeight: 19 },
});
