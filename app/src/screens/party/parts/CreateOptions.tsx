import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { withTap } from '@/services/sounds';
import { fonts } from '@/theme';

type Icon = React.ComponentProps<typeof Ionicons>['name'];
type Grad = readonly [string, string, ...string[]];

/**
 * Create-game option cards for the party games on dark pages (owner, 2026-12-03: "not switches —
 * more attractive, advanced design"): glass cards in a two-column grid with a glossy icon.
 */
export function OptionGrid({ children, top }: { children: React.ReactNode; /** Cards keep their own height (a dropdown opening in one does not stretch the other). */ top?: boolean }) {
  return <View style={[styles.grid, top && { alignItems: 'flex-start' }]}>{children}</View>;
}

export function OptionSection({ icon, title, accent, style }: { icon: Icon; title: string; accent: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.section, style]}>
      <Ionicons name={icon} size={15} color={accent} />
      <T style={[styles.sectionText, { color: accent }]} maxFontSizeMultiplier={1}>
        {title.toUpperCase()}
      </T>
      <LinearGradient colors={[accent, 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.sectionLine} />
    </View>
  );
}

function Badge({ icon, colors, size = 34 }: { icon: Icon; colors: Grad; size?: number }) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.badge, { width: size, height: size, borderRadius: size / 2 }]}>
      <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} style={styles.badgeGloss} />
      <Ionicons name={icon} size={size * 0.5} color="#fff" />
    </LinearGradient>
  );
}

/** A number with round − / + buttons; `show` formats it (e.g. "80s"). */
export function StepCard({ icon, colors, title, value, min, max, step = 1, show, onChange, wide }: { icon: Icon; colors: Grad; title: string; value: number; min: number; max: number; step?: number; show?: (v: number) => string; onChange: (v: number) => void; wide?: boolean }) {
  const btn = (dir: -1 | 1) => {
    const next = Math.min(max, Math.max(min, value + dir * step));
    const off = next === value;
    return (
      <Pressable disabled={off} onPress={withTap(() => onChange(next))} hitSlop={6} style={({ pressed }) => [styles.round, off && { opacity: 0.3 }, pressed && { transform: [{ scale: 0.9 }] }]}>
        <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.roundFill}>
          <Ionicons name={dir < 0 ? 'remove' : 'add'} size={18} color="#3B1D00" />
        </LinearGradient>
      </Pressable>
    );
  };
  return (
    <LinearGradient colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, wide && { width: '100%' }]}>
      <View style={styles.cardHead}>
        <Badge icon={icon} colors={colors} />
        <T style={styles.cardTitle} numberOfLines={2} maxFontSizeMultiplier={1}>
          {title}
        </T>
      </View>
      <View style={styles.stepRow}>
        {btn(-1)}
        <T style={styles.value} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>
          {show ? show(value) : String(value)}
        </T>
        {btn(1)}
      </View>
    </LinearGradient>
  );
}

/**
 * An on / off rule (owner, 2026-12-04: all one size, no subtitle, an ⓘ for what it means): glossy
 * icon, name, and a switch along the bottom; the whole card lights up in its colours when on.
 */
