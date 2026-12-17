# PicknPay Prototype 1: Updated Module Status

**Reviewed:** 15 December 2026  
**Evidence:** Current working tree, Phase 17 backend suite, production build/lint, isolated migration rehearsal, and Phase 16 plus Phase 17 browser runs.

| Module | Status | Evidence / remaining work |
|---|---|---|
| Authentication and roles | Implemented | Admin, customer, merchant, provider, and rider flows exercised where relevant. Full backend suite passes. Broad permission matrix is not an accessibility or security audit. |
| Marketplace | Implemented | Guest routes for home, marketplace, shops, products, services, login, and signup passed at five viewport sizes. |
| Checkout and orders | Implemented for delivery | Two-merchant checkout and obligation split verified. Integer cents are preserved; unsafe totals and non-whole-KSh merchant subtotals are rejected before side effects. Customer/merchant order ID search displays both IDs. No platform service fee. Delivery fee is excluded pending a policy decision. |
| Merchant workspace | Implemented | Merchant application, shop/product approval, direct payment destination, paid order preparation, and completion exercised. |
| Merchant payments | Implemented for manual reconciliation | Customer receipt claim, administrator verification, and rejection exercised with synthetic test references. No live Daraja callback or money transfer. |
| Cancellation/refunds | Implemented for external outcomes | Partial payment cancellation, unpaid obligation voiding, pending cancellation, and admin recording of merchant-funded refund outcome exercised. |
| Service bookings | Implemented | Provider exact future slot, pending customer request, provider confirmation, and customer cancellation >24 hours ahead exercised. Service payment remains out of scope. |
| Rider operations | Implemented | Rider application, admin approval, availability, optional checkout preference, and admin assignment fallback exercised. |
| Delivery | Implemented | Merchant preparation, admin rider assignment, rider accept/pick-up/out-for-delivery/delivered, and admin tracking exercised. |
| Administration | Implemented for Prototype 1 | Business review, destination verification, receipt reconciliation, refund recording, and delivery operations exercised. Receipt/refund search accepts parent and merchant order IDs. |
| PWA/offline shell | Implemented | Manifest, service worker, shell assets, offline fallback, and cache contents verified in Chromium. No real device installation test. |
| Responsive UI | Passed target viewport checks | 35 route/viewport combinations passed without horizontal overflow. Formal accessibility and device diversity checks remain open. |

## Verification snapshot

- Backend: **173 tests / 917 assertions passed** in the isolated `phase17_rehearsal` PostgreSQL schema.
- Frontend: ESLint passed; Next.js production build passed and generated 43 routes.
- Database: all 25 migrations applied to a clean local schema; a second migration pass reported no pending migrations. Production-like upgrade and restore rehearsals remain.
- Responsive/PWA: **38 checks passed**: 35 route/viewport checks and 3 PWA/offline/cache checks.
- Cross-role browser: merchant onboarding, checkout, reconciliation, cancellation/refund, service booking, rider fallback, and delivery progress passed in Phase 16; eight parent/merchant ID searches across customer, merchant, receipts, and refunds passed in Phase 17.
- No live payment or refund transfer occurred.

See [Phase 16 acceptance report](PHASE_16_ACCEPTANCE_REPORT.md), [Phase 17 readiness report](PHASE_17_READINESS_REPORT.md), and [final testing record](FINAL_TESTING_RECORD.md).

