import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { flyCoins, type Point } from '@/state/coinFlyStore';
import { ShinyBorder } from '@/components/ShinyBorder';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { CoinIcon } from '@/components/CoinIcon';
import { Row, T } from '@/components/ui';
import { DropSection } from '@/components/DropSection';
import { claimTestReward, preloadRewarded, showRewarded, startAds, unitFor, useAdsStore } from '@/services/ads';
import { showToast } from '@/state/toastStore';
import { fonts, spacing } from '@/theme';
import { currentAppTheme } from '@/theme/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { HeaderStars } from '@/components/HeaderStars';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { AurexIcon } from '@/components/AurexIcon';
import { ConfirmModal } from '@/components/ConfirmModal';
import { CoinsModal } from '@/components/CoinsModal';
import { walletService } from '@/services/walletService';
import { useWalletStore } from '@/state/walletStore';
import { refreshWallet } from '@/services/billing';
import { bumpChallenges } from '@/state/challengeBus';
import { errorMessage } from '@/localization/errorMessages';
import { AdTag } from '@/components/AdTag';

/**
 * Coins window: "Watch an ad → +N coins" (owner's plan: 5 a day, 50 → 250). The server gives the
 * coins when AdMob confirms the ad was watched, so after an ad we wait for it to show up.
 */
/** Watch one rewarded ad; the coins come from the server once AdMob confirms it. */
function useWatchForCoins(source: string) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const cfg = useAdsStore((s) => s.config);
  const ready = useAdsStore((s) => s.ready);
  const pending = useAdsStore((s) => s.pending);
  const asking = useAdsStore((s) => s.ask === source);
  const [busy, setBusy] = useState(false);
  const { width: winW, height: winH } = useWindowDimensions();
  const on = ready && !!cfg?.enabled && !!unitFor('coins_reward');
  const left = cfg ? cfg.rewarded.perDay - cfg.rewarded.today : 0;
  // Load the next ad while the card is on screen, so a tap plays it at once.
  useEffect(() => {
    if (on && left > 0 && !pending) preloadRewarded();
  }, [on, left, pending]);
  /** Watch an ad; a watched one turns the button into "Claim reward +N" (owner, 2026-12-13). */
  const watch = async () => {
    if (!cfg || busy || pending) return;
    setBusy(true);
    const res = await showRewarded();
    setBusy(false);
    // A watched ad asks first: Claim now, or Later (the card then shows "Claim reward").
    if (res === 'earned') useAdsStore.setState({ pending: { coins: cfg.rewarded.next ?? 0, before: cfg.rewarded.today }, ask: source });
    else if (res === 'failed') showToast({ variant: 'info', title: t('ads.noAd') });
  };
  /** The claim: test mode asks the server; live mode waits for AdMob's signed callback (usually already there). */
  const claim = async (from?: Point) => {
    const p = useAdsStore.getState().pending;
    if (!p || busy) return;
    setBusy(true);
    if (useAdsStore.getState().config?.testMode) await claimTestReward().catch(() => false);
    let got = false;
    for (let i = 0; i < 8; i++) {
      await startAds(true).catch(() => undefined);
      got = (useAdsStore.getState().config?.rewarded.today ?? 0) > p.before;
      if (got) break;
      await new Promise((ok) => setTimeout(ok, 1500));
    }
    setBusy(false);
    if (got) {
      useAdsStore.setState({ pending: null, ask: null });
      // Coins fly from the tap to the header pill, which beats and counts up (no toast over it).
      const before = (qc.getQueryData(['me']) as { coins?: number } | undefined)?.coins ?? 0;
      flyCoins(from ?? { x: winW / 2, y: winH / 2 }, p.coins, before + p.coins);
      qc.invalidateQueries({ queryKey: ['me'] });
      bumpChallenges(); // the daily bonus task of a challenge moved on
    } else showToast({ variant: 'info', title: t('ads.coinsSoon') });
  };
  const later = () => useAdsStore.setState({ ask: null });
  return { on, busy, watch, claim, later, asking, pending, rewarded: cfg?.rewarded };
}

