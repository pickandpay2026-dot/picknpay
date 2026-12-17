# PicknPay Prototype 1: Known Limitations

**Reviewed:** 15 December 2026

## Money and delivery

- No platform service fee is charged.
- A delivery-fee policy has not been set, so no delivery fee is included in the current order total. Confirm pricing and customer disclosure before launch.
- Merchant direct payments rely on customers entering a receipt claim and administrators matching it to a merchant statement. There is no live Daraja integration in this new flow, automated settlement, or merchant-statement import.
- Refunds are paid by the merchant outside PicknPay. PicknPay records the administrator-confirmed outcome; it does not send refund money. A parent order stays in `cancellation_pending` until all required merchant refunds are recorded.
- Service listings display provider prices, but service booking payment is not implemented.
- Catalog price fields accept fractional KSh values, but the current direct merchant manual-payment path blocks checkout when any merchant subtotal is not a whole KSh amount. The cart warns before checkout, and the API rejects before creating an order or changing stock/cart state. No rounding is used. The owner still needs to decide whether fractional catalog prices should remain available under this rule or whether catalog prices should be whole KSh.

## Operations and acceptance

- Customer rider selection is optional and does not reserve capacity. Eligibility is checked again during administrator assignment; an unavailable preference requires admin selection/fallback.
- No pickup flow is offered in Prototype 1.
- The offline page only handles failed navigation and uses a small public shell cache. It does not support offline catalog, cart, order, payment, delivery, or booking actions.
- Phase 16 browser acceptance passed in a local isolated test database with synthetic receipt/refund references. No live payment/refund transfer occurred. The browser checks do not certify real devices, all browser engines, formal accessibility, load/race behavior, or production infrastructure.
- A clean local PostgreSQL schema migration rehearsal passed (25 migrations, followed by a no-op second pass). An upgrade from production-like data, backup/restore, production secrets/configuration, monitoring, and live provider operations have not been verified.
- Sanctum bearer tokens have no configured expiration. Set a production session lifetime and renewal/re-authentication policy before launch.
- The existing shared verification database contains synthetic acceptance records. Run backend tests in an isolated PostgreSQL schema using the configurable `DB_SEARCH_PATH` to avoid fixture-count interference.
- Build fonts use local system fallbacks because the existing Google font imports made builds depend on external network access. Typography can vary by device; self-host the approved brand fonts if a consistent branded face is required.
- Customer, merchant, and administrator payment operations now show or search by parent and merchant order identifiers. This does not replace a full privacy/authorization review of every operational endpoint.
