import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { GOLD_EDGE } from './Premium';
import { useTranslation } from 'react-i18next';

export type DockPlayer = {
  userId: string;
  name: string;
  avatarKey: string;
  color: { hex: string; dark: string };
  /** Right-hand value (square, pawns home…). */
  value: string;
  misses: number;
  out: boolean;
  /** Small extra line (team) and badge (⚔️). */
  sub?: { text: string; color: string };
  badge?: string;
  /** A playing piece shown in the card (e.g. a pawn still waiting to come onto the board). */
  piece?: React.ReactNode;
};

/** First name only (cards and banner have little room). */
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

const STAGE = 104;
/** The round pad (smaller than the stage, leaving room for the label under it). */
const PAD = 80;
const CHIP_H = 40;

/**
 * The play area under a board game's board: the die / seeds in the middle on a round felt pad
 * (a ring around it counts the turn down in the player's colour), and the players' names on
 * both sides — me on this side, the others on that side. On my turn the pad glows gold and
 * says "Tap to roll" — tap the die itself. Under the dock, a banner says whose turn it is. The dock
 * is as wide as the board, so names fit. Everything has a fixed height, so the screen never jumps.
 */
export function GameDock({
  players,
  meId,
  turnId,
  center,
  canAct,
  busy,
  onAct,
  actLabel,
  seconds,
  total = 20,
  felt = 'rgba(6,40,30,0.88)',
  hideTimer = false,
}: {
  players: DockPlayer[];
  meId: string;
  turnId?: string;
  center: React.ReactNode;
  canAct: boolean;
  busy: boolean;
  onAct: () => void;
  actLabel: string;
  seconds: number;
  total?: number;
  /** Not shown any more (owner: no "You rolled 2" line); kept so callers needn't change. */
  status?: string;
  /** The pad's colour (green felt / walnut). */
  felt?: string;
  /** I've just moved: the timer (mine) is not shown any more. */
  hideTimer?: boolean;
}) {
  const { t } = useTranslation();
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!canAct) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [canAct, pulse]);

  // Me first on this side, then the others alternate that side / this side.
  const me = players.find((p) => p.userId === meId);
  const others = players.filter((p) => p.userId !== meId);
  const left: DockPlayer[] = me ? [me] : [];
  const right: DockPlayer[] = [];
  others.forEach((p, i) => ((me ? i % 2 === 0 : i % 2 === 1) ? right : left).push(p));
  if (!me && left.length === 0 && right.length) left.push(right.shift()!);
  const rows = Math.max(1, left.length, right.length);
  const height = Math.max(STAGE + 8, rows * CHIP_H + (rows - 1) * 6 + 16);

  const turn = players.find((p) => p.userId === turnId);
  const ring = turn?.color.hex ?? '#F5D06F';
  const R = PAD / 2;

  const column = (list: DockPlayer[], side: 'left' | 'right') => (
    <View style={[styles.col, { alignItems: side === 'left' ? 'flex-start' : 'flex-end' }]}>
      {list.map((p) => (
        <Chip key={p.userId} p={p} active={p.userId === turnId} me={p.userId === meId} side={side} />
      ))}
    </View>
  );

  return (
    <View style={{ marginTop: spacing.sm, marginHorizontal: -(spacing.lg - 1) }}>
      <LinearGradient colors={['rgba(0,0,0,0.38)', 'rgba(0,0,0,0.22)']} style={[styles.dock, { height }]}>
        {column(left, 'left')}
        <Pressable onPress={onAct} disabled={!canAct || busy} accessibilityLabel={actLabel} style={styles.stage}>
          {/* The pad the die / seeds land on (edge in the colour of whoever's turn it is) */}
          <Svg width={PAD + 4} height={PAD + 4} style={styles.pad}>
            <Circle cx={R + 2} cy={R + 2} r={R} stroke={canAct ? '#FACC15' : ring} strokeWidth={2.5} fill={felt} />
          </Svg>
          {canAct ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.glow,
                { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.75] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.08] }) }] },
              ]}
            />
          ) : null}
          <View pointerEvents="none" style={styles.center}>
            {center}
          </View>
          {/* My turn: the seconds left sit on the pad's corner (the label below says what to do). */}
          {canAct ? (
            <View pointerEvents="none" style={styles.secsBadge}>
              <T style={styles.secsBadgeText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {seconds}
              </T>
            </View>
          ) : null}
          <View pointerEvents="none" style={styles.labelWrap}>
            {canAct ? (
              <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.label}>
                <T style={styles.labelText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                  {actLabel}
                </T>
              </LinearGradient>
            ) : hideTimer ? null : (
              <View style={[styles.secs, { borderColor: ring }]}>
                <Ionicons name="time-outline" size={11} color="#fff" />
                <T style={styles.secsText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {seconds}s
                </T>
              </View>
            )}
          </View>
        </Pressable>
        {column(right, 'right')}
      </LinearGradient>
      {/* Whose turn, under the dock: gold when it's mine, the player's colour otherwise. */}
      <View style={styles.turnRow}>
        {turn ? (
          turn.userId === meId ? (
            <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }}>
              <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.turnPill}>
                <T style={[styles.turnText, { color: '#3B1D00' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                  ⭐ {t('party.board.yourTurn')}
                </T>
              </LinearGradient>
            </Animated.View>
          ) : (
            <LinearGradient colors={[turn.color.hex, turn.color.dark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.turnPill}>
              <Avatar avatarKey={turn.avatarKey} size={20} />
              <T style={[styles.turnText, { color: '#FFFFFF' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                {t('party.board.theirTurn', { name: firstName(turn.name) })}
              </T>
            </LinearGradient>
          )
        ) : null}
      </View>
    </View>
  );
}

/**
 * A player's name card (owner, 2026-12-01): the whole card in the player's own colour (so it's
 * clear which colour is mine), a glossy top, a white-ringed photo, the first name in bold and the
 * three hearts; a little dot of that colour on the outer side. Gold edge = whose turn.
 */
export function Chip({ p, active, me, side }: { p: DockPlayer; active: boolean; me: boolean; side: 'left' | 'right' }) {
  const { t } = useTranslation();
  const body = (
    <LinearGradient
      colors={[p.color.hex, p.color.dark]}
      start={{ x: side === 'left' ? 0 : 1, y: 0 }}
      end={{ x: side === 'left' ? 1 : 0, y: 1 }}
      style={[styles.chip, side === 'right' ? { flexDirection: 'row-reverse' } : null]}
    >
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.38)', 'rgba(255,255,255,0)']} style={styles.gloss} />
      <View style={styles.avatarRing}>
        <Avatar avatarKey={p.avatarKey} size={26} />
      </View>
      <View style={{ flex: 1, alignItems: side === 'right' ? 'flex-end' : 'flex-start' }}>
        <T style={styles.chipName} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {p.badge ? `${p.badge} ` : ''}
          {me ? t('party.you') : firstName(p.name)}
        </T>
        <View style={[styles.chipLine, side === 'right' ? { flexDirection: 'row-reverse' } : null]}>
          {p.out ? null : (
            <View style={styles.hearts}>
              {[0, 1, 2].map((i) => (
                <Ionicons key={i} name="heart" size={8} color={i < 3 - p.misses ? '#FFFFFF' : 'rgba(0,0,0,0.3)'} />
              ))}
            </View>
          )}
          {p.value ? (
            <T style={styles.chipValue} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
              {p.value}
            </T>
          ) : null}
          {p.sub ? (
            <T style={[styles.chipSub, { color: '#fff' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
              {p.sub.text}
            </T>
          ) : null}
        </View>
      </View>
      {p.piece ? <View style={styles.piece}>{p.piece}</View> : <View style={[styles.dot, { backgroundColor: p.color.hex }]} />}
    </LinearGradient>
  );
  return (
    <LinearGradient
      colors={active ? GOLD_EDGE : me ? ['#FFFFFF', 'rgba(255,255,255,0.55)'] : ['rgba(255,255,255,0.45)', 'rgba(255,255,255,0.18)']}
      style={[styles.chipEdge, active && styles.chipActive, p.out && { opacity: 0.45 }]}
    >
      {body}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  dock: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(245,208,111,0.45)', paddingHorizontal: 4 },
  col: { flex: 1, gap: 6, justifyContent: 'center' },
  stage: { width: STAGE, height: STAGE, alignItems: 'center', justifyContent: 'center', marginHorizontal: 0 },
  pad: { position: 'absolute', top: (STAGE - 18 - PAD) / 2 - 2, alignSelf: 'center' },
  glow: { position: 'absolute', top: (STAGE - 18 - PAD) / 2 - 4, width: PAD + 8, height: PAD + 8, borderRadius: PAD, borderWidth: 3, borderColor: '#FACC15', backgroundColor: 'rgba(250,204,21,0.12)' },
  center: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 18, alignItems: 'center', justifyContent: 'center' },
  labelWrap: { position: 'absolute', bottom: 2, left: -10, right: -10, alignItems: 'center' },
  secsBadge: { position: 'absolute', top: 2, right: 6, minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#B91C1C', borderWidth: 2, borderColor: '#FDE68A' },
  secsBadgeText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#fff' },
  label: { paddingHorizontal: 10, height: 20, borderRadius: 10, justifyContent: 'center', borderWidth: 1, borderColor: '#92400E' },
  labelText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#3B1D00', letterSpacing: 0.4 },
  secs: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, height: 20, borderRadius: 10, borderWidth: 1.5, backgroundColor: 'rgba(0,0,0,0.55)' },
  secsText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#fff' },
  chipEdge: { borderRadius: 14, padding: 1.5, width: '100%' },
  chipActive: { padding: 2, shadowColor: '#FACC15', shadowOpacity: 0.8, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  chip: { height: CHIP_H - 2.4, flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 13, paddingHorizontal: 5, overflow: 'hidden' },
  gloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '55%' },
  hearts: { flexDirection: 'row', gap: 1, paddingHorizontal: 4, paddingVertical: 1, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.22)' },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: '#FFFFFF', marginHorizontal: 2 },
  turnRow: { height: 34, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  turnPill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 14, borderRadius: 15, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
  turnText: { fontFamily: fonts.display, fontSize: 14, lineHeight: 19 },
  piece: { paddingHorizontal: 1 },
  avatarRing: { padding: 2, borderRadius: 16, backgroundColor: '#FFFFFF' },
  chipName: { color: '#fff', fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  chipLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chipValue: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 2 },
  chipSub: { fontFamily: fonts.semibold, fontSize: 9, lineHeight: 12 },
});
