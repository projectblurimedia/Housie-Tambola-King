import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { GlassSheen } from '@/components/GlassSheen';
import { T } from '@/components/ui';
import { playUiSound, withTap } from '@/services/sounds';
import { useLookConfirmStore } from '@/state/lookConfirmStore';
import { fonts, radius, spacing } from '@/theme';

/** The "Use this look?" window: the look drawn big, Preview (when it has one), Cancel and Use / Stop using. */
export function LookConfirmHost() {
  const { t } = useTranslation();
  const ask = useLookConfirmStore((s) => s.ask);
  const set = useLookConfirmStore((s) => s.set);
  const close = () => set(null);
  return (
    <Modal visible={!!ask} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.back}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        {ask ? (
          <View style={styles.card}>
            <GlassSheen radius={radius.xl} />
            <Pressable onPress={withTap(close)} hitSlop={8} style={styles.x} accessibilityLabel={t('common.close')}>
              <Ionicons name="close" size={18} color="#fff" />
            </Pressable>
            <T variant="h3" center numberOfLines={2} style={{ paddingHorizontal: 30 }}>
              {ask.stop ? t('looks.stopTitle', { name: ask.name }) : t('looks.useTitle', { name: ask.name })}
            </T>
            <View style={styles.preview}>{ask.preview}</View>
            {ask.onPreview ? (
              <Pressable
                onPress={withTap(() => {
                  const p = ask.onPreview!;
                  close();
                  // after this window has closed: two pop-ups at once and Android dropped the winner card
                  setTimeout(p, 420);
                })}
                style={styles.previewBtn}
              >
                <Ionicons name="play" size={15} color="#FDE68A" />
                <T variant="smallBold" color="#FDE68A">
                  {t('looks.preview')}
                </T>
              </Pressable>
            ) : null}
            <T variant="tiny" muted center>
              {ask.stop ? t('looks.stopMsg') : t('looks.useMsg')}
            </T>
            <View style={styles.row}>
              <Pressable onPress={withTap(close)} style={({ pressed }) => [styles.btn, styles.cancel, pressed && { opacity: 0.8 }]}>
                <T style={styles.cancelText}>{t('common.cancel')}</T>
              </Pressable>
              <Pressable
                onPress={() => {
                  playUiSound('tap');
                  const a = ask.apply;
                  close();
                  a();
                }}
                style={({ pressed }) => [styles.btn, pressed && { transform: [{ scale: 0.97 }] }]}
              >
                <LinearGradient colors={ask.stop ? ['#F87171', '#B91C1C'] : ['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.useIn}>
                  <Ionicons name={ask.stop ? 'close-circle' : 'checkmark-circle'} size={17} color={ask.stop ? '#fff' : '#3B1D00'} />
                  <T style={[styles.useText, ask.stop && { color: '#fff' }]}>{ask.stop ? t('looks.stop') : t('looks.use')}</T>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: spacing.xl },
  card: { width: '100%', maxWidth: 360, borderRadius: radius.xl, overflow: 'hidden', padding: spacing.lg, gap: spacing.md, alignItems: 'center' },
  x: { position: 'absolute', top: 12, right: 12, width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', zIndex: 2 },
  preview: { alignItems: 'center', justifyContent: 'center', minHeight: 120 },
  previewBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)', paddingHorizontal: 16, paddingVertical: 8 },
  row: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  btn: { flex: 1, height: 48, borderRadius: 14, overflow: 'hidden' },
  cancel: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  cancelText: { fontFamily: fonts.semibold, fontSize: 15, color: '#FFFFFF' },
  useIn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  useText: { fontFamily: fonts.bold, fontSize: 15, color: '#3B1D00' },
});
