import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from './ui';
import { Deferred } from './Deferred';
import { currentAppTheme, mixHex } from '@/theme/colors';
import { cardGradient } from './GlassSheen';
import { StoreLink } from './StoreLink';
import { THEME_PACKS } from '@/theme/themePacks';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

export type Tier = 'free' | 'premium' | 'ultra';

/** Ultra packs (admin / ultra-access only). */
const ULTRA_IDS = new Set<string>(THEME_PACKS.filter((p) => p.ultra != null).map((p) => p.id));
const ULTRA_IDX = new Set<number>(THEME_PACKS.map((p, i) => (p.ultra != null ? i : -1)).filter((i) => i >= 0));
/** pk_<id> / PK-<id> keys of an ultra pack. */
export const isUltraKey = (k: string | null | undefined) => {
  const m = /^(?:pk_|PK-)(.+)$/.exec(k ?? '');
  return !!m && ULTRA_IDS.has(m[1]);
};
export const isUltraPackIndex = (i: number) => ULTRA_IDX.has(i);

const TIER: Record<Tier, { icon: keyof typeof Ionicons.glyphMap; disc: [string, string, string]; ink: string; label: string; edge: [string, string] }> = {
  free: { icon: 'gift', disc: ['#6EE7B7', '#10B981', '#047857'], ink: '#6EE7B7', label: 'looks.free', edge: ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.08)'] },
  premium: { icon: 'diamond', disc: ['#FFF1A8', '#F5B700', '#B45309'], ink: '#FDE68A', label: 'looks.premium', edge: ['rgba(253,230,138,0.55)', 'rgba(180,116,0,0.25)'] },
  ultra: { icon: 'diamond', disc: ['#FFF1A8', '#F5B700', '#B45309'], ink: '#FDE68A', label: 'looks.ultra', edge: ['rgba(253,230,138,0.55)', 'rgba(180,116,0,0.25)'] },
};

const GOLD: [string, string, string] = ['#FFF1A8', '#F5B700', '#B87400'];
/** inner padding of an open section card */
export const SEG_PAD = 10;

/** The tile body: the theme's header colours, deep (one array per theme, reused). */
const gradCache = new Map<string, [string, string, string]>();
export function tileGrad(): [string, string, string] {
  const th = currentAppTheme();
  let g = gradCache.get(th.code);
  if (!g) {
    g = [mixHex(th.hero[2], '#000000', 0.25), mixHex(th.hero[1], '#000000', 0.3), mixHex(th.hero[0], '#000000', 0.35)];
    gradCache.set(th.code, g);
  }
  return g;
}

/** Section heading: glossy tier disc, name, count and a fading line. */
export function TierHeader({ tier, count, title }: { tier: Tier; count?: number; title?: string }) {
  const { t } = useTranslation();
  const s = TIER[tier];
  return (
    <View style={styles.head}>
      <LinearGradient colors={s.disc} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.disc}>
        <View style={styles.discShine} />
        <Ionicons name={s.icon} size={15} color="#FFFFFF" />
      </LinearGradient>
      <T style={[styles.headTitle, { color: s.ink }]} numberOfLines={1}>
        {title ?? t(s.label)}
      </T>
      {count != null ? (
        <View style={[styles.count, { borderColor: s.edge[0] }]}>
          <T style={[styles.countText, { color: s.ink }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {count}
          </T>
        </View>
      ) : null}
      <LinearGradient colors={[s.edge[0], 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.headLine} />
    </View>
  );
}

/** One look: picture, name, tier mark, gold ring + tick when in use. */
export const LookTile = React.memo(function LookTile({
  width,
  picH,
  tier,
  selected,
  name,
  onPress,
  busy,
  disabled,
  light,
  noName,
  noTierMark,
  children,
}: {
  width: number;
  picH: number;
  tier: Tier;
  selected: boolean;
  name: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  /** cheap picture (plain views): no need to wait for its turn */
  light?: boolean;
  /** the picture is the name (name badges) */
  noName?: boolean;
  /** the picture carries its own mark top-right (app themes show their symbol there) */
  noTierMark?: boolean;
  children: React.ReactNode;
}) {
  const s = TIER[tier];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={name}
      style={({ pressed }) => [{ width }, pressed && { transform: [{ scale: 0.96 }] }]}
    >
      <LinearGradient colors={selected ? GOLD : s.edge} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.ring, selected && styles.ringOn]}>
        <View style={styles.inner}>
          {/* plain native gradient (no SVG edge, no measuring): cheap even with 100 tiles */}
          <LinearGradient colors={tileGrad()} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={styles.tileGlow} />
          <View style={[styles.pic, { height: picH }]} renderToHardwareTextureAndroid shouldRasterizeIOS>
            {light ? children : (
              <Deferred w={width * 0.6} h={picH * 0.6}>
                {children}
              </Deferred>
            )}
          </View>
          {noName ? null : (
          <View style={styles.nameRow}>
            <T style={[styles.name, selected && { color: '#FDE68A', fontFamily: fonts.bold }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {name}
            </T>
          </View>
          )}
          {tier !== 'free' && !noTierMark ? (
            <LinearGradient colors={s.disc} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tierMark}>
              <Ionicons name={s.icon} size={9} color="#FFFFFF" />
            </LinearGradient>
          ) : null}
          {selected ? (
            <LinearGradient colors={GOLD} style={styles.tick}>
              <Ionicons name="checkmark" size={12} color="#3B1D00" />
            </LinearGradient>
          ) : null}
          {busy ? (
            <View style={styles.busy}>
              <ActivityIndicator color="#F5B700" />
            </View>
          ) : null}
        </View>
      </LinearGradient>
    </Pressable>
  );
});

