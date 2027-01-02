import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { celebrationOfAvatar, isCelebration, isCelebrationScene, type CelebrationKey } from '@/components/Celebration';
import { ScenePlayer, warmSceneAt } from '@/components/celebrations/ScenePlayer';
import { useCelebrationStore } from '@/state/celebrationStore';
import { useSettingsStore } from '@/state/settingsStore';
import { fonts } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** Players without a celebration of their own get the confetti bomb. */
const DEFAULT_SCENE: CelebrationKey = 'W05-B';
/** A win plays at least this long on the name card (ms), then the winner card may come. */
export const SEAT_WIN_MS = 5200;

/** The player's own celebration: their pick, else their ring's pack, else their app theme's pack. */
function useSeatScene(uid: string, avatarKey: string, mine: boolean): CelebrationKey {
  const mySaved = useSettingsStore((s) => s.celebration);
  const myTheme = useSettingsStore((s) => s.appTheme);
  const pick = useCelebrationStore((s) => s.byUser[uid]);
  const theme = useCelebrationStore((s) => s.themeByUser[uid]);
  const themeKey = (mine ? myTheme : theme) ?? '';
  const pack = themeKey.startsWith('pk_') ? `PK-${themeKey.slice(3)}` : null;
  for (const k of [mine ? mySaved : pick, celebrationOfAvatar(avatarKey), pack]) {
    if (isCelebration(k) && isCelebrationScene(k)) return k;
  }
  return DEFAULT_SCENE;
}

/**
 * Who has just won (taken a place): each id comes up once, stays until its celebration has played.
 * `scope` = one game / round; `ready` false holds new wins back (a card or coin is still moving).
 */
export function useSeatWins(ids: string[], scope: string, ready = true): [string[], (id: string) => void] {
  const seen = useRef({ scope, ids: new Set(ids) });
  const [on, setOn] = useState<string[]>([]);
  const sig = ids.join(',');
  useEffect(() => {
    if (seen.current.scope !== scope) seen.current = { scope, ids: new Set() };
    if (!ready) return;
    const fresh = ids.filter((i) => !seen.current.ids.has(i));
    if (!fresh.length) return;
    fresh.forEach((i) => seen.current.ids.add(i));
    setOn((o) => [...o.filter((x) => !fresh.includes(x)), ...fresh]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, scope, ready]);
  return [on, (id) => setOn((o) => o.filter((x) => x !== id))];
}

/**
 * The win on a player's name card (owner, 2027-01-02): their own celebration with its sound for about 5 s, kept
 * inside the card (the game waits meanwhile: state.pauseUntil).
 * Mounted on every seat (it works the scene out ahead in a quiet moment), draws only while `on`.
 */
export function SeatCelebration({ uid, avatarKey, mine, on, w, h, radius = 16, onDone }: { uid: string; avatarKey: string; mine: boolean; on: boolean; w: number; h: number; radius?: number; onDone: () => void }) {
  const code = useSeatScene(uid, avatarKey, mine);
  useEffect(() => {
    // each seat at its own moment, so they never work at the same time
    const id = setTimeout(() => warmSceneAt(code, w, h), 6000 + (uid.charCodeAt(0) + uid.charCodeAt(uid.length - 1)) * 40);
    return () => clearTimeout(id);
  }, [code, w, h, uid]);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!on) return;
    const id = setTimeout(() => done.current(), SEAT_WIN_MS + 1500); // safety: never stays on
    return () => clearTimeout(id);
  }, [on]);
  if (!on) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: radius, overflow: 'hidden', zIndex: 5 }}>
      <ScenePlayer key={code} code={code} width={w} height={h} bare once lite onEnd={() => done.current()} />
    </View>
  );
}

/** "🥇 Won" in gold, popping in. */
export function WonBadge({ place, small }: { place: number; small?: boolean }) {
  const { t } = useTranslation();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }).start();
  }, [v]);
  return (
    <Animated.View style={{ alignSelf: 'flex-start', transform: [{ scale: v }] }}>
      <LinearGradient colors={['#FFF7CC', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.badge, small && styles.small]}>
        <T style={[styles.text, { color: '#3B1D00' }, small && styles.smallText]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {place === 1 ? '🥇' : place === 2 ? '🥈' : place === 3 ? '🥉' : '🏅'} {t('party.won')}
        </T>
      </LinearGradient>
    </Animated.View>
  );
}

/** A player who left: an exit icon and "Left". */
export function LeftBadge({ label, small }: { label: string; small?: boolean }) {
  return (
    <View style={[styles.badge, styles.left, small && styles.small]}>
      <Ionicons name="exit-outline" size={small ? 11 : 13} color="#FFFFFF" />
      <T style={[styles.text, { color: '#FFFFFF' }, small && styles.smallText]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 9, height: 24, borderRadius: 12 },
  small: { height: 19, paddingHorizontal: 7, borderRadius: 9.5 },
  left: { backgroundColor: '#B91C1C' },
  text: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 17 },
  smallText: { fontSize: 11, lineHeight: 14 },
});
