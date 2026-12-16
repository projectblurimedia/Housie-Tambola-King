import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar } from '@/components/Avatar';
import { formatRupees } from '@/components/Money';
import { HeaderStars } from '@/components/HeaderStars';
import { Row, T } from '@/components/ui';
import { settleUp } from '@/game/engine/settle';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { StandingRow } from '@/types/api';
import { NetAmount } from './StandingsList';

/**
 * ₹ Amount rooms: a "Split money" button under the standings that opens who pays whom, so every
 * player's +/− comes out even in the fewest payments. "Another way" re-pairs people (same count).
 * Amounts are for scoring only — players settle in cash among themselves outside the app.
 */
export function SettleUpButton({ rows, meId }: { rows: StandingRow[]; meId?: string }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const [open, setOpen] = useState(false);
  if (!rows.some((r) => Math.round(Number(r.net) * 100) !== 0)) return null;
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}>
        <LinearGradient colors={[heroGradient[1], heroGradient[2]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btn}>
          <View style={styles.btnIcon}>
            <Ionicons name="swap-horizontal" size={20} color="#3B1D00" />
          </View>
          <View style={{ flex: 1 }}>
            <T style={styles.btnTitle}>{t('settle.button')}</T>
            <T style={styles.btnSub} numberOfLines={1}>
              {t('settle.buttonSub')}
            </T>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#FDE68A" />
        </LinearGradient>
      </Pressable>
      <SettleModal open={open} onClose={() => setOpen(false)} rows={rows} meId={meId} borderColor={colors.border} />
    </>
  );
}

function SettleModal({ open, onClose, rows, meId }: { open: boolean; onClose: () => void; rows: StandingRow[]; meId?: string; borderColor: string }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const [seed, setSeed] = useState(0);
  const byId = useMemo(() => new Map(rows.map((r) => [r.userId, r])), [rows]);
  const plan = useMemo(() => settleUp(rows.map((r) => ({ id: r.userId, net: Number(r.net) })), seed), [rows, seed]);
  const sorted = useMemo(() => [...rows].filter((r) => Math.round(Number(r.net) * 100) !== 0).sort((a, b) => Number(b.net) - Number(a.net)), [rows]);
  const name = (id: string) => (id === meId ? t('common.you') : (byId.get(id)?.name ?? '?'));
  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
          <LinearGradient colors={[...heroGradient] as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
            <HeaderStars few />
            <View style={styles.headIcon}>
              <Ionicons name="swap-horizontal" size={22} color="#3B1D00" />
            </View>
            <T style={styles.headTitle}>{t('settle.title')}</T>
            <T style={styles.headSub}>{t('settle.sub', { count: plan.length })}</T>
            <Pressable onPress={onClose} hitSlop={8} style={styles.close} accessibilityLabel={t('common.close')}>
              <Ionicons name="close" size={18} color="#fff" />
            </Pressable>
          </LinearGradient>
          <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }} showsVerticalScrollIndicator={false}>
            {/* Everyone's +/− at a glance. */}
            <View style={styles.chips}>
              {sorted.map((r) => (
                <View key={r.userId} style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Avatar avatarKey={r.avatarKey} size={26} />
                  <T variant="small" numberOfLines={1} style={{ flexShrink: 1, fontFamily: fonts.semibold }}>
                    {name(r.userId)}
                  </T>
                  <NetAmount value={Number(r.net)} size={13} />
                </View>
              ))}
            </View>
            {plan.length === 0 ? (
              <T muted center>
                {t('settle.even')}
              </T>
            ) : (
              plan.map((p, i) => {
                const from = byId.get(p.from);
                const to = byId.get(p.to);
                const mine = p.from === meId || p.to === meId;
                return (
                  <View key={`${seed}-${i}`} style={[styles.pay, { backgroundColor: colors.surface, borderColor: mine ? colors.primary : colors.border, borderWidth: mine ? 2 : 1 }]}>
                    <View style={styles.side}>
                      <Avatar avatarKey={from?.avatarKey ?? 'a1'} size={40} />
                      <T variant="small" numberOfLines={1} center style={{ fontFamily: fonts.semibold }}>
                        {name(p.from)}
                      </T>
                      <T variant="tiny" center style={{ color: colors.error }}>
                        {t('settle.pays')}
                      </T>
                    </View>
                    <View style={styles.mid}>
                      <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.amount}>
                        <T style={styles.amountText}>{formatRupees(p.amount)}</T>
                      </LinearGradient>
                      <Row gap={2} style={{ justifyContent: 'center' }}>
                        <View style={[styles.dash, { backgroundColor: colors.border }]} />
                        <Ionicons name="arrow-forward" size={18} color={colors.primary} />
                      </Row>
                    </View>
                    <View style={styles.side}>
                      <Avatar avatarKey={to?.avatarKey ?? 'a1'} size={40} />
                      <T variant="small" numberOfLines={1} center style={{ fontFamily: fonts.semibold }}>
                        {name(p.to)}
                      </T>
                      <T variant="tiny" center style={{ color: colors.success }}>
                        {t('settle.gets')}
                      </T>
                    </View>
                  </View>
                );
              })
            )}
            {plan.length > 1 ? (
              <Pressable onPress={() => setSeed((s) => s + 1 + Math.floor(Math.random() * 1000))} style={({ pressed }) => [styles.again, { borderColor: colors.primary, opacity: pressed ? 0.7 : 1 }]}>
                <Ionicons name="refresh" size={18} color={colors.primary} />
                <T style={{ color: colors.primary, fontFamily: fonts.semibold }}>{t('settle.another')}</T>
              </Pressable>
            ) : null}
            <T variant="tiny" muted center>
              {t('settle.note')}
            </T>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(245,183,0,0.55)' },
  btnIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F5B700', alignItems: 'center', justifyContent: 'center' },
  btnTitle: { fontFamily: fonts.bold, fontSize: 16, color: '#fff' },
  btnSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  backdrop: { flex: 1, backgroundColor: 'rgba(3,7,18,0.6)', justifyContent: 'center', padding: spacing.md },
  sheet: { borderRadius: 22, overflow: 'hidden', maxHeight: '86%' },
  head: { alignItems: 'center', paddingTop: spacing.lg, paddingBottom: spacing.md, paddingHorizontal: spacing.xl, borderBottomWidth: 2, borderBottomColor: '#F5B700' },
  headIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F5B700', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  headTitle: { fontFamily: fonts.bold, fontSize: 19, color: '#fff' },
  headSub: { fontSize: 12, color: 'rgba(255,255,255,0.78)', textAlign: 'center', marginTop: 2 },
  close: { position: 'absolute', top: 12, right: 12, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingLeft: 4, paddingRight: 10, borderRadius: 999, borderWidth: 1, maxWidth: '100%' },
  pay: { flexDirection: 'row', alignItems: 'center', padding: spacing.sm, borderRadius: radius.lg },
  side: { width: 86, alignItems: 'center', gap: 2 },
  mid: { flex: 1, alignItems: 'center', gap: 6 },
  amount: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: '#FFF7CC' },
  amountText: { fontFamily: fonts.bold, fontSize: 16, color: '#3B1D00' },
  dash: { width: 40, height: 2, borderRadius: 1 },
  again: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderRadius: 999, borderWidth: 1.5 },
});
