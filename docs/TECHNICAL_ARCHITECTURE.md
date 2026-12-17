# PicknPay Technical Architecture

**Updated:** 15 December 2026  
**Status:** Source and automated-test verified; production operations and current browser journeys remain open.

## Runtime

| Layer | Implementation |
|---|---|
| Web | Next.js App Router 16.4.6, React 19.3.0, JavaScript/JSX, Tailwind CSS 4 |
| API | Laravel 13.42.0, PHP 8.5.12, Sanctum bearer tokens |
| Database | PostgreSQL in the configured local environment; relational migrations and row-level transactional workflows |
| Tests | PHPUnit feature tests; no frontend browser runner is declared |
| PWA | Next manifest route, 192/512 PNG and scalable SVG icons, production-only service worker, standalone offline fallback page |

The frontend route shells aid navigation; Laravel middleware and ownership checks enforce permissions. The API owns state transitions, transaction boundaries, and business validation.

## Domain and workflow boundaries

### Marketplace, carts, and orders

- Users have customer, merchant, service-provider, rider, or administrator roles.
- Merchants own shops and products; providers own service listings.
- A customer order is the parent for one merchant order per merchant. Order items have merchant ownership and immutable checkout snapshots.
- Checkout validates stock in a transaction, decrements inventory, records delivery details, and clears the cart.
- Pickup is not exposed in Prototype 1. No platform service fee is added. No delivery fee is currently included.

### Merchant payments

- Each merchant submits a PayBill/Till destination for administrator verification.
- A merchant order has a payment obligation with a destination snapshot. Later destination edits do not rewrite the checkout instructions already attached to that obligation.
- The customer submits a receipt claim and phone. The claim remains pending until an administrator checks the merchant statement and records acceptance or rejection.
- Delivery assignment is gated on prepared items and all required obligations being settled. The new direct merchant flow does not initiate a live Daraja transaction.

### Cancellation and refunds

- The customer may cancel before rider pickup if no payment attempt is actively processing. Unpaid obligations are voided.
- Paid merchant obligations create refund records; cancellation can have whole or partial refund amounts. The merchant sends the money outside the application, and an administrator records each outcome/reference.
- The parent order remains `cancellation_pending` until every required refund is recorded. Inventory is restored for eligible cancelled item lines, and the delivery is cancelled before pickup.
- Refund records are operational evidence; they are not a payment provider transfer.

### Service bookings

- `service_slots` store provider-created exact future start/end times normalized to UTC.
- `service_bookings` snapshots service/provider/price/duration data and links one customer to one slot.
- Provider-row and slot-row locks, unique ownership, overlap checks, and a status history protect booking transitions.
- New bookings are pending until the provider confirms. The provider can manage appointment outcomes; customers can cancel confirmed bookings until 24 hours before start.
- Service booking payment is not implemented.

### Riders and delivery

- Customers may choose one approved, active, currently available rider as a preference at checkout.
- Checkout rechecks eligibility and stores a preference without reserving the rider. Administrator assignment later locks/rechecks order and rider state and may select another eligible rider.
- One delivery is attached to the parent order. Rider acceptance/rejection, pickup, progress, completion/failure, cancellation, and assignment history use role checks and transactional transitions.
- Tracking is status/history based; GPS tracking is not claimed.

### PWA behavior

- The manifest is served at `/manifest.webmanifest` and uses a standalone display mode with application icons.
- The production service worker handles same-origin page navigations only. It falls back to a self-contained offline page and caches that page plus its public icon.
- It does not cache authenticated pages, APIs, carts, orders, receipts, delivery state, or bookings. Offline commerce is unsupported.

## Transaction and authorization controls

Current code uses database transactions and row locks around stock checkout, merchant obligations, receipt resolution, cancellation/refund state, provider slot reservation, rider assignment, and delivery transitions. Tests cover role/ownership access, stale rider availability, duplicate slot reservation, cancellation timing, refund records, and obligation-complete delivery gating. Dedicated multi-process race/load testing and production security review remain outstanding.

Financial values use integer cents in persistence and API snapshots. PHP checks integer overflow and the exact client-safe range; the browser parses and formats with integer/`BigInt` operations. Manual merchant payment obligations require each merchant subtotal to resolve to a whole KSh amount, with no rounding. Customer, merchant, and admin receipt/refund lookup accepts either the parent or merchant order ID while preserving role scopes.

## Build and deployment boundary

Phase 17 applied all 25 migrations to a clean local PostgreSQL schema and confirmed the second migration pass had nothing pending. This does not replace an upgrade from production-like data or backup/restore rehearsal. PostgreSQL `DB_SEARCH_PATH` supports schema isolation and defaults to `public`. The API example environment defaults to local SQLite and must be configured explicitly for production PostgreSQL, secrets, HTTPS/CORS, monitoring, storage, and token lifetime. The earlier Google-hosted font imports were removed after a restricted-network build failed; CSS now uses system fonts.

See [CURRENT_STATE_AUDIT.md](CURRENT_STATE_AUDIT.md), [PHASE_17_READINESS_REPORT.md](PHASE_17_READINESS_REPORT.md), [MASTER_ROADMAP.md](MASTER_ROADMAP.md), and [DEPLOYMENT_AND_RECOVERY_GUIDE.md](DEPLOYMENT_AND_RECOVERY_GUIDE.md).
