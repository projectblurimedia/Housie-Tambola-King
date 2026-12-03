import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
export function OptionGrid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

export function OptionSection({ icon, title, accent }: { icon: Icon; title: string; accent: string }) {
  return (
    <View style={styles.section}>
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
        <Ionicons name={dir < 0 ? 'remove' : 'add'} size={18} color="#fff" />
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

/** An on / off rule: the whole card lights up in its colours when on. */
export function RuleCard({ icon, colors, title, desc, value, onChange }: { icon: Icon; colors: Grad; title: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <Pressable onPress={withTap(() => onChange(!value))} style={({ pressed }) => [styles.ruleWrap, pressed && { transform: [{ scale: 0.97 }] }]}>
      <LinearGradient
        colors={value ? colors : ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.03)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, styles.rule, value ? styles.ruleOn : null]}
      >
        {value ? <LinearGradient colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']} style={styles.ruleGloss} pointerEvents="none" /> : null}
        <View style={styles.cardHead}>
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
        <T style={[styles.ruleTitle, !value && { color: 'rgba(255,255,255,0.8)' }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>
          {title}
        </T>
        <T style={[styles.ruleDesc, !value && { color: 'rgba(255,255,255,0.5)' }]} numberOfLines={3} maxFontSizeMultiplier={1}>
          {desc}
        </T>
      </LinearGradient>
    </Pressable>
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
  value: { flex: 1, textAlign: 'center', fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FDE68A' },
  ruleWrap: { width: '48.5%' },
  rule: { width: '100%', gap: 6, minHeight: 124 },
  ruleOn: { borderColor: 'rgba(255,241,168,0.85)', borderWidth: 1.5 },
  ruleGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%' },
  ruleIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  ruleTitle: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff' },
  ruleDesc: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 15, color: 'rgba(255,255,255,0.88)' },
  pill: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, height: 22, borderRadius: 11 },
  pillOn: { backgroundColor: '#ECFDF5' },
  pillOff: { backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  pillText: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 14, letterSpacing: 0.5 },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choice: { flexGrow: 1, minWidth: 58, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  choiceText: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 18, color: '#fff' },
});
