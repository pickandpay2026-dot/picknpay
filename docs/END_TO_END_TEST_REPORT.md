# PicknPay End-to-End Browser Test Report

**Date:** 2026-12-04  
**Environment:** Local Next.js and Laravel preview servers  
**Frontend:** Next.js App Router, JavaScript/JSX  
**Backend:** Laravel API, PostgreSQL  
**Automated database:** `picknpay_verification_test`

> This report is historical browser evidence only. The current 15 December payment, booking, cancellation, rider preference, and PWA workflows were verified in Phase 16; use [PHASE_16_ACCEPTANCE_REPORT.md](PHASE_16_ACCEPTANCE_REPORT.md) and [FINAL_TESTING_RECORD.md](FINAL_TESTING_RECORD.md) for current results. This historical report is not evidence of live payments or production readiness.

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

## Module 12 marketplace discovery and browsing

**Date:** 2026-12-04

### Baseline

- Frontend lint: PASS.
- Frontend production build: PASS, 33 App Router routes.
- Laravel tests: PASS, 77 tests and 316 assertions.
- `git diff --check`: PASS.

Laravel Boost was also installed as required by the backend repository guidelines before application changes. This added the Boost development dependency and generated backend agent guidance/configuration files.

### Implemented

- Confirmed the API contract and database fields:
  - Product and service prices use `price_cents` in the existing migrations and Eloquent models.
  - Shops do not expose a price range.
- Fixed undefined category breadcrumb references in merchant and service category pages.
- Updated the shared live `CategoryListing` component:
  - Search and category controls preserve existing behavior.
  - Product and service listings now expose minimum and maximum KSh inputs.
  - Inputs convert KSh values to the API's `price_cents` contract.
  - Negative prices and minimum-greater-than-maximum values are rejected in the UI.
  - Clear resets search, category, price, sort, direction and page state.
  - Sort direction is now selectable.
  - Pagination is rendered below the listing grid instead of inside a card header.
- Added validated public API price bounds:
  - `min_price_cents`
  - `max_price_cents`
- Added invalid-range validation that rejects `min_price_cents > max_price_cents`.
- Added a focused public-catalog test covering search, category, sorting, pagination, product/service price ranges and invalid bounds.

### API behavior

The existing public endpoints remain unchanged apart from supported query parameters:

- `/api/marketplace/products`
- `/api/marketplace/services`

Both now accept `min_price_cents` and `max_price_cents`. Both require integer values from zero upward and return Laravel 422 validation when negative or invalid. The controller also rejects a valid pair whose minimum is greater than its maximum.

The existing approved/available filtering remains intact.

### Browser results

PASS:

- Disposable live customer registration completed through the production Next.js signup form and redirected to `/dashboard`.
- Live customer login completed and reached the authenticated customer shell.
- `/dashboard` loaded live approved catalog sections.
- `/marketplace` landing cards navigated to shops, products and services.
- `/products` loaded live approved product data.
- `/shops` loaded live approved shop data.
- `/services` loaded live approved service data.
- Product search, category, sort, direction, clear and empty-result states rendered correctly.
- Product valid price-range filtering reduced the live catalog to the matching approved item.
- Product invalid-range filtering displayed `Minimum price must not exceed maximum price.` and did not submit.
- Empty search displayed `No approved listings found.` and `Try another search or category.`
- Shop detail displayed the approved shop and its live available products.
- Product detail displayed live name, price, stock, seller and description.
- Add to cart displayed `Added to cart.`
- Service detail displayed live provider, price and duration.
- Merchant and service category routes rendered their actual category titles and no undefined breadcrumb values:
  - `/marketplace/merchants/groceries`
  - `/marketplace/services/cleaning`
- Light and dark themes rendered correctly.
- Customer header, navigation drawer, cards, detail surfaces and footer remained visually aligned.
- Mobile-width and tablet-width browser probes found no horizontal document overflow.

NOT PASS / NOT CONFIRMED:

- Browser pagination could not be exercised with more than one page of live records because the current development database has only one approved product, one approved shop and two approved services. Backend pagination was executed and passed in the Laravel test suite.
- A live API-error-state journey was not forced in-browser. Loading and empty states passed; API validation and catalog error handling passed through automated HTTP checks.

