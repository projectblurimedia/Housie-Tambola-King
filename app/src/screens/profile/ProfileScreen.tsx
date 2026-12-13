import { accentGradient, currentAppTheme, heroGradient, themeTints } from '@/theme';
import { ShinyBorder } from '@/components/ShinyBorder';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { withTap } from '@/services/sounds';
import { SoundSwitches } from '@/components/SoundSwitches';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { GoogleG } from '@/components/GoogleButton';
import { linkedGoogleEmail, startGoogle, useGoogleAuth } from '@/services/googleAuth';
import { connectPlayGames, playGamesConnected } from '@/services/playGames';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Svg from 'react-native-svg';
import { Avatar } from '@/components/Avatar';
import { CoinIcon } from '@/components/CoinIcon';
import { ConfirmModal } from '@/components/ConfirmModal';
import { VoicePicker } from '@/components/VoicePicker';
import { FRAME_NAMES, splitAvatarKey } from '@/theme/premiumFrames';
import { NameBadge } from '@/components/NameBadge';
import { LOOKS_TITLE, type LooksKind } from './LooksScreen';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { CrownArt, Rays } from '@/components/Wordmark';
import { Card, Row, Screen, T, Toggle } from '@/components/ui';
import { useMe } from '@/hooks/useMe';
import { CoinsModal } from '@/components/CoinsModal';
import { AurexIcon } from '@/components/AurexIcon';
import { authService } from '@/services/authService';
import { profileService } from '@/services/profileService';
import { errorMessage } from '@/localization/errorMessages';
import { SupportedLanguage } from '@/localization/i18n';
import { showToast } from '@/state/toastStore';
import { ThemeMode, useSettingsStore } from '@/state/settingsStore';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '@/constants/config';
import { fonts, radius, spacing, useThemeColors } from '@/theme';
import { openBlockedList } from '@/state/moderationStore';
import { useWalletStore } from '@/state/walletStore';
import { refreshWallet } from '@/services/billing';
import type { ScreenProps } from '@/navigation/types';

type IconName = keyof typeof Ionicons.glyphMap;

/** Row colours: each setting gets its own coloured tile (easy to spot at a glance). */
const TINT = {
  voice: '#DB2777',
  caller: '#EA580C',
  sounds: '#059669',
  strike: '#0891B2',
  haptics: '#7C3AED',
  edit: '#A21CAF',
  help: '#F59E0B',
  support: '#0EA5E9',
  terms: '#64748B',
  privacy: '#10B981',
  blocked: '#DC2626',
};

const LANGS: [SupportedLanguage, string, string][] = [
  ['en', 'Aa', 'English'],
  ['te', 'అ', 'తెలుగు'],
];
const THEMES: [ThemeMode, IconName, string][] = [
  ['system', 'phone-portrait', 'profile.themeSystem'],
  ['light', 'sunny', 'profile.themeLight'],
  ['dark', 'moon', 'profile.themeDark'],
];

/** A choice tile: the chosen one glows in the brand gradient with a gold edge and a tick. */
function ChoiceTile({ active, onPress, children }: { active: boolean; onPress: () => void; children: React.ReactNode }) {
  const { colors } = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.97 }] }]}
    >
      {active ? (
        <LinearGradient colors={accentGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.choice, { borderColor: '#FDE68A' }]}>
          {children}
          <Ionicons name="checkmark-circle" size={16} color="#FDE68A" style={styles.choiceTick} />
        </LinearGradient>
      ) : (
        <View style={[styles.choice, { backgroundColor: colors.surfaceAlt, borderColor: colors.primary + '40' }]}>{children}</View>
      )}
    </Pressable>
  );
}

/** A section heading: small icon + uppercase title. */
function Section({ icon, title }: { icon: IconName; title: string }) {
  const { colors } = useThemeColors();
  return (
    <Row gap={6} style={styles.sectionLabel}>
      <Ionicons name={icon} size={14} color={colors.primary} />
      <T variant="smallBold" muted style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
        {title}
      </T>
    </Row>
  );
}

function SettingRow({ icon, label, tint, children }: { icon: IconName; label: string; tint: string; children: React.ReactNode }) {
  return (
    <Row style={styles.settingRow}>
      <View style={[styles.settingIcon, { backgroundColor: tint }]}>
        <Ionicons name={icon} size={17} color="#fff" />
      </View>
      <T variant="bodyMedium" style={{ flex: 1 }}>
        {label}
      </T>
      {children}
    </Row>
  );
}

