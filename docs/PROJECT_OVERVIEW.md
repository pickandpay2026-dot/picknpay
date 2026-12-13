# PicknPay Project Overview

**Updated:** 2026-12-13

PicknPay is a Laravel API and Next.js marketplace for customers, merchants, service providers, administrators, and delivery riders. Customer orders retain the existing order and payment lifecycles. Delivery assignment is a separate lifecycle attached to an eligible, paid, merchant-prepared order.

## Current delivery capability

- Merchants continue to confirm and complete their own order items.
- Administrators assign eligible orders to approved, available riders and can reassign or cancel before pickup.
- Riders accept or reject assignments, confirm pickup, report progress, and record delivery outcomes.
- Customers see status-based tracking and delivery history on their own order details.
- Delivery events send Laravel notifications through the existing user notification/mail integration. GPS location tracking is not implemented.

## Verification status

Module 15 rider management remains **implemented but not fully verified** because the complete application/review/approval browser journey was not exercised. Module 16 delivery operations are implemented and automated tests pass; browser checks covered the local end-to-end delivery workflow using disposable data and a simulated local successful-payment record. See [the end-to-end report](END_TO_END_TEST_REPORT.md) for acceptance limits and exact results.
