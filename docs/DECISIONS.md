# Delivery Operations Decisions

**Updated:** 2026-12-13

1. Delivery uses a dedicated `deliveries` row and does not add delivery stages to `orders.status` or `payments.status`.
2. An order is assignable only after successful payment and completion of every merchant order item.
3. One delivery row per order is enforced by a unique database constraint. Reassignment reuses the row and records both riders in history.
4. Riders have at most one active delivery. Assignment locks the order and selected rider and checks the active delivery set inside a transaction.
5. Reassignment and cancellation stop at pickup; rider progress follows validated transitions. Failed and rejected outcomes require a reason.
6. Delivery notifications use the existing Laravel notification integration. Notification errors are logged after the state transaction and do not roll back delivery state.
7. Tracking is status/history based. GPS and real-time location claims are out of scope.
8. Browser E2E uses disposable local accounts and data. A successful payment row used for workflow gating is explicitly a local simulation; it is not a real M-PESA transaction.
