import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, Easing, Modal, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { fonts, heroGradient } from '@/theme';
import { mixHex } from '@/theme/colors';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { playGameSound, type GameSound } from '@/services/sounds';
import { GOLD_EDGE, ShineSweep } from './Premium';

/** How long the banner stays up (ms); pop-ups of a new round wait for it (roundBannerUntil). */
export const ROUND_BANNER_MS = 1900;
let until = 0;
let up = false;
const subs = new Set<() => void>();
const setUp = (v: boolean) => {
  if (up === v) return;
  up = v;
  subs.forEach((fn) => fn());
};
/** Quiet time after the banner before a turn opens (owner 2026-12-30: round first, then my turn). */
export const ROUND_GAP_MS = 700;
let lastKey: string | null = null;
let holdTimer: ReturnType<typeof setTimeout> | null = null;
/**
 * Called by the party screen while it renders, before the boards: a new round puts the hold up at once
 * (so a board never opens my turn in the same frame), for the banner plus a short gap.
 */
export function noteRound(gameId: string, roundNo: number, rounds: number, turnNo: number, active: boolean) {
  if (!active || rounds < 2 || roundNo < 1) return;
  const key = `${gameId}:${roundNo}`;
  if (lastKey === key) return;
  const first = lastKey === null || !lastKey.startsWith(`${gameId}:`);
  lastKey = key;
  if (first && turnNo > 1) return; // opened mid-round
  until = Date.now() + ROUND_BANNER_MS;
  up = true;
  queueMicrotask(() => subs.forEach((fn) => fn()));
  if (holdTimer) clearTimeout(holdTimer);
  holdTimer = setTimeout(() => setUp(false), ROUND_BANNER_MS + ROUND_GAP_MS);
}
/**
 * A player has just won (owner, 2027-01-02): the game waits while their celebration plays on their name card —
 * same hold as the banner (no clock, no pop-ups, no touches). `until` = the server's pause end, `leftMs` from now.
 */
let pauseKey = 0;
let paused = false;
let pauseTimer: ReturnType<typeof setTimeout> | null = null;
export function noteWinPause(until: number, leftMs: number) {
  if (!until || leftMs <= 0 || pauseKey === until) return;
  pauseKey = until;
  paused = true;
  queueMicrotask(() => subs.forEach((fn) => fn()));
  if (pauseTimer) clearTimeout(pauseTimer);
  pauseTimer = setTimeout(() => {
    paused = false;
    subs.forEach((fn) => fn());
  }, Math.min(leftMs, 9000));
}
/** Time (Date.now) until which a "Round N" banner (and its gap) holds a round's pop-ups back. */
export const roundBannerUntil = () => until + ROUND_GAP_MS;
/** True while the "Round N" banner is up: every other pop-up / info card of a game waits (owner, 2026-12-30). */
const firstSeen = new Map<string, number>();
export function useRoundBannerUp(roundKey?: string) {
  const flag = useSyncExternalStore(
    (fn) => {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    () => up || paused,
    () => false,
  );
  // Belt and braces (owner, 2027-01-01: "Round 1" and a pop-up still came together): the banner's
  // time window, and the first moments this board sees a new round, hold pop-ups too.
  if (roundKey && !firstSeen.has(roundKey)) firstSeen.set(roundKey, Date.now());
  const localUntil = roundKey ? (firstSeen.get(roundKey) ?? 0) + ROUND_BANNER_MS + ROUND_GAP_MS : 0;
  const left = Math.max(roundBannerUntil(), localUntil) - Date.now();
  const [, tick] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => tick((v) => v + 1), left + 30);
    return () => clearTimeout(id);
  }, [left > 0, roundKey]); // eslint-disable-line react-hooks/exhaustive-deps
  return flag || left > 0;
}

/**
 * "ROUND 2" (owner, 2026-12-30): when a round of a party game starts, a gold-edged plate in the app
 * theme drops in with the round-start fanfare, then fades — in every party game with more than one
 * round. The first round shows it too when the game has just started.
 */
