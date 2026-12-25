import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T } from '@/components/ui';
import { GlassSheen } from '@/components/GlassSheen';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { withTap } from '@/services/sounds';
import { fonts, heroGradient, radius, spacing } from '@/theme';
import { mixHex } from '@/theme/colors';
import { StandingsList } from './StandingsList';

export interface StandingsLinkProps {
  roomId: string;
  meId?: string;
  roomName?: string;
}

/**
 * "Standings" on the between-games pop-ups (Choose tickets, the host's next game / play again), so a
 * player can look at the standings before deciding to play on or leave (owner, 2026-12-25). Opens a
 * tall sheet in the app theme with the room's standings. Not shown before the first game.
 */
export function StandingsLink({ roomId, meId, roomName }: StandingsLinkProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={withTap(() => setOpen(true))} accessibilityRole="button" style={({ pressed }) => [styles.btn, pressed && { transform: [{ scale: 0.98 }] }]}>
        <GlassSheen radius={radius.lg} />
        <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btnIcon}>
          <Ionicons name="podium" size={18} color="#3B1D00" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T variant="smallBold">{t('room.tabStandings')}</T>
          <T variant="tiny" muted numberOfLines={1}>
            {t('room.standingsHint')}
          </T>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#F5B700" />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={styles.back}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <LinearGradient colors={[mixHex(heroGradient[1], '#000000', 0.3), mixHex(heroGradient[0], '#000000', 0.45)]} style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
            <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
              <HeaderStars few avoid={(w, h) => [{ x1: 0, y1: 0, x2: w - 50, y2: h }]} />
              <GoldLine />
              <Ionicons name="podium" size={20} color="#FDE68A" />
              <T style={styles.title} numberOfLines={1}>
                {t('room.tabStandings')}
              </T>
              <Pressable onPress={withTap(() => setOpen(false))} hitSlop={10} style={styles.close} accessibilityLabel={t('common.close')}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </LinearGradient>
            <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }} showsVerticalScrollIndicator={false}>
              <StandingsList roomId={roomId} meId={meId} roomName={roomName} />
            </ScrollView>
          </LinearGradient>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.lg, overflow: 'hidden' },
  btnIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { height: '86%', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden', borderTopWidth: 1.5, borderColor: '#E9B949' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  title: { flex: 1, color: '#fff', fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24 },
  close: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)' },
});
