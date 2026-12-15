import type {
  ApiError as ApiErrorBody,
  Bill,
  BillInput,
  Business,
  BusinessUpdateInput,
  Category,
  CategoryInput,
  DaySession,
  DaySessionDetail,
  DaySessionPage,
  Item,
  ItemInput,
  ItemUpdateInput,
  MovementPage,
  SalesDay,
  StockChangeInput,
} from '@bt/shared';
import { File } from 'expo-file-system';
import { supabase } from './supabase';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
if (!API_URL) throw new Error('Set EXPO_PUBLIC_API_URL in apps/mobile/.env');

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

async function send<T>(method: string, path: string, body?: BodyInit, json = true): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const headers: Record<string, string> = {};
  if (data.session) headers.authorization = `Bearer ${data.session.access_token}`;
  if (json && body !== undefined) headers['content-type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body });
  } catch (error) {
    if (__DEV__) console.warn(`${method} ${path} failed:`, error); // the friendly message below hides the real cause
    throw new ApiError(0, "Can't reach the server. Check your internet connection.", 'network');
  }
  const payload = (await res.json().catch(() => null)) as (T & ApiErrorBody) | null;
  if (!res.ok) throw new ApiError(res.status, payload?.error ?? `Request failed (${res.status})`, payload?.code);
  return payload as T;
}

const request = <T>(method: string, path: string, body?: unknown) =>
  send<T>(method, path, body === undefined ? undefined : JSON.stringify(body));

/** Uploads a local image file (already resized on the phone) as multipart form data. */
function uploadImage<T>(path: string, uri: string) {
  const form = new FormData();

  form.append('file', new File(uri));
  return send<T>('PUT', path, form, false);
}

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

export const api = {
  me: () => request<Business>('GET', '/me'),
  updateMe: (input: BusinessUpdateInput) => request<Business>('PATCH', '/me', input),
  uploadLogo: (uri: string) => uploadImage<Business>('/me/logo', uri),

  categories: () => request<Category[]>('GET', '/categories'),
  createCategory: (input: CategoryInput) => request<Category>('POST', '/categories', input),
  updateCategory: (id: string, input: CategoryInput) => request<Category>('PATCH', `/categories/${id}`, input),
  deleteCategory: (id: string) => request<{ ok: true }>('DELETE', `/categories/${id}`),
  uploadCategoryImage: (id: string, uri: string) => uploadImage<Category>(`/categories/${id}/image`, uri),

  items: () => request<Item[]>('GET', '/items'),
  createItem: (input: ItemInput) => request<Item>('POST', '/items', input),
  updateItem: (id: string, input: ItemUpdateInput) => request<Item>('PATCH', `/items/${id}`, input),
  deleteItem: (id: string) => request<{ ok: true }>('DELETE', `/items/${id}`),
  uploadItemImage: (id: string, uri: string) => uploadImage<Item>(`/items/${id}/image`, uri),
  changeStock: (id: string, input: StockChangeInput) => request<Item>('POST', `/items/${id}/stock`, input),
  createBill: (input: BillInput) => request<Bill>('POST', '/bills', input),

  movements: (params: { itemId?: string; from?: string; to?: string; cursor?: string; limit?: number }) =>
    request<MovementPage>('GET', `/movements?${toQuery(params)}`),
  /** Either the last `days` days, or the calendar days `from`..`to` (YYYY-MM-DD, both included). */
  sales: (params: { days: number } | { from: string; to: string }) =>
    request<SalesDay[]>('GET', `/sales?${toQuery({ ...params, tz: timeZone })}`),

  currentSession: () => request<{ session: DaySession | null }>('GET', '/sessions/current'),
  startSession: () => request<DaySession>('POST', '/sessions'),
  endSession: () => request<DaySessionDetail>('POST', '/sessions/current/end'),
  sessions: (cursor?: string) => request<DaySessionPage>('GET', `/sessions?${toQuery({ cursor })}`),
  session: (id: string) => request<DaySessionDetail>('GET', `/sessions/${id}`),
};

function toQuery(params: Record<string, string | number | undefined>) {
  return new URLSearchParams(Object.entries(params).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]])));
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';
