/**
 * Business — the board (40 tiles, 10 a side; START top-left, clockwise) and its maps. The server's
 * _biz_board() holds the same tiles (generated together); a map only gives names, flags, colours.
 */
export type BizTile =
  | { k: 'start' | 'jail' | 'vacation' | 'gojail' | 'treasure' | 'surprise' }
  | { k: 'tax'; tax?: number; pct?: number }
  | { k: 'air' | 'util'; price: number }
  | { k: 'city'; g: number; price: number; house: number; rent: number[] };

export const BIZ_BOARD: BizTile[] = [
  {"k":"start"},
  {"k":"city","g":0,"price":60,"house":50,"rent":[4,20,60,180,260,320]},
  {"k":"treasure"},
  {"k":"city","g":0,"price":60,"house":50,"rent":[4,20,60,180,260,320]},
  {"k":"tax","pct":10},
  {"k":"air","price":200},
  {"k":"city","g":1,"price":100,"house":50,"rent":[6,30,90,270,390,480]},
  {"k":"surprise"},
  {"k":"city","g":1,"price":100,"house":50,"rent":[6,30,90,270,390,480]},
  {"k":"city","g":1,"price":120,"house":50,"rent":[7,35,105,315,455,560]},
  {"k":"jail"},
  {"k":"city","g":2,"price":140,"house":100,"rent":[8,40,120,360,520,640]},
  {"k":"util","price":150},
  {"k":"city","g":2,"price":140,"house":100,"rent":[8,40,120,360,520,640]},
  {"k":"city","g":2,"price":160,"house":100,"rent":[10,50,150,450,650,800]},
  {"k":"air","price":200},
  {"k":"city","g":3,"price":180,"house":100,"rent":[11,55,165,495,715,880]},
  {"k":"treasure"},
  {"k":"city","g":3,"price":180,"house":100,"rent":[11,55,165,495,715,880]},
  {"k":"city","g":3,"price":200,"house":100,"rent":[12,60,180,540,780,960]},
  {"k":"vacation"},
  {"k":"city","g":4,"price":220,"house":150,"rent":[13,65,195,585,845,1040]},
  {"k":"surprise"},
  {"k":"city","g":4,"price":220,"house":150,"rent":[13,65,195,585,845,1040]},
  {"k":"city","g":4,"price":240,"house":150,"rent":[14,70,210,630,910,1120]},
  {"k":"air","price":200},
  {"k":"city","g":5,"price":260,"house":150,"rent":[16,80,240,720,1040,1280]},
  {"k":"city","g":5,"price":260,"house":150,"rent":[16,80,240,720,1040,1280]},
  {"k":"util","price":150},
  {"k":"city","g":5,"price":280,"house":150,"rent":[17,85,255,765,1105,1360]},
  {"k":"gojail"},
  {"k":"city","g":6,"price":300,"house":200,"rent":[18,90,270,810,1170,1440]},
  {"k":"city","g":6,"price":300,"house":200,"rent":[18,90,270,810,1170,1440]},
  {"k":"treasure"},
  {"k":"city","g":6,"price":320,"house":200,"rent":[19,95,285,855,1235,1520]},
  {"k":"air","price":200},
  {"k":"surprise"},
  {"k":"city","g":7,"price":350,"house":200,"rent":[21,105,315,945,1365,1680]},
  {"k":"tax","tax":75},
  {"k":"city","g":7,"price":400,"house":200,"rent":[24,120,360,1080,1560,1920]},
];
export const BIZ_TILES = BIZ_BOARD.length;

export type BizMapId = 'world' | 'india';
export interface BizMap {
  groups: { name: string; flag: string; color: string }[];
  /** City names in board order. */
  cities: string[];
  airports: string[];
  utils: string[];
}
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
    cities: ['Mumbai', 'Delhi', 'Rio', 'Salvador', 'São Paulo', 'Shenzhen', 'Beijing', 'Shanghai', 'Kyoto', 'Osaka', 'Tokyo', 'Lyon', 'Toulouse', 'Paris', 'Liverpool', 'Manchester', 'London', 'San Francisco', 'Chicago', 'New York', 'Abu Dhabi', 'Dubai'],
    airports: ['Changi Airport', 'Heathrow Airport', 'JFK Airport', 'Dubai Airport'],
    utils: ['Power Company', 'Water Company'],
  },
  india: {
    groups: [
      { name: 'Bihar', flag: '🛕', color: '#A16207' },
      { name: 'Odisha', flag: '🌊', color: '#14B8A6' },
      { name: 'Kerala', flag: '🌴', color: '#16A34A' },
      { name: 'Karnataka', flag: '🐘', color: '#DC2626' },
      { name: 'Tamil Nadu', flag: '🏯', color: '#F59E0B' },
      { name: 'Andhra', flag: '🌶️', color: '#E11D48' },
      { name: 'Telangana', flag: '🕌', color: '#7C3AED' },
      { name: 'Maharashtra', flag: '🏙️', color: '#2563EB' },
    ],
    cities: ['Gaya', 'Patna', 'Puri', 'Cuttack', 'Bhubaneswar', 'Kozhikode', 'Kochi', 'Trivandrum', 'Hubli', 'Mysuru', 'Bengaluru', 'Madurai', 'Coimbatore', 'Chennai', 'Tirupati', 'Vijayawada', 'Vizag', 'Karimnagar', 'Warangal', 'Hyderabad', 'Pune', 'Mumbai'],
    airports: ['Delhi Airport', 'Kolkata Airport', 'Chennai Airport', 'Mumbai Airport'],
    utils: ['Power Company', 'Water Company'],
  },
};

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

/** The tiles of a country (city group). */
export const bizGroupTiles = (g: number) => BIZ_BOARD.map((t, i) => (t.k === 'city' && t.g === g ? i : -1)).filter((i) => i >= 0);

/**
 * Rent for landing on tile i (the same as the server's _biz_rent): a city doubles when its owner has
 * the whole country and no houses yet; airports 50 × how many the owner has; utilities dice × 5
 * (dice × 10 with both).
 */
export function bizRent(i: number, owner: Record<string, string>, level: Record<string, number>, dice: number): number {
  const t = BIZ_BOARD[i];
  const who = owner[i];
  if (!who) return 0;
  if (t.k === 'city') {
    const lv = level[i] ?? 0;
    if (lv > 0) return t.rent[lv];
    const all = bizGroupTiles(t.g).every((j) => owner[j] === who);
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
