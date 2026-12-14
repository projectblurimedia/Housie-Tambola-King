import { GoldLine, HeaderStars } from '@/components/HeaderStars';
import { EmptyCard } from '@/components/EmptyCard';
import React, { useEffect, useRef, useState } from 'react';
import { withTap } from '@/services/sounds';
import { ActivityIndicator, Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { BigAction, SectionHeading } from '@/screens/home/HomeScreen';
import { PartyGamesStack, PartyPublicCard } from './parts/PartyLists';
import { PartyMenu } from './parts/PartyMenu';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { CoinIcon } from '@/components/CoinIcon';
import { RupeeNote } from '@/components/RupeeNote';
import { Button, centeredInput, IconButton, Row, Screen, Stepper, T, TextField, Toggle } from '@/components/ui';
import { RotatingPlaceholder } from '@/components/RotatingPlaceholder';
import { typography } from '@/theme';
import { GameArtView } from './parts/GameArtView';
import { useMe } from '@/hooks/useMe';
import { isBoardGame, PARTY_LIMITS, partyService, type PartyKind, type PartyOptions } from '@/services/partyService';
import { errorMessage } from '@/localization/errorMessages';
import { showToast } from '@/state/toastStore';
import { fonts, radius, spacing, ThemeOverride, useThemeColors } from '@/theme';
import type { ScreenProps } from '@/navigation/types';
import { PARTY_LOOK, PARTY_THEME } from './parts/Premium';
import { RulesModal } from './parts/RulesModal';
import { MiniBoard } from './parts/SnakesBoard';
import { useAfterOpen } from '@/hooks/useAfterOpen';
import { BOARD_DESIGNS, PREMIUM_DESIGN_FROM, designTile } from './parts/snakesThemes';
import { THEME_PACKS, PACK_BIZ_FROM, PACK_CHAMMA_FROM, PACK_DRAW_FROM, PACK_SNAKES_FROM } from '@/theme/themePacks';
import { useSettingsStore } from '@/state/settingsStore';
import { useLookAccess } from '@/services/lookAccess';
import { PremiumLabel } from '@/components/PremiumLabel';
import { ChammaLookThumb, LookPicker, PREMIUM_CHAMMA_FROM } from './parts/LookPicker';
import { BIZ_LOOK_KEYS, PREMIUM_BIZ_FROM } from './parts/bizLooks';
import { DRAW_LOOKS, PREMIUM_DRAW_FROM } from './parts/drawLooks';
import { DrawLookThumb } from './parts/DrawThumb';
import { CHAMMA_LOOKS } from './parts/chammaLooks';
import { CodeInput } from './parts/CodeInput';
import { SNL_BOARDS, SNL_LEVELS, SNL_PER_LEVEL, snlLevelOf } from '@/game/engine/board';
import { BIZ_MAP_IDS, BIZ_MAPS, type BizMapId } from '@/game/engine/biz';
import { BizMapPreview } from './parts/BizBoard';
import { ChoiceTile } from '@/screens/room/CreateRoomScreen';
import { Avatar } from '@/components/Avatar';
import { Rays } from '@/components/Wordmark';
import { GOLD_EDGE } from './parts/Premium';
import { AdBanner } from '@/components/AdBanner';
import { SponsoredCard } from '@/components/SponsoredCard';
import { isSponsored, withSponsored } from '@/services/ads';
import { ChoiceCard, DropCard, DropScope, OptionGrid, OptionSection, RuleCard, StepCard } from './parts/CreateOptions';
import { afterCreateJoin } from '@/services/ads';

const COIN_PRESETS = [50, 100, 250, 500, 1000];
const AMOUNT_PRESETS = [10, 20, 50, 100, 200];
const SAFE_CELLS = {
  corners: new Set([22, 14, 2, 10, 12, 6, 8, 16, 18]),
  straight: new Set([22, 14, 2, 10, 12, 7, 11, 13, 17]),
};

/** A tiny 5×5 board showing which squares are safe in a layout. */
function SafeDiagram({ mode, on }: { mode: 'corners' | 'straight'; on: boolean }) {
  return (
    <View style={styles.diagram}>
      {Array.from({ length: 25 }, (_, i) => (
        <View
          key={i}
          style={[
            styles.diagramCell,
            { backgroundColor: SAFE_CELLS[mode].has(i) ? (on ? '#FDE68A' : '#F59E0B') : on ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.08)' },
          ]}
        />
      ))}
    </View>
  );
}

/** One of a few choices: the chosen one turns gold with a tick (the page itself is in the game's colours, so gold stands out). */
function Choice({
  active,
  title,
  desc,
  colors,
  onPress,
  children,
}: {
  active: boolean;
  title: string;
  desc: string;
  colors: [string, string];
  onPress: () => void;
  children?: React.ReactNode;
}) {
  const { colors: c } = useThemeColors();
  const body = (
    <>
      {children}
      <T variant="smallBold" color={active ? '#3B1D00' : c.text} center style={{ marginTop: children ? 6 : 0 }}>
        {title}
      </T>
      <T variant="tiny" color={active ? 'rgba(59,29,0,0.8)' : c.textMuted} center>
        {desc}
      </T>
    </>
  );
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.97 }] }]} accessibilityRole="radio" accessibilityState={{ selected: active }}>
      {active ? (
        <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.choice, styles.choiceOn]}>
          {body}
          <View style={styles.choiceTick}>
            <Ionicons name="checkmark" size={12} color="#fff" />
          </View>
        </LinearGradient>
      ) : (
        <View style={[styles.choice, { backgroundColor: c.surfaceAlt, borderWidth: 1, borderColor: c.border }]}>{body}</View>
      )}
    </Pressable>
  );
}

/** A party game's details: what it is, how it goes, then create (with its options) or join. */
/** Easy / Medium / Hard: each in its own colours (green, amber, red) with its badge; the chosen one
 * lifts a little with a gold rim and a tick, the others dim. */
const LEVEL_ICON = { easy: 'leaf', medium: 'flash', hard: 'flame' } as const;

/**
 * Easy / Medium / Hard as one sliding switch: a dark rounded track, a gold highlight that slides
 * to the chosen level, and in each part its icon, name, and the board's snakes / ladders.
 */
