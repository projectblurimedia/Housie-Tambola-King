import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import type { PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { LUDO_HOME, LUDO_STARS, LUDO_TRACK, LUDO_YARD, ludoCell, ludoOptions, ludoPath, ludoSafe, ludoSquare } from '@/game/engine/ludo';
import { useAfterOpen } from '@/hooks/useAfterOpen';
import { LudoBoardArt, LUDO_MARGIN, ludoBoardPic } from './LudoArt';
import { ShineSweep } from './Premium';
import { ludoLook, sideColors } from './ludoLooks';
import { LudoCoin } from './LudoCoin';
import { Ionicons } from '@expo/vector-icons';
import { Die3D } from './Die3D';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { DIE_BOX, ULTRA_COINS, ULTRA_COIN_BOX, ULTRA_DICE } from '@/theme/ultraPieces';
import { LinearGradient } from 'expo-linear-gradient';
import { type DockPlayer } from './GameDock';
import { LeftBadge, SEAT_WIN_MS, SeatCelebration, WonBadge, useSeatWins } from './SeatWin';

const STEP_MS = 150;
/** Die skin for each premium board (Die3D DIE_SKINS index); packs use their own die (20 + i). */
const LOOK_DIE = [0, 9, 2, 0, 4, 16, 10, 2, 9, 16, 14];
export const ludoDie = (look: number) => (look >= 11 ? 20 + (look - 11) : LOOK_DIE[look] ?? 0);

type Last = { userId: string; token: number; from: number; to: number; roll?: number; captured?: { userId: string; token: number; from: number }[]; at: number };
type Rolled = { userId: string; roll: number; lost?: boolean; none?: boolean; at: number };

/**
 * Royal Pachisi live: the board turned so my yard sits bottom-left, the four tokens of each player
 * (glossy pawns standing upright), the die in the dock under it. A move walks square by square,
 * a capture sends the caught token flying back to its yard. On my turn after a roll, the tokens I
 * can move pulse — tap one.
 */
export function LudoBoard({
  state,
  seconds,
  busy,
  onRoll,
  onMove,
  onWinShown,
}: {
  state: PartyState;
  seconds: number;
  busy: boolean;
  onRoll: () => void;
  onMove: (token: number) => Promise<boolean>;
  onWinShown: () => void;
}) {
  const { t } = useTranslation();
  const g = state.game;
  const s = g.state as PartyState['game']['state'] & { tokens?: Record<string, number[]>; sides?: Record<string, number>; rolled?: Rolled; last?: Last | null; stars?: boolean };
  const lookNo = Number(g.options?.look ?? 0) || 0;
  const look = ludoLook(lookNo);
  const colors = sideColors(look);
  const { width } = useWindowDimensions();
  const size = Math.min(width - 14, 440);
  const m = size * LUDO_MARGIN;
  const cell = (size - 2 * m) / 15;
  const pawnSize = cell * 0.86;
  const opened = useAfterOpen();
  // The board first, then its coins (owner, 2027-01-02): a ready-made picture shows at once; the coins wait for it.
  const boardPic = ludoBoardPic(lookNo, s.stars !== false);
  const [boardShown, setBoardShown] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setBoardShown(true), 900); // never without coins, even if onLoad is missed
    return () => clearTimeout(id);
  }, []);
  const coinsReady = boardPic != null ? boardShown : opened;
  const me = state.me.userId;
  const order: string[] = (s.order as string[] | undefined) ?? [];
  const sides = s.sides ?? {};
  const tokens = s.tokens ?? {};
  const mySide = sides[me];
  // My yard always bottom-left (side 3's corner, like Ludo King): turn the board by quarter turns.
  // Ultra pack boards are pictures with upright symbols (hearts, lips, crowns …): the centre and the
  // safe squares are drawn again on top, turned back, so their symbols stay upright (UprightPatches).
  const upright = look.ultra != null;
  const turn = mySide === undefined ? 0 : ((3 - mySide + 4) % 4) * 90;
  const isMyTurn = s.turn === me;
  const outOf = (uid: string) => !state.players.find((p) => p.userId === uid)?.active;

  // ---------- where each token is drawn
  const key = (uid: string, i: number) => `${uid}:${i}`;
  const centreOf = (side: number, prog: number, i: number, stack: number, n: number) => {
    let cx: number;
    let cy: number;
    if (prog === -1) {
      // Waiting coins sit exactly on the board's own yard spots (ultra boards draw them in other places).
      const [r, c] = LUDO_YARD[side];
      const [dx, dy] = yardSpot(look.ultra, side, i);
      cx = m + (c + 3 + dx) * cell;
      cy = m + (r + 3 + dy) * cell;
    } else if (prog >= LUDO_HOME) {
      // Home: a little cluster in this side's wedge of the centre.
      const dir = [
        [-1, 0],
        [0, -1],
        [1, 0],
        [0, 1],
      ][side];
      const off = (i - 1.5) * 0.32;
      cx = m + (7.5 + dir[0] * 0.9 + (dir[1] !== 0 ? off : 0)) * cell;
      cy = m + (7.5 + dir[1] * 0.9 + (dir[0] !== 0 ? off : 0)) * cell;
    } else {
      const [r, c] = ludoCell(side, prog)!;
      cx = m + (c + 0.5) * cell;
      cy = m + (r + 0.5) * cell;
      if (n > 1) {
        // Side by side across the screen (like stacked notifications), whatever way the board is turned.
        const ox = (stack - (n - 1) / 2) * cell * (n > 2 ? 0.26 : 0.34);
        const a = (-turn * Math.PI) / 180;
        cx += Math.cos(a) * ox;
        cy += Math.sin(a) * ox;
      }
    }
    return { cx, cy };
  };
  const scaleFor = (prog: number, n: number) => (prog >= LUDO_HOME ? 0.55 : n === 2 ? 0.66 : n === 3 ? 0.54 : n >= 4 ? 0.46 : 1);
  // Flat coins centred exactly in their square.
  const xy = (cx: number, cy: number) => ({ x: cx - pawnSize / 2, y: cy - pawnSize / 2 });

  /** The positions now (tokens on one square share it). */
  const layout = useMemo(() => {
    const out: Record<string, { cx: number; cy: number; sc: number }> = {};
    const groups = new Map<string, string[]>();
    for (const uid of order) {
      (tokens[uid] ?? [-1, -1, -1, -1]).forEach((p, i) => {
        if (p < 0 || p >= LUDO_HOME) return;
        const c = ludoCell(sides[uid] ?? 0, p)!;
        const k = `${c[0]}:${c[1]}`;
        groups.set(k, [...(groups.get(k) ?? []), key(uid, i)]);
      });
    }
    for (const uid of order) {
      (tokens[uid] ?? [-1, -1, -1, -1]).forEach((p, i) => {
        const side = sides[uid] ?? 0;
        let stack = 0;
        let n = 1;
        if (p >= 0 && p < LUDO_HOME) {
          const c = ludoCell(side, p)!;
          const list = groups.get(`${c[0]}:${c[1]}`) ?? [];
          n = list.length;
          stack = list.indexOf(key(uid, i));
        }
        const { cx, cy } = centreOf(side, p, i, stack, n);
        out[key(uid, i)] = { cx, cy, sc: scaleFor(p, n) };
      });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(tokens), JSON.stringify(sides), size]);

  // ---------- the die
  const [rolling, setRolling] = useState(false);
  const [landedAt, setLandedAt] = useState<number | undefined>(s.rolled?.at);
  const rolledAt = s.rolled?.at;
  useEffect(() => {
    setRolling(false);
  }, [rolledAt]);
  useEffect(() => {
    if (!busy && rolling) {
      const id = setTimeout(() => setRolling(false), 4000);
      return () => clearTimeout(id);
    }
  }, [busy, rolling]);
  const landed = landedAt === rolledAt;
  // After the die lands the roll stays with its player for a moment, so everyone sees the number
  // before the next player's turn (and timer) shows (owner, 2026-12-23).
  const [heldAt, setHeldAt] = useState<number | undefined>(s.rolled?.at);
  useEffect(() => {
    if (!landed || rolledAt === undefined || heldAt === rolledAt) return;
    const id = setTimeout(() => setHeldAt(rolledAt), 1100);
    return () => clearTimeout(id);
  }, [landed, rolledAt, heldAt]);
  const holding = heldAt !== rolledAt;

  // Safety: a die that never reports landing (it moved on to the next corner) counts as landed.
  useEffect(() => {
    if (landed || rolledAt === undefined) return;
    const id = setTimeout(() => setLandedAt(rolledAt), 2600);
    return () => clearTimeout(id);
  }, [landed, rolledAt]);

  const anims = useRef<Record<string, Animated.ValueXY>>({});
  const scales = useRef<Record<string, Animated.Value>>({});
  const lifts = useRef<Record<string, Animated.Value>>({});
  for (const k of Object.keys(layout)) {
    if (!anims.current[k]) anims.current[k] = new Animated.ValueXY(xy(layout[k].cx, layout[k].cy));
    if (!scales.current[k]) scales.current[k] = new Animated.Value(layout[k].sc);
    if (!lifts.current[k]) lifts.current[k] = new Animated.Value(0);
  }
  const [moving, setMoving] = useState<string | null>(null);
  const seenMove = useRef<number | undefined>(s.last?.at);
  const finishing = g.status === 'finished';

  // A new move: walk it square by square, then send caught tokens home, then settle everyone.
  useEffect(() => {
    const last = s.last;
    const settle = () => {
      for (const k of Object.keys(layout)) {
        Animated.parallel([
          Animated.timing(anims.current[k], { toValue: xy(layout[k].cx, layout[k].cy), duration: 180, useNativeDriver: true }),
          Animated.timing(scales.current[k], { toValue: layout[k].sc, duration: 180, useNativeDriver: true }),
        ]).start();
      }
    };
    if (!last || last.at === seenMove.current) {
      if (!moving) settle();
      return;
    }
    // The coin moves only once the die has finished rolling (owner, 2026-12-23).
    if (!landed) return;
    seenMove.current = last.at;
    const k = key(last.userId, last.token);
    const side = sides[last.userId] ?? 0;
    const steps = ludoPath(last.from, last.to);
    const v = anims.current[k];
    if (!v) return settle();
    setMoving(k);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const seq = steps.map((p) => {
      const { cx, cy } = centreOf(side, p, last.token, 0, 1);
      return Animated.parallel([
        Animated.timing(v, { toValue: xy(cx, cy), duration: STEP_MS, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(lifts.current[k], { toValue: 1, duration: STEP_MS / 2, useNativeDriver: true }),
          Animated.timing(lifts.current[k], { toValue: 0, duration: STEP_MS / 2, useNativeDriver: true }),
        ]),
      ]);
    });
    steps.forEach((_, i) => timers.push(setTimeout(() => playGameSound('step'), i * STEP_MS)));
    Animated.timing(scales.current[k], { toValue: 1, duration: 120, useNativeDriver: true }).start();
    Animated.sequence(seq).start(() => {
      const caught = last.captured ?? [];
      const sq = ludoSquare(side, last.to);
      if (caught.length) playGameSound('cut');
      else if (last.to >= LUDO_HOME) playGameSound('home');
      else if (sq !== null && ludoSafe(sq, s.stars !== false)) playGameSound('safe'); // a safe square: the shield chime
      const back = caught.map((c) => {
        const ck = key(c.userId, c.token);
        const cv = anims.current[ck];
        if (!cv) return null;
        const { cx, cy } = centreOf(sides[c.userId] ?? 0, -1, c.token, 0, 1);
        return Animated.timing(cv, { toValue: xy(cx, cy), duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
      });
      Animated.parallel(back.filter(Boolean) as Animated.CompositeAnimation[]).start(() => {
        setMoving(null);
        settle();
        if (finishing) timers.push(setTimeout(onWinShown, SEAT_WIN_MS + 300));
      });
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.last?.at, layout, landed]);
  // Nothing to walk when the game is already over: let the result show.
  useEffect(() => {
    if (finishing && (!s.last || s.last.to < LUDO_HOME)) onWinShown();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishing]);

  const canRoll = isMyTurn && g.phase === 'roll' && !rolling && !moving && !(!!s.last && s.last.at !== seenMove.current) && landed && !holding && g.status === 'playing';
  const roll = () => {
    if (!canRoll) return;
    setRolling(true);
    onRoll();
  };

  // ---------- my moves
  const [sent, setSent] = useState<number | null>(null);
  useEffect(() => setSent(null), [s.last?.at, rolledAt]);
  const myOptions = isMyTurn && g.phase === 'move' && landed && !moving && sent === null ? ludoOptions(tokens[me] ?? [], Number(s.roll) || 0) : [];
  const movable = new Set(myOptions.map((o) => o.token));
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!movable.size) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 480, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 480, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(0);
    };
  }, [movable.size, pulse]);
  const pulse2 = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!canRoll) return;
    const loop = Animated.loop(Animated.sequence([Animated.timing(pulse2, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(pulse2, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    loop.start();
    return () => {
      loop.stop();
      pulse2.setValue(0);
    };
  }, [canRoll, pulse2]);
  const ringD = Math.max(pawnSize * 1.3, upright ? cell * ULTRA_COIN_BOX[look.ultra!] * 1.02 : 0);
  const pick = async (i: number) => {
    if (!movable.has(i)) return;
    setSent(i);
    const ok = await onMove(i);
    if (!ok) setSent(null);
  };

  const nameOf = (uid?: string) => (uid === me ? t('party.you') : state.players.find((p) => p.userId === uid)?.name ?? '');
  // The turn passes only after the die has landed AND the coin has finished walking (owner, 2026-12-23):
  // a move that has arrived but not started walking yet still belongs to its player.
  const pendingMove = !!s.last && s.last.at !== seenMove.current;
  const shownTurn = (moving || pendingMove) && s.last ? s.last.userId : holding && s.rolled ? s.rolled.userId : s.turn;
  const turnSettled = shownTurn === s.turn;
  const status = useMemo(() => {
    const r = s.rolled;
    if (!r) return t('party.ludo.start');
    if (r.lost) return t('party.ludo.threeSixes', { name: nameOf(r.userId) });
    if (r.none) return t('party.ludo.noMove', { name: nameOf(r.userId), roll: r.roll });
    if (r.userId === me && movable.size) return t('party.ludo.tapToken');
    return t('party.ludo.rolled', { name: nameOf(r.userId), roll: r.roll });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.rolled?.at, movable.size, me]);

  const dockPlayers: DockPlayer[] = order.flatMap((uid) => {
    const p = state.players.find((x) => x.userId === uid);
    if (!p) return [];
    return [
      {
        userId: uid,
        name: nameOf(uid),
        avatarKey: p.avatarKey,
        color: colors[sides[uid] ?? 0],
        value: outOf(uid) ? t('party.board.out') : g.rounds > 1 ? `🏆 ${s.wins?.[uid] ?? 0}` : '',
        misses: s.misses?.[uid] ?? 0,
        out: outOf(uid),
      },
    ];
  });

  // ---------- the four corners (like a Ludo table): each player beside their own yard; the die sits
  // at the corner of whoever's turn it is and is tapped there (owner, 2026-12-23).
  // all four home, in order; their own celebration plays on their card once the coin has walked home
  const doneIds: string[] = (s as { done?: string[] }).done ?? [];
  const homeIds = finishing && s.last && s.last.to >= LUDO_HOME && !doneIds.includes(s.last.userId) ? [...doneIds, s.last.userId] : doneIds;
  const [wins, winDone] = useSeatWins(homeIds, `${g.id}:${g.roundNo}`, landed && !moving && (!s.last || s.last.at === seenMove.current));
  const q = mySide === undefined ? 0 : (3 - mySide + 4) % 4;
  const atCorner = (corner: number) => dockPlayers.find((p) => ((sides[p.userId] ?? 0) + q) % 4 === corner);
  const corners = (leftCorner: number, rightCorner: number) => (
    <View style={[styles.cornerRow, { width: size }]}>
      {[leftCorner, rightCorner].map((corner, idx) => {
        const p = atCorner(corner);
        const side = idx === 0 ? 'left' : 'right';
        const active = !!p && p.userId === shownTurn;
        const mine = p?.userId === me;
        const dieSlot = (
          <Pressable onPress={roll} disabled={!(active && mine && canRoll) || busy} style={styles.dieSlot} accessibilityLabel={t('party.board.tapRoll')}>
            {active ? (
              <>
                {/* only the die grows and shrinks a little when it is mine to roll (owner, 2027-01-02) */}
                <Animated.View style={{ transform: [{ scale: pulse2.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) }] }}>
                {upright ? (
                  // a real 3D tumble with the pack's approved faces (owner, 2027-01-01: the flat die only
                  // swapped numbers while it turned, which looked fake)
                  <Die3D
                    value={s.rolled?.roll ?? 6}
                    rollKey={rolledAt}
                    rolling={rolling}
                    size={DIE}
                    lift={0.3}
                    pics={{ faces: ULTRA_DICE[look.ultra!], box: DIE_BOX }}
                    onStart={() => playGameSound('dice')}
                    onLanded={() => {
                      setLandedAt(rolledAt);
                      if (s.rolled?.roll === 6 && s.rolled.userId === me) playGameSound('lucky');
                    }}
                  />
                ) : (
                  <Die3D
                    value={s.rolled?.roll ?? 6}
                    rollKey={rolledAt}
                    rolling={rolling}
                    size={DIE}
                    lift={0.3}
                    design={ludoDie(lookNo)}
                    onStart={() => playGameSound('dice')}
                    onLanded={() => {
                      setLandedAt(rolledAt);
                      if (s.rolled?.roll === 6 && s.rolled.userId === me) playGameSound('lucky');
                    }}
                  />
                )}
                </Animated.View>
                {!moving && turnSettled && !rolling && landed && !holding && sent === null ? (
                  <View pointerEvents="none" style={styles.secsBadge}>
                    <T style={styles.secsText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>{seconds}</T>
                  </View>
                ) : null}
              </>
            ) : (
              <Ionicons name="cube-outline" size={30} color="rgba(255,255,255,0.25)" />
            )}
          </Pressable>
        );
        // Name and die in ONE card per player (owner, 2026-12-23): the card lights up gold on their turn.
        return (
          <View key={corner} style={styles.corner}>
            {p ? (
              <SeatCard p={p} active={active} me={mine} side={side} die={dieSlot} place={homeIds.indexOf(p.userId) + 1} w={Math.floor((size - 8) / 2)} won={wins.includes(p.userId)} onWonDone={() => winDone(p.userId)} left={!state.players.find((x) => x.userId === p.userId)?.active} />
            ) : null}
          </View>
        );
      })}
    </View>
  );

  return (
    <View>
      {g.rounds > 1 ? (
        <View style={styles.seriesPill}>
          <T variant="smallBold" color="#FDE68A" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            🏆 {t('party.board.gameOf', { n: g.roundNo, total: g.rounds })}
          </T>
        </View>
      ) : null}
      {corners(0, 1)}
      <View style={{ marginHorizontal: -spacing.lg, alignItems: 'center' }}>
      <View style={[styles.boardWrap, { width: size, height: size }]}>
        <View style={{ width: size, height: size, transform: [{ rotate: `${turn}deg` }] }}>
          {boardPic != null || opened ? (
            <>
              {boardPic != null ? (
                <Image source={boardPic} resizeMethod="scale" fadeDuration={0} onLoad={() => setBoardShown(true)} style={{ width: size, height: size, borderRadius: size * 0.035 }} />
              ) : (
                <LudoBoardArt size={size} lookNo={lookNo} stars={s.stars !== false} idPrefix="game" />
              )}
              {upright && turn ? <UprightPatches u={look.ultra!} size={size} m={m} cell={cell} turn={turn} stars={s.stars !== false} /> : null}
            </>
          ) : (
            <View style={[styles.wait, { width: size, height: size, backgroundColor: look.bg }]}>
              <ActivityIndicator color="#fff" />
            </View>
          )}
          {/* Tokens: drawn in row order so lower ones stand in front */}
          {(coinsReady ? order : []).flatMap((uid) =>
            (tokens[uid] ?? [-1, -1, -1, -1]).map((_, i) => {
              const k = key(uid, i);
              const c = colors[sides[uid] ?? 0];
              const can = uid === me && movable.has(i);
              const v = anims.current[k];
              if (!v) return null;
              return (
                <Animated.View
                  key={k}
                  style={[
                    styles.token,
                    {
                      zIndex: moving === k ? 50 : can ? 40 : 10,
                      opacity: outOf(uid) ? 0.35 : 1,
                      transform: [
                        ...v.getTranslateTransform(),
                        { rotate: `${-turn}deg` },
                        { translateY: lifts.current[k].interpolate({ inputRange: [0, 1], outputRange: [0, -cell * 0.3] }) },
                        { scale: scales.current[k] },
                      ],
                    },
                  ]}
                >
                  <Pressable onPress={() => pick(i)} disabled={!can} hitSlop={6}>
                    {can ? (
                      // a bright still ring just outside the coin; the coin itself grows and shrinks a little
                      <View pointerEvents="none" style={[styles.ring, { width: ringD, height: ringD, borderRadius: ringD / 2, left: (pawnSize - ringD) / 2, top: (pawnSize - ringD) / 2 }]} />
                    ) : null}
                    <Animated.View style={can ? { transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.1] }) }] } : undefined}>
                    <LudoCoin color={c.hex} dark={c.dark} size={pawnSize} glow={uid === shownTurn} pic={upright ? ULTRA_COINS[look.ultra!][sides[uid] ?? 0] : undefined} picSide={upright ? cell * ULTRA_COIN_BOX[look.ultra!] * (pawnSize / cell / 0.86) : undefined} />
                    </Animated.View>
                  </Pressable>
                </Animated.View>
              );
            }),
          )}
        </View>
      </View>
      </View>

      {corners(3, 2)}
      <View style={styles.statusRow}>
        <T variant="smallBold" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {rolling ? t('party.board.rolling') : canRoll ? t('party.board.yourTurnRoll') : status}
        </T>
      </View>
    </View>
  );
}

