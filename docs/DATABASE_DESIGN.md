# Database Design: Delivery Operations

**Updated:** 2026-12-13

## Tables and relationships

- `deliveries`: one row per order (`order_id` is unique), assigned rider, assigning administrator, lifecycle status, and optional exception reason. Foreign keys link to orders, riders, and users.
- `delivery_status_histories`: append-only transition records with prior/next status, prior/next rider when relevant, actor, reason, and timestamp. Foreign keys retain actor/rider references safely.
- `orders` has a `hasOne` delivery relationship; `riders` has many delivery rows over time.

Statuses are `assigned`, `accepted`, `rejected`, `picked_up`, `out_for_delivery`, `delivered`, `failed`, and `cancelled`. The active statuses are `assigned`, `accepted`, `picked_up`, and `out_for_delivery`. A terminal outcome releases the rider when they have no other active delivery.

The order and payment schema is unchanged by delivery operations. A successful payment and fully completed merchant items are required before assignment. Migrations are additive and have been applied to the local development database and the dedicated verification test database; no reset was used.
