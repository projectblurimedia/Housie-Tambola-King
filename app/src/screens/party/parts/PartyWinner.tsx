import { useEffect } from 'react';
import { warmGameSounds } from '@/services/sounds';
import { warmCelebrations } from '@/components/Celebration';
import { useTranslation } from 'react-i18next';
import type { PartyPlayer, PartyState } from '@/services/partyService';
import { isCelebration, celebrationOfAvatar, type CelebrationKey } from '@/components/Celebration';
import { useCelebrationStore } from '@/state/celebrationStore';
import { useSettingsStore } from '@/state/settingsStore';
import { useWinnerStore } from '@/state/winnerStore';

const shownFor = new Set<string>();
/** The winner card key of a finished game (same as PartyWinner works out). */
export function partyWinKey(state: PartyState): string {
  const g = state.game;
  const ids = g.state.winners ?? (g.state.winnerId ? [g.state.winnerId] : [...state.players].sort((a, b) => b.score - a.score).slice(0, 1).map((p) => p.userId));
  return `${g.id}:${g.roundNo}:${ids.join(',')}`;
}
/** Has the winner card of this game been put up yet? (the result screen waits for it) */
export const partyWinShown = (state: PartyState) => shownFor.has(partyWinKey(state));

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
  useEffect(() => {
    if (!playerIds) return;
    const id = setInterval(() => void useCelebrationStore.getState().load(playerIds.split(','), true), 30_000);
    return () => clearInterval(id);
  }, [playerIds]);
  // Work every player's celebration (and its sound) out ahead while the game is still on, like Housie does:
  // working it out at the moment of the win is what made the winner card hang.
  useEffect(() => {
    const cels = [myCel, ...state.players.map((p) => picks[p.userId] ?? celebrationOfAvatar(p.avatarKey))];
    warmCelebrations(cels);
    warmGameSounds(cels);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myCel, picks, playerIds]);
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
    const pill = payout?.pot
      ? payout.coins === false
        ? `+₹${payout.each}`
        : g.entryCoins
          ? winners.length > 1
            ? t('party.wonEach', { count: payout.each })
            : t('party.wonCoins', { count: payout.each })
          : undefined
      : undefined;
    // The winner card at once, exactly like Housie (the game's own moment — e.g. Colour Rush's last card — has
    // already played on the board). No second pop-up in front of it: two windows at once made it stick.
    {
      announceParty(`party:${key}`, {
      prize: 'full_house',
      amount: 0,
      winners: winners.map((w) => ({ userId: w.userId, name: w.name, avatarKey: w.avatarKey, ticketSerial: 0, numbers: [] })),
      label: t(`party.${g.kind}.title`),
      pill,
      party: g.kind,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.status, key]);
  // (shownCel is worked out the same way by the winner card itself)
  void shownCel;
  return null;
}