### Visual and responsive evidence

- Desktop product detail in dark theme: PASS.
- Desktop/light product listing: PASS.
- Mobile-width product listing in dark theme: PASS.
- Tablet-width product listing: PASS.
- Mobile customer navigation drawer: PASS, with no horizontal overflow.
- Card alignment and filter controls remained usable at the tested widths.
- Sidebar/header positioning remained stable and the drawer opened and closed within the customer shell.

### Final automated verification

- Frontend lint: PASS.
- Frontend production build: PASS, 33 App Router routes.
- Laravel test suite: PASS, 78 tests and 335 assertions.
- Focused public-catalog test: PASS, 19 assertions.
- `git diff --check`: PASS.
- Git status confirms the implementation and Laravel Boost setup changes; no unrelated reset or destructive database operation was used.

### Remaining defects and verification notes

- Pagination is not browser-exercisable with the current live catalog volume, but the API pagination contract is tested.
- The live catalog can remain sparse until merchants/providers add and receive approval for more records.
- A dedicated delivery workflow remains outside the scope of Module 12.
- Reviews/community remain presentation data because there is no review/community API.

## Module 13 checkout, order management and fulfilment

**Date:** 2026-12-04

### Baseline

- Frontend lint: PASS.
- Frontend production build: PASS, 33 App Router routes.
- Laravel tests: PASS, 78 tests and 335 assertions.
- `git diff --check`: PASS.

The relevant existing cart, checkout, order, merchant-order and test files were audited before implementation. No database reset or data deletion was used.

### Database changes

- Added an additive migration: `2026_12_04_200912_add_delivery_details_to_orders_table.php`.
- Added nullable columns to `orders`:
  - `delivery_name`
  - `delivery_phone`
  - `delivery_address`
  - `delivery_city`
  - `delivery_notes`
- The columns are nullable to preserve existing orders created before delivery details were introduced.
- The migration was applied to both the development database and the verification test database.

Existing order and order-item snapshot fields remain unchanged. Historical product names, unit prices and line totals remain stable.

### Checkout implementation

- Cart quantity updates validate integer quantities and stock on the backend.
- Checkout requires and validates recipient name, phone, address and city.
- Delivery notes are optional and capped at 1000 characters.
- Frontend and backend both calculate display totals from backend data; the backend remains authoritative.
- Checkout uses a database transaction, locks cart items/products, verifies availability and stock, creates historical item snapshots, decrements stock and clears the cart.
- A second checkout attempt after the cart is cleared is rejected because the cart is empty.
- Frontend checkout now uses a two-step review: delivery form followed by delivery summary and final placement.
- Product line subtotals are displayed in the cart.

### Order lifecycle

Existing lifecycle statuses are preserved:

- `pending`
- `confirmed`
- `completed`
- `cancelled`

Valid item transitions:

- `pending -> confirmed`
- `pending -> cancelled`
- `confirmed -> completed`
- `confirmed -> cancelled`

Invalid transitions return HTTP 422. Customers cannot update merchant-only item statuses. Merchants cannot update order items belonging to another merchant.

Customer cancellation:

- Available for `pending` and `confirmed` orders.
- Rejected for `completed` and already-cancelled orders.
- Restores stock for eligible order items.
- Changes eligible item statuses to `cancelled`.
- Changes the order status to `cancelled`.

Merchant cancellation:

- Restores stock for `pending` or `confirmed` items.
- Updates the order status through the existing aggregate status refresh.

No payment gateway is configured or introduced. Checkout does not claim payment success and no raw payment data is stored.

### API changes

- Added `POST /api/orders/{order}/cancel`.
- Updated `POST /api/cart/checkout` to require delivery fields.
- Existing cart, customer-order and merchant-order endpoints remain in place.
- Merchant order detail responses now include delivery fields and merchant-owned item data.

### Automated verification

