import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Row, T } from '@/components/ui';
import { GlassSheen } from '@/components/GlassSheen';
import { DropSection } from '@/components/DropSection';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { ThemeMini } from '@/components/AppThemePicker';
import { CoinIcon } from '@/components/CoinIcon';
import { AurexIcon } from '@/components/AurexIcon';
import { STORE_ITEMS } from '@/data/storeCatalog';
import { ShineSweep } from '@/screens/party/parts/Premium';
import { challengeService, challengesKey, type Challenge, type ChallengeReward, type ChallengeTask } from '@/services/challengeService';
import { refreshWallet } from '@/services/billing';
import { playGameSound, withTap } from '@/services/sounds';
import { useChallengeBus } from '@/state/challengeBus';
import { useSettingsStore } from '@/state/settingsStore';
import { showToast } from '@/state/toastStore';
import { errorMessage } from '@/localization/errorMessages';
import { APP_THEMES, fonts, heroGradient, spacing, type AppThemeKey } from '@/theme';

const GOLD: [string, string, string] = ['#FFF1A8', '#F5B700', '#B87400'];
const INK = '#3B1D00';

const TASK_ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  daily_bonus: 'gift',
  games: 'game-controller',
  housie_games: 'grid',
  party_games: 'people',
  prizes: 'trophy',
};

/** Premium packs a theme_pick reward may choose from (the Store's Premium packs). */
const PICK_PACKS = STORE_ITEMS.filter((s) => s.kind === 'bundle' && Number(s.code.slice(2)) >= 15).map((s) => ({ code: s.code, theme: `pk_${s.key}` as AppThemeKey }));

export function useChallenges(enabled = true) {
  return useQuery({ queryKey: challengesKey, queryFn: challengeService.mine, enabled, staleTime: 60_000 });
}

export function rewardText(t: TFunction, r: ChallengeReward): string {
  if (r.type === 'theme_pick') return t('challenges.reward.theme_pick', { days: r.days });
  if (r.type === 'premium_days') return t('challenges.reward.premium_days', { days: r.days });
  if (r.type === 'coins') return t('challenges.reward.coins', { amount: r.amount });
  return t('challenges.reward.aurex', { amount: r.amount });
}

function RewardIcon({ r, size = 18 }: { r: ChallengeReward; size?: number }) {
  if (r.type === 'coins') return <CoinIcon size={size} />;
  if (r.type === 'aurex') return <AurexIcon size={size} />;
  return <Ionicons name={r.type === 'premium_days' ? 'diamond' : 'color-palette'} size={size} color="#FDE68A" />;
}

/** One task row: icon disc, name, n / target, a tick when done. */
function TaskRow({ task }: { task: ChallengeTask }) {
  const { t } = useTranslation();
  const done = task.done >= task.target;
  return (
    <Row gap={10} style={styles.task}>
      <View style={[styles.taskIcon, done && styles.taskIconDone]}>
        <Ionicons name={TASK_ICON[task.kind] ?? 'checkmark'} size={15} color={done ? INK : '#FDE68A'} />
      </View>
      <View style={{ flex: 1 }}>
        <T style={styles.taskName} numberOfLines={1}>{t(`challenges.task.${task.kind}`, { count: task.target })}</T>
        <View style={styles.bar}>
          <LinearGradient colors={done ? ['#86EFAC', '#22C55E'] : GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.barFill, { width: `${Math.round((task.done / Math.max(task.target, 1)) * 100)}%` }]} />
        </View>
      </View>
      <T style={[styles.taskCount, done && { color: '#86EFAC' }]}>{task.done} / {task.target}</T>
      <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={done ? '#22C55E' : 'rgba(255,255,255,0.35)'} />
    </Row>
  );
}

