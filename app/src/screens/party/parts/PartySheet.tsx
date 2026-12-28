import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassSheen } from '@/components/GlassSheen';
import { GoldLine } from '@/components/HeaderStars';
import { T } from '@/components/ui';
import { heroGradient, spacing } from '@/theme';

/** A party pop-up that slides up from the bottom like Housie's Choose tickets / I'm ready (app theme, gold line). */
export function PartySheet({ visible, icon, title, sub, onClose, children }: { visible: boolean; icon: React.ComponentProps<typeof Ionicons>['name']; title: string; sub?: string; onClose?: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 7, tension: 70, useNativeDriver: true }).start();
  }, [visible, pop]);
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose ?? (() => undefined)} statusBarTranslucent>
      <Pressable style={[styles.sheetBack, { paddingBottom: spacing.lg + insets.bottom }]} onPress={onClose}>
        <Animated.View style={[styles.sheetCard, { opacity: pop, transform: [{ translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }) }] }]}>
          <Pressable onPress={() => undefined}>
            <GlassSheen radius={24} />
            <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sheetHead}>
              <GoldLine />
              <View style={styles.sheetHeadIcon}>
                <Ionicons name={icon} size={18} color="#3B1D00" />
              </View>
              <View style={{ flex: 1 }}>
                <T variant="h3" color="#fff" numberOfLines={1}>
                  {title}
                </T>
                {sub ? (
                  <T variant="small" color="rgba(255,255,255,0.82)" numberOfLines={2}>
                    {sub}
                  </T>
                ) : null}
              </View>
            </LinearGradient>
            <View style={{ padding: spacing.md, gap: spacing.md }}>{children}</View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}


const styles = StyleSheet.create({
  sheetBack: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: spacing.md, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheetCard: { borderRadius: 24, overflow: 'hidden', alignSelf: 'center', width: '100%', maxWidth: 400 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2 },
  sheetHeadIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
});
