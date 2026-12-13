import React, { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { gma, requestOptions, unitFor, useAdsStore, type AdKey } from '@/services/ads';
import { radius, useThemeColors } from '@/theme';

/** Closed banners stay closed until the app is opened again. */
const closed = new Set<string>();

const AD_W = 320;
const AD_H = 50;
const BTN = 30;

/**
 * A banner where the admin turned it on (Home bottom, lists). Owner, 2026-12-13: a neat card with a
 * thin border, the small 320 × 50 banner (not the tall adaptive one) and a glass ✕ beside the ad —
 * never on top of it (AdMob rules) — that hides it until the app is opened again. Takes no space
 * until an ad has loaded, so pages never jump or show an empty box. Never used in live games.
 */
export function AdBanner({ placement }: { placement: Extract<AdKey, 'home_banner' | 'lists_banner'> }) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { width } = useWindowDimensions();
  useAdsStore((s) => s.ready && s.config?.enabled); // re-render once ads are ready
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hidden, setHidden] = useState(closed.has(placement));
  const m = gma();
  const unit = unitFor(placement);
  if (!m || !unit || failed || hidden) return null;
  const { BannerAd, BannerAdSize, TestIds } = m;
  // Test mode hands back the adaptive test unit; the fixed-size banner needs its own test id.
  const unitId = unit === TestIds.ADAPTIVE_BANNER ? TestIds.BANNER : unit;
  // The ✕ sits in the card beside the ad when there is room, else on the card's top-right corner.
  const side = width - 24 - AD_W >= 2 * (BTN + 10);
  const close = () => {
    closed.add(placement);
    setHidden(true);
  };
  return (
    <View style={{ height: loaded ? undefined : 0, overflow: loaded ? 'visible' : 'hidden', paddingHorizontal: 12, paddingTop: loaded ? 10 : 0, paddingBottom: loaded ? insets.bottom + 6 : 0 }}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.adTag, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
          <T variant="tiny" muted style={styles.adTagText}>
            {t('ads.tag')}
          </T>
        </View>
        <View style={{ width: AD_W, height: AD_H }}>
          <BannerAd unitId={unitId} size={BannerAdSize.BANNER} requestOptions={requestOptions()} onAdLoaded={() => setLoaded(true)} onAdFailedToLoad={() => setFailed(true)} />
        </View>
        <Pressable
          onPress={close}
          hitSlop={8}
          accessibilityLabel={t('ads.close')}
          style={({ pressed }) => [
            styles.close,
            side ? styles.closeSide : styles.closeCorner,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name="close" size={16} color={colors.textMuted} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.lg, borderWidth: 1, paddingVertical: 6 },
  adTag: { position: 'absolute', left: 8, top: 6, borderRadius: 6, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 5 },
  adTagText: { fontSize: 9, lineHeight: 13 },
  close: { width: BTN, height: BTN, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center', position: 'absolute' },
  closeSide: { right: 8, top: 6 + (AD_H - BTN) / 2 },
  closeCorner: { right: -6, top: -12 },
});
