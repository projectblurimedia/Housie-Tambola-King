import React, { memo, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Button, T } from '@/components/ui';
import { withTap } from '@/services/sounds';
import { GlassSheen } from '@/components/GlassSheen';
import { fonts, spacing, heroGradient } from '@/theme';
import { THEME_PACKS, type ThemePack } from '@/theme/themePacks';
import { ultraPreviews } from '@/theme/ultraAssets';
import { APP_THEMES, type AppThemeKey } from '@/theme';
import { ThemeMini, ThemePage } from '@/components/AppThemePicker';
import { UltraWinCard } from '@/components/UltraWinCard';
import { useWinnerStore } from '@/state/winnerStore';
import { useMe } from '@/hooks/useMe';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

export const ULTRA_PACKS = (): ThemePack[] => THEME_PACKS.filter((p) => p.ultra != null);

/** A remote picture with a spinner until it loads. */
function Pic({ uri, w, h }: { uri: string; w: number; h: number }) {
  const [done, setDone] = useState(false);
  return (
    <View style={{ width: w, height: h, borderRadius: 12, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' }}>
      {!done ? <ActivityIndicator color="#F5D06F" style={StyleSheet.absoluteFill} /> : null}
      <Image source={{ uri }} style={{ width: w, height: h }} resizeMode="contain" onLoadEnd={() => setDone(true)} />
    </View>
  );
}

const Tile = memo(function Tile({ p, w, on, onPress }: { p: ThemePack; w: number; on: boolean; onPress: (p: ThemePack) => void }) {
  const { t } = useTranslation();
  const h = Math.round(w * 1.25);
  return (
    <Pressable onPress={withTap(() => onPress(p))} style={({ pressed }) => [{ width: w, borderRadius: 16, overflow: 'hidden' }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <GlassSheen radius={16} />
      <View style={{ padding: 6 }}>
        <View style={{ borderRadius: 12, overflow: 'hidden' }}>
          <ThemeMini k={`pk_${p.id}` as AppThemeKey} w={w - 12} h={h} />
        </View>
        <T style={styles.name} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {t(`store.ultra.names.${p.id}`)}
        </T>
        <View style={[styles.chip, on && styles.chipOn]}>
          <Ionicons name={on ? 'checkmark-circle' : 'sparkles'} size={13} color={on ? '#3B1D00' : '#FDE68A'} />
          <T style={[styles.chipText, on && { color: '#3B1D00' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {on ? t('store.inUse') : t('store.ultra.adminOnly')}
          </T>
        </View>
      </View>
    </Pressable>
  );
});

/**
 * Ultra packs (admin / premium preview only): the owner's approved redesigned packs. A tile opens
 * every approved look (11 pictures) with Apply (theme, ticket, celebration, ring, badge, card backs).
 */
export function UltraPacks({ isOn, onApply }: { isOn: (p: ThemePack) => boolean; onApply: (p: ThemePack) => void }) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState<ThemePack | null>(null);
  const me = useMe();
  const sample = { userId: me.data?.id ?? 'me', name: me.data?.displayName || 'Ravi Kumar', avatarKey: me.data?.avatarKey ?? '', ticketSerial: 1, numbers: [] };
  const tileW = Math.floor((width - spacing.lg * 2 - spacing.sm) / 2);
  const picW = Math.min(width - 48, 460);
  const labels = ['theme', 'ring', 'badge', 'winner', 'ticket', 'ludo', 'rush', 'biz', 'draw', 'show', 'spy'];
  return (
    <>
      <T variant="tiny" style={{ width: '100%', marginBottom: spacing.sm, opacity: 0.85 }}>
        {t('store.ultra.note')}
      </T>
      {ULTRA_PACKS().map((p) => (
        <Tile key={p.id} p={p} w={tileW} on={isOn(p)} onPress={setOpen} />
      ))}
      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)} statusBarTranslucent>
        <View style={styles.back}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(null)} />
          {open ? (
            <View style={[styles.card, { width: picW + 24, maxHeight: height * 0.88 }]}>
              {/* the window in the pack's own app theme */}
              <LinearGradient colors={(APP_THEMES[`pk_${open.id}` as AppThemeKey] ?? { hero: heroGradient }).hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              <View style={styles.head}>
                <T style={styles.title} numberOfLines={1}>
                  {t(`store.ultra.names.${open.id}`)}
                </T>
                <Pressable onPress={withTap(() => setOpen(null))} hitSlop={8} accessibilityLabel={t('common.close')} style={styles.close}>
                  <Ionicons name="close" size={20} color="#fff" />
                </Pressable>
              </View>
              <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 12, paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
                {ultraPreviews(open.ultra!).map((uri, k) => (
                  <View key={uri}>
                    <T style={styles.label}>{t(`store.ultra.looks.${labels[k]}`)}</T>
                    {labels[k] === 'theme' ? (
                      // the app as it really looks in this theme (header + page), not a picture
                      <View style={{ alignItems: 'center' }}>
                        <ThemePage k={`pk_${open.id}` as AppThemeKey} w={Math.min(picW, 300)} fit />
                      </View>
                    ) : labels[k] === 'winner' ? (
                      // the real winner card of this pack; Play shows it over the screen with its celebration and sound
                      <View style={{ alignItems: 'center', gap: 8 }}>
                        <UltraWinCard u={open.ultra!} items={[{ prize: 'full_house', amount: 500, winners: [sample] }]} meId={sample.userId} iWon onClose={() => {}} width={Math.min(picW, 300)} />
                        <Pressable
                          onPress={withTap(() => {
                            const p = open;
                            setOpen(null);
                            useWinnerStore.getState().previewWin(`PK-${p.id}`, sample);
                          })}
                          style={styles.play}
                        >
                          <Ionicons name="play" size={16} color="#3B1D00" />
                          <T style={styles.playText}>{t('store.playCelebration')}</T>
                        </Pressable>
                      </View>
                    ) : (
                      <Pic uri={uri} w={picW} h={Math.round(picW * 0.75)} />
                    )}
                  </View>
                ))}
              </ScrollView>
              <Button
                title={isOn(open) ? t('store.inUse') : t('store.applyPack')}
                icon={isOn(open) ? 'checkmark-circle' : 'sparkles'}
                variant="gold"
                onPress={() => {
                  const p = open;
                  setOpen(null);
                  onApply(p);
                }}
                style={{ marginTop: 10 }}
              />
            </View>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: fonts.semibold, fontSize: 14, color: '#fff', textAlign: 'center', marginTop: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 6, paddingVertical: 6, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.5)' },
  chipOn: { backgroundColor: '#F5B700', borderColor: '#FFF1A8' },
  chipText: { fontFamily: fonts.semibold, fontSize: 12, color: '#FDE68A' },
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 20, overflow: 'hidden', padding: 12, borderWidth: 1.5, borderColor: '#F2CF63' },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 18, color: '#FDE68A' },
  close: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)' },
  play: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F5B700', borderWidth: 1, borderColor: '#FFF1A8' },
  playText: { fontFamily: fonts.bold, fontSize: 13, color: '#3B1D00' },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: 'rgba(255,255,255,0.85)', marginBottom: 4 },
});
