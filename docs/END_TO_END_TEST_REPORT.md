# PicknPay End-to-End Browser Test Report

**Date:** 2026-12-04  
**Environment:** Local Next.js and Laravel preview servers  
**Frontend:** Next.js App Router, JavaScript/JSX  
**Backend:** Laravel API, PostgreSQL  
**Automated database:** `picknpay_verification_test`

## Overall readiness

**MOSTLY STABLE**

Core browser journeys for customer, merchant, service-provider, and administrator roles passed. The remaining items are environment/tooling observations and a few public-page implementation gaps, not confirmed broken core workflows.

## Browser-created test accounts

Disposable browser accounts were used for verification. Passwords are intentionally omitted from this report.

- Customer: `browser.customer.20261204@example.com`
- Shopper: `browser.shopper.20261204@example.com`
- Administrator: `browser.admin.20261204@example.com`
- Service provider: `browser.provider.20261204@example.com`

## Journey results

| Feature | Role | Status | Evidence |
|---|---|---|---|
| Public homepage | Visitor | PASS | Homepage rendered; desktop/mobile navigation and marketplace sections loaded. |
| Public navigation | Visitor | PASS | Public links rendered. `/delivery` now redirects safely to `/marketplace`. |
| Required-field validation | Visitor | PASS | Registration mismatch validation displayed clear inline and general errors. |
| Invalid password confirmation | Visitor | PASS | “Your passwords do not match” and “Please fix the errors marked above” appeared. |
| Customer registration | Visitor | PASS | Disposable customer account was created and redirected to `/dashboard`. |
| Duplicate registration | Visitor | PASS | Registration returned 422 and displayed “The email has already been taken.” |
| Customer login | Customer | PASS | Customer credentials reached `/dashboard`. |
| Protected-route redirect | Visitor | PASS | Direct `/dashboard` access redirected to `/login` while unauthenticated. |
| Logout | Customer | PASS | Logout returned the session to `/login`. |
| Merchant application | Customer | PASS | “Merchant application submitted” appeared through the application UI. |
| Merchant approval | Administrator | PASS | Pending merchant was approved through `/admin/business`. |
| Merchant dashboard and shop creation | Merchant | PASS | Merchant account displayed approved status, created a draft shop, and submitted it. |
| Shop approval | Administrator | PASS | Pending shop was approved through the business oversight UI. |
| Product creation and submission | Merchant | PASS | Draft product was created and submitted for approval. |
| Product approval | Administrator | PASS | Pending product was approved through the business oversight UI. |
| Product catalog visibility | Shopper | PASS | Approved “Browser QA Tea” appeared in `/products`. |
| Product detail | Shopper | PASS | Product details, price, stock, description, and Add to cart rendered. |
| Cart add and quantity | Shopper | PASS | Product was added at quantity 1, changed to quantity 2, and subtotal updated from KSh 250.00 to KSh 500.00. |
| Cart refresh persistence | Shopper | PASS | The cart item remained present after browser refresh. |
| Checkout | Shopper | PASS | Checkout created Order #1 and emptied the cart. |
| Order history | Shopper | PASS | Order #1 appeared with pending status and KSh 500.00 total. |
| Order detail and snapshot | Shopper | PASS | Detail showed Browser QA Tea, quantity 2, KSh 500.00, and pending status. |
| Merchant order confirmation | Merchant | PASS | Pending item changed to confirmed. |
| Merchant order completion | Merchant | PASS | Confirmed item changed to completed. |
| Service-provider application | Customer | PASS | “Service-provider application submitted” appeared. |
| Provider approval | Administrator | PASS | Pending provider was approved. |
| Service creation and submission | Service provider | PASS | Draft service was created and submitted for approval. |
| Service approval | Administrator | PASS | Pending service was approved. |
| Service catalog visibility | Shopper | PASS | Approved “Browser QA Home Cleaning” appeared in `/services`. |
| Customer suspension | Administrator | PASS | Browser Shopper changed from Active to Suspended. |
| Customer restoration | Administrator | PASS | Browser Shopper changed from Suspended back to Active. |
| Merchant logout control | Merchant | PASS | A visible Logout button was added to the merchant shell. |
| Provider logout control | Service provider | PASS | A visible Logout button was added to the provider shell. |
| Desktop/tablet/mobile overflow | Visitor | PASS | No horizontal document overflow was observed at tested browser widths. |

## Defects discovered and fixed

1. **Development migrations were pending**
   - Root cause: the development PostgreSQL database lacked the module migration tables.
   - Fix: applied only normal pending migrations, preserving existing data.

2. **Duplicate carousel React keys**
   - Root cause: carousel items could share href/name values.
   - Fix: changed the fragment key to include name, href, and index.

3. **Suspended merchants/providers kept privileged roles**
   - Root cause: suspension changed business status but did not downgrade the associated user role.
   - Fix: suspended accounts are assigned the customer role; restoration restores merchant/provider role.

4. **Customer order detail aborted its first StrictMode request**
   - Root cause: the effect did not distinguish expected abort cleanup from real request failures.
   - Fix: added abort guards in catch/finally.

