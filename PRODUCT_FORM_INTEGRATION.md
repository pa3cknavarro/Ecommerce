# Product Form Integration

## Form structure

Product creation and editing now use one dialog and one submission with three sections:

1. Product Information: the existing name, description, category, image URL, and stock fields.
2. Unit Prices: dynamic rows with a Unit of Measure selector, non-negative price, and remove action.
3. Area Availability: dynamic province rows with availability status and remove action.

Products can be saved without child rows. Rows can be added and removed without reloading. Existing child rows use their persisted IDs as React keys; new rows use temporary client keys that are excluded from the request. Removing a persisted row asks for confirmation.

## API request and workflow

The existing product create and update routes accept optional child collections:

```json
{
  "productName": "Sample Product",
  "categoryId": "category-guid",
  "unitPrices": [
    { "unitPriceId": "existing-guid", "uomId": "unit-guid", "price": 100.00 },
    { "uomId": "another-unit-guid", "price": 25.00 }
  ],
  "areasAvailable": [
    { "areaAvailableId": "existing-guid", "provinceId": "province-guid", "isAvailable": true },
    { "provinceId": "another-province-guid", "isAvailable": true }
  ]
}
```

- `POST /api/v1/products` creates the Product first, then its child records, using the generated ProductId.
- `PUT /api/v1/products/{productId}` updates the Product and synchronizes the submitted child collections.
- `GET /api/v1/products/{productId}/manage` returns the Product and its child records for the admin edit form. This endpoint remains administrator-protected; the public product-detail response is unchanged.
- Existing standalone UnitPrice and AreaAvailable API endpoints and database entities remain available.

The API wraps parent and child writes in one EF Core transaction. For updates, supplied child identities must belong to the Product (UnitPrice identity includes its composite-key Unit of Measure). Existing IDs are preserved; omitted records are removed and new entries are inserted. Existing Unit of Measure and province selectors remain immutable, matching the prior standalone edit behavior; users can remove and re-add a row to change its assignment. If a collection property is omitted by an older API caller, that collection is left unchanged; the integrated form always sends both collections, including empty arrays when the user removes all rows. Any failed write leaves the transaction uncommitted and therefore rolls back.

## Validation

- Product name and category are required and the category must exist.
- Each Unit Price requires an existing Unit of Measure and a numeric price of zero or greater.
- Each availability row requires an existing province.
- A Product cannot have duplicate Unit of Measure prices or duplicate province assignments.
- Submitted child IDs must be unique, non-empty, and owned by the Product being edited.
- The form displays required-field, numeric, and duplicate-selection errors next to the relevant controls; the API repeats validation server-side.

## Navigation

Unit Prices and Area Availability were removed from the admin navigation. They are managed only through the Product form. Their tables, relationships, and standalone API functionality were not removed or migrated.

## Files changed

- `Ecommerce.Api/Features/Products/ProductDtos.cs` — aggregate request and admin management response DTOs.
- `Ecommerce.Api/Features/Products/ProductEndpoints.cs` — protected product-management read and transactional create/update synchronization.
- `Ecommerce.Main/components/admin/sections.jsx` — embedded collection definitions and removal of standalone navigation entries.
- `Ecommerce.Main/components/admin/EntityManager.jsx` — dynamic child rows, validation, and single-submit behavior.
- `Ecommerce.Main/src/api.ts` — admin product-management and aggregate save calls.
- `Ecommerce.Main/src/test/ProductFormIntegration.test.jsx` — create, edit, child removal, and navigation coverage.

## Verification

- Frontend production build and TypeScript build: passed.
- Frontend lint: passed.
- Frontend tests: 10 passed, including form creation with multiple prices and areas, duplicate rejection, editing existing IDs, and removing/replacing area records.
- .NET API build: passed with two existing NuGet warnings (`NU1510` and `NU1608`).
- No live database transaction test was run: this checkout has no `ConnectionStrings:EcommerceDb` configured, and the repository has no API integration-test project. The API transaction path is build-verified but still needs a database-backed integration test in a configured environment.
- Vite reports the existing large JavaScript chunk advisory during production build.
