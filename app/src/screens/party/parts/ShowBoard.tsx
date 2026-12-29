import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, G, LinearGradient as SvgGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { Row, T } from '@/components/ui';
import { circleSeats, isShowHand, nextSeatPlayer, showColor } from '@/game/engine/party';
import type { PartyOptions, PartyState } from '@/services/partyService';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import { mixHex } from '@/theme/colors';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { CardBack } from '@/components/PremiumCards';
import { useSettingsStore } from '@/state/settingsStore';
import { cardBackKey, isCardBack } from '@/theme/premiumCards';
import { splitAvatarKey } from '@/theme/premiumFrames';
import { showItem } from './CategoryPicker';
import { GoldFrame, ShineSweep } from './Premium';
import { playGameSound } from '@/services/sounds';

const SEAT = 64;
const MEDALS = ['🥇', '🥈', '🥉'];
/** Place in the SHOW order, e.g. "#1" (same in every language). */
const ord = (n: number) => `#${n}`;

/** The face of card n: the category's emoji + name (or the colour's icon), on its colour. */
function CardFace({ n, options, small, height = 100 }: { n: number; options: PartyOptions; small?: boolean; height?: number }) {
  const { t } = useTranslation();
  const c = showColor(n);
  const colorsCat = (options.category ?? 'colors') === 'colors';
  const item = showItem(options, n, t);
  return (
    <LinearGradient colors={[c.hex, c.dark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.face, { height }]}>
      {/* Gloss */}
      <LinearGradient colors={['rgba(255,255,255,0.38)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.2, y: 0.7 }} style={StyleSheet.absoluteFill} />
      {colorsCat ? (
        <>
          <Ionicons name={c.icon} size={small ? 8 : 11} color="rgba(255,255,255,0.9)" style={styles.cornerTL} />
          <Ionicons name={c.icon} size={small ? 22 : 36} color="#fff" />
          <Ionicons name={c.icon} size={small ? 8 : 11} color="rgba(255,255,255,0.9)" style={styles.cornerBR} />
        </>
      ) : (
        <>
          <T style={{ fontSize: small ? 22 : 34, lineHeight: small ? 28 : 42 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {item.e || '★'}
          </T>
          {small ? null : (
            <T style={styles.faceName} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {item.n}
            </T>
          )}
        </>
      )}
    </LinearGradient>
  );
}

/** A card in my hand: lifts when picked, slides in when it just arrived. */
function HandCard({
  n,
  options,
  selected,
  fresh,
  disabled,
  onPress,
}: {
  n: number;
  options: PartyOptions;
  selected: boolean;
  fresh: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const lift = useRef(new Animated.Value(selected ? 1 : 0)).current;
  const enter = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(lift, { toValue: selected ? 1 : 0, friction: 6, tension: 120, useNativeDriver: true }).start();
  }, [selected, lift]);
  useEffect(() => {
    if (!fresh) return;
    enter.setValue(0);
    Animated.timing(enter, { toValue: 1, duration: 460, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
  }, [fresh, n, enter]);
  return (
    <Pressable onPress={onPress} disabled={disabled} style={{ flex: 1 }}>
      <Animated.View
        style={{
          opacity: enter,
          transform: [
            { translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) },
            { translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) },
            { rotate: enter.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '0deg'] }) },
          ],
        }}
      >
        <View style={[styles.cardFrame, selected && styles.cardSelected]}>
          <CardFace n={n} options={options} />
        </View>
      </Animated.View>
    </Pressable>
  );
}

/**
 * My cards folded into a small fan (owner, 2026-12-01: like iPhone notifications, sideways) once
 * my card is sent or I have shown. Tap to see them big; tap anywhere to close.
 */
