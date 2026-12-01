import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { IconButton, T } from '@/components/ui';
import { SoundSwitches } from '@/components/SoundSwitches';
import { withTap } from '@/services/sounds';
import type { PartyKind } from '@/services/partyService';
import { fonts, radius, spacing, useThemeColors } from '@/theme';
import { PARTY_LOOK } from './Premium';

/**
 * A party game's header menu (owner, 2026-12-01): one ⋮ button at the top right opens a card with
 * the game's options — rules, the four sound switches, and Leave game while you are in one.
 */
export function PartyMenu({ kind, onRules, onLeave }: { kind: PartyKind; onRules: () => void; onLeave?: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const look = PARTY_LOOK[kind];
  const [open, setOpen] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!open) return;
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, friction: 8, tension: 90, useNativeDriver: true }).start();
  }, [open, anim]);
  const close = () =>
    Animated.timing(anim, { toValue: 0, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => setOpen(false));
  const then = (fn: () => void) => () => {
    setOpen(false);
    setTimeout(fn, 120);
  };

  return (
    <>
      <IconButton icon="ellipsis-vertical" color="#fff" onPress={() => setOpen(true)} accessibilityLabel={t('party.menu')} />
      <Modal visible={open} transparent animationType="none" onRequestClose={close} statusBarTranslucent>
        <Pressable style={styles.overlay} onPress={close}>
          <Animated.View
            style={[
              styles.card,
              { top: insets.top + 64, backgroundColor: colors.surface, borderColor: colors.border },
              {
                opacity: anim,
                transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }, { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }],
              },
            ]}
          >
            <Pressable onPress={(e) => e.stopPropagation()}>
              <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
                <T style={{ fontSize: 18, lineHeight: 24 }} maxFontSizeMultiplier={1}>
                  {look.emoji}
                </T>
                <T style={styles.headTitle} numberOfLines={1}>
                  {t(`party.${kind}.title`)}
                </T>
              </LinearGradient>
              <View style={{ padding: spacing.md, gap: spacing.sm }}>
                <Pressable onPress={withTap(then(onRules))} style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}>
                  <LinearGradient colors={look.colors} style={styles.itemIcon}>
                    <Ionicons name="book" size={16} color="#fff" />
                  </LinearGradient>
                  <T variant="bodyMedium" style={{ flex: 1 }}>
                    {t('party.rules')}
                  </T>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
                <View style={[styles.rule, { backgroundColor: colors.border }]} />
                <SoundSwitches variant="rows" />
                {onLeave ? (
                  <>
                    <View style={[styles.rule, { backgroundColor: colors.border }]} />
                    <Pressable onPress={withTap(then(onLeave))} style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}>
                      <View style={[styles.itemIcon, { backgroundColor: '#B91C1C' }]}>
                        <Ionicons name="exit-outline" size={16} color="#fff" />
                      </View>
                      <T variant="bodyMedium" color="#F87171" style={{ flex: 1 }}>
                        {t('party.leaveGame')}
                      </T>
                    </Pressable>
                  </>
                ) : null}
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  card: { position: 'absolute', right: spacing.md, width: 290, borderRadius: radius.lg + 4, borderWidth: 1, overflow: 'hidden', elevation: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.md, paddingVertical: 12 },
  headTitle: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20, color: '#fff', flex: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 6 },
  itemIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  rule: { height: 1, marginVertical: 2 },
});