/** The die itself is big (42 px) in the same small pad as before (owner, 2027-01-02: bigger die, not a bigger pad). */
const DIE = 72;

/** In the lobby, unseen: loads the board, coin and die pictures, so the board stands the moment the game starts. */
export const LudoPreload = React.memo(function LudoPreload({ lookNo, stars }: { lookNo: number; stars: boolean }) {
  const { width } = useWindowDimensions();
  const size = Math.min(width - 14, 440);
  const pic = ludoBoardPic(lookNo, stars);
  const u = ludoLook(lookNo).ultra;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: 1, height: 1, overflow: 'hidden', opacity: 0.01 }}>
      {pic != null ? <Image source={pic} resizeMethod="scale" fadeDuration={0} style={{ width: size, height: size }} /> : null}
      {u != null ? [...ULTRA_COINS[u], ...ULTRA_DICE[u]].map((src, i) => <Image key={i} source={src} resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', width: 40, height: 40 }} />) : null}
    </View>
  );
});

/** Where waiting coin i sits in a yard, in cells from the yard's centre (measured on each ultra board). */
function yardSpot(u: number | undefined, side: number, i: number): [number, number] {
  const cardinal = (r: number): [number, number] => ([[0, -r], [-r, 0], [r, 0], [0, r]] as [number, number][])[i];
  const diag = (d: number): [number, number] => [i % 2 === 0 ? -d : d, i < 2 ? -d : d];
  if (u === 2) return cardinal(1.05); // Royal Gold: round yard, four spots in a cross
  if (u === 4) return cardinal(1.94); // Galaxy: four portals in a diamond
  if (u === 3) return diag(0.81); // Frozen: four hexagons close together
  if (u === 14) return cardinal(1.008); // Thunder Storm: diamond yard, four spots in a cross
  if (u != null && u >= 7) return diag(0.72); // the 2026-12-24 packs: four spots round the yard centre
  // Black Diamond: the holes measured on the approved picture sit 1.16 / 0.84 cells from the yard centre
  if (u === 5) return [i % 2 === 0 ? -1.16 : 0.84, i < 2 ? -1.16 : 0.84];
  return diag(1);
}

