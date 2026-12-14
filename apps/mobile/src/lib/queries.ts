import type { Business, BusinessProfileInput, CategoryInput, Item, ItemInput, ItemUpdateInput, StockChangeInput } from '@bt/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, errorMessage } from './api';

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
};

export const useMe = () => useQuery({ queryKey: keys.me, queryFn: api.me });
export const useCategories = () => useQuery({ queryKey: keys.categories, queryFn: api.categories });
export const useItems = () => useQuery({ queryKey: keys.items, queryFn: api.items });
export const useSales = (params: SalesParams) => useQuery({ queryKey: keys.sales(params), queryFn: () => api.sales(params) });

export const useMovements = (filter: MovementFilter = {}) =>
  useInfiniteQuery({
    queryKey: keys.movements(filter),
    queryFn: ({ pageParam }) => api.movements({ ...filter, cursor: pageParam }),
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
  });
}

/** The business's "print receipts" switch. Flips on screen at once and flips back if saving fails. */
export function useSetPrintReceipts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (printReceipts: boolean) => api.updateMe({ printReceipts }),
    onMutate: async (printReceipts) => {
      await qc.cancelQueries({ queryKey: keys.me });
      const before = qc.getQueryData<Business>(keys.me);
      qc.setQueryData<Business>(keys.me, (b) => b && { ...b, printReceipts });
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
