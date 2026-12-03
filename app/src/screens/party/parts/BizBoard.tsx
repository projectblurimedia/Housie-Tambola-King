import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { BIZ_BOARD, BIZ_MAPS, bizCell, bizGroupTiles, bizRent, bizTileName, type BizMap } from '@/game/engine/biz';
import type { BizLogEntry, PartyPlayer, PartyState } from '@/services/partyService';
import { playGameSound } from '@/services/sounds';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';

const TOKEN = ['#EF4444', '#3B82F6', '#22C55E', '#F59E0B', '#A855F7', '#EC4899'];
const money = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const CORNER: Record<string, { icon: string; key: string; bg: [string, string] }> = {
  start: { icon: '🏁', key: 'start', bg: ['#16A34A', '#15803D'] },
  jail: { icon: '🚔', key: 'jail', bg: ['#475569', '#334155'] },
  rest: { icon: '🏖️', key: 'rest', bg: ['#0EA5E9', '#0369A1'] },
  gojail: { icon: '👮', key: 'gojail', bg: ['#DC2626', '#991B1B'] },
};

/** A die face. */
function Die({ n, size, spin }: { n: number; size: number; spin: Animated.Value }) {
  const pips: Record<number, [number, number][]> = {
    1: [[0.5, 0.5]],
    2: [[0.27, 0.27], [0.73, 0.73]],
    3: [[0.27, 0.27], [0.5, 0.5], [0.73, 0.73]],
    4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
    5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
    6: [[0.27, 0.25], [0.73, 0.25], [0.27, 0.5], [0.73, 0.5], [0.27, 0.75], [0.73, 0.75]],
  };
  return (
    <Animated.View style={[styles.die, { width: size, height: size, borderRadius: size * 0.2, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '720deg'] }) }, { scale: spin.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.25, 1] }) }] }]}>
      {(pips[n] ?? []).map(([x, y], i) => (
        <View key={i} style={{ position: 'absolute', left: x * size - size * 0.09, top: y * size - size * 0.09, width: size * 0.18, height: size * 0.18, borderRadius: size, backgroundColor: n === 1 ? '#DC2626' : '#111827' }} />
      ))}
    </Animated.View>
  );
}

/**
 * Business (owner, 2026-12-03, a world trading game like Richup): a square board of countries and
 * their cities, airports, utilities, surprises, taxes and jail. Roll the dice, buy what you land on,
 * collect rent, own a whole country to build houses and a hotel, mortgage, and trade with the
 * others. Bankrupt = out; the last one standing (or the richest when the rounds run out) wins.
 */