5. **Merchant order list aborted its first StrictMode request**
   - Root cause: same effect cleanup issue.
   - Fix: added an abort guard in the error handler.

6. **Merchant/provider shells lacked logout**
   - Root cause: role shells rendered navigation without a logout action.
   - Fix: added logout actions that clear the session and route to login.

7. **Cart quantity updated on every keystroke**
   - Root cause: controlled input sent API updates from `onChange`.
   - Fix: changed the field to `defaultValue` and update on blur.

8. **Order detail omitted line-item snapshots**
   - Root cause: the page only rendered order header data.
   - Fix: rendered snapshot names, quantities, line totals, and item statuses.

9. **CORS fallback omitted common local origins**
   - Root cause: fallback CORS origin list only covered localhost port 3000.
   - Fix: added localhost and 127.0.0.1 origins for ports 3000 and 3001.

10. **Next 16 Cache Components configuration conflicted with authenticated layouts**
    - Root cause: Cache Components and partial prefetching were enabled on mostly dynamic client-guarded routes.
    - Fix: removed incompatible cache/partial-prefetch settings and invalid `instant` route exports.

11. **Carousel images lacked eager loading hints**
    - Root cause: large above-the-fold carousel assets were not marked eager.
    - Fix: set eager loading on carousel images.

12. **Public `/delivery` route was missing**
    - Root cause: navigation cards linked to an unimplemented route.
    - Fix: added `/delivery` as a safe redirect to `/marketplace`.

## Responsive and visual checks

- Homepage: PASS at desktop, tablet, and mobile widths.
- Mobile navigation: visible and accessible.
- Merchant and provider shells: usable at mobile width.
- Administrator tables: render without application exceptions.
- No confirmed horizontal document overflow at tested widths.

## Browser console/network observations

- Existing Next.js LCP warnings were addressed by eager-loading carousel images.
- React duplicate-key warning on the homepage was fixed.
- Failed API requests previously shown for `/api/marketplace/*` were caused by pending migrations and disappeared after additive migration.
- No confirmed application exception remains in the customer purchase or role approval flows.

## Automated verification

### Frontend

- `npm.cmd run lint`: PASS
- `npm.cmd run build`: PASS
- All 33 generated App Router routes completed successfully.

### Backend

- PHP syntax checks: PASS
- `php artisan route:list --except-vendor`: PASS, 83 routes registered
- Laravel test suite: PASS, 77 tests, 316 assertions
- Tests were run against `picknpay_verification_test`.
- No destructive migration, reset, refresh, wipe, rollback, or production operation was used.

### Repository

- `git diff --check`: PASS
- Existing dirty work was preserved.

## Remaining items

- `Orders`, `Reviews`, `Reports`, and `Settings` are explicitly marked “Soon” in the administrator sidebar.
- `/delivery` redirects to `/marketplace`; no dedicated delivery management workflow is implemented.
- The browser could not fully test every public image or every negative authorization combination in separate simultaneous sessions because browser interaction was done with the available integrated browser and server sessions.

## Overall status

**Mostly stable:** core implementation, role workflows, checkout, order snapshots, administrator actions, and responsive public rendering pass. The sidebar “Soon” features and dedicated delivery implementation are not claimed as passing.

## Module 10 stabilisation and visual-system update

### Implemented

- Added a reusable persistent theme provider for dark and light modes.
- Added an accessible theme switch and local-storage persistence.
- Added a pre-hydration theme script with hydration suppression.
- Added a global CSS background with a stationary square grid and dot matrix.
- Added separate light and dark colour token sets.
- Added restrained moving iridescent focal illumination.
- Added `prefers-reduced-motion` handling for global and existing animations.
- Added theme-aware switches to public, customer, administrator, merchant, and service-provider navigation.
- Replaced the customer dashboard hero and major marketplace surfaces with theme-aware glass/iridescent tokens.
- Replaced major marketplace-listing, help, privacy, and terms surface colours with theme-aware tokens.
- Added global expired-session handling for Sanctum `401` API responses.

### Browser verification

- Homepage loaded in dark mode and no hydration mismatch was reported after reload.
- Theme switch changed `data-theme`, saved `picknpay_theme`, and persisted after browser reload.
- Desktop/tablet/mobile viewport probes showed no document horizontal overflow.
- Reduced-motion rules remain present in global CSS.
- The `/delivery` route remains a safe marketplace redirect.

### Known limitation

- Some deeply nested role or legacy pages still contain isolated hardcoded surface colours. The global token system and primary shared/customer surfaces are theme-aware; a future visual pass can progressively remove remaining literal page palettes.

## Module 11 homepage restoration and QA update

### Initial findings

- The homepage composition imports and renders WelcomeAnnouncement, Navbar, MarketplaceTicker, Hero/HeroCarousel, MarketplaceColumns, AboutPnp, HowItWorks, FinalCTA, and the global Footer.
- A live browser audit found no missing component in the DOM. The reported disappearance was caused primarily by surface visibility and theme-inconsistent styling, not by deleted imports.
- The Marketplace, About, How It Works, Final CTA, and Footer sections all returned `display: block` and `opacity: 1` in dark mode.

