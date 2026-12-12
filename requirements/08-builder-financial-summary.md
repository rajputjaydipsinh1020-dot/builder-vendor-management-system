# 08 – Builder Financial Summary

| Field | Value |
|---|---|
| Module code | `SUM` |
| Actor | Builder (Vendor gets a similar summary of their own invoices as a Should) |
| Source lines | Builder: "View total purchases, paid amounts and outstanding balances." |
| Related modules | [06 – Payment Recording](06-payment-recording.md), [07 – Submission & Approval](07-invoice-submission-approval.md) |

## 1. Overview

The builder dashboard shows three main figures: **Total purchases**, **Total paid** and **Total outstanding**. A breakdown per house (and per vendor) shows where the money is going. All figures are calculated in the database from the live invoice and payment records, so they always match the invoice lists.

## 2. Calculation rules

| Figure | Formula | Invoices included |
|---|---|---|
| Total purchases | Σ `total_amount` | **Approved** invoices |
| Total paid | Σ `amount_paid` | **Approved** invoices |
| Total outstanding | Σ (`total_amount − amount_paid`) = Total purchases − Total paid | **Approved** invoices |
| Pending review (shown separately) | Count and Σ `total_amount` | **Pending** invoices |
| Rejected | Count only (amount not in totals) | **Rejected** invoices |

> **Assumption:** only approved invoices count as real purchases. Pending amounts appear in a separate "Awaiting approval" card so the builder still sees what is coming. Rejected invoices are left out of the money totals. See README → Assumptions.

### Worked example (Builder A)

| Invoice | House | Approval | Total | Paid | Outstanding |
|---|---|---|---|---|---|
| INV-1 | Green Villa A1 | Approved | 38,000.00 | 38,000.00 | 0.00 |
| INV-2 | Green Villa A1 | Approved | 155,000.00 | 50,000.00 | 105,000.00 |
| INV-3 | Green Villa A2 | Approved | 4,351.50 | 0.00 | 4,351.50 |
| INV-4 | Green Villa A2 | Pending | 12,000.00 | 2,000.00 | 10,000.00 |
| INV-5 | Green Villa A1 | Rejected | 9,000.00 | 0.00 | 9,000.00 |

Expected dashboard: **Total purchases 197,351.50 · Paid 88,000.00 · Outstanding 109,351.50 · Awaiting approval 1 invoice / 12,000.00 · Rejected 1**.
Per house: A1 → 193,000.00 / 88,000.00 / 105,000.00; A2 → 4,351.50 / 0.00 / 4,351.50.

## 3. Requirements

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-SUM-01 | Total purchases | Dashboard card shows total purchases for the logged-in builder's houses using the rules above. | Must | Builder – "total purchases" |
| REQ-SUM-02 | Total paid amounts | Dashboard card shows total paid. | Must | Builder – "paid amounts" |
| REQ-SUM-03 | Total outstanding balances | Dashboard card shows total outstanding = purchases − paid. | Must | Builder – "outstanding balances" |
| REQ-SUM-04 | Per-house breakdown | Dashboard table "Purchases by house" (top 10 by purchases, view `house_purchase_summary`) with purchases, paid and outstanding. The house detail page shows the same three figures for that house. | Should | Implied (multiple houses) |
| REQ-SUM-05 | Pending / rejected shown separately | "Awaiting approval" count + amount and "Rejected" count are shown and not added to the totals. | Should | Business clarity |
| REQ-SUM-06 | Accurate, server-side calculation | Figures come from SQL aggregation (RPC `dashboard_stats`, views `house_purchase_summary` / `vendor_purchase_summary`) on `numeric` columns, not added up in the browser. They update after approve/reject/payment actions (`revalidatePath`). | Must | Technical – Data integrity, sync |
| REQ-SUM-07 | Builder-scoped only | Totals include only the logged-in builder's houses. | Must | Technical – Data protection |
| REQ-SUM-08 | Per-vendor breakdown | Dashboard table "Purchases by vendor" (top 10, view `vendor_purchase_summary`): invoices, purchases, paid, outstanding per vendor. | Should | Implied |
| REQ-SUM-09 | Vendor summary | Vendor dashboard shows their own approved sales, received and outstanding, plus submitted, awaiting approval (count + amount) and rejected. | Should | Symmetry / sync |
| REQ-SUM-10 | Currency formatting | Amounts shown in INR with thousands separators and 2 decimals (e.g. ₹1,97,351.50). | Should | Usability |

## 4. Test cases

| TC ID | Linked REQ | Title | Preconditions | Steps | Test data | Expected result | Type | Priority | Status | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-SUM-001 | REQ-SUM-01..03 | Dashboard totals match the worked example | Run `supabase/seed.sql` (it creates exactly the worked example) | Log in as builder@example.com → Dashboard | – | Purchases 197,351.50; Paid 88,000.00; Outstanding 109,351.50 | Positive | High | Not Run | |
| TC-SUM-002 | REQ-SUM-05 | Pending shown separately | Same seed | Check the "Awaiting approval" card | – | 1 invoice / 12,000.00; not in the totals | Positive | High | Not Run | |
| TC-SUM-003 | REQ-SUM-05 | Rejected left out | Same seed | Check the totals | – | INV-5 (9,000) not in any money total; Rejected count = 1 | Positive | High | Not Run | |
| TC-SUM-004 | REQ-SUM-06 | Totals update after approval | Same seed | Approve INV-4, reload the dashboard | – | Purchases 209,351.50; Paid 90,000.00; Outstanding 119,351.50; Awaiting 0 | Positive | High | Not Run | |
| TC-SUM-005 | REQ-SUM-06 | Totals update after a payment | Same seed | Vendor pays 105,000 on INV-2; builder reloads | – | Paid 193,000.00; Outstanding 4,351.50 | Positive | High | Not Run | |
| TC-SUM-006 | REQ-SUM-04 | Per-house breakdown | Same seed | Open the per-house breakdown | – | A1: 193,000 / 88,000 / 105,000; A2: 4,351.50 / 0 / 4,351.50 | Positive | Medium | Not Run | |
| TC-SUM-007 | REQ-SUM-07 | Other builders' data left out | Builder B has approved invoices | Log in as Builder A | – | A's totals do not include B's invoices | Security | High | Not Run | |
| TC-SUM-008 | REQ-SUM-01..03 | New builder with no data | New builder | Open Dashboard | – | All totals show ₹0.00, with no errors | Positive | Medium | Not Run | |
| TC-SUM-009 | REQ-SUM-06 | Decimal accuracy | Invoices with totals 0.10, 0.20 | Approve both | – | Total purchases exactly 0.30 (no float error like 0.30000000004) | Positive | Medium | Not Run | |
| TC-SUM-010 | REQ-SUM-08 | Per-vendor breakdown | Invoices from 2 vendors | Open the vendor breakdown | – | Each vendor's figures add up to the overall totals | Positive | Low | Not Run | |
| TC-SUM-011 | REQ-SUM-09 | Vendor summary | Vendor has approved/pending invoices | Vendor opens Dashboard | – | Shows billed, received, outstanding and status counts for their own invoices only | Positive | Low | Not Run | |
| TC-SUM-012 | REQ-SUM-10 | Currency format | Same seed | Look at the totals | – | Shown as ₹1,97,351.50 style | UI | Low | Not Run | |
| TC-SUM-013 | REQ-SUM-01..03 | Summary cards on mobile | Builder on a 375px-wide screen | Open Dashboard | – | Cards stack vertically and are readable; no horizontal scroll | UI | Medium | Not Run | |
