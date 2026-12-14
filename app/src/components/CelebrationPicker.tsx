import React, { useEffect, useState } from 'react';
import { useReveal } from '@/hooks/useReveal';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from './ui';
import { PremiumLabel } from './PremiumLabel';
import { SnapSvg } from './SnapSvg';
import { CELEBRATION_KEYS, Celebration, celebrationMs, CelebrationPoster, isCelebration, type CelebrationKey } from './Celebration';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { useLookAccess } from '@/services/lookAccess';
import { StoreLink } from './StoreLink';
import { fonts, spacing, useThemeColors } from '@/theme';

/**
 * Profile → Winner celebration (admin preview until the store opens): tap a tile to choose it and
 * watch it play; tap the chosen one again to switch it off.
 */
export function CelebrationPicker() {
  const { can } = useLookAccess();
  const list = CELEBRATION_KEYS.filter((x) => can('celebration', x));
  const revealed = useReveal(list.length, true, 70);
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { width } = useWindowDimensions();
  // Tile = 23 % of the page width, minus its 2 px gold ring.
  const tw = Math.floor((width - spacing.lg * 2) * 0.23) - 4;
  const current = useSettingsStore((s) => s.celebration);
  const set = useSettingsStore((s) => s.set);
  const [preview, setPreview] = useState<{ kind: CelebrationKey; n: number } | null>(null);

  useEffect(() => {
    if (!preview) return;
    const id = setTimeout(() => setPreview(null), celebrationMs(preview.kind) + 300);
    return () => clearTimeout(id);
  }, [preview]);

  return (
    <View style={{ gap: spacing.md }}>
      <PremiumLabel />
      <T variant="tiny" muted>
        {t('premium.celebrationHint')}
      </T>
      <View style={styles.grid}>
        {list.slice(0, revealed).map((k) => {
          const on = isCelebration(current) && current === k;
          return (
            <Pressable
              key={k}
              onPress={() => {
                playUiSound('tap');
                set({ celebration: on ? null : k });
                if (!on) setPreview((p) => ({ kind: k, n: (p?.n ?? 0) + 1 }));
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [styles.tileWrap, pressed && { transform: [{ scale: 0.95 }] }]}
            >
              <LinearGradient
                colors={on ? ['#FFF1A8', '#F5B700', '#B87400'] : [colors.border, colors.border]}
                style={styles.ring}
              >
                <View style={[styles.tile, { overflow: 'hidden' }]}>
                  <SnapSvg id={`cel-${k}-sq`} w={tw} h={tw} render={(ref) => <CelebrationPoster kind={k} width={tw} height={tw} svgRef={ref} />} />
                  {on ? (
                    <View style={styles.tick}>
                      <Ionicons name="checkmark" size={11} color="#3B1D00" />
                    </View>
                  ) : null}
                </View>
              </LinearGradient>
              <T style={[styles.name, on && { fontFamily: fonts.bold }]} numberOfLines={2}>
                {t('premium.celebrations.' + k)}
              </T>
            </Pressable>
          );
        })}
      </View>
      <Modal transparent visible={!!preview} animationType="fade" onRequestClose={() => setPreview(null)} statusBarTranslucent>
        <Pressable style={styles.previewBack} onPress={() => setPreview(null)}>
          {preview ? (
            <>
              <T style={styles.previewTitle}>{t('winner.congrats')}</T>
              <T style={styles.previewName}>{t('premium.celebrations.' + preview.kind)}</T>
              <Celebration kind={preview.kind} playKey={preview.n} />
            </>
          ) : null}
        </Pressable>
      </Modal>
      <StoreLink empty={!list.length} />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  tileWrap: { width: '23%', alignItems: 'center' },
  ring: { borderRadius: 16, padding: 2, width: '100%' },
  tile: { borderRadius: 14, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  tick: { position: 'absolute', right: 4, top: 4, width: 17, height: 17, borderRadius: 9, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  name: { textAlign: 'center', marginTop: 5, fontFamily: fonts.medium, fontSize: 11, lineHeight: 14 },
  previewBack: { flex: 1, backgroundColor: 'rgba(10,4,24,0.82)', alignItems: 'center', justifyContent: 'center' },
  previewTitle: { fontFamily: 'LuckiestGuy_400Regular', fontSize: 34, color: '#FFD43B', letterSpacing: 2, textShadowColor: 'rgba(255,196,0,0.75)', textShadowRadius: 14 },
  previewName: { fontFamily: fonts.semibold, fontSize: 15, color: '#FDE68A', marginTop: 6 },
});
