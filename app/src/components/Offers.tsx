import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Row, T } from '@/components/ui';
import { AurexIcon } from '@/components/AurexIcon';
import { CoinsModal } from '@/components/CoinsModal';
import { ConfirmModal } from '@/components/ConfirmModal';
import { HeaderStars } from '@/components/HeaderStars';
import { ShinyBorder } from '@/components/ShinyBorder';
import { untilText } from '@/components/store/BuyPanel';
import { errorMessage } from '@/localization/errorMessages';
import { refreshWallet } from '@/services/billing';
import { withTap } from '@/services/sounds';
import { walletService, type StoreOffer } from '@/services/walletService';
import { useSessionStore } from '@/state/sessionStore';
import { showToast } from '@/state/toastStore';
import { useWalletStore } from '@/state/walletStore';
import { currentAppTheme, fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

const GOLD: [string, string, string] = ['#FFF1A8', '#F5B700', '#B87400'];
const KIND_ICON: Record<string, React.ComponentProps<typeof Ionicons>['name']> = {
  pass: 'key',
  bundle: 'gift',
  theme: 'color-palette',
  ticket: 'grid',
  celebration: 'sparkles',
  frame: 'person-circle',
  badge: 'ribbon',
  snakes: 'git-network',
  chamma: 'apps',
  biz: 'business',
  draw: 'brush',
  showBack: 'albums',
  spyCard: 'eye',
};

/** Offers on now (admin site → Offers); refreshed every few minutes. */
export function useOffers() {
  const session = useSessionStore((s) => s.session);
  return useQuery({ queryKey: ['offers'], queryFn: walletService.offers, enabled: !!session, staleTime: 3 * 60_000 });
}

function useOfferName(o: StoreOffer) {
  const { t, i18n } = useTranslation();
  const te = i18n.language === 'te';
  const item = (te ? o.nameTe : o.name) || o.name || o.code;
  // The admin site writes English only (owner, 2026-12-14): Telugu players see the Telugu "Today's offer".
  const title = te ? o.titleTe || t('offers.todays') : o.title || t('offers.todays');
  return { item, title };
}

/** Buy an offer: confirm, then the server checks it is still on and takes the Aurex. */
function useBuyOffer(o: StoreOffer, onDone?: () => void) {
  const { t } = useTranslation();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [needAurex, setNeedAurex] = useState(false);
  const { item } = useOfferName(o);
  const start = () => (useWalletStore.getState().aurex < o.price ? setNeedAurex(true) : setAsk(true));
  const buy = async () => {
    setBusy(true);
    try {
      await walletService.buyLook(o.code, o.duration, o.id);
      await refreshWallet().catch(() => undefined);
      setAsk(false);
      showToast({ variant: 'prize', title: t('store.bought', { name: item }) });
      onDone?.();
    } catch (e) {
      setAsk(false);
      showToast({ variant: 'error', title: errorMessage(e) });
      if ((e as { code?: string })?.code === 'NOT_ENOUGH_AUREX') setNeedAurex(true);
    } finally {
      setBusy(false);
    }
  };
  const modals = (
    <>
      <ConfirmModal
        visible={ask}
        icon="pricetag"
        gradient={['#F5B700', '#B45309']}
        title={t('store.confirmTitle', { name: item })}
        message={t('store.confirmBody', { dur: t(`store.dur.${o.duration}`), n: o.price })}
        confirmLabel={t('store.confirmBuy')}
        loading={busy}
        onConfirm={buy}
        onCancel={() => setAsk(false)}
      />
      <CoinsModal aurex visible={needAurex} coins={useWalletStore.getState().aurex} onClose={() => setNeedAurex(false)} />
    </>
  );
  return { start, busy, modals };
}

/** One offer: what it is, for how long, old price struck through, the offer price and the time left. */
export function OfferCard({ o, big, onBought }: { o: StoreOffer; big?: boolean; onBought?: () => void }) {
  const { t } = useTranslation();
  const { item, title } = useOfferName(o);
  const { start, busy, modals } = useBuyOffer(o, onBought);
  const hero = currentAppTheme().hero;
  const off = o.was && o.was > o.price ? Math.round(((o.was - o.price) / o.was) * 100) : 0;
  return (
    <ShinyBorder radius={20} width={2}>
      <LinearGradient colors={[hero[0], hero[1], hero[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, big && { padding: 18 }]}>
        <HeaderStars few />
        {off ? (
          <View style={styles.offBadge}>
            <T style={styles.offText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('offers.off', { n: off })}
            </T>
          </View>
        ) : null}
        <Row gap={12}>
          <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.icon, big && { width: 58, height: 58, borderRadius: 18 }]}>
            <Ionicons name={KIND_ICON[o.kind] ?? 'pricetag'} size={big ? 28 : 22} color="#3B1D00" />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <T variant="tiny" color="#FDE68A" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
              {title}
            </T>
            <T style={[styles.name, big && { fontSize: 19 }]} numberOfLines={2}>
              {item}
            </T>
            <Row gap={6} style={{ marginTop: 2 }}>
              <Ionicons name="time-outline" size={13} color="rgba(255,255,255,0.8)" />
              <T variant="tiny" color="rgba(255,255,255,0.8)">
                {t(`store.dur.${o.duration}`)} · {t('offers.ends', { when: untilText(o.endsAt) })}
              </T>
            </Row>
          </View>
        </Row>
        <Pressable onPress={withTap(start)} disabled={busy} style={({ pressed }) => [{ marginTop: 12 }, pressed && { transform: [{ scale: 0.98 }] }]} accessibilityRole="button">
          <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btn}>
            {busy ? (
              <ActivityIndicator color="#3B1D00" />
            ) : (
              <>
                <T style={styles.btnText}>{t('offers.buyNow')}</T>
                {o.was && o.was > o.price ? (
                  <T style={styles.was} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {o.was}
                  </T>
                ) : null}
                <AurexIcon size={18} />
                <T style={styles.btnText}>{o.price}</T>
              </>
            )}
          </LinearGradient>
        </Pressable>
        {modals}
      </LinearGradient>
    </ShinyBorder>
  );
}

