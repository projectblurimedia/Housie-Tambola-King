import { describe, expect, it } from 'vitest';
import { circleSeats, isShowHand, potShares, nextSeatPlayer, showColor, spyCard, spyWord } from './party';

describe('party games', () => {
  it('reads Find the Spy cards in the app language', () => {
    expect(spyCard('spy', 'en')).toEqual({ spy: true, word: '' });
    expect(spyCard('w:Mango|మామిడి పండు', 'en')).toEqual({ spy: false, word: 'Mango' });
    expect(spyCard('w:Mango|మామిడి పండు', 'te')).toEqual({ spy: false, word: 'మామిడి పండు' });
    expect(spyCard(null, 'en')).toBeNull();
    expect(spyWord('Zoo', 'te')).toBe('Zoo');
  });

  it('spots a SHOW only with four of one colour', () => {
    expect(isShowHand([2, 2, 2, 2])).toBe(true);
    expect(isShowHand([2, 2, 2, 1])).toBe(false);
    expect(isShowHand(null)).toBe(false);
    expect(potShares(150, 3)).toEqual([97, 53]);
    expect(potShares(200, 4)).toEqual([100, 60, 40]);
    expect(potShares(100, 2)).toEqual([100]);
    // a 5-card game: four of a kind is not a SHOW, five is
    expect(isShowHand([2, 2, 2, 2], 5)).toBe(false);
    expect(isShowHand([2, 2, 2, 2, 2], 5)).toBe(true);
  });

  it('wraps colour numbers', () => {
    expect(showColor(0).key).toBe('red');
    expect(showColor(11).key).toBe('blue');
  });

  it('puts me at the bottom and spreads seats evenly', () => {
    const players = [0, 1, 2, 3].map((seat) => ({ seat }));
    const seats = circleSeats(players, 2, 100);
    const me = seats.find((s) => s.player.seat === 2)!;
    expect(Math.round(me.x)).toBe(0);
    expect(Math.round(me.y)).toBe(100);
    // The next seat is a quarter turn clockwise (left side of the screen).
    const next = seats.find((s) => s.player.seat === 3)!;
    expect(Math.round(next.x)).toBe(-100);
    expect(Math.round(next.y)).toBe(0);
  });

  it('passes to the next seat, wrapping round', () => {
    const players = [{ seat: 0 }, { seat: 1 }, { seat: 2 }];
    expect(nextSeatPlayer(players, 2)?.seat).toBe(0);
    expect(nextSeatPlayer(players, 0)?.seat).toBe(1);
  });
});
