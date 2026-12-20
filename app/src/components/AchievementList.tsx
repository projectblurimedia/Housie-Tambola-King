import { GlassSheen } from '@/components/GlassSheen';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { T } from './ui';
import { NameBadge } from './NameBadge';
import { profileService } from '@/services/profileService';
import { playUiSound } from '@/services/sounds';
import { radius, spacing, useThemeColors } from '@/theme';

export const achievementsKey = ['achievements'] as const;

export function useAchievements(enabled = true) {
  return useQuery({ queryKey: achievementsKey, queryFn: () => profileService.achievements(), staleTime: 60_000, enabled });
}

/**
 * Free name badges earned by playing (owner, 2026-12-16): every player sees all of them with their
 * progress; an earned one can be worn like a premium badge (tap again to take it off).
 */
export function AchievementList({
  worn,
  busy,
  disabled,
  onWear,
}: {
  worn: string | null | undefined;
  busy?: string | null;
  disabled?: boolean;
  onWear: (code: string) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const q = useAchievements();
  const list = q.data ?? [];
  const earned = list.filter((a) => a.earned).length;

  return (
    <View style={[styles.card, { backgroundColor: 'transparent', borderColor: colors.border }]}>
      <GlassSheen radius={radius.lg} />
      <View style={styles.head}>
        <LinearGradient colors={['#FFE9A3', '#F5B700', '#B87400']} style={styles.headIcon}>
          <Ionicons name="medal" size={16} color="#3B2300" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T variant="bodyMedium">{t('achievements.title')}</T>
          <T variant="tiny" muted>
            {t('achievements.sub')}
          </T>
        </View>
        {list.length ? (
          <View style={[styles.count, { backgroundColor: colors.surfaceAlt }]}>
            <T variant="tiny" style={{ fontWeight: '700' }}>
              {earned}/{list.length}
            </T>
          </View>
        ) : null}
      </View>
      {q.isLoading ? <ActivityIndicator color={colors.primaryText ?? colors.primary} style={{ marginVertical: spacing.md }} /> : null}
      {list.map((a) => {
        const on = worn === a.code;
        const pct = Math.min(1, a.have / a.goal);
        return (
          <Pressable
            key={a.code}
            disabled={!a.earned || disabled}
            onPress={() => {
              playUiSound('tap');
              onWear(a.code);
            }}
            style={({ pressed }) => [
              styles.row,
              { borderColor: on ? '#F5B700' : colors.border, backgroundColor: on ? 'rgba(245,183,0,0.10)' : colors.surfaceAlt },
              pressed && { transform: [{ scale: 0.98 }] },
            ]}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, disabled: !a.earned }}
          >
            <View style={[styles.badgeBox, !a.earned && { opacity: 0.4 }]}>
              <NameBadge code={a.code} size="sm" center />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <T variant="small" numberOfLines={1}>
                {t(`achievements.goal.${a.kind}`, { count: a.goal })}
              </T>
              <View style={[styles.track, { backgroundColor: colors.border }]}>
                <LinearGradient
                  colors={a.earned ? ['#FDE68A', '#F5B700'] : [colors.primaryLight, colors.primary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.fill, { width: `${Math.max(4, pct * 100)}%` }]}
                />
              </View>
              <T variant="tiny" muted>
                {a.earned ? (on ? t('achievements.wearing') : t('achievements.tapToWear')) : `${Math.min(a.have, a.goal)} / ${a.goal}`}
              </T>
            </View>
            {busy === a.code ? (
              <ActivityIndicator color="#F5B700" />
            ) : (
              <Ionicons
                name={on ? 'checkmark-circle' : a.earned ? 'ellipse-outline' : 'lock-closed'}
                size={20}
                color={on ? '#F5B700' : a.earned ? colors.textMuted : colors.textMuted}
              />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  count: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.md, borderWidth: 1.5, padding: spacing.sm },
  badgeBox: { width: 112, alignItems: 'center' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
});
