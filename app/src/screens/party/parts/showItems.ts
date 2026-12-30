import type { TFunction } from 'i18next';
import { SHOW_CATEGORIES, SHOW_CATEGORY_KEYS, type ShowCategoryKey } from '@/game/engine/party';
import type { PartyOptions, ShowItem } from '@/services/partyService';

/** Card n of a Show game, as {emoji, name}: from the chosen category (built-in or custom). */
export function showItem(options: PartyOptions | undefined, n: number, t: TFunction): ShowItem {
  const cat = options?.category ?? 'colors';
  if (cat === 'custom') return options?.items?.[n] ?? { n: String(n + 1) };
  const names = String(t(`party.items.${cat}`)).split('|');
  const key = (SHOW_CATEGORY_KEYS.includes(cat as ShowCategoryKey) ? cat : 'colors') as ShowCategoryKey;
  return { e: SHOW_CATEGORIES[key][n % 10] || undefined, n: names[n % 10] ?? String(n + 1) };
}
