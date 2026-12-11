import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Avatar, AVATAR_KEYS } from '@/components/Avatar';
import { splitAvatarKey } from '@/theme/premiumFrames';
import { Button, Screen, Spacer, T, TextField } from '@/components/ui';
import { useMe } from '@/hooks/useMe';
import { profileService } from '@/services/profileService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { spacing, useThemeColors } from '@/theme';
import type { ScreenProps } from '@/navigation/types';

export function EditProfileScreen({ navigation }: ScreenProps<'EditProfile'>) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const me = useMe();
  const myFrame = splitAvatarKey(me.data?.avatarKey).frame;
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('a1');

  useEffect(() => {
    if (me.data) {
      setName(me.data.displayName);
      setAvatar(splitAvatarKey(me.data.avatarKey).avatar);
    }
  }, [me.data]);

  // The name can change once a day (server: NAME_CHANGE_TOO_SOON); the photo any time.
  const nextAt = me.data?.nameChangeAt ? new Date(me.data.nameChangeAt) : null;
  const nameLocked = !!nextAt && nextAt.getTime() > Date.now();
  const hoursLeft = nameLocked ? Math.max(1, Math.ceil((nextAt!.getTime() - Date.now()) / 3600000)) : 0;

  const save = useMutation({
    mutationFn: () => profileService.updateProfile({ displayName: nameLocked ? undefined : name, avatarKey: avatar }),
    onSuccess: (updated) => {
      qc.setQueryData(['me'], updated);
      showToast({ variant: 'success', title: t('profile.saved') });
      navigation.goBack();
    },
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });

  return (
    <Screen scroll title={t('profile.edit')}>
      <View style={{ alignItems: 'center', marginVertical: spacing.lg }}>
        <Avatar avatarKey={myFrame ? `${avatar}|${myFrame}` : avatar} size={96} ring={colors.gold} />
      </View>
      <TextField label={t('profile.displayName')} value={name} onChangeText={setName} maxLength={30} autoCapitalize="words" editable={!nameLocked} />
      <T variant="tiny" muted style={{ marginTop: -spacing.sm, marginBottom: spacing.md }}>
        {nameLocked ? t('profile.nameLocked', { count: hoursLeft }) : t('profile.nameOncePerDay')}
      </T>
      <T variant="smallBold" muted style={{ marginBottom: spacing.sm }}>
        {t('profile.avatar')}
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, justifyContent: 'center' }}>
        {AVATAR_KEYS.map((key) => (
          <Pressable key={key} onPress={() => setAvatar(key)}>
            <Avatar avatarKey={key} size={52} ring={key === avatar ? colors.primary : undefined} />
          </Pressable>
        ))}
      </View>
      <Spacer h={spacing.xl} />
      <Button title={t('common.save')} onPress={() => save.mutate()} loading={save.isPending} disabled={name.trim().length < 2} />
    </Screen>
  );
}
