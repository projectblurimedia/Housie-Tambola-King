import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AurexIcon } from '@/components/AurexIcon';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { TicketView } from '@/components/TicketView';
import { Button, Row, T } from '@/components/ui';
import { roomService, type TicketOffer } from '@/services/roomService';
import { withTap } from '@/services/sounds';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { useWalletStore } from '@/state/walletStore';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { Cells } from '@/game/engine/ticket';

const EMPTY = new Set<number>();

/**
 * Choose your own tickets (owner, 2026-12-13): ten offered tickets — looking is free — tap to pick
 * (up to the room's max), 1 Aurex each (free with Premium); Refresh = ten new ones for 1 Aurex.
 * Taken once per game, like the normal picker. The server owns the offers and the charges.
 */
export function TicketChooser({ gameId, visible, onClose, onDone }: { gameId: string; visible: boolean; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const setWallet = useWalletStore((s) => s.set);
  const [offer, setOffer] = useState<TicketOffer | null>(null);
  const [picked, setPicked] = useState<number[]>([]);

  const apply = (o: TicketOffer) => {
    setOffer(o);
    setPicked([]);
    setWallet({ aurex: o.aurex });
  };
  const load = useMutation({ mutationFn: () => roomService.ticketOffer(gameId), onSuccess: apply, onError: (e) => { showToast({ variant: 'error', title: errorMessage(e) }); onClose(); } });
  const refresh = useMutation({ mutationFn: () => roomService.ticketOfferRefresh(gameId), onSuccess: apply, onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }) });
  const take = useMutation({
    mutationFn: () => roomService.takeOfferedTickets(gameId, picked),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me'] });
      qc.invalidateQueries({ queryKey: ['wallet'] });
      onDone();
    },
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });

  useEffect(() => {
    if (visible) {
      setOffer(null);
      load.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, gameId]);

  const max = offer?.max ?? 1;
  const cost = offer?.premium ? 0 : picked.length;
  const short = !!offer && cost > offer.aurex;
  const toggle = (i: number) =>
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : p.length >= max ? p : [...p, i]));
  const tickets = useMemo(() => (offer?.tickets ?? []) as Cells[], [offer]);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay, paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md }]}>
        <View style={[styles.card, { backgroundColor: 'transparent', borderColor: colors.border }]}>
          <GlassSheen radius={radius.xl} />
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
            <HeaderStars few />
            <GoldLine />
            <Ionicons name="ticket" size={18} color="#FDE68A" />
            <View style={{ flex: 1 }}>
              <T style={styles.title} numberOfLines={1}>
                {t('pick.title')}
              </T>
              <T variant="tiny" color="rgba(255,255,255,0.8)" numberOfLines={1}>
                {offer?.premium ? t('pick.premiumFree', { count: max }) : t('pick.subtitle', { count: max })}
              </T>
            </View>
            <View style={styles.balance}>
              <AurexIcon size={16} />
              <T style={styles.balanceText}>{offer?.aurex ?? '–'}</T>
            </View>
            <Pressable onPress={withTap(onClose)} hitSlop={8} style={styles.glassBtn} accessibilityLabel={t('common.close')}>
              <Ionicons name="close" size={18} color="#fff" />
            </Pressable>
          </LinearGradient>

          {!offer ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.primaryText ?? colors.primary} />
            </View>
          ) : (
            <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.sm }} showsVerticalScrollIndicator={false}>
              {tickets.map((cells, i) => {
                const on = picked.includes(i);
                const order = picked.indexOf(i) + 1;
                return (
                  <Pressable
                    key={`${offer.refreshes}-${i}`}
                    onPress={withTap(() => toggle(i))}
                    style={[styles.pick, { borderColor: on ? colors.gold : 'transparent', backgroundColor: on ? colors.surfaceAlt : 'transparent' }]}
                  >
                    <View pointerEvents="none">
                      <TicketView cells={cells} marked={EMPTY} compact />
                    </View>
                    <View style={[styles.check, { backgroundColor: on ? '#F5B700' : colors.surface, borderColor: on ? '#F5B700' : colors.border }]}>
                      {on ? (
                        <T style={styles.checkText}>{order}</T>
                      ) : (
                        <Ionicons name="add" size={16} color={colors.textMuted} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          <View style={[styles.foot, { borderTopColor: colors.border }]}>
            <Row gap={spacing.sm}>
              <Pressable
                onPress={withTap(() => refresh.mutate())}
                disabled={!offer || refresh.isPending || (offer?.aurex ?? 0) < 1}
                style={({ pressed }) => [styles.refresh, { borderColor: colors.border, backgroundColor: colors.surfaceAlt, opacity: !offer || (offer?.aurex ?? 0) < 1 ? 0.5 : pressed ? 0.8 : 1 }]}
              >
                {refresh.isPending ? (
                  <ActivityIndicator color={colors.primaryText ?? colors.primary} />
                ) : (
                  <>
                    <Ionicons name="refresh" size={18} color={colors.primaryText ?? colors.primary} />
                    <T variant="smallBold">{t('pick.refresh')}</T>
                    <AurexIcon size={15} />
                    <T variant="smallBold">1</T>
                  </>
                )}
              </Pressable>
              <View style={{ flex: 1 }}>
                <Button
                  title={picked.length ? (cost ? t('pick.takeCost', { count: picked.length, cost }) : t('pick.takeFree', { count: picked.length })) : t('pick.tapToPick')}
                  variant="gold"
                  icon="checkmark-circle"
                  disabled={!picked.length || short}
                  loading={take.isPending}
                  onPress={() => take.mutate()}
                />
              </View>
            </Row>
            {short ? (
              <T variant="tiny" center color={colors.error}>
                {t('pick.notEnough')}
              </T>
            ) : (
              <T variant="tiny" muted center>
                {t('pick.picked', { n: picked.length, max })}
              </T>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, paddingHorizontal: spacing.md, justifyContent: 'center' },
  card: { flexShrink: 1, borderRadius: radius.xl, borderWidth: 1, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: spacing.md, paddingVertical: 12 },
  title: { color: '#fff', fontFamily: fonts.semibold, fontSize: 16 },
  balance: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.5)' },
  balanceText: { color: '#FDE68A', fontFamily: fonts.bold, fontSize: 13, includeFontPadding: false },
  glassBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  loading: { height: 220, alignItems: 'center', justifyContent: 'center' },
  pick: { borderWidth: 2, borderRadius: radius.lg, padding: 4 },
  check: { position: 'absolute', right: -2, top: -2, width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#3B2300', fontFamily: fonts.bold, fontSize: 13, includeFontPadding: false },
  foot: { borderTopWidth: 1, padding: spacing.md, gap: 6 },
  refresh: { height: 48, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
});
