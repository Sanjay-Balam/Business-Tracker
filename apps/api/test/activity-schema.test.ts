import { describe, expect, test } from 'bun:test';
import { salesQuery } from '../src/modules/activity/activity.schema.ts';

describe('salesQuery', () => {
  test('defaults to the last 7 days', () => {
    expect(salesQuery.parse({})).toMatchObject({ days: 7, tz: 'UTC' });
  });

  test('accepts an ordered date range of up to 2 years', () => {
    expect(salesQuery.safeParse({ from: '2026-12-01', to: '2026-12-13' }).success).toBe(true);
    expect(salesQuery.safeParse({ from: '2026-12-13', to: '2026-12-13' }).success).toBe(true);
    expect(salesQuery.safeParse({ from: '2025-01-01', to: '2026-12-31' }).success).toBe(true);
  });

  test('rejects half, reversed or too long ranges', () => {
    expect(salesQuery.safeParse({ from: '2026-12-01' }).success).toBe(false);
    expect(salesQuery.safeParse({ from: '2026-12-13', to: '2026-12-01' }).success).toBe(false);
    expect(salesQuery.safeParse({ from: '2023-01-01', to: '2026-12-13' }).success).toBe(false);
    expect(salesQuery.safeParse({ from: '2026-13-01', to: '2026-12-13' }).success).toBe(false);
  });
});
