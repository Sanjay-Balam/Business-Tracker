/** What happened to one item during a session. */
export type ItemTotals = { sold: number; restocked: number; adjusted: number };

/**
 * Movement sums per item and type (a groupBy over the session's movements) → totals per item.
 * Sales are stored negative, so they are flipped; `clear` movements come after the snapshot and are ignored.
 */
export function totalsByItem(sums: { itemId: string; type: string; quantity: number }[]) {
  const totals = new Map<string, ItemTotals>();
  for (const { itemId, type, quantity } of sums) {
    const t = totals.get(itemId) ?? { sold: 0, restocked: 0, adjusted: 0 };
    if (type === 'sale') t.sold -= quantity;
    else if (type === 'restock') t.restocked += quantity;
    else if (type === 'adjustment') t.adjusted += quantity;
    totals.set(itemId, t);
  }
  return totals;
}

/** The counts shown in the session list. */
export const sessionCounts = (items: { sold: number; stockLeft: number }[]) => ({
  soldOut: items.filter((i) => i.stockLeft === 0).length,
  leftover: items.filter((i) => i.stockLeft > 0).length,
  unitsSold: items.reduce((n, i) => n + i.sold, 0),
});
