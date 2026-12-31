import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useState } from 'react';
import { useAutoStrike } from '@/services/autoStrike';
import { usePlayLimits } from '@/services/limits';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CoinIcon } from '@/components/CoinIcon';
import { Button, Card, centeredInput, Chip, IconButton, Row, Stepper, T, TextField, Toggle } from '@/components/ui';
import { formatRupees } from '@/components/Money';
import { roomKey } from '@/hooks/useRoom';
import { roomService } from '@/services/roomService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { LinearGradient } from 'expo-linear-gradient';
import { fonts, heroGradient, radius, spacing, themeTints, useThemeColors } from '@/theme';
import { claimRule, ClaimRule, HintMode, RoomState, RoomVisibility } from '@/types/api';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { useSettingsStore } from '@/state/settingsStore';
import { GameSettingsSheet } from './GameSettingsSheet';
import { withTap } from '@/services/sounds';

/** A small − value + control. */
function MiniStepper({
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
  display: string;
}) {
  return <Stepper small width={44} value={value} min={min} max={max} step={step} onChange={onChange} display={display} />;
}

/** One compact setting line: small icon, name + what the value means, control on the right. */
function OptionRow({
  icon,
  color,
  title,
  meaning,
  last,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  title: string;
  meaning: string;
  last?: boolean;
  children: React.ReactNode;
}) {
  const { colors } = useThemeColors();
  return (
    <View style={[styles.optRow, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}>
      <View style={[styles.optDot, { backgroundColor: color + '22' }]}>
        <Ionicons name={icon} size={15} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <T variant="smallBold">{title}</T>
        <T variant="tiny" muted numberOfLines={2}>
          {meaning}
        </T>
      </View>
      {children}
    </View>
  );
}

/**
 * The chosen rule's settings, compact and always open under its card: one line each for Time to
 * check and Late claim (Normal) and Auto hint (Normal / Fastest finger), each saying what its
 * value means. Auto has no settings.
 */
export function RuleOptions({
  rule,
  checkSeconds,
  onCheckSeconds,
  lateClaim,
  onLateClaim,
}: {
  rule: ClaimRule;
  checkSeconds: number;
  onCheckSeconds: (s: number) => void;
  lateClaim: number;
  onLateClaim: (n: number) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  if (rule !== 'normal') return null;
  const normal = true;
  return (
    <View style={[styles.attached, { backgroundColor: colors.surfaceAlt }]}>
      {normal ? (
        <>
          <OptionRow
            icon="hourglass"
            color="#4338CA"
            title={t('create.checkTime')}
            meaning={t('create.checkMeansSeconds', { count: checkSeconds })}
          >
            {/* 5 / 10 / 15 / 30 s as − 5s + (owner, 2026-12-09). */}
            <MiniStepper
              value={Math.max(0, CHECK_CHOICES.indexOf(checkSeconds as (typeof CHECK_CHOICES)[number]))}
              min={0}
              max={CHECK_CHOICES.length - 1}
              step={1}
              onChange={(i) => onCheckSeconds(CHECK_CHOICES[i])}
              display={`${checkSeconds}s`}
            />
          </OptionRow>
          <OptionRow
            icon="time"
            color="#D97706"
            title={t('create.lateClaim')}
            meaning={lateClaim === 0 ? t('create.lateClaimOffDesc') : t('create.lateClaimOnDesc', { count: lateClaim })}
          >
            <MiniStepper value={lateClaim} min={0} max={90} step={1} onChange={onLateClaim} display={lateClaim === 0 ? t('common.off') : String(lateClaim)} />
          </OptionRow>
        </>
      ) : null}
    </View>
  );
}

/** The check-time choices. */
export const CHECK_CHOICES = [5, 10, 15, 30] as const;

const RULE_ICONS: Record<ClaimRule, keyof typeof Ionicons.glyphMap> = {
  normal: 'shield-checkmark',
  fastest: 'flash',
  auto: 'hardware-chip',
};

/** Normal / Fastest finger / Auto as full-width cards; Normal's text shows the chosen check time. */
export function RulePicker({
  value,
  onChange,
  checkSeconds,
  options,
}: {
  value: ClaimRule;
  onChange: (r: ClaimRule) => void;
  checkSeconds: number;
  /** The chosen rule's settings, drawn joined under its card (Auto has none). */
  options?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const time = t('common.seconds', { count: checkSeconds || 5 });
  // All three rules one under another (nothing hidden off-screen); the chosen one glows.
  return (
    <View style={{ gap: spacing.sm }}>
      {/* Auto rule removed (owner, 2026-12-09): each player picks Manual / Auto strike in the game settings. */}
      {(['normal', 'fastest'] as ClaimRule[]).map((m) => {
        const active = value === m;
        const hasSettings = m === 'normal';
        const joined = active && hasSettings && !!options;
        const body = (
          <Row gap={spacing.md}>
            <View style={[styles.optIcon, { backgroundColor: active ? 'rgba(255,255,255,0.22)' : colors.surface }]}>
              <Ionicons name={RULE_ICONS[m]} size={19} color={active ? '#fff' : (colors.primaryText ?? colors.primary)} />
            </View>
            <View style={{ flex: 1 }}>
              <Row gap={6}>
                <T variant="h3" color={active ? '#fff' : colors.text}>
                  {t(`create.rule_${m}`)}
                </T>
                {m === 'normal' ? (
                  <View style={[styles.recommended, { backgroundColor: active ? 'rgba(253,230,138,0.25)' : colors.surface }]}>
                    <T variant="tiny" color={active ? '#FDE68A' : (colors.primaryText ?? colors.primary)}>
                      {t('create.recommended')}
                    </T>
                  </View>
                ) : null}
              </Row>
              <T variant="tiny" color={active ? 'rgba(255,255,255,0.88)' : colors.textMuted}>
                {m === 'normal' ? t('create.rule_normal_desc', { time }) : t(`create.rule_${m}_desc`)}
              </T>
              {hasSettings && !active ? (
                <Row gap={4} style={{ marginTop: 4 }}>
                  <Ionicons name="settings-outline" size={12} color={colors.primaryText ?? colors.primary} />
                  <T variant="tiny" color={colors.primaryText ?? colors.primary}>
                    {t('create.hasSettings')}
                  </T>
                </Row>
              ) : null}
            </View>
            <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={active ? '#FDE68A' : colors.textMuted} />
          </Row>
        );
        const card = (
          <Pressable
            key={m}
            onPress={() => onChange(m)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => pressed && { opacity: 0.85 }}
          >
            {active ? (
              <LinearGradient
                colors={heroGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.ruleCard, { borderColor: '#FDE68A' }, joined && styles.ruleCardJoined]}
              >
                {body}
              </LinearGradient>
            ) : (
              <View style={[styles.ruleCard, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}>{body}</View>
            )}
          </Pressable>
        );
        // The selected rule and its settings form one joined block.
        return joined ? (
          <View key={m}>
            {card}
            {options}
          </View>
        ) : (
          card
        );
      })}
    </View>
  );
}

/**
 * Auto hint kind as two side-by-side cards with a tiny preview: the newest number only, until
 * the next call (default), or every called number until struck. The chosen card glows.
 */
export function HintModePicker({ value, onChange }: { value: HintMode; onChange: (m: HintMode) => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const opts: { m: HintMode; icon: keyof typeof Ionicons.glyphMap; title: string; desc: string; glow: number[] }[] = [
    { m: 'next', icon: 'flash', title: t('create.hintNext'), desc: t('create.hintNextShort'), glow: [2] },
    { m: 'struck', icon: 'layers', title: t('create.hintStruck'), desc: t('create.hintStruckShort'), glow: [0, 1, 2] },
  ];
  return (
    <Row gap={spacing.sm} style={{ marginTop: spacing.sm, alignItems: 'stretch' }}>
      {opts.map((o) => {
        const on = value === o.m;
        return (
          <Pressable
            key={o.m}
            onPress={() => onChange(o.m)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={({ pressed }) => [
              styles.hintCard,
              { borderColor: on ? (colors.primaryText ?? colors.primary) : colors.border, backgroundColor: on ? colors.primary + '14' : colors.surface },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={[styles.hintIcon, { backgroundColor: on ? colors.primary : colors.surfaceAlt }]}>
                <Ionicons name={o.icon} size={13} color={on ? '#fff' : colors.textMuted} />
              </View>
              <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={18} color={on ? (colors.primaryText ?? colors.primary) : colors.textMuted} />
            </Row>
            {/* Mini preview: three called numbers, the glowing ones lit. */}
            <Row gap={4} style={{ marginTop: 6 }}>
              {[0, 1, 2].map((i) => {
                const lit = o.glow.includes(i);
                return (
                  <View
                    key={i}
                    style={[
                      styles.hintDot,
                      { backgroundColor: lit ? colors.primary : colors.surfaceAlt, borderColor: lit ? (colors.primaryText ?? colors.primary) : colors.border },
                    ]}
                  />
                );
              })}
            </Row>
            <T variant="smallBold" color={on ? (colors.primaryText ?? colors.primary) : colors.text} style={{ marginTop: 6 }} numberOfLines={2}>
              {o.title}
            </T>
            <T variant="tiny" muted numberOfLines={2}>
              {o.desc}
            </T>
          </Pressable>
        );
      })}
    </Row>
  );
}

/** One setting tile: a round icon in its own colour, the name, and the value in bold. */
function SummaryItem({ icon, label, value, tint }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string; tint: [string, string] }) {
  const { colors } = useThemeColors();
  return (
    <View style={[styles.item, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
      <LinearGradient colors={tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.itemIcon}>
        <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} style={styles.itemGloss} pointerEvents="none" />
        <Ionicons name={icon} size={15} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <T variant="tiny" muted numberOfLines={1}>
          {label}
        </T>
        <T variant="smallBold" numberOfLines={1}>
          {value}
        </T>
      </View>
    </View>
  );
}

/**
 * The room's current settings, shown to everyone in the lobby (redesigned 2026-12-09): a dark
 * header in the theme colours (stars + gold line) with the rule as its headline and Edit for the
 * host, colour-coded tiles for every setting, and this player's own strike / hint settings.
 */
export function RoomSettingsCard({ state, isHost }: { state: RoomState; isHost: boolean }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { room } = state;
  const [editing, setEditing] = useState(false);
  const [mineOpen, setMineOpen] = useState(false);
  const rule = claimRule(room);
  const canEdit = isHost && state.game?.status === 'lobby' && room.status === 'open';
  const autoOk = useAutoStrike().ok;
  const strikeMode = useSettingsStore((s) => s.strikeMode) === 'auto' && autoOk ? 'auto' : 'manual';
  const autoHint = useSettingsStore((s) => s.autoHint);
  const hintMode = useSettingsStore((s) => s.hintMode);
  const time = t('common.seconds', { count: room.checkSeconds || 5 });
  return (
    <View style={[styles.roomCard, { backgroundColor: 'transparent', borderColor: colors.border }]}>
      <GlassSheen radius={radius.xl} />
      <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.setHead}>
        <HeaderStars few avoid={(w, h) => [{ x1: 0, y1: 0, x2: 60, y2: h }, { x1: w - 110, y1: 0, x2: w, y2: h }]} />
        <GoldLine />
        <View style={styles.setBadge}>
          <Ionicons name={RULE_ICONS[rule]} size={22} color="#FDE68A" />
        </View>
        <View style={{ flex: 1 }}>
          <T variant="tiny" color="rgba(255,255,255,0.7)" style={{ letterSpacing: 1, fontFamily: fonts.semibold }}>
            {t('lobby.roomSettings').toUpperCase()}
          </T>
          <T variant="h3" color="#fff" numberOfLines={1}>
            {t(`create.rule_${rule}`)}
          </T>
          <T variant="tiny" color="rgba(255,255,255,0.8)" numberOfLines={2}>
            {rule === 'normal' ? t('create.rule_normal_desc', { time }) : t(`create.rule_${rule}_desc`)}
          </T>
        </View>
        {canEdit ? (
          <Pressable onPress={withTap(() => setEditing(true))!} style={({ pressed }) => [styles.editBtn, pressed && { opacity: 0.85 }]}>
            <Ionicons name="create" size={14} color="#3B1D00" />
            <T variant="tiny" color="#3B1D00" style={{ fontFamily: fonts.bold }}>
              {t('common.edit')}
            </T>
          </Pressable>
        ) : null}
      </LinearGradient>
      <View style={[styles.grid, { padding: spacing.md }]}>
        {rule === 'normal' ? <SummaryItem icon="hourglass" tint={themeTints()[0]} label={t('create.checkTime')} value={time} /> : null}
        {rule === 'normal' ? (
          <SummaryItem
            icon="time"
            tint={['#FBBF24', '#D97706']}
            label={t('create.lateClaim')}
            value={room.lateClaimCalls > 0 ? t('create.lateClaimValue', { count: room.lateClaimCalls }) : t('common.off')}
          />
        ) : null}
        <SummaryItem
          icon={room.stakeMode === 'coins' ? 'logo-bitcoin' : room.stakeMode === 'free' ? 'gift' : 'pricetag'}
          tint={['#FDE68A', '#B87400']}
          label={t('create.stakeTitle')}
          value={room.stakeMode === 'free' ? t('create.stake_free') : `${t(`create.stake_${room.stakeMode}`)} · ${formatRupees(room.ticketPrice)}`}
        />
        <SummaryItem icon="layers" tint={themeTints()[1]} label={t('create.maxTickets')} value={String(room.maxTickets ?? 3)} />
        <SummaryItem icon="people" tint={themeTints()[2]} label={t('create.maxPlayers')} value={String(room.maxPlayers)} />
        <SummaryItem
          icon={room.visibility === 'public' ? 'earth' : 'lock-closed'}
          tint={themeTints()[3]}
          label={t('create.visibility')}
          value={t(`visibility.${room.visibility}`)}
        />
        <SummaryItem icon="chatbubbles" tint={themeTints()[4]} label={t('create.chat')} value={room.chatEnabled ? t('common.on') : t('common.off')} />
        <SummaryItem icon="timer-outline" tint={themeTints()[5]} label={t('game.speedTitle')} value={t('common.seconds', { count: room.callIntervalSeconds })} />
        {room.kind === 'series' ? (
          <SummaryItem icon="albums" tint={themeTints()[0]} label={t('create.seriesGames')} value={room.seriesLength > 0 ? String(room.seriesLength) : t('create.noLimit')} />
        ) : null}
      </View>
      {/* This player's own settings (strike mode + auto hint), changed from the game settings. */}
      <Pressable
        onPress={withTap(() => setMineOpen(true))!}
        style={({ pressed }) => [styles.mine, { borderColor: colors.border, backgroundColor: pressed ? colors.surfaceAlt : 'transparent' }]}
      >
        <Ionicons name="finger-print" size={18} color={colors.primaryText ?? colors.primary} />
        <View style={{ flex: 1 }}>
          <T variant="tiny" muted>
            {t('lobby.mySettings')}
          </T>
          <T variant="smallBold" numberOfLines={1}>
            {t(strikeMode === 'auto' ? 'game.strikeAuto' : 'game.strikeManual')}
            {' · '}
            {t('create.autoHint')} {autoHint ? (hintMode === 'next' ? t('create.hintNext') : t('create.hintStruck')) : t('common.off')}
          </T>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </Pressable>
      {canEdit ? <RoomSettingsModal visible={editing} state={state} onClose={() => setEditing(false)} /> : null}
      <GameSettingsSheet visible={mineOpen} state={state} isHost={isHost} onClose={() => setMineOpen(false)} />
    </View>
  );
}

/** Host edits the room while the lobby is open; everyone gets the new settings live. */
export function RoomSettingsModal({ visible, state, onClose }: { visible: boolean; state: RoomState; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { room } = state;
  const priceLocked = (state.game?.ticketCount ?? 0) > 0;

  const [title, setTitle] = useState(room.title);
  const [visibility, setVisibility] = useState<RoomVisibility>(room.visibility);
  const [maxPlayers, setMaxPlayers] = useState(room.maxPlayers);
  const [price, setPrice] = useState(String(Number(room.ticketPrice)));
  const roomRule = (): ClaimRule => (claimRule(room) === 'auto' ? 'normal' : claimRule(room));
  const [rule, setRule] = useState<ClaimRule>(roomRule());
  const [checkSeconds, setCheckSeconds] = useState(room.checkSeconds || 5);
  const [chat, setChat] = useState(room.chatEnabled);
  const [lateClaim, setLateClaim] = useState(room.lateClaimCalls ?? 0);
  const [speed, setSpeed] = useState(room.callIntervalSeconds);
  const [stake, setStake] = useState<'free' | 'coins' | 'amount'>(room.stakeMode ?? 'amount');
  const [maxTickets, setMaxTickets] = useState(room.maxTickets ?? 3);
  const limits = usePlayLimits();
  // Never below what the room already has (an older / handed-over room keeps its numbers).
  const playersMax = Math.max(limits.housiePlayers, room.maxPlayers);
  const ticketsMax = Math.max(limits.housieTickets, room.maxTickets ?? 3);
  const isSeries = room.kind === 'series';
  /** Series: 0 = no limit; the game in the lobby is number gamesPlayed + 1. */
  const [limitGames, setLimitGames] = useState(room.seriesLength > 0);
  const minGames = Math.max(2, room.gamesPlayed + 1);
  const [seriesGames, setSeriesGames] = useState(Math.max(minGames, room.seriesLength || 5));

  // Fresh values every time it opens.
  useEffect(() => {
    if (!visible) return;
    setTitle(room.title);
    setVisibility(room.visibility);
    setMaxPlayers(room.maxPlayers);
    setPrice(String(Number(room.ticketPrice)));
    setRule(roomRule());
    setCheckSeconds(room.checkSeconds || 5);
    setChat(room.chatEnabled);
    setLateClaim(room.lateClaimCalls ?? 0);
    setSpeed(room.callIntervalSeconds);
    setStake(room.stakeMode ?? 'amount');
    setMaxTickets(room.maxTickets ?? 3);
    setLimitGames(room.seriesLength > 0);
    setSeriesGames(Math.max(minGames, room.seriesLength || 5));
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useMutation({
    mutationFn: () =>
      roomService.updateSettings(room.id, {
        title: title.trim() || room.title,
        visibility,
        maxPlayers,
        ticketPrice: stake === 'free' ? 0 : stake === 'coins' ? Math.round(Number(price) || 0) : Number(price) || 0,
        rule,
        checkSeconds,
        autoMark: room.autoMark,
        hintMode: room.hintMode ?? 'next',
        chatEnabled: chat,
        lateClaimCalls: rule === 'normal' ? lateClaim : 0,
        callIntervalSeconds: speed,
        stakeMode: stake,
        maxTickets,
        seriesLength: isSeries ? (limitGames ? seriesGames : 0) : undefined,
      }, {
        lateClaimCalls: room.lateClaimCalls ?? 0,
        callIntervalSeconds: room.callIntervalSeconds,
        seriesLength: room.seriesLength,
        stakeMode: room.stakeMode ?? 'amount',
        maxTickets: room.maxTickets ?? 3,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: roomKey(room.id) });
      showToast({ variant: 'success', title: t('lobby.settingsSaved') });
      onClose();
    },
    onError: (err) => showToast({ variant: 'error', title: errorMessage(err) }),
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: 'transparent', paddingBottom: spacing.lg + insets.bottom }]}>
          <GlassSheen radius={radius.xl} />
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="h2">{t('lobby.editSettings')}</T>
            <IconButton icon="close" onPress={onClose} />
          </Row>
          <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <TextField label={t('create.roomName')} value={title} onChangeText={setTitle} maxLength={40} />

            <T variant="smallBold" muted style={styles.label}>
              {t('create.claimRule')}
            </T>
            <RulePicker
              value={rule}
              onChange={setRule}
              checkSeconds={checkSeconds}
              options={
                <RuleOptions
                  rule={rule}
                  checkSeconds={checkSeconds}
                  onCheckSeconds={setCheckSeconds}
                  lateClaim={lateClaim}
                  onLateClaim={setLateClaim}
                />
              }
            />

            {/* Play for: Free / Coins / ₹ for fun (locked once anyone has tickets). */}
            <T variant="smallBold" muted style={styles.label}>
              {t('create.stakeTitle')}
            </T>
            <Row gap={spacing.sm} style={{ flexWrap: 'wrap', opacity: priceLocked ? 0.5 : 1 }}>
              {(['free', 'coins', 'amount'] as const).map((m) => (
                <Chip key={m} label={t(`create.stake_${m}`)} active={stake === m} onPress={() => !priceLocked && setStake(m)} />
              ))}
            </Row>
            <Row style={{ justifyContent: 'space-between', marginTop: spacing.lg }}>
              <View style={{ flex: 1 }}>
                <T variant="bodyMedium">{t('create.maxTickets')}</T>
                <T variant="tiny" muted>
                  {t('create.maxTicketsDesc')}
                </T>
              </View>
              <Stepper value={maxTickets} min={1} max={ticketsMax} onChange={setMaxTickets} width={44} />
            </Row>

            {stake === 'free' ? null : (
            <>
            <T variant="smallBold" muted style={styles.label}>
              {stake === 'coins' ? t('create.ticketPriceCoins') : t('create.ticketPrice')}
            </T>
            <View style={[styles.priceBox, { borderColor: colors.gold, opacity: priceLocked ? 0.5 : 1 }]}>
              {stake === 'coins' ? (
                <CoinIcon size={26} />
              ) : (
                <T variant="h2" color={colors.goldDark}>
                  ₹
                </T>
              )}
              <TextInput
                value={price}
                editable={!priceLocked}
                onChangeText={(v) => setPrice(v.replace(/[^0-9.]/g, '').slice(0, 8))}
                keyboardType="decimal-pad"
                style={[styles.priceInput, centeredInput, { color: colors.text }]}
              />
            </View>
            </>
            )}
            {priceLocked ? (
              <T variant="tiny" muted style={{ marginTop: 4 }}>
                {t('lobby.priceLocked')}
              </T>
            ) : null}

            <Row style={{ justifyContent: 'space-between', marginTop: spacing.lg }}>
              <T variant="bodyMedium">{t('create.maxPlayers')}</T>
              <Stepper value={maxPlayers} min={Math.max(2, room.memberCount)} max={playersMax} onChange={setMaxPlayers} width={44} />
            </Row>

            {/* Caller speed: seconds between numbers (the host can also change it during a game). */}
            <Row style={{ justifyContent: 'space-between', marginTop: spacing.lg }}>
              <View style={{ flex: 1 }}>
                <T variant="bodyMedium">{t('game.speedTitle')}</T>
                <T variant="tiny" muted>
                  {t('create.speedDesc', { count: speed })}
                </T>
              </View>
              <Stepper value={speed} min={1} max={10} onChange={setSpeed} width={44} />
            </Row>

            {isSeries ? (
              <>
                <Row style={{ justifyContent: 'space-between', marginTop: spacing.lg }}>
                  <View style={{ flex: 1 }}>
                    <T variant="bodyMedium">{t('create.limitGames')}</T>
                    <T variant="tiny" muted>
                      {limitGames ? t('create.limitGamesOn', { count: seriesGames }) : t('create.limitGamesOff')}
                    </T>
                  </View>
                  <Toggle value={limitGames} onValueChange={setLimitGames} />
                </Row>
                {limitGames ? (
                  <Row style={{ justifyContent: 'space-between', marginTop: spacing.sm }}>
                    <T variant="bodyMedium">{t('create.seriesGames')}</T>
                    <Stepper value={seriesGames} min={minGames} max={50} onChange={setSeriesGames} width={44} />
                  </Row>
                ) : null}
              </>
            ) : null}

            <T variant="smallBold" muted style={styles.label}>
              {t('create.visibility')}
            </T>
            <Row gap={spacing.sm}>
              {(['private', 'public'] as RoomVisibility[]).map((v) => (
                <Chip key={v} label={t(`visibility.${v}`)} active={visibility === v} onPress={() => setVisibility(v)} />
              ))}
            </Row>

            <Row style={{ justifyContent: 'space-between', marginTop: spacing.lg }}>
              <T variant="bodyMedium">{t('create.chat')}</T>
              <Toggle value={chat} onValueChange={setChat} />
            </Row>
          </ScrollView>
          <Button
            title={t('common.save')}
            icon="checkmark"
            variant="gold"
            style={{ marginTop: spacing.md }}
            loading={save.isPending}
            onPress={() => save.mutate()}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  optRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 10 },
  optDot: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  mini: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, borderWidth: 1, padding: 2 },
  miniBtn: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  hintSeg: { flexDirection: 'row', borderRadius: 999, borderWidth: 1, padding: 3, gap: 3, marginBottom: 4 },
  hintSegItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 7, borderRadius: 999 },
  setCard: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md },
  setIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  presetRow: { flexDirection: 'row', gap: 6, marginTop: spacing.sm },
  preset: { height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, borderWidth: 1, padding: 3 },
  pillBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  hintCard: { flex: 1, borderWidth: 1.5, borderRadius: radius.md, padding: spacing.sm },
  hintIcon: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  hintDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1 },
  group: { padding: spacing.md, borderWidth: 2 },
  // Every rule card the same size, side by side.
  ruleCard: { padding: spacing.md, borderWidth: 2, borderRadius: radius.lg },
  ruleCardJoined: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 },
  attached: {
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: '#FDE68A',
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  openBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm },
  valueChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  recommended: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  optIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  optIconSm: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  optLine: { paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(124,58,237,0.25)' },
  // Two 48% tiles per row spread evenly (no fixed column gap), so they never drop to one column.
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.sm, justifyContent: 'space-between' },
  item: { width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 8 },
  itemIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  itemGloss: { position: 'absolute', top: 0, left: 0, right: 0, height: '50%' },
  roomCard: { borderRadius: radius.xl, borderWidth: 1, overflow: 'hidden' },
  setHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, paddingBottom: spacing.md + 2 },
  setBadge: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.6)' },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F5B700', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, alignSelf: 'flex-start' },
  mine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginHorizontal: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderRadius: radius.md, padding: spacing.sm },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, maxHeight: '92%' },
  label: { marginTop: spacing.lg, marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 },
  priceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    width: 140,
    height: 52,
  },
  priceInput: { flex: 1, fontFamily: fonts.bold, fontSize: 22, height: 52, paddingHorizontal: 4 },
});