- Frontend lint: PASS.
- Frontend production build: PASS, 33 App Router routes.
- Laravel Pint: PASS.
- Laravel test suite: PASS, 82 tests and 363 assertions.
- Focused cart/order suite: PASS, 10 tests and 54 assertions.
- `git diff --check`: PASS.

Focused coverage includes:

- Successful authoritative checkout and historical snapshots.
- Checkout stock and cart rollback.
- Required and valid delivery details.
- Duplicate/empty second checkout rejection.
- Customer order ownership.
- Merchant item ownership.
- Customer cancellation and stock restoration.
- Merchant cancellation and stock restoration.
- Invalid status transitions.
- Completed-order cancellation rejection.

### Browser journeys

PASS:

- Live customer login and marketplace navigation.
- Live product open and add-to-cart.
- Cart quantity, line subtotal and empty-cart rendering.
- Delivery form validation and two-step order review.
- Successful live checkout with order confirmation.
- Order history and order detail rendering.
- Delivery details persisted and visible in order details.
- Customer cancellation of a pending order.
- Customer view after stock restoration and cancelled status.
- Live merchant login using the prepared disposable merchant fixture.
- Merchant incoming order detection.
- Merchant delivery-detail expansion.
- Merchant confirm transition.
- Merchant complete transition.
- Customer confirmation of completed status after merchant fulfilment.

### Visual and responsive QA

PASS:

- Cart review and order detail surfaces in the customer layout.
- Merchant order cards and delivery-detail expansion.
- Dark and light order-detail presentation.
- Narrow mobile-style order detail card wrapping.
- Tablet-style order detail grid alignment.
- No horizontal document overflow was observed in the tested order-detail viewport probes.
- Customer and merchant headers remained aligned and usable.

The integrated browser constrained exact viewport resizing, so the final measurements were 585px and 1152px CSS viewport results rather than exact 390px and 768px values.

### Remaining limitations

- Live browser cross-merchant and unauthorized access journeys were covered by existing/focused backend tests but were not tested through two simultaneous browser sessions.
- Live browser unavailable-stock and changed-price checkout failures were covered by backend tests, but one browser case was not forced against changing live inventory.
- Live payment processing remains outside scope because no payment gateway integration is configured.
- A dedicated delivery-tracking workflow is not implemented.
- Personal manual verification is still recommended for real-world checkout copy, phone/address requirements and fulfilment staff workflows.

## Module 14 M-PESA Daraja payment integration

**Date:** 2026-12-04

### Implementation status

PASS:
- Additive `payments` persistence was implemented for order/user, amount, currency, phone, lifecycle, provider identifiers, receipt/result fields and idempotency.
- The customer initiation, reconciliation and history API flows were implemented and retain Sanctum/role ownership checks.
- Daraja credentials remain environment-only and no actual credentials or secrets were added to source control.
- The provider service rejects non-sandbox/non-local endpoints and limits network use to the Safaricom sandbox or the explicitly local testing environment.
- STK responses with missing provider identifiers fail safely and are not marked successful.
- Callback payloads are notification-only; callbacks no longer transition payments to successful or terminal states.
- Successful reconciliation requires a successful STK Query response with matching MerchantRequestID and CheckoutRequestID.
- Cancellation is blocked for pending/processing/successful payment states for both customer and merchant cancellation actions.
- The customer payment UI blocks retry when no provider checkout reference exists and exposes manual reconciliation for processing attempts.
- Mobile logout text was replaced with an icon-only logout control below the `sm` breakpoint after a real 375px overflow check.

BLOCKED / UNTESTED:
- Live Safaricom sandbox or production STK Push was not executed because no verified Daraja credentials were available.
- Official callback signature/authentication semantics could not be verified from the public portal. Accordingly, callbacks are deliberately not treated as payment proof.
- No live-money, production endpoint or live M-PESA prompt was used.
- Provider receipt metadata from callback is not trusted or copied by the callback handler; it is only available if a later provider contract supplies a verified reconciliation field.

### Automated verification

- Focused payment/cart/order suite: PASS, 29 tests and 155 assertions.
- Full Laravel suite: PASS, 101 tests and 464 assertions.
- Frontend ESLint: PASS.
- Frontend production build: PASS, 33 App Router routes.
- Changed-file Pint formatting check: PASS.
- `git diff --check`: PASS.