function LinkRow({ icon, label, onPress, tint, danger }: { icon: IconName; label: string; onPress: () => void; tint?: string; danger?: boolean }) {
  const { colors } = useThemeColors();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.settingRow, pressed && { opacity: 0.7 }]}>
      <View style={[styles.settingIcon, { backgroundColor: danger ? colors.error : (tint ?? colors.primary) }]}>
        <Ionicons name={icon} size={17} color="#fff" />
      </View>
      <T variant="bodyMedium" color={danger ? colors.error : undefined} style={{ flex: 1 }}>
        {label}
      </T>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

/**
 * Google account row: shows the linked Gmail, or links Google to this (mobile + PIN) account so
 * the player can sign in with Google from now on.
 */
function GoogleRow() {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const language = useSettingsStore((s) => s.language);
  const busy = useGoogleAuth((s) => s.busy === 'link');
  const linkedTick = useGoogleAuth((s) => s.linked);
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    linkedGoogleEmail()
      .then((e) => live && setEmail(e))
      .catch(() => live && setEmail(null));
    return () => {
      live = false;
    };
  }, [linkedTick]);
  useEffect(() => {
    if (linkedTick > 0) showToast({ variant: 'success', title: t('auth.googleLinked') });
  }, [linkedTick, t]);
  const linked = email !== null && email !== undefined;
  return (
    <Pressable
      onPress={() => (linked ? showToast({ variant: 'info', title: t('auth.googleLinkedTo', { email: email || 'Google' }) }) : startGoogle('link', language))}
      disabled={busy || email === undefined}
      style={({ pressed }) => [styles.settingRow, pressed && { opacity: 0.7 }]}
    >
      <View style={[styles.settingIcon, { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border }]}>
        {busy ? <ActivityIndicator size="small" color="#4285F4" /> : <GoogleG size={17} />}
      </View>
      <View style={{ flex: 1 }}>
        <T variant="bodyMedium">{t('auth.googleAccount')}</T>
        <T variant="tiny" muted numberOfLines={1}>
          {email === undefined ? ' ' : linked ? email || t('auth.googleLinkedShort') : t('auth.googleLinkHint')}
        </T>
      </View>
      {linked ? <Ionicons name="checkmark-circle" size={20} color={colors.success} /> : <Ionicons name="link" size={18} color={colors.primary} />}
    </Pressable>
  );
}

/** Google Play Games (1.2.1 builds): connect by hand after saying no on the first start. */
function PlayGamesRow() {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const [state, setState] = useState<boolean | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    let live = true;
    playGamesConnected().then((v) => live && setState(v));
    return () => {
      live = false;
    };
  }, []);
  if (state === null) return null; // not in this build
  const connect = async () => {
    setBusy(true);
    const ok = await connectPlayGames();
    setBusy(false);
    setAsk(false);
    setState(ok);
    showToast(ok ? { variant: 'success', title: t('auth.playGamesConnected') } : { variant: 'error', title: t('auth.playGamesFailed') });
  };
  return (
    <>
    <ConfirmModal
      visible={ask}
      icon="game-controller"
      gradient={PLAY_GAMES_GRADIENT}
      title={t('auth.playGamesAskTitle')}
      message={t('auth.playGamesAskBody')}
      confirmLabel={t('auth.playGamesConnect')}
      loading={busy}
      onConfirm={connect}
      onCancel={() => setAsk(false)}
    />
    <Pressable
      onPress={() => {
        if (state) return showToast({ variant: 'info', title: t('auth.playGamesConnected') });
        setAsk(true);
      }}
      disabled={busy || state === undefined}
      style={({ pressed }) => [styles.settingRow, pressed && { opacity: 0.7 }]}
    >
      <LinearGradient colors={['#34D399', '#01875F']} style={styles.settingIcon}>
        {busy && !ask ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="game-controller" size={17} color="#fff" />}
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <T variant="bodyMedium">{t('auth.playGames')}</T>
        <T variant="tiny" muted numberOfLines={1}>
          {state === undefined ? ' ' : state ? t('auth.playGamesConnected') : t('auth.playGamesHint')}
        </T>
      </View>
      {state ? <Ionicons name="checkmark-circle" size={20} color={colors.success} /> : <Ionicons name="link" size={18} color={colors.primary} />}
    </Pressable>
    </>
  );
}
const PLAY_GAMES_GRADIENT = ['#34D399', '#01875F'] as const;