/** The streak as a row of days (7) or a grid (30): done = gold tick, today = glowing ring, the rest dim. */
function Timeline({ c }: { c: Challenge }) {
  const small = c.days > 10;
  const today = c.status === 'active' ? c.streak + (c.todayDone ? 0 : 1) : 0; // 1-based day number of today
  const size = small ? 14 : 24;
  return (
    <View style={[styles.timeline, small && { gap: 5 }]}>
      {Array.from({ length: c.days }, (_, i) => {
        const n = i + 1;
        const done = n <= c.streak;
        const isToday = n === today;
        return (
          <View key={n} style={{ alignItems: 'center', gap: 2 }}>
            {done ? (
              <LinearGradient colors={GOLD} style={[styles.day, { width: size, height: size, borderRadius: size / 2 }]}>
                <Ionicons name="checkmark" size={small ? 10 : 14} color={INK} />
              </LinearGradient>
            ) : (
              <View style={[styles.day, styles.dayOpen, { width: size, height: size, borderRadius: size / 2 }, isToday && styles.dayToday]}>
                {!small ? <T style={[styles.dayNo, isToday && { color: '#FDE68A' }]}>{n}</T> : null}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}


/** What the challenge gives: turning gold rays behind a gift medallion, a gold ribbon, the reward in big letters, a peek at what it is, a light sweep. */
function RewardCard({ r }: { r: ChallengeReward }) {
  const { t } = useTranslation();
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a1 = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: true }));
    const a2 = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 1100, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 1100, useNativeDriver: true })]));
    a1.start();
    a2.start();
    return () => { a1.stop(); a2.stop(); };
  }, [spin, pulse]);
  const peek = PICK_PACKS.map((p) => APP_THEMES[p.theme]?.hero).filter(Boolean) as string[][];
  const shown = peek.slice(0, 6);
  return (
    <LinearGradient colors={['#FFFBE0', '#F5B700', '#8A5A00', '#FFE27A', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.rewardEdge}>
      <LinearGradient colors={[heroGradient[2], heroGradient[1], '#0A0610']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.rewardCard}>
        <LinearGradient pointerEvents="none" colors={['rgba(253,230,138,0.22)', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.rewardGlow} />
        <ShineSweep width={360} every={3400} />
        <Row gap={12}>
          <View style={styles.giftWrap}>
            <Animated.View pointerEvents="none" style={[styles.rays, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
              {Array.from({ length: 12 }, (_, i) => (
                <LinearGradient key={i} colors={['rgba(253,230,138,0.55)', 'rgba(253,230,138,0)']} style={[styles.ray, { transform: [{ rotate: `${i * 30}deg` }, { translateY: -20 }] }]} />
              ))}
            </Animated.View>
            <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }] }}>
              <LinearGradient colors={['#FFFBE0', '#F5B700', '#8A5A00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.giftRing}>
                <LinearGradient colors={['#FFF1A8', '#F5B700', '#C27803']} style={styles.gift}>
                  <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={StyleSheet.absoluteFill} />
                  <Ionicons name="gift" size={24} color={INK} />
                </LinearGradient>
              </LinearGradient>
            </Animated.View>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.ribbon}>
              <Ionicons name="sparkles" size={10} color={INK} />
              <T style={styles.ribbonText}>{t('challenges.yourReward')}</T>
            </LinearGradient>
            <T style={styles.rewardBig} numberOfLines={2}>{rewardText(t, r)}</T>
          </View>
        </Row>
        {r.type === 'theme_pick' ? (
          <Row style={styles.peekRow}>
            <Row>
              {shown.map((h, i) => (
                <LinearGradient key={i} colors={[h[2], h[1], h[0]] as [string, string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.peek, { marginLeft: i ? -8 : 0, zIndex: 9 - i }]} />
              ))}
            </Row>
            <T style={styles.peekText} numberOfLines={1}>{t('challenges.pickAnyOf', { n: peek.length })}</T>
          </Row>
        ) : null}
      </LinearGradient>
    </LinearGradient>
  );
}

/** Day n of N as a gold progress ring (a trophy once the streak is full). */
function DayRing({ n, total, ready }: { n: number; total: number; ready: boolean }) {
  const size = 54, sw = 5, r = (size - sw) / 2, len = 2 * Math.PI * r, p = Math.min(1, n / Math.max(total, 1));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGrad id="dayring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF1A8" />
            <Stop offset="0.5" stopColor="#F5B700" />
            <Stop offset="1" stopColor="#B87400" />
          </SvgGrad>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.14)" strokeWidth={sw} fill="rgba(0,0,0,0.25)" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="url(#dayring)" strokeWidth={sw} fill="none" strokeLinecap="round" strokeDasharray={`${len * p} ${len}`} rotation={-90} origin={`${size / 2}, ${size / 2}`} />
      </Svg>
      {ready ? (
        <Ionicons name="trophy" size={24} color="#FDE68A" />
      ) : (
        <>
          <T style={styles.ringN}>{n}</T>
          <T style={styles.ringOf}>/ {total}</T>
        </>
      )}
    </View>
  );
}

