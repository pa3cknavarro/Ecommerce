import React from "react";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Image } from "@/components/ui/image";

const formatPeso = (cents) =>
  `₱${(cents / 100).toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;

export default function CartPanel({
  open,
  onOpenChange,
  items,
  onQty,
  onRemove,
  onCheckout,
  shippingCost = 0,
  isCheckingOut = false,
  error,
}) {
  const subtotalCents = items.reduce(
    (sum, item) => sum + Math.round((item.unitPrice?.price ?? 0) * 100) * item.quantity,
    0,
  );
  const grandTotalCents = subtotalCents + Math.round(shippingCost * 100);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col bg-stone-50 sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl text-emerald-950">
            Your Cart <span className="text-base font-normal">({itemCount})</span>
          </SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-emerald-900/50">
            <ShoppingCart aria-hidden="true" className="h-10 w-10" />
            <p className="text-sm">Your cart is empty</p>
          </div>
        ) : (
          <div className="-mx-2 flex-1 space-y-3 overflow-y-auto px-2 py-4">
            {items.map((item) => {
              const product = item.product;
              const selectedPrice = item.unitPrice;
              const price = selectedPrice?.price;

              return (
                <article
                  key={`${product.productId}:${selectedPrice?.unitPriceId || selectedPrice?.uomId || "unpriced"}`}
                  className="flex gap-4 rounded-xl bg-white p-3 ring-1 ring-emerald-900/10"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                    {product.productImageUrl && (
                      <Image
                        src={product.productImageUrl}
                        alt={product.productName}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-emerald-950">{product.productName}</p>
                    {selectedPrice?.unit && (
                      <p className="text-[11px] uppercase tracking-widest text-emerald-900/40">
                        per {selectedPrice.unit}
                      </p>
                    )}
                    <p className="text-sm text-emerald-900/60">
                      {price == null ? "Price unavailable" : formatPeso(Math.round(price * 100))}
                    </p>
                    {price != null && (
                      <p className="mt-1 text-xs font-medium text-emerald-950">
                        Line total: {formatPeso(Math.round(price * 100) * item.quantity)}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-3">
                      <button
                        type="button"
                        aria-label={`Decrease ${product.productName} quantity`}
                        onClick={() => onQty(item, -1)}
                        className="flex min-h-11 min-w-11 items-center justify-center rounded-full p-1 ring-1 ring-emerald-900/15 hover:bg-emerald-900/5"
                      >
                        <Minus aria-hidden="true" className="h-3 w-3" />
                      </button>
                      <span className="w-4 text-center text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.productName} quantity`}
                        onClick={() => onQty(item, 1)}
                        className="flex min-h-11 min-w-11 items-center justify-center rounded-full p-1 ring-1 ring-emerald-900/15 hover:bg-emerald-900/5"
                      >
                        <Plus aria-hidden="true" className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${product.productName} from cart`}
                        onClick={() => onRemove(item)}
                        className="ml-auto flex min-h-11 min-w-11 items-center justify-center text-emerald-900/50 hover:text-red-600"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="space-y-3 border-t border-emerald-900/10 pt-4">
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-emerald-900/60">Subtotal</span>
              <span className="font-display text-xl text-emerald-950">{formatPeso(subtotalCents)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-emerald-900/60">Shipping Cost</span>
              <span className="text-sm text-emerald-950">{formatPeso(Math.round(shippingCost * 100))}</span>
            </div>
          </div>
          <div className="border-t border-emerald-900/10 pt-4">
            <div className="flex items-center justify-between">
              <span className="font-medium text-emerald-950">Grand Total</span>
              <span className="font-display text-xl font-semibold text-emerald-950">
                {formatPeso(grandTotalCents)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCheckout}
            disabled={items.length === 0 || isCheckingOut}
            className="w-full rounded-full bg-emerald-900 px-5 py-3 text-sm font-medium tracking-wide text-emerald-50 transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isCheckingOut ? "Placing order..." : "Place order"}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
