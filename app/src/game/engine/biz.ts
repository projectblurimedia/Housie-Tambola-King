/**
 * Business — the board (40 tiles, 10 a side; START top-left, clockwise) and its maps. The server's
 * _biz_board(map) holds the same tiles (generated together); a map gives names, flags, colours and
 * which cities make a country.
 */
export type BizTile =
  | { k: 'start' | 'jail' | 'vacation' | 'gojail' | 'treasure' | 'surprise' }
  | { k: 'tax'; tax?: number; pct?: number }
  | { k: 'air' | 'util'; price: number }
  | { k: 'city'; g: number; price: number; house: number; rent: number[] };

/** Money shown and paid rounds like the server _biz_nice: under 100 to the nearest 5, from 100 to the nearest 10. */
export const bizNice = (n: number) => (n <= 0 ? 0 : n < 100 ? Math.max(5, Math.round(n / 5) * 5) : Math.round(n / 10) * 10);

export const BIZ_BOARD: BizTile[] = [
  {"k":"start"},
  {"k":"city","g":0,"price":60,"house":50,"rent":[5,20,60,180,260,320]},
  {"k":"treasure"},
  {"k":"city","g":0,"price":60,"house":50,"rent":[5,20,60,180,260,320]},
  {"k":"tax","pct":10},
  {"k":"air","price":200},
  {"k":"city","g":1,"price":100,"house":50,"rent":[5,30,90,270,390,480]},
  {"k":"surprise"},
  {"k":"city","g":1,"price":100,"house":50,"rent":[5,30,90,270,390,480]},
  {"k":"city","g":1,"price":120,"house":50,"rent":[5,35,110,320,460,560]},
  {"k":"jail"},
  {"k":"city","g":2,"price":140,"house":100,"rent":[10,40,120,360,520,640]},
  {"k":"util","price":150},
  {"k":"city","g":2,"price":140,"house":100,"rent":[10,40,120,360,520,640]},
  {"k":"city","g":2,"price":160,"house":100,"rent":[10,50,150,450,650,800]},
  {"k":"air","price":200},
  {"k":"city","g":3,"price":180,"house":100,"rent":[10,55,170,500,720,880]},
  {"k":"treasure"},
  {"k":"city","g":3,"price":180,"house":100,"rent":[10,55,170,500,720,880]},
  {"k":"city","g":3,"price":200,"house":100,"rent":[10,60,180,540,780,960]},
  {"k":"vacation"},
  {"k":"city","g":4,"price":220,"house":150,"rent":[15,65,200,590,850,1040]},
  {"k":"surprise"},
  {"k":"city","g":4,"price":220,"house":150,"rent":[15,65,200,590,850,1040]},
  {"k":"city","g":4,"price":240,"house":150,"rent":[15,70,210,630,910,1120]},
  {"k":"air","price":200},
  {"k":"city","g":5,"price":260,"house":150,"rent":[15,80,240,720,1040,1280]},
  {"k":"city","g":5,"price":260,"house":150,"rent":[15,80,240,720,1040,1280]},
  {"k":"util","price":150},
  {"k":"city","g":5,"price":280,"house":150,"rent":[15,85,260,770,1110,1360]},
  {"k":"gojail"},
  {"k":"city","g":6,"price":300,"house":200,"rent":[20,90,270,810,1170,1440]},
  {"k":"city","g":6,"price":300,"house":200,"rent":[20,90,270,810,1170,1440]},
  {"k":"treasure"},
  {"k":"city","g":6,"price":320,"house":200,"rent":[20,95,290,860,1240,1520]},
  {"k":"air","price":200},
  {"k":"surprise"},
  {"k":"city","g":7,"price":350,"house":200,"rent":[20,110,320,950,1370,1680]},
  {"k":"tax","tax":75},
  {"k":"city","g":7,"price":400,"house":200,"rent":[25,120,360,1080,1560,1920]},
];
export const BIZ_TILES = BIZ_BOARD.length;

export type BizMapId = 'world' | 'pairs' | 'quads' | 'sides';
export interface BizMap {
  /** Countries, cheapest first. */
  groups: { name: string; flag: string; color: string }[];
  /** Each of the 22 cities' country (index into groups), in board order — the same as the server's _biz_groups(). */
  groupOf: number[];
  /** City names in board order. */
  cities: string[];
  airports: string[];
  utils: string[];
}
const UTILS = ['Power Company', 'Water Company'];
/**
 * Owner, 2026-12-03: World = 3 cities a country (8), Pairs = 2 (11), Quads = 4 (6), Sides = one
 * country a side (4). Only the grouping and the names change — prices and rents stay on the tiles.
 */
