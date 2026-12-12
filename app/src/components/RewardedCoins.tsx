import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { CoinIcon } from '@/components/CoinIcon';
import { Row, T } from '@/components/ui';
import { showRewarded, startAds, unitFor, useAdsStore } from '@/services/ads';
import { showToast } from '@/state/toastStore';
import { fonts } from '@/theme';

/**
 * Coins window: "Watch an ad → +N coins" (owner's plan: 5 a day, 50 → 250). The server gives the
 * coins when AdMob confirms the ad was watched, so after an ad we wait for it to show up.
 */
export function RewardedCoins({ fallback }: { fallback: React.ReactNode }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const cfg = useAdsStore((s) => s.config);
  const ready = useAdsStore((s) => s.ready);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    startAds(true).catch(() => undefined);
  }, []);

  if (!ready || !cfg?.enabled || !unitFor('coins_reward')) return <>{fallback}</>;
  const r = cfg.rewarded;
  const left = Math.max(0, r.perDay - r.today);

  const watch = async () => {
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