Coverage added or confirmed:
- Customer order ownership and payment ownership.
- Invalid phone and non-whole-KSh amounts.
- Provider authentication failure and provider rejection.
- Duplicate initiation and active-attempt reuse.
- Unknown STK-initiation result and no duplicate provider call.
- Callback replay, malformed/unknown callback and callback amount mismatch cannot mark success.
- Reconciliation identifier mismatch and successful matching-query status.
- Customer/merchant cancellation while payment is pending or processing.
- Last-stock unit checkout oversell protection.
- Existing checkout snapshot, stock-restoration and invalid-transition behaviour.

### Live browser journey

PASS:
- Registered a disposable local customer account with live Laravel/Next.js servers.
- Loaded the live product catalog and opened the live coffee product detail.
- Added the live product to the cart and created Order #4 using the live backend.
- Loaded order detail and confirmed pending status, delivery details, item snapshot and KSh 450.00 total.
- Cancelled the live pending order and observed cancelled order/item status.
- Verified stock restoration through the backend-visible journey.
- Switched order detail between dark and light themes.
- Measured exact browser constraints of 375x812, 390x844, 768x1024, 1024x768 and 1440x900 CSS viewport requests. The Playwright browser reports proportional inner dimensions when a target width is below its enforced browser minimum; the last measured actual widths were 375, 390, 768, 1025 and 1440px.
- Verified no document horizontal overflow after the mobile logout fix in both themes.
- Inspected the customer order page screenshots in desktop and mobile widths and in dark/light themes.

UNTESTED/NOT CLAIMED:
- Simulated/local Daraja STK initiation was not claimed as an actual customer M-PESA journey because the mock responder was not required to be started for this browser pass.
- No second independent browser session was used for live merchant payment-status verification.
- Exact customer/merchant callback race timing was covered by transaction-focused backend tests rather than a live concurrent browser race.

### Remaining risks

- The callback endpoint should remain a notification-only endpoint until provider callback verification is proven by an official signed-authentication mechanism or an allowlisted provider identity mechanism.
- A timeout command and five-minute scheduler now mark stale unresolved attempts as timed out; provider callback authentication remains unresolved.
- Cancellation of an order with a timed-out/failed payment is permitted; successful/active payment remains protected.
- Payment callbacks can still create notifications for unknown or replayed attempts. Unknown attempts return 404, and replayed known attempts remain notification-only.
- Safaricom official query responses may vary by portal product/version. The implementation currently fails closed unless the response is successful, numeric and matches both provider identifiers.

### Personal verification required

- Supply sandbox Daraja credentials before any real sandbox test.
- Verify the public callback URL is reachable over HTTPS and add official provider callback allowlisting/signature verification when available.
- Confirm the MPESA phone format and expected short-code/amount contract for the account.
- Perform an actual sandbox STK prompt and reconciliation in a safe test order.
- Review refund/manual-resolution operations for a successful payment followed by cancellation or fulfilment changes.

## Module 14 continuation improvements

**Date:** 2026-12-05

### Implementation status

PASS:
- Unknown STK initiation responses now return to `pending`; a later customer retry can submit one new STK request instead of remaining permanently blocked.
- New provider calls and retry calls enter `processing` before the HTTP request, preventing a concurrent retry from issuing a duplicate push while the provider call is in flight.
- Provider rejection remains `failed`; unknown transport and incomplete responses return to `pending` for later retry.
- Added `payments:expire-stale`, marking unresolved `pending` or `processing` attempts as `timed_out` after 30 minutes.
- Scheduled `payments:expire-stale` every five minutes.
- Existing cancellation and reconciliation protections remain unchanged.

BLOCKED / UNTESTED:
- Real Daraja transport and provider callbacks remain blocked without sandbox credentials and official callback verification.
- Concurrent HTTP initiation was covered through database-state/idempotency logic and not through a live simultaneous browser race.

### Automated verification

