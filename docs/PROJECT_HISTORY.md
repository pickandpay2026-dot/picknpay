# PicknPay Project History

**Reconstructed:** 15 December 2026  
**Sources:** Git history, repository documentation and source, migration/test records, and the current product decisions.

## Scope

The available Git history begins on 30 October 2026 with an authentication scaffold; it does not retain a separate original product concept brief. The current agreed scope is a local marketplace connecting customers, merchants, service providers, administrators, and delivery riders. Implementation status and test evidence are recorded separately so that historical runs are not confused with current-tree verification.

## Chronology

| Date | Evidence | Development stage |
|---|---|---|
| 30 Oct 2026 | `c6d0971`, initial authentication scaffold | Laravel and Next.js foundations, user model, registration endpoint, and tests. |
| 19–29 Nov 2026 | `d135ab5`, `d33b765`, `0a3ccd4`, `cf2b101` | Frontend routes, Sanctum tokens, role authorization, password reset, and administrator workspace. |
| 4 Dec 2026 | `361f2bd` | Marketplace foundation: merchants, providers, shops, products, service listings, moderation, cart, checkout, orders, and feature tests. |
| 13 Dec 2026 | `d4c1f82` and historical test reports | Rider onboarding/review, availability, Daraja payment baseline, delivery records and state machine. Historical Chromium delivery run used a simulated successful-payment record. |
| 14 Dec 2026 | `3fc6ad6` | Customer cart/order presentation, navigation, responsive work, and catalog refinements. |
| 14–15 Dec 2026 | Uncommitted merchant-payment and Prototype 1 work | Preserved existing merchant direct-payment API work; added payment screens, destination/reconciliation workflows, cancellation and refund records, provider slots/bookings, optional rider preference, compact cards, delivery-only copy, and installable offline shell. |

## Product and architecture evolution

The project started with Sanctum authentication and role-gated APIs. Marketplace development added relational merchant/shop/product and provider/service records, public catalogs, merchant/provider workspaces, moderation, and customer cart/order flows.

The original order-level Daraja payment path remains in the codebase and has automated coverage, but no real provider journey is verified. Prototype 1 now supports direct customer-to-merchant payment instructions: verified destination snapshots, per-merchant obligations, customer receipt claims, and administrator reconciliation against merchant statements. It intentionally adds no platform service fee. The flow does not transfer funds.

Rider and delivery work developed as a separate lifecycle. The current tree allows an optional customer rider preference, then revalidates capacity during administrator assignment. Delivery remains delivery-only and uses payment obligation/refund state rather than a single parent-order payment flag.

The latest work adds provider-created future service slots, pending customer bookings, provider confirmation/status history, a 24-hour confirmed-booking cancellation rule, and administrator visibility. Customer cancellation of product orders voids unpaid obligations and leaves refund-pending cancellation open until merchant-funded refunds are recorded.

## Current verification boundary

On 15 December, the full API suite passed with 166 tests and 874 assertions; frontend lint and the 43-route production build passed; all configured local migrations reported applied. Phase 16 browser workflows and responsive/PWA checks passed in the isolated verification database. The frontend's Google font downloads initially failed in the restricted build environment, so the remote imports were replaced with system font stacks.

The 13 December browser report remains historical evidence and used simulated payment. Phase 16 provides current browser evidence for the confirmed workflows, using synthetic receipt/refund references only. No live M-PESA payment or refund transfer has been performed; actual device and production verification remain open.

See [CURRENT_STATE_AUDIT.md](CURRENT_STATE_AUDIT.md), [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md), and [UPDATED_MODULE_STATUS.md](UPDATED_MODULE_STATUS.md).
