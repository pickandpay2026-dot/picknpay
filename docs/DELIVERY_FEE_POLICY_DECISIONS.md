# Delivery Fee Policy Decisions

**Status:** Decision required; no fee amount, payer, or calculation has been approved.  
**Current Prototype 1 behavior:** The order total equals the item subtotal. Checkout labels the delivery fee as Not included. No platform service fee is charged.

## Policy choices to compare

| Model | Who funds delivery? | Customer-facing behavior | Main trade-offs / information needed |
|---|---|---|---|
| Fixed customer fee | Customer | A disclosed flat delivery line is added to each order. | Easy to explain and implement; may overcharge short trips or underfund long ones. Requires an amount, geography, and rule for baskets with several merchants. |
| Zone-based customer fee | Customer | Fee is selected from a published delivery zone. | More accurate than one flat rate without continuous distance tracking. Requires zone boundaries, address validation, zone assignment, and out-of-zone handling. |
| Distance-based customer fee | Customer | Fee uses an agreed route/distance basis. | Can track delivery cost more closely. Requires reliable geocoding/routing, rounding, quote expiry, address-change handling, and a fallback when distance cannot be resolved. |
| Merchant-funded delivery | Merchant | Delivery cost is charged to the merchant or settled with the merchant. | Can keep checkout simple for customers. Requires merchant agreements, attribution for multi-merchant baskets, and a settlement/refund ledger. |
| Subsidized or free pilot | Platform or named sponsor | Fee is zero or clearly subsidized for a bounded pilot. | Lowers trial friction. Requires an approved funding owner, eligibility rules, spend cap, end date, and transition plan. |
| Merchant-configured delivery | Merchant, customer, or a defined split | Merchant provides a rate or service area. | Supports varied delivery models. Requires validation, customer comparison, multi-merchant rules, and control against stale or misleading rates. |

These are policy shapes only. They do not imply any selected price or payer.

## Unactivated Prototype 1 recommendation

For the first launch area, the simplest policy to approve and operate is one **flat customer-paid delivery fee per parent order** within a small, explicitly listed delivery zone. Charge once for the single parent delivery even when the cart contains products from several merchants. Do not charge a platform service fee. Do not offer merchant subsidies in the first pilot; subsidy attribution across multi-merchant orders would add settlement work.

Keep the exact flat amount as an approved whole-KSh integer, with no percentage calculation or rounding. The fee would be due at checkout before an administrator assigns a rider. Show it as a separate line in the customer quote, confirmation, order detail, and receipt. Show the same parent-level fee in delivery/admin records, while merchant order subtotals continue to represent merchandise only.

This fee cannot be implemented safely until the owner names the delivery-fee recipient and approves how the customer payment is collected and how the rider is paid. The current manual M-PESA flow routes merchant merchandise to merchant destinations; it does not define a delivery-fee destination or rider settlement. This proposal does not authorize routing delivery funds through PicknPay or a merchant.

Refund recommendation: refund the full delivery fee if the order is cancelled before rider assignment or if the merchant/rider/platform cannot complete the delivery. No fee refund after a completed delivery. The owner must decide treatment when a rider has accepted/picked up but the customer cancels, and when the customer address or availability causes a failed attempt. These cases determine any rider compensation and must be approved before implementation.

## Decisions required before implementation

1. **Payer:** customer, merchant, platform/sponsor, or an explicit split.
2. **Calculation basis:** flat amount, delivery zone, route distance, merchant quote, or a combination.
3. **Scope:** supported cities/areas, weight/size limits, minimum and maximum, and treatment of several merchants in one basket.
4. **Quote behavior:** when calculated, whether it can change after address edits, and how the customer approves a changed quote.
5. **Money rules:** currency, precision, rounding direction, tax treatment if relevant, and who bears any payment-provider rounding constraint.
6. **Cancellation/refund:** whether the fee is refundable before assignment, after assignment, after pickup, or after a failed attempt; who funds each refund.
7. **Rider compensation:** who pays the rider and how the fee relates to rider compensation. Define this separately from the no-platform-service-fee rule.
8. **Disclosure:** checkout, confirmation, order detail, receipt, and merchant/admin wording.
9. **Pilot recommendation approval:** approve, amend, or reject the flat customer-paid fee per parent order, no merchant subsidy, whole-KSh fixed amount, and refund rules above.

## Implementation gate

After the policy owner approves those inputs, update order calculations and snapshots, customer quote/confirmation screens, merchant/admin records, cancellation/refund rules, tests, and operational documentation together. Keep a versioned fee snapshot on each order so historical orders remain explainable after policy changes.

Until then, keep the current disclosed behavior: no delivery fee is included. Do not describe the item subtotal as a delivery-inclusive total.
