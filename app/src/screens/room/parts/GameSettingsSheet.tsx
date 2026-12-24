import { GlassSheen } from '@/components/GlassSheen';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { accentGradient, themeTints } from '@/theme';
import React, { useState } from 'react';
import { ConfirmModal } from '@/components/ConfirmModal';
import { AUTO_STRIKE_KEY, useAutoStrike } from '@/services/autoStrike';
import { walletService } from '@/services/walletService';
import { refreshWallet } from '@/services/billing';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { IconButton, Row, T, Toggle } from '@/components/ui';
import { withTap } from '@/services/sounds';
import { VoicePicker } from '@/components/VoicePicker';
import { roomKey } from '@/hooks/useRoom';
import { roomService } from '@/services/roomService';
import { errorMessage } from '@/localization/errorMessages';
import { CallLanguage, useSettingsStore } from '@/state/settingsStore';
import { showToast } from '@/state/toastStore';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import type { RoomState } from '@/types/api';

const SPEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const LANGS: { key: 'en' | 'te'; label: string }[] = [
  { key: 'en', label: 'English' },
  { key: 'te', label: 'తెలుగు' },
];

/** One section: gradient icon + title (+ a short note), then its controls. */
function Section({
  icon,
  tint,
  title,
  note,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  tint: [string, string];
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  const { colors } = useThemeColors();
  return (
    <View style={[styles.section, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
      <Row gap={spacing.sm} style={{ marginBottom: spacing.sm }}>
        <LinearGradient colors={tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sectionIcon}>
          <Ionicons name={icon} size={17} color="#fff" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T variant="h3">{title}</T>
          {note ? (
            <T variant="tiny" muted>
              {note}
            </T>
          ) : null}
        </View>
      </Row>
      {children}
    </View>
  );
}

function SettingToggle({
  icon,
  label,
  value,
  onChange,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { colors } = useThemeColors();
  return (
    <Row style={styles.toggleRow}>
      <Ionicons name={icon} size={18} color={colors.primaryText ?? colors.primary} />
      <T variant="bodyMedium" style={{ flex: 1 }}>
        {label}
      </T>
      <Toggle value={value} onValueChange={onChange} />
    </Row>
  );
}

/**
 * Game settings (gear in the game header): calling speed for everyone (host), the caller
 * voice (on/off, English or Telugu, which voice) and this phone's sounds and vibration.
 */
export const GameSettingsSheet = React.memo(GameSettingsSheetInner, (a, b) => a.visible === b.visible && a.isHost === b.isHost && a.onClose === b.onClose && a.state.room.id === b.state.room.id && a.state.room.callIntervalSeconds === b.state.room.callIntervalSeconds);

/** Memoised above: the live game re-renders on every called number; the sheet only needs the room id + speed. */
function GameSettingsSheetInner({
  visible,
  state,
  isHost,
  onClose,
}: {
  visible: boolean;
  state: RoomState;
  isHost: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const sounds = useSettingsStore((s) => s.sounds);
  const strikeSound = useSettingsStore((s) => s.strikeSound);
  const haptics = useSettingsStore((s) => s.haptics);
  const voice = useSettingsStore((s) => s.voice);
  const appLanguage = useSettingsStore((s) => s.language);
  const callLanguage = useSettingsStore((s) => s.callLanguage);
  const setCallLanguage = useSettingsStore((s) => s.setCallLanguage);
  const set = useSettingsStore((s) => s.set);
  const chosenStrike = useSettingsStore((s) => s.strikeMode);
  // Auto strike is premium (owner, 2026-12-24): locked until bought / Premium / free account.
  const auto = useAutoStrike();
  const strikeMode = chosenStrike === 'auto' && auto.ok ? 'auto' : 'manual';
  const [buyAsk, setBuyAsk] = useState(false);
  const [buying, setBuying] = useState(false);
  const price = auto.price ?? 25;
  const buyAuto = async () => {
    setBuying(true);
    try {
      await walletService.buyLook('AUTO', '1d');
      await refreshWallet().catch(() => undefined);
      await qc.invalidateQueries({ queryKey: AUTO_STRIKE_KEY });
      set({ strikeMode: 'auto' });
      setBuyAsk(false);
      showToast({ variant: 'success', title: t('game.autoBought') });
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
    } finally {
      setBuying(false);
    }
  };
  const autoHint = useSettingsStore((s) => s.autoHint);
  const hintMode = useSettingsStore((s) => s.hintMode);
  // In a game the caller speaks one language (English + Telugu together is Caller Mode only).
  const spoken: 'en' | 'te' = callLanguage === 'en' || callLanguage === 'te' ? callLanguage : appLanguage;
  const current = state.room.callIntervalSeconds;
  const speed = useMutation({
    mutationFn: (s: number) => roomService.setSpeed(state.room.id, s),
    onSuccess: () => qc.invalidateQueries({ queryKey: roomKey(state.room.id) }),
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {/* The card is a plain View with the close-tap layer beside it: a Pressable round the list took the scroll touches (it stuck). */}
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('common.close')} />
        <View style={[styles.card, { backgroundColor: 'transparent' }]}>
          <GlassSheen radius={radius.xl} />
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
            <HeaderStars avoid={(w, h) => [{ x1: w - 60, y1: 0, x2: w, y2: h }]} />
            <GoldLine />
            <View style={styles.headIcon}>
              <Ionicons name="settings-sharp" size={20} color="#fff" />
            </View>
            <T variant="h2" color="#fff" style={{ flex: 1 }}>
              {t('game.settings')}
            </T>
            <IconButton icon="close" color="#fff" onPress={onClose} />
          </LinearGradient>

          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: spacing.md, gap: spacing.md }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" overScrollMode="never">
            {/* Owner, 2026-12-09: every player picks how their own tickets are struck + the hint. */}
            <Section icon="finger-print" tint={themeTints()[0]} title={t('game.strikeTitle')}>
              <Row gap={spacing.sm}>
                {(['manual', 'auto'] as const).map((m) => {
                  const on = strikeMode === m;
                  return (
                    <Pressable
                      key={m}
                      onPress={withTap(() => (m === 'auto' && !auto.ok ? setBuyAsk(true) : set({ strikeMode: m })))!}
                      style={[styles.mode, { backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? '#FDE68A' : colors.border }]}
                    >
                      <Ionicons name={m === 'manual' ? 'hand-left' : 'flash'} size={20} color={on ? '#fff' : colors.primary} />
                      <T variant="smallBold" color={on ? '#fff' : colors.text} style={{ fontFamily: fonts.semibold }}>
                        {t(m === 'manual' ? 'game.strikeManual' : 'game.strikeAuto')}
                      </T>
                      {m === 'auto' && !auto.ok ? (
                        <T variant="tiny" color={colors.goldDark} style={{ fontFamily: fonts.semibold }}>
                          {t('game.autoLocked', { price })}
                        </T>
                      ) : null}
                      {on ? <Ionicons name="checkmark-circle" size={16} color="#FDE68A" style={styles.modeTick} /> : m === 'auto' && !auto.ok ? <Ionicons name="lock-closed" size={14} color={colors.goldDark} style={styles.modeTick} /> : null}
                    </Pressable>
                  );
                })}
              </Row>
              <T variant="tiny" muted style={{ marginTop: spacing.sm }}>
                {t(strikeMode === 'manual' ? 'game.strikeManualDesc' : 'game.strikeAutoDesc')}
              </T>
              {strikeMode === 'auto' && auto.reason === 'pass' && auto.until ? (
                <T variant="tiny" color={colors.goldDark} style={{ marginTop: 2 }}>
                  {t('game.autoUntil', { time: new Date(auto.until).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }) })}
                </T>
              ) : null}
              {/* Auto hint: always here (owner, 2026-12-09) — off = no glow, on = glow until the next number / until marked. */}
              {(
                <>
                  <SettingToggle icon="bulb" label={t('create.autoHint')} value={autoHint} onChange={(v) => set({ autoHint: v })} />
                  {autoHint ? (
                    <Row gap={spacing.sm} style={{ marginTop: 2 }}>
                      {(['next', 'struck'] as const).map((m) => {
                        const on = hintMode === m;
                        return (
                          <Pressable
                            key={m}
                            onPress={withTap(() => set({ hintMode: m }))!}
                            style={[styles.lang, { backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? colors.primary : colors.border }]}
                          >
                            <T variant="tiny" color={on ? '#fff' : colors.text} style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
                              {t(m === 'next' ? 'create.hintNext' : 'create.hintStruck')}
                            </T>
                          </Pressable>
                        );
                      })}
                    </Row>
                  ) : null}
                  <T variant="tiny" muted style={{ marginTop: 6 }}>
                    {!autoHint ? t('game.hintOffDesc') : hintMode === 'next' ? t('create.hintNextShort') : t('create.hintStruckShort')}
                  </T>
                </>
              )}
            </Section>

            {isHost ? (
              <Section icon="speedometer" tint={themeTints()[2]} title={t('game.speedTitle')} note={t('game.speedNote')}>
                <View style={styles.grid}>
                  {SPEEDS.map((s) => {
                    const active = current === s;
                    return (
                      <Pressable
                        key={s}
                        disabled={speed.isPending}
                        onPress={() => speed.mutate(s)}
                        style={({ pressed }) => [styles.speedWrap, { opacity: pressed ? 0.75 : 1 }]}
                      >
                        {active ? (
                          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.speed, { borderColor: '#FDE68A' }]}>
                            <T variant="h2" color="#fff">
                              {s}
                            </T>
                            <T variant="tiny" color="rgba(255,255,255,0.85)">
                              {t('game.secShort')}
                            </T>
                          </LinearGradient>
                        ) : (
                          <View style={[styles.speed, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                            <T variant="h2">{s}</T>
                            <T variant="tiny" muted>
                              {t('game.secShort')}
                            </T>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </Section>
            ) : null}

            <Section icon="volume-high" tint={[accentGradient[0], accentGradient[1]]} title={t('game.callerVoice')}>
              <SettingToggle icon="mic" label={t('profile.voice')} value={voice} onChange={(v) => set({ voice: v })} />
              {voice ? (
                <>
                  <Row gap={spacing.sm} style={{ marginVertical: spacing.sm }}>
                    {LANGS.map((l) => {
                      const on = spoken === l.key;
                      return (
                        <Pressable
                          key={l.key}
                          onPress={() => setCallLanguage(l.key as CallLanguage)}
                          style={[styles.lang, { backgroundColor: on ? colors.primary : colors.surface, borderColor: on ? colors.primary : colors.border }]}
                        >
                          {on ? <Ionicons name="checkmark-circle" size={16} color="#fff" /> : null}
                          <T variant="smallBold" color={on ? '#fff' : colors.text} style={{ fontFamily: fonts.semibold }}>
                            {l.label}
                          </T>
                        </Pressable>
                      );
                    })}
                  </Row>
                  <VoicePicker language={spoken} />
                  <Row gap={6} style={{ marginTop: spacing.sm }}>
                    <Ionicons name="information-circle-outline" size={15} color={colors.textMuted} />
                    <T variant="tiny" muted style={{ flex: 1 }}>
                      {t('game.voiceTip')}
                    </T>
                  </Row>
                </>
              ) : null}
            </Section>

            <Section icon="phone-portrait" tint={themeTints()[1]} title={t('game.thisPhone')}>
              <SettingToggle icon="musical-notes" label={t('profile.sounds')} value={sounds} onChange={(v) => set({ sounds: v })} />
              <SettingToggle icon="radio-button-on" label={t('profile.strikeSound')} value={strikeSound} onChange={(v) => set({ strikeSound: v })} />
              <SettingToggle icon="pulse" label={t('profile.haptics')} value={haptics} onChange={(v) => set({ haptics: v })} />
            </Section>
          </ScrollView>
        </View>
      </View>
      <ConfirmModal
        visible={buyAsk}
        icon="flash"
        title={t('game.autoBuyTitle')}
        message={t('game.autoBuyMsg', { price })}
        confirmLabel={t('game.autoBuyGo', { price })}
        loading={buying}
        onConfirm={buyAuto}
        onCancel={() => setBuyAsk(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  card: { borderRadius: radius.xl, maxHeight: '88%', overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.md, paddingRight: spacing.xs, paddingVertical: spacing.sm },
  headIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  section: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md },
  sectionIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  // Even spacing (no fixed column gap): 5 boxes always fit in a row, even on narrow / zoomed screens.
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm, justifyContent: 'space-between' },
  speedWrap: { width: '18%' },
  speed: { aspectRatio: 0.9, borderRadius: radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  toggleRow: { paddingVertical: 6, gap: spacing.md },
  mode: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: radius.md, borderWidth: 1.5, paddingVertical: 12 },
  modeTick: { position: 'absolute', top: 6, right: 6 },
  lang: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 999, borderWidth: 1.5, paddingVertical: 8 },
});