function FoldedHand({ hand, options, pick, onOpen }: { hand: number[]; options: PartyOptions; pick: number | null; onOpen: () => void }) {
  const { t } = useTranslation();
  const fold = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(fold, { toValue: 1, friction: 7, tension: 60, useNativeDriver: true }).start();
  }, [fold]);
  const n = hand.length;
  return (
    <Pressable onPress={onOpen} style={({ pressed }) => [{ alignItems: 'center' }, pressed && { opacity: 0.85 }]}>
      <View style={styles.fan}>
        {hand.map((c, i) => {
          const mid = (n - 1) / 2;
          const off = i - mid;
          return (
            <Animated.View
              key={i}
              style={[
                styles.fanCard,
                {
                  zIndex: i,
                  transform: [
                    { translateX: fold.interpolate({ inputRange: [0, 1], outputRange: [off * 70, off * 26] }) },
                    { translateY: (pick === i ? -10 : Math.abs(off) * 3) },
                    { rotate: fold.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${off * 7}deg`] }) },
                  ],
                },
              ]}
            >
              <View style={[styles.cardFrame, { padding: 2 }, pick === i && styles.cardSelected]}>
                <CardFace n={c} options={options} small height={70} />
              </View>
            </Animated.View>
          );
        })}
      </View>
      <Row gap={6} style={{ marginTop: 6 }}>
        <Ionicons name="eye" size={14} color="rgba(255,255,255,0.8)" />
        <T variant="tiny" color="rgba(255,255,255,0.8)">
          {t('party.show.tapToSee')}
        </T>
      </Row>
    </Pressable>
  );
}

/**
 * My turn (owner, 2026-12-29): a centred window in the app theme — gold edge, glowing hand badge, the seconds
 * in a ring, my cards dealt in one by one; tap the card to pass (it lifts), SHOW when I hold a full set.
 */
function ShowTurnPop({ visible, seconds, nextName, hand, options, pick, canShow, onPick, onShow, onClose }: { visible: boolean; seconds: number; nextName: string; hand: number[]; options: PartyOptions; pick: number | null; canShow: boolean; onPick: (i: number) => void; onShow: () => void; onClose: () => void }) {
  const { t } = useTranslation();
  const pop = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const cards = useRef([0, 1, 2, 3, 4].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (!visible) return;
    pop.setValue(0);
    cards.forEach((v) => v.setValue(0));
    Animated.parallel([
      Animated.spring(pop, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
      Animated.stagger(90, cards.map((v) => Animated.spring(v, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }))),
    ]).start();
    const loop = Animated.loop(Animated.sequence([Animated.timing(glow, { toValue: 1, duration: 800, useNativeDriver: true }), Animated.timing(glow, { toValue: 0, duration: 800, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [visible, pop, glow, cards]);
  const low = seconds <= 5;
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.popBack} onPress={onClose}>
        <Animated.View style={{ width: '100%', maxWidth: 420, opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] }) }] }}>
          <Pressable onPress={() => undefined}>
            <LinearGradient colors={['#FFF7CC', '#F5B700', '#B45309', '#FDE68A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.popEdge}>
              <LinearGradient colors={[mixHex(heroGradient[2], '#FFFFFF', 0.12), heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.popCard}>
                <ShineSweep every={2600} />
                <Row gap={12} style={{ alignSelf: 'stretch' }}>
                  <View>
                    <Animated.View style={[styles.popHalo, { opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] }), transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }] }]} />
                    <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={styles.popBadge}>
                      <Ionicons name="hand-left" size={24} color="#3B1D00" />
                    </LinearGradient>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T style={styles.popTitle} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {t('party.board.yourTurn')}
                    </T>
                    <T variant="small" color="rgba(255,255,255,0.88)" numberOfLines={2}>
                      {canShow ? t('party.show.youHaveShow') : t('party.show.pickOne', { name: nextName })}
                    </T>
                  </View>
                  <View style={[styles.popSecs, low && { backgroundColor: '#DC2626', borderColor: '#FECACA' }]}>
                    <T style={styles.popSecsText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {seconds}
                    </T>
                  </View>
                </Row>
                <View style={styles.popLine} />
                <Row gap={spacing.sm} style={{ alignSelf: 'stretch' }}>
                  {hand.map((c, i) => {
                    const v = cards[i] ?? pop;
                    return (
                      <Animated.View key={i} style={{ flex: 1, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: [`${(i - (hand.length - 1) / 2) * 10}deg`, '0deg'] }) }] }}>
                        <HandCard n={c} options={options} selected={pick === i} fresh={false} disabled={false} onPress={() => onPick(i)} />
                      </Animated.View>
                    );
                  })}
                </Row>
                <T variant="tiny" color="rgba(255,255,255,0.75)" center style={{ marginTop: 4 }}>
                  {pick !== null ? t('party.show.cardSent', { name: nextName }) : t('party.show.tapToPass')}
                </T>
                {canShow ? (
                  <Pressable onPress={onShow} style={({ pressed }) => [{ alignSelf: 'stretch', borderRadius: 18, overflow: 'hidden', marginTop: 4 }, pressed && { transform: [{ scale: 0.97 }] }]}>
                    <LinearGradient colors={['#FF5F6D', '#F97316', '#FACC15']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 54, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
                      <ShineSweep every={900} />
                      <Ionicons name="megaphone" size={20} color="#fff" />
                      <T style={[styles.showText, styles.showTextOn, { fontSize: 22, color: '#fff' }]}>{t('party.show.button')}</T>
                    </LinearGradient>
                  </Pressable>
                ) : null}
              </LinearGradient>
            </LinearGradient>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

/**
 * The table (owner, 2026-12-01: redesigned): a soft shadow, a polished rosewood rim with gold studs
 * and a gold inlay, deep green felt lit in the middle, a chalk-gold rangoli in the centre.
 */
const TableArt = React.memo(function TableArt({ size }: { size: number }) {
  const c = size / 2;
  const R = c - 4;
  const rim = Math.max(10, size * 0.05);
  const feltR = R - rim - 2;
  const petals = 12;
  const pr = feltR * 0.4;
  const petal = `M 0 0 C ${pr * 0.28} ${-pr * 0.35} ${pr * 0.22} ${-pr * 0.8} 0 ${-pr} C ${-pr * 0.22} ${-pr * 0.8} ${-pr * 0.28} ${-pr * 0.35} 0 0 Z`;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id="tShadow" cx="50%" cy="54%" r="50%">
          <Stop offset="0.82" stopColor="#000" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#000" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="tWood" cx="42%" cy="30%" r="75%">
          <Stop offset="0" stopColor="#B7653A" />
          <Stop offset="0.55" stopColor="#7A3A1C" />
          <Stop offset="1" stopColor="#3D1A0A" />
        </RadialGradient>
        <SvgGradient id="tGold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF1A8" />
          <Stop offset="0.4" stopColor="#D4A017" />
          <Stop offset="0.7" stopColor="#8A6100" />
          <Stop offset="1" stopColor="#F5D06F" />
        </SvgGradient>
        <RadialGradient id="tShine" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.14} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="tFelt" cx="50%" cy="44%" r="58%">
          {/* the felt in the app theme's colours, lit in the middle (it was a fixed green) */}
          <Stop offset="0" stopColor={mixHex(heroGradient[2], '#FFFFFF', 0.18)} />
          <Stop offset="0.55" stopColor={heroGradient[2]} />
          <Stop offset="1" stopColor={mixHex(heroGradient[0], '#000000', 0.3)} />
        </RadialGradient>
      </Defs>
      <Circle cx={c} cy={c + 4} r={R + 4} fill="url(#tShadow)" />
      <Circle cx={c} cy={c} r={R} fill="url(#tGold)" />
      <Circle cx={c} cy={c} r={R - 2.5} fill="url(#tWood)" />
      {/* Lacquer shine on the rim */}
      <Path d={`M ${c - R * 0.78} ${c - R * 0.5} A ${R - 3} ${R - 3} 0 0 1 ${c + R * 0.35} ${c - R * 0.9}`} stroke="rgba(255,255,255,0.28)" strokeWidth={2.5} strokeLinecap="round" fill="none" />
      {Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return <Circle key={i} cx={c + Math.cos(a) * (R - rim / 2)} cy={c + Math.sin(a) * (R - rim / 2)} r={Math.max(1.8, rim * 0.16)} fill="url(#tGold)" />;
      })}
      <Circle cx={c} cy={c} r={feltR + 1.5} stroke="url(#tGold)" strokeWidth={3} fill="none" />
      <Circle cx={c} cy={c} r={feltR} fill="url(#tFelt)" />
      <Circle cx={c} cy={c - feltR * 0.35} r={feltR * 0.55} fill="url(#tShine)" />
      <Circle cx={c} cy={c} r={feltR * 0.86} stroke="rgba(253,230,138,0.35)" strokeWidth={1.2} strokeDasharray="2 6" fill="none" />
      <Circle cx={c} cy={c} r={feltR * 0.62} stroke="rgba(253,230,138,0.18)" strokeWidth={1} fill="none" />
      {/* Rangoli */}
      <G x={c} y={c}>
        {Array.from({ length: petals }, (_, i) => (
          <Path key={i} d={petal} rotation={(i * 360) / petals} fill="rgba(253,230,138,0.06)" stroke="rgba(253,230,138,0.22)" strokeWidth={1} />
        ))}
        <Circle r={pr * 0.22} fill="rgba(253,230,138,0.08)" stroke="rgba(253,230,138,0.3)" strokeWidth={1} />
      </G>
    </Svg>
  );
});

const SEAT_H = 58;

/** A player's name card round the table: photo, name, what they are doing, their own card back on the right. */
function ShowSeat({ left, top, w, name, avatarKey, back, status, picker, picked, medal, mine, seconds, glow }: { left: number; top: number; w: number; name: string; avatarKey: string; back: string; status: string; picker: boolean; picked: boolean; medal: string | null; mine: boolean; seconds: number | null; glow: Animated.Value }) {
  return (
    <View style={{ position: 'absolute', left, top, width: w, height: SEAT_H }}>
      {picker ? (
        <Animated.View pointerEvents="none" style={[styles.seatGlowRing, { opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }]}>
          <LinearGradient colors={['#FFF7CC', '#F5B700', '#B45309', '#FDE68A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ) : null}
      <LinearGradient
        colors={mine ? ['#5A3A00', '#2A1A00', '#120A00'] : [heroGradient[2], heroGradient[1], heroGradient[0]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.seatBox, w < 150 && { paddingHorizontal: 5 }, { borderColor: picker ? 'rgba(0,0,0,0.35)' : mine ? '#FDE68A' : 'rgba(255,255,255,0.35)', opacity: medal ? 0.85 : 1 }]}
      >
        <LinearGradient colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']} style={styles.seatGloss} pointerEvents="none" />
        <View style={[styles.seatPhoto, picker && { borderColor: '#FDE047' }]}>
          <Avatar avatarKey={avatarKey} size={w < 150 ? 30 : 36} />
          {seconds != null ? (
            <View style={styles.seatSecs}>
              <T style={styles.seatSecsText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {seconds}
              </T>
            </View>
          ) : null}
        </View>
        <View style={{ flex: 1, minWidth: 0, marginLeft: w < 150 ? 5 : 7 }}>
          <T style={[styles.seatNameBig, w < 150 && { fontSize: 13 }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {name}
          </T>
          <T style={[styles.seatStatus, picker && { color: '#FDBA74' }, picked && { color: '#86EFAC' }, medal && { color: '#FDE68A' }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {medal ? `${medal} ${status}` : picker ? `✋ ${status}` : picked ? `✓ ${status}` : status}
          </T>
        </View>
        <View style={{ marginLeft: 3, opacity: picked || picker ? 1 : 0.55, transform: [{ rotate: picked ? '8deg' : '0deg' }] }}>
          <CardBack kind={back} width={w < 150 ? 16 : 22} />
        </View>
      </LinearGradient>
    </View>
  );
}

/**
 * Show, one round: everyone sits evenly round the table (me at the bottom). Each turn I pick a card
 * to pass to the next player still in (on my left); when all have picked, every card moves at once.
 * Four of a kind → SHOW: that player takes the next place and leaves the circle; the rest play on
 * until one is left (last place, no points).
 */
export function ShowBoard({
  state,
  seconds,
  onPick,
  onShow,
}: {
  state: PartyState;
  seconds: number;
  onPick: (index: number) => void;
  onShow: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const { width } = useWindowDimensions();
  const g = state.game;
  const me = state.me;
  const options = g.options ?? {};
  const active = state.players.filter((p) => p.active);
  const shows = g.state.shows ?? [];
  const playing = active.filter((p) => !shows.includes(p.userId));
  const mePlayer = active.find((p) => p.userId === me.userId);
  const hand = me.hand ?? [];
  const iShowed = shows.includes(me.userId);
  const myPlace = shows.indexOf(me.userId) + 1;
  const canShow = !iShowed && ((g.phase === 'pass' && isShowHand(hand)) || g.phase === 'show');
  const next = mePlayer && !iShowed ? nextSeatPlayer(playing, mePlayer.seat) : undefined;
  const pickedCount = playing.filter((p) => p.picked).length;
  const [peek, setPeek] = useState(false);
  // One player picks at a time (owner, 2026-12-23): the server's picker, else the first in seat order
  // starting one seat further each pass (the same rule as the server, before its first pick).
  const bySeat = [...playing].sort((a, b) => a.seat - b.seat);
  const picker = g.phase !== 'pass' ? null : (g.state.picker ?? (bySeat.length ? bySeat[(Math.max(1, g.turnNo) - 1) % bySeat.length]?.userId : null));
  const myPickTurn = picker === me.userId && !iShowed && me.pick === null;
  // My hand opens big only on my turn to pick and closes into a small fan otherwise (owner, 2026-12-27).
  const folded = g.phase === 'pass' && (iShowed || me.pick !== null || !myPickTurn);
  const openAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (folded) return;
    openAnim.setValue(0);
    Animated.spring(openAnim, { toValue: 1, friction: 7, tension: 55, useNativeDriver: true }).start();
  }, [folded, openAnim]);
  // A new round deals my cards in one by one from the top; so does a re-deal after someone left mid-round
  // (the server starts the passing again at turn 1, owner 2026-12-29).
  const dealVals = useRef([0, 1, 2, 3, 4, 5].map(() => new Animated.Value(1))).current;
  const dealtRound = useRef<string | null>(null);
  const lastTurn = useRef({ round: g.roundNo, turn: g.turnNo });
  const [redealt, setRedealt] = useState(false);
  useEffect(() => {
    const lt = lastTurn.current;
    const again = g.phase === 'pass' && lt.round === g.roundNo && g.turnNo < lt.turn;
    lastTurn.current = { round: g.roundNo, turn: g.turnNo };
    if (!again) return;
    setRedealt(true);
    dealtRound.current = null;
    const id = setTimeout(() => setRedealt(false), 3200);
    return () => clearTimeout(id);
  }, [g.roundNo, g.turnNo, g.phase]);
  useEffect(() => {
    const k = `${g.id}:${g.roundNo}:${redealt ? 'again' : ''}`;
    if (g.phase !== 'pass' || dealtRound.current === k) return;
    const first = dealtRound.current === null && !redealt;
    dealtRound.current = k;
    if (first && g.turnNo > 1) return;
    dealVals.forEach((v) => v.setValue(0));
    playGameSound('deal');
    Animated.stagger(150, dealVals.map((v) => Animated.spring(v, { toValue: 1, friction: 7, tension: 70, useNativeDriver: true }))).start();
  }, [g.id, g.roundNo, g.phase, g.turnNo, dealVals, redealt]);
  const turnPop = useRef(new Animated.Value(0)).current;
  const [popOn, setPopOn] = useState(false);
  const [sheetOff, setSheetOff] = useState(false);
  useEffect(() => setSheetOff(false), [g.turnNo, g.roundNo]);
  useEffect(() => {
    if (!myPickTurn) {
      setPopOn(false);
      return;
    }
    setPopOn(true);
    playGameSound('rushTurn');
    turnPop.setValue(0);
    Animated.sequence([
      Animated.spring(turnPop, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      Animated.delay(1500),
      Animated.timing(turnPop, { toValue: 2, duration: 300, useNativeDriver: true }),
    ]).start(() => setPopOn(false));
  }, [myPickTurn, g.turnNo, g.roundNo, turnPop]);
  useEffect(() => {
    if (!folded) setPeek(false);
  }, [folded]);

  // Slots that changed since the last turn slide in.
  const prevHand = useRef<number[]>(hand);
  const [freshSlots, setFreshSlots] = useState<number[]>([]);
  useEffect(() => {
    const prev = prevHand.current;
    const changed = hand.map((c, i) => (prev[i] !== c ? i : -1)).filter((i) => i >= 0);
    prevHand.current = hand;
    if (changed.length && changed.length < hand.length) setFreshSlots(changed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.turnNo, g.roundNo, hand.join(',')]);

  // Sounds: a swish when the cards pass round, a gong whenever someone shows.
  const heard = useRef({ turn: g.turnNo, shows: shows.length, round: g.roundNo });
  useEffect(() => {
    const h = heard.current;
    if (g.roundNo === h.round && shows.length > h.shows) playGameSound('show');
    else if (g.phase === 'pass' && g.roundNo === h.round && g.turnNo > h.turn) playGameSound('pass');
    heard.current = { turn: g.turnNo, shows: shows.length, round: g.roundNo };
  }, [g.turnNo, g.phase, g.roundNo, shows.length]);
  const ring = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!canShow) return;
    const loop = Animated.loop(Animated.timing(ring, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => {
      loop.stop();
      ring.setValue(0);
    };
  }, [canShow, ring]);
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!canShow) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 420, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [canShow, pulse]);

  const backPick = useSettingsStore((st) => st.showBack);
  const cardBack = isCardBack(backPick) ? backPick : null;
  const size = Math.min(width - spacing.md * 2, 400);
  const radiusPx = size / 2 - SEAT / 2;
  const seats = mePlayer ? circleSeats(active, mePlayer.seat, radiusPx) : [];
  const nameOf = (id?: string) => (id === me.userId ? t('party.you') : state.players.find((p) => p.userId === id)?.name ?? '');
  const tableSize = size - SEAT + 6;
  const lastShow = shows[shows.length - 1];
  const lastShowColor = lastShow ? g.state.showColors?.[lastShow] ?? (shows.length === 1 ? g.state.color : undefined) : undefined;

  const [boxW, setBoxW] = useState(width - spacing.md * 2);
  const ringIds = (() => {
    const bySeatAll = [...active].sort((x, y) => x.seat - y.seat).map((p) => p.userId);
    const at = bySeatAll.indexOf(me.userId);
    return at >= 0 ? [...bySeatAll.slice(at), ...bySeatAll.slice(0, at)] : bySeatAll;
  })();
  const othersN = ringIds.length - 1;
  // 6+ others (owner, 2026-12-28): a fixed ring of equal name cards (three across the top, two down each
  // side, the last ones beside me), so every name fits and no card is pushed under the table
  const many = othersN >= 6;
  const gridW = Math.floor((boxW - 12) / 3);
  const seatWo = many ? gridW : Math.round(othersN >= 5 ? Math.min(124, (boxW - 8) / 3) : Math.min(146, boxW * 0.4));
  const seatWm = many ? gridW : Math.round(Math.min(186, boxW * 0.54));
  const sW = (k: number) => (k === 0 ? seatWm : seatWo);
  const tR = many ? Math.round(Math.max(54, Math.min(84, (boxW - 2 * gridW - 24) / 2))) : Math.round(Math.min(boxW * 0.31, 128));
  const SGAP = 12;
  const SANG: Record<number, number[]> = { 1: [270], 2: [228, 312], 3: [205, 270, 335], 4: [155, 230, 310, 25], 5: [155, 215, 270, 325, 25] };
  const sAngs = [90, ...(SANG[othersN] ?? [])];
  const rel: { x: number; y: number }[] = new Array(othersN + 1);
  if (many) {
    const sx = boxW / 2 - gridW / 2;
    const rowY = tR + SGAP + SEAT_H / 2;
    const midY = SEAT_H / 2 + 4;
    // clockwise from me: bottom-left, left low / high, top left / middle / right, right high / low, bottom-right
    const SLOT: Record<string, { x: number; y: number }> = {
      BL: { x: -sx, y: rowY }, LL: { x: -sx, y: midY }, LH: { x: -sx, y: -midY }, TL: { x: -(gridW + 6), y: -rowY }, TM: { x: 0, y: -rowY },
      TR: { x: gridW + 6, y: -rowY }, RH: { x: sx, y: -midY }, RL: { x: sx, y: midY }, BR: { x: sx, y: rowY },
    };
    const ORDER: Record<number, string[]> = {
      6: ['LL', 'LH', 'TL', 'TR', 'RH', 'RL'],
      7: ['LL', 'LH', 'TL', 'TM', 'TR', 'RH', 'RL'],
      8: ['BL', 'LL', 'LH', 'TL', 'TR', 'RH', 'RL', 'BR'],
    };
    const slots = ORDER[othersN] ?? ['BL', 'LL', 'LH', 'TL', 'TM', 'TR', 'RH', 'RL', 'BR'];
    rel[0] = { x: 0, y: rowY };
    for (let k = 1; k <= othersN; k++) rel[k] = SLOT[slots[(k - 1) % slots.length]];
  } else {
    // the others first, me last; each seat is pushed out along its direction until it clears the table and
    // every seat already placed (never overlapping), else it goes under all of them
    for (const k of [...sAngs.keys()].slice(1).concat([0])) {
      const sw = sW(k);
      const ux = Math.cos((sAngs[k] * Math.PI) / 180);
      const uy = Math.sin((sAngs[k] * Math.PI) / 180);
      let pos: { x: number; y: number } | null = null;
      for (let r = tR + SGAP; r < tR + 900 && !pos; r += 2) {
        const x = Math.max(-boxW / 2 + sw / 2, Math.min(boxW / 2 - sw / 2, ux * r));
        const y = uy * r;
        if (Math.hypot(Math.max(Math.abs(x) - sw / 2, 0), Math.max(Math.abs(y) - SEAT_H / 2, 0)) < tR + SGAP) continue;
        if (rel.some((o, j) => o && Math.abs(o.x - x) < (sW(j) + sw) / 2 + 6 && Math.abs(o.y - y) < SEAT_H + 6)) continue;
        pos = { x, y };
      }
      rel[k] = pos ?? { x: 0, y: Math.max(tR, ...rel.filter(Boolean).map((o) => o.y)) + SEAT_H + 8 };
    }
  }
  const topY = Math.min(...rel.map((p) => p.y - SEAT_H / 2));
  const botY = Math.max(...rel.map((p) => p.y + SEAT_H / 2));
  const tH = Math.ceil(botY - topY + 10);
  const tcx = boxW / 2;
  const tcy = -topY + 5;
  const seatAt = (k: number) => ({ x: tcx + (rel[k] ?? rel[0]).x, y: tcy + (rel[k] ?? rel[0]).y });
  const seatGlow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(seatGlow, { toValue: 1, duration: 750, useNativeDriver: true }), Animated.timing(seatGlow, { toValue: 0, duration: 750, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [seatGlow]);

  // The pass (owner, 2026-12-29): when every card moves on, a card back flies from each player still
  // passing to the next one round the table, in an arc, with the swish.
  const fly = useRef(new Animated.Value(1)).current;
  const [flights, setFlights] = useState<{ key: string; items: { from: { x: number; y: number }; to: { x: number; y: number }; back: string }[] } | null>(null);
  const passSeen = useRef({ round: g.roundNo, turn: g.turnNo });
  useEffect(() => {
    const ps = passSeen.current;
    const passed = g.phase === 'pass' && ps.round === g.roundNo && g.turnNo === ps.turn + 1;
    passSeen.current = { round: g.roundNo, turn: g.turnNo };
    if (!passed) return;
    const idx = ringIds.map((uid, k) => ({ uid, k })).filter(({ uid }) => playing.some((p) => p.userId === uid));
    if (idx.length < 2) return;
    const items = idx.map(({ uid, k }, i) => {
      const to = idx[(i + 1) % idx.length].k;
      const p = active.find((x) => x.userId === uid);
      const back = uid === me.userId ? cardBack : cardBackKey(splitAvatarKey(p?.avatarKey).back);
      return { from: seatAt(k), to: seatAt(to), back: back ?? '' };
    });
    setFlights({ key: `${g.roundNo}:${g.turnNo}`, items });
    fly.setValue(0);
    Animated.timing(fly, { toValue: 1, duration: 780, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(({ finished }) => finished && setFlights(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.roundNo, g.turnNo, g.phase]);

  const centre =
    g.phase === 'reveal'
      ? t('party.show.roundOver')
      : redealt
        ? t('party.show.redealt')
      : lastShow
        ? t('party.show.someoneShowed', { name: nameOf(lastShow), place: shows.length })
        : t('party.show.turn', { n: g.turnNo });

  return (
    <View>

      {/* The table like Colour Rush (owner, 2026-12-28): a round table in the middle, every player on a wide
          name card round it (me at the bottom, the rest in passing order), the picker's card glowing gold */}
      <View onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w > 0 && Math.abs(w - boxW) > 1) setBoxW(w); }}>
        <View style={{ width: boxW, height: tH }}>
          <View style={{ position: 'absolute', left: tcx - tR, top: tcy - tR }} pointerEvents="none">
            <TableArt size={tR * 2} />
          </View>
          {/* Centre */}
          <View style={[styles.centre, { left: tcx - tR * 0.72, width: tR * 1.44, top: tcy - tR * 0.72, height: tR * 1.44, paddingHorizontal: 0 }]} pointerEvents="none">
            {lastShowColor !== undefined && g.phase !== 'reveal' ? (
              <View style={styles.miniCard}>
                <CardFace n={lastShowColor} options={options} small height={tR < 80 ? 38 : 52} />
              </View>
            ) : tR < 80 ? null : (
              <View style={styles.centreIcon}>
                <Ionicons name={g.phase === 'reveal' ? 'trophy' : 'sync'} size={22} color="#FDE68A" />
              </View>
            )}
            <T style={[styles.centreText, tR < 80 && { fontSize: 12, lineHeight: 15, marginTop: 3 }]} numberOfLines={2} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {centre}
            </T>
            {/* a small table (many players) shows only the turn line; the picker's card already glows */}
            {g.phase === 'pass' && tR >= 80 ? (
              <T variant="tiny" color="rgba(255,255,255,0.85)" center numberOfLines={2} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {shows.length ? `${t('party.show.playOn')} · ` : ''}
                {picker ? (picker === me.userId ? t('party.show.yourPick') : t('party.show.isPicking', { name: nameOf(picker) })) : t('party.show.picked', { count: pickedCount, total: playing.length })}
              </T>
            ) : null}
          </View>
          {ringIds.map((uid, k) => {
            const p = active.find((x) => x.userId === uid);
            if (!p) return null;
            const at = seatAt(k);
            const place = shows.indexOf(p.userId);
            const isMe = p.userId === me.userId;
            const out = place >= 0;
            const isPicker = p.userId === picker && !out;
            const back = isMe ? cardBack : cardBackKey(splitAvatarKey(p.avatarKey).back);
            const status = out
              ? t('party.show.seatShowed')
              : g.phase !== 'pass'
                ? ' '
                : isPicker
                  ? t('party.show.seatPicking')
                  : p.picked
                    ? t('party.show.seatPicked')
                    : t('party.show.seatWaiting');
            return (
              <ShowSeat
                key={uid}
                left={at.x - sW(k) / 2}
                top={at.y - SEAT_H / 2}
                w={sW(k)}
                name={isMe ? t('party.you') : p.name.split(' ')[0]}
                avatarKey={p.avatarKey}
                back={back ?? ''}
                status={status}
                picker={isPicker}
                picked={g.phase === 'pass' && !out && !!p.picked}
                medal={out ? MEDALS[place] ?? ord(place + 1) : null}
                mine={isMe}
                seconds={isPicker ? seconds : null}
                glow={seatGlow}
              />
            );
          })}
          {flights
            ? flights.items.map((it, i) => (
                <Animated.View
                  key={`${flights.key}:${i}`}
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: it.from.x - 15,
                    top: it.from.y - 22,
                    zIndex: 30,
                    opacity: fly.interpolate({ inputRange: [0, 0.08, 0.9, 1], outputRange: [0, 1, 1, 0] }),
                    transform: [
                      { translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [0, it.to.x - it.from.x] }) },
                      { translateY: fly.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, (it.to.y - it.from.y) / 2 - 34, it.to.y - it.from.y] }) },
                      { rotate: fly.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '348deg'] }) },
                      { scale: fly.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.8, 1.25, 0.8] }) },
                    ],
                  }}
                >
                  <CardBack kind={it.back} width={30} />
                </Animated.View>
              ))
            : null}
        </View>
      </View>

      <ShowTurnPop
        visible={myPickTurn && !sheetOff}
        seconds={seconds}
        nextName={next?.name ?? ''}
        hand={hand}
        options={options}
        pick={me.pick}
        canShow={canShow}
        onPick={(i) => {
          playGameSound('pick');
          onPick(i);
        }}
        onShow={() => {
          playGameSound('show');
          onShow();
        }}
        onClose={() => setSheetOff(true)}
      />

      {g.phase === 'reveal' ? (
        <GoldFrame radius={18} colors={[heroGradient[2], heroGradient[1], heroGradient[0]]} style={{ marginTop: spacing.md }} innerStyle={{ padding: spacing.md }}>
          {[...(g.state.results ?? [])]
            .sort((a, b) => (a.place ?? 99) - (b.place ?? 99))
            .map((r) => {
              const p = state.players.find((x) => x.userId === r.userId);
              return (
                <Row key={r.userId} gap={spacing.sm} style={{ paddingVertical: 5 }}>
                  <T variant="smallBold" color="#FDE68A" style={{ width: 34 }}>
                    {r.place ? (r.points > 0 ? MEDALS[r.place - 1] ?? ord(r.place) : ord(r.place)) : '—'}
                  </T>
                  <Avatar avatarKey={p?.avatarKey ?? 'a1'} size={28} />
                  <T variant="small" color="#fff" style={{ flex: 1 }} numberOfLines={1}>
                    {p?.name ?? ''}
                  </T>
                  <T variant="smallBold" color={r.points > 0 ? '#86EFAC' : '#FCA5A5'}>
                    +{r.points}
                  </T>
                </Row>
              );
            })}
        </GoldFrame>
      ) : (
        <>
          <T variant="small" muted center style={{ marginTop: spacing.sm }}>
            {iShowed
              ? t('party.show.youShowed', { place: myPlace })
              : isShowHand(hand)
                ? t('party.show.youHaveShow')
                : me.pick !== null
                  ? t('party.show.cardSent', { name: next?.name ?? '' })
                  : myPickTurn
                    ? t('party.show.pickOne', { name: next?.name ?? '' })
                    : t('party.show.waitPick', { name: nameOf(picker ?? undefined) })}
          </T>

          {/* My hand: big on my turn, folded once my card is sent (tap to see). */}
          <GoldFrame radius={20} colors={[mixHex(heroGradient[2], '#FFFFFF', 0.08), heroGradient[1], heroGradient[0]]} style={{ marginTop: spacing.md }} innerStyle={{ paddingHorizontal: spacing.sm, paddingTop: folded ? spacing.md : spacing.lg, paddingBottom: spacing.sm }}>
            {folded ? (
              <FoldedHand key={`${g.roundNo}:${g.turnNo}`} hand={hand} options={options} pick={me.pick} onOpen={() => setPeek(true)} />
            ) : (
              <Row gap={spacing.sm}>
                {hand.map((c, i) => {
                  const off = i - (hand.length - 1) / 2;
                  const dv = dealVals[i] ?? openAnim;
                  return (
                  <Animated.View
                    key={i}
                    style={{
                      flex: 1,
                      opacity: dv,
                      transform: [
                        { translateY: dv.interpolate({ inputRange: [0, 1], outputRange: [-220, 0] }) },
                        { translateX: openAnim.interpolate({ inputRange: [0, 1], outputRange: [-off * 58, 0] }) },
                        { rotate: openAnim.interpolate({ inputRange: [0, 1], outputRange: [`${off * 9}deg`, '0deg'] }) },
                        { scale: openAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) },
                      ],
                    }}
                  >
                  <HandCard
                    n={c}
                    options={options}
                    selected={me.pick === i}
                    fresh={freshSlots.includes(i)}
                    disabled={g.phase !== 'pass' || iShowed || !myPickTurn}
                    onPress={() => {
                      playGameSound('pick');
                      onPick(i);
                    }}
                  />
                  </Animated.View>
                  );
                })}
              </Row>
            )}
          </GoldFrame>

          {/* SHOW (or my place once I have shown) */}
          {iShowed ? (
            <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.showBtn, styles.placedBtn]}>
              <T style={{ fontSize: 26, lineHeight: 32 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {MEDALS[myPlace - 1] ?? '🏅'}
              </T>
              <T style={[styles.showText, { color: '#3B1D00', fontSize: 22 }]}>{ord(myPlace)}</T>
            </LinearGradient>
          ) : (
            <Animated.View style={{ marginTop: spacing.lg, transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }}>
              {/* A glowing ring spreads out from the button while SHOW can be pressed. */}
              {canShow ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.showRing,
                    { opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }), transform: [{ scaleX: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }, { scaleY: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }] },
                  ]}
                />
              ) : null}
              <Pressable
                onPress={() => {
                  if (!canShow) return;
                  playGameSound('show');
                  onShow();
                }}
                disabled={!canShow}
              >
                <LinearGradient
                  colors={canShow ? ['#FF5F6D', '#F97316', '#FACC15'] : [colors.surfaceAlt, colors.surfaceAlt]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.showBtn, { borderColor: canShow ? '#FFF1A8' : colors.border }]}
                >
                  {canShow ? <ShineSweep every={900} /> : null}
                  <View style={[styles.showIcon, { backgroundColor: canShow ? 'rgba(255,255,255,0.25)' : 'transparent' }]}>
                    <Ionicons name="megaphone" size={22} color={canShow ? '#FFFFFF' : colors.textMuted} />
                  </View>
                  <T style={[styles.showText, { color: canShow ? '#FFFFFF' : colors.textMuted }, canShow && styles.showTextOn]}>{t('party.show.button')}</T>
                </LinearGradient>
              </Pressable>
            </Animated.View>
          )}
        </>
      )}

      {/* My cards, big — tap anywhere to close (a card can still be changed before the pass). */}
      <Modal visible={peek && folded} transparent animationType="fade" onRequestClose={() => setPeek(false)} statusBarTranslucent>
        <Pressable style={styles.peekBackdrop} onPress={() => setPeek(false)}>
          <T variant="h3" color="#FDE68A" center>
            {t('party.show.yourCards')}
          </T>
          <Row gap={spacing.sm} style={{ marginTop: spacing.xl, width: '100%' }}>
            {hand.map((c, i) => (
              <HandCard
                key={i}
                n={c}
                options={options}
                selected={me.pick === i}
                fresh={false}
                disabled
                onPress={() => {
                  playGameSound('pick');
                  onPick(i);
                  setPeek(false);
                }}
              />
            ))}
          </Row>
          <T variant="small" color="rgba(255,255,255,0.75)" center style={{ marginTop: spacing.xl }}>
            {t('party.show.tapOutside')}
          </T>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  seatGlowRing: { position: 'absolute', left: -2.5, top: -2.5, right: -2.5, bottom: -2.5, borderRadius: 18.5, overflow: 'hidden' },
  seatBox: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 7, borderRadius: 16, borderWidth: 1.5, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 8 },
  seatGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '55%' },
  seatPhoto: { borderRadius: 999, borderWidth: 2, borderColor: 'rgba(255,255,255,0.75)', padding: 1 },
  seatSecs: { position: 'absolute', right: -8, top: -6, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: '#fff' },
  seatSecsText: { color: '#fff', fontFamily: fonts.bold, fontSize: 10, lineHeight: 13 },
  seatNameBig: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff' },
  seatStatus: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 15, color: 'rgba(255,255,255,0.75)' },
  turnPopWrap: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  turnPop: { alignItems: 'center', paddingHorizontal: 22, paddingVertical: 12, borderRadius: 22, borderWidth: 2, borderColor: '#FFF7D6', maxWidth: 260 },
  turnPopBig: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#3B1D00', letterSpacing: 1 },
  turnPopSub: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#4A2500', textAlign: 'center' },
  centre: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SEAT + 18 },
  centreIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.5)' },
  centreText: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 18, color: '#fff', textAlign: 'center', marginTop: 6, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  miniCard: { width: 44, borderRadius: 8, padding: 2, backgroundColor: '#FFFDF5' },
  seat: { position: 'absolute', width: SEAT, alignItems: 'center' },
  backCard: { position: 'absolute', left: -2, top: -4, zIndex: 3, transform: [{ rotate: '-14deg' }] },
  chair: { padding: 3, borderRadius: 30, backgroundColor: 'rgba(20,10,5,0.55)', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  seatRing: { padding: 2.5, borderRadius: 26 },
  namePlate: { marginTop: -6, paddingHorizontal: 7, paddingVertical: 1, borderRadius: 8, borderWidth: 1, maxWidth: SEAT + 12 },
  seatName: { fontFamily: fonts.semibold, fontSize: 10.5, lineHeight: 14, color: '#fff', textAlign: 'center' },
  badge: { position: 'absolute', right: 2, top: -2, minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: '#fff' },
  placeBadge: { backgroundColor: '#FDE68A', borderColor: '#B45309' },
  placeText: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#3B1D00' },
  cardFrame: { borderRadius: radius.md + 3, padding: 3, backgroundColor: '#FFFDF5', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 5 },
  cardSelected: { backgroundColor: '#FDE68A', padding: 3.5 },
  face: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', alignSelf: 'stretch' },
  faceName: { position: 'absolute', bottom: 5, left: 4, right: 4, textAlign: 'center', fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#fff' },
  cornerTL: { position: 'absolute', left: 6, top: 6 },
  cornerBR: { position: 'absolute', right: 6, bottom: 6, transform: [{ rotate: '180deg' }] },
  fan: { height: 92, width: 200, alignItems: 'center', justifyContent: 'center' },
  fanCard: { position: 'absolute', width: 56 },
  popBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md },
  popEdge: { borderRadius: 26, padding: 2, shadowColor: '#F5B700', shadowOpacity: 0.5, shadowRadius: 18, elevation: 14 },
  popCard: { borderRadius: 24, padding: spacing.md, gap: spacing.sm, overflow: 'hidden', alignItems: 'center' },
  popHalo: { position: 'absolute', left: -8, top: -8, width: 64, height: 64, borderRadius: 32, backgroundColor: '#FDE68A' },
  popBadge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFF7D6' },
  popTitle: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: '#FDE68A', letterSpacing: 1 },
  popSecs: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.4)', borderWidth: 2, borderColor: '#FDE68A' },
  popSecsText: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 21, color: '#fff' },
  popLine: { alignSelf: 'stretch', height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(253,230,138,0.5)', marginVertical: 2 },
  peekBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.lg },
  showBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, height: 68, borderRadius: 34, borderWidth: 2.5, overflow: 'hidden' },
  placedBtn: { marginTop: spacing.lg, borderColor: '#FFF1A8' },
  showRing: { position: 'absolute', left: 0, right: 0, top: 0, height: 68, borderRadius: 34, borderWidth: 3, borderColor: '#FACC15' },
  showIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  showTextOn: { textShadowColor: 'rgba(124,45,18,0.6)', textShadowRadius: 4, textShadowOffset: { width: 0, height: 2 }, letterSpacing: 3 },
  showText: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, letterSpacing: 3 },
});
