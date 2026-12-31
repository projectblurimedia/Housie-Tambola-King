import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Keyboard, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { Avatar } from '@/components/Avatar';
import { BRAND_GRADIENT, ConfirmModal, DANGER_GRADIENT } from '@/components/ConfirmModal';
import { Button, Row, T, centeredInput } from '@/components/ui';
import { moderationService, type ReportReason } from '@/services/moderationService';
import { errorMessage } from '@/localization/errorMessages';
import { toAppError } from '@/services/errors';
import { showToast } from '@/state/toastStore';
import { useModerationStore } from '@/state/moderationStore';
import { useSessionStore } from '@/state/sessionStore';
import { radius, useThemeColors } from '@/theme';

const REASONS: { key: ReportReason; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { key: 'abuse', icon: 'sad-outline' },
  { key: 'sexual', icon: 'eye-off-outline' },
  { key: 'spam', icon: 'megaphone-outline' },
  { key: 'cheating', icon: 'warning-outline' },
  { key: 'other', icon: 'ellipsis-horizontal-circle-outline' },
];

let signingOut = false;
/** A banned account is signed out once (every RPC answers ACCOUNT_BANNED; sessions are also ended on the server). */
export function handleBanned(err: unknown): boolean {
  if (toAppError(err).code !== 'ACCOUNT_BANNED' || signingOut) return false;
  signingOut = true;
  showToast({ variant: 'error', title: errorMessage(err) });
  supabase.auth.signOut().finally(() => (signingOut = false));
  return true;
}

/**
 * Report / block windows for the whole app (owner, 2026-12-12) + the sync that loads my block list
 * and shows an admin warning once. Rendered once in App; chats and player cards only open sheets.
 */