/**
 * On a turned ultra board: the centre medallion and every safe square drawn again from the upright
 * picture and turned back, so their symbols stand straight whichever corner is mine.
 */
// Each approved board's centre medallion, in cells (measured from the pictures), so the whole piece stands upright.
// the 2026-12-24 packs: only the round middle medallion (their coloured pointers must not turn)
const CENTRE_D = [2.35, 2.2, 1.6, 2.15, 2.15, 2.15, 1.55, 1.62, 1.62, 1.62, 1.62, 1.62, 1.62, 1.62, 1.62];
const UprightPatches = React.memo(function UprightPatches({ u, size, m, cell, turn, stars }: { u: number; size: number; m: number; cell: number; turn: number; stars: boolean }) {
  const src = ULTRA_ART[u].ludo;
  // Start squares keep their arrows turned with the board (they show the way to go); only the symbol squares are redrawn.
  const squares = stars ? LUDO_STARS : [];
  const patch = (key: string, cx: number, cy: number, d: number, round: boolean) => (
    <View key={key} pointerEvents="none" style={{ position: 'absolute', left: cx - d / 2, top: cy - d / 2, width: d, height: d, borderRadius: round ? d / 2 : cell * 0.08, overflow: 'hidden', transform: [{ rotate: `${-turn}deg` }] }}>
      <Image source={src} resizeMethod="scale" fadeDuration={0} style={{ position: 'absolute', left: -(cx - d / 2), top: -(cy - d / 2), width: size, height: size }} />
    </View>
  );
  return (
    <>
      {squares.map((sq) => {
        const [r, c] = LUDO_TRACK[sq];
        return patch('s' + sq, m + (c + 0.5) * cell, m + (r + 0.5) * cell, cell * 0.98, false);
      })}
      {patch('centre', m + 7.5 * cell, m + 7.5 * cell, cell * CENTRE_D[u], u !== 6)}
    </>
  );
});

