import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Modal, PanResponder, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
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
  onChat,
}: {
  state: PartyState;
  seconds: number;
  feed: DrawFeedItem[];
  onChoose: (index: number) => void;
  onGuess: (text: string) => void;
  /** Open the room chat. */
  onChat: () => void;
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
  const [pickerOpen, setPickerOpen] = useState(false);

  // ------------------------------------------------------------ the word
  const shownWord = g.phase === 'reveal' ? (s.word ?? '') : iDraw || iGuessed ? (myWord ?? s.mask ?? '') : (s.mask ?? '');
  const wordLen = (s.mask ?? '').replace(/ /g, '').length;
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }).start();
  }, [shownWord, pop]);

  // Sizes: the canvas takes what is left after the fixed parts — no empty gaps around it.
  const { width: screenW } = useWindowDimensions();
  const [hostH, setHostH] = useState(0);
  const guessing = !iDraw && g.phase === 'draw' && !iGuessed;
  const drawing = iDraw && g.phase === 'draw';
  const fixed = 40 + 46 + (drawing ? 62 : (kbOpen ? 0 : 66) + 60 + (guessing || (iGuessed && g.phase === 'draw') ? 54 : 0)) + 16;
  const side = Math.max(120, Math.floor(Math.min(screenW - spacing.md * 2, hostH ? hostH - fixed : screenW)));
  const k = side / UNIT;
  const chars = Math.max(1, shownWord.length);
  const cellW = Math.max(14, Math.min(30, Math.floor((screenW - spacing.md * 2 - chars * 4) / chars)));
  const ranked = [...players].sort((a, b) => b.score - a.score);

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setHostH(e.nativeEvent.layout.height)}>
      {/* Top: round · chat · timer */}
      <View style={styles.top}>
        <View style={styles.roundPill}>
          <Ionicons name="flag" size={11} color="#E9D5FF" />
          <T style={styles.roundText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {g.roundNo}/{g.rounds}
          </T>
        </View>
        <T style={styles.choosing} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {g.phase === 'choose' ? (iDraw ? t('party.draw.pickWord') : t('party.draw.choosing', { name: nameOf(drawer) })) : drawing ? t('party.draw.yourDrawing') : t('party.draw.isDrawing', { name: nameOf(drawer) })}
        </T>
        <Pressable onPress={onChat} style={styles.chatBtn} hitSlop={6}>
          <Ionicons name="chatbubbles" size={17} color="#fff" />
        </Pressable>
        <View style={[styles.timer, seconds <= 10 && g.phase !== 'reveal' && { backgroundColor: '#DC2626' }]}>
          <Ionicons name="alarm" size={13} color="#fff" />
          <T style={styles.timerText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {seconds}
          </T>
        </View>
      </View>

      {/* The word: letter boxes, centred, sized to fit */}
      <Animated.View style={[styles.wordRow, { transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }]}>
        {g.phase === 'choose' ? null : (
          <>
            <View style={styles.letters}>
              {shownWord.split('').map((ch, i) =>
                ch === ' ' ? (
                  <View key={i} style={{ width: cellW * 0.5 }} />
                ) : (
                  <View key={i} style={[styles.letterBox, { width: cellW, height: cellW * 1.2 }, ch !== '_' && styles.letterOn, (iGuessed || g.phase === 'reveal' || iDraw) && ch !== '_' && styles.letterWin]}>
                    <T style={[styles.letter, { fontSize: cellW * 0.62, lineHeight: cellW * 0.8 }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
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
          </>
        )}
      </Animated.View>

      {/* The canvas */}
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

      {/* Drawer's tools: one colour ball (opens the picker), brushes, eraser, undo, clear — across the row */}
      {drawing ? (
        <View style={styles.toolRow}>
          <Pressable onPress={() => setPickerOpen(true)} style={styles.toolBtn}>
            <LinearGradient colors={['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.colorRing}>
              <View style={[styles.colorDot, { backgroundColor: eraser ? '#FFFFFF' : color }]} />
            </LinearGradient>
          </Pressable>
          {SIZES.map((sz) => (
            <Pressable key={sz} onPress={() => { setSize(sz); setEraser(false); }} style={[styles.toolBtn, size === sz && !eraser && styles.toolOn]}>
              <View style={{ width: sz / 1.6 + 4, height: sz / 1.6 + 4, borderRadius: 20, backgroundColor: color === '#FFFFFF' ? '#9CA3AF' : color }} />
            </Pressable>
          ))}
          <Pressable onPress={() => setEraser((e) => !e)} style={[styles.toolBtn, eraser && styles.toolOn]}>
            <Ionicons name="bandage" size={19} color="#fff" />
          </Pressable>
          <Pressable onPress={undo} style={styles.toolBtn}>
            <Ionicons name="arrow-undo" size={19} color="#fff" />
          </Pressable>
          <Pressable onPress={clear} style={[styles.toolBtn, { backgroundColor: 'rgba(220,38,38,0.75)' }]}>
            <Ionicons name="trash" size={19} color="#fff" />
          </Pressable>
        </View>
      ) : null}

      {/* Players under the canvas: equal glass cards (hidden while typing) */}
      {kbOpen || drawing ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.playersRow} style={{ flexGrow: 0 }}>
          {ranked.map((p, i) => {
            const isDrawer = p.userId === drawer;
            const got = guessed.includes(p.userId);
            return (
              <LinearGradient
                key={p.userId}
                colors={isDrawer ? ['rgba(253,230,138,0.35)', 'rgba(253,230,138,0.12)'] : got ? ['rgba(74,222,128,0.35)', 'rgba(74,222,128,0.12)'] : ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.06)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.pCard, isDrawer && { borderColor: '#FDE68A' }, got && { borderColor: '#4ADE80' }]}
              >
                <View>
                  <View style={[styles.pRing, { borderColor: isDrawer ? '#FDE68A' : got ? '#4ADE80' : 'rgba(255,255,255,0.5)' }]}>
                    <Avatar avatarKey={p.avatarKey} size={30} />
                  </View>
                  <View style={styles.pRankBadge}>
                    <T style={styles.pRank} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {i + 1}
                    </T>
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <T style={styles.pName} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {isDrawer ? '✏️ ' : got ? '✅ ' : ''}
                    {nameOf(p.userId)}
                  </T>
                  <T style={styles.pScore} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {p.score}
                    {s.points?.[p.userId] ? <T style={styles.pPlus}>{`  +${s.points[p.userId]}`}</T> : null}
                  </T>
                </View>
              </LinearGradient>
            );
          })}
        </ScrollView>
      )}

      {/* Guesses: the feed fills what is left, the box at the bottom */}
      {drawing ? <View style={{ flex: 1 }} /> : (
        <View style={styles.guessArea}>
          <ScrollView ref={feedRef} style={styles.feed} contentContainerStyle={{ padding: 8, gap: 3 }}>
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
                placeholderTextColor="rgba(255,255,255,0.55)"
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="send"
                blurOnSubmit={false}
                maxLength={40}
                textAlignVertical="center"
              />
              <Pressable onPress={send} style={({ pressed }) => [styles.sendBtn, pressed && { transform: [{ scale: 0.92 }] }]}>
                <LinearGradient colors={['#FDE68A', '#F59E0B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sendFill}>
                  <Ionicons name="paper-plane" size={19} color="#3B0764" />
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

      {/* The colour picker */}
      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)} statusBarTranslucent>
        <Pressable style={styles.chooseBack} onPress={() => setPickerOpen(false)}>
          <Pressable onPress={(e) => e.stopPropagation()} style={styles.pickerCard}>
            <T style={styles.pickerTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              🎨 {t('party.draw.pickColor')}
            </T>
            <View style={styles.pickerGrid}>
              {PALETTE.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => {
                    setColor(c);
                    setEraser(false);
                    setPickerOpen(false);
                  }}
                  style={[styles.pickerDot, { backgroundColor: c }, color === c && !eraser && styles.pickerOn]}
                />
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Choose a word (the drawer): glass cards on the game's colours */}
      <Modal visible={iDraw && g.phase === 'choose' && choices.length > 0} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.chooseBack}>
          <LinearGradient colors={['#3B0764', '#6B21A8', '#86198F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chooseCard}>
            <LinearGradient colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 0.6 }} style={StyleSheet.absoluteFill} />
            <View style={styles.chooseHead}>
              <View style={styles.chooseBadge}>
                <T style={{ fontSize: 24, lineHeight: 30 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  🎨
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T style={styles.chooseTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.pickWord')}
                </T>
                <T style={styles.chooseSub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.onlyYou')}
                </T>
              </View>
              <View style={styles.chooseTimer}>
                <T style={styles.chooseTimerText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {seconds}
                </T>
              </View>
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

/** 48 colours for the picker: 8 hues × 5 shades, plus greys, black, white and skin / brown tones. */
const PALETTE = [
  '#000000', '#374151', '#6B7280', '#9CA3AF', '#D1D5DB', '#FFFFFF',
  '#7F1D1D', '#DC2626', '#EF4444', '#F87171', '#FECACA', '#FDE68A',
  '#7C2D12', '#EA580C', '#F97316', '#FDBA74', '#FFEDD5', '#FACC15',
  '#14532D', '#16A34A', '#22C55E', '#86EFAC', '#DCFCE7', '#84CC16',
  '#134E4A', '#0D9488', '#14B8A6', '#5EEAD4', '#0EA5E9', '#7DD3FC',
  '#1E3A8A', '#2563EB', '#3B82F6', '#93C5FD', '#4F46E5', '#A5B4FC',
  '#581C87', '#9333EA', '#A855F7', '#D8B4FE', '#C026D3', '#F0ABFC',
  '#831843', '#DB2777', '#EC4899', '#F9A8D4', '#92400E', '#D2A679', '#F5D0A9', '#8D5524',
];

/** A word to pick: a glass card that pops in one after another. */
function ChoiceCard({ word, index, letters, onPress }: { word: string; index: number; letters: string; onPress: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 320, delay: 120 + index * 90, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }).start();
  }, [v, index]);
  const accents = ['#FDE68A', '#86EFAC', '#93C5FD', '#F9A8D4', '#C4B5FD'];
  const accent = accents[index % accents.length];
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.choice, pressed && { transform: [{ scale: 0.97 }], backgroundColor: 'rgba(255,255,255,0.24)' }]}>
        <LinearGradient colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.04)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={[styles.choiceAccent, { backgroundColor: accent }]} />
        <View style={{ flex: 1 }}>
          <T style={styles.choiceText} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {word.toUpperCase()}
          </T>
          <T style={[styles.choiceLen, { color: accent }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {letters}
          </T>
        </View>
        <View style={[styles.choiceGo, { backgroundColor: accent }]}>
          <Ionicons name="brush" size={17} color="#3B0764" />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, height: 36, marginBottom: 4 },
  roundPill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.35)' },
  roundText: { fontFamily: fonts.bold, fontSize: 11.5, lineHeight: 15, color: '#E9D5FF' },
  choosing: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, color: '#FDE68A', textAlign: 'center' },
  chatBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: '#7E22CE' },
  timerText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff' },
  wordRow: { height: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md },
  letters: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4 },
  letterBox: { borderRadius: 6, borderBottomWidth: 3, borderBottomColor: 'rgba(255,255,255,0.75)', backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  letterOn: { backgroundColor: 'rgba(253,230,138,0.25)', borderBottomColor: '#FDE68A' },
  letterWin: { backgroundColor: 'rgba(74,222,128,0.25)', borderBottomColor: '#4ADE80' },
  letter: { fontFamily: fonts.display, color: '#fff', textAlign: 'center', includeFontPadding: false },
  wordLen: { fontFamily: fonts.medium, fontSize: 10, lineHeight: 12, color: 'rgba(255,255,255,0.7)', marginTop: 1 },
  canvas: { alignSelf: 'center', borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff', borderWidth: 3, borderColor: '#F0ABFC' },
  canvasNote: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 6 },
  canvasNoteText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: '#334155' },
  reveal: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(46,10,87,0.85)', gap: 4 },
  revealLabel: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: '#E9D5FF' },
  revealWord: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, color: '#FDE68A', letterSpacing: 2 },
  revealSub: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: '#fff' },
  toolRow: { flexDirection: 'row', gap: 6, paddingHorizontal: spacing.md, marginTop: 10 },
  toolBtn: { flex: 1, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)' },
  toolOn: { borderColor: '#FDE68A', backgroundColor: 'rgba(253,230,138,0.22)' },
  colorRing: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  colorDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#fff' },
  playersRow: { paddingHorizontal: spacing.md, gap: 8, paddingTop: 10, paddingBottom: 2 },
  pCard: { width: 128, height: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)' },
  pRing: { borderWidth: 2, borderRadius: 18, padding: 1 },
  pRankBadge: { position: 'absolute', left: -4, top: -4, minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#7E22CE', borderWidth: 1, borderColor: '#fff' },
  pRank: { fontFamily: fonts.bold, fontSize: 9, lineHeight: 12, color: '#fff' },
  pName: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#fff' },
  pScore: { fontFamily: fonts.display, fontSize: 13, lineHeight: 17, color: '#FDE68A' },
  pPlus: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 13, color: '#4ADE80' },
  guessArea: { flex: 1, marginTop: 10, paddingHorizontal: spacing.md, paddingBottom: 6 },
  feed: { flex: 1, minHeight: 56, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(240,171,252,0.25)' },
  feedLine: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: '#E2E8F0' },
  feedGood: { color: '#4ADE80', fontFamily: fonts.bold },
  feedClose: { color: '#FDE68A', fontFamily: fonts.semibold },
  inputRow: { flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' },
  input: { flex: 1, height: 46, borderRadius: 23, paddingHorizontal: 18, paddingVertical: 0, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.6)', color: '#fff', fontFamily: fonts.medium, fontSize: 15, includeFontPadding: false, textAlignVertical: 'center' },
  sendBtn: { width: 46, height: 46, borderRadius: 23, overflow: 'hidden', borderWidth: 2, borderColor: '#FFF7D6' },
  sendFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  gotBar: { marginTop: 8, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(22,163,74,0.35)', borderWidth: 1.5, borderColor: '#4ADE80' },
  gotText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#fff' },
  pickerCard: { borderRadius: 24, padding: spacing.md, backgroundColor: 'rgba(30,10,60,0.96)', borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.5)' },
  pickerTitle: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#fff', textAlign: 'center', marginBottom: 12 },
  pickerGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, padding: 4 },
  pickerDot: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  pickerOn: { borderColor: '#FDE68A', borderWidth: 4 },
  chooseBack: { flex: 1, backgroundColor: 'rgba(10,2,20,0.7)', justifyContent: 'center', padding: spacing.lg },
  chooseCard: { borderRadius: 28, padding: spacing.lg, gap: 10, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  chooseHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  chooseBadge: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.45)' },
  chooseTitle: { fontFamily: fonts.display, fontSize: 21, lineHeight: 27, color: '#fff' },
  chooseSub: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.75)' },
  chooseTimer: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 2, borderColor: '#FDE68A' },
  chooseTimerText: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, color: '#FDE68A' },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 64, paddingLeft: 18, paddingRight: 12, borderRadius: 18, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)' },
  choiceAccent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 6 },
  choiceText: { fontFamily: fonts.display, fontSize: 21, lineHeight: 27, color: '#fff', letterSpacing: 1.5 },
  choiceLen: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 15 },
  choiceGo: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
