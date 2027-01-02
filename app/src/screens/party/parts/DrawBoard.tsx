import { GlassSheen } from '@/components/GlassSheen';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LeaveRoomButton } from '@/components/LeaveRoomButton';
import { ActivityIndicator, Animated, Easing, Image, Keyboard, Modal, PanResponder, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient as SvgLinear, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { drawLook, paperDeco } from './drawLooks';
import { DRAW_R, DrawFrame, DrawFrameEdge, UltraPaper, drawFrameT } from './DrawPaper';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { Gem, drawUiOf } from './drawUi';
import { useSettingsStore } from '@/state/settingsStore';
import { THEME_PACKS } from '@/theme/themePacks';
import { UltraDrawPanel, panelUnits, panelWordStyle } from './UltraDrawPanel';
import { DRAW_PANELS } from '@/theme/ultraDrawPanels';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { partyService } from '@/services/partyService';
import { useQueryClient } from '@tanstack/react-query';
import { partyKey } from '@/hooks/useParty';
import { drawBus, type DrawOp } from '@/state/drawBus';
import { Avatar } from '@/components/Avatar';
import { BackButton, T } from '@/components/ui';
import { actionEdge, actionInk, actionStops, currentAppTheme, heroGradient } from '@/theme/colors';
import { useNavigation } from '@react-navigation/native';
import type { PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { Rays } from '@/components/Wordmark';
import { GOLD_EDGE } from './Premium';
import { NextRoundBar, useRoundBannerUp } from './RoundBanner';
import { FILL_GRID, eraseLines, floodFill, runsBox, runsPath } from '@/game/engine/floodFill';

/** A stroke: colour, width (in 1000ths of the canvas) and points x, y, x, y … (0–1000). */
/** A fill (paint bucket) has f = its runs on the fill grid and o = the colour it replaced. */
type Stroke = { id: string; c: string; w: number; p: number[]; f?: number[]; o?: string };
const REVEAL_S = 3;
function lumOf(hex: string) {
  const h = hex.replace('#', '');
  const v = [0, 2, 4].map((i) => parseInt(h.length === 3 ? h[i / 2] + h[i / 2] : h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
function contrast(a: string, b: string) {
  const x = lumOf(a), y = lumOf(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export type DrawFeedItem = { key: number; kind: 'guess' | 'guessed' | 'close' | 'nearly' | 'turn'; userId?: string; text: string; points?: number };

/** The colour balls in one row under the canvas (the rainbow ball opens all 50). */
/** My app theme's own colours for the plain board (owner, 2027-01-01): bright, readable on white. */
function themeInks(): string[] {
  const th = currentAppTheme();
  const out = [th.primary, th.createCard[0], th.createCard[th.createCard.length - 1], th.joinCard[0]].filter(Boolean) as string[];
  // too light for a white paper = skip
  return out.filter((c) => {
    const h = c.replace('#', '');
    if (h.length < 6) return false;
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b < 200;
  });
}
const COLORS = ['#111827', '#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#A855F7', '#EC4899', '#92400E'];
const SIZES = [6, 14, 28];
/** Eraser sizes (small / medium / big), like the brush. */
const ERASER_SIZES = [18, 40, 72];
const UNIT = 1000;

/** The eraser draws white lines (it rubs out to the white canvas). */
const isWhite = (c: string) => c.toUpperCase() === '#FFFFFF';

type Paint = { st: Stroke; key: string } | { clip: Stroke; key: string; items: { st: Stroke; color: string }[] };

/**
 * What to draw, in order: every stroke and fill. A fill tucks one cell under the lines round it, so the
 * earlier lines near it are drawn again, whole, on top of it (sharp borders). The strokes come
 * here with the eraser already applied (eraseLines: rubbed-out parts of lines are gone), so only real
 * lines are drawn again and nothing rubbed out can show through (owner, 2026-12-06).
 * Lines of the colour the fill replaced are not drawn again — the fill is meant to cover them.
 */
function paintOrder(all: Stroke[]): Paint[] {
  const out: Paint[] = [];
  all.forEach((st, i) => {
    out.push({ st, key: st.id });
    if (!st.f) return;
    const [x0, y0, x1, y1] = runsBox(st.f);
    const o = (st.o ?? '').toUpperCase();
    const items: { st: Stroke; color: string }[] = [];
    for (let j = 0; j < i; j++) {
      const a = all[j];
      if (a.f) continue;
      if (isWhite(a.c) || a.c.toUpperCase() === o) continue;
      let hit = false;
      for (let q = 0; q + 1 < a.p.length && !hit; q += 2) hit = a.p[q] >= x0 - 30 && a.p[q] <= x1 + 30 && a.p[q + 1] >= y0 - 30 && a.p[q + 1] <= y1 + 30;
      if (hit) items.push({ st: a, color: a.c });
    }
    if (items.length) out.push({ clip: st, key: `clip:${st.id}`, items });
  });
  return out;
}

const pathOf = (s: Stroke, k: number) => {
  if (s.p.length < 2) return '';
  let d = `M${(s.p[0] * k).toFixed(1)} ${(s.p[1] * k).toFixed(1)}`;
  if (s.p.length === 2) d += `l0.1 0.1`;
  // Smooth: a curve through the middle of each pair of points (no corners on quick lines).
  const n = s.p.length;
  for (let i = 2; i < n - 2; i += 2) {
    const mx = ((s.p[i] + s.p[i + 2]) / 2) * k;
    const my = ((s.p[i + 1] + s.p[i + 3]) / 2) * k;
    d += `Q${(s.p[i] * k).toFixed(1)} ${(s.p[i + 1] * k).toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  if (n > 2) d += `L${(s.p[n - 2] * k).toFixed(1)} ${(s.p[n - 1] * k).toFixed(1)}`;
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
  onLeave,
  chatUnread = 0,
}: {
  state: PartyState;
  seconds: number;
  feed: DrawFeedItem[];
  onChoose: (index: number) => void;
  onGuess: (text: string) => void;
  /** Open the room chat (its button sits in the guess row). */
  onChat: () => void;
  onLeave?: () => void;
  /** New room-chat messages not seen yet (badge on the chat button). */
  chatUnread?: number;
}) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  // "Round N" first, then (after its gap) the word picker / turn pop-ups — never both at once
  const bannerUp = useRoundBannerUp(state.game.status === 'playing' && state.game.rounds >= 2 ? `${state.game.id}:${state.game.roundNo}` : undefined);
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const drawer = s.drawer;
  const iDraw = drawer === me;
  // The host's canvas look (premium papers / brushes; 0 = plain white).
  // The drawer's own paper (sent by their phone); players on older apps: the host's paper / plain.
  const opts = g.options as { look?: number; looks?: Record<string, number> };
  const look = drawLook(drawer && opts.looks?.[drawer] != null ? opts.looks[drawer] : drawer && drawer === state.game.hostId ? opts.look : 0);
  const paperBase = look.paper[look.paper.length - 1];
  const palette = useMemo(() => {
    const first = look.key === 'plain' ? ['#111827', ...themeInks()] : [look.ink];
    const seen = new Set<string>();
    const list = [...first, ...COLORS].filter((c) => {
      const u = c.toUpperCase();
      if (seen.has(u)) return false;
      seen.add(u);
      return true;
    }).slice(0, COLORS.length);
    // The pen a turn starts with must show clearly on this paper (owner, 2027-01-02: Masquerade's ink
    // was lost on its paper): the first colour with enough contrast against every paper shade.
    const clear = (c: string) => look.paper.every((p) => contrast(c, p) >= 3.2);
    const pick = list.find(clear) ?? (look.paper.every((p) => contrast('#FFFFFF', p) >= contrast('#111827', p)) ? '#FFFFFF' : '#111827');
    return [pick, ...list.filter((c) => c.toUpperCase() !== pick.toUpperCase())].slice(0, COLORS.length);
  }, [look.key, look.ink, look.paper]);
  // The drawer's tools sit in one framed tray (approved design): the pack's rim colour on ultra papers.
  // Every colour round the board from the pack's approved design (drawUi.tsx).
  // Owner, 2026-12-29: another player's ultra pack changes only the board (frame + paper) and their own
  // tools; the bars, guesses and boxes round it stay in my app theme.
  const boardUi = drawUiOf(look.ultra);
  // the bars round the board: my own app theme's pack (owner, 2026-12-30), else the gold default
  const myTheme = useSettingsStore((x) => x.appTheme);
  const ui = drawUiOf(THEME_PACKS.find((p) => `pk_${p.id}` === myTheme)?.ultra);
  const trayRim = boardUi.rim[1];
  const trayBg = boardUi.tray;
  // Colour gems = the pack's own symbol on pack papers; the active tool's ring in the pack's colour.
  const gemSym = look.ultra != null ? ULTRA_ART[look.ultra].strike : null;
  const toolRing = boardUi.ring;
  const players = useMemo(() => state.players.filter((p) => p.active).sort((a, b) => a.seat - b.seat), [state.players]);
  const nameOf = (id?: string) => (id === me ? t('party.you') : state.players.find((p) => p.userId === id)?.name.split(' ')[0] ?? '');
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
  // The drawing travels through the server (owner, 2026-12-03: phone-to-phone left the others' canvas
  // empty): the drawer sends small batches in order (draw_push), everyone gets them on the party
  // channel and fetches whatever they missed (draw_ops_since) — on joining, on a gap, every 2 s.
  // Sync (owner, 2026-12-05: "the drawing is not coming to the others sometimes"). Rules:
  //  • every call has a time limit and belongs to one turn (gen): a hung or old call never blocks the
  //    next one (a stuck "busy" flag used to stop a phone sending / catching up for the whole game);
  //  • a watching phone asks draw_sync every second (skipped while live batches arrive in order):
  //    it gets what it missed and the server's turn / phase, so a missed turn change reloads the game;
  //  • a batch for a newer turn than mine reloads the game at once (it used to be thrown away).
  const qc = useQueryClient();
  const turnNo = Number(s.turn ?? 0);
  /** The game's very last turn (its reveal is followed by the results, not a next turn). */
  const lastTurn = s.turns != null && turnNo + 1 >= s.turns;
  const live = useRef({ iDraw, turnKey, turn: turnNo, phase: g.phase });
  live.current = { iDraw, turnKey, turn: turnNo, phase: g.phase };
  const gen = useRef(0);
  const lastReload = useRef(0);
  const reloadGame = () => {
    if (Date.now() - lastReload.current < 1200) return;
    lastReload.current = Date.now();
    qc.invalidateQueries({ queryKey: partyKey(g.id) });
  };
  const applyOps = (ops: DrawOp[]) => {
    for (const op of ops) {
      if (op.t === 's') {
        let st = strokes.current.find((x) => x.id === op.id);
        if (!st) {
          st = { id: op.id, c: op.c, w: op.w, p: [] };
          strokes.current.push(st);
        }
        // Each piece knows where it goes in its line: a repeat overwrites itself, never doubles.
        if (op.i <= st.p.length) st.p.splice(op.i, op.p.length, ...op.p);
      } else if (op.t === 'f') {
        if (!strokes.current.some((x) => x.id === op.id)) strokes.current.push({ id: op.id, c: op.c, w: 0, p: [], f: op.f, o: op.o });
      } else if (op.t === 'u') {
        strokes.current = strokes.current.filter((x) => x.id !== op.id);
      } else if (op.t === 'c') {
        strokes.current = [];
      }
    }
  };
  const lastSeq = useRef(0);
  const lastLive = useRef(0);
  const syncing = useRef<number | null>(null);
  const syncAgain = useRef(false);
  const sync = async (restore = false) => {
    const myGen = gen.current;
    if (syncing.current === myGen) {
      syncAgain.current = true;
      return;
    }
    syncing.current = myGen;
    // The drawer only checks the turn / phase (turn -1 = no drawing back), except when reopening mid-turn.
    const wantOps = !live.current.iDraw || restore;
    try {
      const r = await partyService.drawSync(g.id, wantOps ? live.current.turn : -1, lastSeq.current);
      if (myGen !== gen.current) return;
      if (r.turn !== live.current.turn || (r.phase !== live.current.phase && r.status === 'playing')) reloadGame();
      let changed = false;
      for (const row of r.ops ?? []) {
        if (row.seq <= lastSeq.current) continue;
        applyOps(row.ops ?? []);
        lastSeq.current = row.seq;
        changed = true;
      }
      if (changed) bump();
    } catch {
      // timed out / offline: the next tick tries again
    } finally {
      if (syncing.current === myGen) syncing.current = null;
      if (syncAgain.current && myGen === gen.current) {
        syncAgain.current = false;
        sync();
      }
    }
  };
  // A new turn (or opening the game mid-turn): empty canvas, then everything drawn so far.
  useEffect(() => {
    gen.current += 1;
    strokes.current = [];
    outbox.current = [];
    lastSeq.current = 0;
    lastLive.current = 0;
    syncing.current = null;
    syncAgain.current = false;
    pushing.current = null;
    bump();
    sync(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turnKey]);
  // Live batches from the party channel; a missed one (prev ≠ what I have) = fetch the rest.
  useEffect(
    () =>
      drawBus.on(g.id, (b) => {
        if (live.current.iDraw) return;
        if (b.turn > live.current.turn) {
          // My game is behind (missed the turn change): reload it; the new turn then fetches everything.
          reloadGame();
          return;
        }
        if (b.turn !== live.current.turn || b.seq <= lastSeq.current) return;
        if (b.prev !== lastSeq.current || !b.ops) {
          sync();
          return;
        }
        applyOps(b.ops);
        lastSeq.current = b.seq;
        lastLive.current = Date.now();
        bump();
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [g.id],
  );
  // The safety net: every second while watching (unless live batches are arriving in order), every
  // 2 s for the drawer (only to notice a turn / phase change its phone missed).
  useEffect(() => {
    if (g.status !== 'playing') return;
    const id = setInterval(
      () => {
        if (!live.current.iDraw && live.current.phase === 'draw' && Date.now() - lastLive.current < 1500) return;
        sync();
      },
      iDraw ? 2000 : 1000,
    );
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iDraw, g.status, turnKey]);
  // Drawer: send what was drawn every 100 ms (and at once when a line ends), one batch at a time, in order.
  const outbox = useRef<DrawOp[]>([]);
  const pushing = useRef<number | null>(null);
  const queue = (op: DrawOp) => outbox.current.push(op);
  const pushNow = async () => {
    const myGen = gen.current;
    if (pushing.current === myGen || !outbox.current.length) return;
    if (!live.current.iDraw || live.current.phase !== 'draw') return;
    pushing.current = myGen;
    const ops = outbox.current;
    outbox.current = [];
    try {
      const seq = await partyService.drawPush(g.id, live.current.turn, ops);
      if (myGen === gen.current) lastSeq.current = Math.max(lastSeq.current, seq);
    } catch (e) {
      if (myGen === gen.current) {
        if (String((e as Error)?.message ?? e).includes('NOT_NOW')) {
          // The server is on another turn / phase than my phone: reload (the turn is over = dropped).
          reloadGame();
        } else {
          // Timed out / offline: keep them in front and send again (repeats are harmless: every piece knows its place).
          outbox.current = [...ops, ...outbox.current];
        }
      }
    } finally {
      if (pushing.current === myGen) pushing.current = null;
    }
  };
  useEffect(() => {
    if (!iDraw || g.phase !== 'draw') return;
    const id = setInterval(pushNow, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iDraw, g.phase, turnKey]);

  // ------------------------------------------------------------ drawing (drawer)
  const [color, setColor] = useState(palette[0]);
  useEffect(() => setColor(palette[0]), [turnKey, palette]); // eslint-disable-line react-hooks/exhaustive-deps
  const [size, setSize] = useState(SIZES[1]);
  const [eraser, setEraser] = useState(false);
  const [eraserSize, setEraserSize] = useState(ERASER_SIZES[1]);
  const [filling, setFilling] = useState(false);
  const tool = useRef({ color, size, eraser, filling, eraserSize });
  tool.current = { color, size, eraser, filling, eraserSize };
  /** Undone lines / fills, newest last (Redo puts them back; a new line clears it). */
  const redoStack = useRef<Stroke[]>([]);
  const canvas = useRef<React.ComponentRef<typeof View>>(null);
  const box = useRef({ x: 0, y: 0, w: 1, h: 1 });
  const measure = () => canvas.current?.measure((_x: number, _y: number, w: number, h: number, px: number, py: number) => (box.current = { x: px, y: py, w, h }));
  const current = useRef<Stroke | null>(null);
  const pending = useRef<number[]>([]);
  const sendTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const flush = () => {
    const st = current.current;
    if (!st || !pending.current.length) return;
    queue({ t: 's', id: st.id, c: st.c, w: st.w, i: st.p.length - pending.current.length, p: pending.current });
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
          // Paint bucket: fill the shape under the finger with the chosen colour.
          if (tl.filling) {
            const r = floodFill(eraseLines(strokes.current), x, y, tl.color);
            if (!r) return;
            const fl: Stroke = { id: `${Date.now()}${Math.random().toString(36).slice(2, 6)}`, c: tl.color, w: 0, p: [], f: r.runs, o: r.replaced };
            strokes.current.push(fl);
            redoStack.current = [];
            queue({ t: 'f', id: fl.id, c: fl.c, f: fl.f ?? [], o: fl.o });
            bump();
            return;
          }
          const st: Stroke = { id: `${Date.now()}${Math.random().toString(36).slice(2, 6)}`, c: tl.eraser ? '#FFFFFF' : isWhite(tl.color) ? '#FEFEFE' : tl.color, w: tl.eraser ? tl.eraserSize : tl.size, p: [x, y] };
          current.current = st;
          redoStack.current = [];
          strokes.current.push(st);
          pending.current = [x, y];
          bump();
          sendTimer.current = setInterval(flush, 50);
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
    // The line is finished: send it now instead of waiting for the next tick.
    pushNow();
  }
  const undo = () => {
    const last = strokes.current.pop();
    if (!last) return;
    redoStack.current.push(last);
    queue({ t: 'u', id: last.id });
    bump();
  };
  const redo = () => {
    const st = redoStack.current.pop();
    if (!st) return;
    strokes.current.push(st);
    // Sent again under its own id: every phone (and a late joiner replaying the list) gets it back.
    queue(st.f ? { t: 'f', id: st.id, c: st.c, f: st.f, o: st.o } : { t: 's', id: st.id, c: st.c, w: st.w, i: 0, p: st.p });
    pushNow();
    bump();
  };
  const clear = () => {
    strokes.current = [];
    redoStack.current = [];
    queue({ t: 'c' });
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
  const guessRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const send = () => {
    const v = text.trim();
    if (!v) return;
    setText('');
    onGuess(v);
  };
  // Opening the room chat drops the guess keyboard first (it used to stay up over the chat panel).
  const openChat = () => {
    const up = kbOpenRef.current;
    guessRef.current?.blur();
    Keyboard.dismiss();
    if (up) setTimeout(onChat, 220);
    else onChat();
  };
  const feedRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const feedEnd = () => feedRef.current?.scrollToEnd({ animated: false });
  useEffect(() => {
    setTimeout(() => feedRef.current?.scrollToEnd({ animated: true }), 50);
  }, [feed.length]);
  // Guessing happens in its own full-screen window (owner, 2026-12-23): the keyboard never squeezes the board.
  const [guessOpen, setGuessOpen] = useState(false);
  const guessWin = useRef(new Animated.Value(0)).current;
  const openGuess = () => {
    guessRef.current?.focus();
    return;
    setGuessOpen(true);
    guessWin.setValue(0);
    Animated.timing(guessWin, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };
  const closeGuess = () => {
    Keyboard.dismiss();
    Animated.timing(guessWin, { toValue: 0, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setGuessOpen(false));
  };
  const guessOpenRef = useRef(false);
  guessOpenRef.current = guessOpen;
  const closeGuessRef = useRef(closeGuess);
  closeGuessRef.current = closeGuess;
  const [kbH, setKbH] = useState(0);
  const [winLayoutH, setWinLayoutH] = useState(0);
  const winMaxH = useRef(0);
  const [midH, setMidH] = useState(0);
  const kbOpen = kbH > 0;
  const kbOpenRef = useRef(false);
  kbOpenRef.current = kbOpen;
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', (e) => setKbH(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardDidHide', () => {
      setKbH(0);
      if (guessOpenRef.current) closeGuessRef.current();
    });
    return () => {
      a.remove();
      b.remove();
    };
  }, []);
  const [pickerOpen, setPickerOpen] = useState(false);
  // The guess card pops up at the start of every turn (with a sound) for those still guessing.
  const guessPop = useRef(new Animated.Value(0)).current;
  const guessingNow = !iDraw && g.phase === 'draw' && !iGuessed;
  useEffect(() => {
    if (!guessingNow) {
      guessPop.setValue(0);
      setGuessOpen(false);
      return;
    }
    guessPop.setValue(0);
    playGameSound('drawTurn');
    Animated.spring(guessPop, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }).start();
  }, [guessingNow, turnKey, guessPop]);
  // The drawer sees the word in a pop-up first and starts with one tap.

  // ------------------------------------------------------------ the word
  const shownWord = g.phase === 'reveal' ? (s.word ?? '') : iDraw || iGuessed ? (myWord ?? s.mask ?? '') : (s.mask ?? '');
  const wordLen = (s.mask ?? '').replace(/ /g, '').length;
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }).start();
  }, [shownWord, pop]);

  /** One line in the canvas look: eraser lines in the paper colour; glow / glitter / chalk / gradient ink. */
  const line = (st: Stroke, c: string, key: string) => {
    const d = pathOf(st, k);
    const w = Math.max(1.5, st.w * k);
    if (isWhite(c) && (look.pic != null || look.ultra != null)) return null;
    if (isWhite(c)) return <Path key={key} d={d} stroke={paperBase} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
    const col = look.grad && c.toUpperCase() === look.ink.toUpperCase() ? 'url(#inkg)' : c;
    if (!look.glow && !look.opacity) return <Path key={key} d={d} stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
    return (
      <G key={key}>
        {look.glow ? <Path d={d} stroke={col} strokeWidth={w * 1.8} strokeOpacity={0.14} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
        <Path d={d} stroke={col} strokeWidth={w} strokeOpacity={look.opacity ?? 1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </G>
    );
  };

  // Room chat button: inside the guess card with the box and send (owner, 2026-12-23), else beside the note.
  const chatButton = (
    <Pressable onPress={openChat} accessibilityLabel={t('chat.title')} style={({ pressed }) => [styles.chatBtn, pressed && { transform: [{ scale: 0.92 }] }]}>
      <LinearGradient colors={[...currentAppTheme().createCard] as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.chatFill, { borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' }]}>
        <Ionicons name="chatbubbles" size={19} color="#fff" />
      </LinearGradient>
      {chatUnread > 0 ? (
        <View style={styles.unread} pointerEvents="none">
          <T style={styles.unreadText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {chatUnread > 9 ? '9+' : chatUnread}
          </T>
        </View>
      ) : null}
    </Pressable>
  );

  // Sizes: the canvas takes what is left after the fixed parts — no empty gaps around it.
  const { width: screenW } = useWindowDimensions();
  const [hostH, setHostH] = useState(0);
  /** The space the board may use (everything else has its own fixed size). */
  const [slotH, setSlotH] = useState(0);
  const guessing = !iDraw && g.phase === 'draw' && !iGuessed;
  const drawing = iDraw && g.phase === 'draw';
  const showLen = !iDraw && !iGuessed && g.phase === 'draw';
  const chars = Math.max(1, shownWord.length);
  const cellW = Math.max(13, Math.min(26, Math.floor((screenW - spacing.md * 2 - (look.ultra != null ? 196 : 70) - (kbOpen ? 100 : 0) - chars * 3) / chars)));
  const wordH = g.phase === 'choose' ? 0 : cellW * 1.25 + 22;
  // inside: page margins, the 2 px rim and the tray's 8 px padding; each gem slot is ballW + 4 with 2 px between
  const ballW = Math.min(36, Math.floor((screenW - spacing.md * 2 - 4 - 16) / (COLORS.length + 1)) - 6);
  // Typing a guess: the players hide and the guess list shrinks to one line, so the board stays big.
  // Pack papers: one row like the approved design (round badge · symbol · word pill · symbol · ring timer) + a small line.
  // Ultra packs: the approved Draw & Guess panel (top bar, framed paper, tray) round the canvas.
  const usePanel = false; // every board in one simple metal frame (owner, 2026-12-28: no gap, no reversed bottom edge)
  const ultraTop = false;
  const uRowH = Math.max(62, cellW * 1.25 + 30);
  const topH = ultraTop ? uRowH + 6 + 18 + 8 : (kbOpen ? 14 : TOPBAR_H) + wordH + 8 + FEED_H + 6;
  const fixed = topH + (drawing ? ballW + 8 + 38 + 16 + 13 : kbOpen ? 0 : 66) + 54 + (ultraTop ? 38 : 16) + (guessing ? 18 : 0) + (kbOpen ? 0 : 70);
  // The colours and the tools live together in one framed tray under the panel (owner, 2026-12-27), so the
  // panel is drawn without its own tray.
  const panelU = usePanel ? panelUnits(look.ultra!, false) : null;
  // panel: the extra tool row under it (drawer) and the status line instead of the top bar + tray
  const fixedP = 22 + (drawing ? ballW + 8 + 38 + 16 + 13 : kbOpen ? 0 : 66) + (kbOpen ? 28 : 60) + 54 + TOPBAR_H + (guessing ? 18 : 0);
  const wantSide = panelU
    ? Math.max(120, Math.floor(panelU.paperW * Math.min((screenW - spacing.md * 2) / panelU.W, hostH ? (hostH - fixedP) / panelU.H : 9)))
    : Math.max(110, Math.floor(Math.min(screenW - spacing.md * 2, slotH ? slotH - 4 : hostH ? hostH - fixed : screenW)));
  // The keyboard opening changes the space twice in a row (the keyboard event, then the screen resize):
  // the board waits until the space settles and changes size once (it used to shrink in two jumps).
  const [outerSide, setOuterSide] = useState(wantSide);
  const zoom = useRef(new Animated.Value(1)).current;
  const sideSet = useRef(false);
  useEffect(() => {
    if (!sideSet.current) {
      sideSet.current = slotH > 0;
      setOuterSide(wantSide);
      return;
    }
    const id = setTimeout(() => {
      // the board zooms smoothly to its new size (owner, 2026-12-30: it jumped when the keyboard opened / closed)
      setOuterSide((old) => {
        if (old === wantSide) return old;
        zoom.setValue(old / wantSide);
        Animated.timing(zoom, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
        return wantSide;
      });
    }, 120);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantSide, hostH, slotH]);
  // Ultra papers: the approved frame round the canvas takes a slice of the space.
  const frameT = drawFrameT(look);
  const side = outerSide - 2 * frameT;
  const k = side / UNIT;
  const panelW = look.ultra != null && DRAW_PANELS[look.ultra] ? (DRAW_PANELS[look.ultra].W * side) / DRAW_PANELS[look.ultra].paper.w : null;
  // Everything already drawn is one memoised layer (redrawn only when a line is added / removed /
  // erased / filled); the newest plain line is the live layer above it.
  const all = strokes.current;
  const last = all[all.length - 1];
  const liveLine = last && !last.f && !isWhite(last.c) ? last : null;
  const base = liveLine ? all.slice(0, -1) : all;
  let basePts = 0;
  for (const st of base) basePts += st.p.length;
  const baseKey = `${base.length}|${basePts}|${base[base.length - 1]?.id ?? ''}`;
  const baseLayer = useMemo(
    () =>
      paintOrder(eraseLines(base)).map((it) => {
        // The lines round a fill are drawn again WHOLE on top of it (2026-12-23): the fill's grid edge
        // used to cut through them, so borders looked blurry. Rubbed-out parts are already cut away
        // (eraseLines), so nothing erased comes back.
        if ('clip' in it) return <G key={it.key}>{it.items.map(({ st, color }) => line(st, color, st.id))}</G>;
        const { st, key } = it;
        return st.f ? <Path key={key} d={runsPath(st.f, side / FILL_GRID)} fill={isWhite(st.c) ? paperBase : st.c} /> : line(st, st.c, key);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [baseKey, side, look.key],
  );

  const [revealClosed, setRevealClosed] = useState('');
  // the word at the end of a turn shows with its own 3 s countdown (owner, 2027-01-02: it showed the
  // server's 6 s), then closes by itself and the board shows again
  const [revealLeft, setRevealLeft] = useState(REVEAL_S);
  useEffect(() => {
    if (g.phase !== 'reveal' || bannerUp) return;
    setRevealLeft(REVEAL_S);
    let left = REVEAL_S;
    const id = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(id);
        setRevealClosed(turnKey);
      } else setRevealLeft(left);
    }, 1000);
    return () => clearInterval(id);
  }, [g.phase, turnKey, bannerUp]);
  // The ring timer's full circle = the time this turn started with.
  const turnFull = useRef<{ key: string; max: number }>({ key: '', max: 1 });
  if (turnFull.current.key !== turnKey) turnFull.current = { key: turnKey, max: Math.max(1, seconds) };
  else if (seconds > turnFull.current.max) turnFull.current.max = seconds;
  // The clock shows only while drawing / guessing goes on: once everyone has guessed, between turns and
  // after I am done it stops (owner, 2026-12-23: it kept counting for a few seconds).
  const clockOn = g.phase === 'draw';
  // players who left stay in the list, faded and marked Left, after those still playing (owner, 2027-01-01)
  const ranked = [...state.players].sort((a, b) => Number(b.active) - Number(a.active) || b.score - a.score);

  // The board inside the guess window: the same drawing, scaled to the window's width (read only).
  const full = side + 2 * frameT;
  // The window may or may not shrink for the keyboard (phones differ): pad only by what it did not shrink.
  const kbPad = kbH > 0 ? Math.max(0, kbH - Math.max(0, winMaxH.current - winLayoutH)) : 0;
  // The board fits the space left between the word and the guesses (never over them).
  const pvSide = Math.max(120, Math.min(Math.round(screenW * 0.72), 360, midH ? midH - 16 : 260));
  const pvCanvas = (
    <View style={{ width: side, height: side, overflow: 'hidden', backgroundColor: look.paper[0] }}>
      <UltraPaper look={look} side={side} />
      <Svg width={side} height={side}>
        {look.grad ? (
          <Defs>
            <SvgLinear id="inkg" x1={0} y1={0} x2={side} y2={side} gradientUnits="userSpaceOnUse">
              {look.grad.map((c, i) => (
                <Stop key={i} offset={i / (look.grad!.length - 1)} stopColor={c} />
              ))}
            </SvgLinear>
          </Defs>
        ) : null}
        {look.deco ? <Path d={paperDeco(look, side)} {...(look.deco === 'grid' ? { stroke: look.decoColor, strokeWidth: 0.6, strokeOpacity: 0.45, fill: 'none' } : { fill: look.decoColor, fillOpacity: look.deco === 'dust' ? 0.12 : 0.7 })} /> : null}
        {baseLayer}
        {liveLine ? line(liveLine, liveLine.c, liveLine.id) : null}
      </Svg>
    </View>
  );
  const pu = usePanel ? panelUnits(look.ultra!, false) : null;
  const pvW = pu ? (pu.W * side) / pu.paperW : 0;
  const pvH = pu ? (pu.H * side) / pu.paperW : 0;
  const pvScale = pu ? Math.min((screenW - 32) / pvW, (midH ? midH - 16 : 300) / pvH) : 1;
  // a function: it uses the panel word worked out further down
  const renderPreview = () => guessOpen && pu ? (
    <View style={{ width: pvW * pvScale, height: pvH * pvScale, alignSelf: 'center', overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', width: pvW, height: pvH, left: (pvW * pvScale - pvW) / 2, top: (pvH * pvScale - pvH) / 2, transform: [{ scale: pvScale }] }}>
        <UltraDrawPanel u={look.ultra!} side={side} withTray={false} round="" symbol={gemSym ?? undefined} word={panelWord} seconds={seconds} maxSeconds={turnFull.current.max} clockOn={false} canvas={pvCanvas} />
      </View>
    </View>
  ) : guessOpen ? (
    <View style={{ width: pvSide, height: pvSide, alignSelf: 'center', overflow: 'hidden' }}>
      <View style={{ position: 'absolute', width: full, height: full, left: (pvSide - full) / 2, top: (pvSide - full) / 2, transform: [{ scale: pvSide / full }] }}>
        <DrawFrame look={look} side={side} rim={boardUi.rim} glow={boardUi.ring} />
        <View style={{ width: side, height: side, position: 'absolute', left: frameT, top: frameT, borderRadius: DRAW_R - frameT, overflow: 'hidden', backgroundColor: look.paper[0] }}>
          {look.pic != null ? <Image resizeMethod="scale" fadeDuration={0} source={look.pic} style={{ position: 'absolute', left: 0, top: 0, width: side, height: side }} resizeMode="stretch" /> : null}
          <UltraPaper look={look} side={side} />
          <Svg width={side} height={side}>
            <Defs>
              {look.paper.length > 1 ? (
                <RadialGradient id="paperg" cx="30%" cy="30%" r="85%">
                  <Stop offset="0" stopColor={look.paper[0]} />
                  <Stop offset="1" stopColor={look.paper[1]} />
                </RadialGradient>
              ) : null}
              {look.grad ? (
                <SvgLinear id="inkg" x1={0} y1={0} x2={side} y2={side} gradientUnits="userSpaceOnUse">
                  {look.grad.map((c, i) => (
                    <Stop key={i} offset={i / (look.grad!.length - 1)} stopColor={c} />
                  ))}
                </SvgLinear>
              ) : null}
            </Defs>
            {look.pic == null && look.ultra == null ? <Rect x={0} y={0} width={side} height={side} fill={look.paper.length > 1 ? 'url(#paperg)' : look.paper[0]} /> : null}
            {look.deco ? <Path d={paperDeco(look, side)} {...(look.deco === 'grid' ? { stroke: look.decoColor, strokeWidth: 0.6, strokeOpacity: 0.45, fill: 'none' } : { fill: look.decoColor, fillOpacity: look.deco === 'dust' ? 0.12 : 0.7 })} /> : null}
            {baseLayer}
            {liveLine ? line(liveLine, liveLine.c, liveLine.id) : null}
          </Svg>
        </View>
      </View>
    </View>
  ) : null;

  // The canvas (on ultra packs the panel's own paper shows through it).
  const canvasEl = (
        <View ref={canvas} collapsable={false} style={[styles.canvas, { width: side, height: side, backgroundColor: look.key === 'plain' ? '#FFFFFF' : look.paper[0] }, usePanel ? { borderRadius: 0, backgroundColor: 'transparent' } : null]} onLayout={measure} {...pan.panHandlers}>
          {look.pic != null ? <Image resizeMethod="scale" fadeDuration={0} source={look.pic} style={{ position: 'absolute', left: 0, top: 0, width: side, height: side }} resizeMode="stretch" /> : null}
          <UltraPaper look={look} side={side} />
          <Svg width={side} height={side} pointerEvents="none">
            <Defs>
              {look.paper.length > 1 ? (
                <RadialGradient id="paperg" cx="30%" cy="30%" r="85%">
                  <Stop offset="0" stopColor={look.paper[0]} />
                  <Stop offset="1" stopColor={look.paper[1]} />
                </RadialGradient>
              ) : null}
              {look.grad ? (
                <SvgLinear id="inkg" x1={0} y1={0} x2={side} y2={side} gradientUnits="userSpaceOnUse">
                  {look.grad.map((c, i) => (
                    <Stop key={i} offset={i / (look.grad!.length - 1)} stopColor={c} />
                  ))}
                </SvgLinear>
              ) : null}
            </Defs>
            {look.pic == null && look.ultra == null && !usePanel ? <Rect x={0} y={0} width={side} height={side} fill={look.paper.length > 1 ? 'url(#paperg)' : look.paper[0]} /> : null}
            {look.deco ? <Path d={paperDeco(look, side)} {...(look.deco === 'grid' ? { stroke: look.decoColor, strokeWidth: 0.6, strokeOpacity: 0.45, fill: 'none' } : { fill: look.decoColor, fillOpacity: look.deco === 'dust' ? 0.12 : 0.7 })} /> : null}
            {baseLayer}
          </Svg>
          {/* The line being drawn right now, on its own layer: only it redraws while the finger moves. */}
          {liveLine ? (
            <Svg width={side} height={side} pointerEvents="none" style={StyleSheet.absoluteFill}>
              {look.grad ? (
                <Defs>
                  <SvgLinear id="inkg" x1={0} y1={0} x2={side} y2={side} gradientUnits="userSpaceOnUse">
                    {look.grad.map((c, i) => (
                      <Stop key={i} offset={i / (look.grad!.length - 1)} stopColor={c} />
                    ))}
                  </SvgLinear>
                </Defs>
              ) : null}
              {line(liveLine, liveLine.c, liveLine.id)}
            </Svg>
          ) : null}
          {/* Each paper's own edge colour (premium papers; plain keeps the pink). */}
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
        </View>
  );
  // Ultra panel: the word in the approved letters, the tools in the approved tray, the rest under it.
  const panelChars = Math.max(1, shownWord.length);
  const pws = usePanel ? panelWordStyle(look.ultra!, side, panelChars + (shownWord.includes('_') ? panelChars * 0.6 : 0)) : null;
  const panelWord = !usePanel ? null : g.phase === 'choose' ? (
    <T style={[styles.uChoose, { color: pws!.color, fontSize: Math.min(13, pws!.fontSize * 0.6) }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
      {iDraw ? t('party.draw.pickWord') : t('party.draw.choosing', { name: nameOf(drawer) })}
    </T>
  ) : (
    <T style={[pws!, { textAlign: 'center', includeFontPadding: false, letterSpacing: pws!.fontSize * 0.18 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
      {shownWord.toUpperCase().split('').map((ch) => (ch === '_' ? '_' : ch === ' ' ? '  ' : ch)).join(' ')}
    </T>
  );
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setHostH(e.nativeEvent.layout.height)}>
      {ultraTop ? (
        <View style={{ marginBottom: 8 }}>
          <View style={[styles.uRow, { height: uRowH }]}>
            <LinearGradient colors={ui.rim} locations={[0, 0.35, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.uBadge}>
              <View style={[styles.uBadgeIn, { backgroundColor: ui.pill[1] }]}>
                <T style={[styles.uBadgeNum, { color: ui.letter }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {g.roundNo}/{g.rounds}
                </T>
                <T style={[styles.uBadgeLbl, { color: ui.letter }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.roundShort')}
                </T>
              </View>
            </LinearGradient>
            {ui.sideSym && gemSym != null ? <Image source={gemSym} resizeMode="contain" resizeMethod="scale" style={styles.uSym} /> : null}
            <Pressable style={{ flex: 1 }} disabled={!guessing} onPress={openGuess} accessibilityLabel={t('party.draw.typeGuess')}>
              <LinearGradient colors={ui.rim} locations={[0, 0.35, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.uPillRim, { height: uRowH - 8 }]}>
                <LinearGradient colors={ui.pill} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[styles.uPill, { borderColor: trayRim + '66' }]}>
                  {g.phase === 'choose' ? (
                    <T style={[styles.uChoose, { color: ui.letter }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {iDraw ? t('party.draw.pickWord') : t('party.draw.choosing', { name: nameOf(drawer) })}
                    </T>
                  ) : !shownWord.includes('_') ? (
                    <T style={[styles.uWord, { color: ui.letter }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {shownWord.toUpperCase()}
                    </T>
                  ) : (
                    <View style={styles.letters}>
                      {shownWord.split('').map((ch, i) =>
                        ch === ' ' ? (
                          <View key={i} style={{ width: cellW * 0.45 }} />
                        ) : (
                          <View key={i} style={[styles.letterBox, { width: cellW, height: cellW * 1.2 }]}>
                            <T style={[styles.uLetter, { color: ui.letter, fontSize: cellW * 0.92, lineHeight: cellW * 1.1 }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                              {ch === '_' ? '' : ch.toUpperCase()}
                            </T>
                            {ch === '_' ? <View style={[styles.letterLine, { backgroundColor: ui.letter, height: 3.5 }]} /> : null}
                          </View>
                        ),
                      )}
                    </View>
                  )}
                </LinearGradient>
              </LinearGradient>
            </Pressable>
            {ui.sideSym && gemSym != null ? <Image source={gemSym} resizeMode="contain" resizeMethod="scale" style={styles.uSym} /> : null}
            <View style={styles.uTimer}>
              <Svg width={56} height={56} style={StyleSheet.absoluteFill}>
                <Circle cx={28} cy={28} r={26} fill={ui.pill[1]} stroke={trayRim} strokeWidth={2.5} />
                <Circle cx={28} cy={28} r={21.5} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={3.5} />
                {clockOn ? (
                  <Circle
                    cx={28}
                    cy={28}
                    r={21.5}
                    fill="none"
                    stroke={seconds <= 10 ? '#EF4444' : ui.arc}
                    strokeWidth={3.5}
                    strokeLinecap="round"
                    strokeDasharray={[2 * Math.PI * 21.5 * Math.min(1, seconds / turnFull.current.max), 999]}
                    transform="rotate(-90 28 28)"
                  />
                ) : null}
              </Svg>
              {clockOn ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
                  <T style={[styles.uTimerText, { color: ui.letter }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>{seconds}</T>
                </View>
              ) : (
                <Ionicons name={g.phase === 'reveal' ? 'checkmark' : 'hourglass'} size={20} color={trayRim} />
              )}
            </View>
          </View>
          {g.phase === 'choose' ? null : (
            <TurnChip mine={drawing} text={drawing ? t('party.draw.yourDrawing') : t('party.draw.isDrawing', { name: nameOf(drawer) })} sub={showLen ? t('party.draw.letters', { count: wordLen }) : undefined} accent={trayRim} />
          )}
        </View>
      ) : null}
      {/* Top: one card with the round · whose turn · the timer (owner, 2026-12-27); the word sits alone on the row below */}
      <DrawTopBar
        ui={ui}
        round={`${g.roundNo}/${g.rounds}`}
        mine={drawing || (g.phase === 'choose' && iDraw)}
        text={g.phase === 'choose' ? (iDraw ? t('party.draw.pickWord') : t('party.draw.choosing', { name: nameOf(drawer) })) : drawing ? t('party.draw.yourDrawing') : t('party.draw.isDrawing', { name: nameOf(drawer) })}
        sub={showLen && g.phase !== 'choose' ? t('party.draw.letters', { count: wordLen }) : undefined}
        seconds={seconds}
        maxSeconds={turnFull.current.max}
        clockOn={clockOn}
        done={g.phase === 'reveal'}
        onBack={() => navigation.goBack()}
        compact={kbOpen}
      >
      {/* The word: a card like the room code — gold edge, dark pill, big gold letters; "N letters" under it */}
        {g.phase === 'choose' ? null : (
        <Animated.View style={[styles.wordWrap, { transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }]}>
          {/* Guessing: tap the word = the guess box with the keyboard (owner, 2026-12-06). */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {/* keyboard up: the top row is hidden, so the back button sits before the word */}
          {kbOpen ? <BackButton onPress={() => navigation.goBack()} /> : null}
          <Pressable style={{ flex: 1 }} disabled={!guessing} onPress={openGuess} accessibilityLabel={t('party.draw.typeGuess')}>
          <View>
            <View>
              <View style={[styles.wordPill, kbOpen && { minHeight: 52 }]}>
                {!shownWord.includes('_') ? (
                  <T style={styles.plainWord} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {shownWord.toUpperCase()}
                  </T>
                ) : (
                <View style={styles.letters}>
                  {shownWord.split('').map((ch, i) =>
                    ch === ' ' ? (
                      <View key={i} style={{ width: cellW * 0.45 }} />
                    ) : (
                      <View key={i} style={[styles.letterBox, { width: cellW, height: cellW * 1.25 }]}>
                        <T style={[styles.letter, { color: ui.letter, fontSize: cellW * 0.86, lineHeight: cellW * 1.05 }, (iGuessed || iDraw) && ch !== '_' && { color: '#86EFAC' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                          {ch === '_' ? '' : ch.toUpperCase()}
                        </T>
                        <View style={[styles.letterLine, { backgroundColor: ui.letter }, ch !== '_' && { opacity: 0.35 }]} />
                      </View>
                    ),
                  )}
                </View>
                )}
              </View>
            </View>
          </View>
          </Pressable>
          {kbOpen ? <RingTimer ui={ui} seconds={seconds} maxSeconds={turnFull.current.max} clockOn={clockOn} done={g.phase === 'reveal'} /> : null}
          </View>
        </Animated.View>
      )}
        {/* The guesses sit right under the word: three lines, newest at the bottom (owner, 2026-12-29) */}
        <View style={{ height: StyleSheet.hairlineWidth * 2, marginHorizontal: 6, backgroundColor: ui.rim[1], opacity: 0.55, marginTop: 2 }} />
            <ScrollView ref={feedRef} style={[styles.feed, styles.feedTop]} contentContainerStyle={[styles.feedIn, { paddingLeft: 10, paddingVertical: 6 }]} onContentSizeChange={feedEnd} onLayout={feedEnd}>
              {feed.slice(-40).map((f) => (
                <T
                  key={f.key}
                  style={[styles.feedLine, f.kind === 'turn' && styles.feedTurn, f.kind === 'guessed' && styles.feedGood, (f.kind === 'close' || f.kind === 'nearly') && styles.feedClose]}
                  numberOfLines={2}
                  maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
                >
                  {f.kind === 'guessed'
                    ? t('party.draw.gotIt', { name: nameOf(f.userId), points: f.points ?? 0 })
                    : f.kind === 'close'
                      ? t('party.draw.close', { text: f.text })
                      : f.kind === 'turn'
                        ? t('party.draw.drawingNow', { name: nameOf(f.userId) })
                        : f.kind === 'nearly'
                        ? f.text
                          ? t('party.draw.nearlyWord', { name: nameOf(f.userId), text: f.text })
                          : t('party.draw.nearly', { name: nameOf(f.userId) })
                        : `${nameOf(f.userId)}: ${f.text}`}
                </T>
              ))}
            </ScrollView>
  
      </DrawTopBar>

      <View style={{ flex: 1, minHeight: 120, alignItems: 'center', justifyContent: 'center' }} onLayout={(e) => setSlotH(Math.round(e.nativeEvent.layout.height))}>
      <Animated.View nativeID="boardShot" style={{ alignSelf: 'center', transform: [{ scale: zoom }] }}>
      {/* The canvas: plain papers in their own edge; ultra packs inside the approved panel */}
      {usePanel ? (
        <UltraDrawPanel
          u={look.ultra!}
          side={side}
          withTray={false}
          round=""
          symbol={gemSym ?? undefined}
          word={panelWord}
          seconds={seconds}
          maxSeconds={turnFull.current.max}
          clockOn={false}
          onPillPress={guessing ? openGuess : undefined}
          canvas={canvasEl}
        />
      ) : (
        <View style={{ padding: frameT, borderRadius: DRAW_R, alignSelf: 'center' }}>
          <DrawFrame look={look} side={side} rim={boardUi.rim} glow={boardUi.ring} />
          {canvasEl}
          <DrawFrameEdge look={look} />
        </View>
      )}
      {/* "Your turn to draw!" pops over the board when my turn starts, then fades (the board stays drawable) */}
      {drawing ? <DrawTurnBanner key={turnKey} word={shownWord} accent={trayRim} /> : null}
      </Animated.View>
      </View>



      {/* Drawer's tools: the colour balls in one row (the rainbow ball opens all colours), then brushes, eraser, undo, clear */}
      {drawing ? (
        // The tray like the approved design (owner, 2026-12-23): a dark pill in a polished rim, the colours
        // as glossy gems (the pack's own symbol on pack papers), the tools as gold coins, a ring on the one in use.
        <LinearGradient colors={boardUi.rim} locations={[0, 0.3, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.trayRim, usePanel && styles.trayRimUltra]}>
        <LinearGradient colors={trayBg} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[styles.tray, { borderColor: trayRim + '55' }]}>
          {usePanel ? <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0)']} style={styles.trayGloss} /> : null}
          <View style={styles.ballRow}>
            {palette.map((c) => {
              const on = color === c && !eraser;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    setColor(c);
                    setEraser(false);
                  }}
                  style={[styles.gemSlot, { width: ballW + 4, height: ballW + 4 }, on && { borderColor: '#FFFFFF' }]}
                >
                  {look.ultra != null ? (
                    <Gem shape={boardUi.gem} pic={boardUi.gemPic} color={c} size={ballW * 0.84} id={`gm${c.slice(1)}`} />
                  ) : (
                    <View style={{ width: ballW * 0.82, height: ballW * 0.82, borderRadius: ballW, backgroundColor: c, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', overflow: 'hidden' }}>
                      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.6)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '55%' }} />
                    </View>
                  )}
                </Pressable>
              );
            })}
            <Pressable onPress={() => setPickerOpen(true)} style={[styles.gemSlot, { width: ballW + 4, height: ballW + 4 }, !palette.includes(color) && !eraser && { borderColor: '#FFFFFF' }]}>
              <LinearGradient colors={['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: ballW * 0.82, height: ballW * 0.82, borderRadius: ballW, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: ballW * 0.4, height: ballW * 0.4, borderRadius: ballW, backgroundColor: palette.includes(color) ? '#FFFFFF' : color, borderWidth: 1.5, borderColor: '#fff' }} />
              </LinearGradient>
            </Pressable>
          </View>
          {/* One row: pen · fill · eraser | the three sizes of the pen or eraser | undo · redo · clear */}
          <View style={styles.toolRow}>
            <ToolCoin coin={boardUi.coin} on={!eraser && !filling} ring={toolRing} label={t('party.draw.pen')} onPress={() => { setEraser(false); setFilling(false); }}>
              <MaterialCommunityIcons name="pencil" size={19} color={boardUi.ink} />
            </ToolCoin>
            <ToolCoin coin={boardUi.coin} on={filling} ring={toolRing} label={t('party.draw.fill')} onPress={() => { setFilling((v) => !v); setEraser(false); }}>
              <MaterialCommunityIcons name="format-color-fill" size={19} color={boardUi.ink} />
            </ToolCoin>
            <ToolCoin coin={boardUi.coin} on={eraser} ring={toolRing} label={t('party.draw.eraser')} onPress={() => { setEraser((e) => !e); setFilling(false); }}>
              <MaterialCommunityIcons name="eraser" size={19} color={boardUi.ink} />
            </ToolCoin>
            <View style={[styles.toolSplit, { backgroundColor: trayRim + '55' }]} />
            {(eraser ? ERASER_SIZES : SIZES).map((sz, i) => {
              const on = eraser ? eraserSize === sz : size === sz && !filling;
              const dot = 5 + i * 5;
              return (
                <ToolCoin coin={boardUi.coin} key={sz} on={on} ring={toolRing} label={String(sz)} onPress={() => { if (eraser) setEraserSize(sz); else { setSize(sz); setFilling(false); } }}>
                  <View style={{ width: dot, height: dot, borderRadius: dot, backgroundColor: eraser ? '#FFFFFF' : color === '#FFFFFF' ? '#9CA3AF' : color, borderWidth: 1, borderColor: boardUi.ink }} />
                </ToolCoin>
              );
            })}
            <View style={[styles.toolSplit, { backgroundColor: trayRim + '55' }]} />
            <ToolCoin coin={boardUi.coin} ring={toolRing} label={t('party.draw.undo')} onPress={undo}>
              <Ionicons name="arrow-undo" size={17} color={boardUi.ink} />
            </ToolCoin>
            <ToolCoin coin={boardUi.coin} ring={toolRing} label={t('party.draw.redo')} onPress={redo}>
              <Ionicons name="arrow-redo" size={17} color={boardUi.ink} />
            </ToolCoin>
            <ToolCoin coin={boardUi.coin} ring={toolRing} danger label={t('party.draw.clear')} onPress={clear}>
              <Ionicons name="trash" size={16} color="#fff" />
            </ToolCoin>
          </View>
        </LinearGradient>
        </LinearGradient>
      ) : null}

      {/* The guess window (pack colours): hint word, timer, the drawing, the last guesses, a big box over the keyboard */}
      <Modal visible={false} transparent animationType="none" statusBarTranslucent onRequestClose={closeGuess} onShow={() => { setTimeout(() => guessRef.current?.focus(), 60); }}>
        <Animated.View style={[styles.gwRoot, { opacity: guessWin }]} onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (kbH === 0 || h > winMaxH.current) winMaxH.current = Math.max(winMaxH.current, h);
          setWinLayoutH(h);
        }}>
          <LinearGradient colors={ui.page} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
          <Animated.View style={[styles.gwBody, { paddingBottom: Math.max(12, kbPad) + 12, transform: [{ translateY: guessWin.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }]}>
            <View style={styles.gwTop}>
              <Pressable onPress={closeGuess} accessibilityLabel={t('common.close')} style={({ pressed }) => [styles.gwClose, pressed && { transform: [{ scale: 0.92 }] }]}>
                <Ionicons name="chevron-down" size={22} color="#fff" />
              </Pressable>
              <T style={styles.gwTitle} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.draw.guessWhat', { name: nameOf(drawer) })}
              </T>
              <View style={styles.gwTimer}>
                <Svg width={46} height={46} style={StyleSheet.absoluteFill}>
                  <Circle cx={23} cy={23} r={21} fill={ui.pill[1]} stroke={trayRim} strokeWidth={2} />
                  <Circle cx={23} cy={23} r={17} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={3} />
                  <Circle cx={23} cy={23} r={17} fill="none" stroke={seconds <= 10 ? '#EF4444' : ui.arc} strokeWidth={3} strokeLinecap="round" strokeDasharray={[2 * Math.PI * 17 * Math.min(1, seconds / turnFull.current.max), 999]} transform="rotate(-90 23 23)" />
                </Svg>
                <T style={[styles.uTimerText, { fontSize: 15, color: ui.letter }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>{seconds}</T>
              </View>
            </View>
            <LinearGradient colors={ui.rim} locations={[0, 0.35, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gwWordEdge}>
              <LinearGradient colors={ui.pill} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.gwWord}>
                <T style={[styles.gwWordText, { color: ui.letter }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {(s.mask ?? '').split('').join(' ')}
                </T>
                <T style={[styles.gwLen, { color: ui.letter }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.letters', { count: wordLen })}
                </T>
              </LinearGradient>
            </LinearGradient>
            <View style={{ flex: 1, justifyContent: 'center', overflow: 'hidden' }} onLayout={(e) => setMidH(e.nativeEvent.layout.height)}>{renderPreview()}</View>
            {/* The last guesses: two lines, newest at the bottom */}
            <View style={[styles.gwFeed, { borderColor: trayRim + '55' }]}>
              {feed.slice(-2).map((f) => (
                <T key={f.key} numberOfLines={1} style={[styles.feedLine, { fontSize: 14, lineHeight: 20 }, f.kind === 'turn' && styles.feedTurn, f.kind === 'guessed' && styles.feedGood, (f.kind === 'close' || f.kind === 'nearly') && styles.feedClose]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {f.kind === 'guessed'
                    ? t('party.draw.gotIt', { name: nameOf(f.userId), points: f.points ?? 0 })
                    : f.kind === 'close'
                      ? t('party.draw.close', { text: f.text })
                      : f.kind === 'turn'
                        ? t('party.draw.drawingNow', { name: nameOf(f.userId) })
                        : f.kind === 'nearly'
                        ? f.text
                          ? t('party.draw.nearlyWord', { name: nameOf(f.userId), text: f.text })
                          : t('party.draw.nearly', { name: nameOf(f.userId) })
                        : `${nameOf(f.userId)}: ${f.text}`}
                </T>
              ))}
            </View>
            <LinearGradient colors={ui.rim} locations={[0, 0.35, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gwBoxEdge}>
              <LinearGradient colors={ui.tray} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.gwBox}>
                <TextInput
                  ref={guessRef}
                  value={text}
                  onChangeText={setText}
                  onSubmitEditing={send}
                  placeholder={t('party.draw.typeGuess')}
                  placeholderTextColor="rgba(255,255,255,0.5)"
                  style={styles.gwInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="send"
                  blurOnSubmit={false}
                  maxLength={40}
                />
                <Pressable onPress={send} style={({ pressed }) => [styles.gwSend, pressed && { transform: [{ scale: 0.92 }] }]}>
                  <LinearGradient colors={ui.coin} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sendFill}>
                    <Ionicons name="send" size={20} color={ui.ink} />
                  </LinearGradient>
                </Pressable>
              </LinearGradient>
            </LinearGradient>
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* Players above the guess / chat row (owner, 2026-12-29): hidden while the keyboard is up, so the board stays big */}
      {kbOpen || drawing ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.playersRow} style={{ flexGrow: 0 }}>
          {ranked.map((p, i) => {
            const gone = !p.active;
            const isDrawer = !gone && p.userId === drawer;
            const got = !gone && guessed.includes(p.userId);
            return (
              <LinearGradient
                key={p.userId}
                colors={isDrawer ? ['rgba(253,230,138,0.35)', 'rgba(253,230,138,0.12)'] : got ? ['rgba(74,222,128,0.35)', 'rgba(74,222,128,0.12)'] : ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.06)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.pCard, isDrawer && { borderColor: '#FDE68A' }, got && { borderColor: '#4ADE80' }, gone && { opacity: 0.42 }]}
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
                    {nameOf(p.userId)}
                  </T>
                  {/* what they are doing, clearly (owner, 2026-12-30) */}
                  <View style={[styles.pState, { backgroundColor: gone ? '#B91C1C' : isDrawer ? '#F5B700' : got ? '#16A34A' : 'rgba(255,255,255,0.16)' }]}>
                    <Ionicons name={gone ? 'exit-outline' : isDrawer ? 'pencil' : got ? 'checkmark-circle' : 'help-circle-outline'} size={11} color={isDrawer ? '#3B1D00' : '#fff'} />
                    <T style={[styles.pStateText, isDrawer && { color: '#3B1D00' }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {gone ? t('party.leftGame') : isDrawer ? (g.phase === 'choose' ? t('party.draw.stChoosing') : t('party.draw.stDrawing')) : got ? t('party.draw.stGuessed') : t('party.draw.stGuessing')}
                    </T>
                  </View>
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

      {/* Leave game above the guess row (owner, 2026-12-29), like every party game (hidden while typing) */}
      {onLeave && !kbOpen ? (
        <View style={{ paddingHorizontal: spacing.md, paddingBottom: 6 }}>
          <LeaveRoomButton label={t('party.leaveGame')} onPress={onLeave} />
        </View>
      ) : null}
      {/* The guess box + room chat: the last row, under the players and Leave game (owner, 2026-12-29) */}
      {(
        <View style={[styles.guessArea, kbOpen && { marginTop: 2, paddingBottom: 2 }]}>
          <View style={[styles.inputRow, kbOpen && { marginTop: 2 }]}>
            {guessing ? null : chatButton}
            {guessing ? (
              <Animated.View style={[styles.guessCard, { opacity: guessPop, transform: [{ translateY: guessPop.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }, { scale: guessPop.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}>
                <LinearGradient colors={actionEdge() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.guessEdge}>
                  <LinearGradient colors={[heroGradient[1], heroGradient[2], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.guessInner}>
                    <View style={styles.guessRow}>
                {chatButton}
                <TextInput
                  ref={guessRef}
                  value={text}
                  onChangeText={setText}
                  onSubmitEditing={send}
                  placeholder={t('party.draw.typeGuess')}
                  placeholderTextColor="rgba(255,255,255,0.55)"
                  style={[styles.input, styles.fakeInput, { borderColor: currentAppTheme().primaryLight }]}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="send"
                  blurOnSubmit={false}
                  maxLength={40}
                />
                <Pressable onPress={text.trim() ? send : openGuess} style={({ pressed }) => [styles.sendBtn, { borderColor: actionEdge()[0] }, pressed && { transform: [{ scale: 0.92 }] }]}>
                  <LinearGradient colors={actionStops() as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sendFill}>
                    <Ionicons name="send" size={19} color={actionInk()} />
                  </LinearGradient>
                </Pressable>
                    </View>
                  </LinearGradient>
                </LinearGradient>
              </Animated.View>
            ) : iGuessed && g.phase === 'draw' ? (
              <View style={[styles.gotBar, { flex: 1, marginTop: 0 }]}>
                <T style={styles.gotText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.youGotIt', { points: s.points?.[me] ?? 0 })}
                </T>
              </View>
            ) : g.phase === 'choose' ? (
              // While a word is being picked the box says so clearly (not a chat hint).
              <LinearGradient colors={[heroGradient[2], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.rowNote, styles.rowNoteChoose, { borderColor: currentAppTheme().primaryLight }]}>
                <ActivityIndicator size="small" color="#FDE68A" />
                <T style={[styles.rowNoteText, styles.rowNoteChooseText]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {iDraw ? t('party.draw.pickWord') : t('party.draw.choosing', { name: nameOf(drawer) })}
                </T>
              </LinearGradient>
            ) : g.phase === 'reveal' ? (
              // Between turns: a loading note like the word-picking one.
              <LinearGradient colors={[heroGradient[2], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.rowNote, styles.rowNoteChoose, { borderColor: currentAppTheme().primaryLight }]}>
                {lastTurn ? <T style={styles.rowNoteIcon} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>🏆</T> : <ActivityIndicator size="small" color="#FDE68A" />}
                <T style={[styles.rowNoteText, styles.rowNoteChooseText]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {lastTurn ? t('party.draw.gameOverSoon') : t('party.draw.nextSoon')}
                </T>
              </LinearGradient>
            ) : (
              // A status, not a box to type in (owner: it looked like an input).
              <View style={styles.rowNote}>
                <T style={styles.rowNoteIcon} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {drawing ? '✏️' : '👀'}
                </T>
                <T style={styles.rowNoteText} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {drawing ? t('party.draw.othersGuess') : t('party.draw.chatHint')}
                </T>
              </View>
            )}
          </View>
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

      {/* Choose a word (the drawer): like the Housie winner card — gold frame, glow, turning rays, a glint, words on name plates */}
      <ChooseWord
        visible={iDraw && g.phase === 'choose' && choices.length > 0 && !bannerUp}
        choices={choices}
        seconds={seconds}
        onChoose={(i) => {
          Keyboard.dismiss();
          playGameSound('drawPick');
          onChoose(i);
        }}
      />

      {/* The drawer: the word to draw, in a pop-up that stays until Start drawing is tapped */}

      {/* The word at the end of a turn: a pop-up over the board */}
      <Modal visible={g.phase === 'reveal' && revealClosed !== turnKey && !bannerUp} transparent animationType="fade" onRequestClose={() => setRevealClosed(turnKey)} statusBarTranslucent>
        <View style={styles.chooseBack}>
          <LinearGradient colors={GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.revealEdge}>
            <LinearGradient colors={[heroGradient[2], heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.revealCard}>
              <Pressable onPress={() => setRevealClosed(turnKey)} hitSlop={10} style={styles.revealClose}>
                <Ionicons name="close" size={18} color="#fff" />
              </Pressable>
              <View style={styles.revealIcon}>
                <T style={{ fontSize: 30, lineHeight: 38 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  💡
                </T>
              </View>
              <T style={styles.revealLabel} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.draw.wordWas')}
              </T>
              <View style={styles.revealPlate}>
                <T style={styles.revealWord} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {(s.word ?? '').toUpperCase()}
                </T>
              </View>
              <T style={styles.revealSub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                ✏️ {nameOf(drawer)} · {t('party.draw.guessedCount', { count: guessed.length })}
              </T>
              <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
                <NextRoundBar seconds={revealLeft} label={t('party.draw.closingIn')} />
              </View>
            </LinearGradient>
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
}

/** The drawer's word choice, dressed like the Housie winner card. */
function ChooseWord({ visible, choices, seconds, onChoose }: { visible: boolean; choices: string[]; seconds: number; onChoose: (i: number) => void }) {
  const { t } = useTranslation();
  const card = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const glint = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    card.setValue(0);
    Animated.spring(card, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }).start();
    const loops = [
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 16000, easing: Easing.linear, useNativeDriver: true })),
      Animated.loop(Animated.sequence([Animated.timing(glint, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.delay(1600), Animated.timing(glint, { toValue: 0, duration: 0, useNativeDriver: true })])),
      Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true })])),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [visible, card, spin, glint, pulse]);
  const turn = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.chooseBack}>
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
          <Animated.View style={{ width: 1100, height: 1100, opacity: card, transform: [{ rotate: turn }] }}>
            <Rays size={1100} color="#FDE68A" opacity={0.13} count={20} />
          </Animated.View>
        </View>
        <Animated.View style={[styles.winCard, { opacity: card, transform: [{ scale: card.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }, { rotate: card.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '0deg'] }) }] }]}>
          <LinearGradient colors={['#FFF7CC', '#F5B700', '#FFE27A', '#B87400', '#FDE68A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.winFrame}>
            <View style={styles.winInner}>
              <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                <Defs>
                  <RadialGradient id="pickGlow" cx="50%" cy="22%" r="85%">
                    <Stop offset="0" stopColor={currentAppTheme().primaryLight} />
                    <Stop offset="0.3" stopColor={heroGradient[2]} />
                    <Stop offset="0.7" stopColor={heroGradient[1]} />
                    <Stop offset="1" stopColor={heroGradient[0]} />
                  </RadialGradient>
                </Defs>
                <Rect x={0} y={0} width="100%" height="100%" fill="url(#pickGlow)" />
              </Svg>
              <View style={styles.winRaysWrap} pointerEvents="none">
                <Animated.View style={{ width: 900, height: 900, marginTop: -400, transform: [{ rotate: turn }] }}>
                  <Rays size={900} opacity={0.14} />
                </Animated.View>
              </View>
              <View style={styles.winContent}>
                <View style={styles.winTimer}>
                  <T style={styles.chooseTimerText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {seconds}
                  </T>
                </View>
                <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                  <Animated.View pointerEvents="none" style={{ position: 'absolute', opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.9] }) }}>
                    <Svg width={120} height={120}>
                      <Defs>
                        <RadialGradient id="pickIcon" cx="50%" cy="50%" r="50%">
                          <Stop offset="0" stopColor="#FFE27A" stopOpacity={0.95} />
                          <Stop offset="0.55" stopColor="#FFB020" stopOpacity={0.3} />
                          <Stop offset="1" stopColor="#FFB020" stopOpacity={0} />
                        </RadialGradient>
                      </Defs>
                      <Circle cx={60} cy={60} r={60} fill="url(#pickIcon)" />
                    </Svg>
                  </Animated.View>
                  <Animated.Text style={{ fontSize: 52, lineHeight: 64, transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}>🎨</Animated.Text>
                </View>
                <T style={styles.winTitle} numberOfLines={2} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.pickWord')}
                </T>
                <T style={styles.chooseSub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.draw.onlyYou')}
                </T>
                <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 14 }}>
                  {choices.map((w, i) => (
                    <ChoiceCard key={w} word={w} index={i} letters={t('party.draw.letters', { count: w.replace(/ /g, '').length })} onPress={() => onChoose(i)} />
                  ))}
                </View>
              </View>
              {[{ top: 14, left: 16 }, { top: 40, right: 54 }, { bottom: 18, left: 20 }, { bottom: 26, right: 18 }].map((pos, i) => (
                <Animated.Text key={i} pointerEvents="none" style={[styles.sparkle, pos, { fontSize: 14 + (i % 2) * 4, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [1, 0.2] : [0.2, 1] }) }]}>
                  ✦
                </Animated.Text>
              ))}
            </View>
            <Animated.View pointerEvents="none" style={[styles.glint, { transform: [{ translateX: glint.interpolate({ inputRange: [0, 1], outputRange: [-160, 560] }) }, { rotate: '18deg' }] }]}>
              <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.38)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
            </Animated.View>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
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

/** A word to pick: a solid name plate with a gold edge (like a winner's row), popping in one after another. */
function ChoiceCard({ word, index, letters, onPress }: { word: string; index: number; letters: string; onPress: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 360, delay: 260 + index * 110, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }).start();
  }, [v, index]);
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.choice, { backgroundColor: heroGradient[1] }, pressed && { transform: [{ scale: 0.97 }], borderColor: '#FFF7CC' }]}>
        <LinearGradient pointerEvents="none" colors={[heroGradient[2], heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 16.5 }]} />
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '50%', borderTopLeftRadius: 16.5, borderTopRightRadius: 16.5 }} />
        <LinearGradient colors={GOLD_EDGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.choiceNum}>
          <T style={styles.choiceNumText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {index + 1}
          </T>
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <T style={styles.choiceText} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {word.toUpperCase()}
          </T>
          <T style={styles.choiceLen} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {letters}
          </T>
        </View>
        <View style={styles.choiceGo}>
          <MaterialCommunityIcons name="pencil" size={19} color="#3B1D00" />
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** A drawing tool as a gold coin; a ring round the one in use (approved tray). */
/** The tray of the approved panel: how many colour gems fit and the size of a gem / tool coin. */
function DRAW_TRAY(u: number, side: number) {
  const P = DRAW_PANELS[u];
  const s = side / P.paper.w;
  const h = P.tray.h * s;
  const w = P.tray.w * s - h * 0.6;
  const d = Math.max(20, Math.min(40, h * 0.74, w / 11.6));
  const gems = Math.max(3, Math.min(7, Math.floor(w / (d * 1.06)) - 4));
  return { d, gems };
}

/** A gold tool coin of a fixed size (inside the approved tray). */
function PanelCoin({ d, on, ring, danger, label, onPress, children, coin }: { d: number; on?: boolean; ring: string; danger?: boolean; coin: [string, string, string]; label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={4} style={({ pressed }) => [{ width: d, height: d, borderRadius: d, borderWidth: 2, borderColor: on ? ring : 'transparent', padding: 1 }, pressed && { transform: [{ scale: 0.92 }] }]}>
      <LinearGradient colors={danger ? ['#FCA5A5', '#DC2626', '#7F1D1D'] : coin} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.coin, { borderRadius: d }]}>
        <View style={[styles.coinFace, { borderRadius: d }, danger && { borderColor: 'rgba(255,255,255,0.35)' }]}>{children}</View>
      </LinearGradient>
    </Pressable>
  );
}

function ToolCoin({ on, ring, danger, label, onPress, children, coin }: { on?: boolean; ring: string; danger?: boolean; coin: [string, string, string]; label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} style={({ pressed }) => [styles.coinSlot, on && { borderColor: ring }, pressed && { transform: [{ scale: 0.92 }] }]}>
      <LinearGradient colors={danger ? ['#FCA5A5', '#DC2626', '#7F1D1D'] : coin} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.coin}>
        <View style={[styles.coinFace, danger && { borderColor: 'rgba(255,255,255,0.35)' }]}>{children}</View>
      </LinearGradient>
    </Pressable>
  );
}

/** The guesses list in the header: three lines of 18 + padding. */
const FEED_H = 3 * 18 + 16;
const styles = StyleSheet.create({
  panelExtra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 6, height: 40 },
  uRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md },
  uBadge: { width: 56, height: 56, borderRadius: 28, padding: 2.5 },
  uBadgeIn: { flex: 1, borderRadius: 26, backgroundColor: '#1A0710', alignItems: 'center', justifyContent: 'center' },
  uBadgeNum: { fontFamily: 'serif', fontWeight: '700', fontSize: 17, lineHeight: 20, includeFontPadding: false },
  uBadgeLbl: { fontFamily: fonts.bold, fontSize: 7.5, lineHeight: 9, letterSpacing: 0.8 },
  uSym: { width: 22, height: 22 },
  uPillRim: { borderRadius: 999, padding: 2.5 },
  uPill: { flex: 1, borderRadius: 999, backgroundColor: '#1A0710', borderWidth: 1, margin: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  uWord: { fontFamily: 'serif', fontWeight: '700', fontSize: 26, lineHeight: 32, letterSpacing: 3, includeFontPadding: false },
  uLetter: { fontFamily: 'serif', fontWeight: '700', textAlign: 'center', includeFontPadding: false, marginBottom: 4 },
  uChoose: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17 },
  uTimer: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  uTimerText: { fontFamily: 'serif', fontWeight: '700', fontSize: 17, lineHeight: 20, color: '#FFFFFF', includeFontPadding: false },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, height: 36, marginBottom: 4 },
  topSide: { width: 72 },
  roundPill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.35)' },
  roundText: { fontFamily: fonts.bold, fontSize: 11.5, lineHeight: 15, color: '#E9D5FF' },
  choosing: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, color: '#FDE68A', textAlign: 'center' },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: '#7E22CE' },
  timerText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#fff' },
  wordWrap: { alignSelf: 'stretch', width: '100%', marginBottom: 7, justifyContent: 'center' },
  wordEdge: { borderRadius: 20, padding: 1.5 },
  wordCard: { borderRadius: 19, paddingHorizontal: 6, paddingVertical: 6, alignItems: 'stretch' },
  wordPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.4)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.16)' },
  wordKey: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  letters: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 3 },
  plainWord: { fontFamily: fonts.display, fontSize: 24, lineHeight: 32, color: '#86EFAC', letterSpacing: 2, paddingHorizontal: 10, includeFontPadding: false },
  letterBox: { alignItems: 'center', justifyContent: 'flex-end' },
  letterLine: { position: 'absolute', left: 1, right: 1, bottom: 0, height: 3, borderRadius: 2, backgroundColor: '#FDE68A' },
  letter: { fontFamily: fonts.display, color: '#FDE68A', textAlign: 'center', includeFontPadding: false, marginBottom: 3 },
  wordLen: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: '#FDE68A', letterSpacing: 1, paddingTop: 5, paddingBottom: 1 },
  canvas: { alignSelf: 'center', borderRadius: 11, overflow: 'hidden', backgroundColor: '#fff' },
  canvasEdge: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 10, borderWidth: 2, borderColor: '#F0ABFC' },
  canvasNote: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 6 },
  canvasNoteText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: '#334155' },
  revealEdge: { borderRadius: 28, padding: 2.5 },
  revealCard: { borderRadius: 26, padding: spacing.lg, alignItems: 'center', gap: 6, overflow: 'hidden' },
  revealClose: { position: 'absolute', right: 12, top: 12, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  revealIcon: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)' },
  revealLabel: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: '#E9D5FF', marginTop: 4 },
  revealPlate: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.4)', borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.6)' },
  revealWord: { fontFamily: fonts.display, fontSize: 32, lineHeight: 40, color: '#FDE68A', letterSpacing: 4 },
  revealSub: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: '#fff', marginTop: 2 },
  trayRim: { marginHorizontal: spacing.md, marginTop: 10, borderRadius: 24, padding: 2 },
  trayRimUltra: { padding: 3, marginTop: 8, shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 10 },
  trayGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%', borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  tray: { paddingVertical: 8, paddingHorizontal: 8, borderRadius: 22, borderWidth: 1 },
  gemSlot: { alignItems: 'center', justifyContent: 'center', borderRadius: 999, borderWidth: 2, borderColor: 'transparent' },
  coinSlot: { flex: 1, aspectRatio: 1, maxWidth: 42, borderRadius: 999, borderWidth: 2.5, borderColor: 'transparent', padding: 1.5 },
  coin: { flex: 1, borderRadius: 999, padding: 2 },
  coinFace: { flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(59,33,6,0.35)' },
  ballRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ball: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.45)' },
  ballOn: { borderColor: '#FDE68A', borderWidth: 3.5, transform: [{ scale: 1.1 }] },
  toolRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  toolSplit: { width: 1, height: 26, marginHorizontal: 1 },
  toolDanger: { backgroundColor: 'rgba(220,38,38,0.75)', borderColor: 'rgba(254,202,202,0.6)' },
  toolBtn: { flex: 1, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)' },
  toolOn: { borderColor: '#FDE68A', backgroundColor: 'rgba(253,230,138,0.22)' },
  playersRow: { paddingHorizontal: spacing.md, gap: 8, paddingTop: 10, paddingBottom: 2 },
  pCard: { width: 150, height: 66, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, borderRadius: 16, borderWidth: 1.5, borderColor: 'transparent' },
  pRing: { borderWidth: 2, borderRadius: 18, padding: 1 },
  pRankBadge: { position: 'absolute', left: -4, top: -4, minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#7E22CE', borderWidth: 1, borderColor: '#fff' },
  pRank: { fontFamily: fonts.bold, fontSize: 9, lineHeight: 12, color: '#fff' },
  pName: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#fff' },
  pScore: { fontFamily: fonts.display, fontSize: 13, lineHeight: 17, color: '#FDE68A' },
  pState: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 3, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1, marginVertical: 2 },
  pStateText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#fff' },
  pPlus: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 13, color: '#4ADE80' },
  guessArea: { marginTop: 6, paddingHorizontal: spacing.md, paddingBottom: 6 },
  feedTurn: { fontFamily: fonts.bold, color: '#FDE68A' },
  feedTop: { flex: 0, height: FEED_H, minHeight: FEED_H, marginTop: 7, marginBottom: 1 },
  feedOne: { flex: 0, minHeight: 26, height: 26, paddingVertical: 0 },
  feed: { flex: 1, minHeight: 56, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(240,171,252,0.25)' },
  // room on the left for the floating chat button
  feedIn: { paddingVertical: 8, paddingRight: 8, paddingLeft: 66, gap: 3 },
  feedLine: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: '#E2E8F0' },
  feedGood: { color: '#4ADE80', fontFamily: fonts.bold },
  feedClose: { color: '#FDE68A', fontFamily: fonts.semibold },
  inputRow: { flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' },
  input: { flex: 1, height: 46, borderRadius: 23, paddingHorizontal: 18, paddingVertical: 0, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.6)', color: '#fff', fontFamily: fonts.medium, fontSize: 15, includeFontPadding: false, textAlignVertical: 'center' },
  chatBtn: { width: 46, height: 46 },
  chatFill: { flex: 1, borderRadius: 23, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  unread: { position: 'absolute', top: -5, right: -5, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 4, backgroundColor: '#EF4444', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  unreadText: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#fff' },
  rowNote: { flex: 1, height: 46, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12, backgroundColor: 'rgba(0,0,0,0.22)' },
  rowNoteIcon: { fontSize: 15, lineHeight: 20 },
  rowNoteChoose: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 10, borderRadius: 23, borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
  rowNoteChooseText: { flex: 1, color: '#FFFFFF', fontFamily: fonts.semibold },
  rowNoteText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.7)' },
  sendBtn: { width: 46, height: 46, borderRadius: 23, overflow: 'hidden', borderWidth: 2, borderColor: '#FFF7D6' },
  sendFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  guessCard: { flex: 1 },
  fakeInput: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: 'rgba(255,255,255,0.75)' },
  gwRoot: { flex: 1 },
  gwBody: { flex: 1, paddingTop: 44, paddingHorizontal: spacing.md, gap: 12 },
  gwTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  gwTimer: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  gwClose: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  gwTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, color: '#fff' },
  gwWordEdge: { borderRadius: 18, padding: 1.5 },
  gwWord: { borderRadius: 17, backgroundColor: '#1E0838', paddingVertical: 6, paddingHorizontal: 14, alignItems: 'center' },
  gwWordText: { fontFamily: fonts.display, fontSize: 26, lineHeight: 34, color: '#FDE68A', letterSpacing: 2 },
  gwLen: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.7)' },
  gwFeed: { height: 58, justifyContent: 'flex-end', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.25)' },
  gwBoxEdge: { borderRadius: 30, padding: 1.5 },
  gwBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 29, backgroundColor: 'rgba(0,0,0,0.35)', paddingLeft: 18, paddingRight: 5, height: 58 },
  gwInput: { flex: 1, fontFamily: fonts.semibold, fontSize: 18, color: '#fff', paddingVertical: 0 },
  gwSend: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden' },
  guessEdge: { borderRadius: 20, padding: 1.6 },
  guessInner: { borderRadius: 18.5, padding: 7, gap: 6 },
  guessHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  guessTimer: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.18)' },
  guessTimerText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 15, color: '#fff' },
  guessTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FDE68A' },
  guessLen: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 15, color: 'rgba(255,255,255,0.75)' },
  guessRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  startBtn: { marginTop: 14, alignSelf: 'stretch', height: 50, borderRadius: 25, overflow: 'hidden', borderWidth: 1.5, borderColor: '#FFF7D6' },
  startFill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  startText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, color: '#3B1D00' },
  gotBar: { marginTop: 8, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(22,163,74,0.35)', borderWidth: 1.5, borderColor: '#4ADE80' },
  gotText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#fff' },
  pickerCard: { borderRadius: 24, padding: spacing.md, backgroundColor: 'rgba(30,10,60,0.96)', borderWidth: 1.5, borderColor: 'rgba(240,171,252,0.5)' },
  pickerTitle: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#fff', textAlign: 'center', marginBottom: 12 },
  pickerGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, padding: 4 },
  pickerDot: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)' },
  pickerOn: { borderColor: '#FDE68A', borderWidth: 4 },
  chooseBack: { flex: 1, backgroundColor: 'rgba(10,2,20,0.7)', justifyContent: 'center', padding: spacing.lg },
  winCard: { width: '100%', maxWidth: 420, borderRadius: 28, elevation: 24, shadowColor: '#FFC400', shadowOpacity: 0.7, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } },
  winFrame: { borderRadius: 28, padding: 4, overflow: 'hidden' },
  winInner: { borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,248,204,0.7)' },
  winRaysWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center' },
  winContent: { alignItems: 'center', padding: spacing.lg, paddingTop: spacing.md },
  winTimer: { position: 'absolute', right: 12, top: 12, zIndex: 5, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(28,6,58,0.75)', borderWidth: 2, borderColor: '#FDE68A' },
  winTitle: { fontFamily: 'LuckiestGuy_400Regular', fontSize: 27, lineHeight: 36, paddingTop: 4, textAlign: 'center', color: '#FFD43B', letterSpacing: 0.5, includeFontPadding: false, textShadowColor: 'rgba(255,196,0,0.75)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 14 },
  sparkle: { position: 'absolute', color: '#FFF3B0', textShadowColor: '#FFC400', textShadowRadius: 8 },
  glint: { position: 'absolute', top: -80, bottom: -80, width: 90 },
  chooseSub: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  chooseTimerText: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, color: '#FDE68A' },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 62, paddingLeft: 10, paddingRight: 10, borderRadius: 18, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(253,230,138,0.75)' },
  choiceNum: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  choiceNumText: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, color: '#3B1D00' },
  choiceText: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: '#fff', letterSpacing: 0.6, textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  choiceLen: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 15, color: '#FDE68A' },
  choiceGo: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5B700', borderWidth: 1.5, borderColor: '#FFF1A8' },
});

/** Whose turn it is: gold for me, glass for the others. */
function TurnChip({ mine, text, sub, accent }: { mine: boolean; text: string; sub?: string; accent: string }) {
  return (
    <View style={{ alignSelf: 'center', marginTop: 6, marginBottom: 6 }}>
      <LinearGradient
        colors={mine ? ['#FFF1A8', '#F5B700', '#D97706'] : ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.06)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: mine ? '#FDE68A' : accent + '88' }}
      >
        <T style={{ fontSize: 15, lineHeight: 19 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>{mine ? '✏️' : '👀'}</T>
        <T style={{ color: mine ? '#3B1D08' : '#fff', fontWeight: '800', fontSize: 13.5, lineHeight: 18 }} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {text}
        </T>
        {sub ? (
          <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: mine ? 'rgba(59,29,8,0.16)' : 'rgba(255,255,255,0.12)' }}>
            <T style={{ color: mine ? '#3B1D08' : '#E5E7EB', fontWeight: '700', fontSize: 11.5, lineHeight: 15 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>{sub}</T>
          </View>
        ) : null}
      </LinearGradient>
    </View>
  );
}

const TOPBAR_H = 62;

/** The top card: round badge · whose turn (+ letters) · ring timer, in the board's own rim and colours. */
function DrawTopBar({ ui, round, mine, text, sub, seconds, maxSeconds, clockOn, done, onBack, children, compact }: { ui: ReturnType<typeof drawUiOf>; round: string; mine: boolean; text: string; sub?: string; seconds: number; maxSeconds: number; clockOn: boolean; done: boolean; onBack: () => void; children?: React.ReactNode; /** keyboard up: only the word + guesses */ compact?: boolean }) {
  const { t } = useTranslation();
  const low = clockOn && seconds <= 10;
  const R = 19;
  return (
    <View nativeID="drawTop" style={{ paddingHorizontal: spacing.md, marginBottom: 6 }}>
      <LinearGradient colors={ui.rim} locations={[0, 0.35, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 18, padding: 1.5 }}>
        {/* the app theme's card look, the same as every party game's top bar (owner, 2026-12-29) */}
        <View style={{ borderRadius: 16.5, overflow: 'hidden' }}>
        <GlassSheen radius={16.5} />
        {compact ? null : (
        <View style={{ height: TOPBAR_H - 9, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 8 }}>
          <BackButton onPress={onBack} />
          {/* whose turn */}
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' }}>
              <T style={{ fontSize: 14, lineHeight: 18 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>{mine ? '✏️' : '👀'}</T>
              <T style={{ flexShrink: 1, color: mine ? ui.letter : '#FFFFFF', fontFamily: fonts.bold, fontSize: 14, lineHeight: 18 }} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {text}
              </T>
            </View>
            <T style={{ color: ui.letter, opacity: 0.85, fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 }} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {`${t('party.draw.roundShort')} ${round}${sub ? ` · ${sub}` : ''}`}
            </T>
          </View>
          <RingTimer ui={ui} seconds={seconds} maxSeconds={maxSeconds} clockOn={clockOn} done={done} />
        </View>
        )}
        {children ? (
          <>
            {compact ? null : <View style={{ height: StyleSheet.hairlineWidth * 2, marginHorizontal: 12, backgroundColor: ui.rim[1], opacity: 0.55, marginBottom: 6 }} />}
            <View style={{ paddingHorizontal: 6, paddingBottom: 7, paddingTop: compact ? 7 : 0 }}>{children}</View>
          </>
        ) : null}
        </View>
      </LinearGradient>
    </View>
  );
}

/** The round timer: a ring that empties in the board's colours (red in the last 10 s). */
function RingTimer({ ui, seconds, maxSeconds, clockOn, done }: { ui: ReturnType<typeof drawUiOf>; seconds: number; maxSeconds: number; clockOn: boolean; done: boolean }) {
  const low = clockOn && seconds <= 10;
  const R = 19;
  return (
        <View style={{ width: 2 * R + 4, height: 2 * R + 4, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={2 * R + 4} height={2 * R + 4} style={StyleSheet.absoluteFill}>
            <Circle cx={R + 2} cy={R + 2} r={R} fill={ui.pill[1]} stroke={ui.rim[1]} strokeWidth={1.5} />
            <Circle cx={R + 2} cy={R + 2} r={R - 4} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={3} />
            {clockOn ? (
              <Circle
                cx={R + 2}
                cy={R + 2}
                r={R - 4}
                fill="none"
                stroke={low ? '#EF4444' : ui.arc}
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray={[2 * Math.PI * (R - 4) * Math.max(0, Math.min(1, seconds / Math.max(1, maxSeconds))), 999]}
                transform={`rotate(-90 ${R + 2} ${R + 2})`}
              />
            ) : null}
          </Svg>
          {clockOn ? (
            <T style={{ color: low ? '#FCA5A5' : ui.letter, fontFamily: fonts.bold, fontSize: 14, lineHeight: 18 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>{seconds}</T>
          ) : (
            <Ionicons name={done ? 'checkmark' : 'hourglass'} size={16} color={ui.rim[1]} />
          )}
        </View>
  );
}

/** A short pop-up over the board when my drawing turn starts: pencil medallion, title and the word. */
function DrawTurnBanner({ word, accent }: { word: string; accent: string }) {
  const { t } = useTranslation();
  const a = useRef(new Animated.Value(0)).current;
  const [gone, setGone] = useState(false);
  useEffect(() => {
    Animated.sequence([
      Animated.spring(a, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
      Animated.delay(700),
      Animated.timing(a, { toValue: 2, duration: 260, useNativeDriver: true }),
    ]).start(() => setGone(true));
  }, [a]);
  if (gone) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View
        style={{
          opacity: a.interpolate({ inputRange: [0, 0.4, 1, 2], outputRange: [0, 1, 1, 0] }),
          transform: [{ scale: a.interpolate({ inputRange: [0, 1, 2], outputRange: [0.6, 1, 1.08] }) }],
        }}
      >
        <LinearGradient colors={['#FFF1A8', '#F5B700', '#B45309']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 2.5, borderRadius: 22, shadowColor: '#F5B700', shadowOpacity: 0.7, shadowRadius: 18, elevation: 14 }}>
          <LinearGradient colors={[heroGradient[2], heroGradient[0]]} style={{ borderRadius: 20, paddingHorizontal: 26, paddingVertical: 16, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: accent + '66' }}>
            <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFBEB' }}>
              <T style={{ fontSize: 28, lineHeight: 34 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>✏️</T>
            </LinearGradient>
            <T style={{ color: '#FDE68A', fontWeight: '900', fontSize: 20, lineHeight: 26, letterSpacing: 0.6 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.draw.yourDrawing').toUpperCase()}
            </T>
            {word && !word.includes('_') ? (
              <T style={{ color: '#fff', fontWeight: '700', fontSize: 15, lineHeight: 20 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.draw.drawThis', { word: word.toUpperCase() })}
              </T>
            ) : null}
          </LinearGradient>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}
