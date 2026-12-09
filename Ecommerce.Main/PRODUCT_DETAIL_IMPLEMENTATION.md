# Product Detail Implementation

## Architecture and navigation

The Store and product-detail routes render through `ApiStore`, keeping the existing authentication, cart, and checkout flow in place. Product cards link to `/products/:productId`; the card's Add control uses the same destination and does not add an item directly. The detail page fetches by product ID, so direct links and refreshes do not depend on navigation state. Its back control returns through browser history when available and otherwise goes to the Store.

`ProductDetail.jsx` handles loading, API error/retry, not-found, unavailable, and no-unit states. It displays the product image with a fallback, description, and each available unit as a separate selectable option. `ProductCard.jsx` and `ProductDetail.jsx` are the storefront entry points.

## Product data and API changes

`src/api.ts` defines the product detail response types and fetches `/api/v1/products/{productId}`. The API's `ProductEndpoints.cs` projects product details, delivery-area availability, and all associated unit prices in one query. Each price includes its `UnitPriceId`, unit ID/name, and price; the list response also includes the default unit-price ID. DTOs are defined in `ProductDtos.cs`.

The page uses the first available unit by default, allows changing units, and calculates totals from the selected unit and quantity in integer cents. Prices are displayed as Philippine Peso. The quantity starts at one and cannot be reduced below one. Since the API exposes boolean `InStock` rather than a numeric inventory count, the page prevents purchase of out-of-stock products but cannot cap quantity to remaining stock.

## Cart and checkout

The existing local-storage cart retains the selected unit-price ID, unit name, and price. Cart rows for the same product with different unit-price IDs remain distinct; adding the same product/unit again increments that row. Legacy rows without a unit-price ID are migrated using the existing default unit data.

The detail page validates product, unit, quantity, stock, and known delivery availability before adding. Submission state prevents duplicate clicks, and success/error feedback is shown without discarding the customer's selection. `CartPanel.jsx` displays the selected unit, unit price, and line total.

Checkout submits product ID, unit-price ID, unit ID, quantity, and the existing order fields. `OrderEndpoints.cs` validates that a submitted unit-price record belongs to the selected product and unit, then uses its database price rather than trusting the client. The unit-price ID remains optional for compatibility with existing clients.

## Files changed

- `Ecommerce.Main/src/App.jsx`, `src/ApiStore.tsx`, and `src/api.ts`
- `Ecommerce.Main/components/store/ProductCard.jsx` and `.d.ts`
- `Ecommerce.Main/components/store/ProductDetail.jsx` and `.d.ts`
- `Ecommerce.Main/components/store/CartPanel.jsx` and `.d.ts`
- `Ecommerce.Main/src/test/App.test.tsx`, `ProductCard.test.jsx`, `CartPanel.test.jsx`, and `ProductDetail.test.jsx`
- `Ecommerce.Api/Features/Products/ProductDtos.cs` and `ProductEndpoints.cs`
- `Ecommerce.Api/Features/Orders/OrderEndpoints.cs`

## Verification

- Frontend tests: 31 passed across 7 files.
- Frontend production build and TypeScript build: passed.
- Frontend ESLint: passed.
- API build: passed with existing NU1510 and NU1608 package-version warnings.
- `git diff --check`: passed.

Responsive CSS uses a single-column mobile layout and adapts the product content for wider screens. The listed viewport widths (320–1920px) have not been individually verified in a live browser. Numeric stock limits are not supported by the current API.
