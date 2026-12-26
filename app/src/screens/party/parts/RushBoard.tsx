import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { Row, T } from '@/components/ui';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import type { PartyState } from '@/services/partyService';
import { playGameSound, withTap } from '@/services/sounds';
import { rushCanPlay, rushIsWild, rushSorted } from '@/game/engine/rush';
import { CARD_RATIO, RushBack, RushCard, RushWheel } from './RushCards';
import { rushDeck } from './rushDecks';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { Chances } from './BoardBits';

const COLOR_KEYS = ['red', 'yellow', 'green', 'blue'] as const;
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/**
 * Colour Rush live (our own colour-matching card game): the others round the top with their card
 * counts, the table in the middle (draw pile, the face-up card popping in, the colour to match, the
 * direction ring, any +2 / +4 waiting), and my hand fanned at the bottom — cards I can play stand up
 * and glow. A wild asks for a colour; with two cards left, tap "Last card!" before playing one.
 */
export function RushBoard({
  state,
  seconds,
  busy,
  onPlay,
  onDraw,
  onPass,
}: {
  state: PartyState;
  seconds: number;
  busy: boolean;
  onPlay: (index: number, color: number | null, last: boolean) => Promise<boolean>;
  onDraw: () => void;
  onPass: () => void;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const deckNo = Number(g.options?.look ?? 0) || 0;
  const deck = rushDeck(deckNo);
  const order: string[] = s.order ?? [];
  const counts = s.counts ?? {};
  const hand = state.me.hand ?? [];
  const isMyTurn = s.turn === me && g.status === 'playing';
  const phase = g.phase;
  const top = Number(s.top ?? 0);
  const color = Number(s.color ?? 0);
  const pending = Number(s.pending ?? 0);
  const outOf = (uid: string) => !state.players.find((p) => p.userId === uid)?.active;
  const nameOf = (uid?: string) => (uid === me ? t('party.you') : state.players.find((p) => p.userId === uid)?.name ?? '');
  const table = { top, color, pending, pendingKind: s.pendingKind ?? null, stack: s.stack !== false };

  // ---------- my moves
  const [sending, setSending] = useState(false);
  const [armed, setArmed] = useState(false);
  const [wildIdx, setWildIdx] = useState<number | null>(null);
  useEffect(() => {
    setArmed(false);
    setSending(false);
  }, [s.turn, g.turnNo]);
  const canAct = isMyTurn && !sending && !busy;
  const playable = (idx: number) => canAct && (phase !== 'drawn' || idx === s.drawnIdx) && rushCanPlay(table, hand[idx]);
  const play = async (idx: number, col: number | null) => {
    setSending(true);
    const ok = await onPlay(idx, col, armed && hand.length === 2);
    if (!ok) setSending(false);
  };
  const tapCard = (idx: number) => {
    if (!playable(idx)) return;
    if (rushIsWild(hand[idx])) setWildIdx(idx);
    else play(idx, null);
  };

  // ---------- what just happened: sounds + the card popping onto the pile
  const last = s.last;
  const pop = useRef(new Animated.Value(1)).current;
  const from = useRef(new Animated.Value(0)).current;
  const seen = useRef(last?.at);
  const [shout, setShout] = useState<{ name: string; at: number } | null>(null);
  useEffect(() => {
    if (!last || last.at === seen.current) return;
    seen.current = last.at;
    if (last.action === 'play') {
      playGameSound(last.card !== undefined && last.card >= 64 ? 'lucky' : 'pick');
      from.setValue(last.userId === me ? 1 : -1);
      pop.setValue(0);
      Animated.parallel([
        Animated.spring(pop, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
        Animated.timing(from, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
      if (last.penalty) playGameSound('wrong');
      else if (counts[last.userId] === 1) {
        playGameSound('show');
        setShout({ name: nameOf(last.userId), at: last.at });
      }
    } else if (last.action === 'draw') playGameSound('deal');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last?.at]);
  useEffect(() => {
    if (!shout) return;
    const id = setTimeout(() => setShout(null), 2600);
    return () => clearTimeout(id);
  }, [shout]);
  // ---------- a card I drew: shown big above first, then it goes into my hand
  const prevHand = useRef<number[]>(hand);
  const [drewShow, setDrewShow] = useState<{ cards: number[]; fits: boolean; at: number } | null>(null);
  const drewAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const before = prevHand.current;
    prevHand.current = hand;
    if (hand.length <= before.length || !last || last.action !== 'draw' || last.userId !== me) return;
    const got = hand.slice(before.length);
    const fits = got.length === 1 && phase === 'drawn';
    setDrewShow({ cards: got, fits, at: Date.now() });
    drewAnim.setValue(0);
    if (fits) {
      Animated.spring(drewAnim, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }).start();
      return;
    }
    Animated.sequence([
      Animated.spring(drewAnim, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }),
      Animated.delay(1100),
      Animated.timing(drewAnim, { toValue: 2, duration: 380, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
    ]).start(() => setDrewShow(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hand.length]);
  // A drawn card that fits waits for Play / Keep; once the turn moves on (played, kept, time up) it goes.
  useEffect(() => {
    if (drewShow?.fits && phase !== 'drawn') setDrewShow(null);
  }, [phase, drewShow?.fits]);
  const decideDrawn = (play: boolean) => {
    if (!canAct) return;
    Animated.timing(drewAnim, { toValue: 2, duration: 320, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setDrewShow(null));
    if (play && s.drawnIdx != null) tapCard(s.drawnIdx);
    else {
      setSending(true);
      onPass();
    }
  };
  // "Last card!" announcement: pops and pulses for everyone
  const shoutAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!shout) return;
    shoutAnim.setValue(0);
    Animated.spring(shoutAnim, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }).start();
  }, [shout, shoutAnim]);
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const status = useMemo(() => {
    if (!last) return t('party.rush.start');
    const name = nameOf(last.userId);
    if (last.action === 'draw') return t('party.rush.drew', { name, count: last.n ?? 1 });
    if (last.penalty) return t('party.rush.penalty', { name });
    if (last.card !== undefined && last.card >= 64) return t('party.rush.chose', { name, color: t(`party.rush.colors.${COLOR_KEYS[last.color ?? 0]}`) });
    return t('party.rush.played', { name });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last?.at]);

  // Others in play order after me.
  const myAt = order.indexOf(me);
  const others = (myAt >= 0 ? [...order.slice(myAt + 1), ...order.slice(0, myAt)] : order).filter((u) => u !== me);
  const seatW = Math.min(96, (width - spacing.lg * 2 - 8 * Math.min(3, others.length)) / Math.min(4, Math.max(1, others.length)));
  const tableW = width - spacing.lg * 2;
  const cardW = Math.min(74, tableW * 0.2);
  const handW = Math.min(70, (width - 40) / 5.2);
  const sorted = rushSorted(hand);
  const overlap = sorted.length > 1 ? Math.max(-handW * 0.55, Math.min(4, (width - spacing.lg * 2 - handW * sorted.length) / (sorted.length - 1))) : 0;

  return (
    <View>
      {g.rounds > 1 ? (
        <View style={styles.seriesPill}>
          <T variant="smallBold" color="#FDE68A" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            🏆 {t('party.board.gameOf', { n: g.roundNo, total: g.rounds })}
          </T>
        </View>
      ) : null}

      {/* The others */}
      <View style={styles.seats}>
        {others.map((uid) => {
          const p = state.players.find((x) => x.userId === uid);
          if (!p) return null;
          const n = counts[uid] ?? 0;
          const turn = s.turn === uid;
          return (
            <View key={uid} style={[styles.seat, { width: seatW }, outOf(uid) && { opacity: 0.4 }]}>
              <View style={[styles.seatRing, turn && { borderColor: '#FDE047', shadowColor: '#FDE047', shadowOpacity: 0.9, shadowRadius: 8, elevation: 6 }]}>
                <Avatar avatarKey={p.avatarKey} size={40} />
                {turn ? (
                  <View style={styles.seatSecs}>
                    <T style={styles.seatSecsText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {seconds}
                    </T>
                  </View>
                ) : null}
              </View>
              <T variant="smallBold" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} style={{ marginTop: 3 }}>
                {firstName(p.name)}
              </T>
              <View style={styles.miniFan}>
                {Array.from({ length: Math.min(n, 5) }, (_, i) => (
                  <View key={i} style={{ marginLeft: i ? -11 : 0, transform: [{ rotate: `${(i - Math.min(n, 5) / 2) * 6}deg` }] }}>
                    <RushBack w={16} deck={deckNo} />
                  </View>
                ))}
                <View style={[styles.countBadge, n === 1 && { backgroundColor: '#DC2626' }]}>
                  <T style={styles.countText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {n}
                  </T>
                </View>
              </View>
              <Row gap={4} style={{ marginTop: 2, alignItems: 'center' }}>
                <Chances misses={s.misses?.[uid] ?? 0} />
                {g.rounds > 1 ? (
                  <T variant="smallBold" color="#FDE68A" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    🏆{s.wins?.[uid] ?? 0}
                  </T>
                ) : null}
              </Row>
            </View>
          );
        })}
      </View>

      {/* The table */}
      <LinearGradient colors={[deck.felt[0], deck.felt[1]]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={[styles.table, { borderColor: deck.edge }, deck.ultra != null && { borderWidth: 0 }]}>
        {deck.ultra != null ? <Image resizeMethod="scale" fadeDuration={0} source={ULTRA_ART[deck.ultra].rushFelt} style={styles.feltPic} resizeMode="stretch" /> : null}
        {/* Direction ring */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.dirRing,
            { borderColor: deck.ultra != null ? 'transparent' : `${deck.edge}55`, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: (s.dir ?? 1) >= 0 ? ['0deg', '360deg'] : ['360deg', '0deg'] }) }] },
          ]}
        >
          {[0, 90, 180, 270].map((a) => (
            <View key={a} style={[styles.dirArrow, { transform: [{ rotate: `${a}deg` }, { translateY: -88 }, { rotate: (s.dir ?? 1) >= 0 ? '90deg' : '-90deg' }] }]}>
              <Ionicons name="caret-up" size={16} color={deck.edge} />
            </View>
          ))}
        </Animated.View>
        <Row gap={spacing.lg} style={{ alignItems: 'center', justifyContent: 'center' }}>
          {/* Draw pile */}
          <Pressable
            onPress={withTap(() => {
              if (!canAct || phase !== 'play') return;
              setSending(true);
              onDraw();
            })}
            disabled={!canAct || phase !== 'play'}
            accessibilityLabel={t('party.rush.draw')}
          >
            <View>
              <View style={{ position: 'absolute', left: 4, top: 4 }}>
                <RushBack w={cardW} deck={deckNo} />
              </View>
              <View style={{ position: 'absolute', left: 2, top: 2 }}>
                <RushBack w={cardW} deck={deckNo} />
              </View>
              <RushBack w={cardW} deck={deckNo} />
              {canAct && phase === 'play' ? <View style={[styles.pileGlow, { borderRadius: cardW * 0.13 }]} /> : null}
            </View>
          </Pressable>
          {/* Face-up card */}
          <View style={{ width: cardW, height: cardW * CARD_RATIO }}>
            <Animated.View
              style={{
                transform: [
                  { translateY: from.interpolate({ inputRange: [-1, 0, 1], outputRange: [-160, 0, 220] }) },
                  { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [1.35, 1] }) },
                  { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', `${((last?.at ?? 0) * 7) % 10 - 5}deg`] }) },
                ],
              }}
            >
              <RushCard card={top} w={cardW} deck={deckNo} chosenColor={top >= 64 ? color : undefined} />
            </Animated.View>
          </View>
        </Row>
        {/* The colour to match, and any draw waiting */}
        <Row gap={8} style={{ marginTop: spacing.md, justifyContent: 'center', alignItems: 'center' }}>
          <View style={[styles.colorPill, { backgroundColor: deck.suits[color] }]}>
            <T variant="smallBold" color="#FFFFFF" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t(`party.rush.colors.${COLOR_KEYS[color]}`)}
            </T>
          </View>
          {pending > 0 ? (
            <View style={styles.pendingPill}>
              <T variant="smallBold" color="#FFFFFF" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                +{pending} {t('party.rush.waiting')}
              </T>
            </View>
          ) : null}
        </Row>
        {shout ? (
          <View pointerEvents="none" style={styles.shout}>
            <Animated.View style={[styles.shoutRing, { opacity: shoutAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }), transform: [{ scale: shoutAnim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.2] }) }] }]} />
            <Animated.View style={{ transform: [{ scale: shoutAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { rotate: shoutAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['-8deg', '4deg', '0deg'] }) }] }}>
              <LinearGradient colors={['#FFF1A8', '#F5B700', '#B45309']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.shoutInner}>
                <T style={{ fontSize: 30, lineHeight: 36 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  📣
                </T>
                <View style={{ flexShrink: 1 }}>
                  <T style={styles.shoutBig} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                    {t('party.rush.lastCard').toUpperCase()}
                  </T>
                  <T style={styles.shoutText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE} numberOfLines={1}>
                    {t('party.rush.oneLeft', { name: shout.name })}
                  </T>
                </View>
              </LinearGradient>
            </Animated.View>
          </View>
        ) : null}
      </LinearGradient>

      <View style={styles.statusRow}>
        <T variant="smallBold" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {isMyTurn
            ? phase === 'drawn'
              ? t('party.rush.drawnPlayable')
              : pending > 0
                ? t('party.rush.mustDraw', { count: pending })
                : t('party.rush.yourTurn', { seconds })
            : s.turn
              ? t('party.board.theirTurn', { name: firstName(nameOf(s.turn)) }) + ` · ${seconds}s`
              : status}
        </T>
        {!isMyTurn ? (
          <T variant="tiny" color="rgba(255,255,255,0.75)" numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {status}
          </T>
        ) : null}
      </View>

      {/* My actions */}
      {isMyTurn ? (
        <Row gap={spacing.sm} style={{ justifyContent: 'center', marginBottom: spacing.sm }}>
          {phase === 'drawn' && drewShow?.fits ? null : phase === 'drawn' ? (
            <ActionPill icon="hand-left" label={t('party.rush.keep')} colors={['#475569', '#1E293B']} onPress={() => (canAct ? (setSending(true), onPass()) : undefined)} />
          ) : (
            <ActionPill
              icon="layers"
              label={pending > 0 ? t('party.rush.drawN', { count: pending }) : t('party.rush.draw')}
              colors={pending > 0 ? ['#EF4444', '#991B1B'] : [deck.back[0], deck.back[1]]}
              onPress={() => (canAct ? (setSending(true), onDraw()) : undefined)}
            />
          )}
          {hand.length === 2 ? (
            <ActionPill
              icon="megaphone"
              label={t('party.rush.lastCard')}
              colors={armed ? ['#FFF1A8', '#F5B700'] : ['#7C2D12', '#431407']}
              dark={armed}
              onPress={() => {
                if (!armed) playGameSound('show');
                setArmed((a) => !a);
              }}
            />
          ) : null}
        </Row>
      ) : null}

      {/* My hand */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 4, paddingTop: 16, alignItems: 'flex-end', minWidth: width - spacing.lg * 2, justifyContent: 'center' }}>
        {sorted.map(({ card, index }, i) => {
          const can = playable(index);
          return (
            <Pressable key={`${index}-${card}`} onPress={() => tapCard(index)} style={{ marginLeft: i ? overlap : 0, transform: [{ translateY: can ? -14 : 0 }], zIndex: i }}>
              <View style={can ? styles.cardGlow : undefined}>
                <RushCard card={card} w={handW} deck={deckNo} dim={isMyTurn && phase !== 'drawn' && !can} />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <T variant="tiny" color="rgba(255,255,255,0.7)" style={{ textAlign: 'center', marginTop: 6 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
        {t('party.rush.cardsInHand', { count: hand.length })}
      </T>

      {/* The card(s) I drew: big above, then down into my hand */}
      {drewShow ? (
        <View pointerEvents={drewShow.fits ? 'box-none' : 'none'} style={[styles.drewWrap, drewShow.fits && styles.drewDim]}>
          <Animated.View
            style={{
              alignItems: 'center',
              opacity: drewAnim.interpolate({ inputRange: [0, 0.4, 1, 1.7, 2], outputRange: [0, 1, 1, drewShow.fits ? 0 : 0.8, 0] }),
              transform: [
                { translateY: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: [-60, 0, 260] }) },
                { scale: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: [0.5, 1, 0.45] }) },
                { perspective: 700 },
                { rotateY: drewAnim.interpolate({ inputRange: [0, 1, 2], outputRange: ['180deg', '0deg', '0deg'] }) },
              ],
            }}
          >
            <T style={styles.drewTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {drewShow.cards.length > 1 ? t('party.rush.youDrewN', { count: drewShow.cards.length }) : t('party.rush.youDrew')}
            </T>
            <View style={{ flexDirection: 'row' }}>
              {drewShow.cards.slice(0, 6).map((c, i) => (
                <View key={i} style={{ marginLeft: i ? -handW * 0.55 : 0, transform: [{ rotate: `${(i - (Math.min(6, drewShow.cards.length) - 1) / 2) * 7}deg` }] }}>
                  <RushCard card={c} w={handW * 1.5} deck={deckNo} />
                </View>
              ))}
            </View>
            {drewShow.cards.length === 1 ? (
              <View style={[styles.drewTag, { backgroundColor: drewShow.fits ? '#16A34A' : '#475569' }]}>
                <T style={styles.drewTagText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {drewShow.fits ? t('party.rush.drewFits') : t('party.rush.drewNoFit')}
                </T>
              </View>
            ) : null}
            {drewShow.fits ? (
              <Row gap={spacing.sm} style={{ marginTop: 12 }}>
                <ActionPill icon="arrow-up-circle" label={t('party.rush.playIt')} colors={['#22C55E', '#15803D']} onPress={() => decideDrawn(true)} />
                <ActionPill icon="hand-left" label={t('party.rush.keepIt')} colors={['#475569', '#1E293B']} onPress={() => decideDrawn(false)} />
              </Row>
            ) : null}
          </Animated.View>
        </View>
      ) : null}

      {/* Wild: pick the colour */}
      <Modal visible={wildIdx !== null} transparent animationType="fade" onRequestClose={() => setWildIdx(null)} statusBarTranslucent>
        <Pressable style={styles.back} onPress={() => setWildIdx(null)}>
          <Pressable style={[styles.picker, { borderColor: deck.edge }]} onPress={() => undefined}>
            <LinearGradient colors={[deck.back[0], deck.back[1]]} style={styles.pickerInner}>
              <RushWheel size={54} suits={deck.suits} />
              <T style={styles.pickTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.rush.pickColour')}
              </T>
              <View style={styles.pickGrid}>
                {deck.suits.map((c, i) => (
                  <Pressable
                    key={i}
                    onPress={withTap(() => {
                      const idx = wildIdx;
                      setWildIdx(null);
                      if (idx !== null) play(idx, i);
                    })}
                    style={({ pressed }) => [styles.pickBtn, { backgroundColor: c }, pressed && { transform: [{ scale: 0.95 }] }]}
                  >
                    <T variant="bodyMedium" color="#FFFFFF" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {t(`party.rush.colors.${COLOR_KEYS[i]}`)}
                    </T>
                  </Pressable>
                ))}
              </View>
            </LinearGradient>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function ActionPill({ icon, label, colors, onPress, dark }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; colors: string[]; onPress: () => void; dark?: boolean }) {
  return (
    <Pressable onPress={withTap(onPress)} style={({ pressed }) => [pressed && { transform: [{ scale: 0.96 }] }]}>
      <LinearGradient colors={colors as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.action}>
        <Ionicons name={icon} size={16} color={dark ? '#3B1D00' : '#FFFFFF'} />
        <T variant="smallBold" color={dark ? '#3B1D00' : '#FFFFFF'} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {label}
        </T>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  seriesPill: { alignSelf: 'center', marginBottom: spacing.sm, paddingHorizontal: 12, height: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
  seats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: spacing.sm },
  seat: { alignItems: 'center', paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.25)' },
  seatRing: { borderRadius: 24, borderWidth: 2.5, borderColor: 'rgba(255,255,255,0.5)', padding: 1 },
  seatSecs: { position: 'absolute', right: -8, top: -6, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: '#fff' },
  seatSecsText: { color: '#fff', fontFamily: fonts.bold, fontSize: 10, lineHeight: 13 },
  miniFan: { flexDirection: 'row', alignItems: 'center', marginTop: 3, height: 26 },
  countBadge: { marginLeft: 4, minWidth: 20, height: 18, borderRadius: 9, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  countText: { color: '#fff', fontFamily: fonts.bold, fontSize: 11, lineHeight: 14 },
  feltPic: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%' },
  table: { borderRadius: 26, borderWidth: 2, paddingVertical: spacing.lg, alignItems: 'center', overflow: 'hidden', minHeight: 200, justifyContent: 'center' },
  dirRing: { position: 'absolute', width: 176, height: 176, borderRadius: 88, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  dirArrow: { position: 'absolute' },
  pileGlow: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderWidth: 3, borderColor: '#FDE047' },
  colorPill: { paddingHorizontal: 12, height: 24, borderRadius: 12, justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.85)' },
  pendingPill: { paddingHorizontal: 10, height: 24, borderRadius: 12, justifyContent: 'center', backgroundColor: '#DC2626' },
  shout: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  shoutRing: { position: 'absolute', width: 160, height: 160, borderRadius: 80, borderWidth: 4, borderColor: '#FDE68A' },
  shoutInner: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 22, borderWidth: 2, borderColor: '#FFF7D6' },
  shoutBig: { fontFamily: fonts.display, fontSize: 20, lineHeight: 25, color: '#3B1D00', letterSpacing: 1 },
  shoutText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#4A2500' },
  drewDim: { backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 20 },
  drewWrap: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', zIndex: 30 },
  drewTitle: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#FDE68A', marginBottom: 8, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 6 },
  drewTag: { marginTop: 10, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 999 },
  drewTagText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff' },
  statusRow: { alignItems: 'center', justifyContent: 'center', minHeight: 40, marginTop: 8 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, height: 40, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  cardGlow: { shadowColor: '#FDE047', shadowOpacity: 0.95, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 8, borderRadius: 10 },
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  picker: { width: '100%', maxWidth: 340, borderRadius: 24, borderWidth: 2, overflow: 'hidden' },
  pickerInner: { padding: spacing.lg, alignItems: 'center', gap: spacing.md },
  pickTitle: { fontFamily: fonts.bold, fontSize: 18, color: '#FFFFFF' },
  pickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  pickBtn: { width: 130, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.8)' },
});
