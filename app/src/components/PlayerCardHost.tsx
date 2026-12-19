import { GlassSheen } from '@/components/GlassSheen';
import { LinearGradient } from 'expo-linear-gradient';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { FriendButton } from '@/components/Friends';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { ModActions } from '@/components/ModActions';
import { NameBadge } from '@/components/NameBadge';
import { IconButton, Row, T } from '@/components/ui';
import { useMe } from '@/hooks/useMe';
import { closePlayerCard, usePlayerCardStore } from '@/state/playerCardStore';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';

/**
 * A player's profile card from anywhere in the app (owner, 2026-12-16: make friends in every game):
 * ringed photo, name, name badge, Add friend, report / block. Mounted once in App.
 */
export function PlayerCardHost() {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const player = usePlayerCardStore((s) => s.player);
  const me = useMe();
  const isMe = !!player && player.userId === me.data?.id;
  return (
    <Modal visible={!!player} transparent animationType="fade" onRequestClose={closePlayerCard} statusBarTranslucent>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={closePlayerCard}>
        <Pressable style={[styles.card, { backgroundColor: 'transparent' }]} onPress={(e) => e.stopPropagation()}>
          <GlassSheen radius={radius.xl} />
          <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cover}>
            <HeaderStars few avoid={(w, h) => [{ x1: w / 2 - 60, y1: h - 60, x2: w / 2 + 60, y2: h }, { x1: w - 52, y1: 0, x2: w, y2: 52 }]} />
            <GoldLine />
            <View style={styles.close}>
              <IconButton icon="close" color="#fff" onPress={closePlayerCard} />
            </View>
          </LinearGradient>
          {player ? (
            <View style={styles.body}>
              <View style={[styles.photo, { borderColor: colors.surface, backgroundColor: colors.surface }]}>
                <Avatar avatarKey={player.avatarKey ?? 'a1'} size={86} />
              </View>
              <T variant="h2" center numberOfLines={2}>
                {player.name}
                {isMe ? ` (${t('common.you')})` : ''}
              </T>
              <View style={{ marginTop: 2 }}>
                <NameBadge avatarKey={player.avatarKey ?? undefined} size="md" center />
              </View>
              {player.chips?.length ? (
                <Row gap={8} style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
                  {player.chips.map((c) => (
                    <View key={c} style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
                      <T variant="tiny" style={{ fontFamily: fonts.semibold }}>
                        {c}
                      </T>
                    </View>
                  ))}
                </Row>
              ) : null}
              {!isMe ? (
                <>
                  <View style={{ alignSelf: 'stretch', marginTop: spacing.sm }}>
                    <FriendButton userId={player.userId} name={player.name} />
                  </View>
                  <View style={{ alignSelf: 'stretch', marginTop: spacing.sm }}>
                    <ModActions compact target={{ kind: 'player', targetId: player.userId, name: player.name, avatarKey: player.avatarKey ?? '' }} onBefore={closePlayerCard} />
                  </View>
                </>
              ) : null}
            </View>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  card: { borderRadius: radius.xl, overflow: 'hidden' },
  cover: { height: 92 },
  close: { position: 'absolute', top: 4, right: 4 },
  body: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, marginTop: -48 },
  photo: { borderWidth: 3, borderRadius: 999, padding: 3 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
});
