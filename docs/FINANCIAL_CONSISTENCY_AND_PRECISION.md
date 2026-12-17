# PicknPay Financial Consistency and Precision

**Reviewed:** 15 December 2026  
**Status:** Implemented for Prototype 1 manual merchant checkout; no delivery fee or new payment channel is enabled.

## Monetary representation

- KES values are stored and transmitted as integer cents in the existing `*_cents` database fields. Product unit prices, order item snapshots, parent and merchant subtotals, payment obligations, payments, refunds, and service booking snapshots use this representation.
- PHP performs merchandise multiplication and addition with integers and rejects values above the exact client-safe range. No checkout price is rounded.
- Browser price entry parses the decimal text into cents without floating-point multiplication. Currency display splits cents using integer arithmetic.
- Existing rows are not rewritten. Historical transaction snapshots and recorded refund amounts retain their original cents.

## Manual merchant payment rule

The current Prototype 1 payment path accepts customer-submitted M-PESA receipt claims for separate merchant orders. M-PESA obligations must therefore be exact whole-KSh amounts.

- Checkout sums each merchant's line totals independently. If a merchant subtotal is not divisible by 100 cents, checkout returns a validation error before creating an order, decrementing stock, or clearing the cart.
- The cart explains the rule and does not enable review/placement while any merchant subtotal is not a whole KSh amount.
- Valid amounts are verified against the exact obligation amount, receipt reference, and merchant destination. Underpayments, overpayments, and mismatched values cannot be verified.
- No amount is silently rounded. Prices may retain two decimal places; the resulting merchant order must total a whole KSh.

This is a technical enforcement of the existing manual M-PESA path. The owner still needs to confirm whether whole-KSh merchant totals are the lasting catalog rule or whether a separately approved payment arrangement should support fractional-KSh totals. This phase adds no new payment arrangement.

## Refunds, discounts, and fees

- Refunds remain integer-cent records because a merchant may externally fund a partial refund. PicknPay records the exact requested/confirmed amount and does not initiate the transfer.
- Cancelled unpaid obligations are voided. A customer cancellation with paid merchant obligations remains `cancellation_pending` until every required refund is recorded by an administrator.
- Discounts, taxes, service-booking payments, platform service fees, and delivery fees are not part of Prototype 1 checkout. Product total equals the sum of order-item line totals; delivery fee is excluded.
- A cart amount rejected by the whole-KSh rule remains in the cart with inventory unchanged. Customers can change quantities and retry.

## Database impact

No migration is needed for the precision correction: the existing schema already uses integer-cent `unsignedBigInteger` fields and snapshots. This change adds API validation and checked integer arithmetic; it does not alter or backfill historical product, order, payment, or refund amounts.

See [STAFF_PAYMENT_REFUND_REHEARSAL.md](STAFF_PAYMENT_REFUND_REHEARSAL.md) for operator steps and [DELIVERY_FEE_POLICY_DECISIONS.md](DELIVERY_FEE_POLICY_DECISIONS.md) for the fee approval gate.
