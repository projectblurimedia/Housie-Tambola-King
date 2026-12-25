import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from './ui';
import { SnapSvg } from './SnapSvg';
import { CELEBRATION_KEYS, Celebration, celebrationMs, CelebrationPoster, isCelebration, type CelebrationKey } from './Celebration';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound } from '@/services/sounds';
import { useLookAccess } from '@/services/lookAccess';
import { useIsRealAdmin } from '@/hooks/useIsAdmin';
import { fonts } from '@/theme';
import { LookGrid, LookTile, isUltraKey, type LookSection, type Tier } from './LookGrid';

const NONE = 'none';

/**
 * Profile → Victory celebrations: tap one to choose it and watch it play (tap the chosen one to
 * watch again); "Classic" = the plain winner card.
 */
export function CelebrationPicker() {
  const { t } = useTranslation();
  const { can } = useLookAccess();
  const realAdmin = useIsRealAdmin();
  const current = useSettingsStore((s) => s.celebration);
  const set = useSettingsStore((s) => s.set);
  const chosen = isCelebration(current) ? current : NONE;
  const [preview, setPreview] = useState<{ kind: CelebrationKey; n: number } | null>(null);

  useEffect(() => {
    if (!preview) return;
    const id = setTimeout(() => setPreview(null), celebrationMs(preview.kind) + 300);
    return () => clearTimeout(id);
  }, [preview]);

  const sections = useMemo<LookSection<string>[]>(() => {
    const owned = CELEBRATION_KEYS.filter((k) => can('celebration', k));
    return [
      { tier: 'free', items: [NONE] },
      { tier: 'premium', items: owned.filter((k) => !isUltraKey(k)) },
      { tier: 'ultra', items: realAdmin ? owned.filter((k) => isUltraKey(k)) : [] },
    ];
  }, [can, realAdmin]);

  const renderTile = useCallback(
    (k: string, tier: Tier, w: number, h: number) => (
      <LookTile
        width={w}
        picH={h}
        tier={tier}
        selected={chosen === k}
        name={k === NONE ? t('looks.classic') : t('premium.celebrations.' + k)}
        onPress={() => {
          playUiSound('tap');
          if (k === NONE) {
            set({ celebration: null });
            return;
          }
          set({ celebration: k as CelebrationKey });
          setPreview((p) => ({ kind: k as CelebrationKey, n: (p?.n ?? 0) + 1 }));
        }}
      >
        {k === NONE ? (
          <LinearGradient colors={['#3B2A05', '#1A1203']} style={[styles.classic, { width: w, height: h }]}>
            <Ionicons name="trophy" size={h * 0.38} color="#F5B700" />
          </LinearGradient>
        ) : (
          <View style={{ width: w, height: h }}>
            <SnapSvg id={`cel-${k}-sq`} w={w} h={h} render={(ref) => <CelebrationPoster kind={k as CelebrationKey} width={w} height={h} svgRef={ref} />} />
            <View style={styles.play}>
              <Ionicons name="play" size={12} color="#FFFFFF" />
            </View>
          </View>
        )}
      </LookTile>
    ),
    [chosen, set, t],
  );

  return (
    <>
      <LookGrid
        sections={sections}
        cols={3}
        picRatio={1}
        renderTile={renderTile}
        extraData={chosen}
        emptyStore={sections[1].items.length + sections[2].items.length === 0}
        header={
          <T variant="tiny" muted>
            {t('premium.celebrationHint')}
          </T>
        }
      />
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
    </>
  );
}

const styles = StyleSheet.create({
  classic: { alignItems: 'center', justifyContent: 'center' },
  play: { position: 'absolute', right: 6, bottom: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
  previewBack: { flex: 1, backgroundColor: 'rgba(10,4,24,0.82)', alignItems: 'center', justifyContent: 'center' },
  previewTitle: { fontFamily: 'LuckiestGuy_400Regular', fontSize: 34, color: '#FFD43B', letterSpacing: 2, textShadowColor: 'rgba(255,196,0,0.75)', textShadowRadius: 14 },
  previewName: { fontFamily: fonts.semibold, fontSize: 15, color: '#FDE68A', marginTop: 6 },
});
