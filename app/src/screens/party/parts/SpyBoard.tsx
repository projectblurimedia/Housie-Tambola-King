import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/Avatar';
import { Row, T } from '@/components/ui';
import { Rays } from '@/components/Wordmark';
import { spyCard, spyWord } from '@/game/engine/party';
import type { PartyPlayer, PartyState } from '@/services/partyService';
import { playGameSound, withTap } from '@/services/sounds';
import { fonts, spacing } from '@/theme';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { RoundBar } from './PartyCommon';
import { GOLD_EDGE, GOLD_FILL, GoldFrame, Medallion, ShineSweep } from './Premium';

const CARD_COLORS: [string, string, string] = ['#021C1B', '#0F766E', '#14B8A6'];
const SPY_COLORS: [string, string, string] = ['#0B0F19', '#1E293B', '#334155'];

/**
 * Find the Spy (owner, 2026-12-07), one round: everyone's card shows the same word except the spy's,
 * which is blank. Each player writes one word about it (hidden until all have written), then everyone
 * votes who the spy is. The reveal shows the spy, the word, the votes and the points.
 */
export function SpyBoard({
  state,
  seconds,
  onClue,
  onVote,
}: {
  state: PartyState;
  seconds: number;
  onClue: (text: string) => Promise<boolean>;
  onVote: (userId: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const g = state.game;
  const me = state.me;
  const lang = i18n.language;
  const card = spyCard(me.role, lang);
  const iPlay = card !== null;
  const nameOf = (id?: string | null) => state.players.find((p) => p.userId === id)?.name ?? '';
  const playerOf = (id?: string | null) => state.players.find((p) => p.userId === id);

  // Sounds: cards dealt, then the reveal with a cheer (my side won) or a "wah-wah".
  const heard = useRef('');
  useEffect(() => {
    const key = `${g.roundNo}:${g.phase}`;
    if (heard.current === key) return;
    const first = heard.current === '';
    heard.current = key;
    if (first) return;
    if (g.phase === 'clue') playGameSound('deal');
    if (g.phase === 'vote') playGameSound('pick');
    if (g.phase === 'reveal') {
      playGameSound('reveal');
      const iAmSpy = g.state.spyId === me.userId;
      const won = iAmSpy ? !g.state.caught : !!g.state.caught;
      const id = setTimeout(() => playGameSound(won ? 'right' : 'wrong'), 650);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.roundNo, g.phase]);

  // The card turns over at the start of every round.
  const flip = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    flip.setValue(0);
    Animated.spring(flip, { toValue: 1, friction: 7, tension: 45, useNativeDriver: true }).start();
  }, [g.roundNo, flip]);

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => setText(''), [g.roundNo]);
  const send = async () => {
    const v = text.trim();
    if (!v || sending) return;
    setSending(true);
    const ok = await onClue(v);
    setSending(false);
    if (ok) setText('');
  };

  const active = state.players.filter((p) => p.active);
  const done = active.filter((p) => p.picked).length;

  // ------------------------------------------------------------------ reveal
  if (g.phase === 'reveal') {
    const caught = !!g.state.caught;
    const spy = playerOf(g.state.spyId);
    const tally = g.state.tally ?? {};
    const points = g.state.points ?? {};
    const clues = g.state.clues ?? [];
    const rows = [...active].sort((a, b) => (tally[b.userId] ?? 0) - (tally[a.userId] ?? 0));
    return (
      <View>
        <RoundBar state={state} seconds={seconds} label={t('party.nextRoundIn', { count: seconds })} />
        <GoldFrame radius={24} colors={caught ? ['#022C1A', '#065F46', '#059669'] : ['#2B0606', '#7F1D1D', '#DC2626']} innerStyle={styles.banner}>
          <View style={styles.bannerRays} pointerEvents="none">
            <Rays size={500} opacity={0.1} count={20} />
          </View>
          <Medallion emoji={caught ? '🎯' : '🕵️'} size={70} />
          <T style={styles.bannerTitle} center>
            {caught ? t('party.spy.caught') : t('party.spy.escaped')}
          </T>
          {spy ? (
            <Row gap={8} style={{ marginTop: 4 }}>
              <LinearGradient colors={GOLD_EDGE} style={styles.ring}>
                <Avatar avatarKey={spy.avatarKey} size={30} />
              </LinearGradient>
              <T variant="bodyMedium" color="#fff">
                {t('party.spy.wasSpy', { name: spy.userId === me.userId ? t('common.you') : spy.name })}
              </T>
            </Row>
          ) : null}
          <View style={styles.wordPill}>
            <T variant="tiny" color="rgba(255,255,255,0.8)">
              {t('party.spy.theWord')}
            </T>
            <T style={styles.wordPillText} numberOfLines={1}>
              {spyWord(g.state.word, lang)}
            </T>
          </View>
        </GoldFrame>

        <GoldFrame radius={20} style={{ marginTop: spacing.md }} innerStyle={{ padding: spacing.md, gap: 2 }}>
          {rows.map((p) => {
            const isSpy = p.userId === g.state.spyId;
            const clue = clues.find((c) => c.userId === p.userId)?.text ?? '';
            const pts = points[p.userId] ?? 0;
            return (
              <Row key={p.userId} gap={spacing.sm} style={{ paddingVertical: 5 }}>
                <LinearGradient colors={isSpy ? ['#F87171', '#7F1D1D'] : GOLD_EDGE} style={styles.ring}>
                  <Avatar avatarKey={p.avatarKey} size={32} />
                </LinearGradient>
                <View style={{ flex: 1 }}>
                  <T variant="smallBold" color={p.userId === me.userId ? '#FDE68A' : '#fff'} numberOfLines={1}>
                    {isSpy ? '🕵️ ' : ''}
                    {p.userId === me.userId ? t('common.you') : p.name}
                  </T>
                  <T variant="tiny" color="rgba(255,255,255,0.75)" numberOfLines={1}>
                    “{clue || '—'}”
                  </T>
                </View>
                <View style={styles.votePill}>
                  <Ionicons name="hand-left" size={11} color="#fff" />
                  <T variant="tiny" color="#fff" maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                    {tally[p.userId] ?? 0}
                  </T>
                </View>
                <T variant="smallBold" color={pts > 0 ? '#86EFAC' : 'rgba(255,255,255,0.5)'} style={{ minWidth: 44, textAlign: 'right' }}>
                  +{pts}
                </T>
              </Row>
            );
          })}
        </GoldFrame>
      </View>
    );
  }

  // ------------------------------------------------------------------ my card (clue + vote)
  const cardView = card ? (
    <Animated.View
      style={{
        opacity: flip,
        transform: [
          { perspective: 900 },
          { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['100deg', '0deg'] }) },
          { scale: flip.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) },
        ],
      }}
    >
      <GoldFrame radius={26} width={2.5} colors={card.spy ? SPY_COLORS : CARD_COLORS} innerStyle={[styles.card, g.phase === 'vote' && styles.cardSmall]}>
        <View style={styles.cardRays} pointerEvents="none">
          <Rays size={560} opacity={0.1} count={24} />
        </View>
        <View style={styles.innerBorder} pointerEvents="none" />
        {card.spy ? (
          <>
            <T variant="tiny" color="#FDE68A" style={{ letterSpacing: 3 }}>
              {t('party.spy.youAreSpy').toUpperCase()}
            </T>
            {/* The blank card: an empty dashed space where the word would be. */}
            <View style={[styles.blank, g.phase === 'vote' && { height: 44 }]}>
              <T style={styles.blankMark} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                ?
              </T>
            </View>
            {g.phase === 'clue' ? (
              <T variant="small" color="rgba(255,255,255,0.9)" center>
                {t('party.spy.spyHint')}
              </T>
            ) : null}
          </>
        ) : (
          <>
            <T variant="tiny" color="#FDE68A" style={{ letterSpacing: 3 }}>
              {t('party.spy.yourWord').toUpperCase()}
            </T>
            <T style={[styles.word, g.phase === 'vote' && { fontSize: 24, lineHeight: 32 }]} center numberOfLines={1} adjustsFontSizeToFit>
              {card.word}
            </T>
            {g.phase === 'clue' ? (
              <T variant="small" color="rgba(255,255,255,0.9)" center>
                {t('party.spy.wordHint')}
              </T>
            ) : null}
          </>
        )}
      </GoldFrame>
    </Animated.View>
  ) : (
    <GoldFrame radius={20} colors={SPY_COLORS} innerStyle={{ padding: spacing.md, alignItems: 'center' }}>
      <T variant="small" color="#fff" center>
        {t('party.spy.watching')}
      </T>
    </GoldFrame>
  );

  // ------------------------------------------------------------------ clue
  if (g.phase === 'clue') {
    return (
      <View>
        <RoundBar state={state} seconds={seconds} label={t('party.spy.writeLabel')} />
        {cardView}
        {iPlay ? (
          me.clue ? (
            <Row gap={8} style={styles.sent}>
              <Ionicons name="checkmark-circle" size={20} color="#86EFAC" />
              <View style={{ flex: 1 }}>
                <T variant="smallBold" color="#fff" numberOfLines={1}>
                  {t('party.spy.yourClue', { text: me.clue })}
                </T>
                <T variant="tiny" color="rgba(255,255,255,0.75)">
                  {t('party.spy.waitingOthers', { done, total: active.length })}
                </T>
              </View>
            </Row>
          ) : (
            <View style={{ marginTop: spacing.md, gap: 6 }}>
              <T variant="smallBold" color="#fff">
                {t('party.spy.writeTitle')}
              </T>
              <Row gap={8}>
                <TextInput
                  value={text}
                  onChangeText={setText}
                  placeholder={t('party.spy.writePlaceholder')}
                  placeholderTextColor="rgba(255,255,255,0.45)"
                  maxLength={30}
                  returnKeyType="send"
                  onSubmitEditing={send}
                  style={styles.input}
                />
                <Pressable onPress={withTap(send)} disabled={!text.trim() || sending} accessibilityLabel={t('party.spy.send')} style={({ pressed }) => [styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.95 }] }]}>
                  <LinearGradient colors={GOLD_FILL} style={styles.sendFill}>
                    <Ionicons name="send" size={20} color="#3B1D00" />
                  </LinearGradient>
                </Pressable>
              </Row>
            </View>
          )
        ) : null}
        <Row gap={6} style={styles.chips}>
          {active.map((p) => (
            <Row key={p.userId} gap={5} style={[styles.chip, p.picked && styles.chipDone]}>
              <Avatar avatarKey={p.avatarKey} size={20} />
              <T variant="tiny" color="#fff" numberOfLines={1}>
                {p.userId === me.userId ? t('common.you') : p.name.split(' ')[0]}
              </T>
              <Ionicons name={p.picked ? 'checkmark' : 'create-outline'} size={13} color={p.picked ? '#86EFAC' : 'rgba(255,255,255,0.6)'} />
            </Row>
          ))}
        </Row>
      </View>
    );
  }

  // ------------------------------------------------------------------ vote
  const clues = g.state.clues ?? [];
  return (
    <View>
      <RoundBar state={state} seconds={seconds} label={t('party.spy.voteLabel', { done, total: active.length })} />
      {cardView}
      <View style={{ marginTop: spacing.md, marginBottom: 6 }}>
        <T style={styles.voteTitle}>{t('party.spy.whoIsSpy')}</T>
        <T variant="tiny" color="rgba(255,255,255,0.8)">
          {iPlay ? (me.vote ? t('party.spy.votedFor', { name: nameOf(me.vote) }) : t('party.spy.tapToVote')) : t('party.spy.watching')}
        </T>
      </View>
      <View style={{ gap: 8 }}>
        {clues.map((c) => {
          const p = playerOf(c.userId);
          if (!p) return null;
          const mine = p.userId === me.userId;
          const chosen = me.vote === p.userId;
          return (
            <VoteRow key={p.userId} player={p} clue={c.text} mine={mine} chosen={chosen} disabled={!iPlay || mine} onPress={() => onVote(p.userId)} meLabel={t('common.you')} votedLabel={t('party.spy.yourVote')} />
          );
        })}
      </View>
    </View>
  );
}

