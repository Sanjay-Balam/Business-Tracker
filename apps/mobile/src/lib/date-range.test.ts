import { describe, expect, test } from 'bun:test';
import { addDays } from 'date-fns';
import { formatSpan, presetRange, toBars } from './date-range';
import { dayKey } from './format';

const now = new Date(2026, 11, 13, 19, 30); // Sunday 13 Dec 2026, 7:30 pm
const days = (from: Date, count: number, revenue = 0) =>
  Array.from({ length: count }, (_, i) => ({ day: dayKey(addDays(from, i)), units: revenue ? 1 : 0, revenue }));

describe('presetRange', () => {
  const span = (p: Parameters<typeof presetRange>[0]) => {
    const r = presetRange(p, now);
    return [dayKey(r.from), dayKey(r.to)];
  };
  test('every preset ends today and starts where its name says', () => {
    expect(span('today')).toEqual(['2026-12-13', '2026-12-13']);
    expect(span('week')).toEqual(['2026-12-07', '2026-12-13']); // Monday to Sunday
    expect(span('month')).toEqual(['2026-12-01', '2026-12-13']);
    expect(span('6m')).toEqual(['2026-07-01', '2026-12-13']);
    expect(span('year')).toEqual(['2026-01-01', '2026-12-13']);
  });
  test('a week starting on Monday includes that Monday', () => {
    const r = presetRange('week', new Date(2026, 11, 7, 9));
    expect(dayKey(r.from)).toBe('2026-12-07');
  });
});

describe('formatSpan', () => {
  test('shows the year only when the range leaves this year', () => {
    expect(formatSpan(new Date(2026, 11, 7), new Date(2026, 11, 13), now)).toBe('7 Dec – 13 Dec');
    expect(formatSpan(new Date(2026, 11, 13), new Date(2026, 11, 13), now)).toBe('13 Dec');
    expect(formatSpan(new Date(2025, 11, 1), new Date(2026, 0, 13), now)).toBe('1 Dec 2025 – 13 Jan 2026');
  });
});

describe('toBars', () => {
  test('a week gets weekday labels and Today', () => {
    const bars = toBars(days(new Date(2026, 11, 7), 7), now);
    expect(bars.map((b) => b.label)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today']);
    expect(bars.at(-1)?.current).toBe(true);
  });
  test('a month gets one bar per day with thinned labels', () => {
    const bars = toBars(days(new Date(2026, 11, 1), 13), now);
    expect(bars).toHaveLength(13);
    expect(bars.filter((b) => b.label).length).toBeLessThanOrEqual(8);
    expect(bars.at(-1)).toMatchObject({ label: '13', current: true });
  });
  test('longer ranges are summed per month', () => {
    const bars = toBars(days(new Date(2026, 6, 1), 166, 10), now); // 1 Jul .. 13 Dec
    expect(bars.map((b) => b.label)).toEqual(['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
    expect(bars[0]!.revenue).toBe(310);
    expect(bars.at(-1)).toMatchObject({ revenue: 130, current: true });
  });
});
