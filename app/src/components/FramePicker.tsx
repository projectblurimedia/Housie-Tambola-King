import React from 'react';
import { useReveal } from '@/hooks/useReveal';
import { ActivityIndicator, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { T } from './ui';
import { Avatar } from './Avatar';
import { PremiumLabel } from './PremiumLabel';
import { useMe } from '@/hooks/useMe';
import { profileService } from '@/services/profileService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { playUiSound } from '@/services/sounds';
import { FRAME_NAMES, PHOTO_FRAMES, splitAvatarKey } from '@/theme/premiumFrames';
import { fonts, spacing, useThemeColors } from '@/theme';
import { useLookAccess } from '@/services/lookAccess';
import { StoreLink } from './StoreLink';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** Profile → Profile ring (admin preview): my photo in every ring; tap to wear it, tap again to take it off. */
export function FramePicker() {
  const { can } = useLookAccess();
  const list = PHOTO_FRAMES.filter((x) => can('frame', x.code));
  const revealed = useReveal(list.length, true, 50);
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { width } = useWindowDimensions();
  const qc = useQueryClient();
  const me = useMe();
  const { avatar, frame } = splitAvatarKey(me.data?.avatarKey);
  const tw = Math.floor((width - spacing.lg * 2 - spacing.md * 2 - spacing.sm * 3) / 4);
  const save = useMutation({
    mutationFn: (f: string | null) => profileService.setFrame(f),
    onSuccess: (updated) => qc.setQueryData(['me'], updated),
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });
  const busy = save.isPending ? save.variables : undefined;

  return (
    <View style={{ gap: spacing.md }}>
      <PremiumLabel />
      <T variant="tiny" muted>
        {t('premium.frameHint')}
      </T>
      <View style={styles.grid}>
        {list.slice(0, revealed).map(({ code }) => {
          const on = frame === code;
          return (
            <Pressable
              key={code}
              disabled={save.isPending}
              onPress={() => {
                playUiSound('tap');
                save.mutate(on ? null : code);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [{ width: tw }, pressed && { transform: [{ scale: 0.95 }] }]}
            >
              <LinearGradient colors={on ? ['#FFF1A8', '#F5B700', '#B87400'] : [colors.border, colors.border]} style={styles.ring}>
                <View style={[styles.tile, { height: tw - 4, backgroundColor: '#140B2B' }]}>
                  <Avatar avatarKey={`${avatar}|${code}`} size={tw * 0.6} />
                  {busy === code ? <ActivityIndicator color="#F5B700" style={StyleSheet.absoluteFill} /> : null}
                </View>
              </LinearGradient>
              <T style={[styles.name, { color: on ? colors.gold : colors.textMuted }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t(`premium.frames.${FRAME_NAMES[code]}`)}
              </T>
            </Pressable>
          );
        })}
      </View>
      <StoreLink empty={!list.length} />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  ring: { borderRadius: 14, padding: 2 },
  tile: { borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontFamily: fonts.medium, fontSize: 10.5, textAlign: 'center', marginTop: 4 },
});
