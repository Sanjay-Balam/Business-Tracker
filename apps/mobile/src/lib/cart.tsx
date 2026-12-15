import type { Item } from '@bt/shared';
import * as Haptics from 'expo-haptics';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';
import { useAuth } from './auth';
import { useItems } from './queries';
import { useSessionGate } from './session-gate';

type Line = { itemId: string; quantity: number };

type Cart = {
  lines: Line[];
  /** Adds one; false when the bill already holds all of this item's stock. */
  add: (item: Item) => boolean;
  /** 0 removes the line. */
  setQuantity: (itemId: string, quantity: number) => void;
  clear: () => void;
};

const CartContext = createContext<Cart | null>(null);

/** The bill being built. Kept in memory only: closing the app starts a fresh bill. */
export function CartProvider({ children }: { children: ReactNode }) {
  const { signedIn } = useAuth();
  const [lines, setLines] = useState<Line[]>([]);

  // Never carry one account's bill over to the next sign-in.
  useEffect(() => {
    if (!signedIn) setLines([]);
  }, [signedIn]);

  const add = (item: Item) => {
    const inBill = lines.find((l) => l.itemId === item.id)?.quantity ?? 0;
    if (inBill >= item.stock) return false;
    // Decide from `prev`, not `lines`: two quick taps must not create two lines for one item.
    setLines((prev) => {
      const line = prev.find((l) => l.itemId === item.id);
      if (!line) return [...prev, { itemId: item.id, quantity: 1 }];
      if (line.quantity >= item.stock) return prev;
      return prev.map((l) => (l === line ? { ...l, quantity: l.quantity + 1 } : l));
    });
    return true;
  };

  const setQuantity = (itemId: string, quantity: number) =>
    setLines((prev) =>
      quantity > 0 ? prev.map((l) => (l.itemId === itemId ? { ...l, quantity } : l)) : prev.filter((l) => l.itemId !== itemId),
    );

  return <CartContext value={{ lines, add, setQuantity, clear: () => setLines([]) }}>{children}</CartContext>;
}

export function useCart() {
  const cart = use(CartContext);
  if (!cart) throw new Error('useCart must be used inside CartProvider');
  return cart;
}

/** The bill with current item details. Items deleted meanwhile drop out. */
export function useBill() {
  const cart = useCart();
  const items = useItems();
  const lines = cart.lines.flatMap((l) => {
    const item = items.data?.find((i) => i.id === l.itemId);
    return item ? [{ item, quantity: l.quantity }] : [];
  });
  return {
    ...cart,
    lines,
    units: lines.reduce((n, l) => n + l.quantity, 0),
    // Paise, so the total is exact; the server recomputes it from its own prices anyway.
    total: lines.reduce((sum, l) => sum + Math.round(l.item.price * 100) * l.quantity, 0) / 100,
  };
}

/** Tap handler for the "add to bill" buttons: a tick when added, a warning when the bill already holds all stock. */
export function useAddToBill() {
  const cart = useCart();
  const gate = useSessionGate();
  return (item: Item) =>
    gate(() => {
      if (cart.add(item)) {
        void Haptics.selectionAsync();
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert('No more in stock', `All ${item.stock} ${item.name} are already in the bill.`);
    });
}
