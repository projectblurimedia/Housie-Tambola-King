import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useWinnerStore, PrizeWin } from '@/state/winnerStore';
import { useSettingsStore } from '@/state/settingsStore';
import { useMe } from '@/hooks/useMe';
import { pickSound, playCelebrationSound, playPrizeSound, PrizeSound } from '@/services/sounds';
import { currentAppTheme, fonts, goldGradient, mixHex, radius, spacing } from '@/theme';
import { APP_THEMES, type AppTheme } from '@/theme/colors';
import { rgba } from '@/theme/themePacks';
import { Avatar } from './Avatar';
import { Confetti } from './Confetti';
import { PatternTicket } from './PatternTicket';
import { formatRupees } from './Money';
import { isFreeRoom } from '@/state/stakeStore';
import { Rays } from './Wordmark';
import { Celebration, isCelebration, isCelebrationScene, celebrationOfAvatar, celebrationMs, type CelebrationKey } from './Celebration';
import { useCelebrationStore } from '@/state/celebrationStore';
import { UltraWinCard, ultraOfTheme, ultraOfAvatar } from './UltraWinCard';
import { PartyWinArt, packIndexOfTheme } from './PartyWinArt';
import { THEME_PACKS } from '@/theme/themePacks';

const SHOW_MS = 6500;
const EXTRA_PRIZE_MS = 2500;
const SOUND_RANK: Record<PrizeSound, number> = { fast: 0, column: 1, line: 2, fullhouse: 3 };

