# PicknPay Current State Audit

**Updated:** 15 December 2026  
**Workspace:** C:\picknpay (picknpay-api, picknpay-web)

## Current status

Prototype 1's confirmed local workflows pass the Phase 16 browser acceptance run, and Phase 17 financial-consistency and order-identification work is implemented. The latest full backend run on the configured verification database passed **173 tests and 957 assertions**; an isolated-schema run also passed (173/917). Frontend ESLint and the production build pass; the build generates 43 routes. Phase 16 responsive/PWA checks passed at all five target viewports; Phase 17 added eight customer, merchant, and administrator receipt/refund order-ID browser checks. All payment references and accounts were synthetic; no money transfer occurred.

Production launch readiness is **not complete**. The delivery-fee policy is undecided, payments and refunds remain manual merchant operations, and production infrastructure and recovery have not been rehearsed.

The original uncommitted project work was preserved. Nothing was committed.

## Stack and environment

- API: Laravel 13.42.0, PHP 8.5.12, PostgreSQL in the local verification setup.
- Web: Next.js 16.4.6, React 19.3.0, Node.js 26.13.1.
- The checked-in API example environment defaults to SQLite; deployment must explicitly configure PostgreSQL.
- The web package has lint, build, and start scripts. It does not declare a browser automation package.
- A clean local PostgreSQL schema rehearsal applied all 25 migrations and a second pass reported no pending migrations. This is not an upgrade rehearsal against a production-like data copy.
- PostgreSQL `DB_SEARCH_PATH` now supports a dedicated test schema and defaults to `public`. The existing public verification data was left unchanged.

## Implemented and verified scope

| Area | Current state |
|---|---|
| Marketplace | Guest routes, shops, products, and services render. Current target-page checks found no horizontal overflow. |
| Merchant onboarding | Customer application, admin approval, shop creation/approval, product approval, and payment destination verification worked in the browser. |
| Customer checkout | A two-merchant cart produced two separate payable obligations totaling the item subtotal. No platform service fee was added. The delivery fee is shown as excluded. |
| Financial precision | Integer cents are preserved through calculations and snapshots; unsafe amounts are rejected; a fractional whole-merchant subtotal is blocked before checkout side effects; no rounding occurs. |
| Operational lookup | Parent and merchant order identifiers are displayed and searchable for customers and merchants; admin receipt/refund APIs and screens accept either identifier. |
| Direct merchant payments | Synthetic receipt claims reached admin review; one was verified against supplied test details and one was rejected. These records did not represent real transfers. |
| Cancellation and refunds | Cancellation after one paid obligation voided the unpaid obligation and remained cancellation_pending until the admin recorded the merchant-funded refund outcome. The parent then became cancelled. |
| Services | Provider-defined future slot, customer request, provider confirmation, and customer cancellation more than 24 hours before start worked. |
| Rider and delivery | Rider onboarding and availability, optional rider preference, admin fallback assignment, merchant preparation, rider status progression, and delivered tracking worked. |
| PWA | Manifest, icons, and service worker loaded. Offline navigation showed the offline page. Cache contained only /offline.html and /pwa-icon.svg; no API/account data was cached. |

## Defects found and fixed during Phase 16

Two **P1** form-state defects blocked merchant receipt operations: customer receipt entry could drop the phone value, and editing the admin statement reference could clear the prefilled receipt, amount, and destination. Both forms now merge edited values over their defaults. The browser flow then successfully submitted, verified, and rejected synthetic receipts.

Two order labels that described delivery-ready goods as "Ready for collection" were corrected to "Ready for delivery".

No confirmed P0 or P1 defects remain from the completed Phase 16 checks.

## Remaining risks and recommendations

1. Choose a delivery-fee policy and specify payer, calculation, rounding, and refund behavior before launch.
2. The manual direct-payment flow blocks merchant order totals that are not whole KSh, while catalog prices accept two decimal places. The constraint is now visible and enforced before checkout; the owner must decide whether it is a lasting catalog policy.
3. Service prices are listed, but appointment payments are not part of Prototype 1.
4. Live Daraja payment, automated settlement, and in-app refund transfers are not implemented or verified.
5. Production credentials, TLS/CORS deployment, monitoring, backups, restore, upgrade from production-like data, and external payment/refund operations remain unverified. Sanctum bearer tokens currently have no configured expiration.
6. Formal accessibility, load, race, cross-browser, and device-install reviews were not part of the 38 responsive/PWA checks or Phase 17's eight Chromium search checks.

See [Phase 16 acceptance](PHASE_16_ACCEPTANCE_REPORT.md), [Phase 17 readiness](PHASE_17_READINESS_REPORT.md), [testing record](FINAL_TESTING_RECORD.md), [known limitations](KNOWN_LIMITATIONS.md), [fee policy decisions](DELIVERY_FEE_POLICY_DECISIONS.md), and [production readiness](PRODUCTION_READINESS_CHECKLIST.md).