/** One player's word in the vote list; tap = my vote (gold when chosen). */
function VoteRow({
  player,
  clue,
  mine,
  chosen,
  disabled,
  onPress,
  meLabel,
  votedLabel,
}: {
  player: PartyPlayer;
  clue: string;
  mine: boolean;
  chosen: boolean;
  disabled: boolean;
  onPress: () => void;
  meLabel: string;
  votedLabel: string;
}) {
  return (
    <Pressable onPress={withTap(onPress)} disabled={disabled} style={({ pressed }) => [pressed && { transform: [{ scale: 0.98 }] }]}>
      <LinearGradient
        colors={chosen ? ['#FFF1A8', '#F5B700', '#B45309'] : ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.04)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.voteRow, chosen && styles.voteRowOn]}
      >
        {chosen ? <ShineSweep every={2200} /> : null}
        <View>
          <LinearGradient colors={GOLD_EDGE} style={styles.ring}>
            <Avatar avatarKey={player.avatarKey} size={40} />
          </LinearGradient>
          {player.picked ? (
            <View style={styles.votedDot}>
              <Ionicons name="checkmark" size={10} color="#fff" />
            </View>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <T variant="tiny" color={chosen ? '#3B1D00' : 'rgba(255,255,255,0.75)'} numberOfLines={1}>
            {mine ? meLabel : player.name}
          </T>
          <T style={[styles.clue, chosen && { color: '#3B1D00' }]} numberOfLines={1}>
            {clue ? `“${clue}”` : '—'}
          </T>
        </View>
        {chosen ? (
          <View style={styles.yourVote}>
            <Ionicons name="hand-left" size={12} color="#FDE68A" />
            <T variant="tiny" color="#FDE68A">
              {votedLabel}
            </T>
          </View>
        ) : null}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, paddingVertical: spacing.xl, alignItems: 'center', gap: 6 },
  cardSmall: { paddingVertical: spacing.md },
  cardRays: { position: 'absolute', top: -140, left: '50%', marginLeft: -280 },
  innerBorder: { position: 'absolute', left: 8, right: 8, top: 8, bottom: 8, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(253,230,138,0.45)' },
  word: { fontFamily: fonts.display, fontSize: 36, lineHeight: 46, color: '#FDE68A', letterSpacing: 1, marginVertical: 4 },
  blank: { width: '70%', height: 64, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.45)', backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center', marginVertical: 4 },
  blankMark: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: 'rgba(255,255,255,0.55)' },
  input: { flex: 1, height: 50, borderRadius: 25, paddingHorizontal: 18, paddingVertical: 0, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1.5, borderColor: 'rgba(153,246,228,0.6)', color: '#fff', fontFamily: fonts.medium, fontSize: 16, includeFontPadding: false, textAlignVertical: 'center' },
  sendBtn: { width: 50, height: 50, borderRadius: 25, overflow: 'hidden' },
  sendFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sent: { marginTop: spacing.md, padding: spacing.md, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(134,239,172,0.45)' },
  chips: { flexWrap: 'wrap', marginTop: spacing.md },
  chip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', maxWidth: '48%' },
  chipDone: { borderColor: 'rgba(134,239,172,0.6)', backgroundColor: 'rgba(22,163,74,0.22)' },
  voteTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FDE68A' },
  voteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm + 2, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
  voteRowOn: { borderColor: '#FFF1A8', borderWidth: 1.5 },
  votedDot: { position: 'absolute', right: -2, bottom: -2, width: 16, height: 16, borderRadius: 8, backgroundColor: '#16A34A', borderWidth: 1.5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  clue: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 23, color: '#fff' },
  yourVote: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(59,29,0,0.85)' },
  ring: { padding: 2, borderRadius: 24 },
  banner: { padding: spacing.lg, alignItems: 'center', gap: 4 },
  bannerRays: { position: 'absolute', top: -180, left: '50%', marginLeft: -250 },
  bannerTitle: { fontFamily: fonts.display, fontSize: 24, lineHeight: 32, color: '#fff', marginTop: 6 },
  wordPill: { marginTop: spacing.sm, alignItems: 'center', paddingHorizontal: 18, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.6)' },
  wordPillText: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: '#FDE68A' },
  votePill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.15)' },
});
