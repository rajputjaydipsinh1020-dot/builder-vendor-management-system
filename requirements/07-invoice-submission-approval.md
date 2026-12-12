# 07 – Invoice Submission & Approval

| Field | Value |
|---|---|
| Module code | `APPR` |
| Actors | Vendor (submits, tracks status), Builder (reviews, approves/rejects) |
| Source lines | Vendor: "Submit the invoice to the builder." · "View invoice approval status." · Builder: "View purchases submitted by vendors." · "Approve or reject purchase invoices." · Technical: "Invoice information synchronized between builder and vendor accounts." |
| Related modules | [05](05-purchase-invoice-creation.md), [06](06-payment-recording.md), [08](08-builder-financial-summary.md), [09](09-non-functional.md) |

## 1. Overview

The vendor submits the invoice. It goes straight to the builder who owns the house, with approval status **Pending**. The builder reviews it and **Approves** or **Rejects** it (a reason is needed to reject). Both parties read the same invoice record, so status, totals and payments always match on both sides.

### Approval status flow

```
          submit                approve
 (new) ───────────▶ PENDING ───────────▶ APPROVED  (final)
                       │
                       │ reject (reason required)
                       └───────────────▶ REJECTED  (final)
```

## 2. Requirements

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-APPR-01 | Vendor submits invoice to builder | "Submit invoice" saves the invoice with status **Pending** for the house's builder and opens the new invoice page, which shows the invoice number. | Must | Vendor – Submit |
| REQ-APPR-02 | Confirm before submit | After the form passes validation, a summary dialog (house, product count, total, paid, outstanding) asks the vendor to confirm. Cancel keeps the form as entered. | Should | Implied (prevent mistakes) |
| REQ-APPR-03 | Builder views purchases from vendors | `/builder/invoices` lists invoices for the builder's houses only: invoice no., date, house, vendor, total, paid, balance, payment status, approval status. Newest first; the latest 200 matching invoices are shown. | Must | Builder – View purchases |
| REQ-APPR-04 | Filter purchases | Builder can filter by approval status (tabs) and by house (`?house=`, linked from the house page), and search (`?q=`) by invoice number, house name or vendor name. Filters combine; "Clear" resets search and house. The vendor list has the same tabs and search (by invoice number, house or builder). | Should | Implied (many invoices) |
| REQ-APPR-05 | Builder views invoice detail | Detail shows vendor, house, all product lines, totals, payment status and payment history, approval status, review date and the rejection reason. | Must | Builder – View purchases |
| REQ-APPR-06 | Builder approves an invoice | "Approve" (then confirm) on a **Pending** invoice sets status **Approved** and stores `reviewed_at` (the reviewer is always the house owner, `builder_id`). | Must | Builder – Approve |
| REQ-APPR-07 | Builder rejects an invoice | "Reject" (then confirm) on a **Pending** invoice needs a reason (5–500 characters after trimming), sets status **Rejected** and stores the reason (`rejection_remarks`) and `reviewed_at`. Checked in the browser, the API (`validateReview`) and the RPC. | Must | Builder – Reject |
| REQ-APPR-08 | Final decisions are locked | Approved/Rejected invoices cannot be approved/rejected again, and their items/total cannot be edited by anyone. | Must | Business integrity |
| REQ-APPR-09 | Vendor views approval status | `/vendor/invoices` lists the vendor's invoices with approval status badges (Pending = amber, Approved = green, Rejected = red) and the rejection reason when rejected. | Must | Vendor – View approval status |
| REQ-APPR-10 | Vendor sees only own invoices | A vendor sees only invoices they created, never other vendors' invoices. | Must | Technical – Data protection |
| REQ-APPR-11 | Synchronized invoice information | Builder and vendor views read the same `invoices` / `invoice_items` / `payments` rows (no copies). A change by one side shows for the other side on the next page load. **Out of scope:** live push via Supabase Realtime. | Must | Technical – Synchronized |
| REQ-APPR-12 | Pending count on dashboards | Builder dashboard shows the count and amount of Pending invoices and the Rejected count. Vendor dashboard shows submitted, awaiting approval (count + amount) and rejected counts. | Should | Implied |

## 3. Business rules and validations

- Only the builder who owns the invoice's house can approve/reject (API `authorize("builder")` + RPC `review_invoice` checks `builder_id = auth.uid()`).
- Status changes go through the RPC, which locks the row and checks the current status is `pending` (avoids two tabs acting at once).
- Only the vendor who created an invoice can see it on the vendor side. Builders see invoices for their own houses only.
- The vendor cannot edit items after submission. To correct a rejected invoice, the vendor submits a new invoice (see README assumptions).
- Payment status ([06](06-payment-recording.md)) and approval status are separate fields.

## 4. Test cases