- Full Laravel suite: PASS, 103 tests and 485 assertions.
- Focused payment/cart/order suite: PASS, 31 tests and 176 assertions.
- PHP syntax: PASS for changed payment, command and scheduling files.
- Scheduler registration: PASS, `payments:expire-stale` runs every five minutes.
- `git diff --check`: PASS.

Coverage added:
- An unknown initiation result can be retried with no duplicate payment row.
- A retry changes the stale attempt to `processing` and sends a second provider request.
- Only unresolved payment attempts older than 30 minutes become `timed_out`.
- Recent unresolved attempts remain unchanged.
- The existing successful reconciliation, cancelled-order, duplicate stock-restoration and active-cancellation tests remain passing.

## Daraja sandbox setup preflight

**Date:** 2026-12-05

PASS:
- Added `php artisan daraja:check-config`.
- The command reports missing configuration names only and never prints credential values.
- It validates sandbox environment, credential presence, callback URL safety and the Safaricom sandbox host.
- Local HTTP callback URLs are allowed only in local/testing environments.
- Added mocked feature coverage for complete and incomplete configuration.

ACTUAL RESULT:
- `php artisan daraja:check-config` executed.
- It failed closed because `DARAJA_CONSUMER_KEY`, `DARAJA_CONSUMER_SECRET`, `DARAJA_SHORTCODE`, `DARAJA_PASSKEY` and `DARAJA_CALLBACK_URL` are absent or empty.
- No OAuth request or STK Push was attempted.
- Public Daraja portal content was checked, but authenticated API documentation was not publicly exposed; callback authentication remains blocked pending official account documentation or credentials.

NOT CLAIMED:
- Live OAuth authentication.
- Real sandbox STK Push.
- Real callback delivery.
- Provider callback signature or source authentication.

## Neo-Royal visual foundation and rider module foundation

**Date:** 2026-12-05

### Visual implementation

PASS:
- Added the Neo-Royal Midnight Plum, Imperial Purple, Royal Violet, Electric Violet, Lavender, Ice Cyan and Pearl color tokens.
- Added Space Grotesk, Orbitron and IBM Plex Mono through Next.js font loading.
- Preserved the existing single mounted global background and avoided duplicate background components.
- Added a restrained reusable `neo-royal-panel` retro frame and applied it to catalog filter/heading surfaces.
- Product and authentication behavior was not replaced.
- Dark and light themes both loaded the existing shared background.
- Browser verification found no horizontal document overflow at the tested 375px, 390px, 768px, 1025px and 1440px inner widths.

### Rider foundation implementation

PASS:
- Added additive `riders` table migration.
- Added `Rider` model constants and user relationship.
- Added `User::rider()` and `User::isDeliveryRider()`.
- Preserved the existing `delivery_rider` role.
- Database constraints protect rider status and availability values.
- Migration was applied to development and verification PostgreSQL databases without reset or data deletion.

Coverage:
- Pending rider profile creation.
- Rider profile defaults to pending/offline.
- Creating a rider does not change the customer role.
- Invalid status and availability values are rejected by the database.

Automated verification:
- Rider foundation tests: PASS, 3 tests and 6 assertions.
- Full Laravel suite: PASS, 107 tests and 494 assertions.
- Frontend lint: PASS.
- Frontend production build: PASS, 33 routes.
- PHP syntax: PASS for rider foundation files.
- Changed-file Pint: PASS.
- `git diff --check`: PASS.

NOT CLAIMED:
- Rider application endpoints.
- Administrator approval/rejection.
- Rider dashboard or frontend routes.
- Delivery assignment or proof of delivery.
- M-PESA live verification.

## Continuation state review

**Date:** 2026-12-12

This entry records a source and repository review only. It does not replace or extend the historical test results above.

### Repository state

- The checked-out branch is `main`, aligned with `origin/main` at `361f2bd` (`module3`).
- There is no root `AGENTS.md`. The web and API directories contain their own instructions.
- The working tree contains extensive uncommitted changes across the API, frontend, and this report. They were preserved during this review.
- The latest committed revision predates the current working-tree rider application, administrator rider management, rider dashboard, and availability changes. Those features are present in source, but this review did not execute their tests.

### Module 15 source status

