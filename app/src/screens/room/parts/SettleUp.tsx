import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PageBackground } from '@/components/PageBackground';
import { Modal, PixelRatio, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { Avatar } from '@/components/Avatar';
import { formatRupees } from '@/components/Money';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { BackButton, T } from '@/components/ui';
import { canSharePictures, sharePng } from '@/components/StandingsShare';
import { settleUp, type Transfer } from '@/game/engine/settle';
import { showToast } from '@/state/toastStore';
import { playUiSound } from '@/services/sounds';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { StandingRow } from '@/types/api';

/**
 * ₹ Amount rooms: a "Split money" card above the standings opens a full page of who pays whom, so
 * every player's +/− comes out even in the fewest payments. "Another way" re-pairs people (same
 * count); the header's share button sends the plan as a picture. Amounts are for scoring only —
 * players settle in cash among themselves outside the app.
 */
export function SettleUpButton({ rows, meId, roomName }: { rows: StandingRow[]; meId?: string; roomName?: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!rows.some((r) => Math.round(Number(r.net) * 100) !== 0)) return null;
  return (
    <>
      <Pressable
        onPress={() => {
          playUiSound('tap');
          setOpen(true);
        }}
        style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}
      >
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
      {open ? <SettlePage onClose={() => setOpen(false)} rows={rows} meId={meId} roomName={roomName} /> : null}
    </>
  );
}

function SettlePage({ onClose, rows, meId, roomName }: { onClose: () => void; rows: StandingRow[]; meId?: string; roomName?: string }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const [seed, setSeed] = useState(0);
  const byId = useMemo(() => new Map(rows.map((r) => [r.userId, r])), [rows]);
  const plan = useMemo(() => settleUp(rows.map((r) => ({ id: r.userId, net: Number(r.net) })), seed), [rows, seed]);
  const name = (id: string) => (id === meId ? t('common.you') : (byId.get(id)?.name ?? '?'));
  const pic = useSettlePicture(plan, (id) => byId.get(id)?.name ?? '?', roomName);

  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageBackground />
        <LinearGradient colors={[...heroGradient] as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.head, { paddingTop: insets.top + 10 }]}>
          <HeaderStars few />
          <View style={styles.side42}>
            <BackButton onPress={onClose} accessibilityLabel={t('common.back')} />
          </View>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <T style={styles.headTitle} numberOfLines={1}>
              {t('settle.title')}
            </T>
            <T style={styles.headSub} numberOfLines={1}>
              {t('settle.sub', { count: plan.length })}
            </T>
          </View>
          <View style={styles.side42}>
            {plan.length ? (
              <Pressable
                onPress={() => {
                  playUiSound('tap');
                  pic.share();
                }}
                disabled={pic.busy}
                hitSlop={8}
                accessibilityLabel={t('common.share')}
                style={({ pressed }) => [styles.round, (pressed || pic.busy) && { opacity: 0.7 }]}
              >
                <Ionicons name="share-social" size={19} color="#fff" />
              </Pressable>
            ) : null}
          </View>
        </LinearGradient>
        <GoldLine />
        <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: insets.bottom + spacing.xl }} showsVerticalScrollIndicator={false}>
          {plan.length === 0 ? (
            <T muted center style={{ marginTop: spacing.xl }}>
              {t('settle.even')}
            </T>
          ) : (
            plan.map((p, i) => {
              const from = byId.get(p.from);
              const to = byId.get(p.to);
              const mine = p.from === meId || p.to === meId;
              return (
                <LinearGradient
                  key={`${seed}-${i}`}
                  colors={mine ? [heroGradient[1], heroGradient[2]] : [colors.surface, colors.surfaceAlt]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.pay, { borderColor: mine ? '#F5B700' : colors.border }]}
                >
                  <View style={[styles.num, { backgroundColor: mine ? '#F5B700' : colors.primary }]}>
                    <T style={[styles.numText, { color: mine ? '#3B1D00' : '#fff' }]} maxFontSizeMultiplier={1}>
                      {i + 1}
                    </T>
                  </View>
                  <View style={styles.sideCol}>
                    <View style={[styles.ring, { borderColor: '#F87171' }]}>
                      <Avatar avatarKey={from?.avatarKey ?? 'a1'} size={46} />
                    </View>
                    <T variant="small" numberOfLines={1} center style={{ fontFamily: fonts.semibold, color: mine ? '#fff' : colors.text, alignSelf: 'stretch' }}>
                      {name(p.from)}
                    </T>
                    <View style={[styles.tag, { backgroundColor: 'rgba(239,68,68,0.16)' }]}>
                      <T variant="tiny" style={{ color: mine ? '#FCA5A5' : colors.error, fontFamily: fonts.semibold }}>
                        {t('settle.pays')}
                      </T>
                    </View>
                  </View>
                  <View style={styles.mid}>
                    <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.amount}>
                      <T style={styles.amountText} numberOfLines={1} maxFontSizeMultiplier={1}>
                        {formatRupees(p.amount)}
                      </T>
                    </LinearGradient>
                    <View style={styles.flow}>
                      <View style={[styles.dot, { backgroundColor: '#F87171' }]} />
                      <LinearGradient colors={['#F87171', mine ? '#FDE68A' : colors.primary, '#4ADE80']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.line} />
                      <Ionicons name="caret-forward" size={14} color="#22C55E" style={{ marginLeft: -3 }} />
                    </View>
                  </View>
                  <View style={styles.sideCol}>
                    <View style={[styles.ring, { borderColor: '#4ADE80' }]}>
                      <Avatar avatarKey={to?.avatarKey ?? 'a1'} size={46} />
                    </View>
                    <T variant="small" numberOfLines={1} center style={{ fontFamily: fonts.semibold, color: mine ? '#fff' : colors.text, alignSelf: 'stretch' }}>
                      {name(p.to)}
                    </T>
                    <View style={[styles.tag, { backgroundColor: 'rgba(34,197,94,0.16)' }]}>
                      <T variant="tiny" style={{ color: mine ? '#86EFAC' : colors.success, fontFamily: fonts.semibold }}>
                        {t('settle.gets')}
                      </T>
                    </View>
                  </View>
                </LinearGradient>
              );
            })
          )}
          {plan.length > 1 ? (
            <Pressable
              onPress={() => {
                playUiSound('tap');
                setSeed((s) => s + 1 + Math.floor(Math.random() * 1000));
              }}
              style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
            >
              <LinearGradient colors={[colors.primary, colors.primaryDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.again}>
                <Ionicons name="shuffle" size={18} color="#fff" />
                <T style={{ color: '#fff', fontFamily: fonts.semibold }}>{t('settle.another')}</T>
              </LinearGradient>
            </Pressable>
          ) : null}
          <T variant="tiny" muted center>
            {t('settle.note')}
          </T>
        </ScrollView>
        {pic.element}
      </View>
    </Modal>
  );
}