function LevelSwitch({ value, items, onChange }: { value: number; items: { key: keyof typeof LEVEL_ICON; title: string; snakes: number; ladders: number }[]; onChange: (i: number) => void }) {
  const [w, setW] = useState(0);
  const slide = useRef(new Animated.Value(value)).current;
  useEffect(() => {
    Animated.spring(slide, { toValue: value, friction: 8, tension: 120, useNativeDriver: true }).start();
  }, [value, slide]);
  const part = w / items.length;
  return (
    <View style={styles.lsTrack} onLayout={(e) => setW(e.nativeEvent.layout.width - 8)}>
      {part > 0 ? (
        <Animated.View style={[styles.lsThumb, { width: part, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, part] }) }] }]}>
          <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ) : null}
      {items.map((it, i) => {
        const on = i === value;
        return (
          <Pressable key={it.key} onPress={() => onChange(i)} style={styles.lsPart} accessibilityRole="radio" accessibilityState={{ selected: on }}>
            <Row gap={5}>
              <Ionicons name={LEVEL_ICON[it.key]} size={15} color={on ? '#3B1D00' : '#FDE68A'} />
              <T style={[styles.lsName, { color: on ? '#3B1D00' : '#FFFFFF' }]} numberOfLines={1} maxFontSizeMultiplier={1}>
                {it.title}
              </T>
            </Row>
            <T style={[styles.lsStat, { color: on ? 'rgba(59,29,0,0.8)' : 'rgba(255,255,255,0.75)' }]} numberOfLines={1} maxFontSizeMultiplier={1}>
              🐍 {it.snakes} · 🪜 {it.ladders}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * A board design as a light card (no heavy drawing): the design's frame, a 5 × 5 mosaic of its
 * square colours, its picture in the middle and its name. The chosen one gets a gold ring + tick.
 */
const DesignCard = React.memo(function DesignCard({ index, active, premium, name, pictures, onPress }: { index: number; active: boolean; premium?: boolean; name: string; pictures: boolean; onPress: () => void }) {
  const d = BOARD_DESIGNS[index];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ alignItems: 'center', gap: 4, width: 104 }, pressed && { transform: [{ scale: 0.96 }] }]} accessibilityRole="radio" accessibilityState={{ selected: active }}>
      <LinearGradient colors={active ? ['#FFF1A8', '#F5B700', '#B87400'] : ['transparent', 'transparent']} style={styles.designRing}>
        <View style={[styles.designFrame, { backgroundColor: d.frame, borderColor: d.edge }]}>
          <View style={styles.mosaic}>
            {Array.from({ length: 25 }, (_, i) => (
              <View key={i} style={[styles.mosaicTile, { backgroundColor: designTile(d, 76 + i) }]} />
            ))}
          </View>
          {premium ? (
            <View style={styles.premiumGem}>
              <Ionicons name="diamond" size={10} color="#3B1D00" />
            </View>
          ) : null}
          <View style={styles.designBadge}>
            <T style={{ fontSize: 18, lineHeight: 24 }} maxFontSizeMultiplier={1}>
              {pictures ? d.icons[0] : d.topIcon}
            </T>
          </View>
        </View>
      </LinearGradient>
      <T variant="tiny" style={{ fontFamily: active ? fonts.bold : fonts.medium }} numberOfLines={1}>
        {name}
      </T>
      {active ? (
        <View style={styles.designTick}>
          <Ionicons name="checkmark" size={12} color="#fff" />
        </View>
      ) : null}
    </Pressable>
  );
});

export function PartyIntroScreen({ navigation, route }: ScreenProps<'PartyIntro'>) {
  // The whole page in the game's own colours (cards, text, pop-ups) — not just the header.
  return (
    <ThemeOverride colors={PARTY_THEME[route.params.kind].palette}>
      <PartyIntroContent kind={route.params.kind} mode="intro" navigation={navigation} />
    </ThemeOverride>
  );
}

/** The game's Create screen (owner, 2026-11-30: like Housie's Create Room): every option, public / private. */
export function PartyCreateScreen({ navigation, route }: ScreenProps<'PartyCreate'>) {
  return (
    <ThemeOverride colors={PARTY_THEME[route.params.kind].palette}>
      <PartyIntroContent kind={route.params.kind} mode="create" navigation={navigation as unknown as ScreenProps<'PartyIntro'>['navigation']} />
    </ThemeOverride>
  );
}

/** Join game (like Housie's Join Room): the code and every public game waiting. */
export function PartyJoinScreen({ navigation, route }: ScreenProps<'PartyJoin'>) {
  return (
    <ThemeOverride colors={PARTY_THEME[route.params.kind].palette}>
      <PartyIntroContent kind={route.params.kind} mode="join" navigation={navigation as unknown as ScreenProps<'PartyIntro'>['navigation']} />
    </ThemeOverride>
  );
}

/**
 * intro = the game's page: picture, rules, a Create game button, join with a code, public games
 * waiting, your games. create = the Create screen: all the options and Create.
 */