/** The days as a chain on a gold track (like the daily bonus path); 30 days = two rows of small beads. */
function DayChain({ c }: { c: Challenge }) {
  const today = c.status === 'active' ? c.streak + (c.todayDone ? 0 : 1) : 0;
  if (c.days > 10) return <Timeline c={c} />;
  const fill = c.days > 1 ? Math.min(1, Math.max(0, (c.streak - 1) / (c.days - 1))) : 1;
  return (
    <View style={styles.chain}>
      <View style={styles.chainTrack}>
        <LinearGradient colors={['#FDE68A', '#F5B700']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 4, width: `${fill * 100}%` }} />
      </View>
      {Array.from({ length: c.days }, (_, i) => {
        const n = i + 1, done = n <= c.streak, isToday = n === today;
        return (
          <View key={n} style={{ alignItems: 'center', gap: 3 }}>
            {done ? (
              <LinearGradient colors={GOLD} style={styles.chainNode}>
                <Ionicons name="checkmark" size={13} color={INK} />
              </LinearGradient>
            ) : (
              <View style={[styles.chainNode, styles.chainOpen, isToday && styles.chainToday]}>
                <T style={[styles.chainNo, isToday && { color: '#FDE68A' }]}>{n}</T>
              </View>
            )}
            {n === c.days ? <Ionicons name="gift" size={10} color="#FDE68A" /> : null}
          </View>
        );
      })}
    </View>
  );
}

/** One of today's tasks as a compact chip: icon, n / target, its name, a thin bar. */
function TaskChip({ task }: { task: ChallengeTask }) {
  const { t } = useTranslation();
  const done = task.done >= task.target;
  return (
    <View style={[styles.chip, done && styles.tile2Done]}>
      <Row gap={6}>
        <View style={[styles.chipIcon, done && styles.taskIconDone]}>
          <Ionicons name={done ? 'checkmark' : TASK_ICON[task.kind] ?? 'checkmark'} size={12} color={done ? INK : '#FDE68A'} />
        </View>
        <T style={[styles.chipCount, done && { color: '#86EFAC' }]}>
          {task.done}/{task.target}
        </T>
      </Row>
      <T style={styles.chipName} numberOfLines={1}>{t(`challenges.task.${task.kind}`, { count: task.target })}</T>
      <View style={[styles.bar, { marginTop: 2 }]}>
        <LinearGradient colors={done ? ['#86EFAC', '#22C55E'] : GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.barFill, { width: `${Math.round((task.done / Math.max(task.target, 1)) * 100)}%` }]} />
      </View>
    </View>
  );
}

/** One of today's tasks as a tile: icon, big n / target, its name and a bar. */
function TaskTile({ task }: { task: ChallengeTask }) {
  const { t } = useTranslation();
  const done = task.done >= task.target;
  return (
    <View style={[styles.tile2, done && styles.tile2Done]}>
      <Row gap={6} style={{ justifyContent: 'space-between' }}>
        <View style={[styles.taskIcon, done && styles.taskIconDone]}>
          <Ionicons name={TASK_ICON[task.kind] ?? 'checkmark'} size={14} color={done ? INK : '#FDE68A'} />
        </View>
        {done ? <Ionicons name="checkmark-circle" size={20} color="#22C55E" /> : null}
      </Row>
      <T style={[styles.tileCount, done && { color: '#86EFAC' }]}>
        {task.done}
        <T style={styles.tileOf}> / {task.target}</T>
      </T>
      <T style={styles.tileText} numberOfLines={2}>{t(`challenges.task.${task.kind}`, { count: task.target })}</T>
      <View style={styles.bar}>
        <LinearGradient colors={done ? ['#86EFAC', '#22C55E'] : GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.barFill, { width: `${Math.round((task.done / Math.max(task.target, 1)) * 100)}%` }]} />
      </View>
    </View>
  );
}

