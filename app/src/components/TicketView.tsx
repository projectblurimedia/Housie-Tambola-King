import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { COLS, Cells } from '@/game/engine/ticket';
import { fonts, goldGradient, radius } from '@/theme';
import { HINT_COLORS, STRIKE_COLORS, TICKET_THEMES, TicketTheme, toHint, toPalette } from '@/theme/ticketThemes';
import { useThemeColors } from '@/theme';
import { useSettingsStore } from '@/state/settingsStore';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { TICKET_SETS, isTicketSet, type MarkKind } from '@/theme/premiumTickets';
import { StrikeMark } from './StrikeMark';
import { ULTRA_ART } from '@/theme/ultraAssets';
import { ULTRA_TICKET_CELLS } from '@/theme/ultraTicketCells';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  cells: Cells;
  /** Numbers shown as struck. */
  marked: ReadonlySet<number>;
  /** Pulsing ring on the most recent call (if it's on this ticket and not struck yet). */
  lastCalled?: number | null;
  /** Auto hint: called numbers not struck yet get a ring in the hint colour and gently pulse. */
  hinted?: ReadonlySet<number>;
  onPressNumber?: (n: number) => void;
  /** When given, tapping a number this returns false for just shakes the cell (not called yet). */
  canStrike?: (n: number) => boolean;
  label?: string;
  /** Prize names won with this ticket, shown as a ribbon. */
  badge?: string;
  compact?: boolean;
  /** Lines whose prize is already won (by anyone): [line_1, line_2, line_3] → a tick outside the ticket box. */
  claimedLines?: readonly boolean[];
  /** Column prizes already won: [left, centre, right] → a tick under that column group. */
  claimedCols?: readonly boolean[];
  /** Lines / column groups whose prize I won WITH THIS ticket → washed out lightly (only those). */
  wonLines?: readonly boolean[];
  wonCols?: readonly boolean[];
  /** Someone else's ticket look (a ticket picture shared in chat): drawn in THEIR style, not mine. */
  look?: TicketLook | null;
}

/** A player's ticket look, as sent with shared ticket pictures. */
export interface TicketLook {
  set?: string | null;
  theme?: string | null;
  strike?: string | null;
  shape?: string | null;
}

type Strike = (typeof STRIKE_COLORS)[keyof typeof STRIKE_COLORS];

