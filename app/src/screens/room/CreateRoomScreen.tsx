import React, { useEffect, useState } from 'react';
import { usePlayLimits } from '@/services/limits';
import { PlanHint } from '@/components/PlanHint';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { CoinAmount, CoinIcon } from '@/components/CoinIcon';
import { RupeeNote } from '@/components/RupeeNote';
import { Button, Card, centeredInput, Row, Screen, Spacer, Stepper, T, TextField, Toggle } from '@/components/ui';
import { AppIcon } from '@/components/Wordmark';
import { roomService } from '@/services/roomService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import type { PrizeType } from '@/game/engine/ticket';
import { accentGradient, actionEdge, actionInk, actionStops, fonts, goldGradient, heroGradient, radius, spacing, useThemeColors, typography } from '@/theme';
import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import type { ClaimRule, RoomKind, RoomVisibility } from '@/types/api';
import { RuleOptions, RulePicker } from './parts/RoomSettingsModal';
import type { ScreenProps } from '@/navigation/types';
import { RotatingPlaceholder } from '@/components/RotatingPlaceholder';
import { showActionAd, useActionAd } from '@/services/ads';

/**
 * Prizes are NOT chosen here: the host switches each prize on/off and sets its amount in the
 * lobby right before every game, against the real pot. This is only the starting set and the
 * weights for the suggested split (Fast 3 / Fast 7 start switched off).
 */
const DEFAULT_PRIZES: Partial<Record<PrizeType, number>> = {
  fast_5: 10,
  line_1: 10,
  line_2: 10,
  line_3: 10,
  // Columns start switched off (owner, 2026-12-08); the host can switch them on in prize setup.
  full_house: 30,
};
const PRICE_PRESETS = [5, 10, 20, 50, 100];
const COIN_PRESETS = [50, 100, 250, 500, 1000];

/** One numbered step: gradient number badge, title, a one-line "what this is", then its controls. */
function Step({ n, title, hint, children }: { n: number; title: string; hint: string; children: React.ReactNode }) {
  return (
    <Card style={styles.step}>
      <Row gap={spacing.md} style={{ marginBottom: spacing.md }}>
        <LinearGradient colors={actionStops() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.badge}>
          <T variant="h3" color={actionInk()}>
            {n}
          </T>
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T variant="h3">{title}</T>
          <T variant="tiny" muted>
            {hint}
          </T>
        </View>
      </Row>
      {children}
    </Card>
  );
}

/** A choice tile: the selected one glows in the brand gradient with a tick. */
export function ChoiceTile({
  active,
  icon,
  title,
  desc,
  onPress,
  compact,
  iconNode,
  gradient,
}: {
  /** The chosen tile's colours (default: Housie's purple; party games pass their own). */
  gradient?: readonly [string, string, ...string[]];
  active: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  desc: string;
  onPress: () => void;
  /** Three in a row: smaller icon and text, one-line title. */
  compact?: boolean;
  /** Drawn instead of the Ionicon (e.g. the crown coin). */
  iconNode?: React.ReactNode;
}) {
  const { colors } = useThemeColors();
  const iconBox = compact ? styles.tileIconSm : styles.tileIcon;
  const ink = actionInk();
  void gradient;
  const body = (
    <>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={[iconBox, { backgroundColor: active ? 'rgba(255,255,255,0.22)' : colors.surface }]}>
          {iconNode ?? <Ionicons name={icon} size={compact ? 16 : 20} color={active ? ink : (colors.primaryText ?? colors.primary)} />}
        </View>
        <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={compact ? 18 : 22} color={active ? ink : colors.textMuted} />
      </Row>
      <T
        variant={compact ? 'smallBold' : 'h3'}
        color={active ? ink : colors.text}
        style={{ marginTop: compact ? 6 : 8 }}
        numberOfLines={1}
        adjustsFontSizeToFit={compact}
      >
        {title}
      </T>
      <T variant="tiny" color={active ? ink : colors.textMuted} style={active ? { opacity: 0.88 } : undefined} numberOfLines={compact ? 1 : undefined}>
        {desc}
      </T>
    </>
  );
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flex: 1 }, pressed && { opacity: 0.85 }]} accessibilityRole="radio" accessibilityState={{ selected: active }}>
      {active ? (
        <LinearGradient colors={actionEdge() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tileEdge}>
          <LinearGradient colors={actionStops() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.tile, compact && styles.tileSm, styles.tileOn]}>
            {body}
          </LinearGradient>
        </LinearGradient>
      ) : (
        <View style={[styles.tile, compact && styles.tileSm, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>{body}</View>
      )}
    </Pressable>
  );
}

