import type {
  Business,
  BusinessProfileInput,
  BusinessUpdateInput,
  CategoryInput,
  DaySession,
  Item,
  ItemInput,
  ItemUpdateInput,
  StockChangeInput,
} from '@bt/shared';
import { type QueryClient, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, api, errorMessage } from './api';

/** Pull-to-refresh state for several queries at once. */
export function useRefresh(...queries: { refetch: () => Promise<unknown> }[]) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all(queries.map((q) => q.refetch()));
    setRefreshing(false);
  };
  return { refreshing, onRefresh };
}

export type SalesParams = Parameters<typeof api.sales>[0];
/** `from`/`to` are ISO instants: the start of the first day and the start of the day after the last. */
export type MovementFilter = { itemId?: string; from?: string; to?: string };

export const keys = {
  me: ['me'] as const,
  categories: ['categories'] as const,
  items: ['items'] as const,
  movements: (filter: MovementFilter) => ['movements', filter] as const,
  sales: (params: SalesParams) => ['sales', params] as const,
  currentSession: ['sessions', 'current'] as const,
  sessions: ['sessions', 'list'] as const,
  session: (id: string) => ['sessions', 'detail', id] as const,
};

export const useMe = (enabled = true) => useQuery({ queryKey: keys.me, queryFn: api.me, enabled });
export const useCategories = () => useQuery({ queryKey: keys.categories, queryFn: api.categories });
export const useItems = () => useQuery({ queryKey: keys.items, queryFn: api.items });
export const useSales = (params: SalesParams) => useQuery({ queryKey: keys.sales(params), queryFn: () => api.sales(params) });

export const useMovements = (filter: MovementFilter = {}) =>
  useInfiniteQuery({
    queryKey: keys.movements(filter),
    // 10 per page: the Activity list loads the next 10 as you scroll.
    queryFn: ({ pageParam }) => api.movements({ ...filter, cursor: pageParam, limit: 10 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

/** Picked photos are local files; anything else is the image that is already uploaded. */
const isNewPhoto = (uri?: string | null): uri is string => !!uri && uri.startsWith('file:');

/**
 * Saves first, then uploads the photo. If only the photo fails, the record is still saved,
 * so the error comes back as `photoError` instead of failing the whole save (and a retry
 * would otherwise create a duplicate).
 */
async function withPhoto<T>(save: () => Promise<T>, upload: (saved: T, uri: string) => Promise<T>, uri?: string | null) {
  const saved = await save();
  if (!isNewPhoto(uri)) return { saved, photoError: undefined };
  try {
    return { saved: await upload(saved, uri), photoError: undefined };
  } catch (error) {
    return { saved, photoError: errorMessage(error) };
  }
}

export function useSaveCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input, imageUri }: { id?: string; input: CategoryInput; imageUri?: string | null }) =>
      withPhoto(
        () => (id ? api.updateCategory(id, input) : api.createCategory(input)),
        (c, uri) => api.uploadCategoryImage(c.id, uri),
        imageUri,
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.categories }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteCategory,
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: keys.categories }), qc.invalidateQueries({ queryKey: keys.items })]),
  });
}

export function useSaveItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input, imageUri }: { id?: string; input: ItemInput | ItemUpdateInput; imageUri?: string | null }) =>
      withPhoto(
        () => (id ? api.updateItem(id, input) : api.createItem(input as ItemInput)),
        (i, uri) => api.uploadItemImage(i.id, uri),
        imageUri,
      ),
    // Activity rows carry the item's name and photo too.
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: keys.items }), qc.invalidateQueries({ queryKey: ['movements'] })]),
  });
}

export function useDeleteItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.items }),
  });
}

export function useStockChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: StockChangeInput }) => api.changeStock(id, input),
    onSuccess: (updated) => {
      // Show the new count right away, without waiting for a refetch.
      qc.setQueryData<Item[]>(keys.items, (items) => items?.map((i) => (i.id === updated.id ? updated : i)));
      void qc.invalidateQueries({ queryKey: ['movements'] });
      void qc.invalidateQueries({ queryKey: ['sales'] });
    },
    onError: (error) => refreshSessionIfClosed(qc, error),
  });
}

export function useCreateBill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createBill,
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: keys.items }),
        qc.invalidateQueries({ queryKey: ['movements'] }),
        qc.invalidateQueries({ queryKey: ['sales'] }),
      ]),
    onError: (error) => refreshSessionIfClosed(qc, error),
  });
}

export type Settings = Pick<BusinessUpdateInput, 'printReceipts' | 'sessionsEnabled' | 'clearLeftovers' | 'theme'>;

/** The business's settings (print receipts, daily sessions, app colors). Change on screen at once and change back if saving fails. */
export function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (settings: Settings) => api.updateMe(settings),
    onMutate: async (settings) => {
      await qc.cancelQueries({ queryKey: keys.me });
      const before = qc.getQueryData<Business>(keys.me);
      qc.setQueryData<Business>(keys.me, (b) => b && { ...b, ...settings });
      return { before };
    },
    onError: (_error, _value, context) => qc.setQueryData(keys.me, context?.before),
    onSuccess: (saved) => qc.setQueryData(keys.me, saved),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ input, logoUri }: { input?: BusinessProfileInput; logoUri?: string | null }) =>
      withPhoto(() => (input ? api.updateMe(input) : api.me()), (_, uri) => api.uploadLogo(uri), logoUri),
    onSuccess: ({ saved }) => qc.setQueryData(keys.me, saved),
  });
}

/* ---------- Daily sessions ---------- */

/** The server refused a change for having no open session: the cached one is out of date (ended on another phone). */
const refreshSessionIfClosed = (qc: QueryClient, error: unknown) =>
  error instanceof ApiError && error.code === 'no_open_session' ? qc.invalidateQueries({ queryKey: keys.currentSession }) : undefined;

/** The open session, or null. Only fetched when the business uses daily sessions. */
export const useCurrentSession = (enabled: boolean) =>
  useQuery({ queryKey: keys.currentSession, queryFn: async () => (await api.currentSession()).session, enabled });

export function useStartSession() {
  const qc = useQueryClient();
  return useMutation({
    // Another phone may have started it already: use that one.
    mutationFn: () =>
      api.startSession().catch(async (error: unknown) => {
        const open = error instanceof ApiError && error.code === 'session_open' ? (await api.currentSession()).session : null;
        if (!open) throw error;
        return open;
      }),
    onSuccess: (session) => qc.setQueryData<DaySession | null>(keys.currentSession, session),
    onError: () => qc.invalidateQueries({ queryKey: keys.currentSession }),
  });
}

export function useEndSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.endSession,
    onSuccess: () => {
      qc.setQueryData<DaySession | null>(keys.currentSession, null);
      // Clearing leftovers changes stock and adds movements.
      return Promise.all([
        qc.invalidateQueries({ queryKey: keys.sessions }),
        qc.invalidateQueries({ queryKey: keys.items }),
        qc.invalidateQueries({ queryKey: ['movements'] }),
      ]);
    },
    onError: () => qc.invalidateQueries({ queryKey: keys.currentSession }),
  });
}

/** Ended sessions, newest first, 10 per page. */
export const useSessions = () =>
  useInfiniteQuery({
    queryKey: keys.sessions,
    queryFn: ({ pageParam }) => api.sessions(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

export const useSessionDetail = (id: string) => useQuery({ queryKey: keys.session(id), queryFn: () => api.session(id) });

