import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Avatar, AVATAR_KEYS } from '@/components/Avatar';
import { splitAvatarKey } from '@/theme/premiumFrames';
import { Button, Screen, Spacer, T, TextField } from '@/components/ui';
import { useMe } from '@/hooks/useMe';
import { profileService } from '@/services/profileService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import { withTap } from '@/services/sounds';
import type { ScreenProps } from '@/navigation/types';

export function EditProfileScreen({ navigation }: ScreenProps<'EditProfile'>) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const me = useMe();
  const myFrame = splitAvatarKey(me.data?.avatarKey).frame;
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('a1');
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (me.data) {
      setName(me.data.displayName);
      setAvatar(splitAvatarKey(me.data.avatarKey).avatar);
    }
  }, [me.data]);

  // The name can change once a day (server: NAME_CHANGE_TOO_SOON); the photo any time.
  // Letter avatar (owner, 2026-12-27): the first tile is the name's first letter; the server keeps it in step with the name.
  const letterKey = `L${(Array.from(name.trim())[0] ?? '?').toUpperCase()}`;
  const isLetter = avatar === 'a0' || avatar.startsWith('L');
  const shownAvatar = isLetter ? letterKey : avatar;
  const nextAt = me.data?.nameChangeAt ? new Date(me.data.nameChangeAt) : null;
  const nameLocked = !!nextAt && nextAt.getTime() > Date.now();
  const hoursLeft = nameLocked ? Math.max(1, Math.ceil((nextAt!.getTime() - Date.now()) / 3600000)) : 0;

  const save = useMutation({
    mutationFn: () => profileService.updateProfile({ displayName: nameLocked ? undefined : name, avatarKey: isLetter ? 'a0' : avatar }),
    onSuccess: (updated) => {
      qc.setQueryData(['me'], updated);
      showToast({ variant: 'success', title: t('profile.saved') });
      navigation.goBack();
    },
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });

  return (
    <Screen scroll title={t('profile.edit')}>
      {/* The photo with a pencil badge (owner, 2026-12-13): tap it to choose a new photo in a window. */}
      <View style={{ alignItems: 'center', marginVertical: spacing.lg }}>
        <Pressable onPress={withTap(() => setPicking(true))} accessibilityLabel={t('profile.changePhoto')} style={({ pressed }) => pressed && { transform: [{ scale: 0.97 }] }}>
          <Avatar avatarKey={myFrame ? `${shownAvatar}|${myFrame}` : shownAvatar} size={104} ring={colors.gold} />
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.editBadge, { borderColor: colors.background }]}>
            <Ionicons name="pencil" size={15} color="#FDE68A" />
          </LinearGradient>
        </Pressable>
        <T variant="tiny" muted style={{ marginTop: 6 }}>
          {t('profile.tapToChangePhoto')}
        </T>
      </View>
      <TextField label={t('profile.displayName')} value={name} onChangeText={setName} maxLength={30} autoCapitalize="words" editable={!nameLocked} />
      <T variant="tiny" muted style={{ marginTop: -spacing.sm, marginBottom: spacing.md }}>
        {nameLocked ? t('profile.nameLocked', { count: hoursLeft }) : t('profile.nameOncePerDay')}
      </T>
      <Spacer h={spacing.md} />
      <Button title={t('common.save')} onPress={() => save.mutate()} loading={save.isPending} disabled={name.trim().length < 2} />
      <Modal visible={picking} transparent animationType="fade" onRequestClose={() => setPicking(false)} statusBarTranslucent>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPicking(false)} />
          <View style={[styles.sheet, { backgroundColor: 'transparent', borderColor: colors.border }]}>
            <GlassSheen radius={radius.xl} />
            <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sheetHead}>
              <HeaderStars few />
              <GoldLine />
              <Ionicons name="images" size={18} color="#FDE68A" />
              <T style={styles.sheetTitle} numberOfLines={1}>
                {t('profile.choosePhoto')}
              </T>
              <Pressable onPress={withTap(() => setPicking(false))} hitSlop={8} style={styles.glassBtn} accessibilityLabel={t('common.close')}>
                <Ionicons name="close" size={18} color="#fff" />
              </Pressable>
            </LinearGradient>
            <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
              {[letterKey, ...AVATAR_KEYS].map((key) => {
                const on = key.startsWith('L') ? isLetter : key === avatar;
                return (
                  <Pressable
                    key={key}
                    onPress={withTap(() => {
                      setAvatar(key);
                      setPicking(false);
                    })}
                    style={({ pressed }) => [styles.cell, { borderColor: on ? colors.gold : 'transparent', backgroundColor: on ? colors.surfaceAlt : 'transparent' }, pressed && { transform: [{ scale: 0.94 }] }]}
                  >
                    <Avatar avatarKey={key} size={56} />
                    {on ? (
                      <View style={styles.tick}>
                        <Ionicons name="checkmark" size={12} color="#3B2300" />
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  editBadge: { position: 'absolute', right: 0, bottom: 2, width: 34, height: 34, borderRadius: 17, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(3,7,18,0.6)', justifyContent: 'center', padding: spacing.lg },
  sheet: { borderRadius: radius.xl, borderWidth: 1, overflow: 'hidden', maxHeight: '78%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: spacing.md, paddingVertical: 14 },
  sheetTitle: { flex: 1, color: '#fff', fontFamily: fonts.semibold, fontSize: 16 },
  glassBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, padding: spacing.md },
  cell: { padding: 5, borderRadius: 40, borderWidth: 2 },
  tick: { position: 'absolute', right: 2, bottom: 2, width: 20, height: 20, borderRadius: 10, backgroundColor: '#F5B700', alignItems: 'center', justifyContent: 'center' },
});
