# Store Carousel Layout Audit

## Summary

The cramped, left-aligned appearance was caused by storefront-wide CSS selectors overriding styles on the promo carousel. The carousel itself already used a two-column grid, but the product catalog's generic grid rule also matched it and replaced that layout with an auto-fill grid. A broad Store heading rule also overrode the banner title's intended typography and color.

## Root causes

- `.storefront .grid` in `src/styles.css` matched any element with Tailwind's `grid` class, including `PromoBanner`. Its `repeat(auto-fill, minmax(min(100%, 14rem), 1fr))` definition generated extra tracks at desktop widths. The banner's text and image occupied only the first two tracks, leaving unused space to the right.
- `.store-section h2` applied global heading margin, foreground color, display font, and size. Its specificity overrode the promo title's utility classes, causing incorrect color and sizing.
- `ApiStore.tsx` already places the banner in the full-width Store content area above the catalog. No carousel library or duplicate carousel stylesheet was involved.

## Changes

- `components/store/PromoBanner.tsx`
  - Kept the banner full-width and made its grid/text/image children shrink safely with `min-w-0`.
  - Ensured the text column fills its grid track, the image column can fill its track, and the image remains `object-cover`.
  - Kept the image hidden below the `sm` breakpoint and retained the existing text-only mobile layout.
  - Added visible keyboard-focus rings and stacking order to the navigation and indicator buttons.
- `src/styles.css`
  - Scoped the catalog grid rule and its responsive overrides to `.storefront .catalog-main > .grid`, preventing it from changing unrelated Tailwind grids.
  - Removed the conflicting `.store-section h2` rule so the banner's own responsive title styles apply.
- `src/test/PromoBanner.test.jsx`
  - Added assertions for the full-width responsive grid, flexible content and image panels, and image sizing.
  - Updated title-style assertions to match the corrected component classes.

## Responsive and behavior verification

The component was rendered with the application's compiled styles and measured at each requested viewport width:

| Viewport | Layout result |
|---:|---|
| 320px | One column; image hidden; no horizontal overflow |
| 375px | One column; image hidden; no horizontal overflow |
| 430px | One column; image hidden; no horizontal overflow |
| 640px | Two equal columns; image fills the right track |
| 768px | Two equal columns; image fills the right track |
| 1024px | Two equal columns; image fills the right track |
| 1280px | Two equal columns; image fills the right track |
| 1440px | Two equal columns; image fills the right track |
| 1920px | Two equal columns within the Store content max-width; image fills the right track |

At 768px, the banner's two columns measured approximately 353.5px each. At a 1920px viewport, the Store content max-width capped the banner at approximately 1376px, with 688px columns. Visual checks at 320px and 768px confirmed that mobile is text-only and the desktop/tablet split uses both columns without the previous empty tracks.

All three supplied image URLs returned HTTP 200. The image element retains an empty `alt`, and the active image uses `object-cover`. Existing autoplay, wrap-around arrow navigation, and dot selection are covered by the component tests. This component does not implement touch/swipe interaction or slide transitions; neither was present in the inspected implementation, and no new dependency or animation was added.

## Errors and validation

- Fixed the grid-selector collision and heading-style override described above.
- Frontend tests: **passed**, 5 test files and 18 tests.
- Production build and TypeScript check (`tsc -b && vite build`): **passed**. Vite reports an existing large-chunk advisory for the 931.15 kB JavaScript bundle.
- ESLint: **passed**. Tests also report React Router v7 future-flag notices; these are unrelated to the carousel change.
- Browser measurements covered all nine requested widths; visual checks were performed at 320px and 768px.

## Remaining verification limitation

The full authenticated Store route could not be verified in the local preview because it redirected to login after the API returned HTTP 500. The responsive checks used the actual `PromoBanner` component and compiled application styles, but authenticated Store integration and the full-page browser console remain unverified.
