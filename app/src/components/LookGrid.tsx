import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from './ui';
import { Deferred } from './Deferred';
import { currentAppTheme, mixHex } from '@/theme/colors';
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
  ultra: { icon: 'sparkles', disc: ['#F0ABFC', '#A855F7', '#4C1D95'], ink: '#F0ABFC', label: 'looks.ultra', edge: ['rgba(240,171,252,0.7)', 'rgba(253,230,138,0.45)'] },
};

const GOLD: [string, string, string] = ['#FFF1A8', '#F5B700', '#B87400'];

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
  | { kind: 'head'; key: string; si: number; tier: Tier; title?: string; count?: number; open: boolean }
  | { kind: 'row'; key: string; tier: Tier; items: K[] }
  | { kind: 'content'; key: string; node: React.ReactNode };

/** A section heading that opens / closes its looks (owner, 2026-12-25: Free / Premium / Ultra as dropdowns). */
function TierDrop({ tier, count, title, open, onPress }: { tier: Tier; count?: number; title?: string; open: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const s = TIER[tier];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.drop, pressed && { transform: [{ scale: 0.98 }] }]} accessibilityRole="button" accessibilityState={{ expanded: open }}>
      <LinearGradient colors={open ? [s.edge[0], s.edge[1]] : ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.05)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dropRing}>
        <LinearGradient colors={tileGrad()} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dropIn}>
          <LinearGradient colors={s.disc} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.disc}>
            <View style={styles.discShine} />
            <Ionicons name={s.icon} size={15} color="#FFFFFF" />
          </LinearGradient>
          <T style={[styles.headTitle, { color: s.ink, flex: 1 }]} numberOfLines={1}>
            {title ?? t(s.label)}
          </T>
          {count != null ? (
            <View style={[styles.count, { borderColor: s.edge[0] }]}>
              <T style={[styles.countText, { color: s.ink }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {count}
              </T>
            </View>
          ) : null}
          <View style={[styles.chev, { borderColor: s.edge[0] }, open && { backgroundColor: s.disc[1] }]}>
            <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={open ? '#FFFFFF' : s.ink} />
          </View>
        </LinearGradient>
      </LinearGradient>
    </Pressable>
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
  const { width } = useWindowDimensions();
  const gap = 10;
  const tw = Math.floor((width - spacing.lg * 2 - gap * (cols - 1)) / cols);
  const picH = Math.round(tw * picRatio);
  // which sections are open: at first the one holding the look in use (else the first one)
  const [open, setOpen] = useState<Set<number>>(() => {
    const has = (s: LookSection<K>) => s.items.length > 0 || !!s.content;
    let i = selected != null ? sections.findIndex((s) => s.items.includes(selected)) : -1;
    if (i < 0) i = sections.findIndex(has);
    return new Set(i >= 0 ? [i] : []);
  });
  const toggle = (si: number) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(si)) n.delete(si);
      else n.add(si);
      return n;
    });
  const rows = useMemo(() => {
    const out: Row<K>[] = [];
    sections.forEach((s, si) => {
      if (!s.items.length && !s.content) return;
      const isOpen = open.has(si);
      out.push({ kind: 'head', key: `h${si}`, si, tier: s.tier, title: s.title, count: s.content ? undefined : s.items.length, open: isOpen });
      if (!isOpen) return;
      if (s.content) out.push({ kind: 'content', key: `c${si}`, node: s.content });
      for (let i = 0; i < s.items.length; i += cols) out.push({ kind: 'row', key: `r${si}-${i}`, tier: s.tier, items: s.items.slice(i, i + cols) });
    });
    return out;
  }, [sections, cols, open]);
  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.key}
      extraData={extraData}
      renderItem={({ item }) =>
        item.kind === 'head' ? (
          <TierDrop tier={item.tier} count={item.count} title={item.title} open={item.open} onPress={() => toggle(item.si)} />
        ) : item.kind === 'content' ? (
          <View style={{ marginBottom: 10 }}>{item.node}</View>
        ) : (
          <View style={[styles.row, { gap }]}>{item.items.map((k) => <React.Fragment key={String(k)}>{renderTile(k, item.tier, tw, picH)}</React.Fragment>)}</View>
        )
      }
      ListHeaderComponent={header ?? undefined}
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
  head: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: spacing.md, marginBottom: 10 },
  drop: { marginTop: spacing.sm, marginBottom: 10 },
  dropRing: { borderRadius: 16, padding: 1.2 },
  dropIn: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 15, paddingHorizontal: 12, paddingVertical: 10, overflow: 'hidden' },
  chev: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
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
