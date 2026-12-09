import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Minus, Package, Plus, ShoppingCart, X } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import { EcommerceApiError, ecommerceApi } from "@/api";

const formatPeso = (cents) =>
  `₱${(cents / 100).toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;

const priceKey = (price) => price.unitPriceId || price.uomId;

export default function ProductDetail({
  provinceId,
  onAddToCart,
  cartReady,
  availabilityLoading = false,
  availabilityError = false,
  onRetryAvailability,
}) {
  const { productId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [selectedPriceId, setSelectedPriceId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [success, setSuccess] = useState("");
  const productQuery = useQuery({
    queryKey: ["product-details", productId],
    queryFn: () => ecommerceApi.getProductDetails(productId),
    enabled: Boolean(productId),
    retry: false,
  });
  const product = productQuery.data;
  const prices = useMemo(
    () => (product?.unitPrices || []).filter((price) =>
      price.unitPriceId &&
      price.uomId &&
      typeof price.unit === "string" &&
      price.unit.trim() &&
      Number.isFinite(price.price) &&
      price.price >= 0),
    [product?.unitPrices],
  );
  const selectedPrice = prices.find((price) => priceKey(price) === selectedPriceId) || prices[0];
  const totalCents = selectedPrice ? Math.round(selectedPrice.price * 100) * quantity : 0;
  const availableInProvince = !provinceId || Boolean(
    product?.areasAvailable?.some((area) => area.provinceId === provinceId && area.isAvailable),
  );
  const canPurchase = Boolean(
    product?.inStock &&
    selectedPrice &&
    availableInProvince &&
    !availabilityLoading &&
    !availabilityError &&
    cartReady &&
    !adding,
  );

  useEffect(() => {
    setSelectedPriceId("");
    setQuantity(1);
    setAddError("");
    setSuccess("");
  }, [productId]);

  const close = () => {
    if (location.state?.from) navigate(-1);
    else navigate("/store", { replace: true });
  };

  const addSelectedToCart = async () => {
    if (!product || !product.inStock || !selectedPrice || !Number.isSafeInteger(quantity) ||
      quantity < 1 || !availableInProvince) {
      setAddError("Choose an available unit and quantity before adding this product.");
      return;
    }

    setAdding(true);
    setAddError("");
    setSuccess("");
    try {
      await onAddToCart(product, selectedPrice, quantity);
      setSuccess(`${quantity} ${selectedPrice.unit} of ${product.productName} added to your cart.`);
    } catch (error) {
      setAddError(error instanceof Error ? error.message : "Unable to add this product to your cart.");
    } finally {
      setAdding(false);
    }
  };

  if (productQuery.isPending) {
    return (
      <div className="mx-auto flex min-h-80 max-w-6xl items-center justify-center px-4" role="status" aria-busy="true">
        <div className="flex items-center gap-3 text-sm text-emerald-900/65">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-900/15 border-t-emerald-900" />
          Loading product...
        </div>
      </div>
    );
  }

  if (productQuery.isError || !product) {
    const notFound = productQuery.error instanceof EcommerceApiError &&
      productQuery.error.apiError.status === 404;
    return (
      <section className="mx-auto flex min-h-80 max-w-2xl flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="font-display text-2xl text-emerald-950">
          {notFound ? "Product not found" : "Unable to load this product"}
        </h1>
        <p className="text-sm text-emerald-900/65">
          {notFound
            ? "This product may have been removed or is no longer available."
            : "Please check your connection and try again."}
        </p>
        {!notFound && (
          <Button type="button" variant="outline" onClick={() => productQuery.refetch()}>
            Try again
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={() => navigate("/store")}>
          <ArrowLeft aria-hidden="true" />
          Back to Store
        </Button>
      </section>
    );
  }

  const unavailableMessage = availabilityError
    ? "Unable to verify delivery availability right now."
    : availabilityLoading
      ? "Checking delivery availability..."
      : !product.inStock
    ? "This product is currently out of stock."
    : !availableInProvince
      ? "This product is not available in your delivery area."
      : prices.length === 0
        ? "No purchase units are currently available."
        : "";

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <header className="mb-5 flex items-start justify-between gap-4 sm:mb-8">
        <div className="min-w-0">
          {product.categoryName && (
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-emerald-800/65">
              {product.categoryName}
            </p>
          )}
          <h1 className="font-display text-2xl leading-tight text-emerald-950 sm:text-3xl lg:text-4xl">
            {product.productName}
          </h1>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={close}
          aria-label="Close product details"
          className="shrink-0 rounded-full"
        >
          <X aria-hidden="true" />
        </Button>
      </header>

      <div className="grid min-w-0 gap-6 md:grid-cols-2 md:gap-8 lg:gap-12">
        <section className="min-w-0">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-stone-100 ring-1 ring-emerald-900/10 sm:aspect-[4/3]">
            {product.productImageUrl ? (
              <Image
                src={product.productImageUrl}
                alt={product.productName}
                loading="eager"
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-emerald-900/35">
                <Package aria-hidden="true" className="h-16 w-16" />
              </div>
            )}
          </div>
          {product.productDescription?.trim() && (
            <section className="mt-5 sm:mt-6">
              <h2 className="font-display text-lg text-emerald-950">Description</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-emerald-900/70">
                {product.productDescription}
              </p>
            </section>
          )}
        </section>

        <section className="flex min-w-0 flex-col">
          <div className="rounded-2xl bg-white p-4 ring-1 ring-emerald-900/10 sm:p-6">
            <h2 className="font-display text-lg text-emerald-950">Choose a unit</h2>
            {prices.length ? (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {prices.map((price) => {
                  const selected = selectedPrice && priceKey(price) === priceKey(selectedPrice);
                  return (
                    <button
                      key={price.unitPriceId}
                      type="button"
                      aria-pressed={Boolean(selected)}
                      onClick={() => {
                        setSelectedPriceId(priceKey(price));
                        setSuccess("");
                        setAddError("");
                      }}
                      className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 ${
                        selected
                          ? "border-emerald-800 bg-emerald-900 text-emerald-50"
                          : "border-emerald-900/15 bg-white text-emerald-950 hover:bg-emerald-50"
                      }`}
                    >
                      <span className="font-medium">{price.unit}</span>
                      <span className="shrink-0">{formatPeso(Math.round(price.price * 100))}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            {unavailableMessage && (
              <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">
                {unavailableMessage}
              </p>
            )}
            {availabilityError && onRetryAvailability && (
              <Button
                type="button"
                variant="outline"
                onClick={onRetryAvailability}
                className="mt-3"
              >
                Retry delivery check
              </Button>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-5 border-t border-emerald-900/10 pt-5">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-emerald-900/55">Quantity</p>
                <div className="mt-2 flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 rounded-full"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1 || !prices.length}
                    onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  >
                    <Minus aria-hidden="true" />
                  </Button>
                  <output className="min-w-8 text-center text-base font-semibold tabular-nums" aria-label="Quantity">
                    {quantity}
                  </output>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 rounded-full"
                    aria-label="Increase quantity"
                    disabled={!prices.length}
                    onClick={() => setQuantity((current) => current + 1)}
                  >
                    <Plus aria-hidden="true" />
                  </Button>
                </div>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xs uppercase tracking-[0.14em] text-emerald-900/55">Total price</p>
                <p className="mt-1 font-display text-2xl text-emerald-950" aria-live="polite">
                  {selectedPrice ? formatPeso(totalCents) : "—"}
                </p>
              </div>
            </div>

            {addError && <p className="mt-4 text-sm text-destructive" role="alert">{addError}</p>}
            {success && <p className="mt-4 text-sm text-emerald-800" role="status">{success}</p>}

            <Button
              type="button"
              onClick={addSelectedToCart}
              disabled={!canPurchase}
              className="mt-6 h-12 w-full rounded-full bg-emerald-900 font-medium text-emerald-50 hover:bg-emerald-800"
            >
              <ShoppingCart aria-hidden="true" />
              {adding ? "Adding to cart..." : cartReady ? "Add to Cart" : "Loading cart..."}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