/** One look (theme, ticket, ring …): icon, name, what is chosen now; opens its picker page. */
function LookRow({ icon, tint, title, value, onPress }: { icon: IconName; tint: [string, string]; title: string; value: string; onPress: () => void }) {
  const { colors } = useThemeColors();
  return (
    <Pressable onPress={withTap(onPress)} style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]}>
      <View style={[styles.voiceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <LinearGradient colors={tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.voiceIcon}>
          <Ionicons name={icon} size={20} color="#fff" />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T style={[styles.voiceTitle, { color: colors.text, flex: 0 }]} numberOfLines={1}>
            {title}
          </T>
          {value ? (
            <T variant="tiny" muted numberOfLines={1}>
              {value}
            </T>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

export function ProfileScreen({ navigation }: ScreenProps<'Profile'>) {
  const { t } = useTranslation();
  const admin = useIsAdmin();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const me = useMe();
  const settings = useSettingsStore();
  const [confirm, setConfirm] = useState<'logout' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const [voicesOpen, setVoicesOpen] = useState(false);

  const changeLanguage = useMutation({
    mutationFn: (language: SupportedLanguage) => profileService.updateProfile({ language }),
    onMutate: (language) => settings.setLanguage(language),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }),
  });

  const runConfirm = async () => {
    setBusy(true);
    try {
      if (confirm === 'logout') await authService.signOut();
      else await authService.deleteAccount();
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const p = me.data;
  const { frame: myFrame, badge: myBadge } = splitAvatarKey(p?.avatarKey);
  type Look = { which: LooksKind; icon: IconName; tint: [string, string]; value: string };
  const tints = themeTints();
  const looks: Look[] = [
    { which: 'theme', icon: 'color-palette', tint: tints[0], value: t(`appTheme.${settings.appTheme}`) },
    { which: 'ticket', icon: 'grid', tint: tints[1], value: settings.ticketSet ? t(`premium.tickets.${settings.ticketSet}`) : '' },
    ...(admin
      ? ([
          { which: 'frame', icon: 'person-circle', tint: tints[2], value: myFrame ? t(`premium.frames.${FRAME_NAMES[myFrame]}`) : '' },
          { which: 'badge', icon: 'ribbon', tint: tints[3], value: myBadge ? t(`premium.badges.${myBadge}`) : '' },
          { which: 'celebration', icon: 'sparkles', tint: tints[4], value: settings.celebration ? t(`premium.celebrations.${settings.celebration}`) : '' },
          { which: 'showBack', icon: 'albums', tint: tints[5], value: settings.showBack ? t(`premium.showBacks.${settings.showBack}`) : '' },
          { which: 'spyCard', icon: 'eye', tint: tints[0], value: settings.spyCard ? t(`premium.spyCards.${settings.spyCard}`) : '' },
        ] as Look[])
      : []),
  ];
  const [coinsOpen, setCoinsOpen] = useState(false);
  const [aurexOpen, setAurexOpen] = useState(false);
  const aurexBal = useWalletStore((w) => w.aurex);
  useEffect(() => {
    refreshWallet().catch(() => undefined);
  }, [aurexOpen]);
  const stats: { key: string; icon: IconName | 'coin' | 'aurex'; value: string; label: string }[] = [
    { key: 'games', icon: 'game-controller', value: String(p?.gamesPlayed ?? 0), label: t('profile.gamesPlayed') },
    { key: 'prizes', icon: 'trophy', value: String(p?.prizesWon ?? 0), label: t('profile.prizesWon') },
    { key: 'coins', icon: 'coin', value: Number(p?.coins ?? 0).toLocaleString('en-IN'), label: t('coins.title') },
    { key: 'aurex', icon: 'aurex', value: aurexBal.toLocaleString('en-IN'), label: t('aurex.title') },
  ];

  return (
    <Screen scroll title={t('profile.title')}>
      <CoinsModal visible={coinsOpen} coins={Number(p?.coins ?? 0)} onClose={() => setCoinsOpen(false)} />
      <CoinsModal aurex visible={aurexOpen} coins={aurexBal} onClose={() => setAurexOpen(false)} />
      {/* Profile card: a gradient cover with soft rays, the gold-ringed photo overlapping it,
          name + phone, an Edit button, then three stat tiles (games, prizes, coins). */}
      <View style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cover}>
          <HeaderStars />
          <GoldLine />
          <View style={styles.rays} pointerEvents="none">
            <Rays size={520} opacity={0.1} count={22} />
          </View>
          {/* No crown over the photo ring (owner, 2026-12-13). */}
          {/* Edit = a glass tool button top-right of the cover (owner, 2026-12-12). */}
          <Pressable
            onPress={withTap(() => navigation.navigate('EditProfile'))}
            hitSlop={8}
            accessibilityLabel={t('profile.edit')}
            style={({ pressed }) => [styles.editBtn, pressed && { transform: [{ scale: 0.92 }], backgroundColor: 'rgba(255,255,255,0.28)' }]}
          >
            <MaterialCommunityIcons name="square-edit-outline" size={20} color="#fff" />
          </Pressable>
        </LinearGradient>
        <View style={styles.avatarWrap}>
          <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400', '#FFE27A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ring}>
            <View style={[styles.ringGap, { backgroundColor: colors.surface }]}>
              <Avatar avatarKey={p?.avatarKey ?? 'a1'} size={92} />
            </View>
          </LinearGradient>
        </View>
        <View style={{ alignItems: 'center', paddingHorizontal: spacing.md }}>
          <T style={[styles.name, { color: colors.text }]} center numberOfLines={2}>
            {p?.displayName}
          </T>
          <NameBadge avatarKey={p?.avatarKey} size="md" center />
        </View>
        {/* Stats as two pairs (owner, 2026-12-12): Games + Prizes, then Coins + Aurex — glossy
            gradient tiles, each with its icon in a glass circle, the number and a label. */}
        <View style={{ padding: spacing.md, gap: spacing.sm }}>
          {[stats.slice(0, 2), stats.slice(2, 4)].map((pair, row) => (
            <Row key={row} gap={spacing.sm}>
              {pair.map((s) => (
                <Pressable
                  key={s.key}
                  onPress={withTap(() => (s.key === 'coins' ? setCoinsOpen(true) : s.key === 'aurex' ? setAurexOpen(true) : navigation.navigate('GameHistory', { mode: s.key as 'games' | 'prizes' })))}
                  style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.96 }] }]}
                >
                  {(() => {
                    const coinLike = s.icon === 'coin' || s.icon === 'aurex';
                    // Games + Prizes: the plain card look of the language / theme tiles (owner, 2026-12-12).
                    if (!coinLike) {
                      return (
                        <View style={[styles.stat, { backgroundColor: colors.surfaceAlt, borderColor: colors.primary + '40' }]}>
                          <LinearGradient colors={s.icon === 'trophy' ? ['#FFE27A', '#E9A400'] : accentGradient} style={styles.statIcon}>
                            <Ionicons name={s.icon as IconName} size={20} color={s.icon === 'trophy' ? '#3B1D00' : '#fff'} />
                          </LinearGradient>
                          <View style={{ flex: 1 }}>
                            <T style={[styles.statValue, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
                              {s.value}
                            </T>
                            <T variant="tiny" muted numberOfLines={1}>
                              {s.label}
                            </T>
                          </View>
                          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                        </View>
                      );
                    }
                    const tile = (
                      <LinearGradient colors={statLook(s.key)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.stat, s.key === 'aurex' && styles.statInShine]}>
                        <View style={styles.statGloss} pointerEvents="none" />
                        {/* Coins and Aurex: the coin itself, bigger, with no circle behind it (it hid the coin). */}
                        {s.icon === 'aurex' ? (
                          <AurexIcon size={44} />
                        ) : s.icon === 'coin' ? (
                          <CoinIcon size={44} />
                        ) : (
                          <View style={styles.statIcon}>
                            <Ionicons name={s.icon} size={20} color={s.icon === 'trophy' ? '#FDE68A' : '#fff'} />
                          </View>
                        )}
                        <View style={{ flex: 1, marginLeft: coinLike ? -2 : 0 }}>
                          <T style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
                            {s.value}
                          </T>
                          <T variant="tiny" color="rgba(255,255,255,0.85)" numberOfLines={1}>
                            {s.label}
                          </T>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.75)" />
                      </LinearGradient>
                    );
                    return s.key === 'aurex' ? (
                      <ShinyBorder radius={radius.lg} width={2}>
                        {tile}
                      </ShinyBorder>
                    ) : (
                      tile
                    );
                  })()}
                </Pressable>
              ))}
            </Row>
          ))}
        </View>
      </View>

      {/* Store: every premium look with its price (Coming soon; admins can use them all). */}
      {/* Store + Premium side by side (owner, 2026-12-13), both in the theme with a shiny edge. */}
      <Row gap={spacing.sm} style={{ marginTop: spacing.md, alignItems: 'stretch' }}>
        {(
          [
            ['Store', 'diamond-stone', t('store.title'), t('store.short'), [heroGradient[0], heroGradient[1], heroGradient[2]]],
            ['Premium', 'crown', t('subscription.title'), p?.isPremium ? t('subscription.activeShort') : t('subscription.short'), [heroGradient[0], currentAppTheme().createCard[0], currentAppTheme().createCard[1]]],
          ] as const
        ).map(([route, icon, title, sub, bg]) => (
          <Pressable key={route} onPress={withTap(() => navigation.navigate(route))} style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.97 }] }]}>
            <ShinyBorder radius={18} width={2.5}>
              <LinearGradient colors={bg} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.storeCard}>
                {/* Minted gold badge: gold ring, dark enamel centre, gold icon. */}
                <LinearGradient colors={['#FFF6C8', '#F5B700', '#9A6200']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={styles.storeIcon}>
                  <LinearGradient colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0.25)']} style={styles.storeIconCore}>
                    <MaterialCommunityIcons name={icon} size={19} color="#FDE68A" />
                  </LinearGradient>
                </LinearGradient>
                <View style={{ flex: 1 }}>
                  <T style={styles.storeTitle} numberOfLines={1}>
                    {title}
                  </T>
                  <T variant="tiny" color="rgba(255,255,255,0.8)" numberOfLines={1}>
                    {sub}
                  </T>
                </View>
              </LinearGradient>
            </ShinyBorder>
          </Pressable>
        ))}
      </Row>

      <Section icon="color-palette" title={t('profile.lookTitle')} />
      <Card>
        <T variant="smallBold" muted style={{ marginBottom: spacing.sm }}>
          {t('profile.language')}
        </T>
        <Row gap={spacing.sm}>
          {LANGS.map(([value, glyph, label]) => {
            const on = settings.language === value;
            return (
              <ChoiceTile key={value} active={on} onPress={() => changeLanguage.mutate(value)}>
                <T style={[styles.glyph, { color: on ? '#fff' : colors.primary }]} maxFontSizeMultiplier={1}>
                  {glyph}
                </T>
                <T variant="smallBold" color={on ? '#fff' : colors.text}>
                  {label}
                </T>
              </ChoiceTile>
            );
          })}
        </Row>
        <T variant="smallBold" muted style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>
          {t('profile.theme')}
        </T>
        <Row gap={spacing.sm}>
          {THEMES.map(([value, icon, key]) => {
            const on = settings.themeMode === value;
            return (
              <ChoiceTile key={value} active={on} onPress={() => settings.set({ themeMode: value })}>
                <Ionicons name={icon} size={22} color={on ? '#FDE68A' : colors.primary} />
                <T variant="smallBold" color={on ? '#fff' : colors.text} numberOfLines={1}>
                  {t(key)}
                </T>
              </ChoiceTile>
            );
          })}
        </Row>
      </Card>

      {/* Looks: each picker opens on its own page (drawing them all here made Profile hang). */}
      <Section icon="sparkles" title={t('profile.looks')} />
      <View style={{ gap: spacing.sm }}>
        {looks.map((l) => (
          <LookRow key={l.which} icon={l.icon} tint={l.tint} title={t(LOOKS_TITLE[l.which])} value={l.value} onPress={() => navigation.navigate('Looks', { which: l.which })} />
        ))}
      </View>

      <Section icon="volume-high" title={t('profile.soundVoice')} />
      {/* One big card per row: music, button sounds, prize & game sounds, strike sound, calling numbers aloud, vibration. */}
      <SoundSwitches />
      {/* The caller's voice: a matching card that opens the voice list. */}
      <Pressable onPress={withTap(() => setVoicesOpen((v) => !v))} style={({ pressed }) => [{ marginTop: spacing.sm }, pressed && { transform: [{ scale: 0.98 }] }]}>
        <View style={[styles.voiceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <LinearGradient colors={tints[2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.voiceIcon}>
            <Ionicons name="mic" size={20} color="#fff" />
          </LinearGradient>
          <T style={[styles.voiceTitle, { color: colors.text }]} numberOfLines={1}>
            {t('profile.callerVoice')}
          </T>
          <Ionicons name={voicesOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
        </View>
      </Pressable>
      {voicesOpen ? (
        <Card style={{ marginTop: spacing.sm }}>
          <VoicePicker language={settings.language} />
        </Card>
      ) : null}


      <Section icon="help-buoy" title={t('profile.help')} />
      <Card style={{ paddingVertical: spacing.xs }}>
        <LinkRow icon="book" label={t('profile.howToPlay')} tint={tints[0][1]} onPress={() => navigation.navigate('HowToPlay')} />
        <LinkRow icon="mail" label={t('profile.support')} tint={tints[1][1]} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
        <LinkRow icon="document-text" label={t('profile.terms')} tint={tints[5][1]} onPress={() => Linking.openURL(TERMS_URL)} />
        <LinkRow icon="lock-closed" label={t('profile.privacy')} tint={tints[3][1]} onPress={() => Linking.openURL(PRIVACY_URL)} />
      </Card>

      <Section icon="person-circle" title={t('profile.account')} />
      <Card style={{ paddingVertical: spacing.xs }}>
        <LinkRow icon="create" label={t('profile.edit')} tint={tints[2][1]} onPress={() => navigation.navigate('EditProfile')} />
        <GoogleRow />
        <PlayGamesRow />
        <LinkRow icon="ban" label={t('moderation.blockedList')} tint={TINT.blocked} onPress={openBlockedList} />
        <LinkRow icon="log-out" label={t('profile.logout')} onPress={() => setConfirm('logout')} danger />
        <LinkRow icon="trash" label={t('profile.deleteAccount')} onPress={() => setConfirm('delete')} danger />
      </Card>
      <T variant="tiny" muted center style={{ marginTop: spacing.lg }}>
        {t('profile.version', { version: Constants.expoConfig?.version ?? '1.0.0' })}
      </T>

      <ConfirmModal
        visible={confirm !== null}
        icon={confirm === 'delete' ? 'trash' : 'log-out'}
        title={confirm === 'delete' ? t('profile.deleteAccount') : t('profile.logout')}
        message={confirm === 'delete' ? t('profile.deleteConfirm') : t('profile.logoutConfirm')}
        confirmLabel={confirm === 'delete' ? t('profile.deleteAccount') : t('profile.logout')}
        loading={busy}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </Screen>
  );
}

// Stat tiles in the app theme's own colours (owner, 2026-12-12): games = accent pair, prizes = the Create card,
// coins + Aurex = the header colours (Aurex with a shiny gold edge (like the Store card).
function statLook(key: string): readonly [string, string, ...string[]] {
  const th = currentAppTheme();
  if (key === 'prizes') return [th.createCard[0], th.createCard[1]];
  if (key === 'coins' || key === 'aurex') return [heroGradient[0], heroGradient[1], heroGradient[2]];
  return [accentGradient[0], accentGradient[1]];
}

const styles = StyleSheet.create({
  storeCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: spacing.md, borderRadius: 15.5 },
  storeIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  storeIconCore: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,241,168,0.6)' },
  storeTitle: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: '#FDE68A' },
  profileCard: { borderRadius: radius.xl, borderWidth: 1, overflow: 'hidden' },
  cover: { height: 104, overflow: 'hidden', alignItems: 'center' },
  rays: { position: 'absolute', top: -210, left: '50%', marginLeft: -260 },
  avatarWrap: { alignSelf: 'center', marginTop: -54 },
  ring: { padding: 3, borderRadius: 60 },
  ringGap: { padding: 3, borderRadius: 56 },
  name: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 30, marginTop: spacing.sm },
  editBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' },
  statInShine: { borderWidth: 0, borderRadius: radius.lg - 2, paddingVertical: 10 },
  statGloss: { position: 'absolute', top: 0, left: 0, right: 0, height: '48%', backgroundColor: 'rgba(255,255,255,0.12)' },
  statIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  statValue: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: '#fff' },
  choice: { alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: spacing.md, borderRadius: radius.lg, borderWidth: 1.5 },
  choiceTick: { position: 'absolute', right: 6, top: 6 },
  glyph: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28 },
  sectionLabel: { marginTop: spacing.lg, marginBottom: spacing.sm, paddingHorizontal: 4 },
  voiceCard: { height: 62, borderRadius: radius.lg, borderWidth: 1.5, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  voiceIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  voiceTitle: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  settingIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
