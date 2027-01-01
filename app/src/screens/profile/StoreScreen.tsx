import { GlassSheen } from '@/components/GlassSheen';
import { useAutoStrike } from '@/services/autoStrike';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { refreshWallet } from '@/services/billing';
import { useReveal } from '@/hooks/useReveal';
import { ActivityIndicator, Animated, Easing, FlatList, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Deferred } from '@/components/Deferred';
import { DiamondArt } from '@/components/PremiumIcons';
import { SEG_PAD, Seg, TierDrop, tileGrad, type Tier } from '@/components/LookGrid';
import { ThemeMini } from '@/components/AppThemePicker';
import type { TicketSetKey } from '@/theme/premiumTickets';
import { TicketView } from '@/components/TicketView';
import { LinearGradient } from 'expo-linear-gradient';
import { AurexIcon } from '@/components/AurexIcon';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Button, Row, Screen, T, type ButtonLook } from '@/components/ui';
import { StrikeMark } from '@/components/StrikeMark';
import { CelebrationPoster, MovingPoster, isCelebration, type CelebrationKey } from '@/components/Celebration';
import { SnapSvg } from '@/components/SnapSvg';
import { CardBack, SpyCard } from '@/components/PremiumCards';
import { LudoLookThumb } from '@/screens/party/parts/LudoArt';
import { LUDO_LOOKS, sideColors } from '@/screens/party/parts/ludoLooks';
import { ludoDie } from '@/screens/party/parts/LudoBoard';
import { RUSH_DECKS } from '@/screens/party/parts/rushDecks';
import { RushBack, RushCard, RushDeckThumb } from '@/screens/party/parts/RushCards';
import { PACK_BIZ_FROM, PACK_DRAW_FROM, PACK_LUDO_FROM, PACK_RUSH_FROM } from '@/theme/themePacks';
import { StillDie } from '@/screens/party/parts/Die3D';
import { Pawn, Token } from '@/screens/party/parts/BoardBits';
import { BizMapPreview } from '@/screens/party/parts/BizBoard';
import { BIZ_LOOK_KEYS } from '@/screens/party/parts/bizLooks';
import { DRAW_LOOKS } from '@/screens/party/parts/drawLooks';
import { DrawLookThumb } from '@/screens/party/parts/DrawThumb';
import { BoardShot, hasBoardShot } from '@/data/boardShots';
import { PACK_BOARD_IMAGES } from '@/data/storeImages';
import { fromPrice, storeService, type StoreItem } from '@/services/storeService';
import { useLookAccess, type LookKind } from '@/services/lookAccess';
import { BuyPanel, untilText } from '@/components/store/BuyPanel';
import { CoinsModal } from '@/components/CoinsModal';
import { ConfirmModal } from '@/components/ConfirmModal';
import { useWalletStore } from '@/state/walletStore';
import { STORE_ITEMS, STORE_KINDS, type StoreKind } from '@/data/storeCatalog';
import { useMe } from '@/hooks/useMe';
import { useWinnerStore } from '@/state/winnerStore';
import { useAfterOpen } from '@/hooks/useAfterOpen';
import { useSettingsStore } from '@/state/settingsStore';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { profileService } from '@/services/profileService';
import { errorMessage } from '@/localization/errorMessages';
import { Avatar } from '@/components/Avatar';
import { NameBadge } from '@/components/NameBadge';
import { packBadgeCode } from '@/theme/premiumBadges';
import { FRAME_NAMES, splitAvatarKey } from '@/theme/premiumFrames';
import { showToast } from '@/state/toastStore';
import { warmCelebrationSound, withTap } from '@/services/sounds';
import { APP_THEMES, FREE_THEMES, fonts, heroGradient, mixHex, spacing, useThemeColors, type AppThemeKey } from '@/theme';
import type { AppTheme } from '@/theme/colors';
import { TICKET_SETS, isTicketSet } from '@/theme/premiumTickets';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { THEME_PACKS, packCelebration, packFrameCode, packKey, type ThemePack } from '@/theme/themePacks';
import type { ScreenProps } from '@/navigation/types';
import { useIsAdmin, useIsRealAdmin } from '@/hooks/useIsAdmin';
import { ULTRA_PACKS, UltraPreview, UltraTileRow, ultraRows } from './UltraPacks';

const KIND_ICON: Record<StoreKind, React.ComponentProps<typeof Ionicons>['name']> = {
  pass: 'key',
  theme: 'color-palette',
  ticket: 'grid',
  celebration: 'sparkles',
  rush: 'albums',
  ludo: 'dice',
  biz: 'business',
  draw: 'brush',
  showBack: 'albums',
  spyCard: 'eye',
  frame: 'person-circle',
  badge: 'ribbon',
  bundle: 'gift',
};
const packOf = (key: string) => THEME_PACKS.findIndex((p) => p.id === key);
/** Big drawings get two tiles a row; the rest three. */
const WIDE: StoreKind[] = ['bundle', 'badge', 'rush', 'ludo', 'biz', 'draw', 'theme', 'ticket'];
const GOLD: [string, string, string] = ['#FFF1A8', '#F5B700', '#B87400'];
/** Looks you use from your Profile (the rest are picked when creating a game). */
const PERSONAL: StoreKind[] = ['bundle', 'theme', 'frame', 'badge', 'ticket', 'celebration', 'showBack', 'spyCard'];


/**
 * Profile → Store: every premium look, drawn as it looks in the game, with the price the admin
 * set — one kind at a time (tabs), the drawings appearing a few at a time. The eye opens a full
 * preview (boards with their dice and pawns, celebrations playing over a winner card). Nothing is
 * sold yet ("Coming soon"); admin accounts can use every item (preview).
 */
