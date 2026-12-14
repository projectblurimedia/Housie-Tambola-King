import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { AurexIcon } from '@/components/AurexIcon';
import { ConfirmModal } from '@/components/ConfirmModal';
import { T } from '@/components/ui';
import { buyPack, connectBilling, playPrices, refreshWallet } from '@/services/billing';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { useWalletStore } from '@/state/walletStore';
import { fonts } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { withTap } from '@/services/sounds';

/**
 * Get Aurex (owner, 2026-12-12): the packs from the server with Google Play's own prices. A pack
 * shows only once Play knows it (products created + active in Play Console), so nothing can be
 * bought before that. Aurex is added by the server after Google confirms the payment.
 */
export function AurexShop({ onNone }: { onNone: React.ReactNode }) {
  const { t } = useTranslation();
  const packs = useWalletStore((s) => s.packs);
  const [prices, setPrices] = useState<Record<string, string> | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // Real money: always ask first (owner, 2026-12-14).
  const [ask, setAsk] = useState<{ productId: string; aurex: number; price: string } | null>(null);
  const buy = async (productId: string) => {
    setBusy(productId);
    try {
      await buyPack(productId);
    } catch (e) {
      showToast({ variant: 'error', title: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    let live = true;
    (async () => {
      await refreshWallet().catch(() => undefined);
      await connectBilling();
      const ids = useWalletStore.getState().packs.map((p) => p.productId);
      const p = await playPrices(ids);
      if (live) setPrices(p);
    })();
    return () => {
      live = false;
    };
  }, []);

  if (prices === null) return <ActivityIndicator color="#FDE68A" style={{ marginTop: 16 }} />;
  const sellable = packs.filter((p) => prices[p.productId]);
  if (!sellable.length) return <>{onNone}</>;

  const top = sellable[sellable.length - 1]?.productId;
  const popular = sellable.length > 2 ? sellable[sellable.length - 2].productId : null;
  return (
    <View style={styles.grid}>
      {sellable.map((p) => {
        const best = p.productId === top;
        const hot = p.productId === popular;
        const total = p.aurex + p.bonus;
        // More Aurex = more coins in the stack (1–3).
        const stack = total >= 1000 ? 3 : total >= 250 ? 2 : 1;
        return (
          <Pressable
            key={p.productId}
            disabled={!!busy}
            onPress={withTap(() => setAsk({ productId: p.productId, aurex: total, price: prices[p.productId] }))}
            style={({ pressed }) => [styles.cell, pressed && { transform: [{ scale: 0.97 }] }]}
            accessibilityRole="button"
          >
            <LinearGradient colors={best ? ['#FFF1A8', '#F5B700', '#8A5A00'] : ['rgba(253,230,138,0.85)', 'rgba(253,230,138,0.25)', 'rgba(253,230,138,0.6)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.rim}>
              <LinearGradient colors={best ? ['#3B1D00', '#1F0F00'] : ['rgba(15,10,40,0.92)', 'rgba(40,20,70,0.92)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
                <View style={[styles.glow, best && { backgroundColor: 'rgba(245,183,0,0.28)' }]} />
                {best || hot ? (
                  <LinearGradient colors={best ? ['#F97316', '#DC2626'] : ['#A855F7', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.tag}>
                    <T style={styles.tagText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {best ? t('aurex.bestValue') : t('aurex.popular')}
                    </T>
                  </LinearGradient>
                ) : null}
                {/* Compact (owner, 2026-12-14): coins + amount on one line, bonus under, price button. */}
                <View style={styles.top}>
                  <View style={styles.stack}>
                    {Array.from({ length: stack }, (_, i) => (
                      <View key={i} style={{ marginLeft: i ? -16 : 0, marginTop: i % 2 ? -8 : 0, zIndex: stack - i }}>
                        <AurexIcon size={30} />
                      </View>
                    ))}
                  </View>
                  <View style={{ flexShrink: 1 }}>
                    <T maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={styles.amount} numberOfLines={1}>
                      {total.toLocaleString('en-IN')}
                    </T>
                    {p.bonus ? (
                      <T style={styles.bonusText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                        +{p.bonus} {t('aurex.bonus')}
                      </T>
                    ) : (
                      <T style={styles.sub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                        {t('aurex.name')}
                      </T>
                    )}
                  </View>
                </View>
                <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.price}>
                  {busy === p.productId ? (
                    <ActivityIndicator size="small" color="#3B1D00" />
                  ) : (
                    <T style={styles.priceText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {prices[p.productId]}
                    </T>
                  )}
                </LinearGradient>
              </LinearGradient>
            </LinearGradient>
          </Pressable>
        );
      })}
      <ConfirmModal
        visible={!!ask}
        icon="card"
        title={t('aurex.confirmTitle', { n: ask?.aurex ?? 0 })}
        message={t('aurex.confirmBody', { n: ask?.aurex ?? 0, price: ask?.price ?? '' })}
        confirmLabel={t('aurex.confirmPay', { price: ask?.price ?? '' })}
        onConfirm={() => {
          const a = ask;
          setAsk(null);
          if (a) buy(a.productId);
        }}
        onCancel={() => setAsk(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 16 },
  cell: { width: '48.5%' },
  rim: { borderRadius: 16, padding: 1.5 },
  card: { borderRadius: 14.5, paddingTop: 12, paddingBottom: 8, paddingHorizontal: 8, gap: 8, overflow: 'hidden' },
  glow: { position: 'absolute', left: -30, top: -50, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(253,230,138,0.14)' },
  tag: { position: 'absolute', top: 0, right: 0, borderBottomLeftRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  tagText: { color: '#fff', fontFamily: fonts.bold, fontSize: 8.5, lineHeight: 12, letterSpacing: 0.5 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 2 },
  stack: { flexDirection: 'row', alignItems: 'center', height: 36 },
  amount: { fontFamily: fonts.display, fontSize: 21, lineHeight: 25, color: '#FDE68A', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  sub: { color: 'rgba(255,255,255,0.65)', fontFamily: fonts.semibold, fontSize: 10.5, lineHeight: 14 },
  bonusText: { color: '#86EFAC', fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 14 },
  price: { alignSelf: 'stretch', borderRadius: 10, height: 30, alignItems: 'center', justifyContent: 'center' },
  priceText: { color: '#3B1D00', fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, includeFontPadding: false },
});
