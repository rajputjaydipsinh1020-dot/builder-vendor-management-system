# 04 – Vendor House Identification

| Field | Value |
|---|---|
| Module code | `IDENT` |
| Actor | Vendor |
| Source lines | Vendor: "Identify a house by scanning its QR code or entering its unique ID." |
| Related modules | [03 – House QR Code](03-house-qr-code.md), [05 – Purchase / Invoice Creation](05-purchase-invoice-creation.md) |

## 1. Overview

Before creating a purchase invoice, the vendor must pick the house it is for. There are two ways to do this:
1. **Scan the QR code** with the device camera inside the app.
2. **Type the unique house ID** (house code) by hand.

Both ways end on `/vendor/find?code=<HOUSE_ID>`, which runs the same server-side lookup (RPC `find_house_by_code`). The vendor sees a confirmation card (house ID, name, address, builder) before going on to add products.

## 2. Requirements

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-IDENT-01 | Identify house by scanning QR | "Scan QR code" opens the back camera (after asking permission). A valid house QR (app link or bare House ID) closes the camera and shows the confirmation card. | Must | Vendor – "scanning its QR code" |
| REQ-IDENT-02 | Identify house by entering unique ID | A text field accepts the house code. "Search" looks it up and shows the confirmation card. | Must | Vendor – "entering its unique ID" |
| REQ-IDENT-03 | Confirm house before invoicing | Card shows house ID, name, address and builder (company name, or full name if none). Vendor clicks "Create invoice" to open the invoice form with the house fixed; the form page looks the house up again and sends the vendor back to "Find a house" if it is not valid. | Must | Implied (avoid billing the wrong house) |
| REQ-IDENT-04 | Handle invalid / unknown house | Unknown code, bad format or a non-house QR shows a clear error and never moves on to the invoice form. | Must | Technical – Validation & error handling |
| REQ-IDENT-05 | Camera fallback | If camera permission is denied or no camera exists, a message is shown and the manual ID field stays usable. | Must | Technical – Error handling, mobile-friendly |
| REQ-IDENT-06 | Lookup reveals minimum data | Vendors can look up a house only by its exact code. They cannot list or browse all houses (no RLS select on `houses` for vendors). The lookup returns only house code, name, address and builder name (no builder email or financials). | Must | Technical – Data protection |
| REQ-IDENT-07 | Deep link from QR URL | Opening `/vendor/find?code=<CODE>` runs the same lookup and shows the confirmation card. `/vendor/invoices/new?house=<CODE>` opens the invoice form directly for a valid code. | Should | Links to [03](03-house-qr-code.md) |

## 3. Business rules and validations

- Input is trimmed and upper-cased before lookup (`hse-3fa9c21b` → `HSE-3FA9C21B`).
- Format check before calling the database: `^HSE-[0-9A-F]{8}$` (case-insensitive, `parseHouseCode`). A bad format and an unknown code both show "No house found for “…”. Check the House ID and try again."
- Scanned value can be this app's own link (read the `code` parameter; other hosts are refused) or the bare code. Anything else gives "This QR code is not a house QR code." and the scanner keeps running.
- Lookup goes through the `SECURITY DEFINER` RPC `find_house_by_code(code)`, callable only by vendors, that returns only the allowed columns.
- **Out of scope:** rate limiting lookups. A House ID has 16⁸ (≈ 4.3 billion) values and a hit reveals only name, address and builder name; Supabase's own API limits apply.

## 4. Test cases

| TC ID | Linked REQ | Title | Preconditions | Steps | Test data | Expected result | Type | Priority | Status | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-IDENT-001 | REQ-IDENT-01, REQ-IDENT-03 | Scan a valid house QR | Logged in as vendor; house HSE-3FA9C21B exists | 1. Find a house → "Scan QR code"<br>2. Allow camera<br>3. Point at the QR | QR of HSE-3FA9C21B | Camera closes; card shows HSE-3FA9C21B, Green Villa A1, its address, Builder: Shah Constructions | Positive | High | Not Run | Test on mobile |
| TC-IDENT-002 | REQ-IDENT-02, REQ-IDENT-03 | Enter a valid house ID | Logged in as vendor | Type the code, click "Search" | HSE-3FA9C21B | Same confirmation card as TC-IDENT-001 | Positive | High | Not Run | |
| TC-IDENT-003 | REQ-IDENT-02 | Lower-case / spaces in ID | Logged in as vendor | Enter the code in lower case with spaces around it | "  hse-3fa9c21b " | House found | Positive | Medium | Not Run | |
| TC-IDENT-004 | REQ-IDENT-04 | Unknown house ID | Logged in as vendor | Enter a valid-format code that does not exist | HSE-00000000 | "No house found for “HSE-00000000”…"; no invoice form | Negative | High | Not Run | |
| TC-IDENT-005 | REQ-IDENT-04 | Invalid format | Logged in as vendor | Enter a bad code | "12345", "HSE-12" | "No house found for “…”" without calling the database | Negative | High | Not Run | |
| TC-IDENT-006 | REQ-IDENT-04 | Empty ID | Logged in as vendor | Click "Search" with an empty field | – | Browser blocks submit ("Please fill out this field"; `required`) | Negative | Medium | Not Run | |
| TC-IDENT-007 | REQ-IDENT-04 | Scan a non-house QR | Logged in as vendor | Scan a random QR (e.g. a website URL) | https://example.com | "This QR code is not a house QR code."; scanner keeps running | Negative | High | Not Run | |
| TC-IDENT-008 | REQ-IDENT-05 | Camera permission denied | Logged in as vendor | Click "Scan QR" and deny permission | – | Message "Could not open the camera. Allow camera access, use HTTPS, or type the House ID."; manual field works | Negative | High | Not Run | |
| TC-IDENT-009 | REQ-IDENT-05 | Device without camera | Desktop without webcam | Click "Scan QR" | – | Same "Could not open the camera…" message; manual entry works | Negative | Medium | Not Run | |
| TC-IDENT-010 | REQ-IDENT-03 | Change house before continuing | House found | Type another ID or scan again on the same page | – | The card changes to the new house | Positive | Low | Not Run | |
| TC-IDENT-011 | REQ-IDENT-06 | Lookup response has minimum fields | Logged in as vendor | Look up a house; check the network response | – | Response has only house_code, name, address, builder_name | Security | High | Not Run | |
| TC-IDENT-012 | REQ-IDENT-06 | Vendor cannot list all houses | Logged in as vendor | Run `select * from houses` via the Supabase client in devtools | – | Empty result / RLS denies | Security | High | Not Run | |
| TC-IDENT-013 | REQ-IDENT-07 | Deep link opens the house | Logged in as vendor | Open `/vendor/find?code=HSE-3FA9C21B` | – | Confirmation card shown for that house | Positive | Medium | Not Run | |
| TC-IDENT-014 | REQ-IDENT-07 | Deep link with invalid code | Logged in as vendor | Open `/vendor/find?code=BAD`, then `/vendor/invoices/new?house=BAD` | – | First: "No house found" with manual entry available; second: redirected to `/vendor/find` | Negative | Medium | Not Run | |
| TC-IDENT-015 | REQ-IDENT-06 | Lookup rate limit | Logged in as vendor | Send 40 lookups in 1 minute | Random codes | Requests over the limit get "Too many attempts, try again later" | Security | Low | N/A | Out of scope (see business rules) |