const PW = 360;
const PROW = 64;
const PX = PixelRatio.get();
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** The plan as a phone-shaped picture for the share sheet (same look as the standings picture). */
function useSettlePicture(plan: Transfer[], nameOf: (id: string) => string, roomName?: string) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const svg = useRef<React.ComponentRef<typeof Svg>>(null);
  const top = 150;
  const H = Math.max(Math.round((PW * 16) / 9), top + plan.length * PROW + 70);
  const rowsTop = top + Math.round((H - (top + plan.length * PROW + 70)) * 0.4);

  const share = () => {
    if (on) return;
    if (!canSharePictures()) {
      showToast({ variant: 'info', title: t('standings.shareNeedsUpdate') });
      return;
    }
    setOn(true);
  };

  useEffect(() => {
    if (!on) return;
    const id = setTimeout(() => {
      const node = svg.current as unknown as { toDataURL?: (cb: (b64: string) => void) => void } | null;
      if (!node?.toDataURL) {
        setOn(false);
        return;
      }
      node.toDataURL((b64) => {
        sharePng(b64, `split-${Date.now()}.png`, t('settle.title'))
          .catch(() => showToast({ variant: 'error', title: t('standings.shareFailed') }))
          .finally(() => setOn(false));
      });
    }, 150);
    return () => clearTimeout(id);
  }, [on, t]);

  const element = on ? (
    <View pointerEvents="none" style={{ position: 'absolute', left: -6000, top: 0, opacity: 0 }}>
      <Svg ref={svg} width={(PW * 3) / PX} height={(H * 3) / PX} viewBox={`0 0 ${PW} ${H}`}>
        <Defs>
          <SvgGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={heroGradient[2]} />
            <Stop offset="0.55" stopColor={heroGradient[1]} />
            <Stop offset="1" stopColor={heroGradient[0]} />
          </SvgGradient>
          <SvgGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF1A8" />
            <Stop offset="0.5" stopColor="#F5B700" />
            <Stop offset="1" stopColor="#B45309" />
          </SvgGradient>
        </Defs>
        <Rect x={0} y={0} width={PW} height={H} fill="url(#bg)" />
        <Rect x={5} y={5} width={PW - 10} height={H - 10} rx={22} fill="none" stroke="url(#gold)" strokeWidth={2.5} />
        <SvgText x={PW / 2} y={rowsTop - 110} fill="#FDE68A" fontSize={11} fontWeight="700" letterSpacing={3} textAnchor="middle">
          HOUSIE TAMBOLA KING
        </SvgText>
        <SvgText x={PW / 2} y={rowsTop - 72} fill="url(#gold)" fontSize={28} fontWeight="900" letterSpacing={1} textAnchor="middle">
          {t('settle.title').toUpperCase()}
        </SvgText>
        {roomName ? (
          <SvgText x={PW / 2} y={rowsTop - 44} fill="#FFFFFF" fontSize={16} fontWeight="700" textAnchor="middle">
            {clip(roomName, 30)}
          </SvgText>
        ) : null}
        <SvgText x={PW / 2} y={rowsTop - 22} fill="rgba(255,255,255,0.7)" fontSize={12} textAnchor="middle">
          {t('settle.sub', { count: plan.length })}
        </SvgText>
        {plan.map((p, i) => {
          const y = rowsTop + i * PROW;
          return (
            <React.Fragment key={i}>
              <Rect x={16} y={y} width={PW - 32} height={PROW - 10} rx={14} fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.16)" strokeWidth={1} />
              <SvgText x={30} y={y + 22} fill="#FFFFFF" fontSize={14} fontWeight="700">
                {clip(nameOf(p.from), 13)}
              </SvgText>
              <SvgText x={30} y={y + 40} fill="#F87171" fontSize={11}>
                {t('settle.pays')}
              </SvgText>
              <Rect x={PW / 2 - 46} y={y + 9} width={92} height={24} rx={12} fill="url(#gold)" />
              <SvgText x={PW / 2} y={y + 26} fill="#3B1D00" fontSize={14} fontWeight="900" textAnchor="middle">
                {formatRupees(p.amount)}
              </SvgText>
              <Path d={`M ${PW / 2 - 30} ${y + 43} H ${PW / 2 + 24} M ${PW / 2 + 18} ${y + 38} L ${PW / 2 + 25} ${y + 43} L ${PW / 2 + 18} ${y + 48}`} stroke="#FDE68A" strokeWidth={2} fill="none" />
              <SvgText x={PW - 30} y={y + 22} fill="#FFFFFF" fontSize={14} fontWeight="700" textAnchor="end">
                {clip(nameOf(p.to), 13)}
              </SvgText>
              <SvgText x={PW - 30} y={y + 40} fill="#4ADE80" fontSize={11} textAnchor="end">
                {t('settle.gets')}
              </SvgText>
            </React.Fragment>
          );
        })}
        <SvgText x={PW / 2} y={H - 46} fill="rgba(255,255,255,0.6)" fontSize={10} textAnchor="middle">
          {t('settle.note')}
        </SvgText>
        <SvgText x={PW / 2} y={H - 26} fill="rgba(253,230,138,0.85)" fontSize={11} fontWeight="700" textAnchor="middle">
          {t('standings.shareFooter')}
        </SvgText>
      </Svg>
    </View>
  ) : null;

  return { share, element, busy: on };
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(245,183,0,0.55)' },
  btnIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F5B700', alignItems: 'center', justifyContent: 'center' },
  btnTitle: { fontFamily: fonts.bold, fontSize: 16, color: '#fff' },
  btnSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingBottom: 12, gap: spacing.sm },
  side42: { width: 42, height: 42 },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center' },
  headTitle: { fontFamily: fonts.bold, fontSize: 18, color: '#fff' },
  headSub: { fontSize: 12, color: 'rgba(255,255,255,0.78)', marginTop: 1 },
  pay: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.sm, borderRadius: radius.lg, borderWidth: 1.5, overflow: 'hidden' },
  num: { position: 'absolute', top: 0, left: 0, minWidth: 24, height: 22, paddingHorizontal: 6, borderBottomRightRadius: 10, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: fonts.bold, fontSize: 11 },
  sideCol: { flex: 1, minWidth: 0, alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  ring: { borderWidth: 2, borderRadius: 30, padding: 2 },
  tag: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  mid: { alignItems: 'center', gap: 8, marginHorizontal: spacing.sm },
  amount: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: '#FFF7CC', minWidth: 84, alignItems: 'center' },
  amountText: { fontFamily: fonts.bold, fontSize: 16, color: '#3B1D00' },
  flow: { flexDirection: 'row', alignItems: 'center', width: 84 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  line: { flex: 1, height: 2.5, borderRadius: 2 },
  again: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 999 },
});
