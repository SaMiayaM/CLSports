/**
 * Server-authoritative pricing — NEVER trust amount from client.
 * CL Sports Club tees/tanks: Kids $25, Adults $35 (USD)
 * Having R Way hoodies: Kids $34.99, Adults $49.99 (USD)
 * Prices, sizes and inventory live in the shared catalog (src/app/shop/catalog.ts)
 * so the storefront and the server always agree.
 */
import { unitPriceCents, isHoodie, isRetiredProduct, isPurchasableHoodieSize, type AgeGroup } from "../../src/app/shop/catalog.js";

export type OrderItemInput = {
  name?: string;
  category: string; // "Adult" | "Kids"
  size?: string;
  quantity: number;
  price?: number; // ignored if mismatched, recomputed server-side
  productId?: string;
};

export function priceCentsForCategory(category: string, productId?: string): number {
  // Unknown categories default to Adult pricing to avoid undercharging
  return unitPriceCents(productId, category);
}

export function validateOrderItems(orderItems: unknown): { valid: true; items: OrderItemInput[] } | { valid: false; error: string } {
  if (!Array.isArray(orderItems) || orderItems.length === 0) {
    return { valid: false, error: "orderItems must be a non-empty array" };
  }
  const cleaned: OrderItemInput[] = [];
  for (const [idx, raw] of orderItems.entries()) {
    const it = raw as any;
    if (!it || typeof it !== "object") return { valid: false, error: `orderItems[${idx}] invalid` };
    const category = String(it.category || "").trim();
    if (!["Adult", "Kids"].includes(category)) {
      return { valid: false, error: `orderItems[${idx}].category must be Adult or Kids` };
    }
    const qty = Number(it.quantity);
    if (!Number.isInteger(qty) || qty <= 0 || qty > 99) {
      return { valid: false, error: `orderItems[${idx}].quantity must be integer 1..99` };
    }
    // size optional but if present validate
    if (it.size !== undefined && typeof it.size !== "string") {
      return { valid: false, error: `orderItems[${idx}].size invalid` };
    }
    const productId = typeof it.productId === "string" ? it.productId.slice(0, 100) : undefined;
    if (isRetiredProduct(productId)) {
      return { valid: false, error: `orderItems[${idx}] is no longer available` };
    }
    // Hoodies require a valid, in-stock size for the selected age group
    if (isHoodie(productId) && !isPurchasableHoodieSize(productId!, category as AgeGroup, it.size)) {
      return { valid: false, error: `orderItems[${idx}].size is not available` };
    }
    cleaned.push({
      name: typeof it.name === "string" ? it.name.slice(0, 200) : undefined,
      category,
      size: typeof it.size === "string" ? it.size.slice(0, 20) : undefined,
      quantity: qty,
      productId,
      price: priceCentsForCategory(category, productId) / 100,
    });
  }
  return { valid: true, items: cleaned };
}

export function computeTotalCents(items: OrderItemInput[]): number {
  let sum = 0;
  for (const it of items) {
    sum += priceCentsForCategory(it.category, it.productId) * it.quantity;
  }
  return sum;
}

/**
 * For future: load from DB, apply taxes/discounts server-side here.
 * Example: async function loadProductPrice(productId) { ... }
 */