function PopIn({ delay, children }: { delay: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.spring(v, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }),
    ]).start();
  }, [delay, v]);
  return (
    <Animated.View
      style={{
        opacity: v,
        transform: [
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Everyone who won on this number, one row per person with ALL their prizes together
 * ("Mani — Centre Column & Fast 5"), and what they get in total.
 */
function WinnersList({ items, meId, plate, edge }: { items: PrizeWin[]; meId?: string; plate: string; edge: string }) {
  const { t } = useTranslation();
  const people = new Map<string, { winner: PrizeWin['winners'][number]; prizes: string[]; total: number; shared: boolean; pill?: string; party?: boolean }>();
  items.forEach((item) => {
    const count = item.winners.length || 1;
    const each = Math.floor((item.amount / count) * 100) / 100;
    item.winners.forEach((w) => {
      const p = people.get(w.userId) ?? { winner: w, prizes: [], total: 0, shared: false } as { winner: PrizeWin['winners'][number]; prizes: string[]; total: number; shared: boolean; pill?: string; party?: boolean };
      p.prizes.push(item.label ?? t(`prizes.${item.prize}`));
      p.total += each;
      p.pill = item.party ? item.pill : p.pill;
      p.party = p.party || !!item.party;
      p.shared = p.shared || (count > 1 && !item.party);
      people.set(w.userId, p);
    });
  });
  return (
    // Side padding so the shared badge on each row's right border is fully visible (not clipped).
    <View style={{ gap: spacing.sm, width: '100%', paddingHorizontal: 14 }}>
      {[...people.values()].map(({ winner, prizes, total, shared, pill, party }, i) => (
        <PopIn key={winner.userId} delay={150 + i * 120}>
          <View style={[styles.winnerRow, { backgroundColor: plate, borderColor: edge }]}>
            {/* room round the photo, so a profile ring never touches the row's edge (owner, 2026-12-29) */}
            <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
              <Avatar avatarKey={winner.avatarKey} size={46} ring="#FDE68A" />
            </View>
            <View style={{ flex: 1 }}>
              {/* the name has the whole line; the prize and the amount sit under it (owner, 2027-01-02) */}
              <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {winner.userId === meId ? t('winner.you') : winner.name}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <View style={[styles.prizeChips, { flex: 1, marginTop: 0 }]}>
                {prizes.map((p) => (
                  <View key={p} style={styles.chip}>
                    <Text style={styles.chipText} numberOfLines={1}>
                      {p}
                    </Text>
                  </View>
                ))}
              </View>
            {party ? (
              pill ? (
                <LinearGradient colors={goldGradient} style={styles.totalPill}>
                  <Text style={styles.total}>{pill}</Text>
                </LinearGradient>
              ) : null
            ) : isFreeRoom() ? null : (
              <LinearGradient colors={goldGradient} style={styles.totalPill}>
                <Text style={styles.total}>{formatRupees(Math.round(total * 100) / 100)}</Text>
              </LinearGradient>
            )}
              </View>
            </View>
            {/* Shared: a small badge on the card's right edge (owner, 2026-12-07: no extra line). */}
            {shared ? (
              <View style={styles.sharedBadge} accessibilityLabel={t('winner.sharedNote')}>
                <MaterialCommunityIcons name="handshake" size={15} color="#3B1D00" />
              </View>
            ) : null}
          </View>
        </PopIn>
      ))}
    </View>
  );
}

/**
 * "WINNER!" announcement on every phone in the room. Everything won on the same called
 * number is one card (e.g. Line 3 + Full Housie together), with one sound: Full Housie's
 * if it is there, otherwise the highest of line / column / fast.
 */
/** Ultra winner cards decode big pictures: draw each pack's card once, invisibly, a few seconds after a room
 *  with that pack opens (one winner row, the usual size), so the real card opens at once — no stall. */
const WARMED = new Set<number>();
const WARM_ITEM: PrizeWin[] = [{ prize: 'full_house', amount: 0, winners: [{ userId: '-', name: ' ', avatarKey: null } as unknown as PrizeWin['winners'][number]] }];
function UltraWarm({ packs }: { packs: (number | null | undefined)[] }) {
  const [now, setNow] = useState<number | null>(null);
  const key = packs.filter((u): u is number => u != null).join(',');
  useEffect(() => {
    if (now != null) return;
    const next = [...new Set(key.split(',').filter(Boolean).map(Number))].find((u) => !WARMED.has(u));
    if (next == null) return;
    const id = setTimeout(() => {
      WARMED.add(next);
      setNow(next);
    }, 1500);
    return () => clearTimeout(id);
  }, [key, now]);
  useEffect(() => {
    if (now == null) return;
    const id = setTimeout(() => setNow(null), 2500);
    return () => clearTimeout(id);
  }, [now]);
  if (now == null) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, opacity: 0.01 }}>
      <UltraWinCard u={now} items={WARM_ITEM} iWon={false} onClose={() => undefined} />
    </View>
  );
}

export function WinnerOverlay() {
  const { t } = useTranslation();
  const current = useWinnerStore((s) => s.queue[0]);
  const dismiss = useWinnerStore((s) => s.dismiss);
  const soundsOn = useSettingsStore((s) => s.sounds);
  const haptics = useSettingsStore((s) => s.haptics);
  const celebration = useSettingsStore((s) => s.celebration);
  const appTheme = useSettingsStore((s) => s.appTheme);
  const picks = useCelebrationStore((s) => s.byUser);
  const themes = useCelebrationStore((s) => s.themeByUser);
  /** A winner's celebration: their own pick, else their theme-pack ring's. */
  const celOf = (w: { userId: string; avatarKey?: string | null }): CelebrationKey | null => {
    const k = picks[w.userId];
    return isCelebration(k) ? k : celebrationOfAvatar(w.avatarKey);
  };
  const me = useMe();
  const card = useRef(new Animated.Value(0)).current;
  /** Trophy / glow / sparkles breathing. */
  const pulse = useRef(new Animated.Value(0)).current;
  /** Light rays turning. */
  const spin = useRef(new Animated.Value(0)).current;
  /** Glint sweeping across the gold frame. */
  const glint = useRef(new Animated.Value(0)).current;
  /** Sound already played for the card on screen (a later, bigger prize may upgrade it). */
  const played = useRef<{ id: string; rank: number } | null>(null);
  /** The celebration mounts a moment after the card (its many pieces made the card itself stutter in). */
  const [celReady, setCelReady] = useState<string | null>(null);
  useEffect(() => {
    if (!current) return;
    const ids = [...new Set(current.items.flatMap((it) => it.winners.map((w) => w.userId)))].filter(Boolean);
    if (ids.length) void useCelebrationStore.getState().load(ids, true);
    const id = setTimeout(() => setCelReady(current.id), 40);
    return () => clearTimeout(id);
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // The celebration's sound starts the moment the card opens (owner, 2026-12-25: it came about a second
  // late, after the scene had been prepared); the scene itself then plays silent.
  const celRef = useRef<CelebrationKey | null>(null);
  const celPlayed = useRef<string | null>(null);
  useEffect(() => {
    if (!current) return;
    const k = celRef.current;
    // (owner, 2026-12-29: sound and animation must match) the scene now starts its own sound on its first
    // frame, so this early start is off; the sound file is loaded ahead when the game opens, so it is not late.
    const EARLY_SOUND = false as boolean;
    if (EARLY_SOUND && k && isCelebrationScene(k) && celPlayed.current !== current.id) {
      celPlayed.current = current.id;
      playCelebrationSound(k);
    }
  }, [current?.id, picks, celebration]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The celebration finished: the card closes a moment later (owner, 2026-12-29: it closed mid-animation). */
  const endTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCelEnd = useCallback(() => {
    if (endTimer.current) clearTimeout(endTimer.current);
    endTimer.current = setTimeout(dismiss, 700);
  }, [dismiss]);
  useEffect(() => () => { if (endTimer.current) clearTimeout(endTimer.current); }, [current?.id]);
  const itemsKey = current ? current.items.map((i) => `${i.prize}:${i.winners.length}`).join('|') : '';

  useEffect(() => {
    if (!current) return;
    const partyKind = current.items[0]?.party;
    if (partyKind) {
      // A party game: its own winner music, unless the winner's celebration brings its own sound.
      if (soundsOn && played.current?.id !== current.id) {
        played.current = { id: current.id, rank: 9 };
        // No game music on top (owner, 2026-12-28): the card plays the winner's celebration sound, else the
        // Housie Full Housie sound, exactly like a Housie win.
        if (!celRef.current) playPrizeSound('fullhouse', haptics);
      }
      return;
    }
    const kind = pickSound(current.items.map((i) => i.prize));
    const rank = SOUND_RANK[kind];
    if (soundsOn && (played.current?.id !== current.id || rank > played.current.rank)) {
      playPrizeSound(kind, haptics);
      played.current = { id: current.id, rank };
    }
  }, [current?.id, itemsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!current) return;
    card.setValue(0);
    glint.setValue(0);
    Animated.spring(card, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }).start();
    const loops = [
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0, duration: 750, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ),
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 16000, easing: Easing.linear, useNativeDriver: true })),
      Animated.loop(
        Animated.sequence([
          Animated.delay(500),
          Animated.timing(glint, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(glint, { toValue: 0, duration: 0, useNativeDriver: true }),
          Animated.delay(900),
        ]),
      ),
    ];
    loops.forEach((l) => l.start());
    // The card stays until the longest celebration it may play has finished.
    const cels = current.items.flatMap((i) => i.winners).map(celOf).filter(Boolean) as CelebrationKey[];
    if (isCelebration(celebration)) cels.push(celebration);
    if (current.preview && isCelebration(current.preview)) cels.push(current.preview);
    const celMs = cels.reduce((m, k) => Math.max(m, celebrationMs(k) + 400), 0);
    // A scene closes the card itself when it has really played to the end (onCelEnd: it may start late on a
    // busy phone); this timer is then only a safety net.
    const sceneLed = cels.some((k) => isCelebrationScene(k));
    const timer = setTimeout(dismiss, Math.max(SHOW_MS, celMs) + (sceneLed ? 8000 : 0) + (current.items.length - 1) * EXTRA_PRIZE_MS);
    return () => {
      clearTimeout(timer);
      loops.forEach((l) => l.stop());
    };
    // Re-run when the card changes (incl. a prize merging in or a shared prize updating).
  }, [current?.id, itemsKey, card, pulse, spin, glint, dismiss]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!current) return <UltraWarm packs={[ultraOfTheme(appTheme), ...Object.values(themes).map((k) => ultraOfTheme(k))]} />;
  const multi = current.items.length > 1;
  const iWon = current.items.some((i) => i.winners.some((w) => w.userId === me.data?.id));
  // My own pick when I won; otherwise the pack celebration of a winner wearing a pack ring — on every phone.
  // Everyone sees the winner's own celebration and hears its sound (owner, 2026-12-23). I won: my own
  // pick. Several winners with different picks: the plain card and its default sound.
  const winnerCels = [...new Set(current.items.flatMap((i) => i.winners).filter((w) => w.userId !== me.data?.id).map((w) => celOf(w) ?? '-'))];
  const shownCel: CelebrationKey | null =
    current.preview
      ? isCelebration(current.preview)
        ? current.preview
        : null // a preview of the free Classic card: no celebration
      : iWon && isCelebration(celebration)
      ? celebration
      : iWon
        ? null
        : winnerCels.length === 1 && isCelebration(winnerCels[0])
          ? winnerCels[0]
          : null;
  celRef.current = shownCel;
  const silentCel = false;
  const hasFullHouse = current.items.some((i) => i.prize === 'full_house');
  // Everything in the chosen app theme (owner, 2026-12-11). Lines / columns / fast: the theme's own
  // metal frame and glow. Full Housie stands apart: a gold frame inside a ring of the theme's colours,
  // a gold glow over the theme, the FULL HOUSIE ribbon and a bigger crown.
  // The card in the WINNER's app theme on every phone (owner, 2026-12-24): mine when I won; one theme
  // shared by all winners = that theme; otherwise this phone's theme.
  const themeOf = (w: { userId: string }) => (w.userId === me.data?.id ? appTheme : themes[w.userId]);
  const winnerThemes = [...new Set(current.items.flatMap((i) => i.winners).map((w) => themeOf(w) ?? '-'))];
  const wt = winnerThemes.length === 1 ? (APP_THEMES as Record<string, AppTheme | undefined>)[winnerThemes[0]] : undefined;
  const th = wt ?? currentAppTheme();
  const look = hasFullHouse
    ? {
        // The opening scene's colours (owner, 2026-12-18: Black Rose's card was nearly black): the
        // theme's header colours with the same light 18 % shade, a warm gold touch in the centre.
        glow: [mixHex(mixHex('#8A5A00', th.hero[2], 0.6), '#000000', 0.18), mixHex(th.hero[2], '#000000', 0.18), mixHex(th.hero[1], '#000000', 0.18), mixHex(th.hero[0], th.hero[1], 0.3)],
        frame: ['#FFF7CC', '#F5B700', '#FFE27A', '#B87400', '#FDE68A'],
        ring: [th.createCard[0], th.primaryLight, th.joinCard[1], th.createCard[1]],
        plate: rgba(mixHex(th.hero[0], '#1A0F00', 0.3), 0.86),
        edge: 'rgba(253,230,138,0.85)',
        rays: '#FDE68A',
        title: '#FFD43B',
        shadow: '#FFC400',
        halo: ['#FFE27A', '#FFB020'],
      }
    : {
        glow: [mixHex(th.hero[2], '#000000', 0.18), mixHex(mixHex(th.hero[2], th.hero[1], 0.5), '#000000', 0.18), mixHex(th.hero[1], '#000000', 0.18), mixHex(th.hero[0], th.hero[1], 0.3)],
        frame: [mixHex(th.primaryLight, '#FFFFFF', 0.6), th.primaryLight, mixHex(th.primaryLight, '#FFFFFF', 0.35), th.primaryDark, th.primaryLight],
        ring: null as string[] | null,
        plate: rgba(th.hero[0], 0.84),
        edge: rgba(mixHex(th.primaryLight, '#FFFFFF', 0.3), 0.8),
        rays: mixHex(th.primaryLight, '#FFFFFF', 0.4),
        title: '#FDE68A',
        shadow: th.primaryLight,
        halo: [mixHex(th.primaryLight, '#FFFFFF', 0.4), th.primaryLight],
      };
  const glow = look.glow;
  const turn = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  // Ultra packs: the approved winner card of the WINNER's pack (owner, 2026-12-23: everyone sees whose win it
  // is — not their own card). Me: my theme's pack, else my ring's; others: their ultra ring. Winners from
  // different packs (or none) get the ordinary card.
  const winnerPacks = [...new Set(current.items.flatMap((i) => i.winners).map((w) => ultraOfTheme(themeOf(w)) ?? ultraOfAvatar(w.avatarKey) ?? -1))];
  // a look preview shows the card of the celebration's own ultra pack (else the plain card)
  const previewPack = current.preview ? THEME_PACKS.find((p) => `PK-${p.id}` === current.preview)?.ultra ?? null : undefined;
  const ultra = previewPack !== undefined ? previewPack : winnerPacks.length === 1 && winnerPacks[0] >= 0 ? winnerPacks[0] : null;
  if (ultra != null) {
    return (
      <Modal transparent visible animationType="fade" onRequestClose={dismiss} statusBarTranslucent>
        {/* just the card over one even dark layer (owner, 2026-12-23: no second layer of rays behind it) */}
        <View style={[styles.backdrop, { backgroundColor: 'rgba(0,0,0,0.82)' }]}>
          <Animated.View
            style={{
              opacity: card,
              transform: [{ scale: card.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
            }}
          >
            <UltraWinCard u={ultra} items={current.items} meId={me.data?.id} iWon={iWon} onClose={dismiss} />
          </Animated.View>
          {shownCel && celReady === current.id ? <Celebration kind={shownCel} playKey={current.id} silent={silentCel} onEnd={onCelEnd} /> : null}
        </View>
      </Modal>
    );
  }

  return (
    <Modal transparent visible animationType="fade" onRequestClose={dismiss} statusBarTranslucent>
      {/* Taps outside don't close it — only the ✕ (or the phone's back button). */}
      {/* Just the card, one even dark layer and the celebration (owner, 2026-12-23: nothing else behind the card). */}
      <View style={[styles.backdrop, { backgroundColor: 'rgba(0,0,0,0.82)' }]}>
        <Animated.View
          style={[
            styles.card,
            { shadowColor: look.shadow },
            {
              opacity: card,
              transform: [
                { scale: card.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
                { rotate: card.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '0deg'] }) },
              ],
            },
          ]}
        >
          {/* Full Housie: an outer ring in the theme's colours round the gold frame. */}
          <LinearGradient
            colors={(look.ring ?? ['transparent', 'transparent']) as [string, string, ...string[]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.ringWrap, look.ring ? { padding: 4 } : { padding: 0 }]}
          >
          {/* Shiny frame: the theme's metal (gold for Full Housie). */}
          <LinearGradient
            colors={look.frame as [string, string, ...string[]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.frame}
          >
            <View style={styles.inner}>
              <Pressable onPress={dismiss} hitSlop={12} style={[styles.close, { backgroundColor: rgba(th.hero[0], 0.8), borderColor: look.edge }]} accessibilityRole="button" accessibilityLabel={t('common.close')}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
              <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                <Defs>
                  <RadialGradient id="winGlow" cx="50%" cy="30%" r="80%">
                    <Stop offset="0" stopColor={glow[0]} />
                    <Stop offset="0.3" stopColor={glow[1]} />
                    <Stop offset="0.7" stopColor={glow[2]} />
                    <Stop offset="1" stopColor={glow[3]} />
                  </RadialGradient>
                </Defs>
                <Rect x={0} y={0} width="100%" height="100%" fill="url(#winGlow)" />
              </Svg>
              {/* Light rays from behind the trophy, like the opening screen. */}
              <View style={styles.innerRaysWrap} pointerEvents="none">
                <Animated.View style={[styles.innerRays, { transform: [{ rotate: turn }] }]}>
                  <Rays size={900} opacity={0.14} />
                </Animated.View>
              </View>

              <View style={[styles.content, hasFullHouse && { paddingTop: spacing.xl + 6 }]}>
                <View style={styles.center}>
                  <Animated.View
                    pointerEvents="none"
                    style={[styles.trophyGlow, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.7] }) }]}
                  >
                    <Svg width={150} height={150}>
                      <Defs>
                        <RadialGradient id="trophyGlow" cx="50%" cy="50%" r="50%">
                          <Stop offset="0" stopColor={look.halo[0]} stopOpacity={0.7} />
                          <Stop offset="0.55" stopColor={look.halo[1]} stopOpacity={0.22} />
                          <Stop offset="1" stopColor={look.halo[1]} stopOpacity={0} />
                        </RadialGradient>
                      </Defs>
                      <Circle cx={75} cy={75} r={75} fill="url(#trophyGlow)" />
                    </Svg>
                  </Animated.View>
                  <Animated.Text
                    style={[styles.trophy, hasFullHouse && { fontSize: 84 }, { transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }] }]}
                  >
                    {hasFullHouse ? '👑' : '🏆'}
                  </Animated.Text>
                </View>
                <Text
                  style={[styles.title, { color: look.title, textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } }, hasFullHouse && styles.titleFull, iWon && styles.titleCongrats]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {iWon ? t('winner.congrats') : t('winner.title')}
                </Text>
                {/* Many winners on one number (lines + columns by different players): the list
                    scrolls inside the card, no scroll bar, never past the screen. */}
                {/* Winners get their own scrolling space (owner, 2026-12-18: with 3+ winners the name
                    cards ran outside the card); the prize patterns below are small and scroll sideways. */}
                <ScrollView
                  style={{ width: '100%', maxHeight: Math.min(380, Dimensions.get('window').height * 0.42) }}
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                  nestedScrollEnabled
                  contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: 4 }}
                >
                  <WinnersList items={current.items} meId={me.data?.id} plate={look.plate} edge={look.edge} />
                </ScrollView>
                {current.items[0]?.party ? (
                  // the party game itself in the winner's theme (its cards / board), in place of the Housie patterns
                  <View style={{ marginTop: spacing.sm }}>
                    <PartyWinArt kind={current.items[0].party} pack={packIndexOfTheme(winnerThemes.length === 1 ? winnerThemes[0] : appTheme)} theme={winnerThemes.length === 1 && winnerThemes[0] !== '-' ? winnerThemes[0] : appTheme} label={current.items[0].label} w={240} h={128} />
                  </View>
                ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ width: '100%', marginTop: spacing.sm, flexGrow: 0 }}
                  contentContainerStyle={styles.patterns}
                >
                  {current.items.map((item) => (
                    <View key={item.prize} style={{ alignItems: 'center', gap: 3 }}>
                      <PatternTicket prize={item.prize} width={multi ? 96 : 130} />
                      <Text style={styles.patternLabel}>{t(`prizes.${item.prize}`)}</Text>
                    </View>
                  ))}
                </ScrollView>
                )}
                {iWon ? <Text style={styles.me}>{t('winner.you')}</Text> : null}
              </View>

              {/* Twinkling sparkles in the corners. */}
              {SPARKLES.map((s, i) => (
                <Animated.Text
                  key={i}
                  pointerEvents="none"
                  style={[
                    styles.sparkle,
                    s.pos,
                    {
                      fontSize: s.size,
                      opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [1, 0.2] : [0.2, 1] }),
                    },
                  ]}
                >
                  ✦
                </Animated.Text>
              ))}
            </View>

            {/* A glint sweeping across the frame and card. */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.glint,
                { transform: [{ translateX: glint.interpolate({ inputRange: [0, 1], outputRange: [-160, 560] }) }, { rotate: '18deg' }] },
              ]}
            >
              <LinearGradient
                colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.38)', 'rgba(255,255,255,0)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{ flex: 1 }}
              />
            </Animated.View>
          </LinearGradient>
          </LinearGradient>
          {hasFullHouse ? (
            <View style={styles.ribbonWrap} pointerEvents="none">
              <LinearGradient colors={['#FFF7CC', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.ribbon}>
                <Text style={[styles.ribbonText, { color: th.hero[0] }]} numberOfLines={1}>
                  {current.items[0]?.party ? (current.items[0].label ?? '').toUpperCase() : t('winner.fullHouseRibbon')}
                </Text>
              </LinearGradient>
            </View>
          ) : null}
        </Animated.View>
        {/* My premium celebration plays over the card when I won (admin preview for now). */}
        {shownCel && celReady === current.id ? <Celebration kind={shownCel} playKey={current.id} silent={silentCel} onEnd={onCelEnd} /> : null}
      </View>
    </Modal>
  );
}

