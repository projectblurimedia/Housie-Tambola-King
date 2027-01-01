import React, { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { fonts } from '@/theme';
import { badgeSpec } from '@/theme/premiumBadges';
import { splitAvatarKey } from '@/theme/premiumFrames';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** A premium name badge pill (👑 Housie King …). Pass the badge code or a whole avatar key. */
export const NameBadge = memo(function NameBadge({
  code,
  avatarKey,
  size = 'sm',
  center = false,
}: {
  code?: string | null;
  avatarKey?: string | null;
  size?: 'xs' | 'sm' | 'md';
  /** centre it in a column instead of hugging the left */
  center?: boolean;
}) {
  const { t } = useTranslation();
  const spec = badgeSpec(code ?? splitAvatarKey(avatarKey).badge);
  if (!spec) return null;
  const fs = size === 'xs' ? 9 : size === 'sm' ? 10.5 : 13;
  if (spec.medal && spec.img) {
    // Medallion tag (owner, 2027-01-01, pick T01-3): the pack symbol in a round metal medallion that
    // overlaps the start of a pill in the pack's colours with a metal edge.
    const m = spec.medal;
    const d = Math.round(fs * 2.3);
    const ring = [m[0], m[1], m[3] ?? m[0], m[2]] as [string, string, ...string[]];
    return (
      <View style={[styles.medRow, center ? { alignSelf: 'center' } : null]}>
        <LinearGradient
          colors={[spec.bg[0], spec.bg[1]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ marginLeft: d * 0.62, paddingLeft: d * 0.5, paddingRight: fs * 0.9, paddingVertical: fs * 0.22, borderTopRightRadius: fs * 2, borderBottomRightRadius: fs * 2, borderWidth: 1.5, borderLeftWidth: 0, borderColor: m[1], overflow: 'hidden' }}
        >
          <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.gloss} />
          <T numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={{ fontSize: fs, lineHeight: fs * 1.35, color: spec.fg, fontFamily: fonts.bold }}>
            {t(`premium.badges.${spec.code}`)}
          </T>
        </LinearGradient>
        <LinearGradient colors={ring} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.medal, { width: d, height: d, borderRadius: d / 2, padding: d * 0.1 }]}>
          <View style={{ flex: 1, borderRadius: d, backgroundColor: spec.bg[0], alignItems: 'center', justifyContent: 'center' }}>
            <Image source={spec.img} style={{ width: d * 0.64, height: d * 0.64 }} resizeMode="contain" />
          </View>
        </LinearGradient>
      </View>
    );
  }
  return (
    <LinearGradient
      colors={spec.bg}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.pill,
        center ? { alignSelf: 'center' } : null,
        { paddingHorizontal: fs * 0.7, paddingVertical: fs * 0.18, borderRadius: fs * 2 },
        spec.border ? { borderWidth: 1.5, borderColor: spec.border } : null,
      ]}
    >
      {/* A soft top gloss, so every badge reads as a polished pill. */}
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.gloss} />
      <View style={styles.row}>
        {spec.img ? (
          <Image source={spec.img} style={{ width: fs * 1.45, height: fs * 1.45 }} resizeMode="contain" />
        ) : (
          <T maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={{ fontSize: fs, lineHeight: fs * 1.35 }}>
            {spec.emoji}
          </T>
        )}
        <T
          numberOfLines={1}
          maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
          style={{ fontSize: fs, lineHeight: fs * 1.35, color: spec.fg, fontFamily: fonts.bold }}
        >
          {t(`premium.badges.${spec.code}`)}
        </T>
      </View>
    </LinearGradient>
  );
});

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  gloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '55%' },
  medRow: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center' },
  medal: { position: 'absolute', left: 0, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 3, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
});
