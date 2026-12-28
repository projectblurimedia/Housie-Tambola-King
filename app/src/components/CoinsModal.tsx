import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View , ScrollView, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { CoinIcon } from '@/components/CoinIcon';
import { AurexIcon } from '@/components/AurexIcon';
import { Rays } from '@/components/Wordmark';
import { AurexShop } from '@/components/AurexShop';
import { RewardedCoins } from '@/components/RewardedCoins';
import { Button, Row, T } from '@/components/ui';
import { fonts, heroGradient, spacing } from '@/theme';
import { GlassSheen } from '@/components/GlassSheen';
import { GoldLine } from '@/components/HeaderStars';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { withTap } from '@/services/sounds';

/**
 * Profile → Coins (owner, 2026-12-08): my play coins, what they are for, and "Add more coins —
 * coming soon". Coins have no money value; buying coins is not built.
 */
export function CoinsModal({ visible, coins, onClose, aurex = false }: { visible: boolean; coins: number; onClose: () => void; aurex?: boolean }) {
  const { t } = useTranslation();
  const pop = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 7, tension: 70, useNativeDriver: true }).start();
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 16000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [visible, pop, spin]);
  // aurex: the same window for the Store currency (owner, 2026-12-12) — balance, what it is for, coming soon.
  const winH = useWindowDimensions().height;
  const [info, setInfo] = useState(false);
  useEffect(() => {
    if (visible) setInfo(false);
  }, [visible]);
  const rows: { icon: React.ComponentProps<typeof Ionicons>['name']; text: string }[] = aurex
    ? [
        { icon: 'diamond', text: t('aurex.what') },
        { icon: 'color-palette', text: t('aurex.looks') },
        { icon: 'shield-checkmark', text: t('aurex.noWin') },
      ]
    : [
        { icon: 'game-controller', text: t('coins.useRooms') },
        { icon: 'trophy', text: t('coins.useWin') },
        { icon: 'shield-checkmark', text: t('coins.noMoney') },
      ];
  const soonCard = (
    <View style={styles.soon}>
      <Row gap={8}>
        <Ionicons name="add-circle" size={20} color="#FDE68A" />
        <T style={styles.soonTitle}>{aurex ? t('aurex.buy') : t('coins.addMore')}</T>
      </Row>
      <View style={styles.soonPill}>
        <T variant="tiny" color="#3B1D00" style={{ fontFamily: fonts.bold, letterSpacing: 1 }}>
          {t('coins.comingSoon').toUpperCase()}
        </T>
      </View>
    </View>
  );
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.back} onPress={onClose}>
        <Animated.View style={{ width: '100%', opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }}>
          <Pressable>
            <View style={styles.card}>
              <GlassSheen radius={26} />
              <ScrollView style={{ maxHeight: winH * 0.84 }} contentContainerStyle={{ paddingBottom: spacing.lg }} showsVerticalScrollIndicator={false} bounces={false}>
                <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
                  <View style={styles.rays} pointerEvents="none">
                    <Animated.View style={{ transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
                      <Rays size={900} opacity={0.14} count={28} />
                    </Animated.View>
                  </View>
                  {aurex ? <AurexIcon size={72} /> : <CoinIcon size={72} />}
                  <T style={styles.amount} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {coins.toLocaleString('en-IN')}
                  </T>
                  <T variant="small" color="rgba(255,255,255,0.85)">
                    {aurex ? t('aurex.yours') : t('coins.yourCoins')}
                  </T>
                  <GoldLine />
                </LinearGradient>
                <View style={styles.body}>
                  {info ? (
                    <View style={styles.list}>
                      {rows.map((r) => (
                        <Row key={r.icon} gap={10}>
                          <View style={styles.rowIcon}>
                            <Ionicons name={r.icon} size={14} color="#FDE68A" />
                          </View>
                          <T variant="small" color="#fff" style={{ flex: 1 }}>
                            {r.text}
                          </T>
                        </Row>
                      ))}
                    </View>
                  ) : null}
                  {aurex ? <AurexShop onNone={soonCard} /> : <RewardedCoins fallback={soonCard} />}
                  <View style={{ alignSelf: 'stretch', marginTop: spacing.md }}>
                    <Button title={t('common.ok')} onPress={onClose} />
                  </View>
                </View>
              </ScrollView>
              {/* What it is for sits behind an ⓘ button (owner, 2026-12-14), not shown straight away. */}
              <Pressable onPress={withTap(() => setInfo((v) => !v))} hitSlop={10} style={[styles.close, styles.info, info && styles.infoOn]} accessibilityLabel={t('common.info')}>
                <Ionicons name={info ? 'information' : 'information-circle-outline'} size={info ? 20 : 19} color={info ? '#3B1D00' : '#fff'} />
              </Pressable>
              <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityLabel={t('common.close')}>
                <Ionicons name="close" size={18} color="#fff" />
              </Pressable>
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(3,7,18,0.72)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  card: { borderRadius: 26, overflow: 'hidden' },
  head: { alignItems: 'center', paddingTop: spacing.xl, paddingBottom: spacing.lg, overflow: 'hidden' },
  body: { paddingHorizontal: spacing.lg, alignItems: 'center' },
  // Centred on the card and big enough to reach every corner however tall the card grows (owner, 2026-12-14).
  rays: { position: 'absolute', top: '50%', left: '50%', marginTop: -450, marginLeft: -450 },
  close: { position: 'absolute', top: 12, right: 12, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  info: { right: undefined, left: 12 },
  infoOn: { backgroundColor: '#FDE68A', borderColor: '#FDE68A' },
  amount: { fontFamily: fonts.display, fontSize: 40, lineHeight: 50, color: '#FDE68A', marginTop: 8 },
  list: { alignSelf: 'stretch', gap: 10, marginTop: spacing.lg, padding: spacing.md, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  rowIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(253,230,138,0.15)' },
  soon: { alignSelf: 'stretch', marginTop: spacing.md, padding: spacing.md, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)', alignItems: 'center', gap: 8 },
  soonTitle: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: '#fff' },
  soonPill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: '#F5B700' },
});
