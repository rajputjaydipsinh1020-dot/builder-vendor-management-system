# 06 – Payment Recording

| Field | Value |
|---|---|
| Module code | `PAY` |
| Actor | Vendor (records), Builder (views) |
| Source lines | Vendor: "Record full, partial or unpaid transactions." |
| Related modules | [05 – Invoice Creation](05-purchase-invoice-creation.md), [08 – Builder Financial Summary](08-builder-financial-summary.md) |

## 1. Overview

For each invoice the vendor records how much has been paid: **Full**, **Partial** or **Unpaid**. The amount paid, the outstanding balance and the payment status are stored with the invoice. Both the vendor and the builder see them, and they feed the builder's financial summary.

## 2. Definitions

| Term | Formula / rule |
|---|---|
| Invoice total | Sum of line totals ([05](05-purchase-invoice-creation.md)) |
| Amount paid | Sum of recorded payments for the invoice |
| Outstanding balance | `invoice total − amount paid` |
| Payment status **Paid** (Full) | `amount paid = invoice total` |
| Payment status **Partial** | `0 < amount paid < invoice total` |
| Payment status **Unpaid** | `amount paid = 0` |

## 3. Requirements

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-PAY-01 | Choose payment type on the invoice | Invoice form has a payment status select: **Fully paid**, **Partially paid**, **Unpaid** (stored as `paid`, `partially_paid`, `unpaid`). | Must | Vendor – "full, partial or unpaid" |
| REQ-PAY-02 | Full payment | Choosing Full sets amount paid = invoice total automatically (read-only) and outstanding = 0. | Must | Vendor – "full" |
| REQ-PAY-03 | Partial payment | Choosing Partial requires an amount paid with `0 < amount < invoice total`. Outstanding = total − amount, shown live. | Must | Vendor – "partial" |
| REQ-PAY-04 | Unpaid | Choosing Unpaid sets amount paid = 0 and outstanding = invoice total. | Must | Vendor – "unpaid" |
| REQ-PAY-05 | Payment details | A later payment takes an optional note (up to 200 characters, e.g. "UPI ref 1234"); the payment time is recorded automatically (`paid_at`). **Out of scope:** a separate payment date, mode list and reference field (simplified: the note holds them). | Should | Implied (transaction record) |
| REQ-PAY-06 | Status stored and kept consistent | `amount_paid` is updated only by the RPCs, in the same transaction as the payment row. `outstanding_balance` and `payment_status` are generated columns, so they can never disagree with the amounts. DB constraint: `0 ≤ amount_paid ≤ total_amount`. | Must | Technical – Data integrity |
| REQ-PAY-07 | Payment status visible to both parties | Payment status, amount paid and outstanding show on the vendor's invoice list/detail and the builder's purchase list/detail. | Must | Technical – Synchronized |
| REQ-PAY-08 | Record a later payment | Vendor can add another payment (RPC `record_payment`) to an invoice that is Partial/Unpaid and not rejected, until it is fully paid. Status recalculates. Payment history is listed on the invoice. | Should | Implied (partial → full over time) |
| REQ-PAY-09 | Payment change total recalculation | If invoice items change before submission, Full stays equal to the new total, and a Partial amount that is now ≥ total shows an error. | Must | Validation |

## 4. Business rules and validations

- Amount paid: number, 2 decimals, `≥ 0`, `≤ invoice total`.
  - Partial: `> 0` and `< total` → otherwise "Enter the amount already paid." / "A part payment must be less than the invoice total."
  - Later payment: `> 0` and `≤ outstanding` → otherwise "Payment is more than the outstanding balance."
- Payments cannot be added to **Rejected** invoices.
- Payments are stored in a `payments` table (`invoice_id`, `amount`, `note`, `recorded_by`, `paid_at`). Invoice `amount_paid` is the sum, kept in sync by the RPC in the same transaction (with a row lock, so two payments at once cannot overpay).
- Recording a payment does **not** change the approval status ([07](07-invoice-submission-approval.md)). The two statuses are separate.

## 5. Test cases

