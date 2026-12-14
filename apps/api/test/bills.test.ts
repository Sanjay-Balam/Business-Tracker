import { billInputSchema } from '@bt/shared';
import { describe, expect, test } from 'bun:test';
import { splitPayment, toRupees } from '../src/modules/bills/bills.payment.ts';

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

describe('billInputSchema', () => {
  test('accepts a bill with several items', () => {
    const ok = billInputSchema.safeParse({
      lines: [
        { itemId: id(1), quantity: 2 },
        { itemId: id(2), quantity: 1 },
      ],
      payment: { method: 'cash' },
    });
    expect(ok.success).toBe(true);
  });

  test('rejects empty bills, repeated items and partial payments without the UPI part', () => {
    expect(billInputSchema.safeParse({ lines: [], payment: { method: 'cash' } }).success).toBe(false);
    const twice = [
      { itemId: id(1), quantity: 1 },
      { itemId: id(1), quantity: 2 },
    ];
    expect(billInputSchema.safeParse({ lines: twice, payment: { method: 'upi' } }).success).toBe(false);
    const line = [{ itemId: id(1), quantity: 1 }];
    expect(billInputSchema.safeParse({ lines: line, payment: { method: 'partial' } }).success).toBe(false);
    expect(billInputSchema.safeParse({ lines: line, payment: { method: 'card' } }).success).toBe(false);
  });
});

describe('splitPayment', () => {
  test('cash and UPI take the whole total', () => {
    expect(splitPayment(15000, { method: 'cash' })).toEqual({ cash: 15000, upi: 0 });
    expect(splitPayment(15000, { method: 'upi' })).toEqual({ cash: 0, upi: 15000 });
  });

  test('partial: UPI as typed, the rest is cash, exact to the paisa', () => {
    expect(splitPayment(15000, { method: 'partial', upiAmount: 100 })).toEqual({ cash: 5000, upi: 10000 });
    expect(splitPayment(30050, { method: 'partial', upiAmount: 100.1 })).toEqual({ cash: 20040, upi: 10010 });
  });

  test('partial: the UPI part must be less than the total', () => {
    expect(() => splitPayment(15000, { method: 'partial', upiAmount: 150 })).toThrow();
    expect(() => splitPayment(15000, { method: 'partial', upiAmount: 200 })).toThrow();
    expect(() => splitPayment(0, { method: 'partial', upiAmount: 1 })).toThrow();
  });

  test('toRupees writes exact 2-decimal strings', () => {
    expect(toRupees(30050)).toBe('300.50');
    expect(toRupees(1)).toBe('0.01');
  });
});
