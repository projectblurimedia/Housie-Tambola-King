import { supabase } from '@/lib/supabase';
import { STORE_ITEMS, type StoreKind } from '@/data/storeCatalog';
import type { DurationCode, StoreDuration } from './walletService';

export interface StoreItem {
  code: string;
  kind: StoreKind;
  key: string;
  price: number;
  salePrice: number | null;
  badge: 'new' | 'hot' | 'sale' | null;
  /** The admin's names (else the app's own translations). */
  name?: string | null;
  /** A look that comes in a Premium (ultra) pack: buying gets that pack (its store code). */
  pack?: string;
  nameTe?: string | null;
  sort?: number;
  /** Aurex price per duration set by the admin (else permanent price × the duration factor). */
  prices?: Partial<Record<DurationCode, number>>;
  /** This item's own on / off per time (overrides the Store-wide switch). */
  durOn?: Partial<Record<DurationCode, boolean>> | null;
  /** A free look shown in the Store (free themes). */
  free?: boolean;
}

/** The Aurex price of an item for a duration (same rule as the server's _item_price). */
export function priceFor(it: StoreItem, d: StoreDuration): number | null {
  if (it.free) return 0;
  if (it.kind === 'pass' && d.code === 'perm') return null;
  if (!(it.durOn?.[d.code] ?? d.active ?? true)) return null;
  const set = it.prices?.[d.code];
  if (set != null) return set;
  if (d.code === 'perm') return it.salePrice ?? it.price;
  return Math.max(1, Math.round(it.price * d.factor));
}

/** The cheapest price on sale (tiles show "from N"). */
export function fromPrice(it: StoreItem, durations: StoreDuration[]): number {
  const all = durations.map((d) => priceFor(it, d)).filter((x): x is number => x != null);
  return all.length ? Math.min(...all) : it.price;
}

export interface StoreData {
  items: StoreItem[];
  /** Looks not drawn in the app yet, per kind (Business boards, brushes, frames, badges, packs). */
  comingSoon: Record<string, number>;
}

const COMING_SOON_DEFAULT: Record<string, number> = {};

/**
 * Profile → Store: every premium look with the price the admin set (store_items). Until the
 * server list loads (or before the table exists) the app's own defaults are shown.
 */
export const storeService = {
  defaults(): StoreData {
    return { items: STORE_ITEMS.map((d) => ({ ...d, salePrice: null, badge: null })), comingSoon: COMING_SOON_DEFAULT };
  },

  async list(): Promise<StoreData> {
    const { data, error } = await supabase
      .from('store_items')
      .select('code, kind, name, name_te, price_inr, sale_price_inr, prices, dur_on, badge, active, built, sort')
      .order('sort');
    if (error || !data) return storeService.defaults();
    const byCode = new Map(data.map((r) => [r.code as string, r]));
    const items: StoreItem[] = [];
    for (const d of STORE_ITEMS) {
      const r = byCode.get(d.code);
      if (r && r.active === false) continue;
      items.push({
        ...d,
        price: r ? Number(r.price_inr) : d.price,
        salePrice: r?.sale_price_inr != null ? Number(r.sale_price_inr) : null,
        badge: (r?.badge as StoreItem['badge']) ?? null,
        name: (r?.name as string | undefined) ?? null,
        nameTe: (r?.name_te as string | undefined) ?? null,
        sort: r ? Number(r.sort) : 0,
        prices: (r?.prices as StoreItem['prices'] | undefined) ?? {},
        durOn: (r?.dur_on as StoreItem['durOn'] | undefined) ?? null,
      });
    }
    items.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
    const comingSoon: Record<string, number> = {};
    for (const r of data) if (r.built === false && r.active !== false) comingSoon[r.kind as string] = (comingSoon[r.kind as string] ?? 0) + 1;
    return { items, comingSoon };
  },
};
