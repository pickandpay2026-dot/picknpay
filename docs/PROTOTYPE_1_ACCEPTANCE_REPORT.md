# PicknPay Prototype 1 Acceptance Report

**Reviewed:** 15 December 2026

## Result

**Prototype 1 acceptance: PASS for the confirmed scope in the local controlled environment.** The core customer, merchant, provider, administrator, rider, payment-recording, cancellation/refund, and delivery workflows passed the Phase 16 browser checks. Backend tests, frontend lint, and the production build also pass.

**Production launch readiness: NOT READY.** The delivery-fee policy is still undecided; direct merchant payments and refunds remain manual; production operations and recovery have not been rehearsed.

## Accepted rules and behavior

- No platform service fee is charged in Prototype 1.
- Shopping orders are delivery-only. Checkout captures delivery details; there is no customer pickup option.
- Rider choice is optional and expresses a preference. It does not reserve a rider; the administrator may assign an available rider later.
- Providers publish exact future service slots and confirm every booking.
- Customers may cancel confirmed service bookings until 24 hours before the start.
- Customers may cancel a partially paid order. Unpaid obligations are voided; partial refunds are supported. The parent remains `cancellation_pending` until every required merchant refund has been recorded.
- Merchants fund direct-payment refunds outside PicknPay; administrators record the outcome.

## Phase 16 verification

- **166 backend tests / 874 assertions passed.**
- Frontend ESLint and production build passed; 43 routes generated.
- 35 responsive route/viewport checks and 3 PWA checks passed.
- Browser workflows covered multi-merchant checkout, manual receipt verification/rejection, cancellation/refund recording, service booking, rider preference/assignment fallback, and delivery completion.
- All financial references were synthetic and confined to the local verification database. No money moved.

## Known constraints for the accepted prototype

- Delivery fee is excluded from the order total until a policy is selected.
- Merchant orders with a non-whole-KSh total are blocked from the current manual M-PESA obligation flow, though catalog entry accepts fractional KSh values.
- Merchant payment proof is manually matched to merchant statements; there is no live Daraja integration or automated settlement.
- Refunds are externally paid by merchants and recorded by an administrator.
- Service listings display prices, but service booking payment is not implemented.
- The offline experience is a navigation fallback; shopping and account data are not available offline.

## Follow-up before production

1. Select and implement the delivery-fee payer, basis, rounding, disclosure, and refund rules.
2. Decide whether whole-KSh-only manual payments are a business rule and enforce/disclose it at catalog or checkout.
3. Rehearse clean production migration, backup/restore, monitoring, TLS/CORS, secrets, and on-call operations.
4. Train staff on statement verification, partial refunds, and cancellation closure. Keep any live payment integration as a separate gated milestone.

See [Phase 16 acceptance](PHASE_16_ACCEPTANCE_REPORT.md), [delivery-fee choices](DELIVERY_FEE_POLICY_DECISIONS.md), and [production readiness checklist](PRODUCTION_READINESS_CHECKLIST.md).

