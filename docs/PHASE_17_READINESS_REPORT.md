# PicknPay Phase 17: Launch Readiness and Financial Consistency

**Updated:** 15 December 2026  
**Decision:** Prototype 1 remains locally accepted for its current scope. Production launch is not ready.

## Improvements implemented

- Financial amounts remain integer cents from catalog through cart, order items, merchant subtotals, obligations, payments, refunds, and service price snapshots. PHP uses checked integer multiplication/addition within the exact JSON/JavaScript integer range. Browser entry and display use decimal parsing and `BigInt`, not floating-point multiplication.
- Manual merchant payment obligations must be exact whole-KSh amounts. Checkout blocks a fractional merchant subtotal before order creation, stock decrement, or cart clearing. The cart warns and disables checkout when any merchant subtotal violates this rule. No rounding is applied, and historical records are not rewritten.
- Customer, merchant, and administrator payment screens can search with either the parent order ID or merchant order ID. Customer and merchant lists display both identifiers. API queries remain scoped to the signed-in customer or merchant.
- Parent and merchant order IDs are included in receipt and refund operation records. Admin search applies to both identifiers.
- PostgreSQL `DB_SEARCH_PATH` is configurable and defaults to `public`; this supports isolated schema rehearsals and tests without changing the default connection target.
- Staff steps for receipt review, incorrect/duplicate claims, amount mismatches, partial/full refunds, cancellation, disputes, audit history, and administrator recording are documented in [STAFF_PAYMENT_REFUND_REHEARSAL.md](STAFF_PAYMENT_REFUND_REHEARSAL.md).
- Delivery-fee options and an unactivated recommendation are documented in [DELIVERY_FEE_POLICY_DECISIONS.md](DELIVERY_FEE_POLICY_DECISIONS.md). No fee or new payment channel was introduced.

No database migration was needed. Existing integer-cent columns and snapshots already cover the financial values.

## Verification

| Check | Result |
|---|---|
| Focused cart and direct merchant payment tests | PASS — 27 tests, 279 assertions |
| Full backend suite in isolated PostgreSQL schema | PASS — 173 tests, 917 assertions |
| Pint | PASS |
| Frontend lint | PASS |
| Frontend production build | PASS — 43 routes |
| Clean-schema migration rehearsal | PASS — 25 migrations applied; second pass reported nothing pending |
| Browser order-ID searches | PASS — customer and merchant parent/merchant IDs, plus admin receipt/refund parent/merchant IDs (8 checks) |
| Production deployment or live payment | NOT RUN |

The shared verification database already contained old unresolved payment attempts. Its first full-suite run caused the expiry-count test to include those records. The passing full suite used the clean `phase17_rehearsal` schema through `DB_SEARCH_PATH`; existing verification data was left untouched. Browser results are recorded in [phase17-order-id-browser-results.json](../artifacts/phase17-order-id-browser-results.json).

The migration rehearsal ran against an empty schema inside the local verification database. It does not prove upgrade safety against a production-like data copy. No PostgreSQL backup or restore was run: `pg_dump`/`pg_restore` utilities are not installed in the local environment, and there is no production database. The recovery runbook remains a procedure to rehearse with the production operator.

Phase 16's 35 responsive viewport checks and PWA/offline checks remain the latest broad UI coverage. Phase 17 browser verification used headless Chromium and synthetic local accounts. Real-device installation, other browser engines, formal accessibility, offline commerce, and concurrent-load/race testing remain open.

## Decisions still requiring owner approval

1. **Whole-KSh checkout constraint:** confirm whether fractional catalog prices may remain while manual merchant obligations require a whole-KSh merchant subtotal, or whether catalog prices should be restricted to whole KSh. The implemented validation prevents inconsistent payment claims without rounding, but the lasting catalog policy is not yet approved.
2. **Delivery fee:** approve, amend, or reject the recommended flat customer-paid fee per parent order within a defined launch zone. The fee amount, recipient, collection path, rider compensation, edge cases, and cancellation/refund rules must be named before implementation. Delivery remains excluded from checkout totals.
3. **Authentication lifetime:** Sanctum bearer tokens currently have no configured expiration. Select a session/token lifetime and renewal or re-authentication policy before production; changing it without a session plan would unexpectedly sign users out.

No service fee is charged. Delivery-only fulfillment, optional rider preference, provider-confirmed service bookings, and merchant-funded refunds remain within the previously accepted Prototype 1 rules. Live Daraja, merchant STK Push, service-booking payments, and production deployment remain outside this phase.

## Production configuration audit

- The API sample environment is development-oriented (`APP_ENV=local`, debug enabled, SQLite, and localhost CORS). It must not be used as a production environment. Production must set its own application key, PostgreSQL credentials, exact frontend/API origins, durable storage/session/cache services, and HTTPS/proxy settings outside source control.
- CORS uses an explicit configured origin list and does not allow wildcard patterns. Production origins still need to be configured and verified against the deployed frontend.
- Laravel's `/up` health route is available. No external error reporting, structured log destination, uptime/capacity monitor, or alert routing was verified.
- PostgreSQL schema/index migrations applied in the clean schema. Production query plans, backup retention, and restore performance remain unverified.
- The deployment/recovery guide now contains a concrete backup and isolated restore rehearsal procedure, but that procedure has not been run.

## Recommended next milestone

Resolve the whole-KSh and delivery-fee decisions, name the finance and delivery operators, then rehearse a PostgreSQL upgrade and a database-plus-uploads restore in a staging environment with production-like structure and synthetic data. Complete the production security/configuration review, token lifetime policy, monitoring and alert routing, supported-browser/accessibility checks, device installation, and concurrency/race testing before release approval.
