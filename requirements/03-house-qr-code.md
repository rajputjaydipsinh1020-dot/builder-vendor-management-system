# 03 – House QR Code

| Field | Value |
|---|---|
| Module code | `QR` |
| Actor | Builder (generates), Vendor (scans, see [04](04-vendor-house-identification.md)) |
| Source lines | Builder: "Generate a unique QR code for each house." |
| Related modules | [02 – House Management](02-house-management.md), [04 – Vendor House Identification](04-vendor-house-identification.md) |

## 1. Overview

Every house has its own QR code built from its unique house code. The builder can show, download and print it and stick it up at the site. A vendor scans it to pick the house without typing.

**QR payload:** `https://<app-domain>/vendor/find?code=<HOUSE_CODE>` (built by `houseQrLink()` in `src/lib/house-code.ts`; the domain comes from the request host).
- Scanned with the in-app scanner → the app reads the `code` parameter (only links to this app's own host are accepted; a bare House ID also works).
- Scanned with any phone camera → opens "Find a house" with that house shown (after login), then "Create invoice".

## 2. Requirements

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-QR-01 | Generate a QR code for each house | Every house detail page shows a QR code. It is available as soon as the house is created; no extra step needed. | Must | Builder – Generate QR |
| REQ-QR-02 | QR code is unique per house | The payload contains the house's unique code, so no two houses share a QR payload. The house code is shown as text under the QR. | Must | Builder – "unique QR code" |
| REQ-QR-03 | QR code is stable | Opening the page again or editing house details produces the same QR payload, so a printed QR keeps working (as long as the app keeps the same domain). | Must | Implied (printed at site) |
| REQ-QR-04 | Download / print QR | Builder can download the QR as a 512 px PNG named `<HOUSE_CODE>.png` and print a card showing QR, house name and code. | Should | Implied (physical use at site) |
| REQ-QR-05 | QR is scannable | The QR has enough size and error correction (level M) to be read by a phone camera and the in-app scanner. | Must | Implied |
| REQ-QR-06 | QR visible only to the owner builder | Only the owning builder sees the house page and its QR. A vendor still needs to be logged in to use a scanned QR. | Must | Technical – Data protection |

## 3. Business rules and validations

- The QR is rendered on the server with the `qrcode` library (PNG data URL) from the house link. No separate QR secret is stored.
- The QR holds no sensitive data: only the public house code and app URL.
- If a logged-out user opens the QR URL, the proxy sends them to `/login?next=/vendor/find?code=…` and back to the QR URL after login. `next` accepts only paths on this site (`safeNextPath`).
- If a builder opens the QR URL, they are not allowed to look up houses (vendor-only) and are redirected to `/builder`.

## 4. Test cases

| TC ID | Linked REQ | Title | Preconditions | Steps | Test data | Expected result | Type | Priority | Status | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-QR-001 | REQ-QR-01 | QR shown on house detail page | Builder has a house | Open the house detail page | – | QR image visible with the house code printed under it | Positive | High | Not Run | |
| TC-QR-002 | REQ-QR-01 | QR available right after creation | Logged in as builder | Create a house, then open it | – | QR shown at once | Positive | High | Not Run | |
| TC-QR-003 | REQ-QR-02 | Different houses have different QRs | Builder has 2 houses | Decode both QRs with a scanner app | – | Payloads differ and each contains its own house code | Positive | High | Not Run | |
| TC-QR-004 | REQ-QR-02 | QR payload matches house | House HSE-3FA9C21B | Decode the QR | – | Payload = `https://<domain>/vendor/find?code=HSE-3FA9C21B` | Positive | High | Not Run | |
| TC-QR-005 | REQ-QR-03 | QR stable after edit | House exists, QR downloaded | Edit the house name; decode the QR again | – | Same payload as before | Positive | Medium | Not Run | |
| TC-QR-006 | REQ-QR-04 | Download QR | House detail open | Click "Download QR" | – | File `HSE-XXXXXXXX.png` downloaded and opens as a valid image | Positive | Medium | Not Run | |
| TC-QR-007 | REQ-QR-04 | Print QR card | House detail open | Click "Print" | – | Print preview shows QR, house name and code only (no nav bar) | UI | Low | Not Run | |
| TC-QR-008 | REQ-QR-05 | Scan with phone camera | Printed or on-screen QR | Scan with a phone's default camera app | – | Phone offers to open the app URL for that house | Positive | High | Not Run | Android + iOS |
| TC-QR-009 | REQ-QR-05 | Scan with in-app scanner | Logged in as vendor | Use "Scan QR" in the app on the house's QR | – | House is selected (see TC-IDENT-001) | Positive | High | Not Run | |
| TC-QR-010 | REQ-QR-06 | Logged-out user opens QR URL | Logged out | Open the QR URL | – | Redirected to `/login?next=…`; after vendor login, lands on "Find a house" with that house shown and a "Create invoice" button | Security | High | Not Run | |
| TC-QR-011 | REQ-QR-06 | Builder opens QR URL | Logged in as builder | Open the QR URL | – | Cannot look up the house; redirected to `/builder` | Security | Medium | Not Run | |
| TC-QR-012 | REQ-QR-06 | Another builder cannot see the QR page | Logged in as Builder B | Open Builder A's house detail URL | – | 404 / Not found | Security | High | Not Run | |
| TC-QR-013 | REQ-QR-05 | QR readable on mobile screen | Builder on a mobile phone | Open house detail on phone; scan from a second phone | – | QR fits the screen and scans | UI | Medium | Not Run | |
