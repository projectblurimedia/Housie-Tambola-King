import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { adRetryDelay, gma, noteAdFail, requestOptions, unitFor, useAdsStore } from '@/services/ads';
import { currentAppTheme, fonts, radius, spacing, useThemeColors } from '@/theme';

type NativeAdT = import('react-native-google-mobile-ads').NativeAd;

/**
 * A sponsored card inside a list (owner, 2026-12-13): an AdMob native ad drawn like the list's own
 * cards — icon, headline with a "Sponsored" tag, one line of text and the advertiser's button.
 * Takes no space until the ad has loaded, and none at all when it fails. AdMob puts its own
 * AdChoices mark in a corner.
 */
export function SponsoredCard({ style }: { style?: object }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  useAdsStore((s) => s.ready && s.config?.enabled);
  const [ad, setAd] = useState<NativeAdT | null>(null);
  const [tries, setTries] = useState(0);
  const m = gma();
  const unit = unitFor('list_native');
  useEffect(() => {
    if (!m || !unit) return;
    let alive = true;
    let loaded: NativeAdT | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    m.NativeAd.createForAdRequest(unit, requestOptions())
      .then((a) => {
        loaded = a;
        if (alive) setAd(a);
        else a.destroy();
      })
      .catch((e: unknown) => {
        if (!alive) return;
        noteAdFail('list_native', e);
        const wait = adRetryDelay(tries);
        if (wait != null) retry = setTimeout(() => alive && setTries((n) => n + 1), wait);
      });
    return () => {
      alive = false;
      if (retry) clearTimeout(retry);
      loaded?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit, tries]);
  if (!m || !ad) return null;
  const { NativeAdView, NativeAsset, NativeAssetType } = m;
  return (
    <View style={[styles.card, { backgroundColor: 'transparent', borderColor: colors.border }, style]}>
      <GlassSheen radius={radius.lg} />
    <NativeAdView nativeAd={ad} style={styles.inner}>
      <View style={styles.row}>
        {ad.icon ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: ad.icon.url }} style={styles.icon} />
          </NativeAsset>
        ) : (
          <View style={[styles.icon, { backgroundColor: colors.surfaceAlt }]} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.titleRow}>
            <View style={[styles.tag, { backgroundColor: colors.gold }]}>
              <Text style={styles.tagText}>{t('ads.sponsored')}</Text>
            </View>
            <NativeAsset assetType={NativeAssetType.HEADLINE}>
              <Text numberOfLines={1} style={[styles.headline, { color: colors.text }]}>
                {ad.headline}
              </Text>
            </NativeAsset>
          </View>
          {ad.body ? (
            <NativeAsset assetType={NativeAssetType.BODY}>
              <Text numberOfLines={2} style={[styles.body, { color: colors.textMuted }]}>
                {ad.body}
              </Text>
            </NativeAsset>
          ) : null}
        </View>
        {ad.callToAction ? (
          <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
            <Text numberOfLines={1} style={[styles.cta, { backgroundColor: currentAppTheme().primary }]}>
              {ad.callToAction}
            </Text>
          </NativeAsset>
        ) : null}
      </View>
    </NativeAdView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  inner: { padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 48, height: 48, borderRadius: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 16 },
  tag: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  tagText: { fontFamily: fonts.bold, fontSize: 10, color: '#3B2300', includeFontPadding: false },
  headline: { fontFamily: fonts.semibold, fontSize: 14, flexShrink: 1 },
  body: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  cta: { fontFamily: fonts.semibold, fontSize: 12, color: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, overflow: 'hidden' },
});
