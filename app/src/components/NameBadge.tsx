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
});
