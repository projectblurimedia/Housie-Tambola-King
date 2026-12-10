import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from './ui';
import { fonts } from '@/theme';

/** "PREMIUM · admin preview" strip above the premium designs (only the admin sees them for now). */
export function PremiumLabel() {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <LinearGradient colors={['#FDE68A', '#F5B700', '#B45309']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pill}>
        <Ionicons name="diamond" size={11} color="#3B1D00" />
        <T style={styles.pillText}>{t('premium.label')}</T>
      </LinearGradient>
      <T variant="tiny" muted style={{ flex: 1 }} numberOfLines={2}>
        {t('premium.adminOnly')}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  pillText: { fontFamily: fonts.bold, fontSize: 11, color: '#3B1D00', letterSpacing: 0.8 },
});
