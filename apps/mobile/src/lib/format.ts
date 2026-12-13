import type { Item } from '@bt/shared';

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

const pad = (n: number) => String(n).padStart(2, '0');
/** YYYY-MM-DD in the phone's time zone (matches the API's /sales days). */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(d) === dayKey(today)) return 'Today';
  if (dayKey(d) === dayKey(yesterday)) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export const timeOfDay = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

/** "2026-12-03" → "Thu" */
export const weekdayShort = (ymd: string) =>
  new Date(`${ymd}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

export type StockLevel = 'out' | 'low' | 'ok';
export const stockLevel = (item: Pick<Item, 'stock' | 'lowStockThreshold'>): StockLevel =>
  item.stock === 0 ? 'out' : item.stock <= item.lowStockThreshold ? 'low' : 'ok';
