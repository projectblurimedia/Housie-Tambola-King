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
export type DrawFeedItem = { key: number; kind: 'guess' | 'guessed' | 'close' | 'me'; userId?: string; text: string; points?: number };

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
  const [cw, setCw] = useState(0);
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

  // ------------------------------------------------------------ sounds
  const heard = useRef('');
  useEffect(() => {
    const key = `${turnKey}:${g.phase}`;
    if (heard.current === key) return;
    heard.current = key;
    if (g.phase === 'choose') playGameSound('deal');
    if (g.phase === 'reveal') playGameSound('reveal');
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

  // ------------------------------------------------------------ the word
  const shownWord = g.phase === 'reveal' ? (s.word ?? '') : iDraw || iGuessed ? (myWord ?? s.mask ?? '') : (s.mask ?? '');
  const wordLen = (s.mask ?? '').replace(/ /g, '').length;
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }).start();
  }, [shownWord, pop]);

  const ranked = [...players].sort((a, b) => b.score - a.score);
  const k = cw / UNIT;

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
              <T style={[styles.word, (iGuessed || g.phase === 'reveal') && { color: '#86EFAC' }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {shownWord.split('').join(' ').toUpperCase()}
              </T>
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

      {/* Players: who draws, who guessed, scores */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.playersRow}>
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

      {/* The canvas */}
      <View
        ref={canvas}
        collapsable={false}
        style={styles.canvas}
        onLayout={(e) => {
          setCw(e.nativeEvent.layout.width);
          measure();
        }}
        {...pan.panHandlers}
      >
        {cw ? (
          <Svg width={cw} height={cw} pointerEvents="none">
            <Rect x={0} y={0} width={cw} height={cw} fill="#FFFFFF" />
            {strokes.current.map((st) => (
              <Path key={st.id} d={pathOf(st, k)} stroke={st.c} strokeWidth={Math.max(1.5, st.w * k)} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            ))}
          </Svg>
        ) : null}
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

      {/* Drawer's tools / everyone else's guesses */}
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
      ) : (
        <View style={styles.guessArea}>
          <ScrollView ref={feedRef} style={styles.feed} contentContainerStyle={{ padding: 8, gap: 3 }}>
            {feed.slice(-40).map((f) => (
              <T
                key={f.key}
                style={[styles.feedLine, f.kind === 'guessed' && styles.feedGood, f.kind === 'close' && styles.feedClose]}
                numberOfLines={2}
                maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
              >
                {f.kind === 'guessed'
                  ? t('party.draw.gotIt', { name: nameOf(f.userId), points: f.points ?? 0 })
                  : f.kind === 'close'
                    ? t('party.draw.close', { text: f.text })
                    : `${nameOf(f.userId)}: ${f.text}`}
              </T>
            ))}
          </ScrollView>
          {g.phase === 'draw' && !iGuessed ? (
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
                <Ionicons name="send" size={18} color="#3B1D00" />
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

      {/* Choose a word (the drawer) */}
      <Modal visible={iDraw && g.phase === 'choose' && choices.length > 0} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.chooseBack}>
          <LinearGradient colors={['#1E1B4B', '#4338CA']} style={styles.chooseCard}>
            <T style={styles.chooseTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              ✏️ {t('party.draw.pickWord')}
            </T>
            <T style={styles.chooseSub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.draw.pickIn', { count: seconds })}
            </T>
            {choices.map((w, i) => (
              <Pressable
                key={w}
                onPress={() => {
                  Keyboard.dismiss();
                  playGameSound('pick');
                  onChoose(i);
                }}
                style={({ pressed }) => [styles.choice, pressed && { transform: [{ scale: 0.96 }] }]}
              >
                <LinearGradient colors={['#FFF1A8', '#F5B700']} style={styles.choiceInner}>
                  <T style={styles.choiceText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {w.toUpperCase()}
                  </T>
                  <T style={styles.choiceLen} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {t('party.draw.letters', { count: w.replace(/ /g, '').length })}
                  </T>
                </LinearGradient>
              </Pressable>
            ))}
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: spacing.md, marginBottom: 8 },
  roundPill: { paddingHorizontal: 10, height: 30, borderRadius: 15, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  roundText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#C7D2FE' },
  wordWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  word: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FFFFFF', letterSpacing: 2 },
  wordLen: { fontFamily: fonts.medium, fontSize: 10.5, lineHeight: 13, color: 'rgba(255,255,255,0.7)' },
  choosing: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: '#FDE68A' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: '#4338CA' },
  timerText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff' },
  playersRow: { paddingHorizontal: spacing.md, gap: 6, paddingBottom: 8 },
  pChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 8, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  pDrawer: { borderColor: '#FDE68A', backgroundColor: 'rgba(253,230,138,0.15)' },
  pGot: { borderColor: '#4ADE80', backgroundColor: 'rgba(74,222,128,0.15)' },
  pRank: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: 'rgba(255,255,255,0.6)' },
  pBadge: { position: 'absolute', right: -6, bottom: -4, fontSize: 11, lineHeight: 14 },
  pName: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 15, color: '#fff', maxWidth: 74 },
  pScore: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, color: '#FDE68A' },
  pPlus: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#4ADE80' },
  canvas: { marginHorizontal: spacing.md, aspectRatio: 1, borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff', borderWidth: 3, borderColor: '#FDE68A' },
  canvasNote: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 6 },
  canvasNoteText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: '#334155' },
  reveal: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,23,42,0.78)', gap: 4 },
  revealLabel: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: '#C7D2FE' },
  revealWord: { fontFamily: fonts.display, fontSize: 34, lineHeight: 42, color: '#FDE68A', letterSpacing: 2 },
  revealSub: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: '#fff' },
  tools: { marginTop: 10, paddingHorizontal: spacing.md, gap: 8 },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  swatchOn: { borderColor: '#FDE68A', borderWidth: 3, transform: [{ scale: 1.12 }] },
  toolRow: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  toolBtn: { width: 44, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1.5, borderColor: 'transparent' },
  toolOn: { borderColor: '#FDE68A', backgroundColor: 'rgba(253,230,138,0.2)' },
  guessArea: { flex: 1, marginTop: 8, paddingHorizontal: spacing.md, minHeight: 120 },
  feed: { flex: 1, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.28)' },
  feedLine: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: '#E2E8F0' },
  feedGood: { color: '#4ADE80', fontFamily: fonts.bold },
  feedClose: { color: '#FDE68A', fontFamily: fonts.semibold },
  inputRow: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 4 },
  input: { flex: 1, height: 46, borderRadius: 23, paddingHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', color: '#fff', fontFamily: fonts.medium, fontSize: 15 },
  sendBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FACC15' },
  gotBar: { marginTop: 8, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(22,163,74,0.35)', borderWidth: 1.5, borderColor: '#4ADE80' },
  gotText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#fff' },
  chooseBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: spacing.lg },
  chooseCard: { borderRadius: 22, padding: spacing.lg, gap: 10, borderWidth: 2, borderColor: '#FDE68A' },
  chooseTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#fff', textAlign: 'center' },
  chooseSub: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: '#C7D2FE', textAlign: 'center', marginBottom: 4 },
  choice: { borderRadius: 16, overflow: 'hidden' },
  choiceInner: { height: 56, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: '#3B1D00', letterSpacing: 1 },
  choiceLen: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14, color: '#7C2D12' },
});
