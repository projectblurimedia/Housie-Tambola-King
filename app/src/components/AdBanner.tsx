import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { adRetryDelay, gma, noteAdFail, requestOptions, unitFor, useAdsStore, type AdKey } from '@/services/ads';
import { useThemeColors } from '@/theme';

/** Closed banners stay closed until the app is opened again. */
const closed = new Set<string>();

const AD_W = 320;
const AD_H = 50;
const CLOSE_W = 34;
const R = 18;
const GAP = 4;

/**
 * A banner where the admin turned it on (Home, lists, party pages). Owner, 2026-12-13: a bar fixed to
 * the bottom of the screen on every page — rounded top corners, thin border — with the small 320 × 50
 * banner and a ✕ inside the bar's top-right corner (its corner follows the bar's radius). The ✕ sits
 * beside the ad, never on it (AdMob rules), and hides the bar until the app is opened again.
 * Takes no space until an ad has loaded. Put it as the LAST child of a full-height page (or Screen's
 * footer), outside any ScrollView. Never used in live games.
 */
export function AdBanner({ placement, inset = true }: { placement: Extract<AdKey, 'home_banner' | 'lists_banner'>; inset?: boolean }) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { width } = useWindowDimensions();
  useAdsStore((s) => s.ready && s.config?.enabled); // re-render once ads are ready
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [hidden, setHidden] = useState(closed.has(placement));
  const m = gma();
  // A failed try switches to the other banner unit (one unit can get no ads while the other does).
  const other = placement === 'home_banner' ? 'lists_banner' : 'home_banner';
  const unit = (tries % 2 === 1 ? unitFor(other) : null) ?? unitFor(placement);
  // No ad yet (common while AdMob learns a new app): try again a little later instead of giving up.
  useEffect(() => {
    if (!failed) return;
    const wait = adRetryDelay(tries);
    if (wait == null) return;
    const id = setTimeout(() => {
      setTries((n) => n + 1);
      setFailed(false);
    }, wait);
    return () => clearTimeout(id);
  }, [failed, tries]);
  if (!m || !unit || failed || hidden) return null;
  const { BannerAd, BannerAdSize, TestIds } = m;
  // Test mode hands back the adaptive test unit; the fixed-size banner needs its own test id.
  const unitId = unit === TestIds.ADAPTIVE_BANNER ? TestIds.BANNER : unit;
  // The ad is centred in the room left of the ✕ (on a 360 dp phone it sits 3 dp from the left edge).
  const left = Math.max(2, (width - CLOSE_W - AD_W) / 2);
  return (
    <View
      style={[
        styles.bar,
        loaded
          ? { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: (inset ? insets.bottom : 0) + 6 }
          : styles.hiddenBar,
      ]}
    >
      <View style={{ paddingLeft: left, paddingTop: 6 }}>
        <View style={{ width: AD_W, height: AD_H }}>
          <BannerAd key={tries} unitId={unitId} size={BannerAdSize.BANNER} requestOptions={requestOptions()} onAdLoaded={() => setLoaded(true)} onAdFailedToLoad={(e: unknown) => {
              noteAdFail(placement, e);
              setFailed(true);
            }} />
        </View>
      </View>
      {loaded ? (
        <Pressable
          onPress={() => {
            closed.add(placement);
            setHidden(true);
          }}
          hitSlop={6}
          accessibilityLabel={t('ads.close')}
          style={({ pressed }) => [styles.close, { backgroundColor: colors.surfaceAlt, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="close" size={16} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderTopLeftRadius: R,
    borderTopRightRadius: R,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  hiddenBar: { height: 0, overflow: 'hidden', borderWidth: 0 },
  // Its own bordered box in the bar's top-right corner, its corner following the bar's curve (R − gap).
  close: {
    position: 'absolute',
    top: GAP,
    right: GAP,
    width: CLOSE_W - GAP,
    height: 28,
    borderRadius: 9,
    borderTopRightRadius: R - 1 - GAP,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
