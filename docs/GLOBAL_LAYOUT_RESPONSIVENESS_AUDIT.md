# Global Layout & Responsiveness Audit

Branch: `updates`
Status: **Partial.** Code-level audit and the filter/search toolbar fix are complete. Visual verification at the required resolutions and 100% zoom has **not** been done.

## Modules inspected (by code)

- Dashboard layout and shell: `frontend/src/app/(dashboard)/layout.tsx`, `components/sidebar.tsx`, `components/app-header.tsx`
- Filter and search toolbars: `customers`, `enquiries` (incl. follow-ups), `final-invoices`, `products`, `proforma-invoices`, `quotations`, `users`, `vendors`
- Standalone filter components: `deliveries/delivery-filters.tsx`, `deliveries/reports/report-filters.tsx`, `final-invoices/reports/report-filters.tsx`, `reports/_components/report-filters.tsx`
- Tables: every module that renders a `<table>` (53 files), checked for a scroll wrapper

## Findings

1. **Shell (sidebar, header, content column).** Sound. The sidebar is `sticky` on desktop and `h-screen`. The header is a fixed `h-16`. The content column uses `flex-1 min-w-0`, so it takes the remaining width. No change needed.
2. **Tables.** All tables are wrapped in an `overflow-x-auto` or `overflow-auto` container, so wide tables scroll inside their own box rather than the whole page. The reports table and the permission matrix were both checked and are wrapped.
3. **Filter / search toolbars.** The main problem from the screenshot (controls breaking onto separate lines and buttons being pushed out of place). A shared `.filter-bar` system in `frontend/src/app/globals.css` addresses this. Nine toolbar components use it.
4. **Delivery filters.** `deliveries/delivery-filters.tsx` uses a fixed 6-column grid from the `md` breakpoint. At 1280 px wide with the sidebar open, the content area is roughly 940 px, so the six columns will be narrow. Not changed, because it needs a visual check first.
5. **Report filters.** The report filter components use `flex flex-wrap`, so they wrap rather than overflow. No change needed by code inspection.

## Files modified

- `frontend/src/app/globals.css` — `.filter-bar`, `.filter-range`, `.filter-actions` layout rules
- `frontend/src/app/(dashboard)/customers/customer-toolbar.tsx`
- `frontend/src/app/(dashboard)/customers/[id]/page.tsx`
- `frontend/src/app/(dashboard)/enquiries/enquiry-toolbar.tsx`
- `frontend/src/app/(dashboard)/enquiries/follow-ups/follow-up-filters.tsx`
- `frontend/src/app/(dashboard)/final-invoices/final-invoice-toolbar.tsx`
- `frontend/src/app/(dashboard)/products/product-toolbar.tsx`
- `frontend/src/app/(dashboard)/proforma-invoices/proforma-toolbar.tsx`
- `frontend/src/app/(dashboard)/quotations/quotation-toolbar.tsx`
- `frontend/src/app/(dashboard)/users/user-toolbar.tsx`
- `frontend/src/app/(dashboard)/vendors/vendor-toolbar.tsx`

## Resolutions actually tested

**None.** No browser session was run. The required resolutions (1280×720, 1366×768, 1440×900, 1536×864, 1600×900, 1920×1080) and 100% zoom have not been checked.

## Modules successfully verified

**None visually.** Checked by code reading only (see above).

## Build and test results

- `tsc --noEmit` (frontend): **passes**
- `npm run web:build`: **passes**
- `next lint`: **not runnable.** The project has no ESLint configuration, so `next lint` opens an interactive setup prompt. Lint needs to be configured before it can run in CI.

## Remaining issues

- Visual verification at all six resolutions and 100% zoom (needs a signed-in browser session against a running backend).
- Delivery filters: check the 6-column grid at 1280–1366 px wide and consider wrapping earlier.
- Confirm the toolbar fix on every module's real page (only the code paths were reviewed).
- Configure ESLint so `next lint` can run.
- Mobile and tablet layouts were not tested.