export function BizBoard({
  state,
  seconds,
  busy,
  act,
}: {
  state: PartyState;
  seconds: number;
  busy: boolean;
  act: {
    roll: () => void;
    buy: (yes: boolean) => void;
    build: (tile: number, up: boolean) => void;
    mortgage: (tile: number, on: boolean) => void;
    bail: () => void;
    end: () => void;
    trade: (to: string, give: number[], giveCash: number, get: number[], getCash: number) => Promise<boolean>;
    reply: (accept: boolean) => void;
  };
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const g = state.game;
  const s = g.state;
  const me = state.me.userId;
  const map: BizMap = BIZ_MAPS[g.options.map === 'india' ? 'india' : 'world'];
  const order = s.order ?? [];
  const players = useMemo(() => order.map((id) => state.players.find((p) => p.userId === id)).filter(Boolean) as PartyPlayer[], [order, state.players]);
  const colorOf = (id: string) => TOKEN[Math.max(0, order.indexOf(id)) % TOKEN.length];
  const nameOf = (id?: string) => (id === me ? t('party.you') : players.find((p) => p.userId === id)?.name.split(' ')[0] ?? '');
  const owner = s.owner ?? {};
  const level = s.level ?? {};
  const mort = s.mort ?? {};
  const cash = s.cash ?? {};
  const out = s.out ?? [];
  const myTurn = s.turn === me && g.status === 'playing';
  const pos = (s.pos ?? {}) as Record<string, number>;
  const myPos = pos[me] ?? 0;
  const tileHere = BIZ_BOARD[myPos];

  const size = Math.min(width - 12, 430);
  const cell = size / 9;
  const tileName = (i: number) => {
    const tl = BIZ_BOARD[i];
    if (tl.k === 'city' || tl.k === 'air' || tl.k === 'util') return bizTileName(map, i);
    if (tl.k === 'chance') return t('party.biz.surprise');
    if (tl.k === 'tax') return t('party.biz.tax');
    return t(`party.biz.${tl.k}`);
  };

  // ------------------------------------------------------------ tokens walk tile by tile
  const anims = useRef<Record<string, Animated.ValueXY>>({}).current;
  const shown = useRef<Record<string, number>>({});
  const xyOf = (i: number, id: string) => {
    const { col, row } = bizCell(i);
    const k = order.indexOf(id);
    const ox = ((k % 3) - 1) * cell * 0.22;
    const oy = (Math.floor(k / 3) - 0.3) * cell * 0.22;
    return { x: col * cell + cell / 2 + ox - cell * 0.17, y: row * cell + cell / 2 + oy - cell * 0.17 };
  };
  useEffect(() => {
    for (const id of order) {
      const to = pos[id] ?? 0;
      const a = (anims[id] ??= new Animated.ValueXY(xyOf(to, id)));
      const from = shown.current[id];
      shown.current[id] = to;
      if (from === undefined || from === to) {
        a.setValue(xyOf(to, id));
        continue;
      }
      // Forward along the board, a step at a time (a jump back or to jail goes straight).
      const steps = (to - from + 32) % 32;
      if (steps > 12 || to === 8 && s.jail?.[id]) {
        Animated.timing(a, { toValue: xyOf(to, id), duration: 450, useNativeDriver: false }).start();
        continue;
      }
      Animated.sequence(
        Array.from({ length: steps }, (_, j) => Animated.timing(a, { toValue: xyOf((from + j + 1) % 32, id), duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: false })),
      ).start();
      if (id === me) playGameSound('step');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(pos), cell]);

  // ------------------------------------------------------------ dice tumble
  const spin = useRef(new Animated.Value(0)).current;
  const lastAt = (s as { last?: { at?: number } }).last?.at;
  useEffect(() => {
    if (!lastAt) return;
    spin.setValue(0);
    Animated.timing(spin, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    playGameSound('dice');
  }, [lastAt, spin]);

  // ------------------------------------------------------------ surprise card
  const [card, setCard] = useState<{ c: number; u: string } | null>(null);
  const cardAt = useRef(s.card?.at);
  useEffect(() => {
    if (!s.card || s.card.at === cardAt.current) return;
    cardAt.current = s.card.at;
    setCard({ c: s.card.c, u: s.card.u });
    const id = setTimeout(() => setCard(null), 3200);
    return () => clearTimeout(id);
  }, [s.card]);

  // ------------------------------------------------------------ sheets
  const [tile, setTile] = useState<number | null>(null);
  const [tradeWith, setTradeWith] = useState<string | null>(null);
  const incoming = s.trade && s.trade.to === me ? s.trade : null;
  const outgoing = s.trade && s.trade.from === me ? s.trade : null;

  const logText = (e: BizLogEntry) => {
    const n = e.n ?? 0;
    switch (e.t) {
      case 'start':
        return t('party.biz.logStart', { name: nameOf(e.u) });
      case 'rent':
        return t('party.biz.logRent', { name: nameOf(e.u), to: nameOf(e.to), amount: money(n), place: tileName(e.tile ?? 0) });
      case 'tax':
        return t('party.biz.logTax', { name: nameOf(e.u), amount: money(n) });
      case 'card':
        return t('party.biz.logCard', { name: nameOf(e.u), card: t(`party.biz.card${e.c ?? 0}`) });
      case 'buy':
        return t('party.biz.logBuy', { name: nameOf(e.u), place: tileName(e.tile ?? 0), amount: money(n) });
      case 'build':
        return t('party.biz.logBuild', { name: nameOf(e.u), place: tileName(e.tile ?? 0), level: n === 5 ? '🏨' : '🏠'.repeat(n) });
      case 'jail':
        return t('party.biz.logJail', { name: nameOf(e.u) });
      case 'broke':
        return t('party.biz.logBroke', { name: nameOf(e.u) });
      case 'trade':
        return t('party.biz.logTrade', { name: nameOf(e.u), to: nameOf(e.to) });
      default:
        return '';
    }
  };

  const dice = s.dice ?? [1, 1];
  const inJail = (s.jail?.[me] ?? 0) > 0;
  const buyPrice = tileHere && 'price' in tileHere ? tileHere.price : 0;
  const log = s.log ?? [];

  return (
    <View>
      {/* Turn + round */}
      <View style={styles.topRow}>
        <View style={styles.roundPill}>
          <T style={styles.roundText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {s.maxRounds ? t('party.biz.roundOf', { n: s.round ?? 1, total: s.maxRounds }) : t('party.biz.round', { n: s.round ?? 1 })}
          </T>
        </View>
        <LinearGradient colors={myTurn ? ['#FFF1A8', '#F5B700'] : [colorOf(s.turn ?? ''), colorOf(s.turn ?? '')]} style={styles.turnPill}>
          <T style={[styles.turnText, { color: myTurn ? '#3B1D00' : '#fff' }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {myTurn ? `⭐ ${t('party.board.yourTurn')}` : t('party.board.theirTurn', { name: nameOf(s.turn) })}
          </T>
        </LinearGradient>
        <View style={[styles.timer, seconds <= 5 && { backgroundColor: '#DC2626' }]}>
          <T style={styles.timerText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {seconds}s
          </T>
        </View>
      </View>

      {/* The board */}
      <View style={[styles.board, { width: size, height: size, alignSelf: 'center' }]}>
        <LinearGradient colors={['#0F3D2E', '#14532D', '#0B2F22']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {BIZ_BOARD.map((tl, i) => {
          const { col, row } = bizCell(i);
          const corner = tl.k === 'start' || tl.k === 'jail' || tl.k === 'rest' || tl.k === 'gojail';
          const own = owner[i];
          const grp = tl.k === 'city' ? map.groups[tl.g] : null;
          // The colour band sits on the inner side of each tile.
          const side = row === 8 ? 'top' : col === 0 ? 'right' : row === 0 ? 'bottom' : 'left';
          return (
            <Pressable
              key={i}
              onPress={() => (tl.k === 'city' || tl.k === 'air' || tl.k === 'util' ? setTile(i) : undefined)}
              style={[styles.tile, { left: col * cell, top: row * cell, width: cell, height: cell }, own ? { borderColor: colorOf(own), borderWidth: 2 } : null, mort[i] && { opacity: 0.45 }]}
            >
              {corner ? (
                <LinearGradient colors={CORNER[tl.k].bg} style={[StyleSheet.absoluteFill, styles.corner]}>
                  <T style={{ fontSize: cell * 0.36, lineHeight: cell * 0.44 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {CORNER[tl.k].icon}
                  </T>
                  <T style={styles.cornerText} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {t(`party.biz.${tl.k}`)}
                  </T>
                </LinearGradient>
              ) : (
                <View style={[StyleSheet.absoluteFill, styles.tileInner]}>
                  {grp ? (
                    <View
                      style={[
                        styles.band,
                        { backgroundColor: grp.color },
                        side === 'top' ? { top: 0, left: 0, right: 0, height: cell * 0.2 } : side === 'bottom' ? { bottom: 0, left: 0, right: 0, height: cell * 0.2 } : side === 'left' ? { left: 0, top: 0, bottom: 0, width: cell * 0.2 } : { right: 0, top: 0, bottom: 0, width: cell * 0.2 },
                      ]}
                    >
                      {(level[i] ?? 0) > 0 ? (
                        <T style={{ fontSize: cell * 0.15, lineHeight: cell * 0.19 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                          {level[i] === 5 ? '🏨' : '🏠'.repeat(Math.min(4, level[i] ?? 0))}
                        </T>
                      ) : null}
                    </View>
                  ) : null}
                  <T style={{ fontSize: cell * 0.3, lineHeight: cell * 0.36 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {tl.k === 'city' ? grp?.flag : tl.k === 'air' ? '✈️' : tl.k === 'util' ? (i === 10 ? '⚡' : '💧') : tl.k === 'chance' ? '🎁' : tl.k === 'tax' ? '💸' : ''}
                  </T>
                  <T style={styles.tileName} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {tileName(i)}
                  </T>
                  <T style={styles.tilePrice} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {tl.k === 'tax' ? money(tl.tax) : 'price' in tl ? money(tl.price) : ''}
                  </T>
                  {mort[i] ? <T style={styles.mortTag}>M</T> : null}
                </View>
              )}
            </Pressable>
          );
        })}

        {/* The middle: map name, dice, what to do */}
        <View style={[styles.centre, { left: cell + 6, top: cell + 6, width: cell * 7 - 12, height: cell * 7 - 12 }]}>
          <T style={styles.mapTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {g.options.map === 'india' ? '🇮🇳 ' + t('party.biz.mapIndia') : '🌍 ' + t('party.biz.mapWorld')}
          </T>
          <View style={styles.diceRow}>
            <Die n={dice[0] || 1} size={cell * 0.85} spin={spin} />
            <Die n={dice[1] || 1} size={cell * 0.85} spin={spin} />
          </View>
          {myTurn ? (
            <View style={styles.actions}>
              {g.phase === 'roll' ? (
                <>
                  {inJail ? (
                    <Pressable disabled={busy} onPress={act.bail} style={[styles.btn, styles.btnGhost]}>
                      <T style={styles.btnTextLight} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                        {t('party.biz.bail')}
                      </T>
                    </Pressable>
                  ) : null}
                  <Pressable disabled={busy} onPress={act.roll} style={styles.btn}>
                    <LinearGradient colors={['#FFF1A8', '#F5B700']} style={styles.btnFill}>
                      <T style={styles.btnText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                        🎲 {t('party.biz.roll')}
                      </T>
                    </LinearGradient>
                  </Pressable>
                </>
              ) : g.phase === 'buy' ? (
                <>
                  <T style={styles.buyAsk} numberOfLines={2} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {t('party.biz.buyAsk', { place: tileName(myPos), price: money(buyPrice) })}
                  </T>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable disabled={busy || (cash[me] ?? 0) < buyPrice} onPress={() => act.buy(true)} style={[styles.btn, { flex: 1 }, (cash[me] ?? 0) < buyPrice && { opacity: 0.5 }]}>
                      <LinearGradient colors={['#4ADE80', '#16A34A']} style={styles.btnFill}>
                        <T style={[styles.btnText, { color: '#fff' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                          {t('party.biz.buy')}
                        </T>
                      </LinearGradient>
                    </Pressable>
                    <Pressable disabled={busy} onPress={() => act.buy(false)} style={[styles.btn, styles.btnGhost, { flex: 1 }]}>
                      <T style={styles.btnTextLight} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                        {t('party.biz.skip')}
                      </T>
                    </Pressable>
                  </View>
                </>
              ) : (
                <Pressable disabled={busy} onPress={act.end} style={styles.btn}>
                  <LinearGradient colors={(cash[me] ?? 0) < 0 ? ['#F87171', '#DC2626'] : ['#818CF8', '#4F46E5']} style={styles.btnFill}>
                    <T style={[styles.btnText, { color: '#fff' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {(cash[me] ?? 0) < 0 ? t('party.biz.endBroke') : (s.doubles ?? 0) > 0 && !inJail ? t('party.biz.rollAgain') : t('party.biz.endTurn')}
                    </T>
                  </LinearGradient>
                </Pressable>
              )}
            </View>
          ) : null}
          <View style={styles.logBox}>
            {log.slice(0, 3).map((e, i) => (
              <T key={i} style={[styles.logLine, i > 0 && { opacity: 0.6 }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {logText(e)}
              </T>
            ))}
          </View>
        </View>

        {/* Tokens */}
        {order
          .filter((id) => !out.includes(id))
          .map((id) => (
            <Animated.View key={id} pointerEvents="none" style={[styles.token, { width: cell * 0.34, height: cell * 0.34, borderRadius: cell, backgroundColor: colorOf(id), transform: (anims[id] ??= new Animated.ValueXY(xyOf(pos[id] ?? 0, id))).getTranslateTransform() }]}>
              <T style={{ fontSize: cell * 0.16, lineHeight: cell * 0.2, color: '#fff', fontFamily: fonts.bold }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {(players.find((p) => p.userId === id)?.name ?? '?').slice(0, 1).toUpperCase()}
              </T>
            </Animated.View>
          ))}
      </View>

      {/* Trade offers */}
      {outgoing ? (
        <View style={styles.tradeBanner}>
          <T style={styles.tradeText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {t('party.biz.waitingTrade', { name: nameOf(outgoing.to) })}
          </T>
          <Pressable onPress={() => act.reply(false)} style={styles.tradeCancel}>
            <T style={styles.btnTextLight} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('common.cancel')}
            </T>
          </Pressable>
        </View>
      ) : null}

      {/* Players */}
      <View style={styles.players}>
        {players.map((p) => {
          const isOut = out.includes(p.userId);
          const mine = p.userId === me;
          const owned = Object.keys(owner).filter((k) => owner[k] === p.userId).length;
          return (
            <View key={p.userId} style={[styles.pRow, s.turn === p.userId && styles.pTurn, isOut && { opacity: 0.45 }]}>
              <View style={[styles.pDot, { backgroundColor: colorOf(p.userId) }]} />
              <Avatar avatarKey={p.avatarKey} size={30} />
              <View style={{ flex: 1 }}>
                <T style={styles.pName} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {nameOf(p.userId)} {(s.jail?.[p.userId] ?? 0) > 0 ? '🚔' : ''} {isOut ? `· ${t('party.biz.broke')}` : ''}
                </T>
                <T style={styles.pSub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  🏠 {owned} · {t('party.biz.worth')} {money(p.score)}
                </T>
              </View>
              <T style={[styles.pCash, (cash[p.userId] ?? 0) < 0 && { color: '#F87171' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {money(cash[p.userId] ?? 0)}
              </T>
              {!mine && !isOut && !out.includes(me) && g.status === 'playing' && !s.trade ? (
                <Pressable onPress={() => setTradeWith(p.userId)} style={styles.tradeBtn}>
                  <Ionicons name="swap-horizontal" size={16} color="#3B1D00" />
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* A tile's details */}
      <TileSheet
        tile={tile}
        onClose={() => setTile(null)}
        map={map}
        name={tile !== null ? tileName(tile) : ''}
        owner={tile !== null ? owner[tile] : undefined}
        ownerName={tile !== null ? nameOf(owner[tile]) : ''}
        level={tile !== null ? (level[tile] ?? 0) : 0}
        mortgaged={tile !== null ? !!mort[tile] : false}
        mine={tile !== null && owner[tile] === me}
        canAct={myTurn && (g.phase === 'roll' || g.phase === 'act')}
        wholeCountry={tile !== null && BIZ_BOARD[tile].k === 'city' ? bizGroupTiles((BIZ_BOARD[tile] as { g: number }).g).every((j) => owner[j] === me && !mort[j]) : false}
        rentNow={tile !== null ? bizRent(tile, owner, level, 7) : 0}
        busy={busy}
        onBuild={(up) => tile !== null && act.build(tile, up)}
        onMortgage={(on) => tile !== null && act.mortgage(tile, on)}
      />

      {/* Make a trade */}
      <TradeSheet
        to={tradeWith}
        onClose={() => setTradeWith(null)}
        me={me}
        name={nameOf(tradeWith ?? undefined)}
        owner={owner}
        level={level}
        myCash={cash[me] ?? 0}
        theirCash={tradeWith ? (cash[tradeWith] ?? 0) : 0}
        tileName={tileName}
        map={map}
        onSend={async (give, giveCash, get, getCash) => {
          if (!tradeWith) return;
          const ok = await act.trade(tradeWith, give, giveCash, get, getCash);
          if (ok) setTradeWith(null);
        }}
      />

      {/* An offer for me */}
      <Modal visible={!!incoming} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.sheetBack}>
          <View style={styles.offerCard}>
            <T style={styles.sheetTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              🤝 {t('party.biz.offerFrom', { name: nameOf(incoming?.from) })}
            </T>
            <View style={styles.offerCols}>
              <View style={{ flex: 1 }}>
                <T style={styles.offerHead} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.biz.youGet')}
                </T>
                {(incoming?.give ?? []).map((i) => (
                  <T key={i} style={styles.offerItem} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    • {tileName(i)}
                  </T>
                ))}
                {incoming?.giveCash ? <T style={styles.offerItem}>• {money(incoming.giveCash)}</T> : null}
              </View>
              <View style={{ flex: 1 }}>
                <T style={styles.offerHead} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.biz.youGive')}
                </T>
                {(incoming?.get ?? []).map((i) => (
                  <T key={i} style={styles.offerItem} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    • {tileName(i)}
                  </T>
                ))}
                {incoming?.getCash ? <T style={styles.offerItem}>• {money(incoming.getCash)}</T> : null}
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={() => act.reply(false)} style={[styles.btn, styles.btnGhostDark, { flex: 1 }]}>
                <T style={[styles.btnText, { color: '#334155' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.biz.decline')}
                </T>
              </Pressable>
              <Pressable onPress={() => act.reply(true)} style={[styles.btn, { flex: 1 }]}>
                <LinearGradient colors={['#4ADE80', '#16A34A']} style={styles.btnFill}>
                  <T style={[styles.btnText, { color: '#fff' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {t('party.biz.accept')}
                  </T>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* A surprise card */}
      {card ? (
        <View pointerEvents="none" style={styles.cardWrap}>
          <LinearGradient colors={['#F472B6', '#A855F7']} style={styles.surprise}>
            <T style={{ fontSize: 34, lineHeight: 42 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              🎁
            </T>
            <T style={styles.surpriseWho} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.biz.surpriseFor', { name: nameOf(card.u) })}
            </T>
            <T style={styles.surpriseText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t(`party.biz.card${card.c}`)}
            </T>
          </LinearGradient>
        </View>
      ) : null}
    </View>
  );
}

function TileSheet({
  tile,
  onClose,
  map,
  name,
  owner,
  ownerName,
  level,
  mortgaged,
  mine,
  canAct,
  wholeCountry,
  rentNow,
  busy,
  onBuild,
  onMortgage,
}: {
  tile: number | null;
  onClose: () => void;
  map: BizMap;
  name: string;
  owner?: string;
  ownerName: string;
  level: number;
  mortgaged: boolean;
  mine: boolean;
  canAct: boolean;
  wholeCountry: boolean;
  rentNow: number;
  busy: boolean;
  onBuild: (up: boolean) => void;
  onMortgage: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  if (tile === null) return null;
  const tl = BIZ_BOARD[tile];
  const grp = tl.k === 'city' ? map.groups[tl.g] : null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.sheetBack} onPress={onClose}>
        <Pressable style={styles.tileCard} onPress={(e) => e.stopPropagation()}>
          <LinearGradient colors={grp ? [grp.color, grp.color] : ['#475569', '#334155']} style={styles.tileHead}>
            <T style={{ fontSize: 30, lineHeight: 36 }} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {grp ? grp.flag : tl.k === 'air' ? '✈️' : tile === 10 ? '⚡' : '💧'}
            </T>
            <View style={{ flex: 1 }}>
              <T style={styles.tileTitle} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {name}
              </T>
              <T style={styles.tileSub} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {grp ? grp.name : tl.k === 'air' ? t('party.biz.airport') : t('party.biz.utility')} · {'price' in tl ? money(tl.price) : ''}
              </T>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color="#fff" />
            </Pressable>
          </LinearGradient>
          <View style={{ padding: spacing.md, gap: 6 }}>
            <T style={styles.ownerLine} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {owner ? t('party.biz.ownedBy', { name: ownerName }) : t('party.biz.forSale')}
              {mortgaged ? ` · ${t('party.biz.mortgaged')}` : ''}
            </T>
            {tl.k === 'city' ? (
              <>
                {[t('party.biz.rentBase'), '🏠', '🏠🏠', '🏠🏠🏠', '🏠🏠🏠🏠', '🏨'].map((label, i) => (
                  <View key={i} style={[styles.rentRow, level === i && owner ? styles.rentOn : null]}>
                    <T style={styles.rentLabel} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {label}
                    </T>
                    <T style={styles.rentVal} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {money(tl.rent[i])}
                      {i === 0 ? `  (${t('party.biz.doubleWhole')})` : ''}
                    </T>
                  </View>
                ))}
                <T style={styles.houseCost} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {t('party.biz.houseCost', { amount: money(tl.house) })}
                </T>
              </>
            ) : (
              <T style={styles.houseCost} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {tl.k === 'air' ? t('party.biz.airRent') : t('party.biz.utilRent')}
              </T>
            )}
            {owner ? (
              <T style={styles.houseCost} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.biz.rentNow', { amount: money(rentNow) })}
              </T>
            ) : null}
            {mine && canAct ? (
              <View style={{ gap: 6, marginTop: 4 }}>
                {tl.k === 'city' ? (
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable disabled={busy || !wholeCountry || level >= 5} onPress={() => onBuild(true)} style={[styles.btn, { flex: 1 }, (!wholeCountry || level >= 5) && { opacity: 0.45 }]}>
                      <LinearGradient colors={['#4ADE80', '#16A34A']} style={styles.btnFill}>
                        <T style={[styles.btnText, { color: '#fff' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                          {level >= 4 ? t('party.biz.buildHotel') : t('party.biz.buildHouse')}
                        </T>
                      </LinearGradient>
                    </Pressable>
                    <Pressable disabled={busy || level <= 0} onPress={() => onBuild(false)} style={[styles.btn, styles.btnGhostDark, { flex: 1 }, level <= 0 && { opacity: 0.45 }]}>
                      <T style={[styles.btnText, { color: '#334155' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                        {t('party.biz.sellHouse')}
                      </T>
                    </Pressable>
                  </View>
                ) : null}
                {!wholeCountry && tl.k === 'city' ? (
                  <T style={styles.hint} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {t('party.biz.needWhole')}
                  </T>
                ) : null}
                <Pressable disabled={busy} onPress={() => onMortgage(!mortgaged)} style={[styles.btn, styles.btnGhostDark]}>
                  <T style={[styles.btnText, { color: '#334155' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {mortgaged ? t('party.biz.unmortgage', { amount: money(Math.ceil(('price' in tl ? tl.price : 0) * 0.55)) }) : t('party.biz.mortgage', { amount: money(('price' in tl ? tl.price : 0) / 2) })}
                  </T>
                </Pressable>
              </View>
            ) : null}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function TradeSheet({
  to,
  onClose,
  me,
  name,
  owner,
  level,
  myCash,
  theirCash,
  tileName,
  map,
  onSend,
}: {
  to: string | null;
  onClose: () => void;
  me: string;
  name: string;
  owner: Record<string, string>;
  level: Record<string, number>;
  myCash: number;
  theirCash: number;
  tileName: (i: number) => string;
  map: BizMap;
  onSend: (give: number[], giveCash: number, get: number[], getCash: number) => void;
}) {
  const { t } = useTranslation();
  const [give, setGive] = useState<number[]>([]);
  const [get, setGet] = useState<number[]>([]);
  const [giveCash, setGiveCash] = useState(0);
  const [getCash, setGetCash] = useState(0);
  useEffect(() => {
    setGive([]);
    setGet([]);
    setGiveCash(0);
    setGetCash(0);
  }, [to]);
  if (!to) return null;
  const tradable = (who: string) => Object.keys(owner).filter((k) => owner[k] === who && !(level[k] > 0)).map(Number).sort((a, b) => a - b);
  const toggle = (list: number[], set: (v: number[]) => void, i: number) => set(list.includes(i) ? list.filter((x) => x !== i) : [...list, i]);
  const chip = (i: number, on: boolean, onPress: () => void) => {
    const tl = BIZ_BOARD[i];
    const c = tl.k === 'city' ? map.groups[tl.g].color : '#64748B';
    return (
      <Pressable key={i} onPress={onPress} style={[styles.tChip, { borderColor: c }, on && { backgroundColor: c }]}>
        <T style={[styles.tChipText, on && { color: '#fff' }]} numberOfLines={1} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
          {tileName(i)}
        </T>
      </Pressable>
    );
  };
  const stepper = (value: number, set: (v: number) => void, max: number) => (
    <View style={styles.stepRow}>
      <Pressable onPress={() => set(Math.max(0, value - 50))} style={styles.stepBtn}>
        <Ionicons name="remove" size={16} color="#334155" />
      </Pressable>
      <T style={styles.stepVal} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
        {money(value)}
      </T>
      <Pressable onPress={() => set(Math.min(Math.max(0, max), value + 50))} style={styles.stepBtn}>
        <Ionicons name="add" size={16} color="#334155" />
      </Pressable>
    </View>
  );
  const empty = !give.length && !get.length && !giveCash && !getCash;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.sheetBack} onPress={onClose}>
        <Pressable style={styles.tradeCard} onPress={(e) => e.stopPropagation()}>
          <T style={[styles.sheetTitle, { color: '#0F172A' }]} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            🤝 {t('party.biz.tradeWith', { name })}
          </T>
          <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 8 }}>
            <T style={styles.offerHeadDark} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.biz.youGive')}
            </T>
            <View style={styles.chips}>{tradable(me).map((i) => chip(i, give.includes(i), () => toggle(give, setGive, i)))}</View>
            {stepper(giveCash, setGiveCash, myCash)}
            <T style={styles.offerHeadDark} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.biz.youGet')}
            </T>
            <View style={styles.chips}>{tradable(to).map((i) => chip(i, get.includes(i), () => toggle(get, setGet, i)))}</View>
            {stepper(getCash, setGetCash, theirCash)}
          </ScrollView>
          <Pressable disabled={empty} onPress={() => onSend(give, giveCash, get, getCash)} style={[styles.btn, { marginTop: 10 }, empty && { opacity: 0.5 }]}>
            <LinearGradient colors={['#FFF1A8', '#F5B700']} style={styles.btnFill}>
              <T style={styles.btnText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                {t('party.biz.sendOffer')}
              </T>
            </LinearGradient>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  roundPill: { paddingHorizontal: 10, height: 30, borderRadius: 15, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  roundText: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: '#FDE68A' },
  turnPill: { flex: 1, height: 30, borderRadius: 15, justifyContent: 'center', paddingHorizontal: 12 },
  turnText: { fontFamily: fonts.display, fontSize: 14, lineHeight: 19 },
  timer: { height: 30, paddingHorizontal: 10, borderRadius: 15, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  timerText: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff' },
  board: { borderRadius: 12, overflow: 'hidden', borderWidth: 3, borderColor: '#FDE68A', marginHorizontal: -spacing.lg + 6 },
  tile: { position: 'absolute', backgroundColor: '#FFFBEB', borderWidth: 0.5, borderColor: 'rgba(120,53,15,0.35)' },
  tileInner: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 1 },
  band: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  tileName: { fontFamily: fonts.bold, fontSize: 7.5, lineHeight: 9.5, color: '#1F2937', maxWidth: '100%' },
  tilePrice: { fontFamily: fonts.semibold, fontSize: 7, lineHeight: 9, color: '#6B7280' },
  mortTag: { position: 'absolute', right: 2, top: 2, fontSize: 8, lineHeight: 10, color: '#DC2626', fontFamily: fonts.bold },
  corner: { alignItems: 'center', justifyContent: 'center' },
  cornerText: { fontFamily: fonts.bold, fontSize: 8, lineHeight: 10, color: '#fff', maxWidth: '96%' },
  centre: { position: 'absolute', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  mapTitle: { fontFamily: fonts.display, fontSize: 16, lineHeight: 21, color: '#FDE68A', letterSpacing: 1 },
  diceRow: { flexDirection: 'row', gap: 12 },
  die: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#CBD5E1', shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 4, elevation: 5 },
  actions: { width: '92%', gap: 6, alignItems: 'stretch' },
  btn: { height: 42, borderRadius: 21, overflow: 'hidden', justifyContent: 'center' },
  btnFill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  btnText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#3B1D00' },
  btnTextLight: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#fff', textAlign: 'center' },
  btnGhost: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)', alignItems: 'center' },
  btnGhostDark: { borderWidth: 1.5, borderColor: '#CBD5E1', alignItems: 'center', backgroundColor: '#F8FAFC' },
  buyAsk: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: '#fff', textAlign: 'center' },
  logBox: { width: '94%', gap: 1 },
  logLine: { fontFamily: fonts.medium, fontSize: 10.5, lineHeight: 14, color: '#E2E8F0', textAlign: 'center' },
  token: { position: 'absolute', left: 0, top: 0, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff', elevation: 6, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 3 },
  tradeBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, padding: 10, borderRadius: 14, backgroundColor: 'rgba(245,183,0,0.2)', borderWidth: 1, borderColor: '#F5B700' },
  tradeText: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, color: '#fff' },
  tradeCancel: { paddingHorizontal: 12, height: 32, borderRadius: 16, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  players: { marginTop: 12, gap: 6 },
  pRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1.5, borderColor: 'transparent' },
  pTurn: { borderColor: '#FDE68A', backgroundColor: 'rgba(253,230,138,0.12)' },
  pDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: '#fff' },
  pName: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#fff' },
  pSub: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 15, color: 'rgba(255,255,255,0.7)' },
  pCash: { fontFamily: fonts.display, fontSize: 15, lineHeight: 20, color: '#86EFAC' },
  tradeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FACC15' },
  sheetBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: spacing.lg },
  sheetTitle: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, color: '#0F172A', textAlign: 'center' },
  tileCard: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#fff' },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: spacing.md },
  tileTitle: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, color: '#fff' },
  tileSub: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: 'rgba(255,255,255,0.9)' },
  ownerLine: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 18, color: '#0F172A' },
  rentRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3, paddingHorizontal: 8, borderRadius: 8 },
  rentOn: { backgroundColor: '#FEF3C7' },
  rentLabel: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: '#334155' },
  rentVal: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#0F172A' },
  houseCost: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: '#475569' },
  hint: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, color: '#B45309', textAlign: 'center' },
  offerCard: { borderRadius: 20, padding: spacing.lg, gap: 12, backgroundColor: '#fff' },
  offerCols: { flexDirection: 'row', gap: 10 },
  offerHead: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#4338CA', marginBottom: 4 },
  offerHeadDark: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, color: '#4338CA' },
  offerItem: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: '#0F172A' },
  tradeCard: { borderRadius: 20, padding: spacing.md, backgroundColor: '#fff' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tChip: { paddingHorizontal: 10, height: 30, borderRadius: 15, borderWidth: 1.5, justifyContent: 'center' },
  tChipText: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, color: '#0F172A' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start' },
  stepBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E2E8F0' },
  stepVal: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19, color: '#0F172A', minWidth: 70, textAlign: 'center' },
  cardWrap: { position: 'absolute', left: 0, right: 0, top: '28%', alignItems: 'center' },
  surprise: { width: 240, padding: 16, borderRadius: 18, alignItems: 'center', gap: 4, borderWidth: 2, borderColor: '#fff' },
  surpriseWho: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: '#fff' },
  surpriseText: { fontFamily: fonts.display, fontSize: 16, lineHeight: 22, color: '#fff', textAlign: 'center' },
});
