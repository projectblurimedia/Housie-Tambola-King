import { GlassSheen } from '@/components/GlassSheen';
import { accentGradient, actionEdge, actionInk, actionStops } from '@/theme';
import { AdTag } from './AdTag';
import React from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { fonts, typography, useThemeColors } from '@/theme';

export const DANGER_GRADIENT = ['#DC2626', '#F43F5E'] as const;
/** Follows the app theme (its accent pair). */
export const BRAND_GRADIENT = accentGradient;

interface ConfirmModalProps {
  visible: boolean;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  gradient?: readonly [string, string];
  title: string;
  message: string;
  confirmLabel: string;
  /** "AD" tag on the confirm button (an ad plays after it). */
  confirmAd?: boolean;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Important / destructive action confirmation — the same centered card as NearbyU's
 * ConfirmModal (gradient icon circle, title, message, Cancel + gradient confirm button).
 * Used instead of native Alert dialogs everywhere in the app.
 */
export function ConfirmModal({
  visible,
  icon,
  gradient = DANGER_GRADIENT,
  title,
  message,
  confirmLabel,
  confirmAd,
  cancelLabel,
  loading,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable style={styles.overlay} onPress={loading ? undefined : onCancel}>
        <Pressable style={[styles.card, { backgroundColor: 'transparent' }]} onPress={(e) => e.stopPropagation()}>
          <GlassSheen radius={20} />
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.iconCircle}>
            <Ionicons name={icon} size={28} color="#fff" />
          </LinearGradient>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.message, { color: colors.textMuted }]}>{message}</Text>
          <View style={styles.buttonRow}>
            <Pressable
              style={[styles.cancelButton, { borderColor: 'rgba(255,255,255,0.4)', backgroundColor: 'rgba(255,255,255,0.12)' }]}
              onPress={onCancel}
              disabled={loading}
            >
              <Text style={[styles.cancelText, { color: colors.text }]}>{cancelLabel ?? t('common.cancel')}</Text>
            </Pressable>
            <Pressable style={styles.confirmButton} onPress={onConfirm} disabled={loading}>
              {/* the confirm button = the theme's Create Room gradient in its metal edge (owner, 2027-01-01: no red button) */}
              <LinearGradient colors={actionEdge() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.confirmEdge}>
              <LinearGradient colors={actionStops() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.confirmGradient}>
                <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={StyleSheet.absoluteFill} />
                {loading ? (
                  <ActivityIndicator color={actionInk()} />
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={[styles.confirmText, { color: actionInk() }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                    {confirmLabel}
                  </Text>
                    {confirmAd ? <AdTag dark={actionInk() !== '#FFFFFF'} /> : null}
                  </View>
                )}
              </LinearGradient>
              </LinearGradient>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  card: { width: '100%', maxWidth: 400, borderRadius: 20, padding: 24, alignItems: 'center' },
  iconCircle: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  title: { ...typography.h2, textAlign: 'center', marginBottom: 8 },
  message: { ...typography.body, textAlign: 'center', marginBottom: 20 },
  buttonRow: { flexDirection: 'row', gap: 12, width: '100%' },
  cancelButton: { flex: 1, height: 48, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: fonts.medium, fontSize: 15, includeFontPadding: false },
  confirmButton: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  confirmEdge: { borderRadius: 12, padding: 1.5 },
  confirmGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 45, paddingHorizontal: 8, borderRadius: 10.5, overflow: 'hidden' },
  confirmText: { fontFamily: fonts.semibold, fontSize: 15, color: '#fff', includeFontPadding: false },
});
