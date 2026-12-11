import React, { createContext, useContext, useState } from "react";
import { unitPriceCents, RETIRED_PRODUCT_IDS } from "@/app/shop/catalog";

export type CartItem = {
  id: string; // unique id for line item
  productId?: string;
  name: string;
  category: "Adult" | "Kids";
  size: string;
  price: number; // in dollars
  quantity: number;
  image?: string;
  color?: string;
};

export function priceForCategory(category: CartItem["category"], productId?: string): number {
  return unitPriceCents(productId, category) / 100;
}

/** Authoritative unit price (cents) for a cart line — always recomputed from the catalog. */
export function lineUnitCents(item: Pick<CartItem, "productId" | "category">): number {
  return unitPriceCents(item.productId, item.category);
}

export function lineTotalCents(item: Pick<CartItem, "productId" | "category" | "quantity">): number {
  return lineUnitCents(item) * item.quantity;
}

type CartContextValue = {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "id" | "quantity"> & { quantity?: number }) => void;
  removeItem: (id: string) => void;
  updateItemQuantity: (id: string, nextQty: number) => void;
  clear: () => void;
  total: () => number;
};

const CartCtx = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem("cl-cart");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? (parsed as CartItem[]).filter((i) => i && typeof i.id === "string" && Number.isInteger(i.quantity) && i.quantity > 0 && !(i.productId && RETIRED_PRODUCT_IDS.has(i.productId)))
        : [];
    } catch {
      return [];
    }
  });

  // Persist cart to localStorage whenever items change
  React.useEffect(() => {
    try {
      localStorage.setItem("cl-cart", JSON.stringify(items));
    } catch {
      // noop
    }
  }, [items]);

  function addItem(payload: Omit<CartItem, "id" | "quantity"> & { quantity?: number }) {
    const addQty = payload.quantity ?? 1;
    setItems((cur) => {
      const foundIndex = cur.findIndex(i => i.productId === payload.productId && i.category === payload.category && i.size === payload.size && i.name === payload.name && i.color === payload.color);
      if (foundIndex >= 0) {
        const next = [...cur];
        next[foundIndex] = { ...next[foundIndex], quantity: Math.min(99, next[foundIndex].quantity + addQty) };
        return next;
      }
      const id = `${payload.productId ?? payload.name}:${payload.category}:${payload.size}:${Date.now()}`;
      return [...cur, { ...payload, id, quantity: Math.min(99, addQty) }];
    });
  }

  function removeItem(id: string) {
    setItems((cur) => cur.filter(i => i.id !== id));
  }

  function updateItemQuantity(id: string, nextQty: number) {
    setItems((cur) => {
      if (nextQty <= 0) return cur.filter(i => i.id !== id);
      return cur.map(i => i.id === id ? { ...i, quantity: Math.min(99, nextQty) } : i);
    });
  }

  function clear() {
    setItems([]);
  }

  function total() {
    return items.reduce((s, it) => s + lineTotalCents(it), 0) / 100;
  }

  return (
    <CartCtx.Provider value={{ items, addItem, removeItem, updateItemQuantity, clear, total }}>
      {children}
    </CartCtx.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}

export default CartProvider;