/** "Your reward is ready" window after a watched ad: Claim, or Later (✕ / Later keep it on the card). */
function ClaimModal({ visible, coins, busy, onClaim, onLater }: { visible: boolean; coins: number; busy: boolean; onClaim: (from: Point) => void; onLater: () => void }) {
  const { t } = useTranslation();
  const hero = currentAppTheme().hero;
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onLater}>
      <View style={claimM.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={busy ? undefined : onLater} />
        <ShinyBorder radius={24} width={2.5}>
          <LinearGradient colors={[hero[0], hero[1], hero[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={claimM.card}>
            <HeaderStars few />
            <LinearGradient colors={['rgba(253,230,138,0.18)', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={StyleSheet.absoluteFill} />
            <Pressable onPress={onLater} disabled={busy} hitSlop={8} accessibilityLabel={t('common.close')} style={({ pressed }) => [claimM.close, pressed && { transform: [{ scale: 0.92 }], backgroundColor: 'rgba(255,255,255,0.24)' }]}>
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>
            <LinearGradient colors={['#FFF6C8', '#F5B700', '#B87400']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={claimM.gift}>
              <Ionicons name="gift" size={34} color="#3B1D00" />
            </LinearGradient>
            <T style={claimM.title}>{t('ads.rewardReady')}</T>
            <View style={claimM.amount}>
              <CoinIcon size={30} />
              <T style={claimM.amountText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                +{coins}
              </T>
            </View>
            <T variant="small" color="rgba(255,255,255,0.8)" center>
              {t('ads.rewardReadyHint')}
            </T>
            <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 4 }}>
              <ClaimButton coins={coins} busy={busy} onPress={onClaim} />
              <Pressable onPress={onLater} disabled={busy} style={({ pressed }) => [claimM.later, pressed && { opacity: 0.7 }]}>
                <T style={claimM.laterText}>{t('ads.later')}</T>
              </Pressable>
            </View>
          </LinearGradient>
        </ShinyBorder>
      </View>
    </Modal>
  );
}
const claimM = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(3,7,18,0.72)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { width: 300, maxWidth: '100%', borderRadius: 21.5, padding: 22, paddingTop: 26, alignItems: 'center', gap: 10, overflow: 'hidden' },
  close: { position: 'absolute', top: 12, right: 12, width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)', zIndex: 2 },
  gift: { width: 72, height: 72, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
  title: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 27, color: '#FDE68A', textAlign: 'center' },
  amount: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  amountText: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32, color: '#FFFFFF', includeFontPadding: false },
  later: { height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' },
  laterText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: '#FFFFFF' },
});

/** "Claim reward +N" — a gold button with a soft breathing glow, shown after a watched ad. */
function ClaimButton({ coins, busy, onPress, height = 46 }: { coins: number; busy: boolean; onPress: (from: Point) => void; height?: number }) {
  const { t } = useTranslation();
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow]);
  return (
    <Pressable onPress={(e) => onPress({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })} disabled={busy} style={({ pressed }) => [{ alignSelf: 'stretch' }, pressed && { transform: [{ scale: 0.98 }] }]}>
      <Animated.View
        pointerEvents="none"
        style={[claimS.glow, { borderRadius: 18, opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.32] }), transform: [{ scaleX: glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.015] }) }] }]}
      />
      <LinearGradient colors={['#FFF6C8', '#F5B700', '#C98200']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[claimS.btn, { height }]}>
        {busy ? (
          <ActivityIndicator color="#3B1D00" />
        ) : (
          <Row gap={8}>
            <Ionicons name="gift" size={19} color="#3B1D00" />
            <T style={[claimS.text, { color: '#3B1D00' }]}>{t('ads.claim')}</T>
            <CoinIcon size={18} />
            <T style={[claimS.text, { color: '#3B1D00' }]}>+{coins}</T>
          </Row>
        )}
      </LinearGradient>
    </Pressable>
  );
}
const claimS = StyleSheet.create({
  glow: { position: 'absolute', left: -3, right: -3, top: -3, bottom: -3, backgroundColor: '#FDE68A' },
  btn: { borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  text: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
});

export function RewardedCoins({ fallback }: { fallback: React.ReactNode }) {
  const { t } = useTranslation();
  const { on, busy, watch, claim, later, asking, pending, rewarded } = useWatchForCoins('coins');
  useEffect(() => {
    startAds(true).catch(() => undefined);
  }, []);
  if (!on || !rewarded) return <>{fallback}</>;
  const r = rewarded;
  const left = Math.max(0, r.perDay - r.today);

  return (
    <View style={styles.box}>
      <ClaimModal visible={asking && !!pending} coins={pending?.coins ?? 0} busy={busy} onClaim={claim} onLater={later} />
      <Row gap={8} style={{ justifyContent: 'space-between', alignSelf: 'stretch' }}>
        <T style={styles.title}>{t('ads.watchTitle')}</T>
        <View style={styles.count}>
          <T variant="tiny" color="#FDE68A" style={{ fontFamily: fonts.bold }}>
            {t('ads.todayCount', { done: r.today, total: r.perDay })}
          </T>
        </View>
      </Row>
      {pending ? (
        <ClaimButton coins={pending.coins} busy={busy} onPress={claim} height={48} />
      ) : left > 0 ? (
        // the same gold button as the Daily bonus card (owner, 2026-12-29)
        <Pressable onPress={watch} disabled={busy} style={({ pressed }) => [{ alignSelf: 'stretch', opacity: pressed || busy ? 0.85 : 1 }, pressed && { transform: [{ scale: 0.98 }] }]}>
          <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={bonus.btn}>
            {busy ? (
              <ActivityIndicator color="#3B1D00" />
            ) : (
              <Row gap={6}>
                <Row gap={2}>
                  <T style={[bonus.btnText, { color: '#3B1D00' }]}>{t('ads.get')} {r.next ?? 0}</T>
                  <CoinIcon size={15} />
                </Row>
                <AdTag dark inRow />
              </Row>
            )}
          </LinearGradient>
        </Pressable>
      ) : (
        <T variant="small" color="rgba(255,255,255,0.85)" center>
          {t('ads.doneToday')}
        </T>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch', marginTop: 16, padding: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)', alignItems: 'center', gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: '#fff', flexShrink: 1 },
  count: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.4)' },
  btn: { alignSelf: 'stretch', height: 48, borderRadius: 14, backgroundColor: '#F5B700', borderWidth: 1, borderColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
});


/** A path node: a metal ring round a gradient disc with a soft gloss on top. */
function NodeShell({ ring, fill, big, children }: { ring: string[]; fill: string[]; big?: boolean; children: React.ReactNode }) {
  const d = NODE;
  return (
    <LinearGradient colors={ring as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: d, height: d, borderRadius: d / 2, padding: big ? 2.5 : 2 }}>
      <LinearGradient colors={fill as [string, string, ...string[]]} start={{ x: 0.25, y: 0 }} end={{ x: 0.75, y: 1 }} style={{ flex: 1, borderRadius: d / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.55 }} style={[StyleSheet.absoluteFill, { borderRadius: d / 2 }]} />
        {children}
      </LinearGradient>
    </LinearGradient>
  );
}

/**
 * Home "Daily bonus" (owner, 2026-12-13): today's rewarded ads as a treasure path — 50 → 250 coins
 * (admin Ads page). Watched steps are gold coins with a tick, the next one glows and pulses (tap it
 * or the button), the rest stay locked until the one before is watched. A gold light runs round the
 * card. Hidden when ads are off / Premium / not in this build; resets each day (India time).
 */
export function DailyBonusCard() {
  const { t } = useTranslation();
  const { on, busy, watch, claim, later, asking, pending, rewarded } = useWatchForCoins('home');
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  if (!on || !rewarded) return null;
  const r = rewarded;
  const steps = Array.from({ length: r.perDay }, (_, i) => r.coins[Math.min(i, r.coins.length - 1)] ?? 0);
  const left = Math.max(0, r.perDay - r.today);
  const total = steps.reduce((a, b) => a + b, 0);
  const earned = steps.slice(0, r.today).reduce((a, b) => a + b, 0);
  const progress = r.perDay > 1 ? Math.min(1, r.today / (r.perDay - 1)) : 1;
  const glow = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.28] });
  const hero = currentAppTheme().hero;

  return (
    <View style={bonus.wrap}>
      <ClaimModal visible={asking && !!pending} coins={pending?.coins ?? 0} busy={busy} onClaim={claim} onLater={later} />
      {/* A compact dropdown like the Profile sections (owner, 2026-12-31): the header shows today's state, the path opens inside. */}
      <DropSection
        compact
        hideRightOpen
        style={{ marginTop: 0 }}
        icon="gift"
        tint={['#F5B700', '#B45309']}
        title={t('ads.dailyTitle')}
        subtitle={pending ? t('ads.claim') : left ? t('ads.dailyEarned', { earned, total }) : t('ads.doneToday')}
        right={
          pending ? (
            <Pressable onPress={(e) => claim({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })} disabled={busy} hitSlop={6} style={({ pressed }) => [pressed && { transform: [{ scale: 0.96 }] }]}>
              <LinearGradient colors={['#FFF6C8', '#F5B700', '#C98200']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={bonus.headBtn}>
                {busy ? <ActivityIndicator size="small" color="#3B1D00" /> : <Ionicons name="gift" size={14} color="#3B1D00" />}
                <T style={bonus.headBtnText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>+{pending.coins}</T>
              </LinearGradient>
            </Pressable>
          ) : left ? (
            <Pressable onPress={watch} disabled={busy} hitSlop={6} style={({ pressed }) => [pressed && { transform: [{ scale: 0.96 }] }]}>
              <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={bonus.headBtn}>
                {busy ? (
                  <ActivityIndicator size="small" color="#3B1D00" />
                ) : (
                  <>
                    <T style={bonus.headBtnText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>{t('ads.get')} {r.next ?? 0}</T>
                    <CoinIcon size={13} />
                    <AdTag dark inRow />
                  </>
                )}
              </LinearGradient>
            </Pressable>
          ) : (
            <View style={bonus.totalPill}>
              <CoinIcon size={14} />
              <T style={bonus.totalText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {earned}/{total}
              </T>
            </View>
          )
        }
      >
        <View style={{ gap: 12, paddingHorizontal: 2, paddingTop: 2 }}>
            {/* The path: a gold track filling up behind the steps */}
            <View style={bonus.path}>
              <View style={bonus.track}>
                <LinearGradient colors={['#FDE68A', '#F5B700']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[bonus.trackFill, { width: `${progress * 100}%` }]} />
              </View>
              {steps.map((coins, i) => {
                const done = i < r.today;
                const next = i === r.today && !pending;
                const claimable = !!pending && i === r.today;
                const node = claimable ? (
                  <NodeShell ring={['#FFFBE0', '#F5B700', '#8A5A00']} fill={['#FFF1A8', '#F5B700', '#C27803']} big>
                    <Ionicons name="gift" size={17} color="#3B1D00" />
                  </NodeShell>
                ) : done ? (
                  <NodeShell ring={['#FFFBE0', '#D4A017', '#7A4E00']} fill={['#FFE58A', '#F5B700', '#B87400']}>
                    <Ionicons name="checkmark" size={18} color="#3B1D00" />
                  </NodeShell>
                ) : next ? (
                  <View>
                    <Animated.View style={[bonus.nodeGlow, { opacity: glowOpacity, transform: [{ scale: glow }] }]} />
                    <NodeShell ring={['#FFFFFF', '#FDE68A', '#B87400']} fill={['#FFF6C8', '#F5B700', '#C27803']} big>
                      {busy ? <ActivityIndicator size="small" color="#3B1D00" /> : <Ionicons name="play" size={17} color="#3B1D00" style={{ marginLeft: 2 }} />}
                    </NodeShell>
                  </View>
                ) : (
                  <NodeShell ring={['rgba(253,230,138,0.75)', 'rgba(184,116,0,0.55)', 'rgba(253,230,138,0.35)']} fill={[hero[1], hero[0], '#05030A']}>
                    <Ionicons name="lock-closed" size={14} color="rgba(253,230,138,0.85)" />
                  </NodeShell>
                );
                return (
                  <Pressable key={i} onPress={claimable ? (e) => claim({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }) : next ? watch : undefined} disabled={(!next && !claimable) || busy} style={bonus.step} hitSlop={4}>
                    {node}
                    <View style={[bonus.amount, next && bonus.amountNext, !done && !next && { opacity: 0.55 }]}>
                      <CoinIcon size={12} />
                      <T style={[bonus.amountText, next && { color: '#3B1D00' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                        {coins}
                      </T>
                    </View>
                  </Pressable>
                );
              })}
            </View>
  
            {pending ? (
              <ClaimButton coins={pending.coins} busy={busy} onPress={claim} />
            ) : left ? (
              <Pressable onPress={watch} disabled={busy} style={({ pressed }) => [{ opacity: pressed || busy ? 0.85 : 1 }, pressed && { transform: [{ scale: 0.98 }] }]}>
                <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={bonus.btn}>
                  {busy ? (
                    <ActivityIndicator color="#3B1D00" />
                  ) : (
                    <Row gap={6}>
                      <Row gap={2}>
                        <T style={[bonus.btnText, { color: '#3B1D00' }]}>{t('ads.get')} {r.next ?? 0}</T>
                        <CoinIcon size={15} />
                      </Row>
                      <AdTag dark inRow />
                    </Row>
                  )}
                </LinearGradient>
              </Pressable>
            ) : (
              <BonusReset resets={r.resets ?? 0} cost={r.resetAurex ?? 10} max={r.maxResets ?? 3} />
            )}
          </View>
      </DropSection>
    </View>
  );
}

/** All of today's bonus ads watched: start the five again for Aurex (admin sets the price and how often). */
function BonusReset({ resets, cost, max }: { resets: number; cost: number; max: number }) {
  const { t } = useTranslation();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [aurexOpen, setAurexOpen] = useState(false);
  const aurex = useWalletStore((s) => s.aurex);
  if (resets >= max)
    return (
      <View style={bonus.doneRow}>
        <Ionicons name="trophy" size={16} color="#FDE68A" />
        <T variant="tiny" color="#FDE68A">
          {t('ads.comeBack')}
        </T>
      </View>
    );
  const go = async () => {
    setAsk(false);
    if (aurex < cost) {
      setAurexOpen(true);
      return;
    }
    setBusy(true);
    try {
      await walletService.resetBonus();
      await Promise.all([startAds(true), refreshWallet()]);
      showToast({ variant: 'success', title: t('ads.resetDone') });
    } catch (e) {
      showToast({ variant: 'error', title: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 8 }}>
      <View style={bonus.doneRow}>
        <Ionicons name="trophy" size={16} color="#FDE68A" />
        <T variant="tiny" color="#FDE68A">
          {t('ads.allDone')}
        </T>
      </View>
      <Pressable onPress={() => setAsk(true)} disabled={busy} style={({ pressed }) => [{ opacity: pressed || busy ? 0.85 : 1 }]}>
        <View style={bonus.resetBtn}>
          {busy ? (
            <ActivityIndicator color="#FDE68A" />
          ) : (
            <Row gap={8}>
              <Ionicons name="refresh" size={18} color="#FDE68A" />
              <T style={bonus.resetText}>{t('ads.resetFor')}</T>
              <AurexIcon size={18} />
              <T style={bonus.resetText}>{cost}</T>
            </Row>
          )}
        </View>
      </Pressable>
      <ConfirmModal
        visible={ask}
        icon="refresh"
        title={t('ads.resetTitle')}
        message={t('ads.resetBody', { n: cost, left: max - resets })}
        confirmLabel={t('ads.resetConfirm')}
        onConfirm={go}
        onCancel={() => setAsk(false)}
      />
      <CoinsModal visible={aurexOpen} coins={0} aurex onClose={() => setAurexOpen(false)} />
    </View>
  );
}

const NODE = 40;
const bonus = StyleSheet.create({
  wrap: { marginHorizontal: spacing.lg, marginTop: spacing.sm },
  card: { padding: spacing.md, borderRadius: 19.5, gap: 14, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  gift: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  title: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 23, color: '#FDE68A' },
  headBtn: { height: 28, paddingHorizontal: 9, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#FFF1A8' },
  headBtnText: { fontFamily: fonts.bold, fontSize: 11.5, lineHeight: 15, color: '#3B1D00', includeFontPadding: false },
  totalPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  totalText: { color: '#FDE68A', fontFamily: fonts.bold, fontSize: 12, includeFontPadding: false },
  path: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 2 },
  track: { position: 'absolute', left: NODE / 2, right: NODE / 2, top: NODE / 2 - 3, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  trackFill: { height: 6, borderRadius: 3 },
  step: { alignItems: 'center', gap: 6, width: 52 },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center' },
  nodeNext: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)' },
  nodeGlow: { position: 'absolute', left: -4, top: -4, width: NODE + 8, height: NODE + 8, borderRadius: (NODE + 8) / 2, backgroundColor: '#FDE68A' },
  nodeLocked: { backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.25)' },
  amount: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)' },
  amountNext: { backgroundColor: '#FDE68A' },
  amountText: { color: '#fff', fontFamily: fonts.bold, fontSize: 11, includeFontPadding: false },
  btn: { height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: '#3B1D00' },
  resetBtn: { height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.7)', backgroundColor: 'rgba(0,0,0,0.28)' },
  resetText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#FDE68A' },
  doneRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
