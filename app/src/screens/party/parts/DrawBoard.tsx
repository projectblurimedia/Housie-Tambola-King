import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Modal, PanResponder, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import type { PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

/** A stroke: colour, width (in 1000ths of the canvas) and points x, y, x, y … (0–1000). */
type Stroke = { id: string; c: string; w: number; p: number[] };
export type DrawFeedItem = { key: number; kind: 'guess' | 'guessed' | 'close' | 'nearly'; userId?: string; text: string; points?: number };

const COLORS = ['#111827', '#FFFFFF', '#9CA3AF', '#EF4444', '#F97316', '#FACC15', '#22C55E', '#14B8A6', '#3B82F6', '#6366F1', '#A855F7', '#EC4899', '#92400E', '#F5D0A9'];
const SIZES = [6, 14, 28];
const UNIT = 1000;

const pathOf = (s: Stroke, k: number) => {
  if (s.p.length < 2) return '';
  let d = `M${(s.p[0] * k).toFixed(1)} ${(s.p[1] * k).toFixed(1)}`;
  if (s.p.length === 2) d += `l0.1 0.1`;
  for (let i = 2; i < s.p.length; i += 2) d += `L${(s.p[i] * k).toFixed(1)} ${(s.p[i + 1] * k).toFixed(1)}`;
  return d;
};

/**
 * Draw & Guess (owner, 2026-12-03, like Scribble / Gartic): each turn one player picks a word and
 * draws it on the white canvas (colours, 3 brushes, eraser, undo, clear); the strokes stream live
 * to the others on "draw:<game>". The others see the word as blanks (hint letters appear over time)
 * and type guesses: the first right guess gets the most points. The word is never on their phones
 * until they guess it or the turn ends.
 */
export function DrawBoard({
  state,
  seconds,
  feed,
  onChoose,
  onGuess,
}: {
  state: PartyState;
  seconds: number;
  feed: DrawFeedItem[];
  onChoose: (index: number) => void;
  onGuess: (text: string) => void;
}) {
  const { t } = useTranslation();
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const drawer = s.drawer;
  const iDraw = drawer === me;
  const players = useMemo(() => state.players.filter((p) => p.active).sort((a, b) => a.seat - b.seat), [state.players]);
  const nameOf = (id?: string) => (id === me ? t('party.you') : players.find((p) => p.userId === id)?.name.split(' ')[0] ?? '');
  const role = state.me.role ?? '';
  const choices = role.startsWith('choose:') ? role.slice(7).split('|') : [];
  const myWord = !role.startsWith('choose:') && role ? role : null;
  const guessed = s.guessed ?? [];
  const iGuessed = guessed.includes(me);
  const turnKey = `${g.id}:${s.turn ?? 0}`;

  // ------------------------------------------------------------ strokes + live channel
  const strokes = useRef<Stroke[]>([]);
  const [, setVersion] = useState(0);
  const redraw = useRef(false);
  const bump = () => {
    if (redraw.current) return;
    redraw.current = true;
    requestAnimationFrame(() => {
      redraw.current = false;
      setVersion((v) => v + 1);
    });
  };
  const channel = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const live = useRef({ iDraw, turnKey });
  live.current = { iDraw, turnKey };
  useEffect(() => {
    strokes.current = [];
    bump();
    // Joining mid-turn: ask the drawer for what is on the canvas.
    const id = setTimeout(() => channel.current?.send({ type: 'broadcast', event: 'need', payload: {} }), 600);
    return () => clearTimeout(id);
  }, [turnKey]);
  useEffect(() => {
    const ch = supabase.channel(`draw:${g.id}`, { config: { private: true, broadcast: { self: false } } });
    ch.on('broadcast', { event: 'seg' }, ({ payload }) => {
      const p = payload as Stroke & { k: string };
      if (p.k !== live.current.turnKey || live.current.iDraw) return;
      const st = strokes.current.find((x) => x.id === p.id);
      if (st) st.p.push(...p.p);
      else strokes.current.push({ id: p.id, c: p.c, w: p.w, p: [...p.p] });
      bump();
    });
    ch.on('broadcast', { event: 'undo' }, ({ payload }) => {
      const p = payload as { id: string; k: string };
      if (p.k !== live.current.turnKey || live.current.iDraw) return;
      strokes.current = strokes.current.filter((x) => x.id !== p.id);
      bump();
    });
    ch.on('broadcast', { event: 'clear' }, ({ payload }) => {
      if ((payload as { k: string }).k !== live.current.turnKey || live.current.iDraw) return;
      strokes.current = [];
      bump();
    });
    ch.on('broadcast', { event: 'sync' }, ({ payload }) => {
      const p = payload as { k: string; strokes: Stroke[] };
      if (p.k !== live.current.turnKey || live.current.iDraw) return;
      strokes.current = p.strokes ?? [];
      bump();
    });
    ch.on('broadcast', { event: 'need' }, () => {
      if (!live.current.iDraw) return;
      ch.send({ type: 'broadcast', event: 'sync', payload: { k: live.current.turnKey, strokes: strokes.current } });
    });
    (async () => {
      await supabase.realtime.setAuth();
      ch.subscribe();
    })();
    channel.current = ch;
    return () => {
      channel.current = null;
      supabase.removeChannel(ch);
    };
  }, [g.id]);

  // ------------------------------------------------------------ drawing (drawer)
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const [eraser, setEraser] = useState(false);
  const tool = useRef({ color, size, eraser });
  tool.current = { color, size, eraser };
  const canvas = useRef<React.ComponentRef<typeof View>>(null);
  const box = useRef({ x: 0, y: 0, w: 1, h: 1 });
  const measure = () => canvas.current?.measure((_x: number, _y: number, w: number, h: number, px: number, py: number) => (box.current = { x: px, y: py, w, h }));
  const current = useRef<Stroke | null>(null);
  const pending = useRef<number[]>([]);
  const sendTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const flush = () => {
    const st = current.current;
    if (!st || !pending.current.length) return;
    channel.current?.send({ type: 'broadcast', event: 'seg', payload: { k: live.current.turnKey, id: st.id, c: st.c, w: st.w, p: pending.current } });
    pending.current = [];
  };
  const canDraw = iDraw && g.phase === 'draw';
  const pt = (pageX: number, pageY: number) => {
    const b = box.current;
    return [Math.round(Math.min(UNIT, Math.max(0, ((pageX - b.x) / b.w) * UNIT))), Math.round(Math.min(UNIT, Math.max(0, ((pageY - b.y) / b.h) * UNIT)))];
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => canDrawRef.current,
        onMoveShouldSetPanResponder: () => canDrawRef.current,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          measure();
          const [x, y] = pt(e.nativeEvent.pageX, e.nativeEvent.pageY);
          const tl = tool.current;
          const st: Stroke = { id: `${Date.now()}${Math.random().toString(36).slice(2, 6)}`, c: tl.eraser ? '#FFFFFF' : tl.color, w: tl.eraser ? 40 : tl.size, p: [x, y] };
          current.current = st;
          strokes.current.push(st);
          pending.current = [x, y];
          bump();
          sendTimer.current = setInterval(flush, 60);
        },
        onPanResponderMove: (e) => {
          const st = current.current;
          if (!st) return;
          const [x, y] = pt(e.nativeEvent.pageX, e.nativeEvent.pageY);
          const lx = st.p[st.p.length - 2];
          const ly = st.p[st.p.length - 1];
          if (Math.abs(x - lx) + Math.abs(y - ly) < 4) return;
          st.p.push(x, y);
          pending.current.push(x, y);
          bump();
        },
        onPanResponderRelease: () => end(),
        onPanResponderTerminate: () => end(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const canDrawRef = useRef(canDraw);
  canDrawRef.current = canDraw;
  function end() {
    if (sendTimer.current) clearInterval(sendTimer.current);
    sendTimer.current = null;
    flush();
    current.current = null;
  }
  const undo = () => {
    const last = strokes.current.pop();
    if (!last) return;
    channel.current?.send({ type: 'broadcast', event: 'undo', payload: { k: turnKey, id: last.id } });
    bump();
  };
  const clear = () => {
    strokes.current = [];
    channel.current?.send({ type: 'broadcast', event: 'clear', payload: { k: turnKey } });
    bump();
  };

  // ------------------------------------------------------------ sounds (Draw & Guess has its own)
  const heard = useRef('');
  useEffect(() => {
    const key = `${turnKey}:${g.phase}`;
    if (heard.current === key) return;
    heard.current = key;
    if (g.phase === 'choose') playGameSound('drawTurn');
    if (g.phase === 'reveal') playGameSound('drawReveal');
  }, [turnKey, g.phase]);

  // ------------------------------------------------------------ guessing
  const [text, setText] = useState('');
  const send = () => {
    const v = text.trim();
    if (!v) return;
    setText('');
    onGuess(v);
  };
  const feedRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    setTimeout(() => feedRef.current?.scrollToEnd({ animated: true }), 50);
  }, [feed.length]);
  const [kbOpen, setKbOpen] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKbOpen(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKbOpen(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  // ------------------------------------------------------------ the word
  const shownWord = g.phase === 'reveal' ? (s.word ?? '') : iDraw || iGuessed ? (myWord ?? s.mask ?? '') : (s.mask ?? '');
  const wordLen = (s.mask ?? '').replace(/ /g, '').length;
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }).start();
  }, [shownWord, pop]);

  // The canvas is as big as the space left (so the guess box always shows, also with the keyboard up).
  const [area, setArea] = useState({ w: 0, h: 0 });
  const side = Math.max(0, Math.floor(Math.min(area.w, area.h)));
  const k = side / UNIT;
  const ranked = [...players].sort((a, b) => b.score - a.score);
  const guessing = !iDraw && g.phase === 'draw' && !iGuessed;

  return (
    <View style={{ flex: 1 }}>
      {/* Top: round · the word · timer */}
      <View style={styles.top}>
        <View style={styles.roundPill}>
          <T style={styles.roundText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {t('party.roundOf', { n: g.roundNo, total: g.rounds })}
          </T>
        </View>
        <Animated.View style={[styles.wordWrap, { transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
          {g.phase === 'choose' ? (
            <T style={styles.choosing} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {iDraw ? t('party.draw.pickWord') : t('party.draw.choosing', { name: nameOf(drawer) })}
            </T>
          ) : (
            <View style={{ alignItems: 'center' }}>
              <View style={styles.letters}>
                {shownWord.split('').map((ch, i) =>
                  ch === ' ' ? (
                    <View key={i} style={{ width: 10 }} />
                  ) : (
                    <View key={i} style={[styles.letterBox, ch !== '_' && styles.letterOn, (iGuessed || g.phase === 'reveal') && ch !== '_' && styles.letterWin]}>
                      <T style={styles.letter} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                        {ch === '_' ? '' : ch.toUpperCase()}
                      </T>
                    </View>
                  ),
                )}
              </View>
              {!iDraw && !iGuessed && g.phase === 'draw' ? (
                <T style={styles.wordLen} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.letters', { count: wordLen })}
                </T>
              ) : null}
            </View>
          )}
        </Animated.View>
        <View style={[styles.timer, seconds <= 10 && g.phase !== 'reveal' && { backgroundColor: '#DC2626' }]}>
          <Ionicons name="alarm" size={13} color="#fff" />
          <T style={styles.timerText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {seconds}
          </T>
        </View>
      </View>

      {/* The canvas, as big as fits */}
      <View style={styles.canvasArea} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {side > 0 ? (
          <View ref={canvas} collapsable={false} style={[styles.canvas, { width: side, height: side }]} onLayout={measure} {...pan.panHandlers}>
            <Svg width={side} height={side} pointerEvents="none">
              <Rect x={0} y={0} width={side} height={side} fill="#FFFFFF" />
              {strokes.current.map((st) => (
                <Path key={st.id} d={pathOf(st, k)} stroke={st.c} strokeWidth={Math.max(1.5, st.w * k)} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              ))}
            </Svg>
            {g.phase === 'choose' && !iDraw ? (
              <View style={styles.canvasNote} pointerEvents="none">
                <T style={{ fontSize: 42, lineHeight: 50 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  🤔
                </T>
                <T style={styles.canvasNoteText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.choosing', { name: nameOf(drawer) })}
                </T>
              </View>
            ) : null}
            {g.phase === 'reveal' ? (
              <View style={styles.reveal} pointerEvents="none">
                <T style={styles.revealLabel} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.wordWas')}
                </T>
                <T style={styles.revealWord} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {(s.word ?? '').toUpperCase()}
                </T>
                <T style={styles.revealSub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.guessedCount', { count: guessed.length })}
                </T>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Drawer's tools */}
      {iDraw && g.phase === 'draw' ? (
        <View style={styles.tools}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 2 }}>
            {COLORS.map((c) => (
              <Pressable key={c} onPress={() => { setColor(c); setEraser(false); }} style={[styles.swatch, { backgroundColor: c }, color === c && !eraser && styles.swatchOn]} />
            ))}
          </ScrollView>
          <View style={styles.toolRow}>
            {SIZES.map((sz) => (
              <Pressable key={sz} onPress={() => { setSize(sz); setEraser(false); }} style={[styles.toolBtn, size === sz && !eraser && styles.toolOn]}>
                <View style={{ width: sz / 1.6 + 4, height: sz / 1.6 + 4, borderRadius: 20, backgroundColor: color === '#FFFFFF' ? '#9CA3AF' : color }} />
              </Pressable>
            ))}
            <Pressable onPress={() => setEraser((e) => !e)} style={[styles.toolBtn, eraser && styles.toolOn]}>
              <Ionicons name="bandage" size={18} color="#fff" />
            </Pressable>
            <Pressable onPress={undo} style={styles.toolBtn}>
              <Ionicons name="arrow-undo" size={18} color="#fff" />
            </Pressable>
            <Pressable onPress={clear} style={[styles.toolBtn, { backgroundColor: 'rgba(220,38,38,0.8)' }]}>
              <Ionicons name="trash" size={18} color="#fff" />
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Players under the canvas (hidden while typing so the box stays in view) */}
      {kbOpen ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.playersRow} style={{ flexGrow: 0 }}>
          {ranked.map((p, i) => {
            const isDrawer = p.userId === drawer;
            const got = guessed.includes(p.userId);
            return (
              <View key={p.userId} style={[styles.pChip, isDrawer && styles.pDrawer, got && styles.pGot]}>
                <T style={styles.pRank} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  #{i + 1}
                </T>
                <View>
                  <Avatar avatarKey={p.avatarKey} size={26} />
                  {isDrawer ? <T style={styles.pBadge} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>✏️</T> : got ? <T style={styles.pBadge} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>✅</T> : null}
                </View>
                <View>
                  <T style={styles.pName} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {nameOf(p.userId)}
                  </T>
                  <T style={styles.pScore} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {p.score}
                    {s.points?.[p.userId] ? <T style={styles.pPlus}>{`  +${s.points[p.userId]}`}</T> : null}
                  </T>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* Guesses (everyone but the drawer) */}
      {iDraw && g.phase === 'draw' ? null : (
        <View style={styles.guessArea}>
          <ScrollView ref={feedRef} style={[styles.feed, { height: kbOpen ? 64 : 96 }]} contentContainerStyle={{ padding: 8, gap: 3 }}>
            {feed.slice(-40).map((f) => (
              <T
                key={f.key}
                style={[styles.feedLine, f.kind === 'guessed' && styles.feedGood, (f.kind === 'close' || f.kind === 'nearly') && styles.feedClose]}
                numberOfLines={2}
                maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
              >
                {f.kind === 'guessed'
                  ? t('party.draw.gotIt', { name: nameOf(f.userId), points: f.points ?? 0 })
                  : f.kind === 'close'
                    ? t('party.draw.close', { text: f.text })
                    : f.kind === 'nearly'
                      ? t('party.draw.nearly', { name: nameOf(f.userId) })
                      : `${nameOf(f.userId)}: ${f.text}`}
              </T>
            ))}
          </ScrollView>
          {guessing ? (
            <View style={styles.inputRow}>
              <TextInput
                value={text}
                onChangeText={setText}
                onSubmitEditing={send}
                placeholder={t('party.draw.typeGuess')}
                placeholderTextColor="rgba(255,255,255,0.5)"
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="send"
                blurOnSubmit={false}
                maxLength={40}
              />
              <Pressable onPress={send} style={styles.sendBtn}>
                <LinearGradient colors={['#F0ABFC', '#C026D3']} style={styles.sendFill}>
                  <Ionicons name="send" size={18} color="#fff" />
                </LinearGradient>
              </Pressable>
            </View>
          ) : iGuessed && g.phase === 'draw' ? (
            <View style={styles.gotBar}>
              <T style={styles.gotText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.draw.youGotIt', { points: s.points?.[me] ?? 0 })}
              </T>
            </View>
          ) : null}
        </View>
      )}

      {/* Choose a word (the drawer): cards in the game's colours */}
      <Modal visible={iDraw && g.phase === 'choose' && choices.length > 0} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.chooseBack}>
          <LinearGradient colors={['#2E0A57', '#6B21A8', '#A21CAF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chooseCard}>
            <View style={styles.chooseBadge}>
              <T style={{ fontSize: 30, lineHeight: 36 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                🎨
              </T>
            </View>
            <T style={styles.chooseTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.draw.pickWord')}
            </T>
            <View style={styles.chooseTimer}>
              <Ionicons name="alarm" size={13} color="#FDE68A" />
              <T style={styles.chooseSub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.draw.pickIn', { count: seconds })}
              </T>
            </View>
            {choices.map((w, i) => (
              <ChoiceCard
                key={w}
                word={w}
                index={i}
                letters={t('party.draw.letters', { count: w.replace(/ /g, '').length })}
                onPress={() => {
                  Keyboard.dismiss();
                  playGameSound('drawPick');
                  onChoose(i);
                }}
              />
            ))}
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
}

/** A word to pick: a glossy card that pops in one after another. */
function ChoiceCard({ word, index, letters, onPress }: { word: string; index: number; letters: string; onPress: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 320, delay: 120 + index * 90, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }).start();
  }, [v, index]);
  const tints: [string, string][] = [['#FDE68A', '#F59E0B'], ['#A7F3D0', '#10B981'], ['#BFDBFE', '#3B82F6'], ['#FBCFE8', '#EC4899'], ['#DDD6FE', '#8B5CF6']];
  return (
    <Animated.View style={{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.choice, pressed && { transform: [{ scale: 0.96 }] }]}>
        <LinearGradient colors={tints[index % tints.length]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.choiceInner}>
          <LinearGradient colors={['rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']} style={styles.choiceGloss} />
          <View style={{ flex: 1 }}>
            <T style={styles.choiceText} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {word.toUpperCase()}
            </T>
            <T style={styles.choiceLen} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {letters}
            </T>
          </View>
          <View style={styles.choiceGo}>
            <Ionicons name="brush" size={18} color="#fff" />
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.md, marginBottom: 8 },
  roundPill: { paddingHorizontal: 10, height: 30, borderRadius: 15, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  roundText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#E9D5FF' },
  wordWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  letters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 3 },
  letterBox: { width: 20, height: 26, borderRadius: 5, borderBottomWidth: 3, borderBottomColor: 'rgba(255,255,255,0.7)', backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  letterOn: { backgroundColor: 'rgba(253,230,138,0.22)', borderBottomColor: '#FDE68A' },
  letterWin: { backgroundColor: 'rgba(74,222,128,0.25)', borderBottomColor: '#4ADE80' },
  letter: { fontFamily: fonts.display, fontSize: 15, lineHeight: 20, color: '#fff' },
  wordLen: { fontFamily: fonts.medium, fontSize: 10.5, lineHeight: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  choosing: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: '#FDE68A' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: '#7E22CE' },
  timerText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff' },
  canvasArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md, minHeight: 120 },
  canvas: { borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff', borderWidth: 3, borderColor: '#F0ABFC' },
  playersRow: { paddingHorizontal: spacing.md, gap: 6, paddingTop: 8 },
  pChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 8, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  pDrawer: { borderColor: '#FDE68A', backgroundColor: 'rgba(253,230,138,0.15)' },
  pGot: { borderColor: '#4ADE80', backgroundColor: 'rgba(74,222,128,0.15)' },
  pRank: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: 'rgba(255,255,255,0.6)' },
  pBadge: { position: 'absolute', right: -6, bottom: -4, fontSize: 11, lineHeight: 14 },
  pName: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 15, color: '#fff', maxWidth: 74 },
  pScore: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#FDE68A' },
  pPlus: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#4ADE80' },
  canvasNote: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 6 },
  canvasNoteText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: '#334155' },
  reveal: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(46,10,87,0.85)', gap: 4 },
  revealLabel: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: '#E9D5FF' },
  revealWord: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, color: '#FDE68A', letterSpacing: 2 },
  revealSub: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: '#fff' },
  tools: { marginTop: 10, paddingHorizontal: spacing.md, gap: 8 },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  swatchOn: { borderColor: '#FDE68A', borderWidth: 3, transform: [{ scale: 1.12 }] },
  toolRow: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  toolBtn: { width: 44, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1.5, borderColor: 'transparent' },
  toolOn: { borderColor: '#FDE68A', backgroundColor: 'rgba(253,230,138,0.2)' },
  guessArea: { marginTop: 8, paddingHorizontal: spacing.md, paddingBottom: 6 },
  feed: { borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(240,171,252,0.25)' },
  feedLine: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: '#E2E8F0' },
  feedGood: { color: '#4ADE80', fontFamily: fonts.bold },
  feedClose: { color: '#FDE68A', fontFamily: fonts.semibold },
  inputRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  input: { flex: 1, height: 46, borderRadius: 23, paddingHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.6)', color: '#fff', fontFamily: fonts.medium, fontSize: 15 },
  sendBtn: { width: 46, height: 46, borderRadius: 23, overflow: 'hidden' },
  sendFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  gotBar: { marginTop: 8, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(22,163,74,0.35)', borderWidth: 1.5, borderColor: '#4ADE80' },
  gotText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#fff' },
  chooseBack: { flex: 1, backgroundColor: 'rgba(10,2,20,0.72)', justifyContent: 'center', padding: spacing.lg },
  chooseCard: { borderRadius: 26, padding: spacing.lg, paddingTop: 40, gap: 10, borderWidth: 2, borderColor: 'rgba(240,171,252,0.8)' },
  chooseBadge: { position: 'absolute', top: -30, alignSelf: 'center', width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FDE68A', borderWidth: 3, borderColor: '#fff' },
  chooseTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#fff', textAlign: 'center' },
  chooseTimer: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'center', paddingHorizontal: 12, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.3)', marginBottom: 6 },
  chooseSub: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: '#FDE68A' },
  choice: { borderRadius: 18, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  choiceInner: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 62, paddingHorizontal: 16 },
  choiceGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '50%' },
  choiceText: { fontFamily: fonts.display, fontSize: 21, lineHeight: 27, color: '#1E1B4B', letterSpacing: 1 },
  choiceLen: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: 'rgba(30,27,75,0.7)' },
  choiceGo: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,27,75,0.75)' },
});