export function StoreScreen(_: ScreenProps<'Store'>) {
  const { t, i18n } = useTranslation();
  const { colors } = useThemeColors();
  const access = useLookAccess();
  const me = useMe();
  const durations = useWalletStore((w) => w.durations);
  const ownedList = useWalletStore((w) => w.owned);
  const aurex = useWalletStore((w) => w.aurex);
  const [aurexOpen, setAurexOpen] = useState(false);
  const opened = useAfterOpen();
  const { width, height } = useWindowDimensions();
  const store = useQuery({ queryKey: ['store'], queryFn: storeService.list, placeholderData: storeService.defaults(), staleTime: 0, refetchOnMount: 'always' });
  // Times / prices change on the admin site: load them again every time the Store opens.
  useEffect(() => {
    refreshWallet().catch(() => undefined);
  }, []);
  const data = store.data ?? storeService.defaults();
  const [kind, setKind] = useState<StoreKind | 'ultra' | 'mine'>('ultra');
  const isAdmin = useIsAdmin();
  const realAdmin = useIsRealAdmin();
  const [preview, setPreview] = useState<StoreItem | null>(null);
  // "More below" arrow (owner, 2026-12-14): shows while there is more list under the screen; a tap scrolls one screen down.
  const listRef = React.useRef<FlatList<(StoreItem | ThemePack)[]>>(null);
  const scrollY = React.useRef(0);
  const [moreBelow, setMoreBelow] = useState(true);
  const onScroll = useCallback((e: { nativeEvent: { contentOffset: { y: number }; contentSize: { height: number }; layoutMeasurement: { height: number } } }) => {
    const n = e.nativeEvent;
    scrollY.current = n.contentOffset.y;
    const more = n.contentOffset.y + n.layoutMeasurement.height < n.contentSize.height - 80;
    setMoreBelow((m) => (m === more ? m : more));
  }, []);
  /** May use it now: free, bought (for its time), its pack, the All-in-one pass, Premium's pack, admin. */
  const canItem = useCallback(
    (it: StoreItem) => !!it.free || (it.kind === 'bundle' ? access.canPack(it.code) : it.kind === 'pass' ? false : access.can(it.kind as LookKind, it.key)),
    [access],
  );
  /** Owned with an end date → "until …"; for good → ∞; a pass on → active. */
  const tagOf = (it: StoreItem): string | null => {
    const o = ownedList.find((x) => (x.code === (it.pack ?? it.code) || x.code === 'ALL') && (!x.expiresAt || new Date(x.expiresAt).getTime() > Date.now()));
    if (!o) return it.free ? null : canItem(it) ? t('store.unlocked') : null;
    return o.expiresAt ? untilText(o.expiresAt) : t('store.owned');
  };
  // Only the fields the Store shows (the whole store re-drew the page on every setting change).
  const sAppTheme = useSettingsStore((x) => x.appTheme);
  const sTicketSet = useSettingsStore((x) => x.ticketSet);
  const sCelebration = useSettingsStore((x) => x.celebration);
  const sShowBack = useSettingsStore((x) => x.showBack);
  const sSpyCard = useSettingsStore((x) => x.spyCard);
  const sSet = useSettingsStore((x) => x.set);
  const settings = { appTheme: sAppTheme, ticketSet: sTicketSet, celebration: sCelebration, showBack: sShowBack, spyCard: sSpyCard, set: sSet };
  // the Auto strike pass is sold only while the admin's "Auto strike for money" is on
  const autoPaid = !!useAutoStrike().paid;
  const qc = useQueryClient();
  const { frame: myFrame, badge: myBadge } = splitAvatarKey(me.data?.avatarKey);
  const badgeSave = useMutation({
    mutationFn: (b: string | null) => profileService.setBadge(b),
    onSuccess: (updated) => qc.setQueryData(['me'], updated),
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });
  const frameSave = useMutation({
    mutationFn: (f: string | null) => profileService.setFrame(f),
    onSuccess: (updated) => qc.setQueryData(['me'], updated),
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });

  const byKind = useMemo(() => {
    const m = new Map<StoreKind, StoreItem[]>();
    // the Auto strike pass only while it is sold, so the tab count matches the cards (owner, 2026-12-26)
    // Passes one by one; every other tab shows the Premium (ultra) packs' looks, each bought with its pack
    // (owner, 2026-12-30: the old premium looks are retired, the tabs stay as before).
    for (const it of data.items) if (it.kind === 'pass' && (it.code !== 'AUTO' || autoPaid)) m.set(it.kind, [...(m.get(it.kind) ?? []), it]);
    for (const p of ULTRA_PACKS()) {
      const pk = data.items.find((x) => x.code === p.code);
      if (!pk) continue;
      const i = THEME_PACKS.indexOf(p);
      const looks: [StoreKind, string][] = [
        ['theme', `pk_${p.id}`], ['frame', packFrameCode(i)], ['badge', packBadgeCode(i)], ['ticket', `pk_${p.id}`], ['celebration', `PK-${p.id}`],
        ['showBack', `pk_${p.id}`], ['spyCard', `pk_${p.id}`], ['rush', String(PACK_RUSH_FROM + i)], ['ludo', String(PACK_LUDO_FROM + i)], ['biz', String(PACK_BIZ_FROM + i)], ['draw', String(PACK_DRAW_FROM + i)],
      ];
      for (const [k, key] of looks) {
        const it: StoreItem = { ...pk, code: `${p.code}~${k}`, kind: k, key, name: t(`store.ultra.names.${p.id}`), nameTe: null, pack: p.code };
        m.set(k, [...(m.get(k) ?? []), it]);
      }
    }
    // The free themes too, so the theme in use is always shown (owner, 2026-12-14).
    const free: StoreItem[] = FREE_THEMES.map((k, i) => ({ code: `FREE_${k}`, kind: 'theme', key: k, price: 0, salePrice: null, badge: null, free: true, sort: -100 + i }));
    m.set('theme', [...free, ...(m.get('theme') ?? [])]);
    for (const k of ['rush', 'ludo', 'biz', 'draw'] as StoreKind[]) m.set(k, [{ code: `FREE_${k}_0`, kind: k, key: '0', price: 0, salePrice: null, badge: null, free: true, sort: -100 }, ...(m.get(k) ?? [])]);
    // The free Original ticket, winner card, Show card and Spy card too (owner, 2026-12-31).
    for (const k of ['ticket', 'celebration', 'showBack', 'spyCard'] as StoreKind[]) m.set(k, [{ code: `FREE_${k}`, kind: k, key: '', price: 0, salePrice: null, badge: null, free: true, sort: -100 }, ...(m.get(k) ?? [])]);
    return m;
  }, [data.items, autoPaid, t]);
  const mineCount = useMemo(() => STORE_KINDS.filter((k) => k !== 'pass' && k !== 'bundle').reduce((n, k) => n + (byKind.get(k) ?? []).filter((x) => canItem(x)).length, 0), [byKind, canItem]);
  // Kept stable between renders, so the header (tabs) is not rebuilt on every render (it lagged).
  const kinds = useMemo(() => {
    const k: (StoreKind | 'ultra' | 'mine')[] = STORE_KINDS.filter((x) => (byKind.get(x) ?? []).length);
    k.unshift('mine'); // My looks: everything that is mine, free ones too, with the time left (owner, 2026-12-30)
    // Ultra packs for everyone, right after the passes (owner, 2026-12-30: they replace Premium).
    k.splice(k.indexOf('pass') + 1, 0, 'ultra');
    return k;
  }, [byKind]);
  const list = useMemo(() => (kind === 'ultra' || kind === 'mine' ? [] : (byKind.get(kind) ?? [])), [kind, byKind]);
  const [ultraOpen, setUltraOpen] = useState<ThemePack | null>(null);
  const ultraList = useMemo(() => ultraRows(), []);
  const wide = kind !== 'ultra' && kind !== 'mine' && WIDE.includes(kind);
  const cols = wide ? 2 : 3;
  // tiles sit inside their dropdown card (owner, 2026-12-31: like Profile → Looks)
  const inner = width - spacing.lg * 2 - SEG_PAD * 2 - 2;
  const tileW = Math.floor((inner - spacing.sm * (cols - 1)) / cols);
  // Each tab = Free / Premium dropdowns like Profile → Looks; My looks = one dropdown per kind (owner, 2026-12-30).
  const [openSec, setOpenSec] = useState<Set<string>>(() => new Set(['premium', 'free']));
  const toggleSec = useCallback((k: string) => setOpenSec((o) => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n; }), []);
  const tileRows = useMemo(() => {
    const out: (StoreItem[] | { head: string; tier: Tier; title?: string; count: number })[] = [];
    if (kind === 'pass' || kind === 'ultra') return out;
    const push = (sk: string, tier: Tier, items: StoreItem[], title?: string, c = cols) => {
      if (!items.length) return;
      out.push({ head: sk, tier, title, count: items.length });
      if (!openSec.has(sk)) return;
      for (let i = 0; i < items.length; i += c) { const r = items.slice(i, i + c) as StoreItem[] & { last?: boolean }; r.last = i + c >= items.length; out.push(r); }
    };
    if (kind === 'mine') {
      for (const k of STORE_KINDS) {
        if (k === 'pass' || k === 'bundle') continue;
        const mine = (byKind.get(k) ?? []).filter((x) => canItem(x));
        const n = WIDE.includes(k) ? 2 : 3;
        push(`mine-${k}`, mine.some((x) => !x.free) ? 'premium' : 'free', mine, t(`store.kinds.${k}`), n);
      }
      return out;
    }
    push('free', 'free', list.filter((x) => x.free));
    push('premium', 'ultra', list.filter((x) => !x.free));
    return out;
  }, [list, cols, kind, openSec, byKind, canItem, t]);
  // My looks starts with every kind open
  useEffect(() => {
    if (kind === 'mine') setOpenSec(new Set(STORE_KINDS.map((k) => `mine-${k}`)));
    else setOpenSec(new Set(['premium', 'free']));
  }, [kind]);

  const inUse = (it: StoreItem) =>
    (it.kind === 'theme' && settings.appTheme === it.key) ||
    (it.kind === 'ticket' && (settings.ticketSet ?? '') === it.key) ||
    (it.kind === 'celebration' && (settings.celebration ?? '') === it.key) ||
    (it.kind === 'showBack' && (settings.showBack ?? '') === it.key) ||
    (it.kind === 'spyCard' && (settings.spyCard ?? '') === it.key) ||
    (it.kind === 'frame' && myFrame === it.key) ||
    (it.kind === 'badge' && myBadge === it.key) ||
    (it.kind === 'bundle' && settings.appTheme === `pk_${it.key}`);

  // Every switch asks first (owner, 2026-12-14): "Use X?" / "Stop using X?".
  const [askUse, setAskUse] = useState<{ it: StoreItem; on: boolean } | null>(null);
  const use = (it: StoreItem) => {
    if (!canItem(it)) {
      setPreview(it);
      return;
    }
    const on = inUse(it);
    if (on && it.kind === 'theme' && it.key === 'velvet') return; // the default theme cannot be switched off
    if (on && it.free && !it.key) return; // the Original look is what is left when nothing else is on
    setAskUse({ it, on });
  };
  const applyUse = (it: StoreItem) => {
    const on = inUse(it);
    switch (it.kind) {
      case 'theme':
        if (on && it.key === 'velvet') break;
        settings.set({ appTheme: on ? 'velvet' : (it.key as AppThemeKey) });
        showToast({ variant: 'success', title: t('store.themeOn', { name: t(`appTheme.${on ? 'velvet' : it.key}`) }) });
        break;
      case 'ticket':
        settings.set({ ticketSet: on || !it.key ? null : it.key });
        break;
      case 'celebration':
        settings.set({ celebration: on || !it.key ? null : it.key });
        break;
      case 'showBack':
        settings.set({ showBack: on || !it.key ? null : it.key });
        break;
      case 'spyCard':
        settings.set({ spyCard: on || !it.key ? null : it.key });
        break;
      case 'frame':
        frameSave.mutate(on ? null : it.key);
        break;
      case 'badge':
        badgeSave.mutate(on ? null : it.key);
        break;
      case 'bundle': {
        // A pack = every personal look of that pack at once (boards are picked when creating a game).
        const i = packOf(it.key);
        const p = THEME_PACKS[i];
        if (!p) break;
        // The game boards follow the pack too (an older board pick used to win over the pack's boards).
        settings.set(on ? { appTheme: 'velvet', ticketSet: null, celebration: null, showBack: null, spyCard: null, gameBoards: {} } : { appTheme: packKey(p) as AppThemeKey, ticketSet: packKey(p), celebration: packCelebration(p), showBack: packKey(p), spyCard: packKey(p), gameBoards: {} });
        // ring then badge one after the other, so the last answer has both
        void profileService
          .setFrame(on ? null : packFrameCode(i))
          .then(() => profileService.setBadge(on ? null : packBadgeCode(i)))
          .then((updated) => qc.setQueryData(['me'], updated))
          .catch((e) => showToast({ variant: 'error', title: errorMessage(e) }));
        showToast({ variant: 'success', title: on ? t('store.packRemoved') : t('store.packApplied') });
        break;
      }
      default:
        showToast({ variant: 'info', title: t('store.pickWhenCreating') });
    }
  };
  const onTile = useCallback(
    (it: StoreItem) => setPreview(it),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canItem, settings.appTheme, settings.ticketSet, settings.celebration, settings.showBack, settings.spyCard, myFrame, myBadge],
  );
  const nameOf = (it: StoreItem) => (i18n.language === 'te' ? it.nameTe : it.name) || itemName(t, it);
  // Aurex (AX), never rupees (owner, 2026-12-12: 1 AX = ₹1).
  const priceOf = (it: StoreItem) => (it.free ? t('store.free') : String(fromPrice(it, durations)));

  const ultraIsOn = useCallback((p: ThemePack) => sAppTheme === `pk_${p.id}`, [sAppTheme]);
  const ultraItem = useCallback((p: ThemePack) => data.items.find((x) => x.code === p.code) ?? null, [data.items]);
  const ultraCan = useCallback((p: ThemePack) => access.canPack(p.code), [access]);
  const ultraLabel = useCallback(
    (p: ThemePack) => (access.canPack(p.code) ? t('store.useThis') : (() => { const it = data.items.find((x) => x.code === p.code); return it ? String(fromPrice(it, durations)) : t('store.ultra.adminOnly'); })()),
    [access, data.items, durations, t],
  );
  const useRef_ = React.useRef(use);
  useRef_.current = use;
  const ultraApply = useCallback((p: ThemePack) => useRef_.current({ code: p.code, kind: 'bundle', key: p.id, price: 0, salePrice: null, badge: null, sort: 0 } as StoreItem), []);
  const header = useMemo(
    () => (
          <View>
      <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroGlow} />
        <DiamondArt size={44} id="storeHero" />
        <View style={{ flex: 1 }}>
          <T style={styles.heroTitle}>{t('store.heroTitle')}</T>
          <T variant="tiny" color="rgba(255,255,255,0.85)">
            {t('store.heroNote')}
          </T>
        </View>
        <Pressable onPress={withTap(() => setAurexOpen(true))} style={styles.balance} accessibilityLabel={t('store.getAurex')}>
          <AurexIcon size={18} />
          <T style={styles.balanceText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {aurex}
          </T>
          <Ionicons name="add-circle" size={18} color="#FDE68A" />
        </Pressable>
      </LinearGradient>
      <CoinsModal aurex visible={aurexOpen} coins={aurex} onClose={() => setAurexOpen(false)} />

      {/* One kind at a time */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.md, marginHorizontal: -spacing.lg }} contentContainerStyle={{ gap: 8, paddingHorizontal: spacing.lg }}>
        {kinds.map((k) => {
          const on = k === kind;
          return (
            <Pressable key={k} onPress={withTap(() => setKind(k))} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <LinearGradient colors={on ? GOLD : [colors.surface, colors.surface]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.tab, !on && { borderColor: colors.border }]}>
                <Ionicons name={k === 'ultra' ? 'diamond' : k === 'mine' ? 'person-circle' : KIND_ICON[k]} size={15} color={on ? '#3B1D00' : colors.text} />
                <T style={[styles.tabText, { color: on ? '#3B1D00' : colors.text }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t(`store.kinds.${k}`)}
                </T>
                <View style={[styles.tabCount, { backgroundColor: on ? 'rgba(59,29,0,0.18)' : colors.border }]}>
                  <T style={[styles.tabCountText, { color: on ? '#3B1D00' : colors.text }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {k === 'ultra' ? ULTRA_PACKS().length : k === 'mine' ? mineCount : (byKind.get(k) ?? []).length}
                  </T>
                </View>
              </LinearGradient>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={[styles.grid, { marginTop: spacing.md }]}>
        {kind === 'pass'
          ? list.map((it) => <PassCard key={it.code} it={it} name={nameOf(it)} price={priceOf(it)} tag={tagOf(it)} onPress={setPreview} />)
          : null}
        {kind === 'ultra' ? (
          <T variant="tiny" style={{ width: '100%', opacity: 0.85 }}>
            {t('store.ultra.note')}
          </T>
        ) : null}
      </View>
      {!opened ? <ActivityIndicator color="#F5B700" style={{ marginTop: spacing.xl }} /> : null}
          </View>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind, kinds, byKind, list, aurex, aurexOpen, opened, colors, ultraIsOn, ultraApply, durations, ownedList.length, sAppTheme, mineCount],
  );

  return (
    <Screen
      title={t('store.title')}
      padded={false}
      overlay={
        moreBelow && list.length > 6 ? (
          <Pressable
            onPress={withTap(() => listRef.current?.scrollToOffset({ offset: scrollY.current + Math.round(height * 0.7), animated: true }))}
            style={({ pressed }) => [styles.moreBtn, pressed && { transform: [{ scale: 0.92 }] }]}
            accessibilityLabel={t('store.moreBelow')}
            hitSlop={8}
          >
            <LinearGradient colors={GOLD} style={styles.moreFill}>
              <Ionicons name="chevron-down" size={22} color="#3B1D00" />
            </LinearGradient>
          </Pressable>
        ) : null
      }
    >
      <FlatList
        ref={listRef}
        data={(opened ? (kind === 'ultra' ? ultraList : tileRows) : []) as any[]}
        keyExtractor={(r: any) => (!Array.isArray(r) ? `h-${r.head}` : 'code' in r[0] && kind !== 'ultra' ? (r[0] as StoreItem).code : `u-${(r[0] as ThemePack).id}`)}
        extraData={`${[...openSec].join(',')}|${sAppTheme}|${sTicketSet}|${sCelebration}|${sShowBack}|${sSpyCard}|${myFrame}|${myBadge}|${ownedList.length}|${durations.length}`}
        onScroll={onScroll}
        scrollEventThrottle={100}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}
        showsVerticalScrollIndicator={false}
        initialNumToRender={4}
        maxToRenderPerBatch={3}
        updateCellsBatchingPeriod={60}
        windowSize={11}
        removeClippedSubviews={Platform.OS === 'android'}
        renderItem={({ item: anyRow }) => !Array.isArray(anyRow) ? (
          <TierDrop tier={anyRow.tier} title={anyRow.title} count={anyRow.count} open={openSec.has(anyRow.head)} onPress={() => toggleSec(anyRow.head)} />
        ) : kind === 'ultra' ? (
          <UltraTileRow packs={anyRow as ThemePack[]} isOn={ultraIsOn} labelOf={ultraLabel} onOpen={setUltraOpen} />
        ) : (
          <Seg last={!!(anyRow as { last?: boolean }).last}>
          <View style={[styles.tileRow, { gap: spacing.sm }, (anyRow as { last?: boolean }).last ? { paddingBottom: 8 } : null]}>
            {(anyRow as StoreItem[]).map((it) => (
              <Tile key={it.code} it={it} w={kind === 'mine' ? (WIDE.includes(it.kind) ? Math.floor((inner - spacing.sm) / 2) : Math.floor((inner - spacing.sm * 2) / 3)) : tileW} on={canItem(it) && inUse(it)} can={canItem(it)} ready name={nameOf(it)} price={priceOf(it)} tag={tagOf(it)} onPress={onTile} />
            ))}
          </View>
          </Seg>
        )}
        ListHeaderComponent={header}
        ListFooterComponent={
          <View>

      {Object.keys(data.comingSoon).length ? (
        <View style={{ marginTop: spacing.lg }}>
          <T variant="h3" style={{ marginBottom: spacing.sm }}>
            {t('store.later')}
          </T>
          <View style={styles.grid}>
            {Object.entries(data.comingSoon).map(([k, n]) => (
              <View key={k} style={[styles.later, { width: Math.floor((width - spacing.lg * 2 - spacing.sm * 2) / 3), borderColor: colors.border }]}>
                <T style={styles.laterN}>{n}</T>
                <T variant="tiny" center numberOfLines={2}>
                  {t(`store.laterKinds.${k}`, { defaultValue: k })}
                </T>
              </View>
            ))}
          </View>
        </View>
      ) : null}
          </View>
        }
      />
      <UltraPreview open={ultraOpen} setOpen={setUltraOpen} isOn={ultraIsOn} onApply={ultraApply} canUse={ultraCan} itemOf={ultraItem} onNeedAurex={() => setAurexOpen(true)} />

      <PreviewModal
        it={preview}
        buyIt={preview?.pack ? data.items.find((x) => x.code === preview.pack) ?? null : preview}
        name={preview ? nameOf(preview) : ''}
        price={preview ? priceOf(preview) : ''}
        inUse={!!preview && canItem(preview) && inUse(preview)}
        canUse={!!preview && canItem(preview)}
        onNeedAurex={() => setAurexOpen(true)}
        onUse={() => {
          if (preview) use(preview);
          if (preview && PERSONAL.includes(preview.kind)) setPreview(null);
        }}
        onClose={() => setPreview(null)}
        isOn={(x) => canItem(x) && inUse(x)}
        onUseOne={use}
      />
      <ConfirmModal
        visible={!!askUse}
        icon={askUse?.on ? 'close-circle' : askUse?.it.kind === 'bundle' ? 'color-palette' : 'sparkles'}
        title={askUse ? t(askUse.on ? 'store.stopTitle' : 'store.useTitle', { name: nameOf(askUse.it) }) : ''}
        message={askUse ? t(askUse.on ? 'store.stopBody' : askUse.it.kind === 'bundle' ? 'store.usePackBody' : 'store.useBody') : ''}
        confirmLabel={askUse?.on ? t('store.stopConfirm') : t('store.use')}
        onConfirm={() => {
          const a = askUse;
          setAskUse(null);
          // Let the window close first, then switch (a theme redraws the whole app).
          if (a) setTimeout(() => applyUse(a.it), 80);
        }}
        onCancel={() => setAskUse(null)}
      />
    </Screen>
  );
}

/** One item: its drawing (eye / ▶ top-right opens the preview), badge, name and price. */
const Tile = React.memo(function Tile({ it, w, on, can, ready, name, price, tag, onPress }: { it: StoreItem; w: number; on: boolean; can: boolean; ready: boolean; name: string; price: string; tag: string | null; onPress: (it: StoreItem) => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  // One clean card (owner, 2026-12-14): picture on top, name + one status line inside the card.
  return (
    <Pressable onPress={withTap(() => onPress(it))} style={({ pressed }) => [{ width: w }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <LinearGradient colors={on ? GOLD : ['rgba(253,230,138,0.55)', 'rgba(180,116,0,0.22)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.ring, on && { padding: 2.5 }]}>
        <View style={[styles.card, { backgroundColor: 'transparent' }]}>
          {/* cheap native gradient (the SVG-edged card measured itself and redrew for every tile) */}
          <LinearGradient colors={tileGrad()} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={styles.tileGlow} />
          <View style={[styles.art, { height: artHeight(it.kind, w) }]} renderToHardwareTextureAndroid>
            {ready ? (
              <Deferred w={w * 0.6} h={artHeight(it.kind, w) * 0.6}>
                <ItemArt it={it} w={w - 4} />
              </Deferred>
            ) : null}
            {it.badge ? (
              <View style={[styles.badge, { backgroundColor: it.badge === 'sale' ? '#DC2626' : it.badge === 'hot' ? '#EA580C' : '#16A34A' }]}>
                <T style={styles.badgeText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t(`store.badge.${it.badge}`)}
                </T>
              </View>
            ) : null}
          </View>
          <View style={styles.foot}>
            <T style={[styles.tileName, { color: colors.text }]} numberOfLines={1}>
              {name}
            </T>
            {/* One button (owner, 2026-12-14): In use / Use this when it is mine, else Buy · price. */}
            {on ? (
              <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.oneBtn}>
                <Ionicons name="checkmark-circle" size={13} color="#3B1D00" />
                <T style={[styles.stateText, { color: '#3B1D00' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                  {t('store.inUse')}
                </T>
              </LinearGradient>
            ) : can ? (
              <View style={[styles.oneBtn, { borderWidth: 1.5, borderColor: '#E0A800', backgroundColor: 'rgba(245,183,0,0.12)' }]}>
                <Ionicons name={PERSONAL.includes(it.kind) ? 'sparkles' : 'lock-open'} size={12} color="#B45309" />
                <T style={[styles.stateText, { color: '#B45309' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                  {PERSONAL.includes(it.kind) ? t('store.useThis') : tag ?? t('store.unlocked')}
                </T>
              </View>
            ) : (
              <LinearGradient colors={['#4C1D95', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.oneBtn}>
                <T style={[styles.stateText, { color: '#fff' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                  {t('store.buyShort')} ·
                </T>
                {/^[0-9]+$/.test(price) ? <AurexIcon size={13} /> : null}
                <T style={[styles.stateText, { color: '#FDE68A' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                  {price}
                </T>
              </LinearGradient>
            )}
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
});

const STORE_TICKET = [4, 0, 21, 0, 45, 0, 63, 0, 85, 0, 12, 0, 33, 0, 57, 0, 71, 88, 7, 18, 0, 39, 48, 0, 66, 0, 0];
const STORE_STRUCK = new Set([4, 33, 57, 18, 66]);
const artHeight = (k: StoreKind, w: number) => (k === 'theme' ? Math.round(w * 1.25) : k === 'ticket' ? Math.round(w * 0.42) + 8 : k === 'rush' ? Math.round(w * 0.72) + 14 : k === 'ludo' ? w * 0.78 + 30 : k === 'biz' ? w - 4 : k === 'draw' ? w - 4 : k === 'celebration' ? Math.round(w * 1.15) : k === 'bundle' ? PACK_H : 96);

/** The plain winner card (no celebration): a gold trophy on deep gold. */
function ClassicWin({ w, h }: { w: number; h: number }) {
  return (
    <LinearGradient colors={['#3B2A05', '#1A1203']} style={{ width: w, height: h, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#F5B700' }}>
      <Ionicons name="trophy" size={h * 0.36} color="#F5B700" />
    </LinearGradient>
  );
}

function itemName(t: (k: string) => string, it: StoreItem): string {
  if (it.free && !it.key) return t('store.original');
  switch (it.kind) {
    case 'theme':
      return t(`appTheme.${it.key}`);
    case 'ticket':
      return t(`premium.tickets.${it.key}`);
    case 'celebration':
      return t(`premium.celebrations.${it.key}`);
    case 'rush':
      return t(`party.rush.decks.${RUSH_DECKS[Number(it.key)]?.key}`);
    case 'ludo':
      return t(`party.ludo.looks.${LUDO_LOOKS[Number(it.key)]?.key}`);
    case 'biz':
      return t(`party.biz.looks.${BIZ_LOOK_KEYS[Number(it.key)]}`);
    case 'draw':
      return t(`party.draw.looks.${DRAW_LOOKS[Number(it.key)]?.key}`);
    case 'showBack':
      return t(`premium.showBacks.${it.key}`);
    case 'spyCard':
      return t(`premium.spyCards.${it.key}`);
    case 'frame':
      return t(`premium.frames.${FRAME_NAMES[it.key]}`);
    case 'badge':
      return t(`premium.badges.${it.key}`);
    case 'bundle':
      return t(`appTheme.pk_${it.key}`);
    case 'pass':
      return t(`store.pass.${it.key}`);
    default:
      return it.code;
  }
}

/** A Royal Pachisi look's die and its four matching pawns. */
function LudoKit({ look, size }: { look: number; size: number }) {
  return (
    <Row gap={5} style={{ justifyContent: 'center', alignItems: 'center' }}>
      <StillDie top={6} size={size * 1.15} design={ludoDie(look)} />
      <View style={{ width: 2 }} />
      {sideColors(LUDO_LOOKS[look] ?? LUDO_LOOKS[0]).map((p, i) => (
        <Pawn key={i} color={p.hex} dark={p.dark} size={size * 0.85} />
      ))}
    </Row>
  );
}

/** The item drawn the way it looks in the app. */
export const ItemArt = React.memo(function ItemArt({ it, w }: { it: StoreItem; w: number }) {
  const h = 96;
  switch (it.kind) {
    case 'pass':
      return <PassArt k={it.key} w={w} h={PACK_H} />;
    case 'theme': {
      const th = APP_THEMES[it.key as AppThemeKey];
      if (!th) return null;
      return <ThemeMini k={it.key as AppThemeKey} w={w} h={Math.round(w * 1.25)} />;
      return (
        <View style={{ width: w, height: h, backgroundColor: th.page }}>
          <LinearGradient colors={th.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 38, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="diamond" size={14} color={th.ray} />
          </LinearGradient>
          <View style={{ height: 2, backgroundColor: '#F5C542' }} />
          <Row gap={5} style={{ padding: 6 }}>
            <LinearGradient colors={th.createCard} style={styles.miniCard} />
            <LinearGradient colors={th.joinCard} style={styles.miniCard} />
          </Row>
          <View style={[styles.miniBar, { backgroundColor: th.pageBorder }]} />
        </View>
      );
    }
    case 'ticket':
      return (
        <View style={{ width: w, padding: 4 }} pointerEvents="none">
          <TicketView cells={STORE_TICKET} marked={STORE_STRUCK} compact look={it.key ? { set: it.key as TicketSetKey } : undefined} />
        </View>
      );
    case 'celebration':
      if (!it.key) return <ClassicWin w={w} h={Math.round(w * 1.15)} />;
      return isCelebration(it.key) ? <SnapSvg id={`cel-${it.key}-${w}`} w={w} h={Math.round(w * 1.15)} render={(ref) => <CelebrationPoster kind={it.key as CelebrationKey} width={w} height={Math.round(w * 1.15)} svgRef={ref} />} /> : null;
    case 'rush':
      return (
        <View style={{ alignItems: 'center', paddingVertical: 7 }}>
          <RushDeckThumb index={Number(it.key)} size={Math.round(w * 0.72)} />
        </View>
      );
    case 'ludo':
      return (
        <View style={{ alignItems: 'center', paddingVertical: 6, gap: 6 }}>
          <SnapSvg id={`ludo-${it.key}`} w={Math.round(w * 0.72)} h={Math.round(w * 0.72)} render={(ref) => <LudoLookThumb index={Number(it.key)} size={Math.round(w * 0.72)} svgRef={ref} />} />
          <LudoKit look={Number(it.key)} size={16} />
        </View>
      );
    case 'biz':
      return (
        <View style={{ padding: 4 }}>
          {hasBoardShot('biz', Number(it.key)) ? <BoardShot kind="biz" look={Number(it.key)} size={w - 8} /> : <BizMapPreview id="world" size={w - 8} lookNo={Number(it.key)} dice />}
        </View>
      );
    case 'draw':
      if (hasBoardShot('draw', Number(it.key))) return <BoardShot kind="draw" look={Number(it.key)} size={w - 8} />;
      return <SnapSvg id={`draw-${it.key}`} w={w - 8} h={w - 8} render={(ref) => <DrawLookThumb index={Number(it.key)} size={w - 8} svgRef={ref} />} />;
    case 'showBack':
      return (
        <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
          <CardBack kind={it.key} width={58} />
        </View>
      );
    case 'spyCard':
      return (
        <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
          <SpyCard kind={it.key} width={70} word="MANGO" />
        </View>
      );
    case 'frame':
      return (
        <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
          <FrameArt code={it.key} size={60} />
        </View>
      );
    case 'badge':
      return <BadgeArt code={it.key} w={w} h={h} />;
    case 'bundle':
      return <PackArt i={packOf(it.key)} w={w} />;
    default:
      return null;
  }
});

/** A theme pack tile: the pack's header colours with its ring, ticket and card back on top. */
function PackArt({ i, w }: { i: number; w: number }) {
  const p = THEME_PACKS[i];
  if (!p) return null;
  const key = packKey(p);
  return (
    <LinearGradient colors={p.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: w, height: PACK_H, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[styles.packGlow, { backgroundColor: p.acc }]} />
      <Row gap={4} style={{ alignItems: 'center' }}>
        <CardBack kind={key} width={30} />
        <FrameArt code={packFrameCode(i)} size={52} />
        <SpyCard kind={key} width={34} word="MANGO" />
      </Row>
      <View style={{ marginTop: 2 }}>
        <TicketArt k={key} w={w - 12} h={50} scale={0.62} />
      </View>
      <View style={styles.packCount}>
        <T style={styles.packCountText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          10
        </T>
        <Ionicons name="layers" size={10} color="#3B1D00" />
      </View>
    </LinearGradient>
  );
}
const PACK_H = 128;
/** How many looks PackContents lists (kept in step with its boxes below). */
const PACK_LOOKS = 11;

/** Everything in a pack, each look labelled (pack preview window). */
function PackContents({ i, w, play, canUse, isOn, onUse }: { i: number; w: number; play: number; canUse: boolean; isOn: (it: StoreItem) => boolean; onUse: (it: StoreItem) => void }) {
  const { t } = useTranslation();
  const p = THEME_PACKS[i];
  // The looks appear one after another (each board is a big drawing) — never all in one frame.
  // Counted from the list itself (a fixed 10 left the last look — Draw & Guess — loading for ever).
  const shown = useReveal(PACK_LOOKS, true, 110, 3);
  const [playing, setPlaying] = useState(0);
  if (!p) return null;
  const key = packKey(p);
  const half = Math.floor((w - 8) / 2);
  const thumb = half - 24;
  const cel = packCelebration(p) as CelebrationKey;
  const one = (kind: StoreKind, k: string): StoreItem => ({ code: `${p.code}-${kind}`, kind, key: k, price: 0, salePrice: null, badge: null });
  type Box = { label: string; h: number; full?: boolean; item?: StoreItem; draw: () => React.ReactNode };
  const boxes: Box[] = [
    {
      label: t('store.kinds.celebration'),
      h: 300,
      full: true,
      item: one('celebration', cel),
      // A still picture until tapped (a celebration playing inside the scrolling list made it stutter).
      draw: () =>
        !isCelebration(cel) ? null : playing ? (
          <MovingPoster key={playing} kind={cel} width={w - 16} height={300} />
        ) : (
          <Pressable onPress={withTap(() => setPlaying(Date.now()))} style={{ width: w - 16, height: 300, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <SnapSvg id={`cel-big-${cel}`} w={w - 16} h={300} render={(ref) => <CelebrationPoster kind={cel} width={w - 16} height={300} svgRef={ref} />} />
            <View style={styles.playBig}>
              <Ionicons name="play" size={26} color="#3B1D00" />
            </View>
          </Pressable>
        ),
    },
    { label: t('store.kinds.theme'), h: 96, item: one('theme', key), draw: () => <ItemArt it={one('theme', key)} w={thumb} /> },
    { label: t('store.kinds.frame'), h: 96, item: one('frame', packFrameCode(i)), draw: () => <FrameArt code={packFrameCode(i)} size={84} /> },
    { label: t('store.kinds.badge'), h: 96, item: one('badge', packBadgeCode(i)), draw: () => <View style={{ width: half - 8, height: 96, alignItems: 'center', justifyContent: 'center' }}><NameBadge code={packBadgeCode(i)} size="md" center /></View> },
    { label: t('store.kinds.ticket'), h: 124, full: true, item: one('ticket', key), draw: () => <TicketArt k={key} w={w - 16} h={96} scale={1.25} /> },
    { label: t('store.kinds.showBack'), h: 96, item: one('showBack', key), draw: () => <CardBack kind={key} width={62} /> },
    { label: t('store.kinds.spyCard'), h: 112, item: one('spyCard', key), draw: () => <SpyCard kind={key} width={80} word="MANGO" /> },
    { label: t('store.kinds.rush'), h: thumb, draw: () => <RushDeckThumb index={PACK_RUSH_FROM + i} size={thumb} /> },
    { label: t('store.kinds.ludo'), h: thumb, draw: () => <SnapSvg id={`ludo-pk-${i}-${thumb}`} w={thumb} h={thumb} render={(ref) => <LudoLookThumb index={PACK_LUDO_FROM + i} size={thumb} svgRef={ref} />} /> },
    { label: t('store.kinds.biz'), h: thumb, draw: () => <Image source={PACK_BOARD_IMAGES[i]["biz"]} style={{ width: thumb, height: thumb, borderRadius: 8 }} fadeDuration={0} /> },
    { label: t('store.kinds.draw'), h: thumb, draw: () => <Image source={PACK_BOARD_IMAGES[i]["draw"]} style={{ width: thumb, height: thumb, borderRadius: 8 }} fadeDuration={0} /> },
  ];
  if (__DEV__ && boxes.length !== PACK_LOOKS) console.warn(`PACK_LOOKS is ${PACK_LOOKS} but the pack lists ${boxes.length}`);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, width: w }}>
      {boxes.map((b, n) => {
        const on = !!b.item && isOn(b.item);
        return (
          <View key={n} style={[styles.packBox, { width: b.full ? w : half }]} renderToHardwareTextureAndroid={!(n === 0 && playing)} shouldRasterizeIOS={!(n === 0 && playing)}>
            {/* Fixed size from the start, so nothing jumps when the drawing arrives. */}
            <View style={{ alignItems: 'center', justifyContent: 'center', height: b.h }}>{n < shown ? b.draw() : <ActivityIndicator color="#F5B700" />}</View>
            <T style={styles.kitLabel} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
              {b.label.toUpperCase()}
            </T>
            {b.item && canUse ? (
              <Pressable onPress={withTap(() => onUse(b.item!))} style={[styles.useOne, on && styles.useOneOn]} accessibilityRole="button">
                <Ionicons name={on ? 'checkmark-circle' : 'sparkles'} size={13} color={on ? '#fff' : '#3B1D00'} />
                <T style={[styles.useOneText, on && { color: '#fff' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {on ? t('store.inUse') : t('store.use')}
                </T>
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** A profile ring around my own photo. */
/** A name badge as it shows in the game: my photo, my name and the badge pill under it. */
function BadgeArt({ code, w, h, big = false }: { code: string; w: number; h: number; big?: boolean }) {
  const me = useMe();
  const { colors } = useThemeColors();
  const key = splitAvatarKey(me.data?.avatarKey);
  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center', gap: big ? 8 : 5 }}>
      <Avatar avatarKey={key.frame ? `${key.avatar}|${key.frame}` : key.avatar} size={big ? 64 : 40} />
      <T numberOfLines={1} style={{ fontFamily: fonts.semibold, fontSize: big ? 16 : 12, color: big ? '#FFFFFF' : colors.text, textAlign: 'center', maxWidth: w - 8 }}>
        {me.data?.displayName ?? ''}
      </T>
      <NameBadge code={code} size={big ? 'md' : 'sm'} center />
    </View>
  );
}

function FrameArt({ code, size }: { code: string; size: number }) {
  const me = useMe();
  return <Avatar avatarKey={`${splitAvatarKey(me.data?.avatarKey).avatar}|${code}`} size={size} />;
}

/** A real Housie ticket: 3 rows × 9 columns, 5 numbers a row, columns 1–9 … 80–90 (two numbers struck). */
const SAMPLE_TICKET = [
  [4, 0, 23, 0, 45, 0, 61, 0, 82],
  [0, 12, 0, 37, 0, 58, 0, 74, 88],
  [9, 0, 28, 0, 49, 0, 66, 79, 0],
];
const SAMPLE_STRUCK = new Set([23, 58, 79]);
function TicketArt({ k, w, h }: { k: string; w: number; h: number; scale?: number }) {
  const ts = isTicketSet(k) ? TICKET_SETS[k] : null;
  if (!ts) return null;
  const frame = Math.max(2, w * 0.018);
  const gap = Math.max(1, w * 0.008);
  const c = Math.floor((w - frame * 4 - gap * 8) / 9);
  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
      <LinearGradient colors={ts.theme.frame} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: frame, borderRadius: frame * 2.5 }}>
        <View style={{ backgroundColor: ts.theme.paper, borderRadius: frame * 1.8, padding: frame, gap }}>
          {SAMPLE_TICKET.map((row, r) => (
            <Row key={r} gap={gap}>
              {row.map((n, i) => (
                <View key={i} style={[styles.cell, { width: c, height: c, borderRadius: c / 2 }, n ? { backgroundColor: ts.theme.cell, borderColor: ts.theme.cellBorder } : { backgroundColor: ts.theme.blankCell, borderColor: 'transparent' }]}>
                  {n ? (
                    <T style={[styles.cellNum, { color: ts.theme.ink, fontSize: c * 0.46, lineHeight: c * 0.62 }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {n}
                    </T>
                  ) : null}
                  {SAMPLE_STRUCK.has(n) ? (
                    <View style={StyleSheet.absoluteFill}>
                      <StrikeMark kind={ts.mark} colors={ts.markColors} />
                    </View>
                  ) : null}
                </View>
              ))}
            </Row>
          ))}
        </View>
      </LinearGradient>
    </View>
  );
}

/** Full-size look at one item; celebrations play over a winner card (Replay plays again). */
/** The button of a previewed theme / pack in that theme's own Create gradient (owner, 2027-01-01). */
function buttonLookOf(it: StoreItem | null): ButtonLook | undefined {
  if (!it) return undefined;
  const code = it.kind === 'bundle' ? it.code : it.pack;
  const key = it.kind === 'theme' ? it.key : code ? STORE_ITEMS.find((x) => x.code === code && x.kind === 'bundle')?.key : undefined;
  if (!key) return undefined;
  const th = (APP_THEMES as Record<string, AppTheme | undefined>)[it.kind === 'theme' ? key : `pk_${key}`];
  if (!th) return undefined;
  return {
    stops: th.createStops ?? th.createCard,
    edge: th.edge ?? [mixHex(th.primaryLight, '#FFFFFF', 0.4), th.createCard[1], th.primaryLight, th.createCard[0]],
    ink: th.createInk ?? '#FFFFFF',
  };
}

function PreviewModal({ it, buyIt, name, price, inUse, canUse, onUse, onClose, isOn, onUseOne, onNeedAurex }: { it: StoreItem | null; buyIt?: StoreItem | null; name: string; price: string; inUse: boolean; canUse: boolean; onUse: () => void; onClose: () => void; isOn: (it: StoreItem) => boolean; onUseOne: (it: StoreItem) => void; onNeedAurex: () => void }) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const [play, setPlay] = useState(0);
  const [drawn, setDrawn] = useState(false);
  const me = useMe();
  // The real winner card with this celebration and its sound, after this window has closed (two pop-ups at
  // once: Android dropped the winner card, so nothing played — owner, 2027-01-01).
  const playReal = (k: string) => {
    warmCelebrationSound(k as CelebrationKey);
    onClose();
    setTimeout(() => useWinnerStore.getState().previewWin(k, { userId: me.data?.id ?? 'me', name: me.data?.displayName ?? '', avatarKey: me.data?.avatarKey ?? '', ticketSerial: 1, numbers: [] }), 420);
  };
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    setPlay(Date.now());
    setDrawn(false);
    if (!it) return;
    // Quick native fade (the Modal's own fade was slow on Android), then draw the big picture.
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    const id = setTimeout(() => setDrawn(true), 40);
    return () => clearTimeout(id);
  }, [it, fade]);
  const big = Math.min(width - 56, 420);
  const personal = !!it && PERSONAL.includes(it.kind);

  const body = () => {
    // Same size as the finished drawing from the first frame (it used to open small and jump big).
    if (!it || !drawn)
      return (
        <View style={{ width: big, height: it ? previewHeight(it.kind, big, height) : 200, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color="#F5B700" />
        </View>
      );
    switch (it.kind) {
      case 'pass':
        return <PassInfo k={it.key} w={big} />;
      case 'bundle':
        return (
          <ScrollView style={{ height: previewHeight('bundle', big, height) }} showsVerticalScrollIndicator={false} removeClippedSubviews nestedScrollEnabled>
            <T variant="tiny" color="rgba(255,255,255,0.8)" center style={{ marginBottom: 8 }}>
              {t('store.packIncludes')}
            </T>
            <PackContents i={packOf(it.key)} w={big} play={play} canUse={canUse} isOn={isOn} onUse={onUseOne} />
          </ScrollView>
        );
      case 'celebration':
        if (!it.key) return <ClassicWin w={Math.min(big, 220)} h={Math.min(big, 220) * 1.15} />;
        return isCelebration(it.key) ? <WinnerMock kind={it.key} w={big} onPlay={() => playReal(it.key)} /> : null;
      case 'rush': {
        const d = Number(it.key);
        const cw = Math.min(70, big / 5.2);
        return (
          <View style={{ alignItems: 'center', gap: 12 }}>
            <Row style={{ justifyContent: 'center' }}>
              {/* the deck's own back in the middle (it carries the theme), two faces each side */}
              {[16 + 7, 32 + 3, -1, 48 + 12, 65].map((c, k) => (
                <View key={c} style={{ marginLeft: k ? -cw * 0.3 : 0, zIndex: c < 0 ? 2 : 0, elevation: c < 0 ? 6 : 0, transform: [{ rotate: `${(k - 2) * 7}deg` }, { translateY: c < 0 ? -6 : Math.abs(k - 2) * 5 }] }}>
                  {c < 0 ? <RushBack w={cw * 1.12} deck={d} /> : <RushCard card={c} w={cw} deck={d} />}
                </View>
              ))}
            </Row>
          </View>
        );
      }
      case 'ludo':
        return (
          <View style={{ alignItems: 'center', gap: 12 }}>
            <LudoLookThumb index={Number(it.key)} size={Math.min(big, 320)} />
            <KitRow label={t('store.pawns')}>
              <LudoKit look={Number(it.key)} size={28} />
            </KitRow>
          </View>
        );
      case 'biz':
        return hasBoardShot('biz', Number(it.key)) ? <BoardShot kind="biz" look={Number(it.key)} size={big} /> : <BizMapPreview id="world" size={big} lookNo={Number(it.key)} dice />;
      case 'draw':
        return hasBoardShot('draw', Number(it.key)) ? <BoardShot kind="draw" look={Number(it.key)} size={Math.min(big, 320)} /> : <DrawLookThumb index={Number(it.key)} size={Math.min(big, 320)} />;
      case 'theme':
        return (
          <View style={{ transform: [{ scale: 1.45 }], marginVertical: 26 }}>
            <ItemArt it={it} w={120} />
          </View>
        );
      case 'ticket':
        if (!it.key) return <View style={{ width: big }} pointerEvents="none"><TicketView cells={STORE_TICKET} marked={STORE_STRUCK} /></View>;
        return <TicketArt k={it.key} w={big} h={150} scale={2} />;
      case 'showBack':
        return <CardBack kind={it.key} width={150} />;
      case 'spyCard':
        return <SpyCard kind={it.key} width={190} word="MANGO" />;
      case 'frame':
        return (
          <View style={{ paddingVertical: 36 }}>
            <FrameArt code={it.key} size={150} />
          </View>
        );
      case 'badge':
        return <BadgeArt code={it.key} w={big} h={150} big />;
      default:
        return null;
    }
  };

  return (
    <Modal transparent visible={!!it} animationType="none" onRequestClose={onClose} statusBarTranslucent hardwareAccelerated>
      <Animated.View style={[styles.previewBack, { opacity: fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('common.close')} />
        <View style={{ maxHeight: height - 60, alignSelf: 'center' }}>
          <LinearGradient colors={[heroGradient[2], heroGradient[0]]} style={[styles.previewCard, { width: big + 28 }]}>
            <Row gap={8} style={{ marginBottom: 12 }}>
              <T variant="h3" color="#FDE68A" style={{ flex: 1 }} numberOfLines={1}>
                {name}
              </T>
              {/* Glass tool-style button (like the Draw & Guess undo button). */}
              <Pressable onPress={withTap(onClose)} hitSlop={8} accessibilityLabel={t('common.close')} style={({ pressed }) => [styles.closeBtn, pressed && { transform: [{ scale: 0.92 }], backgroundColor: 'rgba(255,255,255,0.24)' }]}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </Row>
            <ScrollView style={{ maxHeight: height - (it && !it.free && !canUse ? 380 : 220) }} contentContainerStyle={{ alignItems: 'center' }} showsVerticalScrollIndicator={false} nestedScrollEnabled bounces={false}>
              <View style={{ alignItems: 'center' }}>{body()}</View>
              {it?.kind === 'celebration' && it.key ? <Button title={t('store.playCelebration')} icon="play" variant="gold" shine onPress={() => playReal(it.key)} style={{ alignSelf: 'stretch', marginTop: 12 }} /> : null}
            </ScrollView>
            {/* Always at the bottom (owner, 2026-12-14): Use / In use, or what to do to get it. */}
            {personal && canUse ? (
              <View style={{ marginTop: 14 }}>
                <Button title={inUse ? t('store.inUse') : it?.kind === 'bundle' ? t('store.applyPack') : t('store.use')} icon={inUse ? 'checkmark-circle' : 'sparkles'} variant="gold" look={buttonLookOf(it)} onPress={onUse} />
              </View>
            ) : !personal && canUse ? (
              <T variant="tiny" color="rgba(255,255,255,0.75)" center style={{ marginTop: 12 }}>
                {t('store.pickWhenCreating')}
              </T>
            ) : null}
            {it && !it.free && !canUse ? (
              <View style={{ marginTop: 12 }}>
                {it.pack ? (
                  <T variant="tiny" color="rgba(255,255,255,0.8)" center style={{ marginBottom: 8 }}>
                    {t('store.inPack', { name })}
                  </T>
                ) : null}
                <BuyPanel it={buyIt ?? it} name={name} onNeedAurex={onNeedAurex} />
              </View>
            ) : null}
          </LinearGradient>
        </View>
      </Animated.View>
    </Modal>
  );
}

/** How tall each preview is once drawn (the loading box uses it, so the window never changes size). */
function previewHeight(kind: StoreKind, big: number, screenH: number): number {
  switch (kind) {
    case 'pass':
      return 170;
    case 'bundle':
      return Math.max(240, Math.min(420, Math.round(screenH * 0.42)));
    case 'celebration':
      return 300;
    case 'rush':
      return 250;
    case 'ludo':
      return Math.min(big, 320) + 82;
    case 'biz':
      return big;
    case 'draw':
      return Math.min(big, 320);
    case 'theme':
      return 150;
    case 'ticket':
      return 150;
    case 'showBack':
      return 217;
    case 'spyCard':
      return 238;
    case 'frame':
      return 222;
    case 'badge':
      return 150;
    default:
      return 200;
  }
}

function KitRow({ label, children, style }: { label: string; children: React.ReactNode; style?: object }) {
  return (
    <View style={[styles.kit, style]}>
      <T style={styles.kitLabel} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
        {label.toUpperCase()}
      </T>
      <Row gap={8} style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
        {children}
      </Row>
    </View>
  );
}

/** The celebration as a framed premium poster with a big gold Play button (it plays on the real winner card). */
function WinnerMock({ kind, w, onPlay }: { kind: CelebrationKey; w: number; onPlay: () => void }) {
  const { t } = useTranslation();
  const h = Math.round(w * 1.05);
  return (
    <LinearGradient colors={['#FFF6C8', '#F5B700', '#8A5A00', '#FFE27A', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 2.5 }}>
      <Pressable onPress={withTap(onPlay)} style={{ width: w - 5, height: h, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <CelebrationPoster kind={kind} width={w - 5} height={h} />
        <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['#FFF6C8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mockPlay}>
          <Ionicons name="play" size={30} color="#3B1D00" style={{ marginLeft: 4 }} />
        </LinearGradient>
        <View style={{ position: 'absolute', bottom: 14, left: 0, right: 0, alignItems: 'center' }} pointerEvents="none">
          <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mockPlate}>
            <View style={styles.mockInner}>
              <T style={styles.mockTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('winner.congrats')}
              </T>
              <T style={styles.mockSub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('store.tapToPlay')}
              </T>
            </View>
          </LinearGradient>
        </View>
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  balance: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.55)' },
  balanceText: { color: '#FDE68A', fontFamily: fonts.bold, fontSize: 14 },
  ownedPill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: '#16A34A', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2, marginTop: 2 },
  passIcon: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  passIconBig: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.6)' },
  passTitle: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 17, lineHeight: 23 },
  passRim: { borderRadius: 22, padding: 1.5 },
  passCard: { borderRadius: 20.5, padding: 14, gap: 12, overflow: 'hidden' },
  passGlow: { position: 'absolute', right: -50, top: -60, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(253,230,138,0.16)' },
  passPerks: { gap: 6, padding: 10, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.22)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.25)' },
  passBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#FDE68A', borderRadius: 999, paddingLeft: 12, paddingRight: 8, paddingVertical: 6 },
  passBtnText: { color: '#3B1D00', fontFamily: fonts.bold, fontSize: 13, includeFontPadding: false },
  ownedPillText: { color: '#FFFFFF', fontFamily: fonts.semibold, fontSize: 11 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 20, borderWidth: 1.5, borderColor: '#F5C542', overflow: 'hidden' },
  heroGlow: { position: 'absolute', left: -30, top: -50, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(253,230,138,0.14)' },
  tileGlow: { position: 'absolute', left: 0, right: 0, top: 0, height: '55%', backgroundColor: 'rgba(253,230,138,0.07)' },
  heroIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: '#FDE68A' },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#F5C542' },
  tabText: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  tabCount: { borderRadius: 999, paddingHorizontal: 6, minWidth: 20, alignItems: 'center' },
  tabCountText: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, rowGap: spacing.md },
  tileRow: { flexDirection: 'row', marginBottom: spacing.md },
  ring: { borderRadius: 16, padding: 1.5 },
  card: { borderRadius: 14.5, overflow: 'hidden' },
  art: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  foot: { paddingHorizontal: 8, paddingTop: 6, paddingBottom: 8, gap: 5 },
  tileName: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, textAlign: 'center', alignSelf: 'stretch' },
  state: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, maxWidth: '100%' },
  stateText: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 15, includeFontPadding: false },
  moreBtn: { position: 'absolute', right: 16, bottom: 28, borderRadius: 24, elevation: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  moreFill: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  oneBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, height: 26, marginTop: 2 },
  badge: { position: 'absolute', left: 6, top: 6, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 },
  badgeText: { fontFamily: fonts.bold, fontSize: 9, lineHeight: 13, color: '#fff', letterSpacing: 0.6 },
  tick: { position: 'absolute', right: 6, bottom: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFFFFF' },
  pricePill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FDE68A', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  priceText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, color: '#3B1D00' },
  miniCard: { flex: 1, height: 26, borderRadius: 6 },
  miniBar: { marginHorizontal: 6, height: 12, borderRadius: 4 },
  cell: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cellNum: { fontFamily: fonts.bold },
  later: { borderWidth: 1.5, borderRadius: 14, padding: spacing.sm, alignItems: 'center', gap: 2, minHeight: 74, justifyContent: 'center' },
  laterN: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: '#B87400' },
  previewBack: { flex: 1, backgroundColor: 'rgba(10,4,24,0.85)', alignItems: 'center', justifyContent: 'center', padding: 14 },
  previewCard: { borderRadius: 20, padding: 14, borderWidth: 1.5, borderColor: '#F5C542', minWidth: 280 },
  kit: { alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 14, alignSelf: 'stretch' },
  packGlow: { position: 'absolute', width: 120, height: 120, borderRadius: 60, opacity: 0.22 },
  packCount: { position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#FDE68A', borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 },
  packCountText: { fontFamily: fonts.bold, fontSize: 9.5, lineHeight: 13, color: '#3B1D00' },
  packBox: { alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 8 },
  closeBtn: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)' },
  playBig: { position: 'absolute', width: 56, height: 56, borderRadius: 28, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  useOne: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FDE68A', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  useOneOn: { backgroundColor: '#16A34A' },
  useOneText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 15, color: '#3B1D00' },
  kitLabel: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 14, letterSpacing: 1.2, color: '#FDE68A' },
  mockPlate: { borderRadius: 16, padding: 2.5, minWidth: '70%' },
  mockPlay: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFF6C8', shadowColor: '#F5B700', shadowOpacity: 0.8, shadowRadius: 16, elevation: 10 },
  mockInner: { borderRadius: 14, backgroundColor: 'rgba(26,10,48,0.92)', paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center' },
  mockTitle: { fontFamily: 'LuckiestGuy_400Regular', fontSize: 22, lineHeight: 28, color: '#FFD43B', letterSpacing: 1.5 },
  mockSub: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: '#FDE68A' },
});

/** Passes: All-in-one (every look while it lasts) and No ads. */
const PASS_LOOK: Record<string, { colors: [string, string, string]; icon: React.ComponentProps<typeof Ionicons>['name'] }> = {
  all: { colors: ['#4C1D95', '#7C3AED', '#F59E0B'], icon: 'sparkles' },
  noads: { colors: ['#064E3B', '#059669', '#34D399'], icon: 'ban' },
  auto: { colors: ['#7C2D12', '#EA580C', '#FBBF24'], icon: 'flash' },
};

function PassArt({ k, w, h }: { k: string; w: number; h: number }) {
  const { t } = useTranslation();
  const p = PASS_LOOK[k] ?? PASS_LOOK.all;
  return (
    <LinearGradient colors={p.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <LinearGradient colors={GOLD} style={styles.passIcon}>
        <Ionicons name={p.icon} size={30} color="#3B1D00" />
      </LinearGradient>
      <T style={styles.passTitle} center numberOfLines={2}>
        {t(`store.pass.${k}`)}
      </T>
      <T variant="tiny" color="rgba(255,255,255,0.85)" center numberOfLines={2} style={{ paddingHorizontal: 10 }}>
        {t(`store.passShort.${k}`)}
      </T>
    </LinearGradient>
  );
}

/** A pass in the Store list: one full-width card (owner, 2026-12-14: the small tile was cut off). */
function PassCard({ it, name, price, tag, onPress }: { it: StoreItem; name: string; price: string; tag: string | null; onPress: (it: StoreItem) => void }) {
  const { t } = useTranslation();
  const p = PASS_LOOK[it.key] ?? PASS_LOOK.all;
  const perks = (t(`store.passPerks.${it.key}`, { returnObjects: true }) as unknown as string[]) ?? [];
  return (
    <Pressable onPress={withTap(() => onPress(it))} style={({ pressed }) => [{ width: '100%', marginBottom: spacing.sm }, pressed && { transform: [{ scale: 0.985 }] }]} accessibilityRole="button">
      <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.passRim}>
        <LinearGradient colors={p.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.passCard}>
          <View style={styles.passGlow} />
          <Row gap={12} style={{ alignItems: 'center' }}>
            <LinearGradient colors={GOLD} style={styles.passIcon}>
              <Ionicons name={p.icon} size={28} color="#3B1D00" />
            </LinearGradient>
            <View style={{ flex: 1, gap: 2 }}>
              <T style={styles.passTitle} numberOfLines={1}>
                {name}
              </T>
              <T variant="tiny" color="rgba(255,255,255,0.88)" numberOfLines={2}>
                {t(`store.passShort.${it.key}`)}
              </T>
            </View>
          </Row>
          <View style={styles.passPerks}>
            {(Array.isArray(perks) ? perks : []).slice(0, 3).map((l, i) => (
              <Row key={i} gap={6} style={{ alignItems: 'flex-start' }}>
                <Ionicons name="checkmark-circle" size={15} color="#FDE68A" style={{ marginTop: 1 }} />
                <T variant="tiny" color="#FFFFFF" style={{ flex: 1 }} numberOfLines={2}>
                  {l}
                </T>
              </Row>
            ))}
          </View>
          <Row gap={8} style={{ alignItems: 'center' }}>
            {tag ? (
              <View style={[styles.ownedPill, { marginTop: 0 }]}>
                <Ionicons name="checkmark-circle" size={12} color="#fff" />
                <T style={styles.ownedPillText}>{tag}</T>
              </View>
            ) : (
              <Row gap={6} style={{ alignItems: 'center' }}>
                <T variant="tiny" color="rgba(255,255,255,0.8)">
                  {t('store.from')}
                </T>
                <View style={[styles.pricePill, { paddingVertical: 3, paddingHorizontal: 10 }]}>
                  <AurexIcon size={14} />
                  <T style={[styles.priceText, { fontSize: 14 }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {price}
                  </T>
                </View>
              </Row>
            )}
            <View style={{ flex: 1 }} />
            <View style={styles.passBtn}>
              <T style={styles.passBtnText}>{t(tag ? 'store.addTime' : 'store.choose')}</T>
              <Ionicons name="chevron-forward" size={15} color="#3B1D00" />
            </View>
          </Row>
        </LinearGradient>
      </LinearGradient>
    </Pressable>
  );
}

function PassInfo({ k, w }: { k: string; w: number }) {
  const { t } = useTranslation();
  const p = PASS_LOOK[k] ?? PASS_LOOK.all;
  const lines = t(`store.passPerks.${k}`, { returnObjects: true }) as unknown as string[];
  return (
    <View style={{ width: w, gap: 10 }}>
      <Row gap={12}>
        <LinearGradient colors={p.colors} style={styles.passIconBig}>
          <Ionicons name={p.icon} size={30} color="#FDE68A" />
        </LinearGradient>
        <T variant="small" color="rgba(255,255,255,0.9)" style={{ flex: 1 }}>
          {t(`store.passShort.${k}`)}
        </T>
      </Row>
      {(Array.isArray(lines) ? lines : []).map((l, i) => (
        <Row key={i} gap={8}>
          <Ionicons name="checkmark-circle" size={18} color="#FDE68A" />
          <T variant="small" color="#FFFFFF" style={{ flex: 1 }}>
            {l}
          </T>
        </Row>
      ))}
    </View>
  );
}