/** Profile → Offers: every offer on now (hidden when there are none). */
export function OffersSection() {
  const { t } = useTranslation();
  const offers = useOffers();
  const list = offers.data ?? [];
  if (!list.length) return null;
  return (
    <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
      <Row gap={8}>
        <Ionicons name="pricetags" size={18} color="#F5B700" />
        <T variant="h3">{t('offers.title')}</T>
      </Row>
      {list.map((o) => (
        <OfferCard key={o.id} o={o} />
      ))}
    </View>
  );
}

const seenKey = (id: string) => `offerSeen:${id}:${new Date().toDateString()}`;

/**
 * Today's offer in the middle of the screen when the app opens (owner, 2026-12-14): once a day per
 * offer, with a close button; also listed in Profile → Offers.
 */
export function OfferPopup() {
  const { t } = useTranslation();
  const offers = useOffers();
  const [show, setShow] = useState<StoreOffer | null>(null);
  useEffect(() => {
    const first = (offers.data ?? []).find((o) => o.popup);
    if (!first) return;
    let live = true;
    const id = setTimeout(() => {
      AsyncStorage.getItem(seenKey(first.id))
        .then((v) => {
          if (!live || v) return;
          setShow(first);
          AsyncStorage.setItem(seenKey(first.id), '1').catch(() => undefined);
        })
        .catch(() => undefined);
    }, 1800); // after the opening scene and the Home cards
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [offers.data]);
  if (!show) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => setShow(null)} statusBarTranslucent>
      <View style={styles.back}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setShow(null)} accessibilityLabel={t('common.close')} />
        <View style={styles.popup}>
          <Row gap={8} style={{ marginBottom: 10 }}>
            <Ionicons name="flash" size={18} color="#FDE68A" />
            <T style={styles.popupTitle} numberOfLines={1}>
              {t('offers.popupTitle')}
            </T>
            <Pressable onPress={withTap(() => setShow(null))} hitSlop={8} accessibilityLabel={t('common.close')} style={({ pressed }) => [styles.close, pressed && { transform: [{ scale: 0.92 }], backgroundColor: 'rgba(255,255,255,0.24)' }]}>
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>
          </Row>
          <OfferCard o={show} big onBought={() => setShow(null)} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, padding: 14, overflow: 'hidden' },
  icon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  name: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 16 },
  btn: { height: 48, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnText: { color: '#3B1D00', fontFamily: fonts.bold, fontSize: 15 },
  was: { color: 'rgba(59,29,0,0.6)', fontFamily: fonts.semibold, fontSize: 13, textDecorationLine: 'line-through' },
  offBadge: { position: 'absolute', right: 10, top: 10, backgroundColor: '#DC2626', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, zIndex: 2 },
  offText: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 11.5 },
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', alignItems: 'center', justifyContent: 'center', padding: 22 },
  popup: { width: '100%', maxWidth: 420 },
  popupTitle: { flex: 1, color: '#FDE68A', fontFamily: fonts.bold, fontSize: 17 },
  close: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
});
