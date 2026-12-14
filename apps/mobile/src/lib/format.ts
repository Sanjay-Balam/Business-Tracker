import type { Item } from '@bt/shared';
import { format, isToday, isYesterday, parseISO } from 'date-fns';
import { enIN } from 'date-fns/locale';

export function money(amount: number, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** "250", "250.5", "₹ 1,250.50" → number. Empty or invalid → null. */
export function parsePrice(text: string): number | null {
  const cleaned = text.replace(/[^0-9.]/g, '');
  if (!cleaned || cleaned.split('.').length > 2) return null;
  const value = Math.round(Number(cleaned) * 100) / 100;
  return Number.isFinite(value) ? value : null;
}

export const greeting = (now = new Date()) => {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

/** YYYY-MM-DD in the phone's time zone (matches the API's /sales days). */
export const dayKey = (d: Date) => format(d, 'yyyy-MM-dd');

/** "Today", "Yesterday" or "Sat, 12 Dec". */
export function dayLabel(iso: string) {
  const d = parseISO(iso);
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'EEE, d MMM', { locale: enIN });
}

/** "6:32 pm" */
export const timeOfDay = (iso: string) => format(parseISO(iso), 'h:mm aaa', { locale: enIN });

/** "2026-12-03" → "Thu" */
export const weekdayShort = (ymd: string) => format(parseISO(ymd), 'EEE', { locale: enIN });

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

/** "Cash", "UPI" or, for a split payment, "Cash + UPI". */
export const paymentLabel = ({ paidCash, paidUpi }: { paidCash: number; paidUpi: number }) =>
  paidCash > 0 && paidUpi > 0 ? 'Cash + UPI' : paidUpi > 0 ? 'UPI' : 'Cash';

export type StockLevel = 'out' | 'low' | 'ok';
export const stockLevel = (item: Pick<Item, 'stock' | 'lowStockThreshold'>): StockLevel =>
  item.stock === 0 ? 'out' : item.stock <= item.lowStockThreshold ? 'low' : 'ok';