/** Home: the running challenge with its days, today's tasks and the reward; the next one shown locked. */
export function ChallengesCard() {
  const { t } = useTranslation();
  const q = useChallenges();
  const [claimFor, setClaimFor] = useState<Challenge | null>(null);
  const data = q.data;
  if (!data?.on) return null;
  const current = data.list.find((c) => c.status === 'ready') ?? data.list.find((c) => c.status === 'active');
  const locked = data.list.filter((c) => c.status === 'locked');
  if (!current) return null;

  const left = current ? current.tasks.filter((x) => x.done < x.target).length : 0;
  return (
    <View style={styles.wrap}>
      <ClaimChallengeModal c={claimFor} onClose={() => setClaimFor(null)} />
      {current ? (
        // A compact dropdown like the Profile sections (owner, 2026-12-31): the header says where I am, the rest opens inside.
        <DropSection
          compact
          hideRightOpen
          style={{ marginTop: 0 }}
          icon={current.status === 'ready' ? 'trophy' : 'flame'}
          tint={['#F59E0B', '#B91C1C']}
          title={current.title}
          subtitle={current.status === 'ready' ? t('challenges.readyShort') : current.todayDone ? t('challenges.todayDoneShort') : t('challenges.tasksLeft', { count: left })}
          right={
            <View style={styles.dayPill}>
              <T style={styles.dayPillText}>{t('challenges.dayOf', { n: current.streak, total: current.days })}</T>
            </View>
          }
        >
          {/* One gold-edged panel (owner, 2026-12-31: more premium, less tall): ring + reward, the day chain, task chips. */}
          <LinearGradient colors={['rgba(253,230,138,0.16)', 'rgba(253,230,138,0.03)', 'rgba(0,0,0,0.22)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.panel}>
            <Row gap={10}>
              <DayRing n={current.streak} total={current.days} ready={current.status === 'ready'} />
              <View style={{ flex: 1, gap: 2 }}>
                <T style={styles.heroLabel}>{t('challenges.streakLabel')}</T>
                <T style={styles.heroReward} numberOfLines={1}>{t('challenges.dayOfLong', { n: current.streak, total: current.days })}</T>
                <T style={styles.heroSub} numberOfLines={1}>
                  {current.status === 'ready' ? t('challenges.readyShort') : t('challenges.daysLeft', { count: current.daysLeft })}
                </T>
              </View>
            </Row>
            <DayChain c={current} />
            {current.status === 'ready' ? (
              <Pressable onPress={withTap(() => setClaimFor(current))} style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]}>
                <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.claim}>
                  <Ionicons name="gift" size={17} color={INK} />
                  <T style={styles.claimText}>{t('challenges.claim')}</T>
                </LinearGradient>
              </Pressable>
            ) : (
              <Row gap={6} style={{ alignItems: 'stretch' }}>
                {current.tasks.map((task) => (
                  <TaskChip key={task.kind} task={task} />
                ))}
              </Row>
            )}
            <RewardCard r={current.reward} />
          </LinearGradient>
          {locked.map((c) => (
            <Row key={c.code} gap={8} style={[styles.lockRow, { marginTop: 8 }]}>
              <Ionicons name="lock-closed" size={13} color="#FDE68A" />
              <T style={styles.lockSub} numberOfLines={1}>
                {c.title} · {t('challenges.lockedAfter', { name: c.requiresTitle ?? '' })}
              </T>
            </Row>
          ))}
        </DropSection>
      ) : null}
    </View>
  );
}

