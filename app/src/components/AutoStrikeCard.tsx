import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { Button, T } from '@/components/ui';
import { ConfirmModal } from '@/components/ConfirmModal';
import { GlassSheen } from '@/components/GlassSheen';
import { useAutoStrike, useBuyAutoStrike } from '@/services/autoStrike';
import { radius, spacing, useThemeColors } from '@/theme';

const DAY = 24 * 3600_000;

/** "Ends Thu 24 Dec, 9:30 pm" style end time. */
export function autoEndsAt(until: string): string {
  const d = new Date(until);
  return `${d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}

/**
 * Profile card for the Auto strike pass (owner, 2026-12-24): what it does, whether it is included
 * (admin / free account / Premium), the live time left on a bought pass, and Buy / Add 24 hours.
 */
export function AutoStrikeCard() {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const auto = useAutoStrike();
  const { buy, buying } = useBuyAutoStrike();
  const [ask, setAsk] = useState(false);
  const [now, setNow] = useState(Date.now());
  const price = auto.price ?? 25;
  const pass = auto.reason === 'pass' && auto.until ? new Date(auto.until).getTime() : 0;
  const left = pass ? Math.max(0, pass - now) : 0;
  const live = auto.ok && auto.reason === 'pass' && left > 0;
  const included = auto.ok && (auto.reason === 'admin' || auto.reason === 'free' || auto.reason === 'premium');

  // Tick every 30 s while a pass runs, so the time left stays right.
  useEffect(() => {
    if (!pass) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [pass]);

  const h = Math.floor(left / 3600_000);
  const m = Math.floor((left % 3600_000) / 60_000);
  const leftText = h > 0 ? t('profile.autoLeft', { h, m }) : t('profile.autoLeftMin', { m: Math.max(1, m) });
  const why = auto.reason === 'premium' ? t('profile.autoWhyPremium') : auto.reason === 'admin' ? t('profile.autoWhyAdmin') : t('profile.autoWhyFree');

  return (
    <View style={[styles.card, { marginTop: spacing.sm }]}>
      <GlassSheen radius={radius.lg} />
      <View style={styles.row}>
        <LinearGradient colors={['#7C2D12', '#EA580C', '#FBBF24']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
          <Ionicons name="flash" size={22} color="#fff" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T variant="smallBold" color={colors.text}>
            {t('profile.autoTitle')}
          </T>
          <T variant="tiny" muted numberOfLines={2}>
            {t('profile.autoDesc')}
          </T>
        </View>
        {included ? (
          <View style={[styles.pill, { borderColor: '#34D399' }]}>
            <Ionicons name="checkmark-circle" size={14} color="#34D399" />
            <T variant="tiny" color="#34D399">
              {t('profile.autoIncluded')}
            </T>
          </View>
        ) : null}
      </View>

      {included ? (
        <T variant="tiny" muted style={{ marginTop: spacing.sm }}>
          {why}
        </T>
      ) : live ? (
        <View style={{ marginTop: spacing.sm }}>
          <View style={styles.between}>
            <T variant="smallBold" color="#FBBF24">
              ⏱ {leftText}
            </T>
            <T variant="tiny" muted>
              {t('profile.autoEnds', { time: autoEndsAt(auto.until!) })}
            </T>
          </View>
          <View style={[styles.track, { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
            <LinearGradient colors={['#EA580C', '#FBBF24']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${Math.max(3, Math.min(100, (left / DAY) * 100))}%` }]} />
          </View>
        </View>
      ) : (
        <T variant="tiny" muted style={{ marginTop: spacing.sm }}>
          {t('profile.autoOff', { price })}
        </T>
      )}

      {!included ? (
        <Button small variant="gold" icon="flash" title={live ? t('profile.autoAdd', { price }) : t('profile.autoBuy', { price })} onPress={() => setAsk(true)} style={{ marginTop: spacing.sm }} />
      ) : null}

      <ConfirmModal
        visible={ask}
        icon="flash"
        title={t('game.autoBuyTitle')}
        message={live ? t('profile.autoAddMsg', { price }) : t('game.autoBuyMsg', { price })}
        confirmLabel={t('game.autoBuyGo', { price })}
        loading={buying}
        onConfirm={async () => {
          if (await buy()) setAsk(false);
        }}
        onCancel={() => setAsk(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: spacing.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  track: { height: 6, borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
});
