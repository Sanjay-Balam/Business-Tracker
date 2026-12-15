import { z } from 'zod';
import { type Theme, themeSchema } from './theme';

export * from './theme';

/* ---------- Images ---------- */

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/* ---------- Inputs (validated by the mobile forms and by the API) ---------- */

const label = (max: number) =>
  z.string().trim().min(1, 'Required').max(max, `Keep it under ${max} characters`);

export const businessProfileSchema = z.object({
  name: z.string().trim().min(2, 'At least 2 characters').max(80, 'Keep it under 80 characters'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9 -]{6,18}$/, 'Enter a valid phone number'),
  /** Food licence (FSSAI) number, printed on receipts. Empty clears it. */
  foodLicense: z
    .string()
    .trim()
    .max(30, 'Keep it under 30 characters')
    .regex(/^[A-Za-z0-9 /-]*$/, 'Use letters and numbers only')
    .optional(),
});
export type BusinessProfileInput = z.infer<typeof businessProfileSchema>;

/** PATCH /me: any profile field, and the business's settings. */
export const businessUpdateSchema = businessProfileSchema.partial().extend({
  /** Print a receipt on the Bluetooth printer after every bill. */
  printReceipts: z.boolean().optional(),
  /** Start and end each trading day; stock changes need an open session. */
  sessionsEnabled: z.boolean().optional(),
  /** Ending a session sets every leftover item to 0. */
  clearLeftovers: z.boolean().optional(),
  /** The business's app colors; null goes back to the default Café look. */
  theme: themeSchema.nullable().optional(),
});
export type BusinessUpdateInput = z.infer<typeof businessUpdateSchema>;

export const signUpSchema = businessProfileSchema
  .extend({
    email: z.email('Enter a valid email'),
    password: z.string().min(8, 'At least 8 characters').max(72, 'At most 72 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type SignUpInput = z.infer<typeof signUpSchema>;

export const categoryInputSchema = z.object({ name: label(40) });
export type CategoryInput = z.infer<typeof categoryInputSchema>;

export const itemInputSchema = z.object({
  categoryId: z.uuid(),
  name: label(60),
  /** Rupees (business currency). The database stores it as an exact 2-decimal number. */
  price: z.number().min(0, 'Price cannot be negative').max(9_999_999, 'Price is too high'),
  stock: z.number().int().min(0).max(100_000),
  lowStockThreshold: z.number().int().min(0).max(100_000),
});
export type ItemInput = z.infer<typeof itemInputSchema>;

/** Stock is changed only through stock movements, never by editing the item. */
export const itemUpdateSchema = itemInputSchema.omit({ stock: true }).partial();
export type ItemUpdateInput = z.infer<typeof itemUpdateSchema>;

/** What the app can post. `clear` (leftovers set to 0 when a session ends) is written only by the server. */
export const MOVEMENT_TYPES = ['sale', 'restock', 'adjustment'] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number] | 'clear';

/** The most stock that can be added in one entry. */
export const MAX_RESTOCK = 100;

/** sale / restock: quantity is how many. adjustment: quantity is the exact new count. */
export const stockChangeSchema = z
  .object({
    type: z.enum(MOVEMENT_TYPES),
    quantity: z.number().int().min(0).max(100_000),
  })
  .refine((d) => d.type === 'adjustment' || d.quantity > 0, {
    path: ['quantity'],
    message: 'Must be at least 1',
  })
  .refine((d) => d.type !== 'restock' || d.quantity <= MAX_RESTOCK, {
    path: ['quantity'],
    message: `Add up to ${MAX_RESTOCK} at a time`,
  });
export type StockChangeInput = z.infer<typeof stockChangeSchema>;

/** Partial = part UPI, the rest cash. */
export const PAYMENT_METHODS = ['cash', 'upi', 'partial'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** One checkout: several items sold together, paid once. Prices come from the server, never the phone. */
export const billInputSchema = z.object({
  lines: z
    .array(z.object({ itemId: z.uuid(), quantity: z.number().int().min(1).max(100_000) }))
    .min(1, 'Add at least one item')
    .max(50, 'A bill can hold up to 50 items')
    .refine((lines) => new Set(lines.map((l) => l.itemId)).size === lines.length, 'Each item can appear only once'),
  payment: z
    .object({
      method: z.enum(PAYMENT_METHODS),
      /** Partial only: the amount paid by UPI. */
      upiAmount: z.number().positive().max(99_999_999).optional(),
    })
    .refine((p) => p.method !== 'partial' || p.upiAmount !== undefined, {
      path: ['upiAmount'],
      message: 'Enter the UPI amount',
    }),
});
export type BillInput = z.infer<typeof billInputSchema>;

/* ---------- API responses ---------- */

export type Business = {
  id: string;
  name: string;
  phone: string;
  foodLicense: string | null;
  email: string;
  logoUrl: string | null;
  currency: string;
  printReceipts: boolean;
  sessionsEnabled: boolean;
  clearLeftovers: boolean;
  /** null = the default Café colors. */
  theme: Theme | null;
  limits: { maxCategories: number; maxItemsPerCategory: number };
};

export type Category = {
  id: string;
  name: string;
  imageUrl: string | null;
  createdAt: string;
};

export type Item = {
  id: string;
  categoryId: string;
  name: string;
  imageUrl: string | null;
  price: number;
  stock: number;
  lowStockThreshold: number;
  createdAt: string;
};

export type Movement = {
  id: string;
  type: MovementType;
  /** Signed change: negative for sales. */
  quantity: number;
  /** Price at the time of the sale; null for restocks and adjustments. */
  unitPrice: number | null;
  stockAfter: number;
  createdAt: string;
  item: { id: string; name: string; imageUrl: string | null };
  /** The bill this sale belongs to; null for restocks, adjustments and sales made before bills existed. */
  bill: { number: number; paidCash: number; paidUpi: number } | null;
};

export type Bill = {
  id: string;
  number: number;
  createdAt: string;
  total: number;
  paidCash: number;
  paidUpi: number;
  lines: { itemId: string; name: string; quantity: number; unitPrice: number }[];
};

export type MovementPage = { movements: Movement[]; nextCursor: string | null };

/** A trading day. `closedAt` is null while it is open; the counts are filled in once it ends. */
export type DaySession = {
  id: string;
  openedAt: string;
  closedAt: string | null;
  leftoversCleared: boolean;
  /** Items with 0 left when the session ended. */
  soldOut: number;
  /** Items with stock left when the session ended. */
  leftover: number;
  unitsSold: number;
};

/** Every item's stock when the session ended. Opening stock = stockLeft - restocked - adjusted + sold. */
export type DaySessionItem = {
  itemId: string;
  name: string;
  price: number;
  sold: number;
  restocked: number;
  adjusted: number;
  stockLeft: number;
};

export type DaySessionDetail = DaySession & { items: DaySessionItem[] };

export type DaySessionPage = { sessions: DaySession[]; nextCursor: string | null };

export type SalesDay = { day: string; units: number; revenue: number };

export type ApiError = { error: string; code?: string };
