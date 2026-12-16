import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import type { PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { LUDO_HOME, LUDO_YARD, ludoCell, ludoOptions, ludoPath } from '@/game/engine/ludo';
import { useAfterOpen } from '@/hooks/useAfterOpen';
import { LudoBoardArt, LUDO_MARGIN } from './LudoArt';
import { ludoLook, sideColors } from './ludoLooks';
import { Pawn } from './BoardBits';
import { Die3D } from './Die3D';
import { GameDock, type DockPlayer } from './GameDock';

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
  const pawnSize = cell * 0.92;
  const opened = useAfterOpen();
  const me = state.me.userId;
  const order: string[] = (s.order as string[] | undefined) ?? [];
  const sides = s.sides ?? {};
  const tokens = s.tokens ?? {};
  const mySide = sides[me];
  // My yard bottom-left (side 3's corner): turn the board by quarter turns.
  const turn = mySide === undefined ? 0 : ((3 - mySide + 4) % 4) * 90;
  const isMyTurn = s.turn === me;
  const outOf = (uid: string) => !state.players.find((p) => p.userId === uid)?.active;

  // ---------- where each token is drawn
  const key = (uid: string, i: number) => `${uid}:${i}`;
  const centreOf = (side: number, prog: number, i: number, stack: number, n: number) => {
    let cx: number;
    let cy: number;
    if (prog === -1) {
      const [r, c] = LUDO_YARD[side];
      cx = m + (c + (i % 2 === 0 ? 2 : 4)) * cell;
      cy = m + (r + (i < 2 ? 2 : 4)) * cell;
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
        const a = (stack / n) * Math.PI * 2;
        cx += Math.cos(a) * cell * 0.2;
        cy += Math.sin(a) * cell * 0.2;
      }
    }
    return { cx, cy };
  };
  const scaleFor = (prog: number, n: number) => (prog >= LUDO_HOME ? 0.55 : n > 1 ? 0.72 : 1);
  const xy = (cx: number, cy: number) => ({ x: cx - pawnSize / 2, y: cy - pawnSize * 1.2 * 0.875 });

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
      if (caught.length) playGameSound('cut');
      else if (last.to >= LUDO_HOME) playGameSound('home');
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
        if (finishing) timers.push(setTimeout(onWinShown, 900));
      });
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.last?.at, layout]);
  // Nothing to walk when the game is already over: let the result show.
  useEffect(() => {
    if (finishing && (!s.last || s.last.to < LUDO_HOME)) onWinShown();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishing]);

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
  const canRoll = isMyTurn && g.phase === 'roll' && !rolling && !moving && g.status === 'playing';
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
        Animated.timing(pulse, { toValue: 1, duration: 520, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 520, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [movable.size, pulse]);
  const pick = async (i: number) => {
    if (!movable.has(i)) return;
    setSent(i);
    const ok = await onMove(i);
    if (!ok) setSent(null);
  };

  const nameOf = (uid?: string) => (uid === me ? t('party.you') : state.players.find((p) => p.userId === uid)?.name ?? '');
  const shownTurn = moving && s.last ? s.last.userId : s.turn;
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
    const home = (tokens[uid] ?? []).filter((x) => x >= LUDO_HOME).length;
    return [
      {
        userId: uid,
        name: nameOf(uid),
        avatarKey: p.avatarKey,
        color: colors[sides[uid] ?? 0],
        value: outOf(uid) ? t('party.board.out') : g.rounds > 1 ? `🏆 ${s.wins?.[uid] ?? 0}` : `🏠 ${home}/4`,
        misses: s.misses?.[uid] ?? 0,
        out: outOf(uid),
      },
    ];
  });

  return (
    <View>
      {g.rounds > 1 ? (
        <View style={styles.seriesPill}>
          <T variant="smallBold" color="#FDE68A" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            🏆 {t('party.board.gameOf', { n: g.roundNo, total: g.rounds })}
          </T>
        </View>
      ) : null}
      <View style={{ marginHorizontal: -spacing.lg, alignItems: 'center' }}>
      <View style={[styles.boardWrap, { width: size, height: size }]}>
        <View style={{ width: size, height: size, transform: [{ rotate: `${turn}deg` }] }}>
          {opened ? (
            <LudoBoardArt size={size} lookNo={lookNo} stars={s.stars !== false} idPrefix="game" />
          ) : (
            <View style={[styles.wait, { width: size, height: size, backgroundColor: look.bg }]}>
              <ActivityIndicator color="#fff" />
            </View>
          )}
          {/* Each player's photo in the middle of their yard */}
          {order.map((uid) => {
            const side = sides[uid] ?? 0;
            const [r, c] = LUDO_YARD[side];
            const p = state.players.find((x) => x.userId === uid);
            if (!p) return null;
            return (
              <View
                key={`av${uid}`}
                pointerEvents="none"
                style={[styles.yardAvatar, { left: m + (c + 3) * cell - 15, top: m + (r + 3) * cell - 15, transform: [{ rotate: `${-turn}deg` }], opacity: outOf(uid) ? 0.4 : 1 }]}
              >
                <Avatar avatarKey={p.avatarKey} size={30} />
              </View>
            );
          })}
          {/* Tokens: drawn in row order so lower ones stand in front */}
          {order.flatMap((uid) =>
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
                        { translateY: lifts.current[k].interpolate({ inputRange: [0, 1], outputRange: [0, -cell * 0.45] }) },
                        { scale: scales.current[k] },
                      ],
                    },
                  ]}
                >
                  <Pressable onPress={() => pick(i)} disabled={!can} hitSlop={6}>
                    {can ? (
                      <Animated.View
                        pointerEvents="none"
                        style={[
                          styles.ring,
                          {
                            width: pawnSize * 1.25,
                            height: pawnSize * 1.25,
                            borderRadius: pawnSize,
                            left: -pawnSize * 0.125,
                            top: pawnSize * 0.45,
                            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
                            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.15] }) }],
                          },
                        ]}
                      />
                    ) : null}
                    <Pawn color={c.hex} dark={c.dark} size={pawnSize} glow={uid === shownTurn} />
                  </Pressable>
                </Animated.View>
              );
            }),
          )}
        </View>
      </View>
      </View>

      <View style={styles.statusRow}>
        <T variant="smallBold" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {rolling ? t('party.board.rolling') : canRoll ? t('party.board.yourTurnRoll') : status}
        </T>
      </View>

      <GameDock
        players={dockPlayers}
        meId={me}
        turnId={shownTurn}
        canAct={canRoll}
        hideTimer={!!moving}
        busy={busy}
        onAct={roll}
        actLabel={t('party.board.tapRoll')}
        seconds={seconds}
        felt={look.bg}
        center={
          <Die3D
            value={s.rolled?.roll ?? 6}
            rollKey={rolledAt}
            rolling={rolling}
            size={54}
            design={ludoDie(lookNo)}
            onStart={() => playGameSound('dice')}
            onLanded={() => {
              setLandedAt(rolledAt);
              if (s.rolled?.roll === 6 && s.rolled.userId === me) playGameSound('lucky');
            }}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  boardWrap: { alignSelf: 'center', borderRadius: 14, overflow: 'visible', marginTop: spacing.xs, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  wait: { alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  token: { position: 'absolute', left: 0, top: 0 },
  ring: { position: 'absolute', borderWidth: 3, borderColor: '#FDE047', backgroundColor: 'rgba(253,224,71,0.25)' },
  yardAvatar: { position: 'absolute', width: 30, height: 30, borderRadius: 15, overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF' },
  statusRow: { alignItems: 'center', justifyContent: 'center', height: 26, marginTop: 6 },
  seriesPill: { alignSelf: 'center', marginBottom: spacing.sm, paddingHorizontal: 12, height: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
});