/** One number: a round chip; struck = coloured disc pops in with a strike line. */
function Cell({
  n,
  struck,
  isLast,
  isHinted,
  hintPulse,
  hint,
  corner,
  fontSize,
  theme,
  strike,
  mark,
  onPress,
  canStrike,
  faded,
}: {
  n: number;
  struck: boolean;
  isLast: boolean;
  isHinted: boolean;
  hintPulse: Animated.Value;
  hint: string;
  /** Corner radius from the player's ticket shape. */
  corner: number;
  fontSize: number;
  theme: TicketTheme;
  strike: Strike;
  /** Premium ticket set: its own drawn strike instead of the colour disc + line. */
  mark?: { kind: MarkKind; colors: [string, string]; ultra?: number };
  onPress?: (n: number) => void;
  canStrike?: (n: number) => boolean;
  /** In a won line / column: drawn faded, so no elevation shadow (it showed through the fade). */
  faded?: boolean;
}) {
  const pop = useRef(new Animated.Value(struck ? 1 : 0)).current;
  const ultra = mark?.ultra != null ? ULTRA_ART[mark.ultra] : null;
  const pulse = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(pop, {
      toValue: struck ? 1 : 0,
      friction: 4,
      tension: 160,
      useNativeDriver: true,
    }).start();
  }, [struck, pop]);

  useEffect(() => {
    if (!isLast || struck) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 550,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 550,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isLast, struck, pulse]);

  const press = () => {
    if (!onPress) return;
    if (canStrike && !canStrike(n)) {
      // Not called yet: a small "no" wiggle, nothing else.
      if (useSettingsStore.getState().haptics) Haptics.selectionAsync().catch(() => undefined);
      shake.setValue(0);
      Animated.sequence(
        [5, -5, 3, -3, 0].map((x) =>
          Animated.timing(shake, {
            toValue: x,
            duration: 45,
            useNativeDriver: true,
          }),
        ),
      ).start();
      return;
    }
    onPress(n);
  };

  const hinting = isHinted && !struck;
  const rippling = hinting || (isLast && !struck);

  return (
    <View style={styles.slot}>
      <Animated.View style={[styles.circleWrap, { transform: [{ translateX: shake }] }]}>
        {/* The number stays still; a soft ring ripples around it. */}
        {rippling ? (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              styles.ripple,
              { borderRadius: corner },
              {
                borderColor: hint,
                opacity: hintPulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.7, 0],
                }),
                transform: [
                  {
                    scale: hintPulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.22],
                    }),
                  },
                ],
              },
            ]}
          />
        ) : null}
        <Pressable
          onPress={press}
          disabled={!onPress}
          accessibilityLabel={`${n}${struck ? ' struck' : ''}`}
          style={[
            styles.circle,
            { borderRadius: corner },
            { backgroundColor: theme.cell, borderColor: theme.cellBorder },
            // Solid fill and no elevation: a see-through fill over Android's elevation shadow
            // showed as a dark smudge inside the hinted circle.
            hinting && {
              borderColor: hint,
              borderWidth: 2.5,
              elevation: 0,
              shadowOpacity: 0,
            },
            faded && { elevation: 0, shadowOpacity: 0 },
          ]}
        >
          {isLast && !struck ? (
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                styles.lastGlow,
                { borderRadius: corner },
                {
                  borderColor: hint,
                  opacity: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.35, 1],
                  }),
                },
              ]}
            />
          ) : null}
          {mark ? null : (
            <Animated.View
              style={[StyleSheet.absoluteFill, styles.disc, { borderRadius: corner, opacity: pop, transform: [{ scale: pop }] }]}
            >
              <LinearGradient colors={strike.disc} style={StyleSheet.absoluteFill} />
            </Animated.View>
          )}
          {ultra ? (
            <Animated.View pointerEvents="none" style={[styles.mark, { opacity: pop, transform: [{ scale: pop }] }]}>
              <Image resizeMethod="scale" fadeDuration={0} source={ultra.strike} style={styles.ultraImg} resizeMode="contain" />
            </Animated.View>
          ) : null}
          <Text
            maxFontSizeMultiplier={FIXED_SHAPE_SCALE}
            style={[
              styles.num,
              { fontSize, color: struck && !mark ? '#fff' : theme.ink },
              struck && ultra
                ? { color: ultra.num, textShadowColor: ultra.numStroke ?? 'transparent', textShadowRadius: ultra.numStroke ? 3 : 0, transform: [{ translateY: (ultra.numDy ?? 0) * fontSize * 2 }] }
                : null,
            ]}
          >
            {n}
          </Text>
          {ultra ? null : mark ? (
            <Animated.View pointerEvents="none" style={[styles.mark, { opacity: pop, transform: [{ scale: pop }] }]}>
              <StrikeMark kind={mark.kind} colors={mark.colors} />
            </Animated.View>
          ) : (
          <Animated.View
            style={[
              styles.strike,
              {
                backgroundColor: strike.line,
                opacity: pop,
                transform: [{ rotate: '-40deg' }, { scaleX: pop }],
              },
            ]}
          />
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

/** How much a square of a won line / column group fades. */
const WON_FADE = 0.42;

/** Over a finished line: a light wash of the paper colour and a green tick badge at the right end. */
function RowDone({ paper }: { paper: string }) {
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }).start();
  }, [pop]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: paper, opacity: pop.interpolate({ inputRange: [0, 1], outputRange: [0, 0.42] }), borderRadius: 8 }]} />
    </View>
  );
}

/** A line prize already won (by anyone): a green tick sitting on the ticket's outer frame, beside that row. */
function LineTick({ colors, style }: { colors: [string, string]; style: object }) {
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }).start();
  }, [pop]);
  return (
    <Animated.View pointerEvents="none" style={[styles.doneBadge, style, { opacity: pop, transform: [{ scale: pop }] }]}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.doneBadgeFill}>
        <Ionicons name="checkmark" size={10} color="#fff" />
      </LinearGradient>
    </Animated.View>
  );
}

