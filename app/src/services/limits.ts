import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';

export interface PlayLimits {
  premium: boolean;
  housiePlayers: number;
  housieTickets: number;
  partyPlayers: number;
  /** Every plan's numbers, for the "Premium: up to …" hint. */
  all?: { housiePlayers: { free: number; premium: number }; housieTickets: { free: number; premium: number }; partyPlayers: { free: number; premium: number } };
}

const FALLBACK: PlayLimits = { premium: false, housiePlayers: 10, housieTickets: 4, partyPlayers: 10 };

/** Max players / tickets for rooms and games I host (owner, 2026-12-16: more with Premium; admin-set). */
export function usePlayLimits(): PlayLimits {
  const q = useQuery({
    queryKey: ['playLimits'],
    queryFn: async () => unwrap(await supabase.rpc('get_play_limits')) as PlayLimits,
    staleTime: 5 * 60_000,
  });
  return q.data ?? FALLBACK;
}
