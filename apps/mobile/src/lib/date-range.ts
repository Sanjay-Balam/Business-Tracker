import type { SalesDay } from '@bt/shared';
import { format, isSameDay, isSameYear, parseISO, startOfDay, startOfMonth, startOfWeek, startOfYear, subMonths } from 'date-fns';
import { enIN } from 'date-fns/locale';
import { dayKey, weekdayShort } from './format';

export type Preset = 'today' | 'week' | 'month' | '6m' | 'year' | 'custom';
/** Whole days in the phone's time zone, both ends included. */
export type DateRange = { preset: Preset; from: Date; to: Date };

export const PRESETS: { id: Exclude<Preset, 'custom'>; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: '6m', label: '6 months' },
  { id: 'year', label: 'This year' },
];

export function presetRange(preset: Exclude<Preset, 'custom'>, now = new Date()): DateRange {
  const to = startOfDay(now);
  const from = {
    today: to,
    week: startOfWeek(to, { weekStartsOn: 1 }),
    month: startOfMonth(to),
    '6m': startOfMonth(subMonths(to, 5)), // this month and the five before it
    year: startOfYear(to),
  }[preset];
  return { preset, from, to };
}

const short = (d: Date, withYear: boolean) => format(d, withYear ? 'd MMM yyyy' : 'd MMM', { locale: enIN });

/** "7 Dec – 13 Dec", "1 Dec 2025 – 13 Jan 2026", or one day: "13 Dec". */
export function formatSpan(from: Date, to: Date, now = new Date()) {
  const withYear = !isSameYear(from, now) || !isSameYear(to, now);
  if (isSameDay(from, to)) return short(from, withYear);
  return `${short(from, withYear)} – ${short(to, withYear)}`;
}

/** "This week · 7 – 13 Dec", "Today", or the dates of a custom range. */
export function rangeLabel(range: DateRange, now = new Date()) {
  const span = formatSpan(range.from, range.to, now);
  if (range.preset === 'custom') return span;
  const name = PRESETS.find((p) => p.id === range.preset)!.label;
  return range.preset === 'today' ? name : `${name} · ${span}`;
}

export type Bar = { key: string; label: string; revenue: number; current: boolean };

/** "2026-12" → "Dec" */
const monthShort = (ym: string) => format(parseISO(`${ym}-01`), 'MMM', { locale: enIN });

/** One bar per day for up to a month; longer ranges get one bar per month. Labels are thinned so they fit. */
export function toBars(days: SalesDay[], now = new Date()): Bar[] {
  const today = dayKey(now);
  let bars: Bar[];
  let maxLabels: number;
  if (days.length <= 31) {
    maxLabels = 7;
    bars = days.map((d) => ({
      key: d.day,
      label: days.length <= 7 ? (d.day === today ? 'Today' : weekdayShort(d.day)) : String(Number(d.day.slice(8))),
      revenue: d.revenue,
      current: d.day === today,
    }));
  } else {
    maxLabels = 12;
    const months = new Map<string, Bar>();
    for (const d of days) {
      const key = d.day.slice(0, 7);
      const bar = months.get(key) ?? { key, label: monthShort(key), revenue: 0, current: key === today.slice(0, 7) };
      bar.revenue += d.revenue;
      months.set(key, bar);
    }
    bars = [...months.values()];
  }
  const step = Math.ceil(bars.length / maxLabels);
  return bars.map((b, i) => (i % step === 0 || b.current ? b : { ...b, label: '' }));
}
