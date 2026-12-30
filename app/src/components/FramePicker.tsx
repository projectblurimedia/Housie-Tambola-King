import { askLook } from '@/state/lookConfirmStore';
import { View } from 'react-native';
import React, { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { T } from './ui';
import { Avatar } from './Avatar';
import { useMe } from '@/hooks/useMe';
import { profileService } from '@/services/profileService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { playUiSound } from '@/services/sounds';
import { FRAME_NAMES, PHOTO_FRAMES, splitAvatarKey } from '@/theme/premiumFrames';
import { useLookAccess } from '@/services/lookAccess';
import { useIsRealAdmin } from '@/hooks/useIsAdmin';
import { LookGrid, LookTile, isUltraPackIndex, type LookSection, type Tier } from './LookGrid';

const NONE = 'none';
const isUltraFrame = (code: string) => {
  const p = PHOTO_FRAMES.find((f) => f.code === code)?.spec?.pack;
  return typeof p === 'number' && isUltraPackIndex(p);
};

/** Profile → Profile ring: my photo in every ring I own, 3 a row; "No ring" takes it off. */
export function FramePicker() {
  const { t } = useTranslation();
  const { can } = useLookAccess();
  const realAdmin = useIsRealAdmin();
  const qc = useQueryClient();
  const me = useMe();
  const { avatar, frame } = splitAvatarKey(me.data?.avatarKey);
  const save = useMutation({
    mutationFn: (f: string | null) => profileService.setFrame(f),
    onSuccess: (updated) => qc.setQueryData(['me'], updated),
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });
  const busy = save.isPending ? (save.variables ?? NONE) : undefined;
  const sections = useMemo<LookSection<string>[]>(() => {
    const owned = PHOTO_FRAMES.map((f) => f.code).filter((c) => can('frame', c));
    return [
      { tier: 'free', items: [NONE] },
      { tier: 'premium', items: [] }, // Premium looks retired (owner, 2026-12-30): Ultra took their place
      { tier: 'ultra', items: owned.filter(isUltraFrame) },
    ];
  }, [can, realAdmin]);
  const pending = save.isPending;
  const mutate = save.mutate;
  const renderTile = useCallback(
    (code: string, tier: Tier, w: number, h: number) => {
      const on = code === NONE ? !frame : frame === code;
      return (
        <LookTile
          width={w}
          picH={h}
          tier={tier}
          selected={on}
          busy={busy === code}
          disabled={pending}
          name={code === NONE ? t('looks.noRing') : t(`premium.frames.${FRAME_NAMES[code]}`)}
          onPress={() => {
            if (on) return;
            playUiSound('tap');
            askLook({
              name: code === NONE ? t('looks.noRing') : t(`premium.frames.${FRAME_NAMES[code]}`),
              preview: <View style={{ width: 170, height: 170, alignItems: 'center', justifyContent: 'center' }}><Avatar avatarKey={code === NONE ? avatar : `${avatar}|${code}`} size={96} /></View>,
              apply: () => mutate(code === NONE ? null : code),
            });
          }}
        >
          {/* Rings reach past the photo box (crowns, wings): the photo is drawn at 52 % of the picture. */}
          <Avatar avatarKey={code === NONE ? avatar : `${avatar}|${code}`} size={Math.round(h * 0.52)} />
        </LookTile>
      );
    },
    [avatar, frame, busy, pending, mutate, t],
  );
  return (
    <LookGrid
      sections={sections}
      cols={3}
      picRatio={1}
      renderTile={renderTile}
      extraData={`${frame}:${busy}`}
      selected={frame ?? NONE}
      emptyStore={sections[1].items.length + sections[2].items.length === 0}
      header={
        <T variant="tiny" muted>
          {t('premium.frameHint')}
        </T>
      }
    />
  );
}
