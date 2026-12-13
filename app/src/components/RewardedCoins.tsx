import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { ShinyBorder } from '@/components/ShinyBorder';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { CoinIcon } from '@/components/CoinIcon';
import { Row, T } from '@/components/ui';
import { claimTestReward, preloadRewarded, showRewarded, startAds, unitFor, useAdsStore } from '@/services/ads';
import { showToast } from '@/state/toastStore';
import { fonts, spacing } from '@/theme';
import { currentAppTheme } from '@/theme/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { HeaderStars } from '@/components/HeaderStars';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/**
 * Coins window: "Watch an ad → +N coins" (owner's plan: 5 a day, 50 → 250). The server gives the
 * coins when AdMob confirms the ad was watched, so after an ad we wait for it to show up.
 */
/** Watch one rewarded ad; the coins come from the server once AdMob confirms it. */
function useWatchForCoins() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const cfg = useAdsStore((s) => s.config);
  const ready = useAdsStore((s) => s.ready);
  const [busy, setBusy] = useState(false);
  const on = ready && !!cfg?.enabled && !!unitFor('coins_reward');
  const left = cfg ? cfg.rewarded.perDay - cfg.rewarded.today : 0;
  // Load the next ad while the card is on screen, so a tap plays it at once.
  useEffect(() => {
    if (on && left > 0) preloadRewarded();
  }, [on, left]);
  const watch = async () => {
    if (!cfg || busy) return;
    const r = cfg.rewarded;
    setBusy(true);
    const before = r.today;
    const res = await showRewarded();
    if (res === 'earned') {
      // Test mode: Google's test ads never call our server, so the phone claims it (server checks).
      if (cfg.testMode) await claimTestReward().catch(() => false);
      // Live: AdMob's callback reaches our server a moment after the ad closes.
      for (let i = 0; i < 8; i++) {
        await startAds(true).catch(() => undefined);
        if ((useAdsStore.getState().config?.rewarded.today ?? 0) > before) break;
        await new Promise((ok) => setTimeout(ok, 1500));
      }
      const got = (useAdsStore.getState().config?.rewarded.today ?? 0) > before;
      qc.invalidateQueries({ queryKey: ['me'] });
      showToast(got ? { variant: 'prize', title: t('ads.gotCoins', { count: r.next ?? 0 }) } : { variant: 'info', title: t('ads.coinsSoon') });
    } else if (res === 'failed') {
      showToast({ variant: 'info', title: t('ads.noAd') });
    }
    setBusy(false);
  };
  return { on, busy, watch, rewarded: cfg?.rewarded };
}

