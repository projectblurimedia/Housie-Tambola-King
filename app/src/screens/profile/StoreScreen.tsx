import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Row, Screen, T } from '@/components/ui';
import { StrikeMark } from '@/components/StrikeMark';
import { Celebration, CelebrationIcon, isCelebration, type CelebrationKey } from '@/components/Celebration';
import { CardBack, SpyCard } from '@/components/PremiumCards';
import { ChammaLookThumb } from '@/screens/party/parts/ChammaThumb';
import { BOARD_DESIGNS, designTile } from '@/screens/party/parts/snakesThemes';
import { storeService, type StoreItem } from '@/services/storeService';
import { STORE_KINDS, type StoreKind } from '@/data/storeCatalog';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useMe } from '@/hooks/useMe';
import { useSettingsStore } from '@/state/settingsStore';
import { showToast } from '@/state/toastStore';
import { withTap } from '@/services/sounds';
import { APP_THEMES, fonts, spacing, useThemeColors, type AppThemeKey } from '@/theme';
import { TICKET_SETS, isTicketSet } from '@/theme/premiumTickets';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import type { ScreenProps } from '@/navigation/types';

const SECTION_ICON: Record<StoreKind, React.ComponentProps<typeof Ionicons>['name']> = {
  theme: 'color-palette',
  ticket: 'grid',
  celebration: 'sparkles',
  snakes: 'git-network',
  chamma: 'apps',
  showBack: 'albums',
  spyCard: 'eye',
};
const GOLD: [string, string, string] = ['#FFF1A8', '#F5B700', '#B87400'];

/**
 * Profile → Store: every premium look, drawn as it looks in the game, with the price the admin
 * set. Nothing is sold yet ("Coming soon"); admin accounts can use every item (preview).
 */
