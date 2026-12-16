import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { T } from './ui';
import { NameBadge } from './NameBadge';
import { PremiumLabel } from './PremiumLabel';
import { useMe } from '@/hooks/useMe';
import { useReveal } from '@/hooks/useReveal';
import { profileService } from '@/services/profileService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { playUiSound } from '@/services/sounds';
import { ALL_BADGES, isAchievementBadge } from '@/theme/premiumBadges';
import { AchievementList } from './AchievementList';
import { splitAvatarKey } from '@/theme/premiumFrames';
import { useLookAccess } from '@/services/lookAccess';
import { StoreLink } from './StoreLink';
import { spacing, useThemeColors } from '@/theme';

/** Profile → Name badge (premium): the pill shown beside my name everywhere; tap to wear, tap again to take off. */
export function BadgePicker() {
  const { can } = useLookAccess();
  const list = ALL_BADGES.filter((x) => !isAchievementBadge(x.code) && can('badge', x.code));
  const revealed = useReveal(list.length, true, 40, 4);
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { width } = useWindowDimensions();
  const qc = useQueryClient();
  const me = useMe();
  const { badge } = splitAvatarKey(me.data?.avatarKey);
  // Two a row: from the grid's measured width (the screen width ignored the card border, so two tiles
  // were 2 px too wide and wrapped one a row).
  const [gridW, setGridW] = useState(width - spacing.lg * 2 - spacing.md * 2 - 4);
  const tw = Math.floor((gridW - spacing.sm) / 2) - 1;
  const save = useMutation({
    mutationFn: (b: string | null) => profileService.setBadge(b),
    onSuccess: (updated) => qc.setQueryData(['me'], updated),
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });
  const busy = save.isPending ? save.variables : undefined;

  return (
    <View style={{ gap: spacing.md }}>
      <AchievementList worn={badge} busy={busy} disabled={save.isPending} onWear={(c) => save.mutate(badge === c ? null : c)} />
      <PremiumLabel />
      <T variant="tiny" muted>
        {t('premium.badgeHint')}
      </T>
      <View style={styles.grid} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
        {list.slice(0, revealed).map(({ code }) => {
          const on = badge === code;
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
              style={({ pressed }) => [{ width: tw }, pressed && { transform: [{ scale: 0.96 }] }]}
            >
              <LinearGradient colors={on ? ['#FFF1A8', '#F5B700', '#B87400'] : [colors.border, colors.border]} style={styles.ring}>
                <View style={[styles.tile, { backgroundColor: '#140B2B' }]}>
                  <NameBadge code={code} size="sm" center />
                  {busy === code ? <ActivityIndicator color="#F5B700" style={StyleSheet.absoluteFill} /> : null}
                </View>
              </LinearGradient>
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
  tile: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', paddingHorizontal: 6 },
});
