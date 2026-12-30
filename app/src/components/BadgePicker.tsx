import { askLook } from '@/state/lookConfirmStore';
import React, { useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { T } from './ui';
import { NameBadge } from './NameBadge';
import { useMe } from '@/hooks/useMe';
import { profileService } from '@/services/profileService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { playUiSound } from '@/services/sounds';
import { ALL_BADGES, isAchievementBadge } from '@/theme/premiumBadges';
import { AchievementList } from './AchievementList';
import { splitAvatarKey } from '@/theme/premiumFrames';
import { useLookAccess } from '@/services/lookAccess';
import { useIsRealAdmin } from '@/hooks/useIsAdmin';
import { fonts, spacing } from '@/theme';
import { LookGrid, LookTile, type LookSection, type Tier } from './LookGrid';

const NONE = 'none';
/** The ultra packs' badges (G81–G95). */
const isUltraBadge = (code: string) => {
  const n = Number(code.slice(1));
  return n >= 81 && n <= 95;
};

/**
 * Profile → Name badge: my earned achievement badges first, then "No badge", the premium and the
 * ultra badges I own, 2 a row (the badge itself is the tile).
 */
export function BadgePicker() {
  const { t } = useTranslation();
  const { can } = useLookAccess();
  const realAdmin = useIsRealAdmin();
  const qc = useQueryClient();
  const me = useMe();
  const { badge } = splitAvatarKey(me.data?.avatarKey);
  const save = useMutation({
    mutationFn: (b: string | null) => profileService.setBadge(b),
    onSuccess: (updated) => qc.setQueryData(['me'], updated),
    onError: (e) => showToast({ variant: 'error', title: errorMessage(e) }),
  });
  const busy = save.isPending ? (save.variables ?? NONE) : undefined;
  const sections = useMemo<LookSection<string>[]>(() => {
    const owned = ALL_BADGES.map((b) => b.code).filter((c) => !isAchievementBadge(c) && can('badge', c));
    return [
      { tier: 'free', items: [NONE] },
      { tier: 'premium', items: [] }, // Premium looks retired (owner, 2026-12-30): Ultra took their place
      { tier: 'ultra', items: owned.filter(isUltraBadge) },
    ];
  }, [can, realAdmin]);
  const pending = save.isPending;
  const mutate = save.mutate;
  const renderTile = useCallback(
    (code: string, tier: Tier, w: number, h: number) => {
      const on = code === NONE ? !badge : badge === code;
      return (
        <LookTile
          width={w}
          picH={h}
          tier={tier}
          selected={on}
          busy={busy === code}
          disabled={pending}
          light
          noName
          name={code === NONE ? t('looks.noBadge') : t(`premium.badges.${code}`)}
          onPress={() => {
            if (on) return;
            playUiSound('tap');
            askLook({
              name: code === NONE ? t('looks.noBadge') : t(`premium.badges.${code}`),
              preview: code === NONE ? <Ionicons name="remove-circle-outline" size={48} color="rgba(255,255,255,0.75)" /> : <NameBadge code={code} size="md" center />,
              apply: () => mutate(code === NONE ? null : code),
            });
          }}
        >
          {code === NONE ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="remove-circle-outline" size={18} color="rgba(255,255,255,0.75)" />
              <T style={{ fontFamily: fonts.semibold, fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>{t('looks.noBadge')}</T>
            </View>
          ) : (
            <NameBadge code={code} size="sm" center />
          )}
        </LookTile>
      );
    },
    [badge, busy, pending, mutate, t],
  );
  return (
    <LookGrid
      sections={sections}
      cols={2}
      picRatio={0.4}
      renderTile={renderTile}
      extraData={`${badge}:${busy}`}
      selected={badge ?? NONE}
      emptyStore={sections[1].items.length + sections[2].items.length === 0}
      header={
        <View style={{ gap: spacing.md }}>
          <AchievementList worn={badge} busy={busy} disabled={save.isPending} onWear={(c) => save.mutate(badge === c ? null : c)} />
          <T variant="tiny" muted>
            {t('premium.badgeHint')}
          </T>
        </View>
      }
    />
  );
}
