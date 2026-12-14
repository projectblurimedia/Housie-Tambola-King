import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { AurexIcon } from '@/components/AurexIcon';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Row, T } from '@/components/ui';
import { buyPack, connectBilling, playPrices, refreshWallet } from '@/services/billing';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { useWalletStore } from '@/state/walletStore';
import { fonts } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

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

  return (
    <View style={styles.grid}>
      {sellable.map((p, i) => (
        <Pressable
          key={p.productId}
          disabled={!!busy}
          onPress={() => setAsk({ productId: p.productId, aurex: p.aurex + p.bonus, price: prices[p.productId] })}
          style={({ pressed }) => [styles.cell, { opacity: pressed ? 0.85 : 1 }]}
        >
          <LinearGradient colors={i === sellable.length - 1 ? ['#FDE68A', '#F5B700', '#B87400'] : ['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.06)']} style={styles.card}>
            {p.bonus ? (
              <View style={styles.bonus}>
                <T variant="tiny" color="#3B1D00" style={{ fontFamily: fonts.bold }}>
                  +{p.bonus} {t('aurex.bonus')}
                </T>
              </View>
            ) : null}
            <AurexIcon size={38} />
            <T maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={[styles.amount, { color: i === sellable.length - 1 ? '#3B1D00' : '#FDE68A' }]}>
              {(p.aurex + p.bonus).toLocaleString('en-IN')}
            </T>
            <Row gap={4} style={[styles.price, { backgroundColor: i === sellable.length - 1 ? '#3B1D00' : '#F5B700' }]}>
              {busy === p.productId ? (
                <ActivityIndicator size="small" color={i === sellable.length - 1 ? '#FDE68A' : '#3B1D00'} />
              ) : (
                <T variant="smallBold" color={i === sellable.length - 1 ? '#FDE68A' : '#3B1D00'}>
                  {prices[p.productId]}
                </T>
              )}
            </Row>
          </LinearGradient>
        </Pressable>
      ))}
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
  grid: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 14 },
  cell: { width: '48.5%' },
  card: { borderRadius: 18, paddingVertical: 12, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  amount: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
  price: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5, minWidth: 70, justifyContent: 'center' },
  bonus: { position: 'absolute', top: -8, right: 8, backgroundColor: '#FDE68A', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1 },
});
