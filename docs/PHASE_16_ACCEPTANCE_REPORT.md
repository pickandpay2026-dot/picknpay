# PicknPay Phase 16 Acceptance Report

**Completed:** 15 December 2026  
**Environment:** Local Next.js production build, Laravel API, and isolated PostgreSQL verification database  
**Decision:** Prototype 1 acceptance passes for the confirmed scope. Production launch readiness remains open.

## Acceptance result

Phase 16 verified current cross-role journeys in Chromium, corrected two P1 payment form defects, completed responsive/PWA checks, and updated project status and launch documents. No live payment, merchant refund transfer, production migration, or production deployment was performed.

## Acceptance matrix

| Area | Result | Evidence |
|---|---|---|
| Public discovery and responsive behavior | PASS | Seven public/auth routes at 1440x900, 1366x768, 768x1024, 390x844, and 360x800; 35/35 checks passed without horizontal overflow. |
| Merchant onboarding and catalog | PASS | Two merchant applications, shop approvals, product approvals, and synthetic payment destination verifications completed through browser UI. |
| Multi-merchant checkout | PASS | Two merchants generated two payable obligations; test subtotal and total were KSh 400.00. No platform service fee was added; delivery fee was disclosed as excluded. |
| Receipt reconciliation | PASS after fixes | Customer receipt submissions, admin verification of one synthetic receipt, and rejection of a second synthetic claim completed. |
| Cancellation/refund lifecycle | PASS | After partial merchant payment, unpaid obligation was voided; parent remained cancellation_pending until the admin recorded the merchant-funded refund outcome; parent then became cancelled. |
| Service booking | PASS | Provider-defined exact future slot, customer request, provider confirmation, and customer cancellation more than 24 hours before start. |
| Rider/delivery | PASS | Rider onboarding/availability, optional preference, admin fallback assignment, merchant preparation, rider progress, and delivered tracking. |
| Admin endpoint role gate | PASS, targeted check | Authenticated admin received 200 from the eligible-deliveries endpoint; customer, merchant, provider, and rider accounts each received 403. This checks one protected endpoint, not the full permission matrix. |
| PWA/offline shell | PASS | Manifest, service worker, offline page, and icons returned HTTP 200; offline navigation fell back correctly; cache held only the offline page and public SVG icon. |
| Automated checks | PASS | 166 backend tests / 874 assertions; frontend lint; production build with 43 routes. |

Browser checks recorded no JavaScript runtime exceptions. They used headless Chromium and do not replace actual-device installation, formal accessibility testing, other-browser coverage, load testing, or race testing.

## Defects found and resolved

| Severity | Defect | Resolution |
|---|---|---|
| P1 | Editing the receipt number could clear the customer's prefilled payment phone, so the API received no phone. | Receipt form now merges edits over the phone and receipt defaults. Browser submission then succeeded. |
| P1 | Entering the admin statement reference cleared the prefilled receipt, amount, and destination, blocking verification. | Review form state and submit payload retain their defaults. Browser verification and rejection then completed. |
| P2 copy | Two order views described delivery-ready goods as "Ready for collection". | Updated to "Ready for delivery". |

No confirmed P0 or P1 defect remains from the completed Phase 16 checks.

## Remaining P2/P3 improvements

- Catalog prices allow fractional KSh values, while manual merchant obligations currently require whole-KSh totals. Warn or validate before checkout, or define and implement a fractional-KSh reconciliation policy.
- Merchant screens use a merchant-order identifier while customer/admin views use the parent order identifier. Display both identifiers in operational views to simplify cross-role lookup.
- Add real-device PWA installation, formal keyboard/screen-reader/accessibility checks, and supported-browser testing.
- Decide and implement a delivery fee before public launch. No rate or payer was invented in this phase.

## Production boundary

The prototype uses manually verified merchant payment claims and externally funded refunds. The test database marked synthetic scenarios paid/refunded only to exercise state transitions; no real account, provider, or funds were involved. Production still requires the gates in [PRODUCTION_READINESS_CHECKLIST.md](PRODUCTION_READINESS_CHECKLIST.md) and [DEPLOYMENT_AND_RECOVERY_GUIDE.md](DEPLOYMENT_AND_RECOVERY_GUIDE.md).
