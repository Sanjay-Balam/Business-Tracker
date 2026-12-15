import { describe, expect, test } from 'bun:test';
import { MAX_RESTOCK, stockChangeSchema } from '@bt/shared';

describe('stock change limits', () => {
  test(`adding stock is capped at ${MAX_RESTOCK} per entry`, () => {
    expect(stockChangeSchema.safeParse({ type: 'restock', quantity: MAX_RESTOCK }).success).toBe(true);
    const over = stockChangeSchema.safeParse({ type: 'restock', quantity: MAX_RESTOCK + 1 });
    expect(over.success).toBe(false);
    expect(over.error?.issues[0]?.message).toBe(`Add up to ${MAX_RESTOCK} at a time`);
    expect(stockChangeSchema.safeParse({ type: 'restock', quantity: 0 }).success).toBe(false);
  });

  test('sales and count corrections keep their own limits', () => {
    expect(stockChangeSchema.safeParse({ type: 'sale', quantity: 150 }).success).toBe(true);
    expect(stockChangeSchema.safeParse({ type: 'adjustment', quantity: 500 }).success).toBe(true);
  });
});
