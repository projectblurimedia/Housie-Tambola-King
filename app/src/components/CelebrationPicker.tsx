import { askLook } from '@/state/lookConfirmStore';
import React, { useEffect, useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { T } from './ui';
import { SnapSvg } from './SnapSvg';
import { ClassicWinArt } from './ClassicWinArt';
import { CELEBRATION_KEYS, CelebrationPoster, isCelebration, type CelebrationKey } from './Celebration';
import { useWinnerStore } from '@/state/winnerStore';
import { useMe } from '@/hooks/useMe';
import { useSettingsStore } from '@/state/settingsStore';
import { playUiSound, warmCelebrationSound } from '@/services/sounds';
import { useLookAccess } from '@/services/lookAccess';
import { useIsRealAdmin } from '@/hooks/useIsAdmin';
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
  const me = useMe();
  // The preview is the real winner card (me as the Full Housie winner) with this celebration and its sound.
  const showPreview = useCallback(
    (k: string) => (warmCelebrationSound(k), useWinnerStore.getState().previewWin(k, { userId: me.data?.id ?? 'me', name: me.data?.displayName ?? '', avatarKey: me.data?.avatarKey ?? '', ticketSerial: 1, numbers: [] })),
    [me.data?.id, me.data?.displayName, me.data?.avatarKey],
  );

  useEffect(() => {
    if (chosen !== NONE) warmCelebrationSound(chosen);
  }, [chosen]);

  const sections = useMemo<LookSection<string>[]>(() => {
    const owned = CELEBRATION_KEYS.filter((k) => can('celebration', k));
    return [
      { tier: 'free', items: [NONE] },
      { tier: 'premium', items: [] }, // Premium looks retired (owner, 2026-12-30): Ultra took their place
      { tier: 'ultra', items: owned.filter((k) => isUltraKey(k)) },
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
          if (k === chosen) {
            showPreview(k === NONE ? 'classic' : k);
            return;
          }
          askLook({
            name: k === NONE ? t('looks.classic') : t('premium.celebrations.' + k),
            preview:
              k === NONE ? (
                <ClassicWinArt w={170} h={196} />
              ) : (
                <View style={{ width: 190, height: 190, borderRadius: 16, overflow: 'hidden' }}>
                  <CelebrationPoster kind={k as CelebrationKey} width={190} height={190} />
                </View>
              ),
            onPreview: () => showPreview(k === NONE ? 'classic' : k),
            apply: () => set({ celebration: k === NONE ? null : (k as CelebrationKey) }),
          });
        }}
      >
        {k === NONE ? (
          <ClassicWinArt w={w} h={h} play />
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
    [chosen, set, t, showPreview],
  );

  return (
    <>
      <LookGrid
        sections={sections}
        cols={3}
        picRatio={1}
        renderTile={renderTile}
        extraData={chosen}
        selected={chosen}
        emptyStore={sections[1].items.length + sections[2].items.length === 0}
        header={
          <T variant="tiny" muted>
            {t('premium.celebrationHint')}
          </T>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  classic: { alignItems: 'center', justifyContent: 'center' },
  play: { position: 'absolute', right: 6, bottom: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' },
});
