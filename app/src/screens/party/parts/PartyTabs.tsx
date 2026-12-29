import React, { createContext, useContext, useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { GoldLine } from '@/components/HeaderStars';
import { Row, T } from '@/components/ui';
import { fonts, heroGradient, mixHex, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { withTap } from '@/services/sounds';
import type { PartyState } from '@/services/partyService';
import { GOLD_EDGE } from './Premium';

const GOLD_FILL = ['#FFF1A8', '#F5B700', '#B87400'] as const;
const MEDALS = ['🥇', '🥈', '🥉'];

export type PartyTab = 'game' | 'scores';
type Ctx = { tab: PartyTab; setTab: (t: PartyTab) => void; /** a game with its own tabs (Find the Spy) */ off?: boolean };
const PartyTabsContext = createContext<Ctx | null>(null);

/** Game / Scores for every party game while it is played (owner, 2026-12-29: like Find the Spy). */
export function PartyTabsProvider({ value, children }: { value: Ctx; children: React.ReactNode }) {
  return <PartyTabsContext.Provider value={value}>{children}</PartyTabsContext.Provider>;
}

/** The Game / Scores switch, drawn at the foot of the game's top bar (nothing outside a party game). */
export function PartyTabSwitch({ padded }: { padded?: boolean }) {
  const ctx = useContext(PartyTabsContext);
  const { t } = useTranslation();
  if (!ctx || ctx.off) return null;
  return (
    <View style={[styles.tabs, padded && { marginHorizontal: 8, marginBottom: 8 }]}>
      {(['game', 'scores'] as const).map((k) => {
        const on = ctx.tab === k;
        const inner = (
          <>
            <Ionicons name={k === 'game' ? 'game-controller' : 'trophy'} size={14} color={on ? '#3B1D00' : '#FDE68A'} />
            <T variant="smallBold" color={on ? '#3B1D00' : '#fff'}>
              {t(k === 'game' ? 'party.spy.tabGame' : 'party.spy.tabScores')}
            </T>
          </>
        );
        return (
          <Pressable key={k} onPress={withTap(() => ctx.setTab(k))} style={{ flex: 1 }}>
            {on ? (
              <LinearGradient colors={GOLD_FILL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tab}>
                {inner}
              </LinearGradient>
            ) : (
              <View style={styles.tab}>{inner}</View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** The score each game ranks by: wins for the board / card games played as a series, else the points. */
function valueOf(state: PartyState, userId: string, score: number): number {
  const k = state.game.kind;
  if (k === 'ludo' || k === 'rush') return Number((state.game.state as { wins?: Record<string, number> }).wins?.[userId] ?? 0);
  return score;
}

/** The Scores page: a full page over the game (the game keeps running under it); Game goes back. */
export function PartyScoresPage({ state, visible, onGame }: { state: PartyState; visible: boolean; onGame: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const g = state.game;
  const pop = useRef(new Animated.Value(0)).current;
  // the game ended / this screen closed: back on Game for the next game
  const back = useRef(onGame);
  back.current = onGame;
  useEffect(() => () => back.current(), []);
  useEffect(() => {
    if (!visible) return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }).start();
  }, [visible, pop]);
  const money = g.kind === 'biz';
  const wins = g.kind === 'ludo' || g.kind === 'rush';
  const ranked = state.players
    .filter((p) => p.active)
    .map((p) => ({ p, v: valueOf(state, p.userId, p.score) }))
    .sort((a, b) => b.v - a.v);
  const out = state.players.filter((p) => !p.active);
  const fmt = (v: number) => (money ? `₹${v.toLocaleString('en-IN')}` : wins ? t('party.scoresWins', { count: v }) : v.toLocaleString('en-IN'));
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onGame} statusBarTranslucent>
      <LinearGradient colors={[heroGradient[1], heroGradient[0], mixHex(heroGradient[0], '#000000', 0.4)]} style={[styles.page, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 }]}>
        <Animated.View style={{ flex: 1, opacity: pop, transform: [{ translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }}>
          <LinearGradient colors={GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headEdge}>
            <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
              <Row gap={10}>
                <View style={styles.headIcon}>
                  <Ionicons name="trophy" size={18} color="#3B1D00" />
                </View>
                <View style={{ flex: 1 }}>
                  <T variant="h3" color="#fff" numberOfLines={1}>
                    {t('party.scores')}
                  </T>
                  <T variant="tiny" color="rgba(255,255,255,0.8)" numberOfLines={1}>
                    {t(`party.${g.kind}.title`)}
                    {g.rounds > 1 ? ` · ${t('party.roundOf', { n: g.roundNo, total: g.rounds })}` : ''}
                  </T>
                </View>
              </Row>
              <View style={{ marginTop: 10 }}>
                <PartyTabsProvider value={{ tab: 'scores', setTab: (k) => k === 'game' && onGame() }}>
                  <PartyTabSwitch />
                </PartyTabsProvider>
              </View>
              <GoldLine />
            </LinearGradient>
          </LinearGradient>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingTop: 12, paddingBottom: 20 }}>
            {ranked.map(({ p, v }, i) => {
              const mine = p.userId === state.me.userId;
              const lead = i < 3 && v > 0;
              return (
                <LinearGradient
                  key={p.userId}
                  colors={i === 0 && v > 0 ? ['#FFF7CC', '#F5B700', '#B45309', '#FDE68A'] : mine ? GOLD_EDGE : ['rgba(255,255,255,0.28)', 'rgba(255,255,255,0.08)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.rowEdge}
                >
                  <LinearGradient colors={[mixHex(heroGradient[2], '#FFFFFF', 0.1), heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.row}>
                    <View style={styles.rank}>
                      {lead ? (
                        <T style={{ fontSize: 22, lineHeight: 26 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                          {MEDALS[i]}
                        </T>
                      ) : (
                        <T style={styles.rankNo} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                          {i + 1}
                        </T>
                      )}
                    </View>
                    <Avatar avatarKey={p.avatarKey} size={42} />
                    <T style={[styles.name, mine && { color: '#FDE68A' }]} numberOfLines={1}>
                      {mine ? t('party.you') : p.name}
                    </T>
                    <LinearGradient colors={GOLD_FILL} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pill}>
                      <T style={styles.pillText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                        {fmt(v)}
                      </T>
                    </LinearGradient>
                  </LinearGradient>
                </LinearGradient>
              );
            })}
            {out.length ? (
              <View style={styles.outBox}>
                <T variant="tiny" color="rgba(255,255,255,0.7)" style={{ fontFamily: fonts.bold, marginBottom: 6 }}>
                  {t('party.scoresLeft').toUpperCase()}
                </T>
                <Row gap={6} style={{ flexWrap: 'wrap' }}>
                  {out.map((p) => (
                    <View key={p.userId} style={styles.outChip}>
                      <Avatar avatarKey={p.avatarKey} size={22} />
                      <T variant="tiny" color="rgba(255,255,255,0.8)" numberOfLines={1}>
                        {p.name}
                      </T>
                    </View>
                  ))}
                </Row>
              </View>
            ) : null}
            <LinearGradient colors={GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.rowEdge}>
              <View style={[styles.how, { backgroundColor: heroGradient[0] }]}>
                <Row gap={8}>
                  <Ionicons name="information-circle" size={18} color="#FDE68A" />
                  <T variant="smallBold" color="#FDE68A">
                    {t('party.spy.pointsTitle')}
                  </T>
                </Row>
                <T variant="small" color="rgba(255,255,255,0.88)">
                  {t(`party.scoresHow.${g.kind}`)}
                </T>
              </View>
            </LinearGradient>
          </ScrollView>
        </Animated.View>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)' },
  tab: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 34, borderRadius: 10 },
  page: { flex: 1, paddingHorizontal: spacing.md },
  headEdge: { borderRadius: 20, padding: 1.5 },
  head: { borderRadius: 18.5, padding: 12, overflow: 'hidden' },
  headIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  rowEdge: { borderRadius: 18, padding: 1.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 16.5 },
  rank: { width: 30, alignItems: 'center' },
  rankNo: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20, color: 'rgba(255,255,255,0.8)' },
  name: { flex: 1, fontFamily: fonts.bold, fontSize: 15, lineHeight: 19, color: '#fff' },
  pill: { minWidth: 58, alignItems: 'center', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  pillText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#3B1D00' },
  outBox: { padding: 10, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  outChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 3, paddingRight: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' },
  how: { borderRadius: 16.5, padding: 12, gap: 6 },
});
