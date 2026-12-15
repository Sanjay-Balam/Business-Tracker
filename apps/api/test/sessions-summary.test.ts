import { describe, expect, test } from 'bun:test';
import { sessionCounts, totalsByItem } from '../src/modules/sessions/sessions.summary.ts';

describe('totalsByItem', () => {
  test('sales are counted as positive units; restocks and corrections are kept apart', () => {
    const totals = totalsByItem([
      { itemId: 'a', type: 'sale', quantity: -7 },
      { itemId: 'a', type: 'restock', quantity: 10 },
      { itemId: 'a', type: 'adjustment', quantity: -2 },
      { itemId: 'b', type: 'sale', quantity: -3 },
    ]);
    expect(totals.get('a')).toEqual({ sold: 7, restocked: 10, adjusted: -2 });
    expect(totals.get('b')).toEqual({ sold: 3, restocked: 0, adjusted: 0 });
  });

  test('leftover clearing is not part of what happened during the session', () => {
    expect(totalsByItem([{ itemId: 'a', type: 'clear', quantity: -5 }]).get('a')).toEqual({ sold: 0, restocked: 0, adjusted: 0 });
  });
});

describe('sessionCounts', () => {
  test('sold out = 0 left, leftover = some left, units = everything sold', () => {
    expect(
      sessionCounts([
        { sold: 5, stockLeft: 0 },
        { sold: 2, stockLeft: 4 },
        { sold: 0, stockLeft: 9 },
      ]),
    ).toEqual({ soldOut: 1, leftover: 2, unitsSold: 7 });
    expect(sessionCounts([])).toEqual({ soldOut: 0, leftover: 0, unitsSold: 0 });
  });
});
