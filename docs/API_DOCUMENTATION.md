# API Documentation: Prototype 1 Workflows

**Updated:** 15 December 2026
All protected endpoints require an active authenticated account and the role/ownership permissions stated below. Controllers remain the source of validation rules and response payloads.

## Catalog and customer routes

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/api/marketplace/shops` | Public | Browse shops. |
| GET | `/api/marketplace/shops/{shop}` | Public | Shop details and products. |
| GET | `/api/marketplace/products` | Public | Browse/search products. |
| GET | `/api/marketplace/products/{product}` | Public | Product detail. |
| GET | `/api/marketplace/services` | Public | Browse services. |
| GET | `/api/marketplace/services/{service}/slots` | Public | List available future provider slots. |
| GET/POST | `/api/cart` and `/api/cart/items` | Customer | Read or update the authenticated customer's cart. |
| POST | `/api/cart/checkout` | Customer | Create merchant-scoped orders/obligations and delivery details. Optional `preferred_rider_id` stores a non-reserving preference. Rejects unsafe totals and merchant subtotals that are not exact whole-KSh amounts before changing order, stock, or cart state; no rounding or delivery fee is applied. |
| GET | `/api/delivery/available-riders` | Customer | List safe public details for currently eligible riders. |
| GET | `/api/orders` | Customer | List own orders. Optional `search` accepts a parent or merchant order ID (up to 18 digits, optional leading `#`) and stays scoped to the customer. |
| GET | `/api/orders/{order}` | Customer | Read own order, obligations, receipt/refund state, rider preference and delivery history. |
| POST | `/api/orders/{order}/cancel` | Customer | Request eligible cancellation; paid obligations create refund-pending state. |
| POST | `/api/payment-obligations/{obligation}/manual-receipts` | Customer | Submit a receipt claim for one merchant obligation. The claim is not marked paid until admin resolution. |

## Merchant and provider routes

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET/POST | `/api/merchant/payment-destinations` | Merchant | Read or submit the merchant's PayBill/Till destination. |
| PATCH | `/api/merchant/payment-destinations/{destination}/suspend` | Merchant | Suspend a destination. |
| GET | `/api/merchant/orders` | Merchant | List only the merchant's own orders. Optional `search` accepts a parent or merchant order ID (up to 18 digits, optional leading `#`) and stays scoped to the merchant. |
| PATCH | `/api/merchant/order-items/{item}/status` | Merchant | Update own item preparation/cancellation state. |
| GET/POST | `/api/service-provider/services/{service}/slots` | Provider | List provider slots or create an exact future slot. |
| PATCH | `/api/service-provider/slots/{slot}/availability` | Provider | Toggle own slot availability. |
| GET | `/api/service-provider/bookings` | Provider | List own customer bookings. |
| PATCH | `/api/service-provider/bookings/{booking}/status` | Provider | Confirm or update an owned booking. |
| GET/POST | `/api/service-bookings` | Customer | Read own bookings or reserve an available slot. |
| GET | `/api/service-bookings/{booking}` | Customer | Read own booking and history. |
| PATCH | `/api/service-bookings/{booking}/cancel` | Customer | Cancel if the booking policy permits. |

## Administrator payment, refund, booking, and delivery routes

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/api/admin/payment-destinations` | Administrator | Review merchant destinations. |
| PATCH | `/api/admin/payment-destinations/{destination}/verify` | Administrator | Verify destination and record a verification reference. |
| PATCH | `/api/admin/payment-destinations/{destination}/reject` | Administrator | Reject a destination. |
| GET | `/api/admin/payment-obligations` | Administrator | Review merchant-specific payment obligations; optional `search` filters by parent or merchant order ID. |
| GET | `/api/admin/manual-payments` | Administrator | Review customer receipt claims; optional `search` filters by parent or merchant order ID. |
| PATCH | `/api/admin/payments/{payment}/manual-resolution` | Administrator | Match/reject a receipt claim against the merchant statement. |
| GET | `/api/admin/payment-refunds` | Administrator | Review refund records; optional `search` filters by parent or merchant order ID. |
| PATCH | `/api/admin/payment-refunds/{refund}/resolve` | Administrator | Record externally funded refund outcome/reference. |
| GET | `/api/admin/service-bookings` | Administrator | Read booking operations/audit view. |
| GET | `/api/admin/deliveries/eligible-orders` | Administrator | List prepared orders with required payment obligations settled. |
| GET | `/api/admin/deliveries/available-riders` | Administrator | List currently assignable riders. |
| POST | `/api/admin/orders/{order}/delivery` | Administrator | Assign an eligible order using `rider_id`. |
| PATCH | `/api/admin/deliveries/{delivery}/reassign` | Administrator | Reassign before pickup. |
| PATCH | `/api/admin/deliveries/{delivery}/cancel` | Administrator | Cancel before pickup. |
| GET | `/api/rider/deliveries` | Approved rider | Read only the authenticated rider's assignments. |
| PATCH | `/api/rider/deliveries/{delivery}/status` | Assigned rider | Advance a valid delivery state; failure/rejection requires a reason. |

The direct merchant payment routes record customer claims and administrator reconciliation; they do not invoke a live M-PESA API. Other administrator payment-obligation, manual-payment, and refund lists also accept the `search` filter. For deployment and operational constraints, see [PHASE_17_READINESS_REPORT.md](PHASE_17_READINESS_REPORT.md), [DEPLOYMENT_AND_RECOVERY_GUIDE.md](DEPLOYMENT_AND_RECOVERY_GUIDE.md), and [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).
