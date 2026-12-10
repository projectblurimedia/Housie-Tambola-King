import { supabase } from '@/lib/supabase';
import { STORE_ITEMS, type StoreKind } from '@/data/storeCatalog';

export interface StoreItem {
  code: string;
  kind: StoreKind;
  key: string;
  price: number;
  salePrice: number | null;
  badge: 'new' | 'hot' | 'sale' | null;
  /** The admin's names (else the app's own translations). */
  name?: string | null;
  nameTe?: string | null;
  sort?: number;
}

export interface StoreData {
  items: StoreItem[];
  /** Looks not drawn in the app yet, per kind (Business boards, brushes, frames, badges, packs). */
  comingSoon: Record<string, number>;
}

const COMING_SOON_DEFAULT: Record<string, number> = { biz: 12, draw: 10, frame: 18, badge: 16, bundle: 4 };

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
      .select('code, kind, name, name_te, price_inr, sale_price_inr, badge, active, built, sort')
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
      });
    }
    items.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
    const comingSoon: Record<string, number> = {};
    for (const r of data) if (r.built === false && r.active !== false) comingSoon[r.kind as string] = (comingSoon[r.kind as string] ?? 0) + 1;
    return { items, comingSoon };
  },
};