| TC ID | Linked REQ | Title | Preconditions | Steps | Test data | Expected result | Type | Priority | Status | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-APPR-001 | REQ-APPR-01 | Vendor submits an invoice | Valid invoice form filled | Click "Submit invoice", confirm | – | Invoice page opens with its number (e.g. INV-000042); status **Pending** in vendor list | Positive | High | Not Run | |
| TC-APPR-002 | REQ-APPR-02 | Cancel in confirm dialog | Valid invoice form | Click Submit, then Cancel | – | Nothing saved; form kept as entered | Positive | Low | Not Run | |
| TC-APPR-003 | REQ-APPR-03, REQ-APPR-11 | Builder sees the submitted invoice | TC-APPR-001 done for Builder A's house | Log in as Builder A → Invoices | – | Invoice listed with the same number, total, payment status and **Pending** | Positive | High | Not Run | |
| TC-APPR-004 | REQ-APPR-03 | Builder does not see other builders' invoices | Invoices exist for Builder A and B houses | Log in as Builder B → Invoices | – | Only invoices for B's houses | Security | High | Not Run | |
| TC-APPR-005 | REQ-APPR-05 | Builder views invoice detail | Pending invoice | Open the invoice | – | All product lines, totals, payment info and vendor details shown correctly | Positive | High | Not Run | |
| TC-APPR-006 | REQ-APPR-06 | Builder approves | Pending invoice | Click "Approve", confirm | – | Status **Approved**; reviewed date shown; buttons hidden | Positive | High | Not Run | |
| TC-APPR-007 | REQ-APPR-07 | Builder rejects with a reason | Pending invoice | Click "Reject", enter a reason, confirm | "Rate mismatch with PO" | Status **Rejected**; reason saved | Positive | High | Not Run | |
| TC-APPR-008 | REQ-APPR-07 | Reject without a reason | Pending invoice | Click "Reject" with the reason empty, then with "  ab  " | – | "Enter a rejection reason (at least 5 characters)…"; no dialog; status unchanged. RPC also refuses (SQL test) | Negative | High | Not Run | |
| TC-APPR-009 | REQ-APPR-08 | Approve an already rejected invoice | Rejected invoice | `POST /api/invoices/<id>/review` with decision approved | – | Error "This invoice has already been reviewed"; stays Rejected | Negative | High | Not Run | |
| TC-APPR-010 | REQ-APPR-08 | Approve twice from two tabs | Pending invoice open in 2 tabs | Approve in tab 1, then Reject in tab 2 | – | Tab 2 gets "This invoice has already been reviewed"; final status Approved | Negative | Medium | Not Run | |
| TC-APPR-011 | REQ-APPR-08 | Items locked after approval | Approved invoice | Vendor/builder tries to update `invoice_items` via API | – | Denied | Security | High | Not Run | |
| TC-APPR-012 | REQ-APPR-09, REQ-APPR-11 | Vendor sees Approved | TC-APPR-006 done | Vendor opens My invoices | – | Green **Approved** badge | Positive | High | Not Run | |
| TC-APPR-013 | REQ-APPR-09, REQ-APPR-11 | Vendor sees Rejected with reason | TC-APPR-007 done | Vendor opens the invoice | – | Red **Rejected** badge and "Rate mismatch with PO" | Positive | High | Not Run | |
| TC-APPR-014 | REQ-APPR-10 | Vendor cannot see another vendor's invoice | Vendor 1 and Vendor 2 each have invoices | Vendor 2 opens `/vendor/invoices/<vendor1-invoice-id>` | – | 404 / Not found | Security | High | Not Run | |
| TC-APPR-015 | REQ-APPR-06 | Builder cannot approve an invoice for another builder's house | Builder B logged in | Call `review_invoice` / the review API with Builder A's invoice ID | – | "Invoice not found"; status unchanged | Security | High | Not Run | |
| TC-APPR-016 | REQ-APPR-06 | Vendor cannot approve own invoice | Vendor logged in | `POST /api/invoices/<id>/review` and `update invoices set status` via the Supabase client | – | API 403; direct update denied (no update grant) | Security | High | Not Run | |
| TC-APPR-017 | REQ-APPR-04 | Filter by status | Mixed statuses exist | Builder filters "Pending" | – | Only Pending invoices shown | Positive | Medium | Not Run | |
| TC-APPR-018 | REQ-APPR-04 | Filter by house, search by vendor / number | Invoices across houses/vendors | 1. House page → "View all invoices" (`?house=`)<br>2. Search "Patel"<br>3. Search "INV-000001" | – | List narrows correctly each time; status tabs keep the filters | Positive | Low | Not Run | |
| TC-APPR-019 | REQ-APPR-11 | Payment update reaches builder | Partial approved invoice | Vendor records a later payment; builder refreshes | – | Builder sees the new paid/outstanding values | Positive | High | Not Run | |
| TC-APPR-020 | REQ-APPR-11 | Live status update (if Realtime on) | Vendor list open | Builder approves in another browser | – | Vendor badge changes without a manual refresh | Positive | Low | N/A | Out of scope: no Realtime (REQ-APPR-11) |
| TC-APPR-021 | REQ-APPR-12 | Dashboard counts | 2 pending, 1 approved, 1 rejected | Open both dashboards | – | Counts match | Positive | Low | Not Run | |
| TC-APPR-022 | REQ-APPR-03 | Empty purchases list | Builder with no invoices | Open Invoices | – | Friendly empty state message | UI | Low | Not Run | |
