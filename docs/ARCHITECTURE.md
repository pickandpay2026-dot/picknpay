# Architecture

**Updated:** 15 December 2026

The current source architecture, domain boundaries, transaction controls, PWA behavior, and deployment boundary are documented in [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md). That document supersedes this delivery-only summary.

At a high level, the Next.js client calls the Laravel API with Sanctum bearer tokens. Role middleware and server-side ownership checks protect customer, merchant, provider, rider, and administrator actions. PostgreSQL stores marketplace records, merchant-specific payment obligations, refund outcomes, service slots/bookings, and separate delivery histories.
