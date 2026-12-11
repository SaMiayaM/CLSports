import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, Minus, Plus } from "lucide-react";
import { useCart } from "@/app/components/payments/CartContext";
import {
  HOODIE_STYLES, HOODIE_PRICE_CENTS, HOODIE_FROM_PRICE_CENTS,
  hoodieSizesFor, isPurchasableHoodieSize, formatCents,
  type AgeGroup, type HoodieStyle,
} from "./catalog";

// ─── Optimised product imagery (transparent WebP + PNG fallback, 900×900) ────
import gotGameWebp        from "@/imports/having-r-way/santas-got-game-black.webp";
import gotGamePng         from "@/imports/having-r-way/santas-got-game-black.png";
import santaCreamWebp     from "@/imports/having-r-way/hrw-santa-slam-cream.webp";
import santaCreamPng      from "@/imports/having-r-way/hrw-santa-slam-cream.png";
import signatureWebp      from "@/imports/having-r-way/hrw-signature-black.webp";
import signaturePng       from "@/imports/having-r-way/hrw-signature-black.png";
import classicRWebp       from "@/imports/having-r-way/hrw-classic-r-black.webp";
import classicRPng        from "@/imports/having-r-way/hrw-classic-r-black.png";

const IMAGES: Record<string, { webp: string; png: string }> = {
  "santas-got-game-black": { webp: gotGameWebp,  png: gotGamePng },
  "hrw-santa-slam-cream": { webp: santaCreamWebp, png: santaCreamPng },
  "hrw-signature-black":  { webp: signatureWebp,  png: signaturePng },
  "hrw-classic-r-black":  { webp: classicRWebp,   png: classicRPng },
};

/** One card per hoodie style. */
const FEATURED: { styleId: string; productId: string }[] = [
  { styleId: "santas-got-game", productId: "santas-got-game-black" },
  { styleId: "santa-slam",      productId: "hrw-santa-slam-cream" },
  { styleId: "signature",  productId: "hrw-signature-black" },
  { styleId: "classic-r",  productId: "hrw-classic-r-black" },
];

const GROUP_LABEL: Record<AgeGroup, string> = { Kids: "Kids", Adult: "Adults" };
const EASE = [0.22, 1, 0.36, 1] as const;