/** One number on an ultra ticket: floats on the approved paper; struck = the pack's own symbol under it. */
/** One cell of an approved sheet (10 × 9 cells, number n at (n−1) % 10, ⌊(n−1) / 10⌋). */
function SheetCell({ src, n, side }: { src: number; n: number; side: number }) {
  return (
    <View style={{ width: side, height: side, overflow: 'hidden' }}>
      <Image
        source={src}
        resizeMethod="scale"
        fadeDuration={0}
        style={{ position: 'absolute', width: side * 10, height: side * 9, left: -((n - 1) % 10) * side, top: -Math.floor((n - 1) / 10) * side }}
      />
    </View>
  );
}

function UltraCell({ n, struck, isLast, isHinted, hintPulse, hint, u, k, cx, cy, faded, onPress, canStrike }: {
  n: number; struck: boolean; isLast: boolean; isHinted: boolean; hintPulse: Animated.Value; hint: string;
  u: number; k: number; cx: number; cy: number; faded?: boolean; onPress?: (n: number) => void; canStrike?: (n: number) => boolean;
}) {
  const cells = ULTRA_TICKET_CELLS[u];
  const pop = useRef(new Animated.Value(struck ? 1 : 0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: struck ? 1 : 0, friction: 4, tension: 160, useNativeDriver: true }).start();
  }, [struck, pop]);
  const press = () => {
    if (!onPress) return;
    if (canStrike && !canStrike(n)) {
      if (useSettingsStore.getState().haptics) Haptics.selectionAsync().catch(() => undefined);
      shake.setValue(0);
      Animated.sequence([5, -5, 3, -3, 0].map((x) => Animated.timing(shake, { toValue: x, duration: 45, useNativeDriver: true }))).start();
      return;
    }
    onPress(n);
  };
  const sS = cells.sC * k;
  const nS = cells.nC * k;
  const tap = 52 * k; // the touch area: one approved square
  const rippling = !struck && (isHinted || isLast);
  return (
    <Animated.View style={{ position: 'absolute', left: cx - tap / 2, top: cy - tap / 2, width: tap, height: tap, opacity: faded ? WON_FADE : 1, transform: [{ translateX: shake }] }}>
      {rippling ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.ripple,
            {
              borderRadius: tap,
              borderColor: hint,
              opacity: hintPulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0] }),
              transform: [{ scale: hintPulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.05] }) }],
            },
          ]}
        />
      ) : null}
      <Pressable onPress={press} disabled={!onPress} accessibilityLabel={`${n}${struck ? ' struck' : ''}`} style={StyleSheet.absoluteFill}>
        {/* the approved plain number, then the approved struck look (symbol + number) popping in over it */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: (tap - nS) / 2, top: (tap - nS) / 2, opacity: pop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 0] }) }}>
          <SheetCell src={cells.plain} n={n} side={nS} />
        </Animated.View>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: (tap - sS) / 2, top: (tap - sS) / 2, opacity: pop, transform: [{ scale: pop }] }}>
          <SheetCell src={cells.struck} n={n} side={sS} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** Ultra pack ticket: the approved ticket picture with the live numbers placed on its grid. */