Source inspection confirms implementations for rider applications, administrator listing/review and status transitions, and an approved rider dashboard with availability updates. Feature tests for these flows are present. Delivery assignment, order fulfilment by riders, customer tracking, and proof of delivery are not present in the inspected rider routes and remain future work.

**Status: IMPLEMENTED BUT NOT FULLY VERIFIED.** This is a source-based status, not a claim that the uncommitted changes pass tests or work in a browser.

### Page visibility and verification gap

The active business applications page has a working-tree style change from `border-white/[0.08]` to `border-white/8`. The source diff alone does not establish a visibility repair, and no browser evidence for this page or the current rider pages was found in the available report. The prior December 5 browser checks cover the visual foundation and rider database foundation only.

The report's lint, build, and backend test results are historical results from December 5, before the current uncommitted changes. No fresh lint, build, backend suite, or browser run was performed for this continuation review. Current frontend visibility and Module 15 behavior therefore remain unverified.

### Delivery Operations and Order Assignment readiness

**Not ready to start implementation on verified evidence.** The rider onboarding and administrative foundation is present in source, but the current uncommitted Module 15 changes first need focused API/frontend verification and browser checks. The delivery assignment workflow also needs a defined order state transition and authorization contract before implementation. No Module 16 code was started in this review.

### Recommended next action

Verify the existing Module 15 rider application, administrator approval/rejection, and rider availability flows with focused backend tests and browser journeys, including visibility of the active business applications page. Record actual results before beginning delivery assignment design and implementation.

## Module 15 final verification gate

**Date:** 2026-12-12

### Automated verification on the current working tree

- `php artisan test --compact tests/Feature/RiderFoundationTest.php tests/Feature/RiderApplicationTest.php tests/Feature/AdminRiderTest.php` — PASS, 35 tests and 114 assertions, exit code 0.
- `php artisan test --compact` — PASS, 139 tests and 607 assertions, exit code 0. This includes authentication, authorization, registration, role-management, business, cart/order, payment, and rider coverage.
- `npm.cmd run lint` — PASS, exit code 0.
- `npm.cmd run build` — PASS, exit code 0; Next.js generated 36 routes, including the customer, admin, and rider pages.

The focused tests cover application submission and ownership, administrator access, approval and role activation, rejection, suspension/restoration, rider dashboard access, availability persistence, invalid transitions, and status history. Authorization tests confirm guests/customers are denied administrator rider management, and customers are denied rider dashboard operations. Suspension changes the rider role back to customer and forces availability offline; restoration reactivates the rider role while keeping availability offline. These are automated API results, not browser results.

### Browser and HTTP verification

- Browser verification: **NOT COMPLETED**. Installed headless Edge and Chrome both terminated with a fatal GPU process error before returning page DOM. No Playwright or Puppeteer runtime is installed in the frontend dependencies.
- The local Next.js and Laravel servers were started for the check. The HTTP route probe stalled without returning results and was interrupted; it is not counted as a pass.
- No page-by-page evidence is available for direct access, role-specific UI, navigation, refresh persistence, loading/empty/error states, browser console errors, or failed browser API requests across the nine requested pages.

### Acceptance decision

**Module 15: IMPLEMENTED BUT NOT FULLY VERIFIED.** Current automated backend checks and frontend lint/build pass. Required browser verification did not complete, so the Module 15 acceptance gate remains open. No confirmed code defect was found in the checks that completed, and no code or test files were changed during this verification.

**Module 16: NOT READY.** Do not begin delivery operations or order assignment until the missing browser evidence is completed and the Module 15 acceptance gate is closed.

## Module 16 delivery operations verification (2026-12-13)

This update supersedes the earlier “Module 16 not ready/not started” statements above. The earlier entries remain as historical state; the current status is below.

### Environment diagnosis and recovery