/** Claim: a theme_pick reward lets the player pick one Premium pack; the others just confirm. */
export function ClaimChallengeModal({ c, onClose }: { c: Challenge | null; onClose: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { width } = useWindowDimensions();
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const setTheme = useSettingsStore((s) => s.set);
  useEffect(() => setPick(null), [c?.code]);
  if (!c) return null;
  const isPick = c.reward.type === 'theme_pick';
  const cardW = Math.min(width - 32, 420);
  const tileW = Math.floor((cardW - 28 - 10) / 2);

  const go = async () => {
    if (isPick && !pick) return;
    setBusy(true);
    try {
      await challengeService.claim(c.code, pick ?? undefined);
      await refreshWallet().catch(() => undefined);
      qc.invalidateQueries({ queryKey: challengesKey });
      qc.invalidateQueries({ queryKey: ['me'] });
      qc.invalidateQueries({ queryKey: ['premium'] });
      playGameSound('winDraw');
      if (isPick && pick) {
        const theme = PICK_PACKS.find((p) => p.code === pick)?.theme;
        if (theme) setTheme({ appTheme: theme });
      }
      showToast({ variant: 'success', title: t('challenges.claimed'), message: rewardText(t, c.reward) });
      onClose();
    } catch (e) {
      showToast({ variant: 'error', title: t('challenges.errorTitle'), message: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={[styles.modal, { width: cardW }]}>
          <GlassSheen radius={22} />
          <LinearGradient colors={heroGradient as unknown as [string, string, string]} style={styles.modalHead}>
            <HeaderStars few />
            <LinearGradient colors={GOLD} style={styles.bigMedal}>
              <Ionicons name="trophy" size={30} color={INK} />
            </LinearGradient>
            <T style={styles.modalTitle}>{t('challenges.completeTitle')}</T>
            <T style={styles.modalSub}>{c.title}</T>
            <Pressable onPress={onClose} style={styles.close} hitSlop={8}>
              <Ionicons name="close" size={18} color="#fff" />
            </Pressable>
          </LinearGradient>
          <GoldLine />
          <View style={{ padding: 14, gap: 10 }}>
            <Row gap={8} style={styles.reward}>
              <RewardIcon r={c.reward} />
              <T style={styles.rewardText}>{rewardText(t, c.reward)}</T>
            </Row>
            {isPick ? (
              <>
                <T style={styles.section}>{t('challenges.pickPack')}</T>
                <ScrollView style={{ maxHeight: 330 }} contentContainerStyle={styles.grid}>
                  {PICK_PACKS.map((p) => {
                    const on = pick === p.code;
                    return (
                      <Pressable key={p.code} onPress={withTap(() => setPick(p.code))} style={[styles.tile, { width: tileW }, on && styles.tileOn]}>
                        <ThemeMini k={p.theme} w={tileW - 8} h={Math.round((tileW - 8) * 1.1)} />
                        <T style={styles.tileName} numberOfLines={1}>{t(`appTheme.${p.theme}`)}</T>
                        {on ? (
                          <View style={styles.tick}>
                            <Ionicons name="checkmark" size={14} color={INK} />
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </>
            ) : null}
            <Pressable onPress={withTap(go)} disabled={busy || (isPick && !pick)} style={({ pressed }) => [{ opacity: busy || (isPick && !pick) ? 0.55 : 1 }, pressed && { transform: [{ scale: 0.98 }] }]}>
              <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.claim}>
                {busy ? <ActivityIndicator color={INK} /> : <Ionicons name="gift" size={18} color={INK} />}
                <T style={styles.claimText}>{isPick ? t('challenges.claimPack') : t('challenges.claim')}</T>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

type Snap = Record<string, { tasks: number[]; streak: number; status: string; todayDone: boolean }>;

/**
 * After a daily bonus ad or a game, the challenges are reloaded; when a task moved on, a card pops up
 * with today's progress ("Daily bonus 1 / 5 — 4 left", "Games 0 / 1"), the day count and, once the
 * streak is full, a Claim button. The first load only remembers the state (no pop-up on app start).
 */
/**
 * The "one step done" moment (owner, 2027-01-01): a gold bar fills from where today's tasks were to
 * where they are now, a "+n step done" chip pops, and a sparkle (or the fanfare when the day or the
 * whole challenge is done) plays.
 */
function StepProgress({ c, from }: { c: Challenge; from: number }) {
  const { t } = useTranslation();
  const total = c.tasks.reduce((a, x) => a + x.target, 0) || 1;
  const doneNow = c.tasks.reduce((a, x) => a + Math.min(x.done, x.target), 0);
  const to = c.status === 'ready' || c.todayDone ? 1 : doneNow / total;
  const fill = useRef(new Animated.Value(from)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const shine = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0);
  useEffect(() => {
    fill.setValue(from);
    pop.setValue(0);
    shine.setValue(0);
    const big = c.status === 'ready' || c.todayDone;
    const s = setTimeout(() => playGameSound(big ? 'challengeDay' : 'challengeStep'), 320);
    // separate animations: the bar width runs on JS, the chip + shine on the native driver
    Animated.timing(fill, { toValue: to, duration: 900, delay: 300, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    Animated.sequence([Animated.delay(800), Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true })]).start();
    Animated.sequence([Animated.delay(1250), Animated.timing(shine, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true })]).start();
    return () => clearTimeout(s);
  }, [c.code, c.streak, doneNow, from]); // eslint-disable-line react-hooks/exhaustive-deps
  const gained = Math.max(0, Math.round(to * total - from * total));
  const pct = fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <View style={styles.stepWrap}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T style={styles.stepLabel}>{t('challenges.todayProgress')}</T>
        <Animated.View style={[styles.stepChip, { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>
          <Ionicons name="checkmark-circle" size={13} color={INK} />
          <T style={styles.stepChipText}>{to >= 1 ? t('challenges.allDoneToday') : t('challenges.stepDone', { count: Math.max(1, gained) })}</T>
        </Animated.View>
      </Row>
      <View style={styles.stepTrack} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <Animated.View style={[styles.stepFill, { width: pct }]}>
          <LinearGradient colors={to >= 1 ? ['#86EFAC', '#22C55E', '#15803D'] : ['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          <View style={styles.stepGloss} />
        </Animated.View>
        {w ? (
          <Animated.View pointerEvents="none" style={[styles.stepShine, { transform: [{ translateX: shine.interpolate({ inputRange: [0, 1], outputRange: [-40, w + 40] }) }, { rotate: '20deg' }] }]}>
            <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.7)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
          </Animated.View>
        ) : null}
      </View>
      <T style={styles.stepCount}>{t('challenges.stepsOf', { n: Math.min(doneNow, total), total })}</T>
    </View>
  );
}

export function ChallengeWatch() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const tick = useChallengeBus((s) => s.tick);
  const q = useChallenges();
  const snap = useRef<Snap | null>(null);
  const [show, setShow] = useState<Challenge | null>(null);
  const [from, setFrom] = useState(0);
  const [claimFor, setClaimFor] = useState<Challenge | null>(null);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!tick) return;
    // the server counts the game / ad a moment later: reload twice
    const a = setTimeout(() => qc.invalidateQueries({ queryKey: challengesKey }), 1500);
    const b = setTimeout(() => qc.invalidateQueries({ queryKey: challengesKey }), 6000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [tick, qc]);

  useEffect(() => {
    const d = q.data;
    if (!d) return;
    const next: Snap = {};
    for (const c of d.list) next[c.code] = { tasks: c.tasks.map((x) => x.done), streak: c.streak, status: c.status, todayDone: c.todayDone };
    const prev = snap.current;
    snap.current = next;
    if (!prev || !d.on) return;
    const moved = d.list.find((c) => {
      const p = prev[c.code];
      if (!p || c.status === 'locked' || c.status === 'claimed') return false;
      return c.status !== p.status || c.streak > p.streak || c.tasks.some((x, i) => x.done > (p.tasks[i] ?? 0));
    });
    if (moved) {
      const p = prev[moved.code];
      // today's share done before this step (a new day starts from 0)
      const before = p && p.streak === moved.streak ? moved.tasks.reduce((a, x, i) => a + Math.min(p.tasks[i] ?? 0, x.target), 0) : 0;
      const total = moved.tasks.reduce((a, x) => a + x.target, 0) || 1;
      setFrom(moved.todayDone && p && !p.todayDone ? before / total : Math.min(before / total, 1));
      setShow(moved);
    }
  }, [q.data]);

  useEffect(() => {
    if (!show) return;
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 7, tension: 70 }).start();
  }, [show, anim]);

  const ready = show?.status === 'ready';
  const view = useMemo(() => show, [show]);

  return (
    <>
      <ClaimChallengeModal c={claimFor} onClose={() => setClaimFor(null)} />
      <Modal visible={!!view} transparent animationType="fade" onRequestClose={() => setShow(null)} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => setShow(null)}>
          {view ? (
            <Animated.View
              style={[styles.pop, { opacity: anim, transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }, { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }]}
            >
              <Pressable onPress={() => undefined}>
                <GlassSheen radius={22} />
                <LinearGradient colors={heroGradient as unknown as [string, string, string]} style={styles.popHead}>
                  <HeaderStars few />
                  <Row gap={10}>
                    <LinearGradient colors={GOLD} style={styles.medal}>
                      <Ionicons name={ready ? 'trophy' : view.todayDone ? 'checkmark-done' : 'flame'} size={20} color={INK} />
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                      <T style={styles.title}>{ready ? t('challenges.completeTitle') : view.todayDone ? t('challenges.dayComplete') : t('challenges.progressTitle')}</T>
                      <T style={styles.sub} numberOfLines={1}>{view.title} · {t('challenges.dayOf', { n: view.streak, total: view.days })}</T>
                    </View>
                    <Pressable onPress={() => setShow(null)} style={styles.closeSmall} hitSlop={8}>
                      <Ionicons name="close" size={16} color="#fff" />
                    </Pressable>
                  </Row>
                </LinearGradient>
                <GoldLine />
                <View style={{ padding: 14, gap: 8 }}>
                  <StepProgress c={view} from={from} />
                  <Timeline c={view} />
                  {!ready
                    ? view.tasks.map((task) => (
                        <View key={task.kind} style={{ gap: 2 }}>
                          <TaskRow task={task} />
                          {task.done < task.target ? <T style={styles.remain}>{t('challenges.remaining', { count: task.target - task.done })}</T> : null}
                        </View>
                      ))
                    : null}
                  <Row gap={8} style={styles.reward}>
                    <RewardIcon r={view.reward} />
                    <T style={styles.rewardText} numberOfLines={2}>{rewardText(t, view.reward)}</T>
                  </Row>
                  <Pressable
                    onPress={withTap(() => {
                      const c = view;
                      setShow(null);
                      if (ready) setTimeout(() => setClaimFor(c), 250);
                    })}
                  >
                    <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.claim}>
                      <Ionicons name={ready ? 'gift' : 'checkmark'} size={18} color={INK} />
                      <T style={styles.claimText}>{ready ? t('challenges.claim') : t('challenges.ok')}</T>
                    </LinearGradient>
                  </Pressable>
                </View>
              </Pressable>
            </Animated.View>
          ) : null}
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  stepWrap: { padding: 10, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)', gap: 7 },
  stepLabel: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 1, color: '#FDE68A' },
  stepChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 99, backgroundColor: '#FDE68A' },
  stepChipText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: INK },
  stepTrack: { height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.4)', overflow: 'hidden' },
  stepFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 7, overflow: 'hidden' },
  stepGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: 5, backgroundColor: 'rgba(255,255,255,0.35)' },
  stepShine: { position: 'absolute', top: -10, bottom: -10, width: 30 },
  stepCount: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 15, color: 'rgba(255,255,255,0.8)', textAlign: 'right' },
  wrap: { paddingHorizontal: spacing.lg, marginTop: spacing.sm },
  rewardEdge: { borderRadius: 15, padding: 1.6 },
  rewardCard: { borderRadius: 13.5, padding: 12, gap: 10, overflow: 'hidden' },
  rewardGlow: { position: 'absolute', left: 0, right: 0, top: 0, height: 60 },
  giftWrap: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: 58, height: 58, alignItems: 'center', justifyContent: 'center' },
  ray: { position: 'absolute', width: 4, height: 26, borderRadius: 2 },
  giftRing: { width: 50, height: 50, borderRadius: 25, padding: 2 },
  gift: { flex: 1, borderRadius: 23, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ribbon: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 2.5, borderRadius: 99 },
  ribbonText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.2, color: INK },
  rewardBig: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: '#FFF1C2', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  peekRow: { justifyContent: 'space-between', backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 99, paddingVertical: 5, paddingHorizontal: 8, borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)' },
  peek: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#FDE68A' },
  peekText: { fontFamily: fonts.semibold, fontSize: 11.5, color: '#FDE68A', flexShrink: 1, marginLeft: 8 },
  panel: { padding: 10, gap: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  chip: { flex: 1, paddingVertical: 7, paddingHorizontal: 8, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.25)' },
  chipIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(253,230,138,0.12)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  chipCount: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 19, color: '#FDE68A' },
  chipName: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15, color: 'rgba(255,255,255,0.85)', marginTop: 3 },
  hero: { padding: 10, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)' },
  heroLabel: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#FDE68A', letterSpacing: 1 },
  heroReward: { flex: 1, fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#fff' },
  heroSub: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.75)' },
  ringN: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 22, color: '#FDE68A', marginTop: -4 },
  ringOf: { fontFamily: fonts.semibold, fontSize: 10, lineHeight: 12, color: 'rgba(255,255,255,0.75)', marginTop: -2 },
  chain: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 2 },
  chainTrack: { position: 'absolute', left: 13, right: 13, top: 10, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  chainNode: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  chainOpen: { backgroundColor: 'rgba(0,0,0,0.45)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.25)' },
  chainToday: { borderColor: '#FDE68A', borderWidth: 2 },
  chainNo: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 15, color: 'rgba(255,255,255,0.65)' },
  tile2: { flex: 1, padding: 10, gap: 4, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.3)' },
  tile2Done: { borderColor: 'rgba(134,239,172,0.6)', backgroundColor: 'rgba(34,197,94,0.12)' },
  tileCount: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 25, color: '#FDE68A' },
  tileOf: { fontFamily: fonts.semibold, fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  tileText: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: '#fff' },
  desc: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.78)' },
  card: { borderRadius: 20, overflow: 'hidden' },
  head: { padding: 14, overflow: 'hidden' },
  medal: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFF6C8' },
  title: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, color: '#fff' },
  sub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.8)' },
  dayPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.55)' },
  dayPillText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#FDE68A' },
  body: { padding: 14, gap: 9 },
  timeline: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  day: { alignItems: 'center', justifyContent: 'center' },
  dayOpen: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: 'rgba(0,0,0,0.25)' },
  dayToday: { borderColor: '#FDE68A', shadowColor: '#FDE68A', shadowOpacity: 0.8, shadowRadius: 6, elevation: 4 },
  dayNo: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 15, color: 'rgba(255,255,255,0.6)' },
  section: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, color: '#FDE68A', marginTop: 2 },
  task: { paddingVertical: 5, paddingHorizontal: 9, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  taskIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(253,230,138,0.12)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  taskIconDone: { backgroundColor: '#F5B700', borderColor: '#FFF1A8' },
  taskName: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, color: '#fff' },
  taskCount: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FDE68A' },
  bar: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.12)', marginTop: 4, overflow: 'hidden' },
  barFill: { height: 5, borderRadius: 3 },
  left: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.75)', textAlign: 'center' },
  doneNote: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#86EFAC', textAlign: 'center' },
  reward: { padding: 10, borderRadius: 12, backgroundColor: 'rgba(245,183,0,0.12)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.4)' },
  rewardText: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: '#FFF1C2' },
  claim: { height: 40, borderRadius: 14, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FDE68A' },
  claimText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: INK },
  lockRow: { padding: 9, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  lockIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  lockTitle: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#fff' },
  lockSub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.75)' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  modal: { borderRadius: 22, overflow: 'hidden', maxHeight: '90%' },
  modalHead: { alignItems: 'center', paddingTop: 18, paddingBottom: 14, paddingHorizontal: 14, overflow: 'hidden', gap: 4 },
  bigMedal: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFF6C8' },
  modalTitle: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 25, color: '#FDE68A', marginTop: 4 },
  modalSub: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: 'rgba(255,255,255,0.85)' },
  close: { position: 'absolute', top: 10, right: 10, width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  closeSmall: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { padding: 4, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)', backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', gap: 4 },
  tileOn: { borderColor: '#F5B700', backgroundColor: 'rgba(245,183,0,0.16)' },
  tileName: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: '#fff', paddingBottom: 2 },
  tick: { position: 'absolute', top: 8, right: 8, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5B700', borderWidth: 1, borderColor: '#FFF1A8' },
  pop: { width: '100%', maxWidth: 420, borderRadius: 22, overflow: 'hidden' },
  popHead: { padding: 14, overflow: 'hidden' },
  remain: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14, color: 'rgba(255,255,255,0.65)', marginLeft: 48 },
});