### Corrections

- Removed the public Navbar theme-button duplicate while preserving the fixed global theme switch.
- Converted WelcomeAnnouncement from a hardcoded dark banner to theme-aware surface tokens.
- Converted MarketplaceTicker edge fades to theme-aware surface tokens.
- Made AboutPnp and HowItWorks translucent instead of fully opaque.
- Made the Footer translucent and theme-aware.
- Changed the How It Works step indicators to theme-aware brand tokens.
- Preserved the stationary grid/dot background and animated iridescent focal layers.

### Browser evidence

- Homepage light/dark theme switch changed `data-theme` and remained persistent after refresh.
- Live checks found `#marketplace`, `#about`, `#how-it-works`, Final CTA, and Footer present and visible.
- Invalid login remained on login; direct unauthenticated `/dashboard` and `/cart` redirects both returned `/login`.
- Valid shopper credentials reached `/dashboard`.
- Logout reached `/login`.
- Homepage document height and no horizontal overflow were observed in viewport probes.

### Remaining known issues

- The application has isolated legacy hardcoded colours outside the homepage and shared surfaces.
- The administrator sidebar continues to mark Orders, Reviews, Reports, and Settings as “Soon”.
- Browser evidence for simultaneous separate merchant/provider/administrator accounts is inherited from the completed end-to-end run; it should be rerun after future role changes.

## Module 11.1 customer dashboard restoration and full visual audit

### Initial route inventory

- Public: `/`, `/login`, `/signup`, `/products`, `/shops`, `/services`, `/help`, `/privacy`, `/terms`, `/delivery`, `/marketplace`, `/marketplace/merchants`, `/marketplace/services`
- Customer: `/dashboard`, `/budget`, `/business-applications`, `/cart`, `/orders`, `/orders/[id]`, `/products/[id]`, `/shops/[id]`, `/services/[id]`, `/profile`, `/notifications`, `/settings`
- Merchant: `/merchant/dashboard`, `/merchant/orders`, `/merchant/shops/[id]`
- Service provider: `/service-provider/dashboard`
- Administrator: `/admin/dashboard`, `/admin/customers`, `/admin/business`

### Customer dashboard diagnosis

The original customer dashboard issue was not an authentication failure and not a missing DOM shell. The active dashboard page used a simplified live-catalog implementation and did not import the established dashboard components or mock data. This left the restored premium dashboard structure absent even though the route guard and header/footer rendered.

### Customer dashboard fixes

- Restored `CustomerHeader` with the authenticated user's name.
- Restored the five-slide `HeroCarousel` using the existing dashboard slide data.
- Verified exactly three image/text cards per dashboard slide.
- Restored `MarketplaceDiscovery` for merchant and service categories.
- Added two independent live-data recommendation columns: budget-wise product/service picks and nearby shop recommendations.
- Restored `ReviewsCommunity`.
- Retained the three live listing sections for approved shops, products and services.
- Removed dashboard carousel links that used nonexistent mock product, shop and service IDs.
- Removed stale local-storage overwrite behavior from `CustomerHeader`.

### Actual browser evidence

- Logged-in customer dashboard rendered at `/dashboard`.
- `Welcome, Browser Shopper` replaced the previous default “Ryt” value.
- Dashboard footer and header remained visible.
- The carousel reached 05/05 and every slide exposed three items.
- Marketplace discovery, budget picks, nearby recommendations, reviews/community and live listing sections returned visible `<section>` elements with `display: block` and `opacity: 1`.
- The live services section displayed the approved Browser QA Home Cleaning card where catalog data existed.
- Dark/light switching persisted across reload.
- `/dashboard` and `/cart` redirected to `/login` when unauthenticated.
- Public `/`, `/login`, `/signup`, `/products`, `/shops`, `/help`, `/privacy`, `/terms` routes loaded without confirmed horizontal overflow in browser probes.
- Protected `/services` redirected to `/login` when no authenticated session was available.

### Styling audit result

The primary shared surfaces, customer dashboard, public homepage, login, registration, marketplace listings, help, privacy and terms now use the global theme tokens or translucent surfaces. Isolated legacy hardcoded colors may remain in deeply nested role-specific components and are recorded as outstanding.

### Automated verification

- Frontend lint: PASS.
- Frontend production build: PASS, 33 App Router routes.
- Laravel tests: PASS, 77 tests and 316 assertions.
- Laravel route list: PASS, 83 routes.
- `git diff --check`: PASS.

### Remaining Module 11.1 items

- Nearby shop recommendations may remain empty until an approved shop fixture is available in the development database.
- Reviews/community content is established presentation data, not a backend review/community integration, because no review API exists.
- Administrator Orders, Reviews, Reports and Settings remain marked as unavailable.
- Full multi-role browser retesting after future role changes remains inherited from the previous Module 11 evidence rather than a fresh simultaneous-session rerun.
