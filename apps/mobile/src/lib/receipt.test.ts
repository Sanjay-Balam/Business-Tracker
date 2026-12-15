import type { Bill } from '@bt/shared';
import { describe, expect, test } from 'bun:test';
import { encodeEscPos, receiptLines, toAscii, wrap } from './receipt';

const bill: Bill = {
  id: 'b1',
  number: 12,
  createdAt: '2026-12-13T13:02:00.000Z',
  total: 601,
  paidCash: 201,
  paidUpi: 400,
  lines: [
    { itemId: 'a', name: 'Biscoff Cheesecake with extra crunchy caramel topping', quantity: 2, unitPrice: 250.5 },
    { itemId: 'b', name: 'Brownie', quantity: 1, unitPrice: 100 },
  ],
};
const business = { name: 'Why so creamy', phone: '+91 98765 43210', foodLicense: null, currency: 'INR' };
const texts = (paper: 58 | 80) => receiptLines(bill, business, paper).map((l) => l.text);

describe('receipt', () => {
  test('every line fits the paper: 32 columns on 58 mm, 48 on 80 mm', () => {
    for (const paper of [58, 80] as const) {
      const width = paper === 58 ? 32 : 48;
      for (const line of receiptLines(bill, business, paper)) {
        expect(line.text.length).toBeLessThanOrEqual(line.big ? width / 2 : width);
      }
    }
  });

  test('shows the business, bill number, items, total and both payment parts', () => {
    const t = texts(58);
    expect(t[0]).toBe('Why so creamy');
    expect(t).toContain('+91 98765 43210');
    expect(t.some((l) => l.startsWith('Bill #12'))).toBe(true);
    expect(t).toContain('Brownie');
    expect(t).toContain(`  2 x 250.50${' '.repeat(14)}501.00`);
    expect(t).toContain(`TOTAL${' '.repeat(18)}Rs.601.00`);
    expect(t).toContain(`Paid by UPI${' '.repeat(12)}Rs.400.00`);
    expect(t).toContain(`Paid in cash${' '.repeat(11)}Rs.201.00`);
  });

  test('a single payment method shows one payment line', () => {
    const t = receiptLines({ ...bill, paidCash: 601, paidUpi: 0 }, business, 58).map((l) => l.text);
    expect(t.some((l) => l.startsWith('Paid in cash'))).toBe(true);
    expect(t.some((l) => l.startsWith('Paid by UPI'))).toBe(false);
  });

  test('the food licence number is printed only when set', () => {
    expect(texts(58).some((l) => l.includes('Lic. No.'))).toBe(false);
    const t = receiptLines(bill, { ...business, foodLicense: '12345678901234' }, 58).map((l) => l.text);
    expect(t[2]).toBe('FSSAI Lic. No. 12345678901234');
  });

  test('text is made printable', () => {
    expect(toAscii('Café ₹50 मिठाई')).toBe('Cafe Rs.50 ?????');
    expect(wrap('one two three', 7)).toEqual(['one two', 'three']);
    expect(wrap('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij']);
  });

  test('ESC/POS bytes start with a printer reset and end with a cut', () => {
    const bytes = encodeEscPos(receiptLines(bill, business, 58));
    expect(bytes.slice(0, 2)).toEqual([0x1b, 0x40]);
    expect(bytes.slice(-4)).toEqual([0x1d, 0x56, 0x42, 0x00]);
    expect(bytes.every((b) => b >= 0 && b <= 255)).toBe(true);
  });
});