function UltraTicket({ u, cells: tCells, marked, lastCalled, hinted, hintPulse, hint, onPressNumber, canStrike, tickColors, claimedLines, claimedCols, wonLines, wonCols }: {
  u: number; cells: Cells; marked: ReadonlySet<number>; lastCalled?: number | null; hinted?: ReadonlySet<number>;
  hintPulse: Animated.Value; hint: string; onPressNumber?: (n: number) => void; canStrike?: (n: number) => boolean;
  tickColors: [string, string];
  claimedLines?: readonly boolean[]; claimedCols?: readonly boolean[]; wonLines?: readonly boolean[]; wonCols?: readonly boolean[];
}) {
  const cells = ULTRA_TICKET_CELLS[u];
  const win = useWindowDimensions();
  const [boxW, setBoxW] = useState(0);
  // Exact size: the measured width, never wider than the screen (it must never spill over the side).
  const w = boxW ? Math.min(boxW - 6, win.width - 18) : 0;
  const k = w / cells.W;
  // Exactly the approved ticket (owner, 2026-12-23): the picture at its own shape, every cell on the
  // approved spot, numbers / symbols / empty marks cut from the approved drawing.
  // a little taller than the drawing (owner, 2026-12-23): the picture stretches, the rows follow
  // taller again (owner, 2027-01-01)
  const TALL = 1.18;
  const H = ((w * cells.H) / cells.W) * TALL;
  const colX = (c: number) => cells.cols[c] * k;
  const rowY = (r: number) => cells.rows[r] * k * TALL;
  /** a square in a line / column group I won with this ticket fades softly */
  const wonAt = (i: number) => !!wonLines?.[Math.floor(i / COLS)] || !!wonCols?.[Math.floor((i % COLS) / 3)];
  const eS = cells.eC * k;
  return (
    <View style={styles.ultraWrap} onLayout={(e) => setBoxW(Math.round(e.nativeEvent.layout.width))}>
      {/* No "#1" tag or brand line above the approved ticket (owner, 2026-12-23). */}
      <View style={{ width: w || 1, height: w ? H : 1, alignSelf: 'center' }}>
        {/* Drawn only once the size is known (a 1 px first layout made Android decode a tiny, blurry copy).
            The whole approved picture with clear corners, so the symbol on the top edge is never cut. */}
        {w ? <Image source={cells.bg} style={{ position: 'absolute', left: 0, top: 0, width: w, height: H }} resizeMode="stretch" resizeMethod="scale" fadeDuration={0} /> : null}
        {/* Empty squares: the approved empty mark. */}
        {w
          ? tCells.map((n, i) =>
              n ? null : (
                <Image key={'e' + i} source={cells.empty} resizeMethod="scale" fadeDuration={0} pointerEvents="none" style={{ opacity: wonAt(i) ? WON_FADE : 1, position: 'absolute', width: eS, height: eS, left: colX(i % COLS) - eS / 2, top: rowY(Math.floor(i / COLS)) - eS / 2 }} />
              ),
            )
          : null}
        {w
          ? tCells.map((n, i) => {
              if (!n) return null;
              const r = Math.floor(i / COLS);
              const c = i % COLS;
              return (
                <UltraCell
                  key={i}
                  n={n}
                  struck={marked.has(n)}
                  isLast={lastCalled === n}
                  isHinted={!!hinted?.has(n)}
                  hintPulse={hintPulse}
                  hint={hint}
                  u={u}
                  k={k}
                  cx={colX(c)}
                  cy={rowY(r)}
                  faded={wonAt(i)}
                  onPress={onPressNumber}
                  canStrike={canStrike}
                />
              );
            })
          : null}
        {/* Lines / column groups I won with this ticket: a soft dark wash over them. */}
        {w ? claimedLines?.map((done, r) => (done ? <LineTick key={'l' + r} colors={tickColors} style={{ right: -6, top: rowY(r) - 8 }} /> : null)) : null}
        {w ? claimedCols?.map((done, c) => (done ? <LineTick key={'c' + c} colors={tickColors} style={{ bottom: -6, left: colX(3 * c + 1) - 8 }} /> : null)) : null}
      </View>
    </View>
  );
}

