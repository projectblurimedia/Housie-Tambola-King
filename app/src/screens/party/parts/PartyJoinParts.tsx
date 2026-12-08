import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Avatar } from '@/components/Avatar';
import { Button, Row, T } from '@/components/ui';
import { errorMessage } from '@/localization/errorMessages';
import { partyService, type PartyKind, type PartyState } from '@/services/partyService';
import { withTap } from '@/services/sounds';
import { showToast } from '@/state/toastStore';
import { fonts, spacing } from '@/theme';
import { GOLD_EDGE, GOLD_FILL, PARTY_LOOK } from './Premium';

/** Host, private game: players asking to join — let in or decline, right in the lobby. */
export function JoinRequests({ state, onChanged }: { state: PartyState; onChanged: () => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState<string | null>(null);
  const list = state.requests ?? [];
  if (state.game.hostId !== state.me.userId || state.game.status !== 'lobby' || !list.length) return null;
  const answer = async (userId: string, accept: boolean) => {
    setBusy(userId);
    try {
      await partyService.respondJoin(state.game.id, userId, accept);
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
    } finally {
      setBusy(null);
      onChanged();
    }
  };
  return (
    <LinearGradient colors={GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.reqEdge}>
      <View style={styles.reqCard}>
        <Row gap={6} style={{ marginBottom: 8 }}>
          <Ionicons name="person-add" size={15} color="#FDE68A" />
          <T variant="smallBold" color="#FDE68A">
            {t('party.joinRequests', { count: list.length })}
          </T>
        </Row>
        <View style={{ gap: 8 }}>
          {list.map((r) => (
            <Row key={r.userId} gap={spacing.sm} style={styles.reqRow}>
              <Avatar avatarKey={r.avatarKey} size={34} />
              <T variant="bodyMedium" color="#fff" numberOfLines={1} style={{ flex: 1 }}>
                {r.name}
              </T>
              {busy === r.userId ? (
                <ActivityIndicator color="#FDE68A" />
              ) : (
                <>
                  <Pressable onPress={withTap(() => answer(r.userId, false))} accessibilityLabel={t('join.decline')} style={({ pressed }) => [styles.reqNo, pressed && { opacity: 0.7 }]}>
                    <Ionicons name="close" size={18} color="#fff" />
                  </Pressable>
                  <Pressable onPress={withTap(() => answer(r.userId, true))} accessibilityLabel={t('join.accept')} style={({ pressed }) => [pressed && { transform: [{ scale: 0.95 }] }]}>
                    <LinearGradient colors={GOLD_FILL} style={styles.reqYes}>
                      <Ionicons name="checkmark" size={16} color="#3B1D00" />
                      <T variant="smallBold" color="#3B1D00">
                        {t('join.accept')}
                      </T>
                    </LinearGradient>
                  </Pressable>
                </>
              )}
            </Row>
          ))}
        </View>
      </View>
    </LinearGradient>
  );
}

/**
 * A private game I asked to join: wait here until the host lets me in (then the game opens), or
 * show that they declined. Checks every 2.5 s.
 */
export function PartyWaiting({ partyId, kind, onIn, onBack }: { partyId: string; kind?: PartyKind; onIn: () => void; onBack: () => void }) {
  const { t } = useTranslation();
  const q = useQuery({ queryKey: ['partyJoin', partyId], queryFn: () => partyService.joinStatus(partyId), refetchInterval: 2500 });
  const status = q.data?.status;
  useEffect(() => {
    if (status === 'member') onIn();
  }, [status, onIn]);
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const k = kind ?? q.data?.kind;
  const look = k ? PARTY_LOOK[k] : null;
  const declined = status === 'rejected';
  const gone = status === 'none' || status === 'cancelled' || (q.data?.started && status !== 'member');
  const cancel = async () => {
    await partyService.cancelJoin(partyId).catch(() => undefined);
    onBack();
  };
  return (
    <View style={{ padding: spacing.md, paddingTop: spacing.xl }}>
      <LinearGradient colors={GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.waitEdge}>
        <LinearGradient colors={look ? [look.colors[0], look.colors[1]] : ['#1E1B4B', '#4338CA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.waitCard}>
          <Animated.View style={[styles.waitIcon, { transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }]}>
            <T style={{ fontSize: 40, lineHeight: 50 }} maxFontSizeMultiplier={1}>
              {declined ? '🚫' : gone ? '🎮' : look?.emoji ?? '⏳'}
            </T>
          </Animated.View>
          <T style={styles.waitTitle} center>
            {declined ? t('join.declinedTitle') : gone ? t('party.closed') : t('party.waitingHost')}
          </T>
          {q.data?.title || q.data?.host ? (
            <T variant="small" color="rgba(255,255,255,0.85)" center numberOfLines={1}>
              {q.data?.title || t('party.hostGame', { name: q.data?.host ?? '' })}
            </T>
          ) : null}
          {!declined && !gone ? (
            <Row gap={8} style={{ marginTop: spacing.md }}>
              <ActivityIndicator color="#FDE68A" />
              <T variant="small" color="#fff">
                {t('party.waitingHostHint')}
              </T>
            </Row>
          ) : null}
        </LinearGradient>
      </LinearGradient>
      <View style={{ marginTop: spacing.lg }}>
        <Button title={declined || gone ? t('common.back') : t('party.cancelRequest')} variant="secondary" onPress={declined || gone ? onBack : cancel} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  reqEdge: { borderRadius: 20, padding: 1.5, marginBottom: spacing.md },
  reqCard: { borderRadius: 19, padding: spacing.md, backgroundColor: 'rgba(10,6,20,0.88)' },
  reqRow: { padding: 6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)' },
  reqNo: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(225,29,72,0.85)' },
  reqYes: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 12, borderRadius: 18 },
  waitEdge: { borderRadius: 26, padding: 2 },
  waitCard: { borderRadius: 24, padding: spacing.xl, alignItems: 'center', gap: 6 },
  waitIcon: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 2, borderColor: 'rgba(253,230,138,0.7)', marginBottom: 6 },
  waitTitle: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 27, color: '#fff' },
});