export function StoreScreen(_: ScreenProps<'Store'>) {
  const { t, i18n } = useTranslation();
  const { colors } = useThemeColors();
  const admin = useIsAdmin();
  const me = useMe();
  const { width } = useWindowDimensions();
  const tileW = Math.floor((width - spacing.lg * 2 - spacing.sm * 2) / 3);
  const store = useQuery({ queryKey: ['store'], queryFn: storeService.list, placeholderData: storeService.defaults() });
  const data = store.data ?? storeService.defaults();
  const [preview, setPreview] = useState<{ kind: CelebrationKey; n: number } | null>(null);
  const settings = useSettingsStore();

  const byKind = useMemo(() => {
    const m = new Map<StoreKind, StoreItem[]>();
    for (const it of data.items) m.set(it.kind, [...(m.get(it.kind) ?? []), it]);
    return m;
  }, [data.items]);

  const inUse = (it: StoreItem) =>
    (it.kind === 'theme' && settings.appTheme === it.key) ||
    (it.kind === 'ticket' && settings.ticketSet === it.key) ||
    (it.kind === 'celebration' && settings.celebration === it.key) ||
    (it.kind === 'showBack' && settings.showBack === it.key) ||
    (it.kind === 'spyCard' && settings.spyCard === it.key);

  const onPress = (it: StoreItem) => {
    if (it.kind === 'celebration' && isCelebration(it.key)) setPreview({ kind: it.key, n: Date.now() });
    if (!admin) {
      if (it.kind !== 'celebration') showToast({ variant: 'info', title: t('store.comingSoonToast') });
      return;
    }
    const on = inUse(it);
    switch (it.kind) {
      case 'theme':
        settings.set({ appTheme: on ? 'velvet' : (it.key as AppThemeKey) });
        break;
      case 'ticket':
        settings.set({ ticketSet: on ? null : it.key });
        break;
      case 'celebration':
        settings.set({ celebration: on ? null : it.key });
        break;
      case 'showBack':
        settings.set({ showBack: on ? null : it.key });
        break;
      case 'spyCard':
        settings.set({ spyCard: on ? null : it.key });
        break;
      default:
        showToast({ variant: 'info', title: t('store.pickWhenCreating') });
    }
  };

  return (
    <Screen scroll title={t('store.title')}>
      <LinearGradient colors={['#1A1033', '#3B1D6E', '#7A4A00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons name="diamond" size={24} color="#3B1D00" />
        </View>
        <View style={{ flex: 1 }}>
          <T style={styles.heroTitle}>{t('store.heroTitle')}</T>
          <T variant="tiny" color="rgba(255,255,255,0.85)">
            {admin ? t('store.adminNote') : t('store.comingSoonNote')}
          </T>
        </View>
      </LinearGradient>
      {!admin && me.data ? (
        <T variant="tiny" muted center style={{ marginTop: 6 }}>
          {t('store.notAdmin', { phone: me.data.phone ? `+${me.data.phone}` : me.data.displayName })}
        </T>
      ) : null}

      {STORE_KINDS.map((kind) => {
        const list = byKind.get(kind) ?? [];
        if (!list.length) return null;
        return (
          <View key={kind} style={{ marginTop: spacing.lg }}>
            <Row gap={8} style={{ marginBottom: spacing.sm }}>
              <LinearGradient colors={GOLD} style={styles.secIcon}>
                <Ionicons name={SECTION_ICON[kind]} size={14} color="#3B1D00" />
              </LinearGradient>
              <T variant="h3" style={{ flex: 1 }}>
                {t(`store.kinds.${kind}`)}
              </T>
              <T variant="tiny" muted>
                {list.length}
              </T>
            </Row>
            <View style={styles.grid}>
              {list.map((it) => {
                const on = admin && inUse(it);
                return (
                  <Pressable key={it.code} onPress={withTap(() => onPress(it))} style={({ pressed }) => [{ width: tileW }, pressed && { transform: [{ scale: 0.97 }] }]}>
                    <LinearGradient colors={on ? GOLD : [colors.border, colors.border]} style={styles.ring}>
                      <View style={[styles.art, { backgroundColor: colors.surface }]}>
                        <ItemArt it={it} w={tileW - 8} />
                      </View>
                      {it.badge ? (
                        <View style={[styles.badge, { backgroundColor: it.badge === 'sale' ? '#DC2626' : it.badge === 'hot' ? '#EA580C' : '#16A34A' }]}>
                          <T style={styles.badgeText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                            {t(`store.badge.${it.badge}`)}
                          </T>
                        </View>
                      ) : null}
                      {on ? (
                        <View style={styles.tick}>
                          <Ionicons name="checkmark" size={12} color="#fff" />
                        </View>
                      ) : null}
                    </LinearGradient>
                    <T variant="tiny" style={{ fontFamily: fonts.semibold, marginTop: 4 }} numberOfLines={1}>
                      {(i18n.language === 'te' ? it.nameTe : it.name) || itemName(t, it)}
                    </T>
                    <Row gap={4}>
                      {it.salePrice != null ? (
                        <T variant="tiny" muted style={{ textDecorationLine: 'line-through' }}>
                          ₹{it.price}
                        </T>
                      ) : null}
                      <View style={styles.pricePill}>
                        <T style={styles.priceText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                          {(it.salePrice ?? it.price) === 0 ? t('store.free') : `₹${it.salePrice ?? it.price}`}
                        </T>
                      </View>
                    </Row>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}

      {Object.keys(data.comingSoon).length ? (
        <View style={{ marginTop: spacing.lg }}>
          <T variant="h3" style={{ marginBottom: spacing.sm }}>
            {t('store.later')}
          </T>
          <View style={styles.grid}>
            {Object.entries(data.comingSoon).map(([k, n]) => (
              <View key={k} style={[styles.later, { width: tileW, borderColor: colors.border }]}>
                <T style={styles.laterN}>{n}</T>
                <T variant="tiny" center numberOfLines={2}>
                  {t(`store.laterKinds.${k}`, { defaultValue: k })}
                </T>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <Modal transparent visible={!!preview} animationType="fade" onRequestClose={() => setPreview(null)} statusBarTranslucent>
        <Pressable style={styles.previewBack} onPress={() => setPreview(null)}>
          {preview ? (
            <>
              <T style={styles.previewTitle}>{t('winner.congrats')}</T>
              <T style={styles.previewName}>{t('premium.celebrations.' + preview.kind)}</T>
              <Celebration kind={preview.kind} playKey={preview.n} />
            </>
          ) : null}
        </Pressable>
      </Modal>
    </Screen>
  );
}

function itemName(t: (k: string) => string, it: StoreItem): string {
  switch (it.kind) {
    case 'theme':
      return t(`appTheme.${it.key}`);
    case 'ticket':
      return t(`premium.tickets.${it.key}`);
    case 'celebration':
      return t(`premium.celebrations.${it.key}`);
    case 'snakes':
      return t(`party.snakes.designs.${BOARD_DESIGNS[Number(it.key)]?.key}`);
    case 'chamma':
      return t(`party.chamma.looks.${CHAMMA_KEYS[Number(it.key)]}`);
    case 'showBack':
      return t(`premium.showBacks.${it.key}`);
    case 'spyCard':
      return t(`premium.spyCards.${it.key}`);
  }
}
const CHAMMA_KEYS = ['walnut', 'whiteMarble', 'rosewood', 'slate', 'velvet', 'brass', 'jade', 'kolam', 'ivory', 'sandstone', 'neon'];

/** The item drawn the way it looks in the app. */
const ItemArt = React.memo(function ItemArt({ it, w }: { it: StoreItem; w: number }) {
  const h = 96;
  switch (it.kind) {
    case 'theme': {
      const th = APP_THEMES[it.key as AppThemeKey];
      if (!th) return null;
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
    case 'ticket': {
      const ts = isTicketSet(it.key) ? TICKET_SETS[it.key] : null;
      if (!ts) return null;
      return (
        <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
          <LinearGradient colors={ts.theme.frame} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 4, borderRadius: 10 }}>
            <View style={{ backgroundColor: ts.theme.paper, borderRadius: 7, padding: 4, gap: 3 }}>
              {[[7, 0, 31, 47], [0, 18, 0, 65], [9, 0, 52, 0]].map((row, r) => (
                <Row key={r} gap={3}>
                  {row.map((n, i) => (
                    <View key={i} style={[styles.cell, n ? { backgroundColor: ts.theme.cell, borderColor: ts.theme.cellBorder } : { backgroundColor: ts.theme.blankCell, borderColor: 'transparent' }]}>
                      {n ? (
                        <T style={[styles.cellNum, { color: ts.theme.ink }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                          {n}
                        </T>
                      ) : null}
                      {n === 31 || n === 65 ? (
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
    case 'celebration':
      return (
        <LinearGradient colors={['#1A1033', '#3B1D6E']} style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
          {isCelebration(it.key) ? <CelebrationIcon kind={it.key} size={46} /> : null}
          <Ionicons name="play-circle" size={16} color="#FDE68A" style={{ position: 'absolute', right: 6, bottom: 6 }} />
        </LinearGradient>
      );
    case 'snakes': {
      const d = BOARD_DESIGNS[Number(it.key)];
      if (!d) return null;
      const s = Math.min(w, h) - 10;
      return (
        <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: s, height: s, padding: 3, borderRadius: 8, backgroundColor: d.frame, borderWidth: 2, borderColor: d.edge, flexDirection: 'row', flexWrap: 'wrap' }}>
            {Array.from({ length: 25 }, (_, i) => (
              <View key={i} style={{ width: (s - 10) / 5, height: (s - 10) / 5, backgroundColor: designTile(d, 76 + i) }} />
            ))}
            <View style={styles.boardIcon}>
              <T style={{ fontSize: 18, lineHeight: 24 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {d.icons[0]}
              </T>
            </View>
          </View>
        </View>
      );
    }
    case 'chamma':
      return (
        <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
          <ChammaLookThumb index={Number(it.key)} size={84} />
        </View>
      );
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
  }
});

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 18, borderWidth: 1.5, borderColor: '#F5C542' },
  heroIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: '#FDE68A' },
  secIcon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  ring: { borderRadius: 14, padding: 2 },
  art: { borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', height: 96 },
  badge: { position: 'absolute', left: 6, top: 6, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 },
  badgeText: { fontFamily: fonts.bold, fontSize: 9, lineHeight: 13, color: '#fff', letterSpacing: 0.6 },
  tick: { position: 'absolute', right: 4, top: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFFFFF' },
  pricePill: { backgroundColor: '#FDE68A', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  priceText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, color: '#3B1D00' },
  miniCard: { flex: 1, height: 26, borderRadius: 6 },
  miniBar: { marginHorizontal: 6, height: 12, borderRadius: 4 },
  cell: { width: 17, height: 17, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cellNum: { fontFamily: fonts.bold, fontSize: 8, lineHeight: 11 },
  boardIcon: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  later: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 14, padding: spacing.sm, alignItems: 'center', gap: 2, minHeight: 74, justifyContent: 'center' },
  laterN: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: '#B87400' },
  previewBack: { flex: 1, backgroundColor: 'rgba(10,4,24,0.82)', alignItems: 'center', justifyContent: 'center' },
  previewTitle: { fontFamily: 'LuckiestGuy_400Regular', fontSize: 34, color: '#FFD43B', letterSpacing: 2, textShadowColor: 'rgba(255,196,0,0.75)', textShadowRadius: 14 },
  previewName: { fontFamily: fonts.semibold, fontSize: 15, color: '#FDE68A', marginTop: 6 },
});
