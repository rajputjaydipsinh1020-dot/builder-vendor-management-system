# 05 – Purchase / Invoice Creation

| Field | Value |
|---|---|
| Module code | `INV` |
| Actor | Vendor |
| Source lines | Vendor: "Add multiple products to a purchase." · "Enter product name, quantity and unit price." · "Automatically calculate the invoice total." |
| Related modules | [04 – House Identification](04-vendor-house-identification.md), [06 – Payment Recording](06-payment-recording.md), [07 – Submission & Approval](07-invoice-submission-approval.md) |

## 1. Overview

After picking a house, the vendor builds a purchase invoice with one or more product lines. Each line has a product name, quantity and unit price. Line totals and the invoice total update live as the vendor types. The browser does the money math in paise (`src/lib/money.ts`) to avoid floating-point errors. The database recalculates every total when the invoice is saved (RPC `create_invoice`), so client values are never trusted. Before saving, the vendor confirms a summary dialog ([07](07-invoice-submission-approval.md), REQ-APPR-02).

## 2. Requirements

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-INV-01 | Invoice is linked to a house and vendor | Each invoice stores `house_id` (from [04](04-vendor-house-identification.md)), `vendor_id` (logged-in vendor, `auth.uid()`) and `builder_id` (house owner), all set inside the RPC, plus copies of house code/name, builder name and vendor name. The house cannot be changed after submission. | Must | Vendor – Purchase for a house |
| REQ-INV-02 | Add multiple products | Vendor can add any number of product rows (minimum 1, maximum 50) with "Add product" and remove a row with "Remove" (the last row cannot be removed). | Must | Vendor – "Add multiple products" |
| REQ-INV-03 | Product fields | Each row has **product name**, **quantity** and **unit price** (all required). **Out of scope:** a separate unit-of-measure field; the vendor writes the unit in the product name (e.g. "UltraTech Cement 50kg bag"). | Must | Vendor – "product name, quantity and unit price" |
| REQ-INV-04 | Line total auto-calculated | Line total = quantity × unit price, shown read-only on each row and updated as the vendor types. | Must | Vendor – "Automatically calculate" |
| REQ-INV-05 | Invoice total auto-calculated | Invoice total = sum of all line totals, updated when a row is added, removed or edited. Shown read-only in ₹ with 2 decimals. | Must | Vendor – "Automatically calculate the invoice total" |
| REQ-INV-06 | Server recalculates totals | On save, the database calculates line totals (generated column) and the invoice total from qty and price. The API never accepts a total from the client. | Must | Technical – Security / data integrity |
| REQ-INV-07 | Invoice number and date | System generates a unique invoice number (DB identity, shown as `INV-000123`). The invoice date is the submission date (`created_at`). **Out of scope:** a back-dated invoice date, the vendor's own bill / reference number and invoice notes (simplified). | Should | Implied (business invoice) |
| REQ-INV-08 | Validation of product rows | Invalid rows block saving and show errors on the right row and field (see rules below). | Must | Technical – Input validation |

## 3. Business rules and validations

| Field | Rule | Error message |
|---|---|---|
| Product name | Required, 1–120 characters, trimmed | "Product N: enter a name (up to 120 characters)." |
| Quantity | Required, number > 0, up to 2 decimals, ≤ 1,000,000 | "Product N: quantity must be above 0 and at most 10,00,000 (2 decimals)." |
| Unit price | Required, number > 0, up to 2 decimals, ≤ 10,000,000 | "Product N: unit price must be above 0 and at most 1,00,00,000 (2 decimals)." |
| Rows | 1–50 | "Add at least one product." / "An invoice can have at most 50 products." |

- Rounding: line total = `round(qty × unit_price, 2)`. Invoice total = sum of the rounded line totals. Money is stored as `numeric` (quantity / price `numeric(12,2)`, totals `numeric(18,2)`), never as float. The same rules run in the browser (`validateInvoice`) and again in the RPC and table CHECKs.
- Saving the invoice header, its items and the first payment happens in **one DB transaction** (RPC `create_invoice`). A failure saves nothing.
- Duplicate product names in one invoice are allowed (e.g. the same cement at different prices).

### Worked example

| Product | Qty | Unit price | Line total |
|---|---|---|---|
| UltraTech Cement 50kg | 100 bags | 380.00 | 38,000.00 |
| TMT Steel Bar 12mm | 2.5 ton | 62,000.00 | 155,000.00 |
| River Sand | 3 ton | 1,450.50 | 4,351.50 |
| **Invoice total** | | | **197,351.50** |

## 4. Test cases

