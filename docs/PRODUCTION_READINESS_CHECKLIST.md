# Production Readiness Checklist

**Status:** Not ready for production launch.  
Prototype 1 acceptance is separate: the confirmed local workflows passed Phase 16.

## Product and financial rules

- [ ] Approve delivery-fee payer, basis, rounding, coverage, disclosure, and cancellation/refund treatment. See [DELIVERY_FEE_POLICY_DECISIONS.md](DELIVERY_FEE_POLICY_DECISIONS.md).
- [ ] Decide whether fractional catalog prices may remain when direct merchant payment obligations require whole-KSh merchant subtotals, or whether catalog prices must be whole KSh. Current checkout validation blocks non-whole-KSh merchant subtotals before side effects and does not round.
- [x] No platform service fee in Prototype 1.
- [x] Delivery-only checkout; rider choice is optional with administrator fallback.
- [x] Provider-defined exact slots; providers confirm bookings; confirmed-booking cancellation closes 24 hours before start.
- [x] Merchant-funded refunds are recorded by administrators; unpaid obligations are voided; parent cancellation waits for required refunds.
- [ ] Approve operational owner, escalation path, staffing, and audit procedure for destination verification, statement matching, refund recording, and delivery exceptions.
- [ ] Decide whether live Daraja payments or service-booking payments are a later milestone. They are not in the verified workflow.

## Application and security

- [x] Backend role/ownership and workflow checks pass the current feature suite.
- [ ] Perform an independent production security review of authorization, rate limits, session/token handling, input validation, file uploads, logging, and dependency advisories.
- [ ] Generate and store unique production secrets outside source control; verify production environment flags and debug settings.
- [x] CORS requires an explicit origin list and has no wildcard pattern.
- [ ] Configure HTTPS, secure cookies, the exact production CORS origin list, trusted proxy settings, and production frontend API origin.
- [ ] Choose a Sanctum bearer-token lifetime and renewal/re-authentication policy; the current configuration has no token expiration.
- [ ] Confirm `DB_SEARCH_PATH` is correct and consistent for API, queue, scheduler, migrations, and operator commands; default is `public`.
- [ ] Define admin provisioning, MFA/password policy, least privilege, and recovery access.
- [ ] Confirm privacy/retention rules for contact, payment claims, delivery addresses, and provider/rider records.

## Data and deployment

- [x] Rehearse a clean PostgreSQL schema install locally: 25 migrations applied, then a second pass reported nothing pending.
- [ ] Rehearse an upgrade from a production-like copy of the intended schema/data; the local clean install does not validate existing-data upgrade behavior.
- [ ] Back up PostgreSQL and uploaded files before release; perform and document a restore test.
- [ ] Define rollback behavior for each migration; do not rely on automatic down-migrations for production recovery.
- [ ] Configure durable database, session, cache, storage, mail, and queue services for the selected host.
- [ ] Set ownership, permissions, storage links, log rotation, and disk-space alerts.
- [ ] Record deployment owner, release window, rollback authority, RPO, and RTO.

## Operations and observability

- [ ] Configure error reporting, structured logs, uptime/health monitoring, capacity monitoring, and alert routing.
- [x] Laravel health endpoint `/up` is available; external monitoring and alerts remain unconfigured.
- [ ] Define incident response for stuck receipts, ambiguous payment claims, partial payments, pending refunds, rider unavailability, and failed deliveries.
- [ ] Train staff to match receipt, exact amount, phone, and destination against merchant statements before payment verification.
- [ ] Train staff to record refunds only after checking the merchant's external evidence. PicknPay does not transfer funds.
- [ ] Rehearse duplicate receipt, wrong amount/destination, partial refund, cancellation-pending, rider rejection/unavailability, and recovery cases with synthetic data.

## User experience and acceptance

- [x] 35 responsive route/viewport checks and 3 PWA/offline checks pass in Chromium.
- [x] Eight Phase 17 browser searches passed for parent and merchant IDs across customer, merchant, administrator receipt, and refund views.
- [ ] Perform supported-browser and real-device responsive checks.
- [ ] Perform formal keyboard, screen-reader, contrast, and accessibility checks.
- [ ] Verify installation and offline fallback on supported devices. Offline shopping and account workflows are not supported.
- [ ] Confirm delivery-fee and manual-payment limitations are clear at product, checkout, and order stages.
- [ ] Repeat acceptance against a production-like staging deployment with synthetic data and approved operational scripts.

## Release decision

Do not mark production ready until unchecked release gates have named owners and completion evidence. Current test results prove the local Prototype 1 workflow; they do not certify production infrastructure, live payments, or recovery capability.
