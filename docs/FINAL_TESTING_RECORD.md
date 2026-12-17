# PicknPay Prototype 1: Final Testing Record

**Run date:** 15 December 2026  
**Environment:** Local PostgreSQL verification database picknpay_verification_test, Next.js production server, installed Chromium/Playwright runtime.

## Automated checks

| Check | Result | Detail |
|---|---|---|
| php artisan test --env=testing | PASS | 166 tests, 874 assertions. |
| npm.cmd run lint | PASS | ESLint completed without findings. |
| npm.cmd run build | PASS | Next.js 16.4.6 production build; 43 routes generated. |
| php artisan migrate:status --no-ansi | PASS | All listed migrations report Ran in the configured local database. |
| Pint | PASS | No PHP source was changed during the Phase 16 UI fixes; prior PHP edits were formatted during implementation. |

The first full-suite rerun after browser rehearsals found count failures because the browser rehearsal had added one synthetic delivery to the shared verification database. The test-owned delivery row was removed and its synthetic order marked cancelled; the subsequent full run passed. No production database was used.

## Browser, workflow, and PWA checks

- **38 responsive/PWA checks passed.** Seven public/auth routes (/, /marketplace, /shops, /products, /services, /login, /signup) were checked at 1440x900, 1366x768, 768x1024, 390x844, and 360x800. All returned HTTP 200, had visible main content, and showed no horizontal overflow.
- Manifest, service worker, offline page, and 192/512 PNG icons returned HTTP 200. The manifest declares standalone display and the expected icon sizes.
- Offline navigation showed the offline shell. The inspected cache held only /offline.html and /pwa-icon.svg; no API or account data was cached.
- Cross-role browser rehearsals passed for merchant onboarding/catalog approval/destination verification; two-merchant checkout; receipt submission, verification, and rejection; cancellation/refund resolution; provider slot/booking/confirmation/cancellation; rider application/availability; admin fallback assignment; and delivery completion/tracking.
- No browser JavaScript runtime exceptions were observed in the responsive, commerce, or provider workflow runs.
- The tests used synthetic receipt and refund references in the isolated test database. No live Daraja call, merchant statement lookup, or external money transfer occurred.

Two P1 frontend blockers were found and fixed: receipt submission could lose the phone field, and admin payment review could lose prefilled verification fields. The production build and lint passed after the fixes.

## Limits

The browser checks used installed headless Chromium. They do not certify actual device installation, all browser engines, formal WCAG conformance, load/race behavior, or production infrastructure. The Phase 16 migration check was against the existing local database; Phase 17 separately rehearsed a clean local schema install, but not an upgrade from production-like data.

## Phase 17 update — 15 December 2026

| Check | Result | Detail |
|---|---|---|
| Focused cart and manual merchant payment tests | PASS | 27 tests, 279 assertions. Covers fractional unit prices and quantities, pre-side-effect rejection of fractional merchant subtotals, unsafe integer limits, exact partial refunds, duplicate/incorrect claims, and parent/merchant ID search scope. |
| Full backend suite | PASS | 173 tests, 917 assertions, run with `DB_SEARCH_PATH=phase17_rehearsal` against an isolated PostgreSQL schema. |
| Pint | PASS | PHP formatting completed after the Phase 17 edits. |
| Frontend lint | PASS | `npm.cmd run lint`. |
| Frontend production build | PASS | `npm.cmd run build`; Next.js 16.4.6 generated 43 routes. |
| Clean schema migration rehearsal | PASS | 25 migrations applied to the empty `phase17_rehearsal` schema; a second run reported nothing pending. No migration was added in Phase 17. |
| Order-ID browser workflow | PASS | Eight Chromium checks: customer and merchant searches by parent and merchant order ID, plus administrator receipt and refund searches by both identifiers. Results: [phase17-order-id-browser-results.json](../artifacts/phase17-order-id-browser-results.json). |

The first full-suite run on the shared public verification schema included four pre-existing stale payment attempts in the expiry-count test. No records were deleted or modified to make the test pass. The full suite passed in the isolated schema; PostgreSQL `DB_SEARCH_PATH` now supports that repeatable test setup and defaults to `public`.

From PowerShell in `picknpay-api`, the suite can be directed to the retained isolated schema with:

    $env:DB_SEARCH_PATH='phase17_rehearsal'; php artisan test --env=testing --compact

The clean migration rehearsal was limited to an empty schema in the local verification database. An upgrade from production-like data, `pg_dump`/`pg_restore`, uploaded-file backup/restore, and real-device or non-Chromium testing were not performed. Production deployment and live financial transactions were not performed.
