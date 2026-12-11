/**
 * Shared product catalog — pricing, sizes and inventory.
 *
 * This file is imported by BOTH the storefront (React) and the server-side
 * payment function (api/_lib/pricing.ts), so the price a customer sees is
 * always the price the server charges. Keep it free of browser-only imports
 * (no images, no React).
 *
 * ── Updating inventory ──────────────────────────────────────────────────────
 * • To hide a size everywhere, remove it from HOODIE_SIZES.
 * • To show a size as "Sold out" for one colourway, add it to that variant's
 *   `soldOut` list below (e.g. soldOut: { Adult: ["Adult 3XL"] }).
 * • To mark a size sold out for every hoodie, set `inStock: false` on it in
 *   HOODIE_SIZES.
 */

export type AgeGroup = "Kids" | "Adult";

// ─── Legacy club tees & tanks (Studio / On Court apparel) ────────────────────
export const APPAREL_PRICE_CENTS: Record<AgeGroup, number> = {
  Kids: 2500,
  Adult: 3500,
};

// ─── Having R Way hoodie collection ──────────────────────────────────────────
export const HOODIE_PRICE_CENTS: Record<AgeGroup, number> = {
  Kids: 3499,
  Adult: 4999,
};

export type SizeOption = { size: string; inStock: boolean };

export const HOODIE_SIZES: Record<AgeGroup, SizeOption[]> = {
  Kids: [
    { size: "Youth XS", inStock: true },
    { size: "Youth S",  inStock: true },
    { size: "Youth M",  inStock: true },
    { size: "Youth L",  inStock: true },
    { size: "Youth XL", inStock: true },
  ],
  Adult: [
    { size: "Adult S",   inStock: true },
    { size: "Adult M",   inStock: true },
    { size: "Adult L",   inStock: true },
    { size: "Adult XL",  inStock: true },
    { size: "Adult 2XL", inStock: true },
    { size: "Adult 3XL", inStock: true },
  ],
};

export type HoodieVariant = {
  /** Unique cart / order id for this colourway */
  productId: string;
  color: string;
  /** Swatch fill colour */
  swatch: string;
  /** Sizes that are out of stock for this colourway only */
  soldOut?: Partial<Record<AgeGroup, string[]>>;
};

export type HoodieStyle = {
  styleId: string;
  name: string;
  /** Brand line shown above the product name (defaults to "Having R Way") */
  brand?: string;
  description: string;
  badge?: string;
  variants: HoodieVariant[];
};

export const HOODIE_STYLES: HoodieStyle[] = [
  {
    styleId: "santas-got-game",
    name: "Santa’s Got Game Hoodie",
    brand: "Liferz Athletics × CL Sports Club",
    description: "Santa is bringing the heat this holiday season. Featuring an exclusive slam-dunk graphic, signature Liferz Athletics jersey, and bold streetwear-inspired artwork. Celebrate the holidays on and off the court.",
    badge: "Holiday Edition",
    variants: [
      { productId: "santas-got-game-black", color: "Black", swatch: "#0b0b0b" },
    ],
  },
  {
    styleId: "santa-slam",
    name: "Having R Way — Santa Slam Hoodie",
    description: "Santa basketball slam-dunk graphic.",
    badge: "Holiday Edition",
    variants: [
      { productId: "hrw-santa-slam-cream", color: "Cream", swatch: "#eee4cf" },
    ],
  },
  {
    styleId: "signature",
    name: "Having R Way — Signature Hoodie",
    description: "Distressed Having R Way typography with the red R logo.",
    variants: [
      { productId: "hrw-signature-black", color: "Black", swatch: "#0b0b0b" },
    ],
  },
  {
    styleId: "classic-r",
    name: "Having R Way — Classic R Hoodie",
    description: "Oversized signature red R logo.",
    variants: [
      { productId: "hrw-classic-r-black", color: "Black", swatch: "#0b0b0b" },
    ],
  },
];

/** Product ids no longer sold — dropped from saved carts so they can't reach checkout. */
export const RETIRED_PRODUCT_IDS = new Set<string>(["hrw-santa-slam-black"]);

const HOODIE_VARIANT_INDEX: Record<string, { style: HoodieStyle; variant: HoodieVariant }> = {};
for (const style of HOODIE_STYLES) {
  for (const variant of style.variants) {
    HOODIE_VARIANT_INDEX[variant.productId] = { style, variant };
  }
}

export function findHoodieVariant(productId: string | undefined) {
  return productId ? HOODIE_VARIANT_INDEX[productId] : undefined;
}

export function isHoodie(productId: string | undefined): boolean {
  return !!findHoodieVariant(productId);
}

/** Sizes for a hoodie colourway + age group, with per-variant sold-out applied. */
export function hoodieSizesFor(productId: string, group: AgeGroup): SizeOption[] {
  const found = findHoodieVariant(productId);
  const soldOut = new Set(found?.variant.soldOut?.[group] ?? []);
  return HOODIE_SIZES[group].map((s) => ({ size: s.size, inStock: s.inStock && !soldOut.has(s.size) }));
}

export function isPurchasableHoodieSize(productId: string, group: AgeGroup, size: string | undefined): boolean {
  if (!size) return false;
  return hoodieSizesFor(productId, group).some((s) => s.size === size && s.inStock);
}

function normalizeGroup(category: string): AgeGroup {
  const c = String(category).trim();
  return c === "Kids" ? "Kids" : "Adult"; // default to Adult to avoid undercharging
}

/** Authoritative unit price in cents for any product in the shop. */
export function unitPriceCents(productId: string | undefined, category: string): number {
  const group = normalizeGroup(category);
  return isHoodie(productId) ? HOODIE_PRICE_CENTS[group] : APPAREL_PRICE_CENTS[group];
}

export const HOODIE_FROM_PRICE_CENTS = Math.min(HOODIE_PRICE_CENTS.Kids, HOODIE_PRICE_CENTS.Adult);

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
