# Architecture

**Updated:** 2026-12-13

The web client is Next.js App Router and calls the Laravel API using Sanctum bearer tokens. Role middleware protects administrator, merchant, customer, and rider routes. The API owns eligibility, authorization, state transitions, locking, and status history; UI controls do not establish permission.

## Delivery workflow

`DeliveryWorkflowService` owns assignment, reassignment, rider transitions, cancellation, history writes, rider availability, and best-effort notifications. Operations use database transactions and row locks. `DeliveryController` exposes role-protected operations and shapes separate administrator, rider, and customer payloads to limit private information. Customer and merchant order controllers expose only the delivery details relevant to their owner/merchant.

Delivery is separate from `Order.status` and `Payment.status`. Assignment requires a completed order, at least one order item, all items completed, and a successful payment. A unique delivery `order_id` prevents duplicate delivery rows. Active delivery states prevent one rider receiving conflicting work.

Notifications use Laravel's existing `Notifiable` integration. GPS, live location, and external map services are not part of this module.