| TC ID | Linked REQ | Title | Preconditions | Steps | Test data | Expected result | Type | Priority | Status | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-INV-001 | REQ-INV-01, REQ-INV-03 | Create invoice with one product | Vendor has picked house HSE-3FA9C21B | Fill one row and submit | Cement, 100, 380 | Invoice saved with total 38,000.00 linked to the right house, vendor and builder | Positive | High | Not Run | |
| TC-INV-002 | REQ-INV-02 | Add multiple products | House picked | Add 3 rows from the worked example | See worked example | 3 rows shown; total 197,351.50 | Positive | High | Not Run | |
| TC-INV-003 | REQ-INV-02, REQ-INV-05 | Remove a product row | 3 rows entered | Remove the Steel row | – | Row removed; total changes to 42,351.50 | Positive | High | Not Run | |
| TC-INV-004 | REQ-INV-02 | Cannot remove the last row | 1 row | Try to remove it | – | Remove button is disabled while only one row is left | Negative | Medium | Not Run | |
| TC-INV-005 | REQ-INV-04 | Line total updates live | House picked | Type qty 10 then price 25.5 | – | Line total shows 255.00 straight away | Positive | High | Not Run | |
| TC-INV-006 | REQ-INV-05 | Invoice total updates on edit | 2 rows | Change qty in row 1 | 100 → 120 | Invoice total updates straight away | Positive | High | Not Run | |
| TC-INV-007 | REQ-INV-05 | Decimal rounding | House picked | Enter qty 3, price 0.333 | – | Price limited to 2 decimals: browser `step=0.01` flags it and the server answers "Product 1: unit price must be … (2 decimals)."; nothing saved | Negative | Medium | Not Run | |
| TC-INV-008 | REQ-INV-06 | Tampered total ignored by server | House picked | Add `total: 1` to the `POST /api/invoices` body via devtools | Real total 38,000 | Field ignored; stored total = 38,000.00 | Security | High | Not Run | |
| TC-INV-009 | REQ-INV-08 | Empty product name | House picked | Leave name blank, submit | – | Browser marks the empty field; server answers "Product 1: enter a name (up to 120 characters)."; not saved | Negative | High | Not Run | |
| TC-INV-010 | REQ-INV-08 | Zero quantity | House picked | Qty 0 | 0 | "Product 1: quantity must be above 0 and at most 10,00,000 (2 decimals)." | Negative | High | Not Run | |
| TC-INV-011 | REQ-INV-08 | Negative quantity / price | House picked | Qty -5, price -10 | – | Errors for both; not saved | Negative | High | Not Run | |
| TC-INV-012 | REQ-INV-08 | Non-numeric quantity | House picked | Type letters in qty | "abc" | Number field does not accept letters | Negative | Medium | Not Run | |
| TC-INV-013 | REQ-INV-08 | Very large values | House picked | Qty 99999999 | – | "Product 1: quantity must be above 0 and at most 10,00,000 (2 decimals)." | Negative | Low | Not Run | |
| TC-INV-014 | REQ-INV-02 | Row limit | House picked | Try to add a 51st row | – | "Add product" disabled at 50 rows | Negative | Low | Not Run | |
| TC-INV-015 | REQ-INV-07 | Invoice number generated | Invoice submitted | Look at the invoice | – | Unique number in format `INV-NNNNNN` (e.g. `INV-000042`) | Positive | Medium | Not Run | |
| TC-INV-016 | REQ-INV-07 | Future invoice date | House picked | Pick tomorrow's date | – | "Invoice date cannot be in the future" | Negative | Medium | N/A | Removed: invoice date = submission date (REQ-INV-07) |
| TC-INV-017 | REQ-INV-01 | Builder cannot create an invoice | Logged in as builder | Insert into `invoices` via the Supabase client, and call `create_invoice` | – | Insert denied (no insert grant); RPC raises "Only vendors can create invoices" | Security | High | Not Run | |
| TC-INV-018 | REQ-INV-01 | Vendor cannot spoof vendor_id / builder_id | Logged in as vendor | Send another vendor's ID / a different builder ID in the request | – | RPC takes no vendor / builder IDs: it uses `auth.uid()` and the house's real owner | Security | High | Not Run | |
| TC-INV-019 | REQ-INV-06 | Atomic save | Simulate an item insert failure (e.g. invalid item) | Submit | – | No invoice header saved without its items | Negative | Medium | Not Run | DB test |
| TC-INV-020 | REQ-INV-03 | Product form on mobile | Vendor on a 375px-wide screen | Add 3 products | – | Rows stack; decimal keypad opens for qty/price (`inputMode=decimal`); no horizontal scroll | UI | Medium | Not Run | |
