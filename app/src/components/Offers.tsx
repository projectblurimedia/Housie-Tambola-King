import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from '@react-navigation/native';
import { ScrollView, useWindowDimensions } from 'react-native';
import { ItemArt } from '@/screens/profile/StoreScreen';
import { storeService, type StoreData } from '@/services/storeService';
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
  ludo: 'dice',
  rush: 'albums',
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

type OfferTime = { duration: StoreOffer['duration']; price: number; was: number | null };
/** Every time on this offer (older servers send just one). */
export const offerTimes = (o: StoreOffer): OfferTime[] => (o.prices?.length ? o.prices : [{ duration: o.duration, price: o.price, was: o.was }]);

/** Buy an offer for one of its times: confirm, then the server checks it is still on and takes the Aurex. */
function useBuyOffer(o: StoreOffer, onDone?: () => void) {
  const { t } = useTranslation();
  const [ask, setAsk] = useState<OfferTime | null>(null);
  const [busy, setBusy] = useState(false);
  const [needAurex, setNeedAurex] = useState(false);
  const { item } = useOfferName(o);
  const start = (x: OfferTime) => (useWalletStore.getState().aurex < x.price ? setNeedAurex(true) : setAsk(x));
  const buy = async () => {
    if (!ask) return;
    setBusy(true);
    try {
      await walletService.buyLook(o.code, ask.duration, o.id);
      await refreshWallet().catch(() => undefined);
      setAsk(null);
      showToast({ variant: 'prize', title: t('store.bought', { name: item }) });
      onDone?.();
    } catch (e) {
      setAsk(null);
      showToast({ variant: 'error', title: errorMessage(e) });
      if ((e as { code?: string })?.code === 'NOT_ENOUGH_AUREX') setNeedAurex(true);
    } finally {
      setBusy(false);
    }
  };
  const modals = (
    <>
      <ConfirmModal
        visible={!!ask}
        icon="pricetag"
        gradient={['#F5B700', '#B45309']}
        title={t('store.confirmTitle', { name: item })}
        message={t('store.confirmBody', { dur: ask ? t(`store.dur.${ask.duration}`) : '', n: ask?.price ?? 0 })}
        confirmLabel={t('store.confirmBuy')}
        loading={busy}
        onConfirm={buy}
        onCancel={() => setAsk(null)}
      />
      <CoinsModal aurex visible={needAurex} coins={useWalletStore.getState().aurex} onClose={() => setNeedAurex(false)} />
    </>
  );
  return { start, busy, modals };
}

/** One offer: what it is, for how long, old price struck through, the offer price and the time left. */
export function OfferCard({ o, big, onBought }: { o: StoreOffer; big?: boolean; onBought?: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { item, title } = useOfferName(o);
  const { start, busy, modals } = useBuyOffer(o, onBought);
  const hero = currentAppTheme().hero;
  const times = offerTimes(o);
  const low = times.reduce((a, b) => (b.price < a.price ? b : a), times[0]);
  const off = Math.max(0, ...times.map((x) => (x.was && x.was > x.price ? Math.round(((x.was - x.price) / x.was) * 100) : 0)));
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
        <Pressable onPress={withTap(() => setOpen(true))} accessibilityRole="button" accessibilityLabel={t('offers.details')}>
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
                {times.length > 1 ? t('offers.nTimes', { n: times.length }) : t(`store.dur.${low.duration}`)} · {t('offers.ends', { when: untilText(o.endsAt) })}
              </T>
            </Row>
            <Row gap={4} style={{ marginTop: 4 }}>
              <Ionicons name="eye" size={12} color="#FDE68A" />
              <T variant="tiny" color="#FDE68A" style={{ fontFamily: fonts.semibold }}>
                {t('offers.tapToSee')}
              </T>
            </Row>
          </View>
        </Row>
        </Pressable>
        <Pressable onPress={withTap(() => (times.length > 1 ? setOpen(true) : start(low)))} disabled={busy} style={({ pressed }) => [{ marginTop: 12 }, pressed && { transform: [{ scale: 0.98 }] }]} accessibilityRole="button">
          <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btn}>
            {busy ? (
              <ActivityIndicator color="#3B1D00" />
            ) : (
              <>
                <T style={styles.btnText}>{times.length > 1 ? t('offers.chooseFrom') : t('offers.buyNow')}</T>
                {times.length === 1 && low.was && low.was > low.price ? (
                  <T style={styles.was} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {low.was}
                  </T>
                ) : null}
                <AurexIcon size={18} />
                <T style={styles.btnText}>{low.price}</T>
              </>
            )}
          </LinearGradient>
        </Pressable>
        {modals}
        {open ? (
          <OfferDetails
            o={o}
            onClose={() => setOpen(false)}
            onBuy={(x) => {
              setOpen(false);
              start(x);
            }}
          />
        ) : null}
      </LinearGradient>
    </ShinyBorder>
  );
}

