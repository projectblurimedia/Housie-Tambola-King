import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import type { PartyPlayer, PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { GOLD_EDGE } from './Premium';

const X_COLORS: [string, string] = ['#FCA5A5', '#DC2626'];
const O_COLORS: [string, string] = ['#FEF08A', '#EAB308'];

/** An X: two gradient strokes drawn one after the other. */
function XMark({ size }: { size: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(a, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
  }, [a]);
  const p = size * 0.2;
  return (
    <Animated.View style={{ transform: [{ scale: a }, { rotate: a.interpolate({ inputRange: [0, 1], outputRange: ['-45deg', '0deg'] }) }] }}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgGradient id="x" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={X_COLORS[0]} />
            <Stop offset="1" stopColor={X_COLORS[1]} />
          </SvgGradient>
        </Defs>
        <Path d={`M${p} ${p} L${size - p} ${size - p} M${size - p} ${p} L${p} ${size - p}`} stroke="rgba(0,0,0,0.35)" strokeWidth={size * 0.14} strokeLinecap="round" transform="translate(2 3)" />
        <Path d={`M${p} ${p} L${size - p} ${size - p} M${size - p} ${p} L${p} ${size - p}`} stroke="url(#x)" strokeWidth={size * 0.14} strokeLinecap="round" />
        <Path d={`M${p + 3} ${p + 1} L${size / 2} ${size / 2 - 2}`} stroke="rgba(255,255,255,0.55)" strokeWidth={size * 0.035} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** An O: a glossy gold ring that pops in. */
function OMark({ size }: { size: number }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(a, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
  }, [a]);
  const r = size * 0.3;
  return (
    <Animated.View style={{ transform: [{ scale: a }] }}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgGradient id="o" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={O_COLORS[0]} />
            <Stop offset="1" stopColor={O_COLORS[1]} />
          </SvgGradient>
        </Defs>
        <Circle cx={size / 2 + 2} cy={size / 2 + 3} r={r} stroke="rgba(0,0,0,0.35)" strokeWidth={size * 0.13} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="url(#o)" strokeWidth={size * 0.13} fill="none" />
        <Path d={`M${size / 2 - r * 0.7} ${size / 2 - r * 0.7} A ${r} ${r} 0 0 1 ${size / 2 + r * 0.2} ${size / 2 - r}`} stroke="rgba(255,255,255,0.6)" strokeWidth={size * 0.035} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}

/** A player's side of the VS bar: photo, name, X / O, wins, hearts; glows on their turn. */
function Side({ p, mark, wins, misses, active, me, series, align }: { p?: PartyPlayer; mark: number; wins: number; misses: number; active: boolean; me: boolean; series: boolean; align: 'left' | 'right' }) {
  const { t } = useTranslation();
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      glow.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, glow]);
  const colors = mark === 1 ? X_COLORS : O_COLORS;
  return (
    <Animated.View style={[styles.sideWrap, { transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) }] }]}>
      <LinearGradient colors={active ? GOLD_EDGE : ['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.12)']} style={styles.sideEdge}>
        <LinearGradient colors={['rgba(15,23,60,0.95)', 'rgba(15,23,60,0.75)']} style={[styles.side, align === 'right' && { flexDirection: 'row-reverse' }]}>
          <View>
            <LinearGradient colors={colors} style={styles.sideRing}>
              <Avatar avatarKey={p?.avatarKey ?? 'a1'} size={34} />
            </LinearGradient>
            <LinearGradient colors={colors} style={[styles.markBadge, align === 'right' ? { left: -4 } : { right: -4 }]}>
              <T style={styles.markBadgeText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {mark === 1 ? 'X' : 'O'}
              </T>
            </LinearGradient>
          </View>
          <View style={{ flex: 1, alignItems: align === 'right' ? 'flex-end' : 'flex-start' }}>
            <T style={styles.sideName} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {me ? t('party.you') : (p?.name ?? '').split(' ')[0]}
            </T>
            <View style={[styles.sideLine, align === 'right' && { flexDirection: 'row-reverse' }]}>
              {[0, 1, 2].map((i) => (
                <Ionicons key={i} name="heart" size={9} color={i < 3 - misses ? '#F43F5E' : 'rgba(255,255,255,0.25)'} />
              ))}
              {series ? (
                <T style={styles.sideWins} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  🏆 {wins}
                </T>
              ) : null}
            </View>
          </View>
        </LinearGradient>
      </LinearGradient>
    </Animated.View>
  );
}

