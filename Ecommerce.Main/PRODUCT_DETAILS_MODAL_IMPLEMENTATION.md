# Product Details Modal Implementation

## Architecture

The Store remains mounted behind modal routes. Product cards update the Store URL to `/store?productId=:id`; direct `/products/:productId` URLs remain supported and also render the Store behind the modal. Closing a modal opened from the Store returns through browser history; a directly opened product URL falls back to `/store`.

`ProductDetailsModal.jsx` is the reusable modal experience. It uses the project's Radix-based `Dialog` component, which provides modal semantics, focus trapping and restoration, Escape/backdrop dismissal, and background scroll locking. `ScrollToTop.jsx` skips transitions into and out of product modal URLs to preserve the Store's scroll position.

## Product cards and product data

Product card content and its Add button open the same modal URL and do not add directly to the cart. The Store route remains mounted, preserving catalog state and enabling focus restoration to the triggering card or button. The product detail query is keyed by ID and retrieves product data, image, description, all configured unit prices, and province availability from the existing product API. The API and order validation were already extended for unit-specific product checkout; this modal conversion does not add backend endpoints or schema changes.

The modal handles loading, retryable API failures, not-found responses, missing images, unavailable products, and products with no valid purchase units.

## Units, quantity, and cart

The modal displays each valid unit-price record as a full-width selectable option. It selects the first valid option by default, starts quantity at one, and does not allow quantity below one. The total is calculated from the selected unit price in integer cents and formatted in Philippine Peso.

Add to Cart validates product/stock, selected unit, quantity, delivery availability, and cart readiness. A synchronous submission guard prevents duplicate additions. The existing cart preserves selected unit-price identity and quantity; order submission uses the unit-price ID, which the API validates against the product and unit and resolves to its trusted database price.

## Responsive behavior

The dialog is centered and width-capped on larger screens, adapts to a two-column image/details layout from tablet widths, and uses a single-column near-full-width layout on mobile. Its contents scroll within the viewport, with no horizontal layout overflow intended. The existing dialog primitive locks background scrolling and provides accessible keyboard dismissal.

## Files changed

- `Ecommerce.Main/components/store/ProductDetailsModal.jsx` and `.d.ts`
- `Ecommerce.Main/components/store/ProductCard.jsx`
- `Ecommerce.Main/components/ui/dialog.jsx`
- `Ecommerce.Main/src/ApiStore.tsx`
- `Ecommerce.Main/components/ScrollToTop.jsx`
- `Ecommerce.Main/src/test/App.test.tsx`
- `Ecommerce.Main/src/test/ProductDetailsModal.test.jsx`
- Replaced the previous `PRODUCT_DETAIL_IMPLEMENTATION.md` with this document.

## Verification

Frontend tests: 33 passed across 7 files. Coverage includes opening from card and Add controls, direct product URLs, focus restoration, scroll locking, Escape and backdrop dismissal, unit/quantity totals, unit-aware cart payloads, duplicate-submission protection, product errors, and unavailable states. Frontend TypeScript/production build and ESLint passed. The production build reports the existing advisory that the main minified JS chunk exceeds 500 KB. No backend files changed, so the API build was not rerun.

Responsive CSS is in place, but the listed viewport widths have not yet been individually inspected in a live browser. Numeric stock limits are not available in the existing API; the modal enforces the product's boolean in-stock state.
