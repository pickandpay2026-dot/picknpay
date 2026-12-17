# Staff Payment and Refund Rehearsal

**Scope:** Prototype 1 manual merchant M-PESA receipt review and merchant-funded refunds.  
**Environment:** Use only a controlled staging/test environment and synthetic accounts. Never use real receipt data for rehearsals or mark a live payment successful without matching the merchant's external statement.

## Roles and records

- Customer submits a receipt number and payer phone for one merchant order.
- Merchant owns the payment destination and funds any refund outside PicknPay.
- Administrator verifies the destination, matches receipt claims, and records refund evidence.
- Every case must be located by both the parent order ID and merchant order ID. Record both with the merchant name, payment/obligation ID, and refund ID where applicable.

## Correct payment confirmation

1. Open the customer's order and the corresponding merchant order. Confirm that each ID and merchant name match the case being reviewed.
2. Open the payment claim. Compare the normalized receipt number, exact KSh amount, payer phone, merchant destination number, destination type, and merchant statement entry.
3. Confirm the receipt is not already recorded for another obligation and that the obligation has no other successful payment.
4. Enter the statement reference and concise notes that identify the checked statement/date. Verify only when every required value matches exactly.
5. Confirm the receipt, payment, obligation, and order show their expected statuses. The resolution reference, notes, administrator, and time remain in the audit record.

Never approve from a customer screenshot alone. Never use an administrator override to bypass a mismatched receipt, amount, destination, duplicate, or unresolved payment attempt.

## Incorrect, duplicate, underpaid, or overpaid receipt

- **Incorrect receipt reference or destination:** Do not verify. Reject the claim with a reason and a statement reference; leave the obligation unpaid so the customer can submit a corrected claim.
- **Duplicate receipt:** Do not create a second successful payment. The same receipt reference is rejected across obligations. Check the existing receipt record and escalate suspected fraud or a mistaken submission.
- **Underpayment:** Do not verify a lower amount. The app requires the exact obligation amount. Reject the attempt and record the discrepancy. A merchant/customer must resolve the balance outside the app before a new exact claim is submitted.
- **Overpayment:** Do not verify a higher amount and do not split/round the recorded obligation. Reject or leave the claim unresolved while finance contacts the merchant. Any excess return must be separately authorized and evidenced by the merchant; Prototype 1 does not provide an overpayment ledger.
- Record all rejected attempts with a reason that avoids sensitive account credentials. Do not delete the original claim.

## Partial and full refunds

1. Confirm the parent and merchant order IDs, successful payment, cancellation reason, remaining unrefunded payment balance, and exact pending refund amount.
2. For an item cancellation after payment, confirm the refund corresponds to that merchant's cancelled item. Prototype 1 records partial refunds in exact cents; no amount is rounded.
3. Contact the merchant through the approved business channel and request external proof of the refund amount and recipient. PicknPay does not transfer funds.
4. After matching the external evidence, record the refund receipt/statement reference and notes in the admin refund record. Confirm the refund ID, amount, administrator, and timestamp.
5. For a full customer cancellation, verify every paid merchant refund separately. Unpaid obligations must be cancelled. Keep the parent order in `cancellation_pending` until all required paid amounts have confirmed refunds.
6. Confirm that a partial item refund leaves the remaining paid obligation usable, while a full refund moves the obligation to `refunded`. Do not mark a parent cancellation complete while any required refund is pending.

If the merchant has not sent the refund, leave it pending. If the external refund is rejected or reversed, do not record it as confirmed; escalate and keep the order/refund state open for reconciliation.

## Cancelled orders and disputed transactions

- Before any payment succeeds, cancellation voids the unpaid obligations and restores eligible stock.
- After one or more merchant payments succeed, unpaid obligations are voided and the parent cancellation remains pending until every required refund is confirmed.
- If a receipt is disputed, a statement is unavailable, payment status is ambiguous, or a late external success appears after cancellation, pause verification and cancellation completion. Preserve the current states and escalate to the finance owner.
- Never retry, reverse, or claim a live external payment based only on a browser timeout or customer assertion.

## Administrator overrides and audit

Prototype 1 has no free-form financial state override. The administrator resolution endpoint requires the exact receipt, amount, destination, and a statement reference. Refund confirmation requires an external refund reference. Mismatches are validation failures; operators must not edit database rows or bypass these checks.

The audit trail should retain the original submission, resolution/rejection status, reference, notes, resolving administrator, and timestamp. If a correction is necessary, record a new linked event/reference using the approved operational process; do not erase the prior decision. Limit notes to relevant facts and do not copy passwords, PINs, full account credentials, or unnecessary customer data.

## Rehearsal checklist

Run these cases with synthetic data and record the case IDs, expected result, actual result, operator, and evidence location:

- Correct receipt and exact amount verified against the merchant statement.
- Wrong receipt and wrong destination rejected without changing the obligation to paid.
- Duplicate receipt rejected across two merchant obligations.
- Underpayment and overpayment rejected; no partial credit or automatic excess refund is created.
- Partial merchant item refund recorded in exact cents; remaining obligation can continue.
- Full parent cancellation waits for all merchant-funded refund records.
- Refund reference mismatch, duplicate resolution, and attempted repeated resolution are refused or remain idempotent.
- Disputed/ambiguous transaction remains unresolved and is escalated.
- Authorized administrator action is visible in the audit fields; a merchant/customer cannot resolve another party's claim.

Do not complete the operational launch gate until a named finance owner has rehearsed the workflow and approved the external overpayment/dispute process.
