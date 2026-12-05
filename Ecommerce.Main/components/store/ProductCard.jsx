import React from "react";
import { Check, Package, Plus } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function ProductCard({ product, onAdd, added }) {
  const price = product.defaultPrice?.price;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl bg-white ring-1 ring-emerald-900/10 transition-all duration-300 hover:-translate-y-0.5 hover:ring-emerald-900/25 hover:shadow-lg">
      <div className="relative h-48 overflow-hidden bg-stone-100 sm:h-52">
        {product.productImageUrl ? (
          <Image src={product.productImageUrl} alt={product.productName} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-50 to-stone-100 text-emerald-900/40">
            <Package aria-hidden="true" className="h-10 w-10" />
          </div>
        )}
        <span className="absolute left-1.5 top-1.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[8px] uppercase tracking-widest text-emerald-900 sm:left-2 sm:top-2 sm:px-2 sm:text-[9px]">
          {product.category?.categoryName ?? "Catalog"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-2.5 sm:p-4">
        <h3 className="font-heading text-xs leading-snug text-emerald-950 line-clamp-1 sm:text-sm">{product.productName}</h3>
        <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-emerald-900/55 sm:mt-1 sm:text-xs">{product.productDescription}</p>
        <div className="mt-2 flex items-end justify-between gap-1.5 sm:mt-2.5 sm:gap-2">
          <div className="min-w-0">
            <p className="font-display text-sm leading-none text-emerald-950 sm:text-base">
              {price == null ? "Price unavailable" : `₱${price.toLocaleString()}`}
            </p>
            {product.defaultPrice?.unit && (
              <p className="mt-0.5 truncate text-[9px] uppercase tracking-widest text-emerald-900/40 sm:text-[10px]">per {product.defaultPrice.unit}</p>
            )}
          </div>
          <button
            type="button"
            disabled={!product.inStock || price == null}
            onClick={() => onAdd(product)}
            className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-900 px-2.5 py-1.5 text-[10px] font-medium tracking-wide text-emerald-50 transition-all duration-300 hover:bg-emerald-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 sm:gap-1.5 sm:px-3 sm:text-[11px]"
          >
            {added ? <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
            {!product.inStock ? "Out of stock" : added ? "Added" : "Add"}
          </button>
        </div>
      </div>
    </article>
  );
}