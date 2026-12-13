import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HeaderStars } from '@/components/HeaderStars';
import { ShinyBorder } from '@/components/ShinyBorder';
import { Button, Row, Screen, T } from '@/components/ui';
import { premiumService, type PremiumInfo } from '@/services/premiumService';
import { withTap } from '@/services/sounds';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { THEME_PACKS } from '@/theme/themePacks';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { ScreenProps } from '@/navigation/types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const PERKS: [IconName, string, readonly [string, string]][] = [
  ['ban', 'subscription.perkAds', ['#F87171', '#B91C1C']],
  ['ticket', 'subscription.perkTickets', ['#FDE68A', '#D97706']],
  ['color-palette', 'subscription.perkPack', ['#F472B6', '#9333EA']],
  ['heart', 'subscription.perkSupport', ['#60A5FA', '#4338CA']],
];

const FALLBACK_PLANS: PremiumInfo['plans'] = [
  { code: 'X05', period: 'month', price: 49, active: false },
  { code: 'X06', period: 'year', price: 399, active: false },
];

/**
 * Profile → Premium (owner, 2026-12-13): what Premium gives — no ads, picked tickets free, one
 * theme pack of your choice — the monthly / yearly plans, and for members the pack choice.
 * Buying opens with the Play subscription; until then the buttons say Coming soon.
 */
export function PremiumScreen(_: ScreenProps<'Premium'>) {
  const { t, i18n } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const info = useQuery({ queryKey: ['premium'], queryFn: premiumService.mine });
  const choose = useMutation({
    mutationFn: (code: string) => premiumService.choosePack(code),
    onSuccess: (d) => {
      qc.setQueryData(['premium'], d);
      qc.invalidateQueries({ queryKey: ['me'] });
      showToast({ variant: 'success', title: t('subscription.packChosen') });
    },
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });
  const d = info.data;
  const plans = d?.plans?.length ? d.plans : FALLBACK_PLANS;
  const until = d?.until ? new Date(d.until).toLocaleDateString(i18n.language === 'te' ? 'te-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  return (
    <Screen scroll title={t('subscription.title')}>
      {/* Hero */}
      <ShinyBorder radius={22} width={2.5}>
        <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <HeaderStars few />
          <LinearGradient colors={['#FDE68A', '#F472B6', '#9333EA']} style={styles.heroIcon}>
            <Ionicons name="star" size={30} color="#fff" />
          </LinearGradient>
          <T style={styles.heroTitle}>{t('subscription.heroTitle')}</T>
          <T variant="small" color="rgba(255,255,255,0.85)" center>
            {d?.active ? t('subscription.activeUntil', { date: until }) : t('subscription.heroLine')}
          </T>
        </LinearGradient>
      </ShinyBorder>

      {/* Perks */}
      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        {PERKS.map(([icon, key, grad]) => (
          <View key={key} style={[styles.perk, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <LinearGradient colors={grad} style={styles.perkIcon}>
              <Ionicons name={icon} size={18} color="#fff" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <T variant="bodyMedium">{t(`${key}`)}</T>
              <T variant="tiny" muted>
                {t(`${key}Hint`)}
              </T>
            </View>
            {d?.active ? <Ionicons name="checkmark-circle" size={20} color={colors.success} /> : null}
          </View>
        ))}
      </View>

      {/* Members: choose the theme pack */}
      {d?.active ? (
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <T variant="h3">{t('subscription.choosePack')}</T>
          <T variant="tiny" muted>
            {t('subscription.choosePackHint')}
          </T>
          <View style={styles.packs}>
            {THEME_PACKS.map((pk) => {
              const on = d.pack === pk.code;
              return (
                <Pressable
                  key={pk.code}
                  onPress={withTap(() => (on ? undefined : choose.mutate(pk.code)))}
                  disabled={choose.isPending}
                  style={({ pressed }) => [styles.pack, { borderColor: on ? '#F5B700' : 'transparent' }, pressed && { transform: [{ scale: 0.96 }] }]}
                >
                  <LinearGradient colors={[pk.hero[1], pk.hero[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.packFill}>
                    <T style={styles.packName} numberOfLines={2}>
                      {t(`appTheme.pk_${pk.id}`)}
                    </T>
                    {on ? (
                      <View style={styles.packTick}>
                        <Ionicons name="checkmark" size={12} color="#3B2300" />
                      </View>
                    ) : null}
                  </LinearGradient>
                </Pressable>
              );
            })}
          </View>
          {choose.isPending ? <ActivityIndicator color={colors.primary} /> : null}
          {d.pack ? (
            <T variant="tiny" muted center>
              {t('subscription.applyInStore')}
            </T>
          ) : null}
        </View>
      ) : (
        <>
          {/* Plans */}
          <Row gap={spacing.sm} style={{ marginTop: spacing.lg, alignItems: 'stretch' }}>
            {plans.map((pl) => (
              <View key={pl.code} style={[styles.plan, { backgroundColor: colors.surface, borderColor: pl.period === 'year' ? '#F5B700' : colors.border }]}>
                {pl.period === 'year' ? (
                  <View style={styles.best}>
                    <T style={styles.bestText}>{t('subscription.bestValue')}</T>
                  </View>
                ) : null}
                <T variant="small" muted>
                  {pl.period === 'year' ? t('subscription.yearly') : t('subscription.monthly')}
                </T>
                <T style={[styles.price, { color: colors.text }]}>₹{pl.price}</T>
                <T variant="tiny" muted>
                  {pl.period === 'year' ? t('subscription.perYear') : t('subscription.perMonth')}
                </T>
              </View>
            ))}
          </Row>
          <Button
            title={t('subscription.comingSoon')}
            variant="gold"
            icon="star"
            style={{ marginTop: spacing.md }}
            onPress={() => showToast({ variant: 'info', title: t('subscription.comingSoonToast') })}
          />
          <T variant="tiny" muted center style={{ marginTop: 6 }}>
            {t('subscription.note')}
          </T>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, padding: spacing.lg, borderRadius: 19.5, overflow: 'hidden' },
  heroIcon: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  heroTitle: { color: '#FDE68A', fontFamily: fonts.bold, fontSize: 22, lineHeight: 30 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1 },
  perkIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  plan: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: spacing.md, borderRadius: radius.lg, borderWidth: 1.5 },
  best: { position: 'absolute', top: -10, backgroundColor: '#F5B700', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  bestText: { fontFamily: fonts.bold, fontSize: 10, color: '#3B2300', includeFontPadding: false },
  price: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 34 },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pack: { width: '31.6%', borderWidth: 2, borderRadius: 14 },
  packFill: { height: 64, borderRadius: 12, padding: 8, justifyContent: 'flex-end' },
  packName: { color: '#fff', fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 },
  packTick: { position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#F5B700', alignItems: 'center', justifyContent: 'center' },
});
