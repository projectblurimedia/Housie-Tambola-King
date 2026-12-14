import { supabase } from '@/lib/supabase';
import { unwrap } from './errors';

export interface PremiumInfo {
  active: boolean;
  until: string | null;
  /** The theme pack chosen with Premium (store code PK01…). */
  pack: string | null;
  plans: { code: string; period: 'month' | 'year'; price: number; active: boolean }[];
}

export const premiumService = {
  async mine(): Promise<PremiumInfo> {
    return unwrap(await supabase.rpc('my_premium')) as PremiumInfo;
  },
  /** Premium for a month / a year, paid with Aurex (migration 20270216000001). */
  async buy(code: string): Promise<PremiumInfo & { aurex: number }> {
    return unwrap(await supabase.rpc('buy_premium', { p_code: code })) as PremiumInfo & { aurex: number };
  },
  async choosePack(code: string): Promise<PremiumInfo> {
    return unwrap(await supabase.rpc('premium_choose_pack', { p_pack: code })) as PremiumInfo;
  },
};
