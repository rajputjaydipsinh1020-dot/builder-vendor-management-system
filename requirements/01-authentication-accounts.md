# 01 – Authentication & Accounts

| Field | Value |
|---|---|
| Module code | `AUTH` |
| Actors | Builder, Vendor, Guest (not logged in) |
| Source lines | Builder: "Registration and login." · Vendor: "Registration and login." · Technical: "Separate builder and vendor accounts." · Technical: "Secure authentication and account-level data protection." |
| Related modules | [09 – Non-Functional](09-non-functional.md) (data protection / RLS) |

## 1. Overview

Builders and vendors each register their own account and log in. An account has exactly one role, **builder** or **vendor**, chosen at registration and fixed after that. After login each role lands on its own dashboard and can only open screens for its role.

## 2. Requirements

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-AUTH-01 | Builder can register | Form takes role (Builder), full name, company name (optional), email and password. On success a builder account and profile (`role = builder`) are created and the user is signed in, or asked to confirm the email when Supabase email confirmation is on. | Must | Builder – Registration |
| REQ-AUTH-02 | Builder can log in | A builder with valid email and password is signed in and redirected to `/builder` (dashboard). | Must | Builder – Login |
| REQ-AUTH-03 | Vendor can register | Same form with role Vendor; company / business name optional. On success a vendor account and profile (`role = vendor`) are created. | Must | Vendor – Registration |
| REQ-AUTH-04 | Vendor can log in | A vendor with valid email and password is signed in and redirected to `/vendor` (dashboard). | Must | Vendor – Login |
| REQ-AUTH-05 | Separate builder and vendor accounts | Role is stored on the profile and cannot be changed by the user. Builder pages (`/builder/*`) reject vendors and vendor pages (`/vendor/*`) reject builders, in the page layouts (`requireRole`), in the API route handlers (`authorize`) and in the database (RLS + RPC role checks). One email maps to one account and one role. | Must | Technical – Separate accounts |
| REQ-AUTH-06 | Logout | User can log out from any page. The session is cleared and protected pages redirect to `/login`. | Must | Implied by login |
| REQ-AUTH-07 | Secure authentication | Passwords are hashed by Supabase Auth and never stored or logged in plain text. Sessions use httpOnly secure cookies. Unauthenticated access to any protected route redirects to `/login?next=<page>` and returns there after login (only same-site paths are allowed in `next`). Login errors do not reveal whether an email exists. | Must | Technical – Secure authentication |
| REQ-AUTH-08 | Password policy | Password is 8–72 characters with at least one letter and one number. (No confirm-password field: the browser password manager and the show-hint text cover typos; simplified.) | Should | Technical – Input validation |

## 3. Business rules and validations

- Email: required, valid format, unique across all accounts (case-insensitive).
- Full name: required, 2–100 characters, trimmed. Company / business name: optional, up to 120 characters. No phone field (simplified).
- Role comes from the registration form (builder or vendor). It is copied into `profiles` by the `handle_new_user` trigger and can never be updated by the user (RLS has no update on `role`).
- Duplicate email at registration: "An account with this email already exists. Log in instead." (registration is the one place where this must be said); too many attempts: "Too many attempts"; other Auth errors: generic message, details logged on the server only.
- A logged-in user who opens `/login` or `/register` is redirected to their own dashboard.
- Login failure message is generic: "Wrong email or password." (unconfirmed email: "Please confirm your email first.").

## 4. Test cases