export const BIZ_MAPS: Record<BizMapId, BizMap> = {
  world: {
    groups: [
      { name: 'India', flag: '🇮🇳', color: '#F97316' },
      { name: 'Brazil', flag: '🇧🇷', color: '#22C55E' },
      { name: 'China', flag: '🇨🇳', color: '#EF4444' },
      { name: 'Japan', flag: '🇯🇵', color: '#EC4899' },
      { name: 'France', flag: '🇫🇷', color: '#3B82F6' },
      { name: 'UK', flag: '🇬🇧', color: '#6366F1' },
      { name: 'USA', flag: '🇺🇸', color: '#0EA5E9' },
      { name: 'UAE', flag: '🇦🇪', color: '#EAB308' },
    ],
    groupOf: [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7],
    cities: ['Mumbai', 'Delhi', 'Rio', 'Salvador', 'São Paulo', 'Shenzhen', 'Beijing', 'Shanghai', 'Kyoto', 'Osaka', 'Tokyo', 'Lyon', 'Toulouse', 'Paris', 'Liverpool', 'Manchester', 'London', 'San Francisco', 'Chicago', 'New York', 'Abu Dhabi', 'Dubai'],
    airports: ['Changi Airport', 'Heathrow Airport', 'JFK Airport', 'Dubai Airport'],
    utils: UTILS,
  },
  pairs: {
    groups: [
      { name: 'Egypt', flag: '🇪🇬', color: '#D97706' },
      { name: 'Brazil', flag: '🇧🇷', color: '#22C55E' },
      { name: 'India', flag: '🇮🇳', color: '#F97316' },
      { name: 'China', flag: '🇨🇳', color: '#EF4444' },
      { name: 'Spain', flag: '🇪🇸', color: '#EAB308' },
      { name: 'Italy', flag: '🇮🇹', color: '#10B981' },
      { name: 'Germany', flag: '🇩🇪', color: '#78716C' },
      { name: 'France', flag: '🇫🇷', color: '#3B82F6' },
      { name: 'Japan', flag: '🇯🇵', color: '#EC4899' },
      { name: 'UK', flag: '🇬🇧', color: '#6366F1' },
      { name: 'USA', flag: '🇺🇸', color: '#0EA5E9' },
    ],
    groupOf: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10],
    cities: ['Luxor', 'Cairo', 'Rio', 'São Paulo', 'Delhi', 'Mumbai', 'Beijing', 'Shanghai', 'Barcelona', 'Madrid', 'Venice', 'Rome', 'Munich', 'Berlin', 'Lyon', 'Paris', 'Osaka', 'Tokyo', 'Manchester', 'London', 'Los Angeles', 'New York'],
    airports: ['Cairo Airport', 'Rome Airport', 'Heathrow Airport', 'JFK Airport'],
    utils: UTILS,
  },
  quads: {
    groups: [
      { name: 'India', flag: '🇮🇳', color: '#F97316' },
      { name: 'China', flag: '🇨🇳', color: '#EF4444' },
      { name: 'Japan', flag: '🇯🇵', color: '#EC4899' },
      { name: 'UK', flag: '🇬🇧', color: '#6366F1' },
      { name: 'UAE', flag: '🇦🇪', color: '#EAB308' },
      { name: 'USA', flag: '🇺🇸', color: '#0EA5E9' },
    ],
    groupOf: [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5],
    cities: ['Jaipur', 'Chennai', 'Delhi', 'Mumbai', 'Chengdu', 'Guangzhou', 'Beijing', 'Shanghai', 'Nara', 'Kyoto', 'Osaka', 'Tokyo', 'Glasgow', 'Liverpool', 'Manchester', 'London', 'Sharjah', 'Abu Dhabi', 'Dubai', 'Chicago', 'Los Angeles', 'New York'],
    airports: ['Delhi Airport', 'Tokyo Airport', 'Heathrow Airport', 'JFK Airport'],
    utils: UTILS,
  },
  sides: {
    groups: [
      { name: 'India', flag: '🇮🇳', color: '#F97316' },
      { name: 'Japan', flag: '🇯🇵', color: '#EC4899' },
      { name: 'UK', flag: '🇬🇧', color: '#6366F1' },
      { name: 'USA', flag: '🇺🇸', color: '#0EA5E9' },
    ],
    groupOf: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3],
    cities: ['Hyderabad', 'Chennai', 'Bengaluru', 'Delhi', 'Mumbai', 'Sapporo', 'Nagoya', 'Kyoto', 'Yokohama', 'Osaka', 'Tokyo', 'Leeds', 'Glasgow', 'Edinburgh', 'Liverpool', 'Manchester', 'London', 'Miami', 'Las Vegas', 'Chicago', 'Los Angeles', 'New York'],
    airports: ['Delhi Airport', 'Tokyo Airport', 'Heathrow Airport', 'JFK Airport'],
    utils: UTILS,
  },
};
export const BIZ_MAP_IDS: BizMapId[] = ['world', 'pairs', 'quads', 'sides'];
export const bizMapOf = (id?: string): BizMap => BIZ_MAPS[(BIZ_MAP_IDS as string[]).includes(id ?? '') ? (id as BizMapId) : 'world'];