export interface LookSection<K> {
  tier: Tier;
  items: K[];
  title?: string;
  /** a free-form block instead of tiles (Ticket style: shape + colours) */
  content?: React.ReactNode;
}

type Row<K> =
  | { kind: 'head'; key: string; sk: string; tier: Tier; title?: string; count?: number; open: boolean }
  | { kind: 'row'; key: string; tier: Tier; items: K[]; last: boolean }
  | { kind: 'content'; key: string; node: React.ReactNode; last: boolean };

/**
 * A section as a Profile-style dropdown (owner, 2026-12-25): one card in the theme gradient — glossy tier
 * icon, name and a line with the count, a round chevron that turns gold — and the looks open INSIDE the
 * same card (the rows below are drawn as the card's middle / bottom pieces).
 */
export function TierDrop({ tier, count, title, open, onPress }: { tier: Tier; count?: number; title?: string; open: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const s = TIER[tier];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      style={({ pressed }) => [styles.drop, open ? styles.dropOpen : null, pressed && { opacity: 0.88 }]}
    >
      <LinearGradient colors={cardGradient()} start={{ x: 1, y: 0.5 }} end={{ x: 0, y: 0.5 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(253,230,138,0.18)', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.dropHead}>
        <LinearGradient colors={[s.disc[0], s.disc[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dropIcon}>
          <View style={styles.dropGloss} pointerEvents="none" />
          <Ionicons name={s.icon} size={22} color="#fff" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T style={[styles.dropTitle, { color: open ? '#FDE68A' : '#FFFFFF' }]} numberOfLines={1}>
            {title ?? t(s.label)}
          </T>
          {count != null ? (
            <T variant="tiny" muted numberOfLines={1}>
              {t('looks.count', { count })}
            </T>
          ) : null}
        </View>
        <View style={[styles.chev, open && styles.chevOpen]}>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={open ? '#3B1D00' : 'rgba(255,255,255,0.7)'} />
        </View>
      </View>
      {open ? <LinearGradient colors={['rgba(253,230,138,0)', 'rgba(253,230,138,0.7)', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.dropLine} /> : null}
    </Pressable>
  );
}

/** A middle / bottom piece of an open section's card (same gradient and edge as its head). */
export function Seg({ last, children }: { last: boolean; children: React.ReactNode }) {
  return (
    <View style={[styles.seg, last && styles.segLast]}>
      <LinearGradient colors={cardGradient()} start={{ x: 1, y: 0.5 }} end={{ x: 0, y: 0.5 }} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

/**
 * The page of a look picker (owner, 2026-12-25: pickers lagged and hung on open): one virtualised
 * list — only the rows on screen are drawn — with Free / Premium / Ultra sections in an exact grid
 * (tile width from the page width, so rows never leave an empty column).
 */
export function LookGrid<K extends string | number>({
  sections,
  cols,
  picRatio,
  renderTile,
  header,
  footer,
  extraData,
  emptyStore,
  selected,
}: {
  sections: LookSection<K>[];
  cols: number;
  /** picture height = tile width × picRatio */
  picRatio: number;
  renderTile: (k: K, tier: Tier, width: number, picH: number) => React.ReactNode;
  header?: React.ReactElement | null;
  footer?: React.ReactElement | null;
  extraData?: unknown;
  /** No look of this kind owned yet (Store link says so). */
  emptyStore?: boolean;
  /** the look in use: its section starts open */
  selected?: K | null;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const gap = 10;
  const tw = Math.floor((width - spacing.lg * 2 - SEG_PAD * 2 - 2 - gap * (cols - 1)) / cols);
  const picH = Math.round(tw * picRatio);
  // owner, 2026-12-26: the look in use in its own card above the Free / Premium / Ultra dropdowns
  const ordered = sections;
  const selTier = selected != null ? sections.find((x) => x.items.includes(selected))?.tier : undefined;
  const bigW = Math.floor((width - spacing.lg * 2 - SEG_PAD * 2 - 2 - gap) / 2);
  const keyOf = (x: LookSection<K>) => x.tier + '|' + (x.title ?? '');
  // which sections are open (by tier, so moving the chosen one first keeps them open)
  const [open, setOpen] = useState<Set<string>>(() => {
    const first = (selected != null ? ordered.find((x) => x.items.includes(selected)) : undefined) ?? ordered.find((x) => x.items.length > 0 || !!x.content);
    return new Set(first ? [keyOf(first)] : []);
  });
  const toggle = (k: string) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const rows = useMemo(() => {
    const out: Row<K>[] = [];
    ordered.forEach((s, si) => {
      if (!s.items.length && !s.content) return;
      const sk = keyOf(s);
      const isOpen = open.has(sk);
      out.push({ kind: 'head', key: `h${sk}`, sk, tier: s.tier, title: s.title, count: s.content ? undefined : s.items.length, open: isOpen });
      if (!isOpen) return;
      if (s.content) out.push({ kind: 'content', key: `c${si}`, node: s.content, last: !s.items.length });
      for (let i = 0; i < s.items.length; i += cols) out.push({ kind: 'row', key: `r${sk}-${i}`, tier: s.tier, items: s.items.slice(i, i + cols), last: i + cols >= s.items.length });
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ordered, cols, open]);
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.key}
      extraData={extraData}
      renderItem={({ item }) =>
        item.kind === 'head' ? (
          <TierDrop tier={item.tier} count={item.count} title={item.title} open={item.open} onPress={() => toggle(item.sk)} />
        ) : item.kind === 'content' ? (
          <Seg last={item.last}>
            <View style={{ paddingBottom: 10 }}>{item.node}</View>
          </Seg>
        ) : (
          <Seg last={item.last}>
            <View style={[styles.row, { gap }]}>{item.items.map((k) => <React.Fragment key={String(k)}>{renderTile(k, item.tier, tw, picH)}</React.Fragment>)}</View>
          </Seg>
        )
      }
      ListHeaderComponent={
        <>
          {header}
          {selTier && selected != null ? (
            <View style={styles.useCard}>
              <LinearGradient colors={cardGradient()} start={{ x: 1, y: 0.5 }} end={{ x: 0, y: 0.5 }} style={StyleSheet.absoluteFill} />
              <LinearGradient colors={['rgba(253,230,138,0.18)', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
              <View style={styles.useHead}>
                <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.useIcon}>
                  <Ionicons name="checkmark" size={16} color="#3B1D00" />
                </LinearGradient>
                <T style={styles.useTitle}>{t('looks.inUse')}</T>
              </View>
              <View style={{ alignItems: 'center', paddingBottom: 12 }}>{renderTile(selected, selTier, bigW, Math.round(bigW * picRatio))}</View>
            </View>
          ) : null}
        </>
      }
      ListFooterComponent={
        <View style={{ gap: spacing.md, marginTop: spacing.md }}>
          {footer}
          <StoreLink empty={emptyStore} />
        </View>
      }
      contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}
      showsVerticalScrollIndicator={false}
      initialNumToRender={6}
      maxToRenderPerBatch={3}
      updateCellsBatchingPeriod={60}
      windowSize={7}
      removeClippedSubviews={Platform.OS === 'android'}
    />
  );
}

const styles = StyleSheet.create({
  useCard: { marginTop: spacing.md, borderRadius: 18, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.7)' },
  useHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10 },
  useIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFFFFF' },
  useTitle: { fontFamily: fonts.semibold, fontSize: 16, color: '#FDE68A' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: spacing.md, marginBottom: 10 },
  drop: { marginTop: spacing.md, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  dropOpen: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 },
  dropHead: { minHeight: 70, paddingHorizontal: 12, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 12 },
  dropIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  dropGloss: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%', backgroundColor: 'rgba(255,255,255,0.18)' },
  dropTitle: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21 },
  dropLine: { height: 1, marginHorizontal: 16 },
  chev: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  chevOpen: { backgroundColor: '#F5B700', borderColor: '#FFF1A8' },
  seg: { overflow: 'hidden', paddingHorizontal: SEG_PAD, paddingTop: 10, borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  segLast: { paddingBottom: 2, borderBottomWidth: 1, borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },
  disc: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' },
  discShine: { position: 'absolute', top: 1, left: 5, right: 5, height: 11, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.35)' },
  headTitle: { fontFamily: fonts.bold, fontSize: 15.5, letterSpacing: 0.6, textTransform: 'uppercase' },
  count: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1, backgroundColor: 'rgba(0,0,0,0.25)' },
  countText: { fontFamily: fonts.bold, fontSize: 11.5 },
  headLine: { flex: 1, height: 1.5, borderRadius: 1 },
  row: { flexDirection: 'row', marginBottom: 10 },
  ring: { borderRadius: 17, padding: 1.5 },
  ringOn: { padding: 2.5 },
  inner: { borderRadius: 15, overflow: 'hidden' },
  tileGlow: { position: 'absolute', left: 0, right: 0, top: 0, height: '55%', backgroundColor: 'rgba(253,230,138,0.07)' },
  pic: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  nameRow: { paddingHorizontal: 6, paddingTop: 2, paddingBottom: 8 },
  name: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 15, color: '#FFFFFF', textAlign: 'center' },
  tierMark: { position: 'absolute', left: 6, top: 6, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  tick: { position: 'absolute', right: 6, bottom: 6, width: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFFFFF' },
  busy: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
});
