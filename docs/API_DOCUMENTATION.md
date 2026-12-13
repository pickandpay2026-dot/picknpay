# API Documentation: Delivery Operations

**Updated:** 2026-12-13

All endpoints require an active authenticated account. Administrator routes additionally require `administrator`; rider routes require `delivery_rider` and an approved rider profile. Customer order tracking is restricted to the authenticated customer's orders.

| Method | Path | Role | Purpose |
|---|---|---|---|
| GET | `/api/admin/deliveries/eligible-orders` | Administrator | List paid, fully prepared orders awaiting assignment or eligible retry. |
| GET | `/api/admin/deliveries/available-riders` | Administrator | List approved active riders who are available and have no active delivery. |
| GET | `/api/admin/deliveries` | Administrator | List and filter delivery records, including history. |
| POST | `/api/admin/orders/{order}/delivery` | Administrator | Assign an eligible order; JSON: `rider_id`. |
| GET | `/api/admin/deliveries/{delivery}` | Administrator | Read delivery and full history. |
| PATCH | `/api/admin/deliveries/{delivery}/reassign` | Administrator | Reassign before pickup; JSON: `rider_id`, optional `reason`. |
| PATCH | `/api/admin/deliveries/{delivery}/cancel` | Administrator | Cancel before pickup; optional `reason`. |
| GET | `/api/rider/deliveries` | Approved rider | List only the signed-in rider's assignments and history. |
| PATCH | `/api/rider/deliveries/{delivery}/status` | Assigned rider | Set a valid next status; rejected/failed require a `reason`. |

Customer `GET /api/orders` and `GET /api/orders/{order}` include an owner-scoped delivery summary; detail includes transition history. Merchant order listing/detail includes the relevant delivery status and assigned rider summary.

Invalid eligibility or transitions return validation/conflict errors. A rider cannot read or update another rider's assignment.