| TC ID | Linked REQ | Title | Preconditions | Steps | Test data | Expected result | Type | Priority | Status | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-PAY-001 | REQ-PAY-01, REQ-PAY-02 | Full payment | Invoice total 38,000 | Choose "Fully paid", submit | – | Paid 38,000.00, outstanding 0.00, status **Paid** | Positive | High | Not Run | |
| TC-PAY-002 | REQ-PAY-03 | Partial payment | Invoice total 38,000 | Choose "Partially paid", amount 15,000, submit | 15000 | Paid 15,000.00, outstanding 23,000.00, status **Partial** | Positive | High | Not Run | |
| TC-PAY-003 | REQ-PAY-04 | Unpaid | Invoice total 38,000 | Choose "Unpaid", submit | – | Paid 0.00, outstanding 38,000.00, status **Unpaid** | Positive | High | Not Run | |
| TC-PAY-004 | REQ-PAY-03 | Partial amount equals total | Total 38,000 | Partial, amount 38,000 | 38000 | "A part payment must be less than the invoice total." (use Fully paid) | Negative | High | Not Run | |
| TC-PAY-005 | REQ-PAY-03 | Partial amount above total | Total 38,000 | Partial, amount 40,000 | 40000 | "A part payment must be less than the invoice total."; not saved | Negative | High | Not Run | |
| TC-PAY-006 | REQ-PAY-03 | Partial amount zero / empty | Total 38,000 | Partial, amount 0 or empty | 0 | Validation error | Negative | High | Not Run | |
| TC-PAY-007 | REQ-PAY-03 | Negative amount | – | Partial, amount -100 | -100 | Validation error | Negative | Medium | Not Run | |
| TC-PAY-008 | REQ-PAY-06 | Tampered amount above total via API | Logged in as vendor | Send amountPaid 99,999 with status partially_paid for a 38,000 invoice directly | – | Rejected by API validation and again by the RPC / DB CHECK constraint | Security | High | Not Run | |
| TC-PAY-009 | REQ-PAY-02, REQ-PAY-09 | Full follows the total | Full chosen | Add another product row | +1,000 | Amount paid updates to the new total | Positive | Medium | Not Run | |
| TC-PAY-010 | REQ-PAY-09 | Partial becomes invalid after removing a row | Partial 30,000 on a 42,000 total | Remove a row so the total becomes 25,000 | – | Error on amount paid; cannot submit | Negative | Medium | Not Run | |
| TC-PAY-011 | REQ-PAY-05 | Future payment date | Full chosen | Pick a payment date tomorrow | – | "Payment date cannot be in the future" | Negative | Low | N/A | Removed: no payment date field; `paid_at` is set by the database (REQ-PAY-05) |
| TC-PAY-012 | REQ-PAY-07 | Builder sees payment info | Vendor submitted Partial invoice | Builder opens Purchases | – | Shows Partial, paid 15,000, outstanding 23,000 | Positive | High | Not Run | |
| TC-PAY-013 | REQ-PAY-08 | Record a later payment to finish payment | Partial invoice, outstanding 23,000 | Vendor adds a payment of 23,000 | 23000 | Status → **Paid**, outstanding 0; history shows 2 payments | Positive | Medium | Not Run | |
| TC-PAY-014 | REQ-PAY-08 | Later payment above outstanding | Outstanding 23,000 | Add a payment of 25,000 | 25000 | "Payment is more than the outstanding balance." | Negative | Medium | Not Run | |
| TC-PAY-015 | REQ-PAY-08 | No payment on a rejected invoice | Invoice rejected | Try to add a payment | – | Payment form hidden; API call denied ("Payments cannot be added to a rejected invoice") | Negative | Medium | Not Run | |
| TC-PAY-016 | REQ-PAY-08 | No payment on a fully paid invoice | Invoice Paid | Look for "Add payment" | – | Payment form hidden | Negative | Low | Not Run | |
| TC-PAY-017 | REQ-PAY-06 | Payment does not change approval | Approved invoice, Partial | Add a payment | – | Approval stays **Approved**; payment status changes | Positive | Medium | Not Run | |