| TC ID | Linked REQ | Title | Preconditions | Steps | Test data | Expected result | Type | Priority | Status | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-AUTH-001 | REQ-AUTH-01 | Builder registers with valid data | Email not registered | 1. Open `/register`<br>2. Choose "Builder"<br>3. Fill all fields<br>4. Submit | Name: Ravi Shah, Company: Shah Constructions, Email: builder1@test.com, Pwd: Test1234 | Account created with role builder; user lands on `/builder` (or sees "verify email" message) | Positive | High | Not Run | |
| TC-AUTH-002 | REQ-AUTH-03 | Vendor registers with valid data | Email not registered | 1. Open `/register`<br>2. Choose "Vendor"<br>3. Fill all fields<br>4. Submit | Name: Amit Patel, Company: Patel Cement, Email: vendor1@test.com, Pwd: Test1234 | Account created with role vendor; user lands on `/vendor` | Positive | High | Not Run | |
| TC-AUTH-003 | REQ-AUTH-01, REQ-AUTH-03 | Register with an email that already exists | builder1@test.com exists | Register again as vendor with the same email | Email: builder1@test.com | Error "An account with this email already exists. Log in instead."; no second account created | Negative | High | Not Run | With Supabase email confirmation ON, Auth hides duplicates (returns success, sends no email) — test with confirmation OFF |
| TC-AUTH-004 | REQ-AUTH-01, REQ-AUTH-03 | Required fields empty | – | Submit registration with all fields empty | – | Browser marks the first empty required field (role, name, email, password); form not submitted | Negative | High | Not Run | |
| TC-AUTH-005 | REQ-AUTH-01 | Invalid email format | – | Enter invalid email and submit | Email: builder@ | "Enter a valid email" shown | Negative | Medium | Not Run | |
| TC-AUTH-006 | REQ-AUTH-08 | Weak password rejected | – | Enter short password | Pwd: abc, then abcdefgh | "Password must be at least 8 characters." / "Password must contain at least one letter and one number." | Negative | Medium | Not Run | |
| TC-AUTH-007 | REQ-AUTH-08 | Confirm password mismatch | – | – | – | – | Negative | Medium | N/A | Removed: no confirm-password field (see REQ-AUTH-08) |
| TC-AUTH-008 | REQ-AUTH-02 | Builder logs in | builder1@test.com registered | 1. Open `/login`<br>2. Enter credentials<br>3. Submit | builder1@test.com / Test1234 | Redirected to `/builder` dashboard; builder name shown in header | Positive | High | Not Run | |
| TC-AUTH-009 | REQ-AUTH-04 | Vendor logs in | vendor1@test.com registered | Log in with vendor credentials | vendor1@test.com / Test1234 | Redirected to `/vendor` dashboard | Positive | High | Not Run | |
| TC-AUTH-010 | REQ-AUTH-07 | Wrong password | builder1@test.com registered | Log in with wrong password | Pwd: Wrong@123 | Generic "Wrong email or password."; stays on `/login` | Negative | High | Not Run | |
| TC-AUTH-011 | REQ-AUTH-07 | Unregistered email | – | Log in with unknown email | nobody@test.com | Same generic message as TC-AUTH-010 (no email enumeration) | Security | Medium | Not Run | |
| TC-AUTH-012 | REQ-AUTH-05 | Vendor cannot open builder pages | Logged in as vendor | Type `/builder` and `/builder/houses` in the address bar | – | Redirected to `/vendor`; no builder data rendered | Security | High | Not Run | |
| TC-AUTH-013 | REQ-AUTH-05 | Builder cannot open vendor pages | Logged in as builder | Open `/vendor/invoices/new` | – | Redirected to `/builder` | Security | High | Not Run | |
| TC-AUTH-014 | REQ-AUTH-05 | Vendor cannot call a builder API | Logged in as vendor | `POST /api/invoices/<id>/review` with the vendor session (devtools / curl, same Origin) | Any invoice ID | 403 "You do not have access"; invoice status unchanged (RPC also refuses) | Security | High | Not Run | |
| TC-AUTH-015 | REQ-AUTH-05 | User cannot change own role | Logged in as vendor | Try to update `profiles.role` to `builder` via Supabase client in devtools | – | Update denied by RLS; role stays vendor | Security | High | Not Run | |
| TC-AUTH-016 | REQ-AUTH-07 | Protected route without login | Logged out | Open `/builder` and `/vendor` directly | – | Redirected to `/login?next=%2Fbuilder` (or `%2Fvendor`); after login the user returns to that page | Security | High | Not Run | |
| TC-AUTH-017 | REQ-AUTH-06 | Logout | Logged in | Click "Logout", then press browser Back | – | Session cleared; back navigation to a protected page redirects to `/login` | Positive | High | Not Run | |
| TC-AUTH-018 | REQ-AUTH-07 | Session persists across refresh | Logged in | Refresh the dashboard | – | User stays logged in | Positive | Medium | Not Run | |
| TC-AUTH-019 | REQ-AUTH-07 | Logged-in user opens /login | Logged in as builder | Open `/login` | – | Redirected to `/builder` | Positive | Low | Not Run | |
| TC-AUTH-020 | REQ-AUTH-07 | Password not exposed | Registered user | Check network responses and `profiles` table | – | No plain-text password in any response, table or log | Security | High | Not Run | |
