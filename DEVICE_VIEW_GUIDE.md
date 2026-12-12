# Device view separation

## Source locations
- `frontend/mobile-view/`: mobile storefront HTML, CSS, standalone device scripts, and editable presentation fragments in `source/`.
- `frontend/desktop-view/`: equivalent desktop sources.
- `frontend/assets/js/app.js` and `pages.js`: shared engine and legacy fallback. Build replaces presentation regions with the appropriate view fragments; edit common business logic here, not in generated JS.
- `frontend/assets/`, `plugins/`: shared data, images, fonts, authentication, admin and Supabase integration. Shared root HTML includes auth, admin and utilities.
- `backend/mobile-view/`, `backend/desktop-view/`: read-only per-device banner settings diagnostics. Existing SQL, Edge Functions, permissions and credentials remain unchanged. No new Supabase tables are needed for this separation.

## Build and deployment
`npm ci` then `npm run build`. Deploy `dist/` as before. Do not deploy the source ZIP directly. `npm run dev` supports generated device engines via the local server.

Existing storefront URLs select the view based on the 700px breakpoint; the device document restores the canonical page URL and retains query/hash. Existing CSS breakpoints remain in each isolated CSS copy to preserve behavior. On resizing across the breakpoint, the current document retains its original responsive behavior; the next navigation or refresh selects the new view.

## Editing rules
Mobile-only edits: change the mobile HTML/CSS or corresponding `.inc` file. Desktop-only: change desktop equivalents. `source/*.inc` are JS fragments combined by the build, not standalone scripts. Shared login/OTP/cart storage/payment/order logic stays in the original engine and backend. Some UI handlers call shared business methods; do not duplicate security or payment checks. Root HTML pages are fallback entry documents, not the device design sources. If changing shared page structure or a shared UI interface, test both views. No automatic sync from legacy presentation regions into the isolated fragments.

## SQL
Existing `backend/supabase/migrations/` remains the only migration sequence. Do not re-run existing migrations just to separate views. Optional `check-banner-settings.sql` files are SELECT-only. No database credentials or policies have been changed.
