import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import i18n from '@/localization/i18n';
import { AurexIcon } from '@/components/AurexIcon';
import { ConfirmModal } from '@/components/ConfirmModal';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { useWalletStore } from '@/state/walletStore';
import { refreshWallet } from '@/services/billing';
import { withTap } from '@/services/sounds';
import { priceFor, type StoreItem } from '@/services/storeService';
import { walletService, type DurationCode } from '@/services/walletService';
import { fonts } from '@/theme';

const GOLD: [string, string, string] = ['#FFF1A8', '#F5B700', '#B87400'];

/** "in 5 h" under two days, else the date ("21 Dec"). */
export function untilText(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return i18n.t('store.ended');
  const h = Math.ceil(ms / 3_600_000);
  if (h < 48) return i18n.t('store.inHours', { count: h });
  return new Date(iso).toLocaleDateString(i18n.language === 'te' ? 'te-IN' : 'en-IN', { day: 'numeric', month: 'short' });
}

/**
 * Buy a look (or pass) for a time — 1 day, 1 week, 1 month, … or for good — with Aurex. Buying
 * again adds the time to what is left. Prices are the admin's (store_items.prices / durations).
 */
export function BuyPanel({ it, name, onBought, onNeedAurex }: { it: StoreItem; name: string; onBought?: () => void; onNeedAurex: () => void }) {
  const { t } = useTranslation();
  const durations = useWalletStore((w) => w.durations);
  const [rowW, setRowW] = useState(0);
  const owned = useWalletStore((w) => w.owned.find((o) => o.code === it.code && (!o.expiresAt || new Date(o.expiresAt).getTime() > Date.now())) ?? null);
  const balance = useWalletStore((w) => w.aurex);
  const options = useMemo(() => durations.map((d) => ({ d, price: priceFor(it, d) })).filter((o): o is { d: (typeof durations)[number]; price: number } => o.price != null), [durations, it]);
  const [sel, setSel] = useState<DurationCode>(() => (options.find((o) => o.d.code === '1m') ?? options[0])?.d.code ?? 'perm');
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const chosen = options.find((o) => o.d.code === sel) ?? options[0];

  if (owned && !owned.expiresAt) {
    return (
      <View style={styles.ownedRow}>
        <Ionicons name="infinite" size={18} color="#FDE68A" />
        <T style={styles.ownedText}>{t('store.yoursForGood')}</T>
      </View>
    );
  }
  if (!chosen) return null;

  const buy = async () => {
    setBusy(true);
    try {
      const r = await walletService.buyLook(it.code, chosen.d.code);
      await refreshWallet().catch(() => undefined);
      setAsk(false);
      showToast({
        variant: 'prize',
        title: t('store.bought', { name }),
        message: r.expiresAt ? t('store.yoursUntil', { when: untilText(r.expiresAt) }) : t('store.yoursForGood'),
      });
      onBought?.();
    } catch (e) {
      setAsk(false);
      const code = (e as { code?: string })?.code ?? (e as Error)?.message;
      showToast({ variant: 'error', title: errorMessage(e) });
      if (code === 'NOT_ENOUGH_AUREX') onNeedAurex();
    } finally {
      setBusy(false);
    }
  };

  const cols = options.length <= 4 ? Math.max(1, options.length) : options.length <= 6 ? 3 : 4;
  const chipW = rowW ? Math.floor((rowW - 8 * (cols - 1)) / cols) : undefined;
  return (
    <View style={{ gap: 10, alignSelf: 'stretch' }}>
      {owned?.expiresAt ? (
        <View style={styles.ownedRow}>
          <Ionicons name="time" size={16} color="#FDE68A" />
          <T style={styles.ownedText}>{t('store.yoursUntil', { when: untilText(owned.expiresAt) })}</T>
          <T variant="tiny" color="rgba(255,255,255,0.7)">
            · {t('store.addTime')}
          </T>
        </View>
      ) : null}
      {/* Even grid (owner, 2026-12-14): same width for every time, rows line up. */}
      <View style={styles.chips} onLayout={(e) => setRowW(e.nativeEvent.layout.width)}>
        {options.map(({ d, price }) => {
          const on = d.code === chosen.d.code;
          return (
            <Pressable key={d.code} onPress={withTap(() => setSel(d.code))} style={({ pressed }) => [{ width: chipW }, pressed && { transform: [{ scale: 0.96 }] }]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
              <LinearGradient colors={on ? GOLD : ['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.06)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.chip, !on && styles.chipOff]}>
                <T style={[styles.chipDur, { color: on ? '#3B1D00' : '#FFFFFF' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                  {t(`store.dur.${d.code}`)}
                </T>
                <View style={styles.chipPrice}>
                  <AurexIcon size={13} />
                  <T style={[styles.chipPriceText, { color: on ? '#3B1D00' : '#FDE68A' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {price}
                  </T>
                </View>
              </LinearGradient>
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={withTap(() => (balance < chosen.price ? onNeedAurex() : setAsk(true)))} disabled={busy} style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]} accessibilityRole="button">
        <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.buyBtn}>
          {busy ? (
            <ActivityIndicator color="#3B1D00" />
          ) : (
            <>
              <Ionicons name={owned ? 'add-circle' : 'bag-check'} size={18} color="#3B1D00" />
              <T style={styles.buyText} numberOfLines={1}>
                {t(owned ? 'store.extendFor' : 'store.buyFor', { dur: t(`store.dur.${chosen.d.code}`) })}
              </T>
              <AurexIcon size={18} />
              <T style={styles.buyText}>{chosen.price}</T>
            </>
          )}
        </LinearGradient>
      </Pressable>
      <T variant="tiny" color="rgba(255,255,255,0.7)" center>
        {t('store.balance', { n: balance })}
      </T>
      <ConfirmModal
        visible={ask}
        icon="bag-check"
        gradient={['#F5B700', '#B45309']}
        title={t('store.confirmTitle', { name })}
        message={t('store.confirmBody', { dur: t(`store.dur.${chosen.d.code}`), n: chosen.price })}
        confirmLabel={t('store.confirmBuy')}
        loading={busy}
        onConfirm={buy}
        onCancel={() => setAsk(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-start', alignSelf: 'stretch' },
  chip: { borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, alignItems: 'center', gap: 3 },
  chipOff: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' },
  chipDur: { fontFamily: fonts.semibold, fontSize: 12.5 },
  chipPrice: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  chipPriceText: { fontFamily: fonts.bold, fontSize: 13 },
  buyBtn: { height: 50, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14 },
  buyText: { color: '#3B1D00', fontFamily: fonts.bold, fontSize: 15 },
  ownedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' },
  ownedText: { color: '#FDE68A', fontFamily: fonts.semibold, fontSize: 13.5 },
});