export function RoundBanner({ gameId, roundNo, rounds, turnNo, active, start }: { /** a game without rounds (Business, one Home Run game): "Game started!" with this sound */ start?: GameSound; gameId: string; roundNo: number; rounds: number; turnNo: number; active: boolean }) {
  const { t } = useTranslation();
  const v = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState<number | null>(null);
  const seen = useRef<string | null>(null);
  const single = rounds < 2;
  useEffect(() => {
    if (!active) {
      // waiting in the lobby / finished: the next start is a new one (also Play again)
      seen.current = '';
      return;
    }
    if ((single && !start) || (!single && roundNo < 1)) return;
    // Business counts every lap as a round: "Game started!" comes once a game, never again when somebody
    // leaves or goes bankrupt (owner, 2027-01-02)
    const key = single ? gameId : `${gameId}:${roundNo}`;
    if (seen.current === key) return;
    const first = seen.current === null;
    seen.current = key;
    // opening the screen mid-round shows nothing; a fresh round (or the very start) does
    if (first && turnNo > 1) return;
    setShown(roundNo);
    playGameSound(single && start ? start : 'roundStart');
    v.setValue(0);
    Animated.sequence([
      Animated.spring(v, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }),
      Animated.delay(ROUND_BANNER_MS - 700),
      Animated.timing(v, { toValue: 2, duration: 320, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => setShown(null));
  }, [active, gameId, roundNo, single, turnNo, v, start]);
  useEffect(() => () => setUp(false), []);
  if (shown == null) return null;
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={() => undefined}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, single && { backgroundColor: 'rgba(0,0,0,0.55)' }, { opacity: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }) }]} />
      <View style={styles.centre}>
        <Animated.View
          style={{
            opacity: v.interpolate({ inputRange: [0, 0.4, 1, 2], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateY: v.interpolate({ inputRange: [0, 1, 2], outputRange: [-60, 0, 0] }) },
              { scale: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0.6, 1, 1.12] }) },
            ],
          }}
        >
          <LinearGradient colors={[...GOLD_EDGE]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.edge, single && { borderRadius: 18, padding: 1.5 }]}>
            <LinearGradient colors={[mixHex(heroGradient[2], '#FFFFFF', 0.12), heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.plate, single && styles.startPlate]}>
              <ShineSweep every={1200} />
              {single ? (
                // one small line, centred (owner, 2027-01-02: the big one broke into two lines)
                <View style={styles.startRow}>
                  <Ionicons name="dice" size={20} color="#FDE68A" />
                  <T style={styles.startText} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {t('party.gameStarted')}
                  </T>
                </View>
              ) : (
                <>
              <T style={styles.small} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.roundOf', { n: shown, total: rounds })}
              </T>
              <T style={styles.big} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.roundBig', { n: shown })}
              </T>
                </>
              )}
            </LinearGradient>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
}

/**
 * Between rounds (owner, 2026-12-30): "Round 2 starts in 6" with a bar that drains to the start, instead of
 * a turn timer (the top bar shows an hourglass meanwhile).
 */
/** Between rounds: "Round N over" (with its sound, once) and the countdown to the next one. */
export function NextRoundBar({ seconds: secondsIn, label, over, cap = 3 }: { seconds: number; label: string; over?: string; cap?: number }) {
  // every bar between rounds / turns runs 3 s, the Spy result 5 s (owner, 2027-01-02)
  const seconds = Math.min(cap, Math.max(0, secondsIn));
  useEffect(() => {
    if (over) playGameSound('roundOver');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);
  const max = useRef(Math.max(1, seconds));
  if (seconds > max.current) max.current = seconds;
  const v = useRef(new Animated.Value(Math.min(1, seconds / max.current))).current;
  useEffect(() => {
    Animated.timing(v, { toValue: Math.max(0, (seconds - 1) / max.current), duration: 1000, easing: Easing.linear, useNativeDriver: true }).start();
  }, [seconds, v]);
  return (
    <LinearGradient colors={[...GOLD_EDGE]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.nextEdge}>
      <LinearGradient colors={[mixHex(heroGradient[2], '#FFFFFF', 0.08), heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.nextCard}>
        {over ? (
          <View style={styles.overRow}>
            <Ionicons name="flag" size={15} color="#FDE68A" />
            <T style={styles.overText} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {over}
            </T>
          </View>
        ) : null}
        <View style={styles.nextRow}>
          <T style={styles.nextLabel} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {label}
          </T>
          <T style={styles.nextSecs} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {Math.max(0, seconds)}s
          </T>
        </View>
        <View style={styles.nextTrack}>
          <Animated.View style={[styles.nextFill, { transform: [{ scaleX: v }] }]}>
            <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </View>
      </LinearGradient>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  overRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 6 },
  overText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, color: '#FDE68A', letterSpacing: 0.4 },
  nextEdge: { borderRadius: 16, padding: 1.5, marginBottom: 8 },
  nextCard: { borderRadius: 14.5, paddingHorizontal: 14, paddingVertical: 10, overflow: 'hidden' },
  nextRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  nextLabel: { flex: 1, fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: '#FFFFFF' },
  nextSecs: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: '#FDE68A' },
  nextTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.35)', marginTop: 8, overflow: 'hidden' },
  nextFill: { ...StyleSheet.absoluteFill, borderRadius: 4, overflow: 'hidden', transformOrigin: 'left' },
  dim: { backgroundColor: 'rgba(0,0,0,0.25)' },
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  edge: { padding: 2.5, borderRadius: 26 },
  plate: { borderRadius: 24, paddingHorizontal: 44, paddingVertical: 16, alignItems: 'center', overflow: 'hidden' },
  startPlate: { borderRadius: 16.5, paddingHorizontal: 22, paddingVertical: 12 },
  startRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  startText: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: '#FDE68A', textAlign: 'center' },
  small: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, color: 'rgba(255,255,255,0.8)', letterSpacing: 1.5 },
  big: { fontFamily: fonts.display, fontSize: 44, lineHeight: 54, color: '#FDE68A', letterSpacing: 3, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6 },
});
