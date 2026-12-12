import React, { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gma, requestOptions, unitFor, useAdsStore, type AdKey } from '@/services/ads';

/**
 * A banner where the admin turned it on (owner's plan: Home bottom, lists). Takes no space until an
 * ad has loaded, so pages never jump or show an empty box. Never used in live games.
 */
export function AdBanner({ placement }: { placement: Extract<AdKey, 'home_banner' | 'lists_banner'> }) {
  const insets = useSafeAreaInsets();
  useAdsStore((s) => s.ready && s.config?.enabled); // re-render once ads are ready
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const m = gma();
  const unit = unitFor(placement);
  if (!m || !unit || failed) return null;
  const { BannerAd, BannerAdSize } = m;
  return (
    <View style={{ alignItems: 'center', height: loaded ? undefined : 0, overflow: 'hidden', marginTop: loaded ? 8 : 0, paddingBottom: loaded ? insets.bottom : 0 }}>
      <BannerAd unitId={unit} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={requestOptions()} onAdLoaded={() => setLoaded(true)} onAdFailedToLoad={() => setFailed(true)} />
    </View>
  );
}
