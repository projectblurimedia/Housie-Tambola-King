import { useMemo } from 'react';
import { STORE_ITEMS, type StoreKind } from '@/data/storeCatalog';
import { FREE_THEMES } from '@/theme/colors';
import { PACK_BIZ_FROM, PACK_DRAW_FROM, PACK_LUDO_FROM, PACK_RUSH_FROM, THEME_PACKS } from '@/theme/themePacks';
import { packBadgeCode } from '@/theme/premiumBadges';
import { useSettingsStore } from '@/state/settingsStore';
import { useWalletStore } from '@/state/walletStore';
import type { OwnedLook } from './walletService';

/** A look the player can pick somewhere in the app (store kinds without packs / passes). */
export type LookKind = Exclude<StoreKind, 'bundle' | 'pass'>;

const codeOf = new Map(STORE_ITEMS.map((d) => [`${d.kind}:${d.key}`, d.code]));

/** The theme pack (0-based) a pack-only look belongs to, else -1. */
export function packIndexOf(kind: LookKind, key: string): number {
  const n = Number(key);
  const byId = (prefix: string) => THEME_PACKS.findIndex((p) => key === `${prefix}${p.id}`);
  switch (kind) {
    case 'theme':
    case 'ticket':
    case 'showBack':
    case 'spyCard':
      return byId('pk_');
    case 'celebration':
      return byId('PK-');
    case 'frame': {
      const v = Number(key.slice(1));
      return v >= 40 && v < 40 + THEME_PACKS.length ? v - 40 : -1;
    }
    case 'badge':
      return THEME_PACKS.findIndex((_, i) => packBadgeCode(i) === key);
    case 'rush':
      return n >= PACK_RUSH_FROM && n < PACK_RUSH_FROM + THEME_PACKS.length ? n - PACK_RUSH_FROM : -1;
    case 'ludo':
      return n >= PACK_LUDO_FROM && n < PACK_LUDO_FROM + THEME_PACKS.length ? n - PACK_LUDO_FROM : -1;
    case 'biz':
      return n >= PACK_BIZ_FROM && n < PACK_BIZ_FROM + THEME_PACKS.length ? n - PACK_BIZ_FROM : -1;
    case 'draw':
      return n >= PACK_DRAW_FROM && n < PACK_DRAW_FROM + THEME_PACKS.length ? n - PACK_DRAW_FROM : -1;
    default:
      return -1;
  }
}

/** Free looks: the free themes, no ring / badge / set, the first board / deck of each game. */
export function isFreeLook(kind: LookKind, key: string | null | undefined): boolean {
  if (key == null || key === '') return true;
  if (kind === 'theme') return (FREE_THEMES as readonly string[]).includes(key);
  if (kind === 'ludo' || kind === 'rush' || kind === 'biz' || kind === 'draw') return Number(key) <= 0;
  return false;
}

const live = (o: OwnedLook, now: number) => !o.expiresAt || new Date(o.expiresAt).getTime() > now;

/** Ultra packs taken out of the app (owner, 2026-12-30): White Diamond (5) and Copper Steel (6). */
export const RETIRED_ULTRA = new Set<number>([5, 6]);

/** The store code of a pack (PK01 …) by its 0-based index. */
export const packCode = (i: number) => `PK${String(i + 1).padStart(2, '0')}`;

interface Who {
  admin: boolean;
  /** the admin account itself (ultra packs are for it alone) */
  realAdmin: boolean;
  premiumPack: string | null;
  owned: OwnedLook[];
}

function canWith(w: Who, kind: LookKind, key: string | null | undefined): boolean {
  if (isFreeLook(kind, key)) return true;
  const now = Date.now();
  const has = (code: string) => w.owned.some((o) => o.code === code && live(o, now));
  // Ultra packs (owner, 2026-12-30: they replace Premium) — same rule as the server's _look_ok:
  // ultra-access accounts, the pack bought (or the All-in-one pass), or Premium's chosen pack.
  const ui = packIndexOf(kind, String(key));
  if (ui >= 0 && THEME_PACKS[ui]?.ultra != null) {
    if (RETIRED_ULTRA.has(THEME_PACKS[ui].ultra!)) return false;
    if (w.realAdmin) return true;
    const pk = packCode(ui);
    return has(pk) || has('ALL') || w.premiumPack === pk;
  }
  if (w.admin) return true;
  if (has('ALL')) return true;
  const own = codeOf.get(`${kind}:${key}`);
  if (own && has(own)) return true;
  const i = packIndexOf(kind, String(key));
  if (i < 0) return false;
  const pk = packCode(i);
  return has(pk) || w.premiumPack === pk;
}

function who(): Who {
  const me = useSettingsStore.getState().lastMe;
  return {
    admin: me?.role === 'admin' || !!me?.premiumPreview,
    realAdmin: me?.role === 'admin' || !!me?.ultraAccess,
    premiumPack: me?.isPremium ? (me.premiumPack ?? null) : null,
    owned: useWalletStore.getState().owned,
  };
}

/** May the signed-in player use this look now? (Same rule as the server's _look_ok / _board_ok.) */
export function canUseLook(kind: LookKind, key: string | null | undefined): boolean {
  return canWith(who(), kind, key);
}

/** Owns this store item (or pass) right now; with its end date (null = for good). */
export function ownedItem(code: string): OwnedLook | null {
  const now = Date.now();
  return useWalletStore.getState().owned.find((o) => o.code === code && live(o, now)) ?? null;
}

/** A pack / pass applies (bought, Premium's pack, or admin). */
const isUltraPack = (code: string) => {
  const m = /^PK(\d{2})$/.exec(code);
  return !!m && THEME_PACKS[Number(m[1]) - 1]?.ultra != null;
};

export function canUsePack(code: string): boolean {
  const w = who();
  if (isUltraPack(code)) {
    const u = THEME_PACKS[Number(code.slice(2)) - 1].ultra!;
    if (RETIRED_ULTRA.has(u)) return false;
    if (w.realAdmin) return true;
    const now = Date.now();
    return w.owned.some((o) => (o.code === code || o.code === 'ALL') && live(o, now)) || w.premiumPack === code;
  }
  if (w.admin) return true;
  const now = Date.now();
  return w.owned.some((o) => (o.code === code || o.code === 'ALL') && live(o, now)) || w.premiumPack === code;
}

/** Re-renders when ownership changes; returns can(kind, key). */
export function useLookAccess() {
  const owned = useWalletStore((s) => s.owned);
  const role = useSettingsStore((s) => s.lastMe?.role);
  const preview = useSettingsStore((s) => !!s.lastMe?.premiumPreview);
  const ultraOk = useSettingsStore((s) => !!s.lastMe?.ultraAccess);
  const isPremium = useSettingsStore((s) => !!s.lastMe?.isPremium);
  const pack = useSettingsStore((s) => s.lastMe?.premiumPack ?? null);
  return useMemo(() => {
    const w: Who = { admin: role === 'admin' || preview, realAdmin: role === 'admin' || ultraOk, premiumPack: isPremium ? pack : null, owned };
    return {
      admin: w.admin,
      can: (kind: LookKind, key: string | null | undefined) => canWith(w, kind, key),
      canPack: (code: string) => (isUltraPack(code) ? w.realAdmin : w.admin || w.premiumPack === code || owned.some((o) => (o.code === code || o.code === 'ALL') && live(o, Date.now()))),
    };
  }, [owned, role, ultraOk, preview, isPremium, pack]);
}
