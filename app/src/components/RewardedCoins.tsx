import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { CoinIcon } from '@/components/CoinIcon';
import { Row, T } from '@/components/ui';
import { showRewarded, startAds, unitFor, useAdsStore } from '@/services/ads';
import { showToast } from '@/state/toastStore';
import { fonts, radius, spacing, useThemeColors } from '@/theme';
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
  const watch = async () => {
    if (!cfg || busy) return;
    const r = cfg.rewarded;
    setBusy(true);
    const before = r.today;
    const res = await showRewarded();
    if (res === 'earned') {
      // AdMob's callback reaches our server a moment after the ad closes.
      for (let i = 0; i < 6; i++) {
        await new Promise((ok) => setTimeout(ok, 1500));
        await startAds(true).catch(() => undefined);
        if ((useAdsStore.getState().config?.rewarded.today ?? 0) > before) break;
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
 * Home "Daily bonus" (owner, 2026-12-13): the day's rewarded ads as steps — 50, 100, 150, 200, 250
 * coins (admin Ads page). Watched steps are ticked, the next one glows, and one button plays it.
 * Hidden when ads are off or not in this build; resets each day (India time) on the server.
 */
export function DailyBonusCard() {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { on, busy, watch, rewarded } = useWatchForCoins();
  if (!on || !rewarded) return null;
  const r = rewarded;
  const steps = Array.from({ length: r.perDay }, (_, i) => r.coins[Math.min(i, r.coins.length - 1)] ?? 0);
  const left = Math.max(0, r.perDay - r.today);
  const grad = currentAppTheme().createCard;
  return (
    <LinearGradient colors={[grad[0], grad[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={bonus.card}>
      <HeaderStars few />
      <Row gap={10} style={{ alignItems: 'center' }}>
        <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={bonus.gift}>
          <Ionicons name="gift" size={20} color="#3B1D00" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T style={bonus.title}>{t('ads.dailyTitle')}</T>
          <T variant="tiny" color="rgba(255,255,255,0.82)" numberOfLines={1}>
            {left ? t('ads.dailyLeft', { count: left }) : t('ads.doneToday')}
          </T>
        </View>
      </Row>
      <View style={bonus.steps}>
        {steps.map((coins, i) => {
          const done = i < r.today;
          const next = i === r.today;
          return (
            <View key={i} style={[bonus.step, done && bonus.stepDone, next && bonus.stepNext]}>
              {done ? (
                <View style={bonus.tick}>
                  <Ionicons name="checkmark" size={13} color="#3B2300" />
                </View>
              ) : (
                <CoinIcon size={22} />
              )}
              <T style={[bonus.stepText, { opacity: done ? 0.7 : 1 }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {coins}
              </T>
            </View>
          );
        })}
      </View>
      {left ? (
        <Pressable onPress={watch} disabled={busy} style={({ pressed }) => [bonus.btn, { opacity: pressed || busy ? 0.85 : 1 }]}>
          {busy ? (
            <ActivityIndicator color="#3B1D00" />
          ) : (
            <Row gap={8}>
              <Ionicons name="play-circle" size={20} color="#3B1D00" />
              <T style={bonus.btnText}>{t('ads.watchFor')}</T>
              <CoinIcon size={20} />
              <T style={bonus.btnText}>+{r.next ?? 0}</T>
            </Row>
          )}
        </Pressable>
      ) : null}
    </LinearGradient>
  );
}

const bonus = StyleSheet.create({
  card: { marginHorizontal: spacing.lg, marginTop: spacing.md, padding: spacing.md, borderRadius: radius.lg, gap: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(253,230,138,0.5)' },
  gift: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: '#fff' },
  steps: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  step: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' },
  stepDone: { backgroundColor: 'rgba(0,0,0,0.18)' },
  stepNext: { borderColor: '#FDE68A', borderWidth: 2, backgroundColor: 'rgba(253,230,138,0.18)' },
  stepText: { fontFamily: fonts.bold, fontSize: 12, color: '#fff', includeFontPadding: false },
  tick: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#F5B700', alignItems: 'center', justifyContent: 'center' },
  btn: { height: 44, borderRadius: 14, backgroundColor: '#F5B700', alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: '#3B1D00' },
});