export const BIZ_JAIL = 10;
export const BIZ_BAIL = 50;

/** A tile's display name on a map ('' for corners / cards / taxes). */
export function bizTileName(map: BizMap, i: number): string {
  const t = BIZ_BOARD[i];
  if (t.k === 'city') return map.cities[BIZ_BOARD.slice(0, i).filter((x) => x.k === 'city').length];
  if (t.k === 'air') return map.airports[BIZ_BOARD.slice(0, i).filter((x) => x.k === 'air').length];
  if (t.k === 'util') return map.utils[BIZ_BOARD.slice(0, i).filter((x) => x.k === 'util').length];
  return '';
}


/** Tile i's country on a map (-1 when it is not a city). */
export function bizTileGroup(map: BizMap, i: number): number {
  if (BIZ_BOARD[i]?.k !== 'city') return -1;
  return map.groupOf[BIZ_BOARD.slice(0, i).filter((x) => x.k === 'city').length];
}

/** The tiles of a country on a map. */
export const bizGroupTiles = (map: BizMap, g: number) => BIZ_BOARD.map((_, i) => (bizTileGroup(map, i) === g ? i : -1)).filter((i) => i >= 0);

/**
 * Rent for landing on tile i (the same as the server's _biz_rent): a city doubles when its owner has
 * the whole country and no houses yet; airports 50 × how many the owner has; utilities dice × 5
 * (dice × 10 with both).
 */
export function bizRent(map: BizMap, i: number, owner: Record<string, string>, level: Record<string, number>, dice: number): number {
  const t = BIZ_BOARD[i];
  const who = owner[i];
  if (!who) return 0;
  if (t.k === 'city') {
    const lv = level[i] ?? 0;
    if (lv > 0) return t.rent[lv];
    const all = bizGroupTiles(map, bizTileGroup(map, i)).every((j) => owner[j] === who);
    return t.rent[0] * (all ? 2 : 1);
  }
  if (t.k === 'air') return 50 * BIZ_BOARD.filter((x, j) => x.k === 'air' && owner[j] === who).length;
  if (t.k === 'util') return dice * (BIZ_BOARD.filter((x, j) => x.k === 'util' && owner[j] === who).length === 2 ? 10 : 5);
  return 0;
}

/** Where tile i sits on the 11 × 11 grid: START top-left, then right along the top, down the right, left along the bottom, up the left. */
export function bizCell(i: number): { col: number; row: number; side: 'top' | 'right' | 'bottom' | 'left' | 'corner' } {
  const side = i % 10 === 0 ? 'corner' : i < 10 ? 'top' : i < 20 ? 'right' : i < 30 ? 'bottom' : 'left';
  if (i <= 10) return { col: i, row: 0, side };
  if (i <= 20) return { col: 10, row: i - 10, side };
  if (i <= 30) return { col: 10 - (i - 20), row: 10, side };
  return { col: 0, row: 10 - (i - 30), side };
}

/** The 10 token colours (ids c0–c9, the same as the server's biz_set_token); one per player. */
export const BIZ_COLORS: { id: string; color: string }[] = [
  { id: 'c0', color: '#EF4444' },
  { id: 'c1', color: '#F97316' },
  { id: 'c2', color: '#FACC15' },
  { id: 'c3', color: '#22C55E' },
  { id: 'c4', color: '#14B8A6' },
  { id: 'c5', color: '#3B82F6' },
  { id: 'c6', color: '#6366F1' },
  { id: 'c7', color: '#A855F7' },
  { id: 'c8', color: '#EC4899' },
  { id: 'c9', color: '#E2E8F0' },
];

/**
 * Everyone's colour: the one they picked; players without one (lobby, before the server deals the
 * rest) get the free colours in seat order, so nobody ever shares one on screen.
 */
export function bizColors(order: string[], picked: Record<string, string> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  const used = new Set(Object.values(picked));
  const free = BIZ_COLORS.filter((c) => !used.has(c.id));
  let k = 0;
  for (const id of order) {
    const c = BIZ_COLORS.find((x) => x.id === picked[id]) ?? free[k++ % Math.max(1, free.length)] ?? BIZ_COLORS[0];
    out[id] = c.color;
  }
  return out;
}
