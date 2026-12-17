# PicknPay Prototype 1 Decisions

**Updated:** 15 December 2026

## Product and money

1. Product orders use delivery only; pickup is out of scope.
2. No platform service fee is charged in Prototype 1.
3. A delivery-fee amount/calculation has not been approved. The current order total excludes a delivery fee; settle the fee and customer disclosure before launch.
4. Product obligations are paid directly to each merchant using a verified PayBill/Till destination. Customers submit receipt claims; administrators verify against merchant statements.
5. Merchants fund refunds externally. Administrators record the outcome/reference; PicknPay does not transfer refund funds.
6. A customer may cancel after partial payment. Unpaid obligations are voided and partial refunds are allowed. Parent status remains `cancellation_pending` until each required refund is recorded.
7. Provider service prices may be displayed, but Prototype 1 does not collect payment for service bookings.

## Service bookings

1. Providers create exact future slots for their listings; the slot duration must match the service duration.
2. A new booking is pending until the provider confirms it.
3. A customer can cancel a confirmed booking until 24 hours before its start.
4. Slots cannot overlap and can be reserved once; ownership and status changes are recorded.

## Rider and delivery operations

1. Delivery has its own `deliveries` row and status history; it does not merge delivery states into payments.
2. Customer rider choice is optional and records a preference only; it does not reserve capacity. An administrator selects/reselects an eligible rider at assignment time.
3. Assignment requires merchant preparation and all active payment obligations to be settled; legacy orders require a successful legacy payment.
4. One delivery per parent order is enforced. Assignment/reassignment uses transactions and checks rider capacity.
5. Reassignment and cancellation stop at pickup. Rider progress follows validated transitions; rejected/failed outcomes require a reason.
6. Delivery notifications are best effort. Status/history is the tracking source; GPS/live location is out of scope.
7. The historical browser E2E used a simulated local successful-payment record. It was not a real M-PESA transaction.