/**
 * One card per player (owner, 2026-12-23): a dark glass card with the player's colour as a band along
 * the outer edge and a fine coloured rim, the photo in a ring of that colour, the first name, hearts and
 * 🏠 count, and the die on its own inset pad (bigger die). Gold rim + glow on their turn.
 */
function SeatCard({ p, active, me, side, die, place = 0, left = false, w, won, onWonDone }: { w: number; won: boolean; onWonDone: () => void; p: DockPlayer; active: boolean; me: boolean; side: 'left' | 'right'; die: React.ReactNode; place?: number; left?: boolean }) {
  const { t } = useTranslation();
  const rtl = side === 'right';
  return (
    <LinearGradient
      colors={active ? ['#FFF7CC', '#F5B700', '#B87400', '#FFE27A'] : ['transparent', 'transparent']}
      start={{ x: rtl ? 1 : 0, y: 0 }}
      end={{ x: rtl ? 0 : 1, y: 1 }}
      style={[styles.seatRim, active && styles.seatRimOn, p.out && { opacity: 0.45 }]}
    >
      <LinearGradient colors={['#1C1528', '#0D0A14']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[styles.seatBody, rtl && { flexDirection: 'row-reverse' }]}>
        <LinearGradient
          pointerEvents="none"
          colors={[p.color.hex + 'AA', p.color.hex + '00']}
          start={{ x: rtl ? 1 : 0, y: 0.5 }}
          end={{ x: rtl ? 0.45 : 0.55, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0)']} style={styles.seatGloss} />
        {active ? <ShineSweep every={1600} /> : null}
        <View style={[styles.seatInfo, rtl && { flexDirection: 'row-reverse' }]}>
          <View style={[styles.seatAvatar, { borderColor: p.color.hex }]}>
            <Avatar avatarKey={p.avatarKey} size={30} />
          </View>
          <View style={{ flex: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
            <T style={styles.seatName} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {me ? t('party.you') : p.name.trim().split(/\s+/)[0]}
            </T>
            <View style={[styles.seatLine, rtl && { flexDirection: 'row-reverse' }]}>
              {place ? (
                // all four home (play on): their place
                <WonBadge place={place} small />
              ) : left ? (
                <LeftBadge label={t('party.leftGame')} small />
              ) : p.out ? null : (
                [0, 1, 2].map((i) => <Ionicons key={i} name="heart" size={9} color={i < 3 - p.misses ? '#FB7185' : 'rgba(255,255,255,0.2)'} />)
              )}
              {p.value ? (
                <T style={styles.seatValue} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {p.value}
                </T>
              ) : null}
            </View>
          </View>
        </View>
        <View style={[styles.diePad, active && { borderColor: 'rgba(250,204,21,0.6)' }]}>{die}</View>
        <SeatCelebration uid={p.userId} avatarKey={p.avatarKey} mine={me} on={won} w={w} h={75} onDone={onWonDone} />
      </LinearGradient>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  placeTag: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 8, backgroundColor: 'rgba(250,204,21,0.22)', borderWidth: 1, borderColor: 'rgba(253,224,71,0.7)' },
  placeText: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 14, color: '#FDE68A' },
  boardWrap: { alignSelf: 'center', borderRadius: 14, overflow: 'visible', marginTop: spacing.xs, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  wait: { alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  token: { position: 'absolute', left: 0, top: 0 },
  ring: { position: 'absolute', borderWidth: 2.5, borderColor: '#FFE600', backgroundColor: 'rgba(255,230,0,0.55)' },
  yardAvatar: { position: 'absolute', width: 30, height: 30, borderRadius: 15, overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF' },
  cornerRow: { alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginVertical: 6 },
  corner: { flex: 1, minHeight: 74 },
  seatRim: { flex: 1, borderRadius: 18, padding: 1.5 },
  seatRimOn: { padding: 2, shadowColor: '#FACC15', shadowOpacity: 0.85, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  seatBody: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 4, borderRadius: 16.5, overflow: 'hidden' },
  seatGloss: { position: 'absolute', left: 0, right: 0, top: 0, height: '50%' },
  seatInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 2 },
  seatAvatar: { borderWidth: 2, borderRadius: 20, padding: 1 },
  seatName: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#FFFFFF' },
  seatLine: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 1 },
  seatValue: { fontFamily: fonts.bold, fontSize: 10, lineHeight: 13, color: '#FDE68A', marginHorizontal: 3 },
  diePad: { borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.45)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  seatCard: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, padding: 4, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.38)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)' },
  seatCardOn: { borderColor: '#FACC15', backgroundColor: 'rgba(250,204,21,0.12)', shadowColor: '#FACC15', shadowOpacity: 0.6, shadowRadius: 10, elevation: 6 },
  seatSplit: { width: 1, alignSelf: 'stretch', marginVertical: 6, backgroundColor: 'rgba(255,255,255,0.16)' },
  dieSlot: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  secsBadge: { position: 'absolute', top: -2, right: -2, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: '#B91C1C', borderWidth: 1.5, borderColor: '#FDE68A' },
  secsText: { color: '#fff', fontSize: 10, lineHeight: 13, fontWeight: '700' },
  statusRow: { alignItems: 'center', justifyContent: 'center', height: 26, marginTop: 6 },
  seriesPill: { alignSelf: 'center', marginBottom: spacing.sm, paddingHorizontal: 12, height: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
});
