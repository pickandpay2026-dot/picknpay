# PicknPay Prototype 1 Master Roadmap

**Updated:** 15 December 2026  
**Completion rule:** API, data integrity, authorization, role UI, and required verification must agree before a phase is accepted.

## Phase status

| Phase | Scope | Status |
|---|---|---|
| 0. Reconstruction and audit | Repository history, state, architecture, decisions | Complete; original uncommitted work preserved |
| 1. Foundation and architecture | Runtime, roles, database, API client, ownership | Implemented; backend suite and local migrations pass; clean local schema install passed in Phase 17; production-like upgrade remains |
| 2. UI and design system | Brand, shared components, responsiveness, product cards | Compact cards implemented; 35 target route/viewport checks pass; device and formal accessibility review remain; fonts use system stacks |
| 3. Homepage and discovery | Guest catalog, products, shops, services | Implemented; public routes pass target browser and responsive checks |
| 4. Products and shops | Shop detail, scoped products, detail/cart | Implemented; marketplace and product discovery routes pass; deep-link and refresh edge cases remain for wider browser coverage |
| 5. Customer accounts and shopping | Accounts, cart, delivery checkout, order history | Implemented; multi-merchant delivery checkout and receipt UI verified; no platform fee, delivery fee excluded, rider preference optional |
| 6. Merchant workspace | Merchant orders and payment destinations | Implemented; real merchant statement operations need rehearsal |
| 7. Services and bookings | Provider slots, customer booking, provider confirmation | Feature and browser verified for exact future slot, provider confirmation, and customer cancellation; service payment remains absent |
| 8. Payments and financial operations | Merchant obligations, receipt claims, reconciliation, refunds | Implemented for manual operations; no live Daraja payment or in-app money transfer |
| 9. Riders and customer selection | Rider lifecycle and optional customer preference | Rider application, availability, optional preference, and administrator fallback browser verified; preference does not reserve |
| 10. Delivery operations | Assignment, progress, tracking, cancellation, payment gating | Merchant preparation, administrator assignment, rider progress, and delivered tracking browser verified |
| 11. Administrator workspace | Payment/refund, delivery, booking operations | Current receipt, refund, business review, and delivery paths exercised; wider permissions review remains |
| 12. Cross-role integration | Customer/merchant/admin/rider and provider journeys | API integration and current cross-role browser workflows pass in the isolated local environment |
| 13. Security and reliability | Ownership, authorization, validation, transactions, concurrency | Feature-tested with row locks and ownership checks; production review and load/race testing remain |
| 14. Responsive/PWA | Install metadata, icons, offline fallback | 35 responsive route/viewport checks and 3 PWA/offline checks pass in Chromium; actual device installation remains |
| 15. Final acceptance | Full tests, build, migration and cross-role acceptance | Backend 166/874, lint, build (43 routes), local migrations, and confirmed browser workflows pass |
| 16. Acceptance and operational hardening | Cross-role browser acceptance, defect correction, fee decision, production/recovery runbook | Prototype scope accepted locally; production readiness remains open on delivery fee, operations, infrastructure, and recovery |
| 17. Launch readiness and financial consistency | Exact monetary handling, order ID lookup, operational payment/refund rehearsal, clean schema migration, production gates | Implemented locally; 173/917 backend, lint/build (43 routes), 25-migration clean-schema rehearsal, and eight customer/merchant/admin receipt/refund order-ID browser checks pass; backup/restore, production-like upgrade, auth lifetime, and owner policy decisions remain open |

## Agreed business rules

- No platform service fee; no pickup.
- Delivery fee is not currently included; a delivery-fee policy remains to be set.
- Optional rider preference is revalidated at assignment; administrator fallback is supported.
- Providers define exact future slots and confirm each service booking. Customer cancellation is allowed up to 24 hours before a confirmed start.
- Merchants fund direct-payment refunds. Administrators record each refund outcome. Unpaid obligations are voided on cancellation; partial refunds are allowed; parent cancellation completes only after all refunds are recorded.

## Recommended remaining work

1. Select and implement the delivery-fee policy before public launch; do not invent a fee in code or customer copy.
2. Approve whether fractional catalog prices may remain under the implemented whole-KSh merchant subtotal constraint, or restrict catalog prices to whole KSh.
3. Rehearse merchant destination verification, receipt matching, partial refunds, and cancellation completion with operational staff.
4. Rehearse a production-like schema upgrade and database-plus-uploads restore; configure production secrets, HTTPS, CORS, monitoring, storage, mail, and any configured queue.
5. Set the production Sanctum token lifetime and renewal/re-authentication policy.
6. Decide whether live automated Daraja payments and service-booking payments belong in a later milestone; current Prototype 1 uses manual merchant reconciliation and no service payment.
7. Add real-device PWA/install, formal accessibility, supported-browser, load, and race testing.
8. If typography must match across devices, self-host approved brand font assets instead of relying on device fonts.

See [PHASE_17_READINESS_REPORT.md](PHASE_17_READINESS_REPORT.md) for current Phase 17 evidence and [DEPLOYMENT_AND_RECOVERY_GUIDE.md](DEPLOYMENT_AND_RECOVERY_GUIDE.md) for release/recovery preparation.
