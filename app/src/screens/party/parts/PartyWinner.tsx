import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar } from '@/components/Avatar';
import { T } from '@/components/ui';
import { fonts } from '@/theme';
import { heroGradient } from '@/theme/colors';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { playGameSound, warmGameSounds } from '@/services/sounds';
import { warmCelebrations } from '@/components/Celebration';
import { useTranslation } from 'react-i18next';
import type { PartyPlayer, PartyState } from '@/services/partyService';
import { isCelebration, celebrationOfAvatar, type CelebrationKey } from '@/components/Celebration';
import { useCelebrationStore } from '@/state/celebrationStore';
import { useSettingsStore } from '@/state/settingsStore';
import { useWinnerStore } from '@/state/winnerStore';

const shownFor = new Set<string>();

/**
 * The end of a party game: the same winner card as Housie (owner, 2026-12-27), pushed into the shared winner
 * card queue with the game's name in place of the prize and the coins won; nothing is drawn here.
 */
export function PartyWinner({ state }: { state: PartyState }) {
  const { t } = useTranslation();
  const g = state.game;
  const winnerIds =
    g.state.winners ?? (g.state.winnerId ? [g.state.winnerId] : [...state.players].sort((a, b) => b.score - a.score).slice(0, 1).map((p) => p.userId));
  const key = `${g.id}:${g.roundNo}:${winnerIds.join(',')}`;
  const picks = useCelebrationStore((st) => st.byUser);
  const loadPicks = useCelebrationStore((st) => st.load);
  const myCel = useSettingsStore((st) => st.celebration);
  const playerIds = state.players.map((p) => p.userId).join(',');
  // Everyone's celebration picks are read ahead, so the winner card plays at once.
  useEffect(() => {
    if (playerIds) void loadPicks(playerIds.split(','));
  }, [playerIds, loadPicks]);
  // Work every player's celebration (and its sound) out ahead while the game is still on, like Housie does:
  // working it out at the moment of the win is what made the winner card hang.
  useEffect(() => {
    const cels = [myCel, ...state.players.map((p) => picks[p.userId] ?? celebrationOfAvatar(p.avatarKey))];
    warmCelebrations(cels);
    warmGameSounds(cels);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myCel, picks, playerIds]);
  const [intro, setIntro] = useState<{ names: string; avatars: string[] } | null>(null);
  /** The winner's own celebration (Housie rules): mine when I won; one other winner = theirs;
   *  several winners with different picks = the plain card with the game's own music. */
  const celOf = (id: string): CelebrationKey | null => {
    const k = picks[id];
    if (isCelebration(k)) return k;
    const p = state.players.find((x) => x.userId === id);
    return celebrationOfAvatar(p?.avatarKey);
  };
  const iWonNow = winnerIds.includes(state.me.userId);
  const others = [...new Set(winnerIds.filter((id) => id !== state.me.userId).map((id) => celOf(id) ?? '-'))];
  const shownCel: CelebrationKey | null = iWonNow ? (isCelebration(myCel) ? myCel : null) : others.length === 1 && isCelebration(others[0]) ? others[0] : null;

  // The Housie winner card for every party game (owner, 2026-12-27): the winner's own theme card (an ultra pack
  // card for an ultra theme), their celebration and sound on every phone, the game's name in place of the prize.
  const announceParty = useWinnerStore((st) => st.announceParty);
  useEffect(() => {
    if (g.status !== 'finished' || shownFor.has(key)) return;
    shownFor.add(key);
    const winners = winnerIds.map((id) => state.players.find((p) => p.userId === id)).filter(Boolean) as PartyPlayer[];
    if (!winners.length) return;
    const payout = g.state.payout;
    const pill = payout?.pot && g.entryCoins ? (winners.length > 1 ? t('party.wonEach', { count: payout.each }) : t('party.wonCoins', { count: payout.pot })) : undefined;
    // First a short spotlight on the winner with a drum roll (everyone sees who won), then the winner card.
    setIntro({ names: winners.map((w) => w.name.trim().split(/\s+/)[0]).join(', '), avatars: winners.slice(0, 3).map((w) => w.avatarKey) });
    playGameSound('reveal');
    // (no clean-up: the card must still come if this screen part re-mounts during the spotlight)
    setTimeout(() => {
      setIntro(null);
      announceParty(`party:${key}`, {
      prize: 'full_house',
      amount: 0,
      winners: winners.map((w) => ({ userId: w.userId, name: w.name, avatarKey: w.avatarKey, ticketSerial: 0, numbers: [] })),
      label: t(`party.${g.kind}.title`),
      pill,
      party: g.kind,
      });
    }, 2100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.status, key]);
  // (shownCel is worked out the same way by the winner card itself)
  void shownCel;
  return intro ? <WinnerSpotlight names={intro.names} avatars={intro.avatars} title={t('party.winnerIs', { name: intro.names })} /> : null;
}

/** The moment before the winner card: the winner's photo pops into a spotlight with light rings and their name. */
function WinnerSpotlight({ avatars, title }: { names: string; avatars: string[]; title: string }) {
  const v = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
    Animated.loop(Animated.timing(ring, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true })).start();
  }, [v, ring]);
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={st.back}>
        {[0, 0.5].map((o) => (
          <Animated.View
            key={o}
            style={[
              st.ring,
              { borderColor: heroGradient[2] },
              {
                opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }),
                transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.8 + o * 0.3, 2.1 + o * 0.3] }) }],
              },
            ]}
          />
        ))}
        <Animated.View style={{ alignItems: 'center', opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }}>
          <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.photoEdge}>
            <View style={[st.photoInner, { backgroundColor: heroGradient[1] }]}>
              <View style={{ flexDirection: 'row' }}>
                {avatars.map((a, i) => (
                  <View key={i} style={{ marginLeft: i ? -24 : 0 }}>
                    <Avatar avatarKey={a} size={avatars.length > 1 ? 72 : 104} />
                  </View>
                ))}
              </View>
            </View>
          </LinearGradient>
          <T style={st.name} numberOfLines={2} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
            {title}
          </T>
        </Animated.View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  ring: { position: 'absolute', width: 150, height: 150, borderRadius: 75, borderWidth: 4 },
  photoEdge: { borderRadius: 999, padding: 4 },
  photoInner: { borderRadius: 999, padding: 8 },
  name: { marginTop: 18, fontFamily: fonts.display, fontSize: 32, lineHeight: 40, color: '#FFFFFF', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 8 },
});