function HoodieCard({ style, initialProductId, index }: {
  style: HoodieStyle; initialProductId: string; index: number;
}) {
  const { addItem } = useCart();
  const [productId, setProductId] = useState(initialProductId);
  const [group, setGroup] = useState<AgeGroup | null>(null);
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const uid = React.useId();

  const variant = style.variants.find((v) => v.productId === productId) ?? style.variants[0];
  const img = IMAGES[variant.productId];
  const sizes = group ? hoodieSizesFor(variant.productId, group) : [];
  const unitCents = group ? HOODIE_PRICE_CENTS[group] : null;

  React.useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1800);
    return () => clearTimeout(t);
  }, [added]);

  function chooseGroup(next: AgeGroup) {
    setGroup(next);
    setError(null);
    if (size && !isPurchasableHoodieSize(variant.productId, next, size)) setSize("");
  }

  function chooseColor(nextId: string) {
    setProductId(nextId);
    setError(null);
    if (group && size && !isPurchasableHoodieSize(nextId, group, size)) setSize("");
  }

  function handleAdd() {
    if (!group) { setError("Select Kids or Adults."); return; }
    if (!size || !isPurchasableHoodieSize(variant.productId, group, size)) { setError("Please select a size."); return; }
    addItem({
      productId: variant.productId,
      name: style.name,
      color: variant.color,
      category: group,
      size,
      price: HOODIE_PRICE_CENTS[group] / 100,
      image: img.webp,
      quantity: qty,
    });
    setError(null);
    setAdded(true);
    setQty(1);
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ delay: index * 0.08, duration: 0.55, ease: EASE }}
      className="flex min-w-0 flex-col"
      aria-labelledby={`${uid}-name`}>
      {/* Image */}
      <div className="group relative w-full overflow-hidden rounded-xl glass" style={{ aspectRatio: "1 / 1" }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.picture key={variant.productId} className="absolute inset-0 block"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}>
            <source srcSet={img.webp} type="image/webp" />
            <img src={img.png} alt={`${style.name} in ${variant.color}`}
              width={900} height={900} loading="lazy" decoding="async"
              className="h-full w-full object-contain p-2 sm:p-3 transition-transform duration-500 ease-out group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
          </motion.picture>
        </AnimatePresence>
        {style.badge && (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-red-600 px-2 py-1 sm:px-2.5 rounded-sm z-10">
            <span className="font-display text-[8px] sm:text-[9px] font-bold tracking-widest text-white uppercase">{style.badge}</span>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="pt-4 pb-1 flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 mb-1 min-w-0">
          <span className="font-display text-[9px] tracking-[0.2em] text-orange-500 uppercase leading-tight">{style.brand ?? "Having R Way"}</span>
          <span className="w-1 h-1 rounded-full bg-white/20 shrink-0"/>
          <span className="font-display text-[9px] tracking-[0.18em] text-white/40 uppercase">{variant.color}</span>
        </div>
        <h3 id={`${uid}-name`} className="font-display font-bold text-[13px] sm:text-sm text-white uppercase tracking-tight leading-snug mb-1">
          {style.name.replace(/^Having R Way — /, "")}
        </h3>
        <p className="font-body text-[11px] text-white/40 leading-snug mb-2 hidden sm:block">{style.description}</p>
        <div className="font-body text-[12px] text-orange-400/90 mb-3" aria-live="polite">
          {unitCents === null
            ? <>From {formatCents(HOODIE_FROM_PRICE_CENTS)}</>
            : <>{formatCents(unitCents)} <span className="text-white/35">· {GROUP_LABEL[group!]}</span></>}
        </div>

        <div className="mt-auto grid gap-2.5 sm:gap-3">
          {/* Colour */}
          <div role="radiogroup" aria-label="Color" className="flex items-center gap-2">
            {style.variants.map((v) => {
              const active = v.productId === variant.productId;
              return (
                <button key={v.productId} type="button" role="radio" aria-checked={active}
                  aria-label={v.color} title={v.color}
                  onClick={() => chooseColor(v.productId)}
                  className={`h-7 w-7 rounded-full border transition-all cursor-pointer ${active ? "border-white ring-2 ring-red-600 ring-offset-2 ring-offset-[#080808]" : "border-white/25 hover:border-white/60"}`}
                  style={{ background: v.swatch }} />
              );
            })}
          </div>

          {/* Kids / Adults */}
          <div role="radiogroup" aria-label="Kids or Adults" className="grid grid-cols-2 gap-1.5 sm:gap-2">
            {(["Kids", "Adult"] as AgeGroup[]).map((g) => {
              const active = group === g;
              return (
                <button key={g} type="button" role="radio" aria-checked={active}
                  onClick={() => chooseGroup(g)}
                  className={`min-h-11 rounded-sm border px-1 py-1.5 text-center transition-colors cursor-pointer ${active ? "border-red-600 bg-red-600 text-white" : "border-white/10 bg-white/[0.03] text-white/70 hover:border-white/30 hover:text-white"}`}>
                  <span className="block font-display text-[10px] sm:text-[11px] tracking-[0.12em] uppercase leading-tight">{GROUP_LABEL[g]}</span>
                  <span className={`block font-body text-[10px] leading-tight ${active ? "text-white/80" : "text-white/40"}`}>{formatCents(HOODIE_PRICE_CENTS[g])}</span>
                </button>
              );
            })}
          </div>

          {/* Size */}
          <label className="block">
            <span className="sr-only">Size</span>
            <select value={size} disabled={!group}
              onChange={(e) => { setSize(e.target.value); setError(null); }}
              aria-invalid={!!error && !!group && !size}
              className="form-input min-h-11 min-w-0 bg-black/10 text-white/90 px-2.5 sm:px-3 py-2 !text-[13px] sm:!text-sm disabled:opacity-50 disabled:cursor-not-allowed">
              <option value="">{group ? "Select size" : "Choose Kids/Adults"}</option>
              {sizes.map((s) => (
                <option key={s.size} value={s.size} disabled={!s.inStock}>
                  {s.size}{s.inStock ? "" : " — Sold out"}
                </option>
              ))}
            </select>
          </label>

          {/* Quantity */}
          <div className="flex min-h-11 items-center justify-between gap-1 rounded-sm border border-white/[0.08] bg-white/[0.03] pl-2 pr-1">
            <span className="font-display text-[10px] tracking-[0.14em] text-white/40 uppercase">Qty</span>
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-sm bg-white/5 text-white disabled:opacity-35 cursor-pointer">
                <Minus size={14} />
              </button>
              <input aria-label="Quantity" type="number" inputMode="numeric" min={1} max={99} value={qty}
                onChange={(e) => setQty(Math.min(99, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
                className="h-9 w-9 sm:h-10 sm:w-11 text-center bg-transparent border border-white/10 rounded-sm text-sm text-white [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
              <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(99, q + 1))}
                disabled={qty >= 99}
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-sm bg-white/5 text-white disabled:opacity-35 cursor-pointer">
                <Plus size={14} />
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="font-body text-[11px] text-red-400 -mt-0.5">{error}</p>
          )}

          <motion.button type="button" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={handleAdd}
            className={`min-h-11 w-full font-display text-[10px] font-bold tracking-widest uppercase px-2 sm:px-4 py-2 rounded-sm cursor-pointer transition-colors ${added ? "bg-emerald-600 text-white" : "bg-red-600 text-white hover:bg-red-500"}`}>
            {added ? (
              <span className="inline-flex items-center gap-1.5"><Check size={13}/> Added</span>
            ) : (
              <>Add to Cart{unitCents !== null && <span className="hidden sm:inline"> · {formatCents(unitCents * qty)}</span>}</>
            )}
          </motion.button>
          {unitCents !== null && (
            <span className="sm:hidden font-body text-[10px] text-white/40 text-center -mt-1">
              Total {formatCents(unitCents * qty)}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}

export function HavingRWayCollection() {
  return (
    <section aria-labelledby="hrw-heading" className="relative overflow-hidden border-b border-white/[0.055]">
      <div className="absolute inset-0 section-glow pointer-events-none" aria-hidden />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-8 pt-16 pb-16 sm:pt-20 sm:pb-20">
        <motion.header
          initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.65, ease: EASE }}
          className="max-w-2xl mb-10 sm:mb-14">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-7 h-px bg-red-600"/>
            <span className="font-display text-[10px] tracking-[0.28em] text-red-500 uppercase">Official CL Sports Club Merchandise</span>
          </div>
          <h2 id="hrw-heading" className="font-display font-bold uppercase leading-none tracking-tight text-white mb-4"
            style={{ fontSize: "clamp(2.4rem, 6vw, 4.6rem)" }}>
            Having <span className="text-gradient-fire">R</span> Way
          </h2>
          <p className="font-display text-base sm:text-xl text-white/80 uppercase tracking-[0.06em] mb-4">
            More Than a Game. It&rsquo;s a Way of Life.
          </p>
          <p className="font-body text-sm sm:text-base text-white/48 leading-relaxed">
            Represent the culture, the community, and the game with the Having R Way hoodie collection. Bold designs,
            everyday style, and pride that goes beyond the court. Available in youth and adult sizes.
          </p>
        </motion.header>

        <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4 lg:gap-6">
          {FEATURED.map((f, i) => {
            const style = HOODIE_STYLES.find((s) => s.styleId === f.styleId)!;
            return <HoodieCard key={f.productId} style={style} initialProductId={f.productId} index={i} />;
          })}
        </div>
      </div>
    </section>
  );
}

export const HOODIE_CARD_COUNT = FEATURED.length;

export default HavingRWayCollection;