function PartyIntroContent({ kind, mode, navigation }: { kind: PartyKind; mode: 'intro' | 'create' | 'join'; navigation: ScreenProps<'PartyIntro'>['navigation'] }) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const me = useMe();
  const look = PARTY_LOOK[kind];
  // Every Create section title = icon + title + line (owner, 2026-12-08), in one accent per game.
  const secAccent = kind === 'draw' || kind === 'biz' ? '#F0ABFC' : '#FDE68A';
  const [min, max] = PARTY_LIMITS[kind];
  const board = isBoardGame(kind);
  const [rounds, setRounds] = useState(5);
  const [stake, setStake] = useState<'free' | 'coins' | 'amount'>('free');
  // Ashta Chamma: one game or a series of games (most wins takes it).
  const [series, setSeries] = useState(false);
  const [seriesGames, setSeriesGames] = useState(3);
  // Draw & Guess: players, rounds, seconds to draw, hint letters, words to choose from.
  const [drawOpts, setDrawOpts] = useState({ maxPlayers: 8, rounds: 3, drawTime: 100, hints: 2, choices: 3 });
  // Find the Spy: players, rounds, seconds to write a word, seconds to vote.
  const [spyOpts, setSpyOpts] = useState({ maxPlayers: 8, rounds: 5, clueTime: 25, voteTime: 30 });
  // Business: map, players, starting cash, round limit (0 = until one is left).
  const [bizOpts, setBizOpts] = useState<{ map: BizMapId; maxPlayers: number; cash: number; maxRounds: number; vacationCash: boolean; jailRent: boolean; auction: boolean; mortgage: boolean; board: 'grout' | 'gold'; shuffle: boolean; evenBuild: boolean }>({ map: 'world', maxPlayers: 4, cash: 1500, maxRounds: 0, vacationCash: true, jailRent: true, auction: true, mortgage: true, board: 'grout', shuffle: true, evenBuild: true });
  const [mapPreview, setMapPreview] = useState<BizMapId | null>(null);
  const [lookPreview, setLookPreview] = useState<'grout' | 'gold' | null>(null);
  const [entry, setEntry] = useState(50);
  const [amount, setAmount] = useState('10');
  const [boardNo, setBoardNo] = useState(SNL_PER_LEVEL); // medium, board 1
  const level = snlLevelOf(boardNo);
  const { can } = useLookAccess();
  const anyLook = (k: 'chamma' | 'biz' | 'draw', n: number) => Array.from({ length: n }, (_, i) => i).some((i) => i > 0 && can(k, String(i)));
  // My applied theme pack's boards are picked by default (owner, 2026-12-11), so the game is played
  // on them and every player sees them (the board is saved on the game).
  const packIdx = (() => {
    const key = useSettingsStore.getState().appTheme;
    if (!key.startsWith('pk_')) return -1;
    const i = THEME_PACKS.findIndex((p) => `pk_${p.id}` === key);
    return i >= 0 && can('snakes', String(PACK_SNAKES_FROM + i)) ? i : -1;
  })();
  const [design, setDesign] = useState(packIdx >= 0 ? PACK_SNAKES_FROM + packIdx : 0);
  const [pictures, setPictures] = useState(true);
  const opened = useAfterOpen();
  const { width: screenW } = useWindowDimensions();
  /** The one big preview: as wide as the page allows. */
  const previewSize = Math.min(screenW - spacing.lg * 2 - 8, 380);
  const [opts, setOpts] = useState<Required<Pick<PartyOptions, 'start' | 'safe' | 'teams' | 'needCut'>>>({
    start: 'enter',
    safe: 'corners',
    teams: false,
    needCut: true,
  });
  /** Ashta Chamma board look (premium looks: admin preview). */
  const [chammaLookNo, setChammaLookNo] = useState(packIdx >= 0 ? PACK_CHAMMA_FROM + packIdx : 0);
  /** Business board look and Draw & Guess paper (premium looks: admin preview). */
  const [bizLookNo, setBizLookNo] = useState(packIdx >= 0 ? PACK_BIZ_FROM + packIdx : 0);
  const [drawLookNo, setDrawLookNo] = useState(packIdx >= 0 ? PACK_DRAW_FROM + packIdx : 0);
  const [code, setCode] = useState('');
  // Public by default, like Housie rooms.
  const [isPublic, setIsPublic] = useState(true);
  /** The room's name, like Housie's (optional). */
  const [roomName, setRoomName] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const mine = useQuery({ queryKey: ['myParties'], queryFn: partyService.mine });
  const refetchMine = mine.refetch;
  useFocusEffect(
    React.useCallback(() => {
      refetchMine();
    }, [refetchMine]),
  );
  const myGames = (mine.data ?? []).filter((g) => g.kind === kind);
  const publicGames = useQuery({ queryKey: ['publicParties', kind], queryFn: () => partyService.publicGames(kind), enabled: mode !== 'create', refetchInterval: 10000 });
  const refetchPublic = publicGames.refetch;
  useFocusEffect(
    React.useCallback(() => {
      if (mode !== 'create') refetchPublic();
    }, [refetchPublic, mode]),
  );
  const coins = Number(me.data?.coins ?? 0);

  const drift = useRef(new Animated.Value(0)).current;
  const spinRays = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spinRays, { toValue: 1, duration: 30000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spinRays]);
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(drift, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [drift]);

  const create = async () => {
    setBusy('create');
    try {
      const kindOpts =
        kind === 'chamma'
          ? { ...opts, look: chammaLookNo }
          : kind === 'snakes'
            ? { board: boardNo, theme: design, icons: pictures }
            : kind === 'draw'
              ? { maxPlayers: drawOpts.maxPlayers, drawTime: drawOpts.drawTime, hints: drawOpts.hints, choices: drawOpts.choices, look: drawLookNo }
              : kind === 'spy'
                ? { maxPlayers: spyOpts.maxPlayers, clueTime: spyOpts.clueTime, voteTime: spyOpts.voteTime }
              : kind === 'biz'
                ? { maxPlayers: bizOpts.maxPlayers, map: bizOpts.map, cash: bizOpts.cash, maxRounds: 0, vacationCash: bizOpts.vacationCash, jailRent: bizOpts.jailRent, auction: bizOpts.auction, mortgage: bizOpts.mortgage, board: bizOpts.board, shuffle: bizOpts.shuffle, evenBuild: bizOpts.evenBuild, look: bizLookNo }
                : {};
      const playFor = stake === 'amount' ? { stake: 'amount' as const, amount: Number(amount) || 0 } : {};
      const games = kind === 'chamma' ? (series ? seriesGames : 1) : kind === 'draw' ? drawOpts.rounds : kind === 'spy' ? spyOpts.rounds : kind === 'biz' || board ? 1 : rounds;
      const res = await partyService.create(kind, games, stake === 'coins' ? entry : 0, { ...kindOpts, ...playFor, public: isPublic, title: roomName.trim() || undefined });
      // Back from the game goes to the game's page, not to this form.
      afterCreateJoin();
      navigation.replace('Party', { partyId: res.id, kind });
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  };

  const join = async (withCode: string = code) => {
    setBusy('join');
    try {
      const res = await partyService.join(withCode);
      // A private game asks the host first: the game's screen shows the waiting card until let in.
      if (res.status === 'pending') showToast({ variant: 'info', title: t('join.requestSent') });
      afterCreateJoin();
      navigation.navigate('Party', { partyId: res.id, kind: res.kind });
    } catch (err) {
      showToast({ variant: 'error', title: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen
      scroll
      title={mode === 'create' ? t('party.createTitle') : mode === 'join' ? t('party.joinGame') : t(`party.${kind}.title`)}
      headerColors={look.colors}
      backgroundColors={PARTY_THEME[kind].page}
      right={<PartyMenu kind={kind} onRules={() => setRulesOpen(true)} />}
      footer={mode === 'intro' || mode === 'join' ? <AdBanner placement="lists_banner" /> : undefined}
    >
      {/* Hero: the game's illustration on its own colours, name, line, and quick facts */}
      {mode === 'intro' ? (
      <LinearGradient colors={GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroEdge}>
      <LinearGradient colors={[look.colors[0], look.colors[1], look.colors[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <HeaderStars few />
        <LinearGradient colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.7 }} style={StyleSheet.absoluteFill} />
        {/* Turning light rays and a soft glow behind the picture */}
        <Animated.View pointerEvents="none" style={[styles.heroRays, { transform: [{ rotate: spinRays.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
          <Rays size={1000} opacity={0.12} count={24} color={look.accent} />
        </Animated.View>
        <View pointerEvents="none" style={[styles.heroGlow, { backgroundColor: look.accent }]} />
        <Animated.View style={{ alignSelf: 'center', transform: [{ translateY: drift.interpolate({ inputRange: [0, 1], outputRange: [3, -3] }) }] }}>
          {/* Parsed once for the whole app (GameArtView), so it shows straight away. */}
          <GameArtView kind={kind} width={232} height={174} />
        </Animated.View>
        <T style={styles.heroTitle} center>
          {t(`party.${kind}.title`)}
        </T>
        <T variant="small" color="rgba(255,255,255,0.88)" center style={{ marginTop: 2, paddingHorizontal: spacing.md }}>
          {t(`party.${kind}.tagline`)}
        </T>
        <Row gap={8} style={{ marginTop: spacing.md, justifyContent: 'center' }}>
          <View style={styles.heroChip}>
            <Ionicons name="people" size={12} color={look.accent} />
            <T variant="tiny" color="#fff">
              {min === max ? t('party.duelPlayers') : t('party.players', { min, max })}
            </T>
          </View>
          <View style={styles.heroChip}>
            <CoinIcon size={13} />
            <T variant="tiny" color="#fff">
              {t('party.coinsOrFree')}
            </T>
          </View>
          <Pressable onPress={() => setRulesOpen(true)} style={styles.heroChip}>
            <Ionicons name="book" size={12} color={look.accent} />
            <T variant="tiny" color="#fff">
              {t('party.rules')}
            </T>
          </Pressable>
        </Row>
      </LinearGradient>
      </LinearGradient>
      ) : null}
      <RulesModal kind={kind} visible={rulesOpen} onClose={() => setRulesOpen(false)} />

      {mode === 'intro' ? (
        // Create game · Join game — the same two cards as Housie's Home.
        <Row gap={spacing.md} style={{ marginTop: spacing.lg, alignItems: 'stretch' }}>
          <BigAction icon="add-circle" title={t('party.createTitle')} desc={t('party.createDesc')} colors={[look.colors[1], PARTY_THEME[kind].palette.primary]} delay={0} onPress={() => navigation.navigate('PartyCreate', { kind })} />
          <BigAction icon="enter" title={t('party.joinGame')} desc={t('party.joinGameDesc')} colors={look.colors} delay={120} onPress={() => navigation.navigate('PartyJoin', { kind })} />
        </Row>
      ) : mode === 'create' ? (
        // The Create screen: Who can join first, then the game's options, then Create.
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, gap: spacing.md }]}>
        {/* The room's name (optional), like Housie's. */}
        <View>
          <OptionSection icon="create" title={t('create.roomName')} accent={secAccent} style={{ marginBottom: 8 }} />
          <View>
            <TextField value={roomName} onChangeText={setRoomName} maxLength={40} />
            {roomName ? null : (
              <View pointerEvents="none" style={styles.namePh}>
                <RotatingPlaceholder lines={t('party.namePlaceholderList').split('|')} style={[typography.bodyMedium, { color: colors.textMuted }]} />
              </View>
            )}
          </View>
        </View>
        {/* Who can join — like Housie: public games are listed on the game's page. */}
        <View>
          <OptionSection icon="people" title={t('create.visibility')} accent={secAccent} style={{ marginBottom: 8 }} />
          <Row gap={spacing.sm} style={{ alignItems: 'stretch' }}>
            {([true, false] as const).map((pub) => (
              <ChoiceTile
                key={String(pub)}
                active={isPublic === pub}
                gradient={look.colors}
                icon={pub ? 'globe-outline' : 'lock-closed-outline'}
                title={t(pub ? 'visibility.public' : 'visibility.private')}
                desc={t(pub ? 'party.publicDesc' : 'party.privateDesc')}
                onPress={() => setIsPublic(pub)}
              />
            ))}
          </Row>
        </View>

        {/* Draw & Guess options: glass cards */}
        {kind === 'draw' ? (
          <View style={{ gap: 10 }}>
            <OptionSection icon="color-palette" title={t('party.draw.optGame')} accent={secAccent} />
            <OptionGrid>
              <StepCard icon="people" colors={['#F472B6', '#DB2777']} title={t('party.draw.optPlayers')} value={drawOpts.maxPlayers} min={2} max={12} onChange={(v) => setDrawOpts({ ...drawOpts, maxPlayers: v })} />
              <StepCard icon="repeat" colors={['#A78BFA', '#7C3AED']} title={t('party.rounds')} value={drawOpts.rounds} min={1} max={10} onChange={(v) => setDrawOpts({ ...drawOpts, rounds: v })} />
              <StepCard wide icon="timer" colors={['#6EE7B7', '#059669']} title={t('party.draw.optTime')} value={drawOpts.drawTime} min={30} max={180} step={10} show={(v) => `${v}s`} onChange={(v) => setDrawOpts({ ...drawOpts, drawTime: v })} />
              <StepCard icon="bulb" colors={['#FDE68A', '#F59E0B']} title={t('party.draw.optHints')} value={drawOpts.hints} min={0} max={2} onChange={(v) => setDrawOpts({ ...drawOpts, hints: v })} />
              <StepCard icon="list" colors={['#67E8F9', '#0891B2']} title={t('party.draw.optWords')} value={drawOpts.choices} min={1} max={5} onChange={(v) => setDrawOpts({ ...drawOpts, choices: v })} />
            </OptionGrid>
            {anyLook('draw', DRAW_LOOKS.length) ? (
              <>
                <OptionSection icon="brush" title={t('party.draw.optLook')} accent={secAccent} />
                <PremiumLabel />
                <LookPicker
                  allowed={(i) => can('draw', String(i))}
                  count={DRAW_LOOKS.length}
                  premiumFrom={PREMIUM_DRAW_FROM}
                  value={drawLookNo}
                  onChange={setDrawLookNo}
                  name={(i) => t(`party.draw.looks.${DRAW_LOOKS[i].key}`)}
                  renderPreview={(i) => <DrawLookThumb index={i} />}
                />
              </>
            ) : null}
          </View>
        ) : null}

        {/* Find the Spy options: glass cards like Draw & Guess */}
        {kind === 'spy' ? (
          <View style={{ gap: 10 }}>
            <OptionSection icon="eye" title={t('party.spy.optGame')} accent={secAccent} />
            <OptionGrid>
              <StepCard icon="people" colors={['#FB7185', '#9F1239']} title={t('party.spy.optPlayers')} value={spyOpts.maxPlayers} min={3} max={12} onChange={(v) => setSpyOpts({ ...spyOpts, maxPlayers: v })} />
              <StepCard icon="repeat" colors={['#A78BFA', '#7C3AED']} title={t('party.rounds')} value={spyOpts.rounds} min={1} max={10} onChange={(v) => setSpyOpts({ ...spyOpts, rounds: v })} />
              <StepCard icon="create" colors={['#FDE68A', '#F59E0B']} title={t('party.spy.optClueTime')} value={spyOpts.clueTime} min={10} max={60} step={5} show={(v) => `${v}s`} onChange={(v) => setSpyOpts({ ...spyOpts, clueTime: v })} />
              <StepCard icon="hand-left" colors={['#FCA5A5', '#DC2626']} title={t('party.spy.optVoteTime')} value={spyOpts.voteTime} min={20} max={60} step={10} show={(v) => `${v}s`} onChange={(v) => setSpyOpts({ ...spyOpts, voteTime: v })} />
            </OptionGrid>
          </View>
        ) : null}

        {/* Business options */}
        {kind === 'biz' ? (
          <>
            <DropScope>
            {/* Map and board look (owner, 2026-12-04): clean cards — name + a Preview button, no flags / boxes */}
            <OptionSection icon="earth" title={t('party.biz.optMap')} accent={secAccent} />
            <View style={styles.mapGrid}>
              {BIZ_MAP_IDS.map((id) => {
                const on = bizOpts.map === id;
                return (
                  <Pressable key={id} onPress={withTap(() => setBizOpts({ ...bizOpts, map: id }))} style={({ pressed }) => [styles.pickCard, pressed && { transform: [{ scale: 0.97 }] }]}>
                    <LinearGradient colors={on ? ['#FFF1A8', '#F5B700', '#B45309'] : ['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.pickFill, on && styles.pickFillOn]}>
                      <View style={styles.pickHead}>
                        <View style={[styles.pickIcon, on && { backgroundColor: 'rgba(59,29,0,0.85)' }]}>
                          <Ionicons name={on ? 'checkmark' : 'earth'} size={17} color={on ? '#FDE68A' : '#F0ABFC'} />
                        </View>
                        <T style={[styles.pickName, on && { color: '#3B1D00' }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>
                          {t(`party.biz.map_${id}`)}
                        </T>
                        <Pressable onPress={withTap(() => setMapPreview(id))} hitSlop={8} accessibilityLabel={t('party.biz.preview')} style={({ pressed }) => [styles.pickEye, on && styles.pickEyeOn, pressed && { opacity: 0.7 }]}>
                          <Ionicons name="eye" size={16} color={on ? '#FDE68A' : '#fff'} />
                        </Pressable>
                      </View>
                    </LinearGradient>
                  </Pressable>
                );
              })}
            </View>
            <OptionSection icon="grid" title={t('party.biz.optBoard')} accent={secAccent} />
            <View style={styles.mapGrid}>
              {(['grout', 'gold'] as const).map((id) => {
                const on = bizOpts.board === id;
                return (
                  <Pressable key={id} onPress={withTap(() => setBizOpts({ ...bizOpts, board: id }))} style={({ pressed }) => [styles.pickCard, pressed && { transform: [{ scale: 0.97 }] }]}>
                    <LinearGradient colors={on ? ['#FFF1A8', '#F5B700', '#B45309'] : ['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.04)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.pickFill, on && styles.pickFillOn]}>
                      <View style={styles.pickHead}>
                        <View style={[styles.pickIcon, on && { backgroundColor: 'rgba(59,29,0,0.85)' }]}>
                          <Ionicons name={on ? 'checkmark' : id === 'grout' ? 'grid' : 'apps'} size={17} color={on ? '#FDE68A' : '#F0ABFC'} />
                        </View>
                        <T style={[styles.pickName, on && { color: '#3B1D00' }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>
                          {t(`party.biz.board_${id}`)}
                        </T>
                        <Pressable onPress={withTap(() => setLookPreview(id))} hitSlop={8} accessibilityLabel={t('party.biz.preview')} style={({ pressed }) => [styles.pickEye, on && styles.pickEyeOn, pressed && { opacity: 0.7 }]}>
                          <Ionicons name="eye" size={16} color={on ? '#FDE68A' : '#fff'} />
                        </Pressable>
                      </View>
                    </LinearGradient>
                  </Pressable>
                );
              })}
            </View>

            <OptionSection icon="options" title={t('party.biz.optGame')} accent={secAccent} />
            <OptionGrid top>
              <StepCard icon="people" colors={['#F472B6', '#DB2777']} title={t('party.draw.optPlayers')} value={bizOpts.maxPlayers} min={2} max={6} onChange={(v) => setBizOpts({ ...bizOpts, maxPlayers: v })} />
              <DropCard
                icon="wallet"
                colors={['#6EE7B7', '#059669']}
                title={t('party.biz.optCash')}
                options={[1000, 1500, 2000, 2500, 3000, 4000, 5000]}
                value={bizOpts.cash}
                show={(v) => `₹${v.toLocaleString('en-IN')}`}
                onChange={(v) => setBizOpts({ ...bizOpts, cash: v })}
              />
            </OptionGrid>

            <OptionSection icon="sparkles" title={t('party.biz.optRules')} accent={secAccent} />
            <OptionGrid>
              <RuleCard icon="shuffle" colors={['#A78BFA', '#7C3AED', '#4C1D95']} title={t('party.biz.optShuffle')} desc={t('party.biz.optShuffleInfo')} value={bizOpts.shuffle} onChange={(v) => setBizOpts({ ...bizOpts, shuffle: v })} />
              <RuleCard icon="business" colors={['#34D399', '#059669', '#065F46']} title={t('party.biz.optEven')} desc={t('party.biz.optEvenInfo')} value={bizOpts.evenBuild} onChange={(v) => setBizOpts({ ...bizOpts, evenBuild: v })} />
              <RuleCard icon="hammer" colors={['#FBBF24', '#D97706', '#92400E']} title={t('party.biz.optAuction')} desc={t('party.biz.optAuctionDesc')} value={bizOpts.auction} onChange={(v) => setBizOpts({ ...bizOpts, auction: v })} />
              <RuleCard icon="document-lock" colors={['#60A5FA', '#2563EB', '#1E3A8A']} title={t('party.biz.optMortgage')} desc={t('party.biz.optMortgageInfo')} value={bizOpts.mortgage} onChange={(v) => setBizOpts({ ...bizOpts, mortgage: v })} />
              <RuleCard icon="umbrella" colors={['#22D3EE', '#0E7490', '#164E63']} title={t('party.biz.optVacation')} desc={t('party.biz.optVacationDesc')} value={bizOpts.vacationCash} onChange={(v) => setBizOpts({ ...bizOpts, vacationCash: v })} />
              <RuleCard icon="lock-closed" colors={['#F472B6', '#BE185D', '#831843']} title={t('party.biz.optJailRent')} desc={t('party.biz.optJailRentDesc')} value={bizOpts.jailRent} onChange={(v) => setBizOpts({ ...bizOpts, jailRent: v })} />
            </OptionGrid>
            {anyLook('biz', BIZ_LOOK_KEYS.length) ? (
              <>
                <OptionSection icon="diamond" title={t('party.biz.optLook')} accent={secAccent} />
                <PremiumLabel />
                <LookPicker
                  allowed={(i) => can('biz', String(i))}
                  count={BIZ_LOOK_KEYS.length}
                  premiumFrom={PREMIUM_BIZ_FROM}
                  value={bizLookNo}
                  onChange={setBizLookNo}
                  name={(i) => t(`party.biz.looks.${BIZ_LOOK_KEYS[i]}`)}
                  renderPreview={(i) => <BizMapPreview id={bizOpts.map} size={78} lookNo={i} look={bizOpts.board} />}
                />
              </>
            ) : null}
            {/* Board look preview: the chosen map drawn in that look */}
            <Modal visible={lookPreview !== null} transparent animationType="fade" onRequestClose={() => setLookPreview(null)} statusBarTranslucent>
              <Pressable style={styles.previewBack} onPress={() => setLookPreview(null)}>
                <Pressable onPress={(e) => e.stopPropagation()}>
                  <LinearGradient colors={['#2E0F52', '#120624']} style={styles.previewCard}>
                    <Row gap={8} style={{ marginBottom: 10 }}>
                      <T variant="h3" color="#fff" style={{ flex: 1 }}>
                        {lookPreview ? t(`party.biz.board_${lookPreview}`) : ''}
                      </T>
                      <Pressable onPress={() => setLookPreview(null)} hitSlop={8}>
                        <Ionicons name="close" size={22} color="#fff" />
                      </Pressable>
                    </Row>
                    {lookPreview ? <BizMapPreview id={bizOpts.map} look={lookPreview} size={Math.min(screenW - 64, 420)} /> : null}
                    <Button
                      title={t('party.biz.useLook')}
                      onPress={() => {
                        if (lookPreview) setBizOpts({ ...bizOpts, board: lookPreview });
                        setLookPreview(null);
                      }}
                      style={{ marginTop: 14 }}
                    />
                  </LinearGradient>
                </Pressable>
              </Pressable>
            </Modal>
            </DropScope>
            <Modal visible={mapPreview !== null} transparent animationType="fade" onRequestClose={() => setMapPreview(null)} statusBarTranslucent>
              <Pressable style={styles.previewBack} onPress={() => setMapPreview(null)}>
                <Pressable onPress={(e) => e.stopPropagation()}>
                  <LinearGradient colors={['#2E0F52', '#120624']} style={styles.previewCard}>
                    <Row gap={8} style={{ marginBottom: 10 }}>
                      <T variant="h3" color="#fff" style={{ flex: 1 }}>
                        {mapPreview ? t(`party.biz.map_${mapPreview}`) : ''}
                      </T>
                      <Pressable onPress={() => setMapPreview(null)} hitSlop={8}>
                        <Ionicons name="close" size={22} color="#fff" />
                      </Pressable>
                    </Row>
                    {mapPreview ? <BizMapPreview id={mapPreview} look={bizOpts.board} size={Math.min(screenW - 64, 420)} /> : null}
                    <Button
                      title={t('party.biz.useMap')}
                      onPress={() => {
                        if (mapPreview) setBizOpts({ ...bizOpts, map: mapPreview });
                        setMapPreview(null);
                      }}
                      style={{ marginTop: 14 }}
                    />
                  </LinearGradient>
                </Pressable>
              </Pressable>
            </Modal>
          </>
        ) : null}

        {board || kind === 'draw' || kind === 'biz' || kind === 'spy' ? null : (
          <View>
            <OptionSection icon="repeat" title={t('party.rounds')} accent={secAccent} style={{ marginBottom: 8 }} />
            <Row gap={spacing.md}>
              <T variant="tiny" muted style={{ flex: 1 }}>
                {t('party.roundsDesc')}
              </T>
              <Stepper value={rounds} min={3} max={20} onChange={setRounds} width={36} />
            </Row>
          </View>
        )}

        {/* Play for — like Housie: Free · Coins (entry, winner takes the pot) · ₹ Amount (score only). */}
        <View>
          <OptionSection icon="wallet" title={t('create.stakeTitle')} accent={secAccent} style={{ marginBottom: 8 }} />
          <Row gap={spacing.sm} style={{ alignItems: 'stretch' }}>
            {(['free', 'coins', 'amount'] as const).map((m) => (
              <ChoiceTile
                key={m}
                active={stake === m}
                compact
                gradient={look.colors}
                icon={m === 'free' ? 'gift' : 'cash-outline'}
                iconNode={m === 'coins' ? <CoinIcon size={24} /> : m === 'amount' ? <RupeeNote size={24} /> : undefined}
                title={t(`create.stake_${m}`)}
                desc={t(`create.stake_${m}_desc`)}
                onPress={() => setStake(m)}
              />
            ))}
          </Row>
          {stake === 'coins' ? (
            <>
              <Row style={{ justifyContent: 'space-between', marginTop: spacing.md }}>
                <T variant="tiny" muted style={{ flex: 1 }}>
                  {t('party.entryDesc')}
                </T>
                <Row gap={4}>
                  <CoinIcon size={14} />
                  <T variant="tiny" muted>
                    {t('party.youHave', { count: coins })}
                  </T>
                </Row>
              </Row>
              <Row gap={6} style={{ marginTop: spacing.sm }}>
                {COIN_PRESETS.map((v) => {
                  const on = entry === v;
                  const short = v > coins;
                  return (
                    <Pressable key={v} onPress={() => setEntry(v)} disabled={short} style={({ pressed }) => [{ flex: 1, opacity: short ? 0.4 : 1 }, pressed && { transform: [{ scale: 0.95 }] }]}>
                      {on ? (
                        <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} style={styles.entryChip}>
                          <CoinIcon size={13} />
                          <T variant="smallBold" color="#3B1D00" maxFontSizeMultiplier={1}>
                            {v}
                          </T>
                        </LinearGradient>
                      ) : (
                        <View style={[styles.entryChip, { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border }]}>
                          <CoinIcon size={13} />
                          <T variant="smallBold" maxFontSizeMultiplier={1}>
                            {v}
                          </T>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </Row>
            </>
          ) : stake === 'amount' ? (
            <>
              <T variant="tiny" muted style={{ marginTop: spacing.md, marginBottom: 6 }}>
                {t('party.amountDesc')}
              </T>
              <LinearGradient colors={['#FFF1A8', '#D4A017', '#8A6100', '#F5D06F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.amountFrame}>
                <View style={[styles.amountInner, { backgroundColor: colors.surfaceAlt }]}>
                  <T style={[styles.amountRupee, { color: colors.goldDark }]}>₹</T>
                  <TextInput
                    value={amount}
                    onChangeText={(v) => setAmount(v.replace(/[^0-9]/g, '').slice(0, 6))}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.amountInput, centeredInput, { color: colors.text, width: Math.max(44, (amount.length || 1) * 22 + 12) }]}
                  />
                </View>
              </LinearGradient>
              <Row gap={6} style={{ marginTop: spacing.sm }}>
                {AMOUNT_PRESETS.map((v) => {
                  const on = Number(amount) === v;
                  return (
                    <Pressable key={v} onPress={() => setAmount(String(v))} style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.95 }] }]}>
                      {on ? (
                        <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} style={styles.entryChip}>
                          <T variant="smallBold" color="#3B1D00" maxFontSizeMultiplier={1}>
                            ₹{v}
                          </T>
                        </LinearGradient>
                      ) : (
                        <View style={[styles.entryChip, { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border }]}>
                          <T variant="smallBold" maxFontSizeMultiplier={1}>
                            ₹{v}
                          </T>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </Row>
            </>
          ) : null}
        </View>

        {/* Snakes & Ladders: level → pictures → design (light cards) → placement (5 buttons) → one
            big preview of exactly what's chosen. Only that one board is drawn, so nothing lags. */}
        {kind === 'snakes' ? (
          <View>
            <OptionSection icon="speedometer" title={t('party.snakes.level')} accent={secAccent} style={{ marginBottom: 8 }} />
            <View style={{ marginBottom: spacing.md }}>
              <LevelSwitch
                value={SNL_LEVELS.indexOf(level)}
                items={SNL_LEVELS.map((lv, li) => {
                  const b = SNL_BOARDS[li * SNL_PER_LEVEL + (boardNo % SNL_PER_LEVEL)];
                  return { key: lv, title: t('party.snakes.' + lv), snakes: Object.keys(b.snakes).length, ladders: Object.keys(b.ladders).length };
                })}
                onChange={(li) => setBoardNo(li * SNL_PER_LEVEL + (boardNo % SNL_PER_LEVEL))}
              />
            </View>

            <Row gap={spacing.md} style={styles.picRow}>
              <View style={{ flex: 1 }}>
                <T variant="bodyMedium">{t('party.snakes.pictures')}</T>
                <T variant="tiny" muted>
                  {t('party.snakes.picturesDesc')}
                </T>
              </View>
              <Toggle value={pictures} onValueChange={setPictures} tint="#F5B700" />
            </Row>

            <OptionSection icon="color-palette" title={t('party.snakes.design')} accent={secAccent} style={{ marginTop: spacing.md }} />
            <T variant="tiny" muted>
              {t('party.snakes.designDesc')}
            </T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.sm, paddingRight: spacing.sm }}>
              {BOARD_DESIGNS.map((d, i) =>
                !can('snakes', String(i)) ? null : (
                  <DesignCard key={d.key} index={i} active={design === i} premium={i >= PREMIUM_DESIGN_FROM} name={t('party.snakes.designs.' + d.key)} pictures={pictures} onPress={() => setDesign(i)} />
                ),
              )}
            </ScrollView>

            <OptionSection icon="git-network" title={t('party.snakes.chooseBoard')} accent={secAccent} style={{ marginTop: spacing.md }} />
            <T variant="tiny" muted>
              {t('party.snakes.chooseBoardDesc')}
            </T>
            <Row gap={spacing.sm} style={{ marginTop: spacing.sm }}>
              {Array.from({ length: SNL_PER_LEVEL }, (_, k) => {
                const idx = SNL_BOARDS.findIndex((_b, i) => snlLevelOf(i) === level) + k;
                const on = boardNo === idx;
                return (
                  <Pressable key={k} onPress={() => setBoardNo(idx)} style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.95 }] }]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
                    {on ? (
                      <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} style={styles.placeBtn}>
                        <T style={[styles.placeNum, { color: '#3B1D00' }]} maxFontSizeMultiplier={1}>
                          {k + 1}
                        </T>
                      </LinearGradient>
                    ) : (
                      <View style={[styles.placeBtn, { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border }]}>
                        <T style={[styles.placeNum, { color: colors.text }]} maxFontSizeMultiplier={1}>
                          {k + 1}
                        </T>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </Row>

            {/* The one big preview: exactly the board everyone will play on. */}
            <View style={{ alignItems: 'center', marginTop: spacing.md }}>
              {opened ? (
                <MiniBoard design={design} board={SNL_BOARDS[boardNo]} size={previewSize} icons={pictures} />
              ) : (
                <View style={[styles.placeholder, { width: previewSize, height: previewSize + 10, backgroundColor: colors.surfaceAlt }]}>
                  <ActivityIndicator color={colors.primary} />
                </View>
              )}
            </View>
          </View>
        ) : null}

        {/* Ashta Chamma rules */}
        {kind === 'chamma' ? (
          <>
            <View>
              <OptionSection icon="trophy" title={t('party.chamma.optGames')} accent={secAccent} style={{ marginBottom: 8 }} />
              <Row gap={spacing.sm}>
                <Choice active={!series} colors={look.colors} title={t('party.chamma.oneGame')} desc={t('party.chamma.oneGameDesc')} onPress={() => setSeries(false)} />
                <Choice active={series} colors={look.colors} title={t('party.chamma.series')} desc={t('party.chamma.seriesDesc')} onPress={() => setSeries(true)} />
              </Row>
              {series ? (
                <Row gap={spacing.md} style={{ marginTop: spacing.sm, alignItems: 'center' }}>
                  <T variant="small" style={{ flex: 1 }}>
                    {t('party.chamma.seriesGames')}
                  </T>
                  <Stepper value={seriesGames} min={2} max={10} onChange={setSeriesGames} width={36} />
                </Row>
              ) : null}
            </View>
            <View>
              <OptionSection icon="play" title={t('party.chamma.optStart')} accent={secAccent} style={{ marginBottom: 8 }} />
              <Row gap={spacing.sm}>
                <Choice active={opts.start === 'enter'} colors={look.colors} title={t('party.chamma.startEnter')} desc={t('party.chamma.startEnterDesc')} onPress={() => setOpts({ ...opts, start: 'enter' })} />
                <Choice active={opts.start === 'board'} colors={look.colors} title={t('party.chamma.startBoard')} desc={t('party.chamma.startBoardDesc')} onPress={() => setOpts({ ...opts, start: 'board' })} />
              </Row>
            </View>
            <View>
              <OptionSection icon="shield-checkmark" title={t('party.chamma.optSafe')} accent={secAccent} style={{ marginBottom: 8 }} />
              <Row gap={spacing.sm}>
                {(['corners', 'straight'] as const).map((m) => (
                  <Choice
                    key={m}
                    active={opts.safe === m}
                    colors={look.colors}
                    title={t(`party.chamma.safe_${m}`)}
                    desc={t(`party.chamma.safe_${m}_desc`)}
                    onPress={() => setOpts({ ...opts, safe: m })}
                  >
                    <SafeDiagram mode={m} on={opts.safe === m} />
                  </Choice>
                ))}
              </Row>
            </View>
            <Row gap={spacing.md}>
              <View style={{ flex: 1 }}>
                <T variant="bodyMedium">{t('party.chamma.optTeams')}</T>
                <T variant="tiny" muted>
                  {t('party.chamma.optTeamsDesc')}
                </T>
              </View>
              <Toggle value={opts.teams} onValueChange={(teams) => setOpts({ ...opts, teams })} />
            </Row>
            <View>
              <OptionSection icon="cut" title={t('party.chamma.optInside')} accent={secAccent} style={{ marginBottom: 8 }} />
              <Row gap={spacing.sm}>
                <Choice active={opts.needCut} colors={look.colors} title={t('party.chamma.cutNeeded')} desc={t('party.chamma.cutNeededDesc')} onPress={() => setOpts({ ...opts, needCut: true })} />
                <Choice active={!opts.needCut} colors={look.colors} title={t('party.chamma.cutNotNeeded')} desc={t('party.chamma.cutNotNeededDesc')} onPress={() => setOpts({ ...opts, needCut: false })} />
              </Row>
            </View>
            {anyLook('chamma', CHAMMA_LOOKS.length) ? (
              <View style={{ gap: 8 }}>
                <OptionSection icon="color-palette" title={t('party.chamma.optLook')} accent={secAccent} />
                <PremiumLabel />
                <LookPicker
                  allowed={(i) => can('chamma', String(i))}
                  count={CHAMMA_LOOKS.length}
                  premiumFrom={PREMIUM_CHAMMA_FROM}
                  value={chammaLookNo}
                  onChange={setChammaLookNo}
                  name={(i) => t(`party.chamma.looks.${CHAMMA_LOOKS[i].key}`)}
                  renderPreview={(i) => <ChammaLookThumb index={i} />}
                />
              </View>
            ) : null}
          </>
        ) : null}

        {/* Same plain gold button as Housie's Start game. */}
        <Button title={t('party.create')} variant="gold" icon="add-circle" loading={busy === 'create'} disabled={busy !== null && busy !== 'create'} onPress={create} />
        </View>
      ) : null}

      {mode === 'join' ? (
        <>
          {/* Join game: the code, then every public game waiting (like Housie's Join Room). */}
          <T variant="smallBold" muted style={styles.label}>
            {t('party.joinTitle').toUpperCase()}
          </T>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <T variant="tiny" muted style={{ marginBottom: spacing.sm }}>
              {t('party.joinHint')}
            </T>
            <CodeInput value={code} onChange={setCode} onSubmit={() => join()} busy={busy === 'join'} accent={look.colors[1]} />
          </View>
          <View style={{ marginTop: spacing.xl }}>
            <SectionHeading icon="earth" title={t('party.publicGames')} count={publicGames.data?.length || undefined} gradient={look.colors} />
          </View>
          {(publicGames.data ?? []).length ? (
            <View style={{ gap: spacing.md }}>
              {withSponsored(publicGames.data ?? []).map((p) => (isSponsored(p) ? <SponsoredCard key={`ad-${p.sponsored}`} /> : <PartyPublicCard key={p.id} game={p} wide onJoin={() => join(p.code)} />))}
            </View>
          ) : (
            <EmptyCard icon="earth" title={t('party.publicEmptyTitle')} hint={t('party.publicEmpty')} gradient={look.colors} />
          )}
        </>
      ) : mode === 'intro' ? (
        <>
          {/* Public games — Housie's public room cards, in the game's colours. */}
          <View style={{ marginTop: spacing.xl }}>
            <SectionHeading
              icon="earth"
              title={t('party.publicGames')}
              count={publicGames.data?.length || undefined}
              gradient={look.colors}
              onSeeAll={() => navigation.navigate('PartyJoin', { kind })}
            />
          </View>
          {(publicGames.data ?? []).length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -spacing.lg }} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
              {(publicGames.data ?? []).slice(0, 10).map((p) => (
                <PartyPublicCard key={p.id} game={p} onJoin={() => join(p.code)} />
              ))}
            </ScrollView>
          ) : (
            <EmptyCard icon="earth" title={t('party.publicEmptyTitle')} hint={t('party.publicEmpty')} gradient={look.colors} />
          )}

          {/* Your games — Housie's My rooms: the latest in front, two peeking behind, See all = the full list. */}
          <PartyGamesStack kind={kind} games={myGames} onSeeAll={() => navigation.navigate('PartyGames', { kind })} onOpen={(g) => (g.id ? navigation.navigate('Party', { partyId: g.id, kind: g.kind }) : undefined)} />
        </>
      ) : null}

      <View style={{ height: spacing.xl }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  namePh: { position: 'absolute', left: spacing.md + 1.5, right: spacing.md, top: 0, height: 52, justifyContent: 'center' },
  lookArt: { height: 74, borderRadius: 12, overflow: 'hidden' },
  lookToken: { position: 'absolute', alignSelf: 'center', top: '22%', width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: '#fff' },
  pickCard: { width: '48.5%' },
  pickFill: { padding: 10, gap: 0, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  pickFillOn: { borderColor: '#FFF1A8', borderWidth: 1.5 },
  pickHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pickIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(240,171,252,0.16)', borderWidth: 1, borderColor: 'rgba(240,171,252,0.45)' },
  pickName: { flex: 1, fontFamily: fonts.bold, fontSize: 14.5, lineHeight: 19, color: '#fff' },
  pickEye: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.32)', borderWidth: 1, borderColor: 'rgba(240,171,252,0.55)' },
  pickEyeOn: { backgroundColor: 'rgba(59,29,0,0.85)', borderColor: 'rgba(59,29,0,0.85)' },
  pickEyeText: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: '#fff' },
  mapGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  mapCard: { width: '48.5%', padding: 8, borderRadius: 16, borderWidth: 2, borderColor: 'rgba(255,255,255,0.15)', backgroundColor: 'rgba(255,255,255,0.06)' },
  mapCardOn: { borderColor: '#F5B700', backgroundColor: 'rgba(245,183,0,0.12)' },
  mapArt: { height: 74, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#F0ABFC' },
  mapRing: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(240,171,252,0.5)', backgroundColor: 'rgba(240,171,252,0.1)' },
  mapFlags: { fontSize: 20, lineHeight: 26, textAlign: 'center' },
  mapEye: { position: 'absolute', left: 14, top: 14, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(5,1,15,0.7)', borderWidth: 1, borderColor: '#F0ABFC' },
  previewBack: { flex: 1, backgroundColor: 'rgba(5,1,15,0.8)', justifyContent: 'center', padding: spacing.md },
  previewCard: { borderRadius: 24, padding: spacing.md, borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.6)' },
  mapTick: { position: 'absolute', right: 6, top: 6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#16A34A', borderWidth: 1.5, borderColor: '#fff' },
  optPill: { paddingHorizontal: 14, height: 36, borderRadius: 18, borderWidth: 1.5, justifyContent: 'center' },
  lsTrack: { flexDirection: 'row', padding: 4, borderRadius: 20, backgroundColor: 'rgba(15,23,42,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  lsThumb: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 16, overflow: 'hidden', borderWidth: 1.5, borderColor: '#FFF7D6' },
  lsPart: { flex: 1, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', gap: 3 },
  lsName: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18 },
  lsStat: { fontFamily: fonts.semibold, fontSize: 10.5, lineHeight: 14 },
  amountFrame: { borderRadius: 16, padding: 2 },
  amountInner: { borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 60 },
  amountRupee: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34 },
  amountInput: { fontFamily: fonts.display, fontSize: 30, height: 56, paddingVertical: 0, textAlign: 'center' },
  designRing: { borderRadius: 14, padding: 3 },
  designFrame: { width: 94, height: 94, borderRadius: 11, borderWidth: 2, padding: 4, alignItems: 'center', justifyContent: 'center' },
  mosaic: { width: 80, height: 80, flexDirection: 'row', flexWrap: 'wrap', borderRadius: 4, overflow: 'hidden' },
  mosaicTile: { width: 16, height: 16, borderWidth: 0.5, borderColor: 'rgba(0,0,0,0.12)' },
  designBadge: { position: 'absolute', width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  premiumGem: { position: 'absolute', left: 4, top: 4, zIndex: 2, width: 18, height: 18, borderRadius: 9, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  designTick: { position: 'absolute', right: 2, top: 2, width: 20, height: 20, borderRadius: 10, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#FFFFFF' },
  placeBtn: { height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  placeNum: { fontFamily: fonts.display, fontSize: 20, lineHeight: 25 },
  heroEdge: { borderRadius: 28, padding: 2 },
  hero: { borderRadius: 26, padding: spacing.lg, paddingTop: spacing.sm, overflow: 'hidden' },
  heroRays: { position: 'absolute', top: -400, left: '50%', marginLeft: -500 }, // centre 100 px down; radius 500 reaches every corner of the card
  heroGlow: { position: 'absolute', top: 30, alignSelf: 'center', width: 180, height: 180, borderRadius: 90, opacity: 0.18 },
  stepCard: { width: 230, borderRadius: 18, padding: 12, gap: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  stepBadge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { fontFamily: fonts.display, fontSize: 14, lineHeight: 18, color: '#1E1B4B' },
  stepText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: '#fff' },
  heroWatermark: { position: 'absolute', right: -14, bottom: -24, fontSize: 130, lineHeight: 150, opacity: 0.2 },
  heroBadge: { width: 50, height: 50, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.24)', alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: fonts.display, fontSize: 30, lineHeight: 38, color: '#fff', textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } },
  heroChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  label: { marginTop: spacing.lg, marginBottom: spacing.sm, letterSpacing: 0.8 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md },
  stepNum: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  mine: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1 },
  joinPill: { height: 36, paddingHorizontal: 18, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  mineBadge: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  entryChip: { height: 38, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 },
  choice: { borderRadius: radius.md, padding: spacing.sm, alignItems: 'center', minHeight: 70, justifyContent: 'center' },
  choiceOn: { borderWidth: 2, borderColor: '#FFFFFF' },
  choiceTick: { position: 'absolute', right: 5, top: 5, width: 18, height: 18, borderRadius: 9, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center' },
  diagram: { width: 46, height: 46, flexDirection: 'row', flexWrap: 'wrap', gap: 1.5 },
  diagramCell: { width: 8, height: 8, borderRadius: 2 },
  boardEdge: { borderRadius: 11, padding: 3 },
  eye: { position: 'absolute', right: 8, top: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' },
  placeholder: { borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  picRow: { alignItems: 'center', marginTop: spacing.xs, paddingVertical: spacing.sm },
  boardTick: { position: 'absolute', right: 8, top: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: '#FDE68A', alignItems: 'center', justifyContent: 'center' },
  joinBtn: { height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  joinText: { fontFamily: fonts.display, fontSize: 16, lineHeight: 22, color: '#fff' },
  code: { flex: 1, height: 50, borderRadius: radius.md, borderWidth: 1, fontFamily: fonts.bold, fontSize: 20, letterSpacing: 4 },
});
