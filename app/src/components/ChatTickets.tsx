import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TicketView, type TicketLook } from '@/components/TicketView';
import { T } from '@/components/ui';
import { fonts, heroGradient, radius, spacing } from '@/theme';
import { mixHex } from '@/theme/colors';
import type { ChatMessage } from '@/types/api';

type Shot = NonNullable<ChatMessage['data']>;

/**
 * A player's tickets sent from the Housie camera (owner, 2026-12-06): drawn from the shared numbers +
 * struck numbers, so it looks like a picture of the tickets but stays sharp and tiny. In the bubble:
 * the tickets small, one under another; tap = all of them full size.
 */
export function ChatTickets({ data, name, onLongPress }: { data: Shot; name: string; onLongPress?: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  // Drawn in the SENDER's ticket look (owner, 2026-12-11); older pictures without one: a plain look.
  const look: TicketLook = data.look ?? { set: null, theme: 'purple', strike: 'purple', shape: 'round' };
  const tickets = useMemo(() => data.tickets.map((tk) => ({ ...tk, marked: new Set(tk.marks) })), [data.tickets]);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} onLongPress={onLongPress} delayLongPress={350} style={styles.shot} accessibilityLabel={t('chat.ticketsOf', { name, game: data.gameNo })}>
        <View pointerEvents="none" style={{ gap: 4 }}>
          {tickets.map((tk) => (
            <TicketView key={tk.serial} cells={tk.cells} marked={tk.marked} label={`#${tk.serial}`} compact look={look} />
          ))}
        </View>
        <View style={styles.zoom}>
          <Ionicons name="expand" size={13} color="#fff" />
        </View>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        {/* the viewer in the app theme: the header sky and the theme's deep page colour */}
        <LinearGradient colors={[mixHex(heroGradient[1], '#000000', 0.3), mixHex(heroGradient[0], '#000000', 0.45)]} style={styles.viewer}>
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.viewerHead, { paddingTop: insets.top + 10 }]}>
            <Ionicons name="camera" size={20} color="#FDE68A" />
            <T style={styles.viewerTitle} numberOfLines={1}>
              {t('chat.ticketsOf', { name, game: data.gameNo })}
            </T>
            <Pressable onPress={() => setOpen(false)} hitSlop={10} style={styles.viewerClose} accessibilityLabel={t('common.close')}>
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>
            <LinearGradient colors={['rgba(253,230,138,0)', '#F5B700', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.goldLine} />
          </LinearGradient>
          <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.xl }}>
            {tickets.map((tk) => (
              <TicketView key={tk.serial} cells={tk.cells} marked={tk.marked} label={`#${tk.serial}`} look={look} />
            ))}
          </ScrollView>
        </LinearGradient>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  shot: { width: 250, borderRadius: radius.md, overflow: 'hidden' },
  zoom: { position: 'absolute', right: 4, top: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  viewer: { flex: 1 },
  viewerHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  viewerTitle: { flex: 1, color: '#fff', fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  goldLine: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1.5 },
  viewerClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
});