const SPARKLES = [
  { pos: { top: 14, left: 16 }, size: 18 },
  { pos: { top: 40, right: 22 }, size: 14 },
  { pos: { top: 96, left: 34 }, size: 11 },
  { pos: { top: 18, right: 64 }, size: 10 },
  { pos: { bottom: 18, left: 20 }, size: 13 },
  { pos: { bottom: 26, right: 18 }, size: 17 },
];

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,4,24,0.78)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  center: { alignItems: 'center', justifyContent: 'center' },
  bigRays: { width: 1100, height: 1100 },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radius.xl + 4,
    elevation: 24,
    shadowColor: '#FFC400',
    shadowOpacity: 0.7,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
  },
  ringWrap: { borderRadius: radius.xl + 8 },
  frame: { borderRadius: radius.xl + 4, padding: 4, overflow: 'hidden' },
  ribbonWrap: { position: 'absolute', top: -16, left: 0, right: 0, alignItems: 'center' },
  ribbon: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 18, borderWidth: 1.5, borderColor: '#FFF7CC', elevation: 8 },
  ribbonText: { fontFamily: 'LuckiestGuy_400Regular', fontSize: 18, letterSpacing: 2, includeFontPadding: false },
  titleFull: { fontSize: 42 },
  inner: { borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,248,204,0.7)' },
  innerRaysWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center' },
  innerRays: { width: 900, height: 900, marginTop: -390 },
  content: { alignItems: 'center', padding: spacing.lg, paddingTop: spacing.lg },
  trophyGlow: { position: 'absolute', width: 150, height: 150 },
  trophy: { fontSize: 64 },
  title: {
    fontFamily: 'LuckiestGuy_400Regular',
    fontSize: 38,
    color: '#FFD43B',
    letterSpacing: 2,
    marginTop: 2,
    includeFontPadding: false,
    textShadowColor: 'rgba(255,196,0,0.75)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  titleCongrats: { fontSize: 32 },
  close: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 5,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(28,6,58,0.75)',
    borderWidth: 1.5,
    borderColor: 'rgba(253,230,138,0.8)',
  },
  sparkle: { position: 'absolute', color: '#FFF3B0', textShadowColor: '#FFC400', textShadowRadius: 8 },
  glint: { position: 'absolute', top: -80, bottom: -80, width: 90 },
  prize: { fontFamily: fonts.display, fontSize: 26, color: '#fff', marginTop: spacing.sm },
  block: { backgroundColor: 'rgba(0,0,0,0.16)', borderRadius: radius.lg, padding: spacing.md },
  // A solid dark plate so the name reads clearly over the bright glow and rays.
  winnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: 'rgba(28,6,58,0.82)',
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: 'rgba(253,230,138,0.75)',
    paddingVertical: spacing.sm + 6,
    paddingHorizontal: spacing.sm + 2,
  },
  name: {
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 23,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  sub: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.88)', marginTop: 2 },
  patterns: { flexGrow: 1, flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  patternLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: '#FDE68A',
    backgroundColor: 'rgba(28,6,58,0.7)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  prizeChips: { flexDirection: 'row', flexWrap: 'nowrap', gap: 4, marginTop: 1, overflow: 'hidden' },
  chip: { backgroundColor: 'rgba(253,230,138,0.22)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, flexShrink: 1 },
  chipText: { fontFamily: fonts.semibold, fontSize: 11, color: '#FDE68A' },
  total: { fontFamily: fonts.display, fontSize: 15, lineHeight: 20, color: '#3B1D00' },
  totalPill: { borderRadius: 999, paddingHorizontal: 11, paddingVertical: 2 },
  sharedBadge: { position: 'absolute', right: -14, top: '50%', marginTop: -14, width: 28, height: 28, borderRadius: 14, elevation: 4, backgroundColor: '#FDE68A', borderWidth: 1.5, borderColor: '#B45309', alignItems: 'center', justifyContent: 'center' },
  numbersLabel: { fontFamily: fonts.semibold, fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: spacing.md, letterSpacing: 1 },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: spacing.sm },
  amountPill: { borderRadius: radius.pill, paddingHorizontal: 26, paddingVertical: 8, marginTop: spacing.lg },
  amount: { fontFamily: fonts.display, fontSize: 30, color: '#3B1D00' },
  split: { fontFamily: fonts.semibold, fontSize: 13, color: '#FDE68A', marginTop: 6 },
  me: { fontFamily: fonts.bold, fontSize: 16, color: '#BBF7D0', marginTop: spacing.sm },
});