export function ModerationHost() {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const session = useSessionStore((s) => s.session);
  const sheet = useModerationStore((s) => s.sheet);
  const close = useModerationStore((s) => s.close);
  const blocked = useModerationStore((s) => s.blocked);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const uid = session?.user.id;

  // My block list + any admin warning: on sign-in and when the app comes back.
  const lastCheck = useRef(0);
  useEffect(() => {
    if (!uid) {
      useModerationStore.getState().setBlocked([]);
      return;
    }
    const sync = (force = false) => {
      if (!force && Date.now() - lastCheck.current < 60_000) return;
      lastCheck.current = Date.now();
      moderationService.myBlocks().then(useModerationStore.getState().setBlocked).catch(handleBanned);
      moderationService
        .myModeration()
        .then((m) => setWarning(m.warning))
        .catch(handleBanned);
    };
    sync(true);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && sync());
    return () => sub.remove();
  }, [uid]);

  useEffect(() => {
    if (sheet?.type === 'report') {
      setReason(null);
      setNote('');
      setAlsoBlock(false);
    }
  }, [sheet]);

  const target = sheet && sheet.type !== 'list' ? sheet.target : null;

  const sendReport = async () => {
    if (!target || !reason || busy) return;
    setBusy(true);
    try {
      const r = await moderationService.report({ kind: target.kind, messageId: target.messageId, targetId: target.targetId, reason, note });
      if (alsoBlock && !blocked[target.targetId]) await doBlock(false);
      showToast({ variant: 'success', title: t(r.duplicate ? 'moderation.reportedAlready' : 'moderation.reported') });
      Keyboard.dismiss();
      close();
    } catch (e) {
      if (!handleBanned(e)) showToast({ variant: 'error', title: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const doBlock = async (toast = true) => {
    if (!target) return;
    await moderationService.block(target.targetId);
    useModerationStore.getState().addBlocked({ userId: target.targetId, name: target.name, avatarKey: target.avatarKey ?? 'a1', at: new Date().toISOString() });
    qc.invalidateQueries({ queryKey: ['chat'] });
    if (toast) showToast({ variant: 'success', title: t('moderation.blockedToast', { name: target.name }) });
  };

  const unblock = async (id: string) => {
    try {
      await moderationService.unblock(id);
      useModerationStore.getState().removeBlocked(id);
    } catch (e) {
      showToast({ variant: 'error', title: errorMessage(e) });
    }
  };

  return (
    <>
      {/* Report a message or a player */}
      <Modal transparent visible={sheet?.type === 'report'} animationType="fade" onRequestClose={close} statusBarTranslucent>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={() => (busy ? null : close())}>
          <Pressable style={[styles.card, { backgroundColor: 'transparent' }]} onPress={(e) => e.stopPropagation()}>
            <GlassSheen radius={radius.xl} />
            <LinearGradient colors={DANGER_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
              <Ionicons name="flag" size={24} color="#fff" />
            </LinearGradient>
            <T variant="h3" center>
              {t(target?.messageId ? 'moderation.reportMessage' : 'moderation.reportPlayer')}
            </T>
            {target ? (
              <Row gap={8} style={{ justifyContent: 'center' }}>
                <Avatar avatarKey={target.avatarKey ?? 'a1'} size={26} />
                <T variant="smallBold">{target.name}</T>
              </Row>
            ) : null}
            <T variant="small" muted center>
              {t('moderation.why')}
            </T>
            <View style={{ gap: 6 }}>
              {REASONS.map((r) => {
                const on = reason === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setReason(r.key)}
                    style={[styles.reason, { borderColor: on ? colors.error : colors.border, backgroundColor: on ? colors.error + '14' : colors.surfaceAlt }]}
                  >
                    <Ionicons name={r.icon} size={18} color={on ? colors.error : colors.textMuted} />
                    <T variant="smallBold" style={{ flex: 1 }} color={on ? colors.error : colors.text}>
                      {t(`moderation.reasons.${r.key}`)}
                    </T>
                    <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={18} color={on ? colors.error : colors.textMuted} />
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              value={note}
              onChangeText={(v) => setNote(v.slice(0, 300))}
              placeholder={t('moderation.notePlaceholder')}
              placeholderTextColor={colors.textMuted}
              multiline
              style={[centeredInput, styles.note, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
            />
            {target && !blocked[target.targetId] ? (
              <Pressable onPress={() => setAlsoBlock((v) => !v)} style={styles.alsoBlock} hitSlop={6}>
                <Ionicons name={alsoBlock ? 'checkbox' : 'square-outline'} size={20} color={alsoBlock ? colors.error : colors.textMuted} />
                <T variant="small">{t('moderation.alsoBlock', { name: target.name.split(' ')[0] })}</T>
              </Pressable>
            ) : null}
            <Row gap={10}>
              <Button title={t('common.cancel')} variant="secondary" onPress={close} disabled={busy} style={{ flex: 1 }} />
              <Button title={t('moderation.send')} variant="danger" onPress={sendReport} loading={busy} disabled={!reason} style={{ flex: 1 }} />
            </Row>
            <T variant="tiny" muted center>
              {t('moderation.privacy')}
            </T>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Block / unblock confirm */}
      <ConfirmModal
        visible={sheet?.type === 'block'}
        icon={target && blocked[target.targetId] ? 'person-add' : 'ban'}
        gradient={target && blocked[target.targetId] ? BRAND_GRADIENT : DANGER_GRADIENT}
        title={target ? t(blocked[target.targetId] ? 'moderation.unblockTitle' : 'moderation.blockTitle', { name: target.name }) : ''}
        message={target && blocked[target.targetId] ? t('moderation.unblockMessage') : t('moderation.blockMessage')}
        confirmLabel={target && blocked[target.targetId] ? t('moderation.unblock') : t('moderation.block')}
        loading={busy}
        onCancel={close}
        onConfirm={async () => {
          if (!target) return;
          setBusy(true);
          try {
            if (blocked[target.targetId]) await unblock(target.targetId);
            else await doBlock();
            close();
          } catch (e) {
            if (!handleBanned(e)) showToast({ variant: 'error', title: errorMessage(e) });
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* Blocked players list (Profile) */}
      <Modal transparent visible={sheet?.type === 'list'} animationType="fade" onRequestClose={close} statusBarTranslucent>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={close}>
          <Pressable style={[styles.card, { backgroundColor: 'transparent', maxHeight: '75%' }]} onPress={(e) => e.stopPropagation()}>
            <GlassSheen radius={radius.xl} />
            <Row gap={10}>
              <LinearGradient colors={BRAND_GRADIENT} style={styles.smallIcon}>
                <Ionicons name="ban" size={18} color="#fff" />
              </LinearGradient>
              <T variant="h3" style={{ flex: 1 }}>
                {t('moderation.blockedList')}
              </T>
              <Pressable onPress={close} hitSlop={10}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </Row>
            {!useModerationStore.getState().loaded ? (
              <ActivityIndicator color={colors.primaryText ?? colors.primary} style={{ marginVertical: 20 }} />
            ) : Object.keys(blocked).length === 0 ? (
              <T muted center style={{ marginVertical: 20 }}>
                {t('moderation.noneBlocked')}
              </T>
            ) : (
              <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8 }}>
                {Object.values(blocked).map((b) => (
                  <Row key={b.userId} gap={10} style={[styles.blockRow, { backgroundColor: colors.surfaceAlt }]}>
                    <Avatar avatarKey={b.avatarKey} size={36} />
                    <T variant="smallBold" style={{ flex: 1 }} numberOfLines={1}>
                      {b.name}
                    </T>
                    <Pressable onPress={() => unblock(b.userId)} style={[styles.unblockBtn, { borderColor: (colors.primaryText ?? colors.primary) }]}>
                      <T variant="tiny" color={colors.primaryText ?? colors.primary}>
                        {t('moderation.unblock')}
                      </T>
                    </Pressable>
                  </Row>
                ))}
              </ScrollView>
            )}
            <T variant="tiny" muted center>
              {t('moderation.blockedHint')}
            </T>
          </Pressable>
        </Pressable>
      </Modal>

      {/* A warning from the admin team, shown once */}
      <ConfirmModal
        visible={!!warning && !sheet}
        icon="alert-circle"
        gradient={DANGER_GRADIENT}
        title={t('moderation.warningTitle')}
        message={warning && warning !== 'community' ? `${t('moderation.warningCommunity')}\n\n${warning}` : t('moderation.warningCommunity')}
        confirmLabel={t('moderation.understood')}
        cancelLabel={t('common.close')}
        onCancel={() => {
          setWarning(null);
          moderationService.ackWarning().catch(() => undefined);
        }}
        onConfirm={() => {
          setWarning(null);
          moderationService.ackWarning().catch(() => undefined);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 22 },
  card: { borderRadius: radius.xl, padding: 18, gap: 12 },
  icon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  smallIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10 },
  note: { borderWidth: 1, borderRadius: radius.md, minHeight: 56, maxHeight: 100, paddingHorizontal: 12, paddingVertical: 8, textAlignVertical: 'top', fontSize: 14 },
  alsoBlock: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  blockRow: { borderRadius: radius.md, padding: 8 },
  unblockBtn: { borderWidth: 1.5, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
});
