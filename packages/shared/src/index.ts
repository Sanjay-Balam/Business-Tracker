import { z } from 'zod';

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
});
export type BusinessProfileInput = z.infer<typeof businessProfileSchema>;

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

export const MOVEMENT_TYPES = ['sale', 'restock', 'adjustment'] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

/** sale / restock: quantity is how many. adjustment: quantity is the exact new count. */
export const stockChangeSchema = z
  .object({
    type: z.enum(MOVEMENT_TYPES),
    quantity: z.number().int().min(0).max(100_000),
  })
  .refine((d) => d.type === 'adjustment' || d.quantity > 0, {
    path: ['quantity'],
    message: 'Must be at least 1',
  });
export type StockChangeInput = z.infer<typeof stockChangeSchema>;

/* ---------- API responses ---------- */

export type Business = {
  id: string;
  name: string;
  phone: string;
  email: string;
  logoUrl: string | null;
  currency: string;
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
};

export type MovementPage = { movements: Movement[]; nextCursor: string | null };

export type SalesDay = { day: string; units: number; revenue: number };

export type ApiError = { error: string; code?: string };