- Installed Chrome 158.0.8127.108 and Edge 158.0.4370.61 both failed headless launch with fatal GPU-process errors, including when GPU was disabled.
- Playwright 1.66.0 was available in the local npm cache with its matching Chromium 160.0.8195.19 browser files. Chromium successfully launched with `--disable-gpu`, ANGLE SwiftShader, and Vulkan disabled. No project dependency or browser-installation configuration was changed.
- Laravel on `127.0.0.1:8000` and Next.js on `127.0.0.1:3000` responded. Bounded probes returned frontend `/admin/riders` 200, protected API `/api/rider/dashboard` 401 when unauthenticated, and public catalog API 200. The earlier unbounded probe had stalled because the servers were not running. After the production build, the already-running Next server referenced stale chunk names and returned 404 for frontend assets; restarting `next start` from the new build resolved the stale-manifest failure.
- A raw route/API-only browser pass is not considered rendering evidence. Pages were navigated in Chromium and checked for their actual visible content after the authenticated user and page requests completed.

### Actual tests and build results

- `php artisan test tests/Feature/DeliveryWorkflowTest.php` — PASS after the regression assertion, 10 tests, 73 assertions, exit 0 (6.9 seconds).
- `php artisan test` — PASS after the tracking assertion update, 149 tests, 680 assertions, exit 0 (79.8 seconds). The earlier pre-update run was 149 tests and 679 assertions.
- `npm.cmd run lint` — PASS, exit 0.
- `npm.cmd run build` — PASS, exit 0, Next.js generated 37 routes, including `/admin/deliveries`.
- `php artisan migrate:status --env=testing` — PASS; the delivery migrations were already present in the test database.
- `php artisan migrate --no-interaction` — PASS; only the two pending additive delivery migrations ran against the local development database. No reset or destructive operation was used.
- Selected changed/new PHP files passed Laravel Pint. The final focused rerun and `git diff --check` result are recorded in the testing record/current repository status below.

### Browser pages and delivery workflow

Disposable local test accounts and data were created under the user's authorization and removed after browser testing; the cleanup query confirmed zero matching accounts remained.

Observed pages rendered under their intended roles: customer dashboard, profile, cart, orders; merchant dashboard and orders; administrator dashboard, rider management, and delivery management; rider dashboard. Direct navigation and refresh were exercised. Browser console errors were absent during the successful runs. Some navigation checks initially interrupted in-flight route prefetch/API calls; later checks waited for the user API response and page state. Empty/error states and every role boundary were not exhaustively browser-tested.

The completed browser workflow performed customer registration, cart addition and checkout, merchant confirmation and completion, administrator rider assignment through the delivery page, rider accept/collection/progress/delivery actions through the rider dashboard, and administrator delivery history review. Customer order tracking API and administrator history both showed the completed state; the order history contained five events. After the fix, a direct browser visit to `/orders/12` rendered “Delivered” and the five status-history entries with no page or console errors.

The order was made eligible using a local `successful` payment record explicitly labeled as simulated. No real M-PESA payment or Daraja provider call was made. The rider was seeded as an approved disposable account, so the browser E2E does not prove application submission or administrator approval in Module 15.

### Confirmed defect and repair

- **Root cause:** customer order API history objects expose `status`; the frontend order-detail page read `event.to_status` and called `replaceAll`, causing a TypeError and Next's “This page couldn’t load” boundary.
- **Affected file:** `picknpay-web/src/app/(customer)/orders/[id]/page.js`.
- **Correction:** use the API's `status` field, with a stable fallback key for history rows that do not include an `id`.
- **Regression assertion:** delivery feature coverage asserts the customer history `status` and explicitly asserts the absent `to_status` property so the frontend/API contract is clear.
- **Authorization:** the customer-approved fix did not alter API contracts, role rules, order/payment logic, or delivery transitions.

### Current acceptance

Module 15 remains **IMPLEMENTED BUT NOT FULLY VERIFIED**. The required rider application submission, administrator approval/rejection, and approved-rider login journey was not completed in browser.

Module 16 remains **IMPLEMENTED BUT NOT FULLY VERIFIED**. The main delivery sequence and fixed order-detail tracking page passed in Chromium. Failure, cancellation, and reassignment passed backend feature tests; their exception paths were not all repeated through UI. Exhaustive loading/empty/error-state and failed-network checks also remain incomplete, so Module 16 is not accepted as fully verified.