export function RewardedCoins({ fallback }: { fallback: React.ReactNode }) {
  const { t } = useTranslation();
  const { on, busy, watch, rewarded } = useWatchForCoins();
  useEffect(() => {
    startAds(true).catch(() => undefined);
  }, []);
  if (!on || !rewarded) return <>{fallback}</>;
  const r = rewarded;
  const left = Math.max(0, r.perDay - r.today);

  return (
    <View style={styles.box}>
      <Row gap={8} style={{ justifyContent: 'space-between', alignSelf: 'stretch' }}>
        <T style={styles.title}>{t('ads.watchTitle')}</T>
        <View style={styles.count}>
          <T variant="tiny" color="#FDE68A" style={{ fontFamily: fonts.bold }}>
            {t('ads.todayCount', { done: r.today, total: r.perDay })}
          </T>
        </View>
      </Row>
      {left > 0 ? (
        <Pressable onPress={watch} disabled={busy} style={({ pressed }) => [styles.btn, { opacity: pressed || busy ? 0.8 : 1 }]}>
          {busy ? (
            <ActivityIndicator color="#F5B700" />
          ) : (
            <Row gap={8}>
              <Ionicons name="play-circle" size={22} color="#F5B700" />
              <T style={styles.btnText}>{t('ads.watchFor')}</T>
              <CoinIcon size={22} />
              <T style={styles.btnText}>+{r.next ?? 0}</T>
            </Row>
          )}
        </Pressable>
      ) : (
        <T variant="small" color="#3B1D00" center>
          {t('ads.doneToday')}
        </T>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch', marginTop: 16, padding: 14, borderRadius: 18, backgroundColor: '#F5B700', alignItems: 'center', gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: '#3B1D00', flexShrink: 1 },
  count: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: '#3B1D00' },
  btn: { alignSelf: 'stretch', height: 48, borderRadius: 14, backgroundColor: '#3B1D00', alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: '#FDE68A' },
});


/**
 * Home "Daily bonus" (owner, 2026-12-13): today's rewarded ads as a treasure path — 50 → 250 coins
 * (admin Ads page). Watched steps are gold coins with a tick, the next one glows and pulses (tap it
 * or the button), the rest stay locked until the one before is watched. A gold light runs round the
 * card. Hidden when ads are off / Premium / not in this build; resets each day (India time).
 */
export function DailyBonusCard() {
  const { t } = useTranslation();
  const { on, busy, watch, rewarded } = useWatchForCoins();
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
      <ShinyBorder radius={22} width={2.5}>
        <LinearGradient colors={[hero[0], hero[1], hero[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={bonus.card}>
          <HeaderStars few />
          <LinearGradient colors={['rgba(253,230,138,0.18)', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={StyleSheet.absoluteFill} />
          {/* Header: glowing gift, title, today's coins */}
          <View style={bonus.head}>
            <View>
              <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={bonus.gift}>
                <Ionicons name="gift" size={22} color="#3B1D00" />
              </LinearGradient>
            </View>
            <View style={{ flex: 1 }}>
              <T style={bonus.title}>{t('ads.dailyTitle')}</T>
              <T variant="tiny" color="rgba(255,255,255,0.8)" numberOfLines={1}>
                {left ? t('ads.dailyLeft', { count: left }) : t('ads.doneToday')}
              </T>
            </View>
            <View style={bonus.totalPill}>
              <CoinIcon size={16} />
              <T style={bonus.totalText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {earned}/{total}
              </T>
            </View>
          </View>

          {/* The path: a gold track filling up behind the steps */}
          <View style={bonus.path}>
            <View style={bonus.track}>
              <LinearGradient colors={['#FDE68A', '#F5B700']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[bonus.trackFill, { width: `${progress * 100}%` }]} />
            </View>
            {steps.map((coins, i) => {
              const done = i < r.today;
              const next = i === r.today;
              const node = done ? (
                <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={bonus.node}>
                  <Ionicons name="checkmark" size={18} color="#3B1D00" />
                </LinearGradient>
              ) : next ? (
                <View>
                  <Animated.View style={[bonus.nodeGlow, { opacity: glowOpacity, transform: [{ scale: glow }] }]} />
                  <LinearGradient colors={['#FDE68A', '#F59E0B']} style={[bonus.node, bonus.nodeNext]}>
                    {busy ? <ActivityIndicator size="small" color="#3B1D00" /> : <Ionicons name="play" size={18} color="#3B1D00" style={{ marginLeft: 2 }} />}
                  </LinearGradient>
                </View>
              ) : (
                <View style={[bonus.node, bonus.nodeLocked]}>
                  <Ionicons name="lock-closed" size={15} color="rgba(255,255,255,0.55)" />
                </View>
              );
              return (
                <Pressable key={i} onPress={next ? watch : undefined} disabled={!next || busy} style={bonus.step} hitSlop={4}>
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

          {left ? (
            <Pressable onPress={watch} disabled={busy} style={({ pressed }) => [{ opacity: pressed || busy ? 0.85 : 1 }, pressed && { transform: [{ scale: 0.98 }] }]}>
              <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={bonus.btn}>
                {busy ? (
                  <ActivityIndicator color="#3B1D00" />
                ) : (
                  <Row gap={8}>
                    <Ionicons name="play-circle" size={20} color="#3B1D00" />
                    <T style={bonus.btnText}>{t('ads.unlockNext', { n: r.today + 1 })}</T>
                    <CoinIcon size={18} />
                    <T style={bonus.btnText}>+{r.next ?? 0}</T>
                  </Row>
                )}
              </LinearGradient>
            </Pressable>
          ) : (
            <View style={bonus.doneRow}>
              <Ionicons name="trophy" size={16} color="#FDE68A" />
              <T variant="tiny" color="#FDE68A">
                {t('ads.comeBack')}
              </T>
            </View>
          )}
        </LinearGradient>
      </ShinyBorder>
    </View>
  );
}

const NODE = 40;
const bonus = StyleSheet.create({
  wrap: { marginHorizontal: spacing.lg, marginTop: spacing.md },
  card: { padding: spacing.md, borderRadius: 19.5, gap: 14, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  gift: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  title: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 23, color: '#FDE68A' },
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
  doneRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
