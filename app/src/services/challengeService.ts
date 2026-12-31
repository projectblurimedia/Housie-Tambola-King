import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';

/** Challenges (migration 20270325000001): a daily streak of tasks for N days, then a reward, once. */
export type ChallengeTaskKind = 'daily_bonus' | 'games' | 'housie_games' | 'party_games' | 'prizes';
export type ChallengeReward =
  | { type: 'theme_pick'; days: number }
  | { type: 'premium_days'; days: number }
  | { type: 'coins'; amount: number }
  | { type: 'aurex'; amount: number };

export interface ChallengeTask {
  kind: ChallengeTaskKind;
  target: number;
  /** done today (capped at the target) */
  done: number;
}

export interface Challenge {
  code: string;
  title: string;
  description: string;
  days: number;
  reward: ChallengeReward;
  requires: string | null;
  requiresTitle: string | null;
  status: 'active' | 'ready' | 'claimed' | 'locked';
  streak: number;
  todayDone: boolean;
  daysLeft: number;
  tasks: ChallengeTask[];
  claimedAt: string | null;
}

export interface MyChallenges {
  on: boolean;
  list: Challenge[];
}

export const challengesKey = ['challenges'] as const;

export const challengeService = {
  async mine(): Promise<MyChallenges> {
    return unwrap(await supabase.rpc('get_my_challenges')) as MyChallenges;
  },
  async claim(code: string, pack?: string): Promise<{ ok: boolean; reward: Record<string, unknown> }> {
    return unwrap(await supabase.rpc('claim_challenge', { p_code: code, p_pack: pack ?? null })) as { ok: boolean; reward: Record<string, unknown> };
  },
};
