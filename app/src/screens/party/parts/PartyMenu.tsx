import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useRef, useState } from 'react';
import { FriendMark } from '@/components/Friends';
import { Animated, BackHandler, Easing, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { IconButton, T, Toggle } from '@/components/ui';
import { HeaderStars } from '@/components/HeaderStars';
import { Avatar } from '@/components/Avatar';
import { openPlayerCard } from '@/state/playerCardStore';
import { useSettingsStore } from '@/state/settingsStore';
import { PARTY_SOUND_GROUPS, playUiSound, withTap } from '@/services/sounds';
import type { PartyKind } from '@/services/partyService';
import { fonts, spacing, useThemeColors } from '@/theme';
import { PARTY_LOOK } from './Premium';

type SoundKey = 'music' | 'buttonSounds' | 'sounds';
const SOUNDS: { key: SoundKey; icon: keyof typeof Ionicons.glyphMap; colors: [string, string]; title: string }[] = [
  { key: 'music', icon: 'musical-notes', colors: ['#7C3AED', '#DB2777'], title: 'profile.music' },
  { key: 'buttonSounds', icon: 'hand-left', colors: ['#F59E0B', '#EA580C'], title: 'profile.buttonSounds' },
  { key: 'sounds', icon: 'trophy', colors: ['#059669', '#10B981'], title: 'profile.prizeSounds' },
];
const GROUP_COLORS: [string, string][] = [['#0891B2', '#2563EB'], ['#DB2777', '#9333EA'], ['#EA580C', '#DC2626']];

/**
 * A party game's menu (owner, 2026-12-01: ☰ like NearbyU): a panel slides in from the right with a
 * header in the game's colours (badge, name, subtitle, ✕), then rows — rules, the four sound
 * switches — and a red Leave game button at the bottom while you are in a game.
 */
export function PartyMenu({
  kind,
  onRules,
  onLeave,
  players = [],
  meId,
}: {
  kind: PartyKind;
  onRules: () => void;
  onLeave?: () => void;
  /** Everyone in the game: tap one → their card with Add friend (owner, 2026-12-16). */
  players?: { userId: string; name: string; avatarKey: string; score?: number }[];
  meId?: string;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const panelW = Math.min(width * 0.85, 380);
  const look = PARTY_LOOK[kind];
  const settings = useSettingsStore();
  const [open, setOpen] = useState(false);
  const [rendered, setRendered] = useState(false);
  const slide = useRef(new Animated.Value(panelW)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (open) setRendered(true);
  }, [open]);
  useEffect(() => {
    if (!rendered) return;
    Animated.parallel([
      Animated.timing(slide, { toValue: open ? 0 : panelW, duration: open ? 280 : 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(fade, { toValue: open ? 1 : 0, duration: open ? 280 : 200, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (!open && finished) setRendered(false);
    });
  }, [open, rendered, slide, fade, panelW]);
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [open]);

  const close = () => setOpen(false);
  const then = (fn: () => void) => () => {
    close();
    setTimeout(fn, 230);
  };
  const flip = (key: SoundKey) => {
    const on = !settings[key];
    settings.set({ [key]: on } as Partial<Record<SoundKey, boolean>>);
    if (key === 'buttonSounds' && on) setTimeout(() => playUiSound('tap'), 0);
  };

  return (
    <>
      <IconButton icon="menu" color="#fff" onPress={() => setOpen(true)} accessibilityLabel={t('party.menu')} />
      <Modal visible={rendered} transparent animationType="none" onRequestClose={close} statusBarTranslucent>
        <Pressable style={StyleSheet.absoluteFill} onPress={close}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5,2,15,0.55)', opacity: fade }]} />
        </Pressable>
        <Animated.View style={[styles.panel, { width: panelW, backgroundColor: colors.background, transform: [{ translateX: slide }] }]}>
          {/* Header in the game's colours, like the screen header beside it. */}
          <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.head, { paddingTop: insets.top + 14 }]}>
            <HeaderStars top={insets.top} avoid={(w, h) => [{ x1: w - 60, y1: insets.top, x2: w, y2: h }]} />
            <View style={styles.headRow}>
              <View style={styles.badge}>
                <T style={{ fontSize: 22, lineHeight: 28 }} maxFontSizeMultiplier={1}>
                  {look.emoji}
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T style={styles.headTitle} numberOfLines={1}>
                  {t(`party.${kind}.title`)}
                </T>
                <T style={styles.headSub} numberOfLines={1}>
                  {t('party.menuSubtitle')}
                </T>
              </View>
              <Pressable onPress={withTap(close)} hitSlop={8} style={styles.closeBtn} accessibilityLabel={t('common.close')}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </View>
            <LinearGradient colors={['rgba(253,230,138,0)', '#FDE68A', '#F5B700', '#FDE68A', 'rgba(253,230,138,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.accent} />
          </LinearGradient>

          <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: insets.bottom + spacing.xl }}>
            <T style={[styles.section, { color: colors.textMuted }]}>{t('party.gameSection')}</T>
            <Pressable onPress={withTap(then(onRules))} style={({ pressed }) => [styles.item, { backgroundColor: 'transparent', borderColor: colors.border }, pressed && { opacity: 0.8 }]}>
              <GlassSheen radius={14} />
              <LinearGradient colors={look.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.itemIcon}>
                <Ionicons name="book" size={19} color="#fff" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <T style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
                  {t('party.rules')}
                </T>
                <T variant="tiny" muted numberOfLines={1}>
                  {t('party.rulesSub')}
                </T>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>

            {players.length ? (
              <>
                <T style={[styles.section, { color: colors.textMuted, marginTop: spacing.sm }]}>{t('party.playersSection', { count: players.length })}</T>
                {players.map((p) => (
                  <Pressable
                    key={p.userId}
                    onPress={withTap(then(() => openPlayerCard({ userId: p.userId, name: p.name, avatarKey: p.avatarKey, chips: p.score !== undefined ? [`⭐ ${p.score}`] : undefined })))}
                    style={({ pressed }) => [styles.item, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && { opacity: 0.8 }]}
                  >
                    <Avatar avatarKey={p.avatarKey} size={36} />
                    <T style={[styles.itemTitle, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                      {p.userId === meId ? `${p.name} (${t('common.you')})` : p.name}
                    </T>
                    {p.userId !== meId ? <FriendMark userId={p.userId} size={16} color={look.colors[1]} /> : null}
                  </Pressable>
                ))}
              </>
            ) : null}

            <T style={[styles.section, { color: colors.textMuted, marginTop: spacing.sm }]}>{t('party.soundsSection')}</T>
            {SOUNDS.map((it) => (
              <Pressable key={it.key} onPress={() => flip(it.key)} style={[styles.item, { backgroundColor: 'transparent', borderColor: colors.border }]}>
                <GlassSheen radius={14} />
                <LinearGradient colors={settings[it.key] ? it.colors : ['#CBD5E1', '#94A3B8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.itemIcon}>
                  <Ionicons name={it.icon} size={19} color="#fff" />
                </LinearGradient>
                <T style={[styles.itemTitle, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                  {t(it.title)}
                </T>
                <Toggle value={settings[it.key]} onValueChange={() => flip(it.key)} tint={it.colors[0]} />
              </Pressable>
            ))}
            {/* this game's own sounds (owner, 2027-01-01: the Housie strike sound did not belong here) */}
            {(PARTY_SOUND_GROUPS[kind] ?? []).map((g, i) => {
              const id = `${kind}:${g.key}`;
              const on = !settings.soundOff?.[id];
              const col = GROUP_COLORS[i % GROUP_COLORS.length];
              const toggle = () => settings.set({ soundOff: { ...(settings.soundOff ?? {}), [id]: on } });
              return (
                <Pressable key={id} onPress={toggle} style={[styles.item, { backgroundColor: 'transparent', borderColor: colors.border }]}>
                  <GlassSheen radius={14} />
                  <LinearGradient colors={on ? col : ['#CBD5E1', '#94A3B8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.itemIcon}>
                    <Ionicons name={g.icon as keyof typeof Ionicons.glyphMap} size={19} color="#fff" />
                  </LinearGradient>
                  <T style={[styles.itemTitle, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                    {t(`party.soundGroups.${g.key}`)}
                  </T>
                  <Toggle value={on} onValueChange={toggle} tint={col[0]} />
                </Pressable>
              );
            })}

            {onLeave ? (
              <Pressable onPress={withTap(then(onLeave))} style={({ pressed }) => [styles.leave, pressed && { opacity: 0.85 }]}>
                <LinearGradient colors={['#EF4444', '#DC2626']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.leaveInner}>
                  <Ionicons name="exit-outline" size={18} color="#fff" />
                  <T style={styles.leaveText}>{t('party.leaveGame')}</T>
                </LinearGradient>
              </Pressable>
            ) : null}
          </ScrollView>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', top: 0, right: 0, bottom: 0, borderTopLeftRadius: 20, borderBottomLeftRadius: 20, overflow: 'hidden', elevation: 16 },
  head: { paddingHorizontal: spacing.md, overflow: 'hidden' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingBottom: 16 },
  badge: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.32)', alignItems: 'center', justifyContent: 'center' },
  headTitle: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, color: '#fff' },
  headSub: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.85)' },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.32)', alignItems: 'center', justifyContent: 'center' },
  accent: { height: 3, marginHorizontal: -spacing.md },
  section: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 16, marginBottom: 10, marginLeft: 4, letterSpacing: 0.4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1, padding: 12, marginBottom: 10 },
  itemIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  itemTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  leave: { marginTop: spacing.sm, borderRadius: 14, overflow: 'hidden' },
  leaveInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48 },
  leaveText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: '#fff' },
});