/**
 * Tic Tac Toe (owner, 2026-12-02): the two players face each other over a VS badge with the timer;
 * under them a glass board with a glowing grid; X = red strokes, O = a gold ring; three in a row
 * draws a gold line through them. Tap an empty cell on your turn.
 */
export function TttBoard({ state, seconds, onMark }: { state: PartyState; seconds: number; onMark: (cell: number) => Promise<boolean> }) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const order = s.order ?? [];
  const xId = order[0];
  const oId = order[1];
  const playerOf = (id?: string) => state.players.find((p) => p.userId === id);
  const board = s.board ?? [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const myMark = s.marks?.[me] ?? 0;
  const myTurn = g.phase === 'mark' && s.turn === me;
  const series = g.rounds > 1;
  // A tapped cell shows my mark at once (the server confirms; refused = it goes away).
  const [pending, setPending] = useState<number | null>(null);
  useEffect(() => setPending(null), [g.turnNo, g.roundNo]);
  const shown = board.map((v, i) => (i === pending && v === 0 ? myMark : v));

  const size = Math.min(width - spacing.lg * 2, 360);
  const cell = size / 3;

  // Sounds: a mark lands, a win / a draw.
  const heard = useRef(`${g.roundNo}:${g.turnNo}`);
  useEffect(() => {
    const key = `${g.roundNo}:${g.turnNo}`;
    if (heard.current === key) return;
    heard.current = key;
    if (g.phase === 'over') playGameSound(s.result === 'win' ? (s.winner === me ? 'right' : 'wrong') : 'reveal');
    else if (s.last && s.last.userId !== me) playGameSound('pick');
  }, [g.roundNo, g.turnNo, g.phase, s.result, s.winner, s.last, me]);

  // The winning line grows across the board.
  const lineAnim = useRef(new Animated.Value(0)).current;
  const line = g.phase === 'over' && s.line ? s.line : null;
  useEffect(() => {
    lineAnim.setValue(0);
    if (line) Animated.timing(lineAnim, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [line?.join(','), lineAnim]); // eslint-disable-line react-hooks/exhaustive-deps
  const centre = (i: number) => ({ x: (i % 3) * cell + cell / 2, y: Math.floor(i / 3) * cell + cell / 2 });
  const lineBox = line
    ? (() => {
        const a = centre(line[0]);
        const b = centre(line[2]);
        const len = Math.hypot(b.x - a.x, b.y - a.y) + cell * 0.7;
        return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, len, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
      })()
    : null;

  const status =
    g.phase === 'over'
      ? s.result === 'draw'
        ? t('party.ttt.draw')
        : s.winner === me
          ? t('party.ttt.youWin')
          : t('party.ttt.theyWin', { name: playerOf(s.winner ?? undefined)?.name ?? '' })
      : myTurn
        ? t('party.ttt.yourMove', { mark: myMark === 1 ? 'X' : 'O' })
        : t('party.board.theirTurn', { name: playerOf(s.turn)?.name.split(' ')[0] ?? '' });

  // My side on the left.
  const leftId = myMark === 2 ? oId : xId;
  const rightId = leftId === xId ? oId : xId;
  const sideProps = (id?: string) => ({
    p: playerOf(id),
    mark: s.marks?.[id ?? ''] ?? 1,
    wins: s.wins?.[id ?? ''] ?? 0,
    misses: s.misses?.[id ?? ''] ?? 0,
    active: g.phase === 'mark' && s.turn === id,
    me: id === me,
    series,
  });

  return (
    <View>
      {series ? (
        <View style={styles.seriesPill}>
          <T style={styles.seriesText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            🏆 {t('party.chamma.gameOf', { n: g.roundNo, total: g.rounds })}
          </T>
        </View>
      ) : null}

      <View style={styles.vsRow}>
        <Side {...sideProps(leftId)} align="left" />
        <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={styles.vs}>
          {g.phase === 'mark' ? (
            <T style={[styles.vsSecs, seconds <= 5 && { color: '#B91C1C' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {seconds}
            </T>
          ) : (
            <T style={styles.vsText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              VS
            </T>
          )}
        </LinearGradient>
        <Side {...sideProps(rightId)} align="right" />
      </View>

      {/* The board */}
      <View style={{ width: size, height: size, alignSelf: 'center', marginTop: spacing.lg }}>
        <LinearGradient colors={['#1E3A8A', '#0B1E4A', '#06122E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.boardBg]} />
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 0.6 }} style={[StyleSheet.absoluteFill, { borderRadius: 26 }]} />
        <Svg width={size} height={size} style={StyleSheet.absoluteFill} pointerEvents="none">
          {[1, 2].map((k) => (
            <React.Fragment key={k}>
              <Path d={`M${k * cell} ${cell * 0.16} V${size - cell * 0.16}`} stroke="rgba(147,197,253,0.25)" strokeWidth={10} strokeLinecap="round" />
              <Path d={`M${k * cell} ${cell * 0.16} V${size - cell * 0.16}`} stroke="#E0F2FE" strokeWidth={3.5} strokeLinecap="round" />
              <Path d={`M${cell * 0.16} ${k * cell} H${size - cell * 0.16}`} stroke="rgba(147,197,253,0.25)" strokeWidth={10} strokeLinecap="round" />
              <Path d={`M${cell * 0.16} ${k * cell} H${size - cell * 0.16}`} stroke="#E0F2FE" strokeWidth={3.5} strokeLinecap="round" />
            </React.Fragment>
          ))}
        </Svg>
        {shown.map((v, i) => {
          const can = myTurn && v === 0 && pending === null;
          const won = line?.includes(i);
          return (
            <Pressable
              key={i}
              disabled={!can}
              onPress={() => {
                playGameSound('pick');
                setPending(i);
                onMark(i).then((ok) => {
                  if (!ok) setPending(null);
                });
              }}
              style={({ pressed }) => [
                styles.cell,
                { left: (i % 3) * cell, top: Math.floor(i / 3) * cell, width: cell, height: cell },
                pressed && can && { backgroundColor: 'rgba(147,197,253,0.12)' },
              ]}
            >
              {won ? <View style={[styles.winGlow, { width: cell * 0.8, height: cell * 0.8, borderRadius: cell * 0.4 }]} /> : null}
              {v === 1 ? <XMark key={`x${g.roundNo}:${i}`} size={cell * 0.78} /> : v === 2 ? <OMark key={`o${g.roundNo}:${i}`} size={cell * 0.78} /> : null}
            </Pressable>
          );
        })}
        {lineBox ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.winLine,
              {
                left: lineBox.cx - lineBox.len / 2,
                top: lineBox.cy - 5,
                width: lineBox.len,
                transform: [{ rotate: `${lineBox.angle}deg` }, { scaleX: lineAnim }],
              },
            ]}
          >
            <LinearGradient colors={['#FFF1A8', '#F5B700', '#FFF1A8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: 5 }} />
          </Animated.View>
        ) : null}
      </View>

      <View style={styles.statusRow}>
        {myTurn ? (
          <LinearGradient colors={['#FFF1A8', '#F5B700', '#D97706']} style={styles.statusPill}>
            <T style={[styles.statusText, { color: '#3B1D00' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              ⭐ {status}
            </T>
          </LinearGradient>
        ) : (
          <View style={[styles.statusPill, { backgroundColor: 'rgba(0,0,0,0.35)' }]}>
            <T style={[styles.statusText, { color: '#fff' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {status}
            </T>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seriesPill: { alignSelf: 'center', marginBottom: spacing.sm, paddingHorizontal: 12, height: 26, borderRadius: 13, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
  seriesText: { color: '#FDE68A', fontSize: 12, lineHeight: 16, fontFamily: fonts.bold },
  vsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sideWrap: { flex: 1 },
  sideEdge: { borderRadius: 16, padding: 1.5 },
  side: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 15, paddingHorizontal: 8, paddingVertical: 7 },
  sideRing: { padding: 2, borderRadius: 20 },
  markBadge: { position: 'absolute', bottom: -4, width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#fff' },
  markBadgeText: { fontFamily: fonts.display, fontSize: 10, lineHeight: 13, color: '#fff' },
  sideName: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 18, color: '#fff' },
  sideLine: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 },
  sideWins: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 13, color: '#FDE68A', marginHorizontal: 4 },
  vs: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#fff' },
  vsText: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, color: '#3B1D00' },
  vsSecs: { fontFamily: fonts.display, fontSize: 19, lineHeight: 24, color: '#3B1D00' },
  boardBg: { borderRadius: 26, borderWidth: 2, borderColor: 'rgba(147,197,253,0.55)' },
  cell: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  winGlow: { position: 'absolute', backgroundColor: 'rgba(253,230,138,0.22)' },
  winLine: { position: 'absolute', height: 10, shadowColor: '#FACC15', shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  statusRow: { height: 40, alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
  statusPill: { flexDirection: 'row', alignItems: 'center', height: 34, paddingHorizontal: 16, borderRadius: 17, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)' },
  statusText: { fontFamily: fonts.display, fontSize: 15, lineHeight: 20 },
});
