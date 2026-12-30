import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { fonts, heroGradient } from '@/theme';
import { mixHex } from '@/theme/colors';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { playGameSound } from '@/services/sounds';
import { GOLD_EDGE, ShineSweep } from './Premium';

/** How long the banner stays up (ms); pop-ups of a new round wait for it (roundBannerUntil). */
export const ROUND_BANNER_MS = 1900;
let until = 0;
/** Time (Date.now) until which a "Round N" banner is on screen, so a round's pop-ups come after it. */
export const roundBannerUntil = () => until;

/**
 * "ROUND 2" (owner, 2026-12-30): when a round of a party game starts, a gold-edged plate in the app
 * theme drops in with the round-start fanfare, then fades — in every party game with more than one
 * round. The first round shows it too when the game has just started.
 */
export function RoundBanner({ gameId, roundNo, rounds, turnNo, active }: { gameId: string; roundNo: number; rounds: number; turnNo: number; active: boolean }) {
  const { t } = useTranslation();
  const v = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState<number | null>(null);
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (!active || rounds < 2 || roundNo < 1) return;
    const key = `${gameId}:${roundNo}`;
    if (seen.current === key) return;
    const first = seen.current === null;
    seen.current = key;
    // opening the screen mid-round shows nothing; a fresh round (or the very start) does
    if (first && turnNo > 1) return;
    until = Date.now() + ROUND_BANNER_MS;
    setShown(roundNo);
    playGameSound('roundStart');
    v.setValue(0);
    Animated.sequence([
      Animated.spring(v, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }),
      Animated.delay(ROUND_BANNER_MS - 700),
      Animated.timing(v, { toValue: 2, duration: 320, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(({ finished }) => finished && setShown(null));
  }, [active, gameId, roundNo, rounds, turnNo, v]);
  if (shown == null) return null;
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={() => undefined}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, { opacity: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }) }]} />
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
          <LinearGradient colors={[...GOLD_EDGE]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.edge}>
            <LinearGradient colors={[mixHex(heroGradient[2], '#FFFFFF', 0.12), heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.plate}>
              <ShineSweep every={1200} />
              <T style={styles.small} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.roundOf', { n: shown, total: rounds })}
              </T>
              <T style={styles.big} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.roundBig', { n: shown })}
              </T>
            </LinearGradient>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: 'rgba(0,0,0,0.45)' },
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  edge: { padding: 2.5, borderRadius: 26 },
  plate: { borderRadius: 24, paddingHorizontal: 44, paddingVertical: 16, alignItems: 'center', overflow: 'hidden' },
  small: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, color: 'rgba(255,255,255,0.8)', letterSpacing: 1.5 },
  big: { fontFamily: fonts.display, fontSize: 44, lineHeight: 54, color: '#FDE68A', letterSpacing: 3, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6 },
});