/** A setting line inside a step: icon, title + description, control on the right. */
function SettingLine({
  icon,
  title,
  desc,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  desc?: string;
  children: React.ReactNode;
}) {
  const { colors } = useThemeColors();
  return (
    <Row gap={spacing.md} style={styles.line}>
      <View style={[styles.lineIcon, { backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name={icon} size={18} color={colors.primaryText ?? colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <T variant="bodyMedium">{title}</T>
        {desc ? (
          <T variant="tiny" muted>
            {desc}
          </T>
        ) : null}
      </View>
      {children}
    </Row>
  );
}

export function CreateRoomScreen({ navigation }: ScreenProps<'CreateRoom'>) {
  const { t } = useTranslation();
  const showAd = useActionAd();
  const limits = usePlayLimits();
  const { colors } = useThemeColors();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<RoomKind>('series');
  const [seriesLength, setSeriesLength] = useState(5);
  /** Off = no limit: the series runs until the host taps End series. */
  const [limitGames, setLimitGames] = useState(false);
  const [visibility, setVisibility] = useState<RoomVisibility>('public');
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [price, setPrice] = useState('10');
  /** Play for: free (no price), coins (play coins), or ₹ just for scoring. */
  const [stake, setStake] = useState<'free' | 'coins' | 'amount'>('free');
  /** Most tickets one player may take per game. */
  const [maxTickets, setMaxTickets] = useState(4);
  const [rule, setRule] = useState<ClaimRule>('normal');
  // Owner's defaults: check until everyone is ready (0); late claim 2 numbers.
  const [checkSeconds, setCheckSeconds] = useState(5);
  /** Normal rule "Late claim": 0 = off. */
  const [lateClaimCalls, setLateClaimCalls] = useState(2);
  const [chatEnabled, setChatEnabled] = useState(true);
  /** Seconds between called numbers (default 3; the host can change it any time). */
  const [speed, setSpeed] = useState(3);
  const [loading, setLoading] = useState(false);
  // Example names slide by in the empty name box (like NearbyU's search box): Friends Housie, …
  const nameIdeas = t('create.namePlaceholderList').split('|');

  const priceNum = Number(price);
  const valid = title.trim().length > 0 && Number.isFinite(priceNum) && priceNum >= 0;

  const create = async () => {
    setLoading(true);
    try {
      const { roomId } = await roomService.create({
        title: title.trim(),
        kind,
        visibility,
        maxPlayers: Math.min(maxPlayers, limits.housiePlayers),
        ticketPrice: stake === 'free' ? 0 : stake === 'coins' ? Math.round(priceNum) : priceNum,
        callIntervalSeconds: speed,
        seriesLength: kind === 'series' ? (limitGames ? seriesLength : 0) : 1,
        prizes: DEFAULT_PRIZES,
        rule,
        // Hint and strike mode are each player's own game settings now (owner, 2026-12-09).
        autoMark: true,
        hintMode: 'next',
        chatEnabled,
        checkSeconds,
        lateClaimCalls,
        stakeMode: stake,
        maxTickets: Math.min(maxTickets, limits.housieTickets),
      });
      qc.invalidateQueries({ queryKey: ['myRooms'] });
      await showActionAd();
      navigation.replace('Room', { roomId });
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll title={t('create.title')}>
      {/* Banner: what this screen is for. */}
      <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <HeaderStars few />
        <GoldLine />
        <AppIcon size={54} />
        <View style={{ flex: 1 }}>
          <T variant="h2" color="#fff">
            {t('create.heroTitle')}
          </T>
          <T variant="small" color="rgba(255,255,255,0.88)">
            {t('create.heroSub')}
          </T>
        </View>
      </LinearGradient>

      <Step n={1} title={t('create.roomName')} hint={t('create.nameHint')}>
        <View>
          <TextField value={title} onChangeText={setTitle} maxLength={40} />
          {title ? null : (
            <View pointerEvents="none" style={styles.namePh}>
              <RotatingPlaceholder lines={nameIdeas} style={[typography.bodyMedium, { color: colors.textMuted }]} />
            </View>
          )}
        </View>
      </Step>

      <Step n={2} title={t('create.visibility')} hint={t('create.joinHint')}>
        <Row gap={spacing.sm} style={{ alignItems: 'stretch' }}>
          {(['public', 'private'] as RoomVisibility[]).map((v) => (
            <ChoiceTile
              key={v}
              active={visibility === v}
              icon={v === 'public' ? 'earth' : 'lock-closed'}
              title={t(`visibility.${v}`)}
              desc={v === 'public' ? t('create.publicDesc') : t('create.privateDesc')}
              onPress={() => setVisibility(v)}
            />
          ))}
        </Row>
        {kind === 'series' ? (
          <View style={{ marginTop: spacing.sm }}>
            <SettingLine
              icon="infinite"
              title={t('create.limitGames')}
              desc={limitGames ? t('create.limitGamesOn', { count: seriesLength }) : t('create.limitGamesOff')}
            >
              <Toggle value={limitGames} onValueChange={setLimitGames} />
            </SettingLine>
            {limitGames ? (
              <Row style={{ justifyContent: 'space-between', marginTop: spacing.sm }}>
                <T variant="bodyMedium">{t('create.seriesGames')}</T>
                <Stepper value={seriesLength} min={2} max={50} onChange={setSeriesLength} width={44} />
              </Row>
            ) : null}
          </View>
        ) : null}
      </Step>

      <Step n={3} title={t('create.type')} hint={t('create.typeHint')}>
        <Row gap={spacing.sm} style={{ alignItems: 'stretch' }}>
          {(['series', 'normal'] as RoomKind[]).map((k) => (
            <ChoiceTile
              key={k}
              active={kind === k}
              icon={k === 'series' ? 'layers' : 'grid'}
              title={t(`kind.${k}`)}
              desc={k === 'series' ? t('create.seriesDesc') : t('create.normalDesc')}
              onPress={() => setKind(k)}
            />
          ))}
        </Row>
        <View style={{ marginTop: spacing.sm }}>
          <SettingLine icon="people" title={t('create.maxPlayers')}>
            <Stepper value={Math.min(maxPlayers, limits.housiePlayers)} min={2} max={limits.housiePlayers} onChange={setMaxPlayers} width={44} />
          </SettingLine>
          <PlanHint limits={limits} what="players" />
        </View>
      </Step>

      <Step n={4} title={t('create.stakeTitle')} hint={t('create.stakeHint')}>
        <Row gap={spacing.sm} style={{ alignItems: 'stretch', marginBottom: spacing.md }}>
          {(['free', 'coins', 'amount'] as const).map((m) => (
            <ChoiceTile
              key={m}
              active={stake === m}
              compact
              icon={m === 'free' ? 'gift' : 'cash-outline'}
              iconNode={m === 'coins' ? <CoinIcon size={24} /> : m === 'amount' ? <RupeeNote size={24} /> : undefined}
              title={t(`create.stake_${m}`)}
              desc={t(`create.stake_${m}_desc`)}
              onPress={() => {
                setStake(m);
                if (m === 'coins' && Number(price) < 50) setPrice('50');
              }}
            />
          ))}
        </Row>
        <SettingLine icon="layers" title={t('create.maxTickets')} desc={t('create.maxTicketsDesc')}>
          <Stepper value={Math.min(maxTickets, limits.housieTickets)} min={1} max={limits.housieTickets} onChange={setMaxTickets} width={36} />
        </SettingLine>
        <PlanHint limits={limits} what="tickets" />
        {stake === 'free' ? null : (
        <>
        <T variant="smallBold" muted style={{ marginTop: spacing.md, marginBottom: 6 }}>
          {stake === 'coins' ? t('create.ticketPriceCoins') : t('create.ticketPrice')}
        </T>
        {/* Big amount in a gold frame; type any amount… */}
        <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.priceFrame}>
          <View style={[styles.priceInner, { backgroundColor: colors.surfaceAlt }]}>
            <Row gap={4} style={{ justifyContent: 'center' }}>
              {stake === 'coins' ? <CoinIcon size={34} style={{ alignSelf: 'center' }} /> : <T style={[styles.rupee, { color: colors.goldDark }]}>₹</T>}
              <TextInput
                value={price}
                onChangeText={(v) => setPrice(v.replace(/[^0-9.]/g, '').slice(0, 8))}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                style={[styles.priceInput, centeredInput, { color: colors.text }]}
              />
            </Row>
            <T variant="tiny" muted center>
              {t('create.perTicket')}
            </T>
          </View>
        </LinearGradient>
        {/* …or pick one: five equal buttons in a row. */}
        <T variant="tiny" muted style={{ marginTop: spacing.md, marginBottom: 6 }}>
          {t('create.quickPick')}
        </T>
        <Row gap={6}>
          {(stake === 'coins' ? COIN_PRESETS : PRICE_PRESETS).map((p) => {
            const on = Number(price) === p;
            return (
              <Pressable key={p} onPress={() => setPrice(String(p))} style={({ pressed }) => [{ flex: 1 }, pressed && { opacity: 0.8 }]}>
                {on ? (
                  <LinearGradient colors={actionEdge() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.presetEdge}>
                    <LinearGradient colors={actionStops() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.preset, styles.presetOn]}>
                      {stake === 'coins' ? <CoinAmount value={p} variant="bodyMedium" color={actionInk()} size={14} gap={3} /> : <T variant="bodyMedium" color={actionInk()}>₹{p}</T>}
                    </LinearGradient>
                  </LinearGradient>
                ) : (
                  <View style={[styles.preset, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
                    {stake === 'coins' ? <CoinAmount value={p} variant="bodyMedium" size={14} gap={3} /> : <T variant="bodyMedium">₹{p}</T>}
                  </View>
                )}
              </Pressable>
            );
          })}
        </Row>
        </>
        )}
      </Step>

      <Step n={5} title={t('create.claimRule')} hint={t('create.ruleHint')}>
        {/* The selected rule's settings open right under its card (Auto has none). */}
        <RulePicker
          value={rule}
          onChange={setRule}
          checkSeconds={checkSeconds}
          options={
            <RuleOptions
              rule={rule}
              checkSeconds={checkSeconds}
              onCheckSeconds={setCheckSeconds}
              lateClaim={lateClaimCalls}
              onLateClaim={setLateClaimCalls}
            />
          }
        />
      </Step>

      <Step n={6} title={t('create.extras')} hint={t('create.extrasHint')}>
        <SettingLine icon="timer-outline" title={t('game.speedTitle')} desc={t('create.speedDesc', { count: speed })}>
          <Stepper value={speed} min={1} max={10} onChange={setSpeed} width={40} />
        </SettingLine>
        <SettingLine icon="chatbubbles" title={t('create.chat')} desc={t('create.chatDesc')}>
          <Toggle value={chatEnabled} onValueChange={setChatEnabled} />
        </SettingLine>
      </Step>

      <Spacer h={spacing.lg} />
      <Button title={t('create.create')} variant="gold" shine icon="sparkles" onPress={create} loading={loading} disabled={!valid} ad={showAd} />
      {!valid ? (
        <T variant="tiny" muted center style={{ marginTop: 6 }}>
          {t('create.nameNeeded')}
        </T>
      ) : null}
      <Spacer h={spacing.lg} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Over the name box (same left padding and height as the input).
  namePh: { position: 'absolute', left: spacing.md + 1.5, right: spacing.md, top: 0, height: 52, justifyContent: 'center' },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: 'rgba(253,230,138,0.6)',
  },
  step: { marginTop: spacing.md, padding: spacing.md, borderWidth: 1.5 },
  tileEdge: { flex: 1, borderRadius: radius.lg, padding: 2 },
  tileOn: { borderWidth: 0, borderRadius: radius.lg - 2 },
  presetEdge: { borderRadius: radius.md, padding: 1.5 },
  presetOn: { borderWidth: 0, borderRadius: radius.md - 1.5 },
  badge: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  tile: { flex: 1, padding: spacing.md, borderWidth: 2, borderRadius: radius.lg, gap: 2 },
  tileIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tileSm: { padding: spacing.sm, borderRadius: radius.md },
  tileIconSm: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  line: { paddingVertical: 6 },
  lineIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  priceFrame: { borderRadius: radius.lg, padding: 2.5 },
  priceInner: { borderRadius: radius.lg - 2, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  rupee: { fontFamily: fonts.display, fontSize: 34, lineHeight: 44 },
  priceInput: { minWidth: 80, fontFamily: fonts.display, fontSize: 36, height: 56, paddingHorizontal: 4, paddingVertical: 0 },
  preset: { height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1.5 },
});
