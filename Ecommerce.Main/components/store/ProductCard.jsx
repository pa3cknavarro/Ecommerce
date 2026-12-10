import React from "react";
import { Package, Plus } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Link } from "react-router-dom";

export default function ProductCard({ product, onAdd, onOpen }) {
  const price = product.defaultPrice?.price;
  const categoryName = product.categoryName?.trim() || product.category?.categoryName?.trim() || "Uncategorized";

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl bg-white ring-1 ring-emerald-900/10 transition-all duration-300 hover:-translate-y-0.5 hover:ring-emerald-900/25 hover:shadow-lg">
      <Link
        to={`/store?productId=${encodeURIComponent(product.productId)}`}
        state={{ from: "/store" }}
        onClick={(event) => onOpen?.(product, event.currentTarget)}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-700"
        aria-label={`View ${product.productName} details`}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
          {product.productImageUrl ? (
            <Image src={product.productImageUrl} alt={product.productName} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-emerald-50 to-stone-100 text-emerald-900/40">
              <Package aria-hidden="true" className="h-10 w-10" />
            </div>
          )}
          <span className="absolute left-1.5 top-1.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[8px] uppercase tracking-widest text-emerald-900 sm:left-2 sm:top-2 sm:px-2 sm:text-[9px]">
            {categoryName}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-3 sm:p-4">
          <h3 className="line-clamp-2 min-h-[2.5em] font-heading text-sm leading-snug text-emerald-950 sm:text-base">{product.productName}</h3>
          <p className="mt-1 line-clamp-2 text-xs leading-snug text-emerald-900/65 sm:text-sm">{product.productDescription}</p>
          <div className="mt-auto pt-3">
            <p className="break-words font-display text-sm leading-tight text-emerald-950 sm:text-base">
              {price == null ? "Price unavailable" : `₱${price.toLocaleString()}`}
            </p>
            {product.defaultPrice?.unit && (
              <p className="mt-0.5 truncate text-[10px] uppercase tracking-widest text-emerald-900/50 sm:text-xs">per {product.defaultPrice.unit}</p>
            )}
          </div>
        </div>
      </Link>
      <button
        type="button"
        onClick={(event) => onAdd(product, event.currentTarget)}
        className="mx-3 mb-3 flex min-h-11 items-center justify-center gap-1 rounded-full bg-emerald-900 px-2.5 py-1.5 text-[11px] font-medium leading-tight tracking-wide text-emerald-50 transition-all duration-300 hover:bg-emerald-800 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 sm:mx-4 sm:mb-4 sm:gap-1.5 sm:px-3 sm:text-xs"
      >
        <Plus aria-hidden="true" className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
        Add
      </button>
    </article>
  );
}