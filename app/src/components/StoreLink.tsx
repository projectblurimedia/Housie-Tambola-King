import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { T } from '@/components/ui';
import { DiamondArt } from '@/components/PremiumIcons';
import { withTap } from '@/services/sounds';
import { fonts, heroGradient } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

/**
 * Under every look picker: more looks in the Store (owned looks are shown above it; the rest are
 * bought there for a day, a week, a month or for good).
 */
export function StoreLink({ empty }: { empty?: boolean }) {
  const { t } = useTranslation();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <Pressable onPress={withTap(() => nav.navigate('Store'))} style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]} accessibilityRole="button">
      <LinearGradient colors={[heroGradient[0], heroGradient[1], heroGradient[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <DiamondArt size={34} />
        <View style={{ flex: 1 }}>
          <T style={styles.title}>{t(empty ? 'store.linkEmpty' : 'store.linkMore')}</T>
          <T variant="tiny" color="rgba(255,255,255,0.8)">
            {t('store.linkHint')}
          </T>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#FDE68A" />
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)', overflow: 'hidden' },
  title: { color: '#FFFFFF', fontFamily: fonts.semibold, fontSize: 14.5 },
});
