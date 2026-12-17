# PicknPay Project Overview

**Updated:** 15 December 2026

PicknPay is a Laravel API and Next.js marketplace for customers, merchants, service providers, administrators, and delivery riders. The Prototype 1 tree includes shop-scoped product discovery, multi-merchant checkout, direct merchant payment instructions with administrative reconciliation, service appointments, optional rider preference, and delivery operations.

## Product rules

- Delivery only; no pickup.
- No platform service fee. The delivery-fee policy is still undefined and no delivery fee is currently included in the order total.
- Customers may optionally prefer an eligible rider; an administrator revalidates availability and assigns the rider.
- Providers define exact future service slots and confirm each booking. Customers can cancel a confirmed booking until 24 hours before it begins.
- Merchants send refunds externally. Administrators record results; a parent remains cancellation-pending until each required refund is recorded.

## Verification

The latest Laravel suite passes with 166 tests / 874 assertions. Frontend lint and a 43-route production build pass; all configured local migrations are applied. Phase 16 browser workflows and responsive/PWA checks passed locally using synthetic payment/refund records. No live funds moved and production has not been rehearsed. See [Phase 16 acceptance](PHASE_16_ACCEPTANCE_REPORT.md), [the final testing record](FINAL_TESTING_RECORD.md), and [acceptance report](PROTOTYPE_1_ACCEPTANCE_REPORT.md).

## Limitations

The new merchant direct-payment path is manually reconciled and has no live Daraja transaction or automated transfer. Refunds are recorded rather than paid by PicknPay. Service booking payment is not implemented, offline support is limited to a navigation fallback, and production deployment has not been rehearsed. See [known limitations](KNOWN_LIMITATIONS.md).
