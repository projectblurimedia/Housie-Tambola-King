import { supabase } from '@/lib/supabase';
import type { Achievement, AppSettings, Me } from '@/types/api';
import { unwrap } from './errors';

export type Language = 'en' | 'te';
export type Stake = 'free' | 'coins' | 'amount';
export interface GameHistory {
  housie: { roomId: string; title: string; kind: 'normal' | 'series'; stake: Stake; games: number; tickets: number; players?: number; spent: number; won: number; prizes: number; at: string }[];
  party: { id: string; kind: string; code: string; title?: string | null; host?: string | null; at: string; rounds: number; won: boolean; stake: Stake; entry: number; amount: number; earned: number; players: number; place: number | null }[];
  prizes: { roomId: string; title: string; stake: Stake; gameNo: number; prize: string; amount: number; at: string }[];
}

export const profileService = {
  async getMe(): Promise<Me> {
    return unwrap(await supabase.rpc('get_me')) as Me;
  },

  async updateProfile(patch: { displayName?: string; avatarKey?: string; language?: Language }): Promise<Me> {
    return unwrap(
      await supabase.rpc('update_my_profile', {
        p_display_name: patch.displayName ?? null,
        p_avatar_key: patch.avatarKey ?? null,
        p_language: patch.language ?? null,
      }),
    ) as Me;
  },

  /** Premium profile ring around my photo (null = none); kept with the avatar so every phone sees it. */
  async setFrame(frame: string | null): Promise<Me> {
    return unwrap(await supabase.rpc('set_my_frame', { p_frame: frame })) as Me;
  },

  /** Premium name badge beside my name (null = none); kept with the avatar so every phone sees it. */
  /** Free badges earned by playing, with my progress. */
  async achievements(): Promise<Achievement[]> {
    return (unwrap(await supabase.rpc('get_my_achievements', {})) as Achievement[] | null) ?? [];
  },

  async setBadge(badge: string | null): Promise<Me> {
    return unwrap(await supabase.rpc('set_my_badge', { p_badge: badge })) as Me;
  },

  /** My Show card back, kept with my avatar so every player sees it (store code K.. / PK.., null = none). */
  async setCardBack(code: string | null): Promise<Me> {
    return unwrap(await supabase.rpc('set_my_card_back', { p_code: code })) as Me;
  },

  /** My winner celebration, played on every phone when I win (null = the default card). */
  async setCelebration(code: string | null): Promise<void> {
    unwrap(await supabase.rpc('set_my_celebration', { p_code: code }));
  },

  /** My app theme, so every phone draws my winner card in it. */
  async setAppTheme(key: string | null): Promise<void> {
    unwrap(await supabase.rpc('set_my_app_theme', { p_key: key }));
  },

  /** My ticket look (set / colour / strike / shape), so a player watching me sees my tickets in it. */
  async setTicketLook(look: { set: string | null; theme: string | null; strike: string | null; shape: string | null }): Promise<void> {
    unwrap(await supabase.rpc('set_my_ticket_look', { p_look: look }));
  },

  /** Profile → Games / Prizes: every Housie room and party game I played, and every prize. */
  async gameHistory(): Promise<GameHistory> {
    return unwrap(await supabase.rpc('get_my_game_history')) as GameHistory;
  },

  async getSettings(): Promise<AppSettings> {
    return unwrap(
      await supabase.from('app_settings').select('min_app_version, maintenance_message').eq('id', 1).single(),
    ) as AppSettings;
  },
};