/** Tapping an offer: the look drawn the way it is in the Store, what you get, and the offer's buy button. */
function OfferDetails({ o, onClose, onBuy }: { o: StoreOffer; onClose: () => void; onBuy: (x: OfferTime) => void }) {
  const { t } = useTranslation();
  const times = offerTimes(o);
  const [sel, setSel] = useState(0);
  const cur = times[sel] ?? times[0];
  const [rowW, setRowW] = useState(0);
  const cols = times.length <= 3 ? times.length : times.length === 4 ? 2 : 3;
  const chipW = rowW ? Math.floor((rowW - 8 * (cols - 1)) / cols) : undefined;
  const { item, title } = useOfferName(o);
  const qc = useQueryClient();
  const { width, height } = useWindowDimensions();
  const w = Math.min(width - 80, 300);
  const data = qc.getQueryData<StoreData>(['store']) ?? storeService.defaults();
  const it = data.items.find((x) => x.code === o.code) ?? storeService.defaults().items.find((x) => x.code === o.code);
  const hero = currentAppTheme().hero;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.back}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('common.close')} />
        <View style={styles.popup}>
          <LinearGradient colors={[hero[0], hero[1], hero[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, { padding: 16 }]}>
            <Row gap={8}>
              <View style={{ flex: 1 }}>
                <T variant="tiny" color="#FDE68A" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
                  {title}
                </T>
                <T style={[styles.name, { fontSize: 18 }]} numberOfLines={2}>
                  {item}
                </T>
              </View>
              <Pressable onPress={withTap(onClose)} hitSlop={8} accessibilityLabel={t('common.close')} style={({ pressed }) => [styles.close, pressed && { transform: [{ scale: 0.92 }] }]}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </Row>
            <ScrollView style={{ maxHeight: height * 0.55, marginTop: 12 }} contentContainerStyle={{ alignItems: 'center' }} showsVerticalScrollIndicator={false} bounces={false}>
              <View style={styles.artBox}>{it ? <ItemArt it={it} w={w} /> : <Ionicons name={KIND_ICON[o.kind] ?? 'pricetag'} size={48} color="#FDE68A" />}</View>
            </ScrollView>
            <Row gap={6} style={{ marginTop: 12, justifyContent: 'center' }}>
              <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.85)" />
              <T variant="small" color="rgba(255,255,255,0.85)">
                {t('offers.ends', { when: untilText(o.endsAt) })}
              </T>
            </Row>
            {/* Each time on offer with its offer price — pick one. */}
            <View style={styles.timeRow} onLayout={(e) => setRowW(e.nativeEvent.layout.width)}>
              {times.map((x, i) => {
                const on = i === sel;
                return (
                  <Pressable key={x.duration} onPress={withTap(() => setSel(i))} style={{ width: chipW }} accessibilityRole="radio" accessibilityState={{ selected: on }}>
                    <LinearGradient colors={on ? GOLD : ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.06)']} style={[styles.timeChip, !on && styles.timeChipOff]}>
                      <T style={[styles.timeDur, { color: on ? '#3B1D00' : '#fff' }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                        {t(`store.dur.${x.duration}`)}
                      </T>
                      <Row gap={3}>
                        {x.was && x.was > x.price ? (
                          <T style={[styles.timeWas, { color: on ? 'rgba(59,29,0,0.6)' : 'rgba(255,255,255,0.55)' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                            {x.was}
                          </T>
                        ) : null}
                        <AurexIcon size={13} />
                        <T style={[styles.timePrice, { color: on ? '#3B1D00' : '#FDE68A' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                          {x.price}
                        </T>
                      </Row>
                    </LinearGradient>
                  </Pressable>
                );
              })}
            </View>
            <Pressable onPress={withTap(() => onBuy(cur))} style={({ pressed }) => [{ marginTop: 12 }, pressed && { transform: [{ scale: 0.98 }] }]} accessibilityRole="button">
              <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btn}>
                <T style={styles.btnText} numberOfLines={1}>
                  {t('store.buyFor', { dur: t(`store.dur.${cur.duration}`) })}
                </T>
                <AurexIcon size={18} />
                <T style={styles.btnText}>{cur.price}</T>
              </LinearGradient>
            </Pressable>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

/** A short offer row (one notification in the stack). */
function OfferRow({ o }: { o: StoreOffer }) {
  const { t } = useTranslation();
  const { item, title } = useOfferName(o);
  const hero = currentAppTheme().hero;
  const times = offerTimes(o);
  const low = times.reduce((a, b) => (b.price < a.price ? b : a), times[0]);
  return (
    <LinearGradient colors={[hero[0], hero[1], hero[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.row}>
      <LinearGradient colors={GOLD} style={styles.rowIcon}>
        <Ionicons name={KIND_ICON[o.kind] ?? 'pricetag'} size={20} color="#3B1D00" />
      </LinearGradient>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T variant="tiny" color="#FDE68A" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
          {title}
        </T>
        <T style={styles.rowName} numberOfLines={1}>
          {item}
        </T>
        <T variant="tiny" color="rgba(255,255,255,0.75)" numberOfLines={1}>
          {t('offers.ends', { when: untilText(o.endsAt) })}
        </T>
      </View>
      <View style={styles.rowPrice}>
        <AurexIcon size={14} />
        <T style={styles.rowPriceText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {low.price}
        </T>
      </View>
    </LinearGradient>
  );
}

const PEEK = 2;
const PEEK_OFFSET = 9;

/** Profile → Offers: a stack like iPhone notifications (as Home's My rooms); tap = every offer in a window. */
export function OffersSection() {
  const { t } = useTranslation();
  const offers = useOffers();
  const list = offers.data ?? [];
  const [open, setOpen] = useState(false);
  const [frontH, setFrontH] = useState(0);
  if (!list.length) return null;
  const behind = list.slice(1, 1 + PEEK);
  return (
    <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
      <Row gap={8}>
        <Ionicons name="pricetags" size={18} color="#F5B700" />
        <T variant="h3" style={{ flex: 1 }}>
          {t('offers.title')}
        </T>
        <View style={styles.count}>
          <T style={styles.countText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {list.length}
          </T>
        </View>
      </Row>
      <Pressable onPress={withTap(() => setOpen(true))} style={({ pressed }) => [{ paddingBottom: behind.length * PEEK_OFFSET }, pressed && { transform: [{ scale: 0.985 }] }]} accessibilityRole="button" accessibilityLabel={t('offers.title')}>
        {frontH > 0
          ? behind
              .map((o, i) => (
                <View
                  key={o.id}
                  pointerEvents="none"
                  style={[styles.peek, { backgroundColor: 'transparent', borderColor: 'transparent', height: frontH, opacity: i === 0 ? 0.9 : 0.75, transform: [{ translateY: (i + 1) * PEEK_OFFSET }, { scaleX: 1 - (i + 1) * 0.05 }] }]}
                >
                  <GlassSheen radius={18} />
                </View>
              ))
              .reverse()
          : null}
        <View onLayout={(e) => setFrontH(e.nativeEvent.layout.height)}>
          <OfferRow o={list[0]} />
        </View>
      </Pressable>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={styles.back}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel={t('common.close')} />
          <View style={[styles.popup, { maxHeight: '86%' }]}>
            <Row gap={8} style={{ marginBottom: 10 }}>
              <Ionicons name="pricetags" size={18} color="#FDE68A" />
              <T style={styles.popupTitle} numberOfLines={1}>
                {t('offers.title')}
              </T>
              <Pressable onPress={withTap(() => setOpen(false))} hitSlop={8} accessibilityLabel={t('common.close')} style={({ pressed }) => [styles.close, pressed && { transform: [{ scale: 0.92 }] }]}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </Row>
            <ScrollView contentContainerStyle={{ gap: 12 }} showsVerticalScrollIndicator={false}>
              {list.map((o) => (
                <OfferCard key={o.id} o={o} />
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const SHOWN_KEY = 'offerShownCounts';
let shownThisRun = false;

/**
 * Today's offer when the app opens (owner, 2026-12-14): one offer each time the app is opened, chosen
 * fairly — the offer shown the fewest times on this phone goes first (ties at random), so every offer
 * gets its turn. Counted only once it has really been seen (closed or bought).
 */
export function OfferPopup() {
  const { t } = useTranslation();
  const offers = useOffers();
  const focused = useIsFocused();
  const [show, setShow] = useState<StoreOffer | null>(null);
  useEffect(() => {
    if (!focused || show || shownThisRun) return;
    const list = (offers.data ?? []).filter((x) => x.popup);
    if (!list.length) return;
    let live = true;
    const id = setTimeout(async () => {
      const raw = await AsyncStorage.getItem(SHOWN_KEY).catch(() => null);
      if (!live || shownThisRun) return;
      const counts: Record<string, number> = raw ? JSON.parse(raw) : {};
      const least = Math.min(...list.map((o) => counts[o.id] ?? 0));
      const pool = list.filter((o) => (counts[o.id] ?? 0) === least);
      shownThisRun = true;
      setShow(pool[Math.floor(Math.random() * pool.length)]);
    }, 2200); // after the opening scene and the Home cards
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [offers.data, focused, show]);
  const close = () => {
    const o = show;
    setShow(null);
    if (!o) return;
    AsyncStorage.getItem(SHOWN_KEY)
      .then((raw) => {
        const counts: Record<string, number> = raw ? JSON.parse(raw) : {};
        // Keep only offers that are still on, so the list never grows for ever.
        const live = new Set((offers.data ?? []).map((x) => x.id));
        const next: Record<string, number> = {};
        for (const [k, v] of Object.entries(counts)) if (live.has(k)) next[k] = v;
        next[o.id] = (next[o.id] ?? 0) + 1;
        return AsyncStorage.setItem(SHOWN_KEY, JSON.stringify(next));
      })
      .catch(() => undefined);
  };
  if (!show) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.back}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={t('common.close')} />
        <View style={styles.popup}>
          <Row gap={8} style={{ marginBottom: 10 }}>
            <Ionicons name="flash" size={18} color="#FDE68A" />
            <T style={styles.popupTitle} numberOfLines={1}>
              {t('offers.popupTitle')}
            </T>
            <Pressable onPress={withTap(close)} hitSlop={8} accessibilityLabel={t('common.close')} style={({ pressed }) => [styles.close, pressed && { transform: [{ scale: 0.92 }], backgroundColor: 'rgba(255,255,255,0.24)' }]}>
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>
          </Row>
          <OfferCard o={show} big onBought={close} />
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, padding: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  rowIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowName: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 15 },
  rowPrice: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#FDE68A' },
  rowPriceText: { color: '#3B1D00', fontFamily: fonts.bold, fontSize: 14 },
  peek: { position: 'absolute', left: 0, right: 0, top: 0, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)' },
  count: { minWidth: 26, height: 22, borderRadius: 11, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5B700' },
  countText: { color: '#3B1D00', fontFamily: fonts.bold, fontSize: 12 },
  timeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  timeChip: { borderRadius: 14, paddingVertical: 8, paddingHorizontal: 6, alignItems: 'center', gap: 3 },
  timeChipOff: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' },
  timeDur: { fontFamily: fonts.semibold, fontSize: 12.5 },
  timeWas: { fontFamily: fonts.semibold, fontSize: 11.5, textDecorationLine: 'line-through' },
  timePrice: { fontFamily: fonts.bold, fontSize: 13 },
  artBox: { borderRadius: 16, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  popupTitle: { flex: 1, color: '#FDE68A', fontFamily: fonts.bold, fontSize: 17 },
  close: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
});
