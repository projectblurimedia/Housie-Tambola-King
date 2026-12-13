import { create } from 'zustand';

export interface Point {
  x: number;
  y: number;
}
export interface CoinFlight {
  id: number;
  from: Point;
  amount: number;
  /** The balance to count up to once the coins land. */
  total: number;
}

interface CoinFlyState {
  /** Centre of the Home header coin pill on screen (where the coins fly to). */
  target: Point | null;
  flights: CoinFlight[];
  /** Coins have landed: the pill beats and counts up to this balance. */
  landed: { n: number; total: number; amount: number } | null;
}

export const useCoinFly = create<CoinFlyState>(() => ({ target: null, flights: [], landed: null }));

let nextId = 0;
/** Coins earned (Daily bonus claim …): fly them from a tap point to the header pill. */
export function flyCoins(from: Point, amount: number, total: number): void {
  nextId += 1;
  useCoinFly.setState((s) => ({ flights: [...s.flights, { id: nextId, from, amount, total }] }));
}
export function setCoinTarget(p: Point): void {
  useCoinFly.setState({ target: p });
}
export function finishFlight(id: number, total: number, amount: number): void {
  useCoinFly.setState((s) => ({ flights: s.flights.filter((f) => f.id !== id), landed: { n: (s.landed?.n ?? 0) + 1, total, amount } }));
}