/** A 3×9 housie ticket of round number chips, lines between rows and column groups. */
export const TicketView = memo(function TicketView({
  cells,
  marked,
  lastCalled,
  hinted,
  onPressNumber,
  canStrike,
  label,
  badge,
  compact,
  look,
  claimedLines,
  claimedCols,
  wonLines,
  wonCols,
}: Props) {
  // Centre of each row inside the frame, for the line ticks drawn outside the ticket box.
  const [rowMid, setRowMid] = useState<number[]>([0, 0, 0]);
  const cardTop = useRef(0);
  const mySet = useSettingsStore((s) => s.ticketSet);
  const myTheme = useSettingsStore((s) => s.ticketTheme);
  const myStrike = useSettingsStore((s) => s.strikeColor);
  const myShape = useSettingsStore((s) => s.ticketShape);
  const setKey = look ? (look.set ?? null) : mySet;
  const ticketSet = isTicketSet(setKey) ? TICKET_SETS[setKey] : null;
  const mark = ticketSet ? { kind: ticketSet.mark, colors: ticketSet.markColors, ultra: ticketSet.ultra } : undefined;
  const freeTheme =
    TICKET_THEMES[
      toPalette(
        (look ? (look.theme ?? undefined) : myTheme),
        'purple',
      )
    ];
  const theme = ticketSet ? ticketSet.theme : freeTheme;
  const strike =
    STRIKE_COLORS[
      toPalette(
        (look ? (look.strike ?? undefined) : myStrike),
        'purple',
      )
    ];
  // Hint colour: 'theme' (default) = the ticket set's own colour, else the app theme's.
  const hintKey = toHint(useSettingsStore((s) => s.hintColor));
  const { colors: themeColors } = useThemeColors();
  const hint = hintKey === 'theme' ? (ticketSet ? ticketSet.markColors[0] : themeColors.primary) : HINT_COLORS[hintKey];
  // Prize ticks in the theme: the ticket set's own colours, else the app theme's.
  const tickColors: [string, string] = ticketSet ? (ticketSet.tick ?? [ticketSet.markColors[0], ticketSet.markColors[1]]) : [themeColors.primaryLight, themeColors.primaryDark];
  const shape = (look ? look.shape : myShape) ?? 'round';
  const corner = shape === 'box' ? 4 : shape === 'soft' ? 11 : 999;
  // Numbers fit their circle at any screen width / display zoom (and ignore the phone's font
  // size — the circle can't grow): about half the circle, never bigger than the design size.
  const [cardWidth, setCardWidth] = useState(0);
  const baseSize = compact ? 15 : 19;
  const circle = cardWidth ? Math.min(54, (cardWidth - 8 - 3 - 6) / 9 - 3) : 0;
  const fontSize = circle ? Math.max(10, Math.min(baseSize, Math.floor(circle * 0.48))) : baseSize;

  // One shared, gentle zoom for every hinted number on this ticket.
  const hintPulse = useRef(new Animated.Value(0)).current;
  const pulsing = !!hinted?.size || (lastCalled != null && cells.includes(lastCalled) && !marked.has(lastCalled));
  useEffect(() => {
    if (!pulsing) {
      hintPulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(hintPulse, {
        toValue: 1,
        duration: 1400,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulsing, hintPulse]);

  if (ticketSet?.ultra != null) {
    return (
      <UltraTicket
        u={ticketSet.ultra}
        cells={cells}
        marked={marked}
        lastCalled={lastCalled}
        hinted={hinted}
        hintPulse={hintPulse}
        hint={hint}
        onPressNumber={onPressNumber}
        canStrike={canStrike}
        tickColors={tickColors}
        claimedLines={claimedLines}
        claimedCols={claimedCols}
        wonLines={wonLines}
        wonCols={wonCols}
      />
    );
  }

  return (
    <LinearGradient colors={theme.frame} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.frame}>
      <View
        style={[styles.card, { backgroundColor: theme.paper }]}
        onLayout={(e) => {
          setCardWidth(Math.round(e.nativeEvent.layout.width));
          cardTop.current = e.nativeEvent.layout.y;
        }}
      >
        {/* No "#1" tag, prize ribbon or brand line above any ticket (owner, 2026-12-23). */}
        {[0, 1, 2].map((r) => {
          // Washed out lightly only when I won that line with this ticket (owner, 2026-12-23).
          const lineDone = !!wonLines?.[r];
          return (
          <View
            key={r}
            onLayout={(e) => {
              const { y, height } = e.nativeEvent.layout;
              const mid = Math.round(y + height / 2 + (r > 0 ? 3 : 0));
              setRowMid((old) => (old[r] === mid ? old : old.map((v, i) => (i === r ? mid : v))));
            }}
          >
            {r > 0 ? <View style={[styles.hLine, { backgroundColor: theme.divider }]} /> : null}
            <View style={styles.row}>
              {[0, 1, 2].map((group) => (
                <React.Fragment key={group}>
                  {group > 0 ? <View style={[styles.vLine, { backgroundColor: theme.divider }]} /> : null}
                  <View style={styles.group}>
                    {[0, 1, 2].map((k) => {
                      const c = group * 3 + k;
                      const n = cells[r * COLS + c];
                      const line = k > 0 ? <View style={[styles.fLine, { backgroundColor: theme.faint }]} /> : null;
                      // a line / column group I won: its numbers fade softly (owner, 2026-12-23: no wash over it)
                      const fade = lineDone || !!wonCols?.[group] ? { opacity: WON_FADE } : null;
                      return n === 0 ? (
                        <React.Fragment key={c}>
                          {line}
                          <View style={[styles.slot, fade]}>
                            <View
                              style={[styles.circleWrap, styles.blankCircle, { borderRadius: corner, backgroundColor: theme.blankCell }]}
                            >
                              <View style={[styles.blankDot, { backgroundColor: theme.blank }]} />
                            </View>
                          </View>
                        </React.Fragment>
                      ) : (
                        <React.Fragment key={c}>
                          {line}
                          <View style={[{ flex: 1 }, fade]}>
                          <Cell
                            n={n}
                            struck={marked.has(n)}
                            isLast={lastCalled === n}
                            isHinted={!!hinted?.has(n)}
                            hintPulse={hintPulse}
                            hint={hint}
                            corner={corner}
                            fontSize={fontSize}
                            theme={theme}
                            strike={strike}
                            mark={mark}
                            onPress={onPressNumber}
                            canStrike={canStrike}
                            faded={!!fade}
                          />
                          </View>
                        </React.Fragment>
                      );
                    })}
                  </View>
                </React.Fragment>
              ))}
            </View>
          </View>
          );
        })}
      </View>
      {claimedLines?.map((done, r) => (done && rowMid[r] ? <LineTick key={'l' + r} colors={tickColors} style={{ right: -6, top: cardTop.current + rowMid[r] - 8 }} /> : null))}
      {claimedCols?.map((done, c) =>
        done && cardWidth ? <LineTick key={'c' + c} colors={tickColors} style={{ bottom: -6, left: 3 + (cardWidth * (1 + 2 * c)) / 6 - 8 }} /> : null,
      )}
    </LinearGradient>
  );
});

const styles = StyleSheet.create({
  frame: {
    borderRadius: radius.lg,
    padding: 3,
    shadowColor: '#0B1026',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  card: {
    borderRadius: radius.lg - 3,
    paddingHorizontal: 4,
    paddingTop: 6,
    paddingBottom: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
    paddingHorizontal: 4,
  },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  tagText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: '#3B1D00',
    includeFontPadding: false,
  },
  brand: {
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 1.5,
    includeFontPadding: false,
  },
  badge: {
    backgroundColor: '#16A34A',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    flexShrink: 1,
  },
  badgeText: {
    fontFamily: fonts.semibold,
    fontSize: 10,
    color: '#fff',
    includeFontPadding: false,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  doneBadge: { position: 'absolute', width: 16, height: 16, borderRadius: 8, borderWidth: 1.2, borderColor: '#fff', overflow: 'hidden', elevation: 3, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  doneBadgeFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  group: { flex: 3, flexDirection: 'row' },
  hLine: {
    height: 1.5,
    marginVertical: 3,
    marginHorizontal: 2,
    borderRadius: 1,
  },
  vLine: {
    width: 1.5,
    alignSelf: 'stretch',
    marginHorizontal: 2,
    borderRadius: 1,
  },
  fLine: { width: 1, alignSelf: 'stretch', marginVertical: 4 },
  ripple: { borderRadius: 999, borderWidth: 2.5 },
  slot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 1.5,
    paddingVertical: 4,
  },
  circleWrap: { width: '100%', maxWidth: 54, aspectRatio: 1 },
  circle: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1.5 },
    elevation: 2,
  },
  lastGlow: { borderRadius: 999, borderWidth: 3 },
  blankCircle: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blankDot: { width: 6, height: 6, borderRadius: 3 },
  disc: { borderRadius: 999, overflow: 'hidden' },
  mark: { position: 'absolute', top: '4%', left: '4%', right: '4%', bottom: '4%' },
  ultraImg: { width: '100%', height: '100%' },
  ultraWrap: { alignSelf: 'stretch', width: '100%', overflow: 'hidden', paddingHorizontal: 2, paddingBottom: 0 },
  ultraHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, paddingHorizontal: 2 },
  ultraPress: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  ultraNum: { fontFamily: 'serif', fontWeight: '700', textAlign: 'center', includeFontPadding: false },
  strike: { position: 'absolute', width: '80%', height: 2.5, borderRadius: 2 },
  num: { fontFamily: fonts.bold, includeFontPadding: false },
});
