import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { Avatar } from '@/components/Avatar';
import { BackButton, T } from '@/components/ui';
import { GlassSheen } from '@/components/GlassSheen';
import { fonts } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { GOLD_EDGE } from './Premium';
import { PartyTabSwitch } from './PartyTabs';
import { useSettingsStore } from '@/state/settingsStore';
import { THEME_PACKS } from '@/theme/themePacks';
import { GameArtView } from './GameArtView';
import type { PartyKind } from '@/services/partyService';

/** The top bar's edge + accent: my ultra pack's metal (owner, 2026-12-30), else gold. */
function useBarMetal(): { edge: readonly string[]; acc: string } {
  const th = useSettingsStore((x) => x.appTheme);
  const p = THEME_PACKS.find((q) => `pk_${q.id}` === th);
  if (!p || p.ultra == null) return { edge: GOLD_EDGE, acc: '#FDE68A' };
  return { edge: [p.metal[0], p.metal[1], p.metal[2], p.metal[3]], acc: p.metal[0] };
}

/** art: the game's own picture (Home card art) in place of the emoji. */
export type TopInfo = { icon: string; text: string; colors: [string, string]; art?: PartyKind };

/**
 * The top of a party game while it is played (owner, 2026-12-28: no page header — it wasted height):
 * one card in the app's look with back · whose turn · the timer on the first row, and the latest info
 * (or the word, in Draw & Guess) on the second row.
 */
export function PartyTopBar({
  onBack,
  title,
  sub,
  avatarKey,
  mine,
  seconds,
  turnKey,
  info,
  children,
}: {
  onBack: () => void;
  title: string;
  sub?: string;
  avatarKey?: string;
  /** my turn: the title in gold */
  mine?: boolean;
  /** null = no clock (between turns) */
  seconds: number | null;
  /** changes every turn, so the ring starts full again */
  turnKey?: string;
  info?: TopInfo | null;
  children?: React.ReactNode;
}) {
  // the ring's full circle = the time this turn started with
  const full = useRef({ key: '', max: 1 });
  if (seconds != null) {
    if (full.current.key !== (turnKey ?? '')) full.current = { key: turnKey ?? '', max: Math.max(1, seconds) };
    else if (seconds > full.current.max) full.current.max = seconds;
  }
  const bar = useBarMetal();
  const A = bar.acc;
  const R = 20;
  const low = seconds != null && seconds <= 5;
  const frac = seconds != null ? Math.max(0, Math.min(1, seconds / full.current.max)) : 0;
  return (
    <LinearGradient colors={bar.edge as unknown as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.edge}>
      <View style={styles.card}>
        <GlassSheen radius={18} />
        <View style={styles.row}>
          <BackButton onPress={onBack} />
          <View style={styles.mid}>
            {avatarKey ? (
              <View style={[styles.av, mine && { borderColor: A }]}>
                <Avatar avatarKey={avatarKey} size={28} />
              </View>
            ) : null}
            <View style={{ flexShrink: 1, alignItems: avatarKey ? 'flex-start' : 'center' }}>
              <T style={[styles.title, mine && { color: A }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {title}
              </T>
              {sub ? (
                <T style={styles.sub} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {sub}
                </T>
              ) : null}
            </View>
          </View>
          <View style={styles.clock}>
            <Svg width={2 * R + 4} height={2 * R + 4} style={StyleSheet.absoluteFill}>
              <Circle cx={R + 2} cy={R + 2} r={R} fill="rgba(0,0,0,0.45)" stroke={A} strokeOpacity={0.7} strokeWidth={1.5} />
              {seconds != null ? (
                <Circle
                  cx={R + 2}
                  cy={R + 2}
                  r={R - 4}
                  fill="none"
                  stroke={low ? '#EF4444' : A}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray={[2 * Math.PI * (R - 4) * frac, 999]}
                  transform={`rotate(-90 ${R + 2} ${R + 2})`}
                />
              ) : null}
            </Svg>
            {seconds != null ? (
              <T style={[styles.secs, low && { color: '#FCA5A5' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {seconds}
              </T>
            ) : (
              <Ionicons name="hourglass" size={16} color={A} />
            )}
          </View>
        </View>
        {info || children ? <View style={[styles.line, { backgroundColor: A, opacity: 0.45 }]} /> : null}
        {info ? (
          <View style={styles.infoRow}>
            {info.art ? (
              <View style={{ width: 36, height: 32, alignItems: 'center', justifyContent: 'center' }}>
                <GameArtView kind={info.art} width={36} height={32} />
              </View>
            ) : (
              <LinearGradient colors={info.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.infoIcon}>
                <T style={{ fontSize: 15, lineHeight: 19 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {info.icon}
                </T>
              </LinearGradient>
            )}
            <T style={styles.infoText} numberOfLines={2} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {info.text}
            </T>
          </View>
        ) : null}
        {children ? <View style={styles.extra}>{children}</View> : null}
        <PartyTabSwitch padded />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  edge: { borderRadius: 20, padding: 1.5, marginBottom: 8, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 8 },
  card: { borderRadius: 18.5, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 7 },
  mid: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minWidth: 0 },
  av: { borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)', padding: 1 },
  title: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20, color: '#FFFFFF' },
  sub: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: 'rgba(255,255,255,0.75)' },
  clock: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  secs: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 19, color: '#FFFFFF' },
  line: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(253,230,138,0.45)', marginHorizontal: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 7, minHeight: 46 },
  infoIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)' },
  infoText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FFFFFF', textAlign: 'center' },
  extra: { paddingHorizontal: 8, paddingVertical: 7 },
});