export function RuleCard({ icon, colors, title, desc, value, onChange }: { icon: Icon; colors: Grad; title: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  const { t } = useTranslation();
  const [info, setInfo] = useState(false);
  return (
    <Pressable onPress={withTap(() => onChange(!value))} style={({ pressed }) => [styles.ruleWrap, pressed && { transform: [{ scale: 0.97 }] }]}>
      <LinearGradient
        colors={value ? colors : ['rgba(255,255,255,0.09)', 'rgba(255,255,255,0.03)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.rule, value ? styles.ruleOn : null]}
      >
        {value ? <LinearGradient colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']} style={styles.ruleGloss} pointerEvents="none" /> : null}
        <View style={styles.ruleTop}>
          <View style={[styles.ruleIcon, { backgroundColor: value ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)' }]}>
            <Ionicons name={icon} size={17} color={value ? '#fff' : 'rgba(255,255,255,0.6)'} />
          </View>
          <View style={[styles.pill, value ? styles.pillOn : styles.pillOff]}>
            <Ionicons name={value ? 'checkmark' : 'close'} size={11} color={value ? '#065F46' : 'rgba(255,255,255,0.7)'} />
            <T style={[styles.pillText, { color: value ? '#065F46' : 'rgba(255,255,255,0.7)' }]} maxFontSizeMultiplier={1}>
              {value ? t('party.optOn') : t('party.optOff')}
            </T>
          </View>
        </View>
        <View style={styles.ruleRow}>
          <T style={[styles.ruleTitle, !value && { color: 'rgba(255,255,255,0.8)' }]} numberOfLines={2} maxFontSizeMultiplier={1}>
            {title}
          </T>
          <Pressable onPress={withTap(() => setInfo(true))} hitSlop={10} style={({ pressed }) => [styles.infoBtn, pressed && { opacity: 0.6 }]} accessibilityLabel={t('party.optInfo')}>
            <Ionicons name="information" size={15} color="#fff" />
          </Pressable>
        </View>
      </LinearGradient>
      <Modal visible={info} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setInfo(false)}>
        <Pressable style={styles.infoBack} onPress={() => setInfo(false)}>
          <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.infoCard}>
            <LinearGradient colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']} style={styles.ruleGloss} pointerEvents="none" />
            <View style={styles.infoHead}>
              <View style={styles.infoIcon}>
                <Ionicons name={icon} size={22} color="#fff" />
              </View>
              <T style={styles.infoTitle} maxFontSizeMultiplier={1}>
                {title}
              </T>
            </View>
            <T style={styles.infoText} maxFontSizeMultiplier={1}>
              {desc}
            </T>
            <Pressable onPress={withTap(() => setInfo(false))} style={({ pressed }) => [styles.infoOk, pressed && { opacity: 0.8 }]}>
              <T style={styles.infoOkText} maxFontSizeMultiplier={1}>
                {t('common.ok')}
              </T>
            </Pressable>
          </LinearGradient>
        </Pressable>
      </Modal>
    </Pressable>
  );
}

// Dropdowns (owner, 2026-12-04): the list floats over the form as an overlay drawn by the DropScope
// (so it never pushes the cards below down, the page still scrolls, and a tap outside closes it; a
// drag does not).
type Overlay = { x: number; y: number; w: number; node: React.ReactNode; owner: object } | null;
const DropCtx = React.createContext<{ scope: React.RefObject<React.ComponentRef<typeof View> | null>; show: (o: Overlay) => void; inside: React.MutableRefObject<boolean>; owner: React.MutableRefObject<object | null> } | null>(null);

export function DropScope({ children }: { children: React.ReactNode }) {
  const scope = useRef<React.ComponentRef<typeof View>>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const inside = useRef(false);
  const owner = useRef<object | null>(null);
  const [overlay, setOverlayState] = useState<Overlay>(null);
  const ctx = useMemo(
    () => ({
      scope,
      inside,
      owner,
      show: (o: Overlay) => {
        owner.current = o?.owner ?? null;
        setOverlayState(o);
      },
    }),
    [],
  );
  const setOverlay = ctx.show;
  return (
    <DropCtx.Provider value={ctx}>
      <View
        ref={scope}
        collapsable={false}
        onTouchStart={(e) => {
          start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
        }}
        onTouchEnd={(e) => {
          const d = start.current;
          const tap = d && Math.abs(e.nativeEvent.pageX - d.x) < 10 && Math.abs(e.nativeEvent.pageY - d.y) < 10;
          if (tap && !inside.current) setOverlay(null);
          inside.current = false;
          start.current = null;
        }}
        style={{ gap: 14 }}
      >
        {children}
        {overlay ? (
          <View
            onTouchStart={() => {
              inside.current = true;
            }}
            style={[styles.dropFloat, { left: overlay.x, top: overlay.y, width: overlay.w }]}
          >
            {overlay.node}
          </View>
        ) : null}
      </View>
    </DropCtx.Provider>
  );
}

/** A value picked from a short list: the list floats over the cards below (DropScope). */
export function DropCard<V extends string | number>({ icon, colors, title, options, value, show, onChange, wide }: { icon: Icon; colors: Grad; title: string; options: V[]; value: V; show: (v: V) => string; onChange: (v: V) => void; wide?: boolean }) {
  const ctx = React.useContext(DropCtx);
  const pill = useRef<React.ComponentRef<typeof View>>(null);
  const me = useRef({}).current;
  const list = (
    <LinearGradient colors={['#2E1065', '#12021F']} style={styles.dropList}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={String(o)}
            onPress={withTap(() => {
              onChange(o);
              ctx?.show(null);
            })}
            style={({ pressed }) => [styles.dropItem, on && styles.dropItemOn, pressed && { opacity: 0.7 }]}
          >
            <T style={[styles.dropItemText, on && { color: '#3B1D00' }]} maxFontSizeMultiplier={1}>
              {show(o)}
            </T>
            {on ? <Ionicons name="checkmark-circle" size={16} color="#3B1D00" /> : null}
          </Pressable>
        );
      })}
    </LinearGradient>
  );
  const toggle = () => {
    if (!ctx) return;
    if (ctx.owner.current === me) {
      ctx.show(null);
      return;
    }
    const scope = ctx.scope.current;
    if (!scope || !pill.current) return;
    pill.current.measureLayout(scope, (x: number, y: number, w: number, h: number) => {
      ctx.show({ x, y: y + h + 6, w, node: list, owner: me });
    });
  };
  return (
    <LinearGradient colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, wide && { width: '100%' }]}>
      <View style={styles.cardHead}>
        <Badge icon={icon} colors={colors} />
        <T style={styles.cardTitle} numberOfLines={2} maxFontSizeMultiplier={1}>
          {title}
        </T>
      </View>
      <View
        ref={pill}
        collapsable={false}
        onTouchStart={() => {
          if (ctx) ctx.inside.current = true;
        }}
      >
        <Pressable onPress={withTap(toggle)} style={({ pressed }) => [styles.drop, pressed && { opacity: 0.8 }]}>
          <T style={[styles.value, { fontSize: 18 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>
            {show(value)}
          </T>
          <View style={styles.dropChevron}>
            <Ionicons name="chevron-down" size={16} color="#fff" />
          </View>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

/** A full-width card with a row of choices (seconds, money, rounds). */
export function ChoiceCard<V extends string | number>({ icon, colors, title, desc, options, value, show, onChange }: { icon: Icon; colors: Grad; title: string; desc?: string; options: V[]; value: V; show: (v: V) => string; onChange: (v: V) => void }) {
  return (
    <LinearGradient colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, { width: '100%' }]}>
      <View style={styles.cardHead}>
        <Badge icon={icon} colors={colors} />
        <View style={{ flex: 1 }}>
          <T style={styles.cardTitle} maxFontSizeMultiplier={1}>
            {title}
          </T>
          {desc ? (
            <T style={styles.cardDesc} maxFontSizeMultiplier={1}>
              {desc}
            </T>
          ) : null}
        </View>
      </View>
      <View style={styles.choiceRow}>
        {options.map((o) => {
          const on = o === value;
          return (
            <Pressable key={String(o)} onPress={withTap(() => onChange(o))} style={({ pressed }) => [styles.choice, pressed && { transform: [{ scale: 0.94 }] }]}>
              {on ? <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
              <T style={[styles.choiceText, on && { color: '#3B1D00' }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>
                {show(o)}
              </T>
            </Pressable>
          );
        })}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 4 },
  sectionText: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 16, letterSpacing: 1.2 },
  sectionLine: { flex: 1, height: 1.5, borderRadius: 1, opacity: 0.6 },
  card: { width: '48.5%', padding: 12, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', overflow: 'hidden', gap: 10 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  cardTitle: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 13.5, lineHeight: 17, color: '#fff' },
  cardDesc: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 15, color: 'rgba(255,255,255,0.65)' },
  badge: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  badgeGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '50%' },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 4, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  round: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  roundFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFF7CC' },
  value: { flex: 1, textAlign: 'center', fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FDE68A' },
  ruleWrap: { width: '48.5%' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, height: 22, borderRadius: 11 },
  pillOn: { backgroundColor: '#ECFDF5' },
  pillOff: { backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  pillText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6 },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rule: { height: 100, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', overflow: 'hidden', justifyContent: 'space-between' },
  ruleOn: { borderColor: 'rgba(255,241,168,0.9)', borderWidth: 1.5 },
  ruleGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%' },
  ruleTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ruleIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  ruleTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff' },
  ruleBottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { width: 40, height: 22, borderRadius: 11, padding: 2, justifyContent: 'center' },
  trackOn: { backgroundColor: '#fff' },
  trackOff: { backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  knob: { width: 18, height: 18, borderRadius: 9 },
  infoBtn: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' },
  infoBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  infoCard: { width: '100%', maxWidth: 380, borderRadius: 24, padding: 18, gap: 12, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255,241,168,0.85)' },
  infoHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.22)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  infoTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: '#fff' },
  infoText: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 21, color: 'rgba(255,255,255,0.95)' },
  infoOk: { alignSelf: 'flex-end', paddingHorizontal: 22, height: 40, borderRadius: 20, justifyContent: 'center', backgroundColor: '#fff' },
  infoOkText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#1F1300' },
  drop: { flexDirection: 'row', alignItems: 'center', height: 42, paddingLeft: 12, paddingRight: 5, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  dropChevron: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  dropFloat: { position: 'absolute', zIndex: 50, elevation: 50 },
  dropList: { borderRadius: 16, padding: 5, gap: 3, borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)', elevation: 12, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 12 },
  dropItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 38, paddingHorizontal: 12, borderRadius: 12 },
  dropItemOn: { backgroundColor: '#F5B700' },
  dropItemText: { fontFamily: fonts.bold, fontSize: 14.5, lineHeight: 19, color: '#fff' },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choice: { flexGrow: 1, minWidth: 58, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  choiceText: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 18, color: '#fff' },
});
