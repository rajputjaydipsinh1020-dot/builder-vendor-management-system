import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { friendlyError, friendlySignUpError } from "../src/lib/errors";
import { houseQrLink, parseHouseCode } from "../src/lib/house-code";
import { formatInvoiceNumber, grandTotalPaise, lineTotalPaise } from "../src/lib/money";
import {
  validateEmail, validateHouse, validateInvoice, validateItem, validatePartPayment, validatePassword, validatePayment,
  validateRegistration, validateReview, type InvoiceInput,
} from "../src/lib/validation";

const invoice = (patch: Partial<InvoiceInput> = {}): InvoiceInput => ({
  houseCode: "HSE-1A2B3C4D",
  items: [{ productName: "Cement", quantity: "10", unitPrice: "380" }],
  paymentStatus: "unpaid",
  amountPaid: "",
  ...patch,
});
const item = (quantity: string, unitPrice: string, productName = "x") => ({ productName, quantity, unitPrice });

test("line and grand totals are exact (match the database results)", () => {
  assert.equal(lineTotalPaise("2.5", "1200.50"), 300125);
  assert.equal(lineTotalPaise("3", "0.35"), 105);
  assert.equal(lineTotalPaise("0.15", "0.10"), 2); // 0.015 rounds up to 0.02
  assert.equal(lineTotalPaise("1000000", "10000000"), 1_000_000_000_000_000);
  assert.equal(grandTotalPaise([item("10", "380"), item("2.5", "1200.50")]), 680125);
  assert.equal(grandTotalPaise([item("", "5"), item("-2", "5")]), 0);
});

test("email and password rules", () => {
  assert.equal(validateEmail("a@b.in"), null);
  assert.ok(validateEmail("a@b"));
  assert.equal(validatePassword("abcd1234"), null);
  assert.ok(validatePassword("abc12"));
  assert.ok(validatePassword("abcdefgh"));
});

test("registration only allows builder or vendor", () => {
  const base = { fullName: "Asha", companyName: "", email: "a@b.in", password: "abcd1234" };
  assert.equal(validateRegistration({ ...base, role: "vendor" }), null);
  assert.ok(validateRegistration({ ...base, role: "admin" }));
});

test("house fields", () => {
  assert.equal(validateHouse({ name: "Villa", address: "12 Lake Road", notes: "" }), null);
  assert.ok(validateHouse({ name: "V", address: "12 Lake Road", notes: "" }));
});

test("invoice validation", () => {
  assert.equal(validateInvoice(invoice()), null);
  assert.ok(validateInvoice(invoice({ items: [] })));
  for (const bad of [item("-1", "5"), item("0", "5"), item("1", "-5"), item("1e3", "5"), item("1.005", "5"), item("1", "5", "  ")]) {
    assert.ok(validateInvoice(invoice({ items: [bad] })), JSON.stringify(bad));
  }
  assert.equal(validateInvoice(invoice({ paymentStatus: "partially_paid", amountPaid: "100" })), null);
  assert.ok(validateInvoice(invoice({ paymentStatus: "partially_paid", amountPaid: "3800" })));
  assert.ok(validateInvoice(invoice({ paymentStatus: "partially_paid", amountPaid: "" })));
});

test("payments cannot be negative or exceed the balance", () => {
  assert.equal(validatePayment("5801.25", 5801.25), null);
  assert.ok(validatePayment("5801.26", 5801.25));
  assert.ok(validatePayment("-1", 100));
  assert.ok(validatePayment("0", 100));
});

test("House ID parsing and formatting", () => {
  assert.equal(parseHouseCode(" hse-1a2b3c4d "), "HSE-1A2B3C4D");
  assert.equal(parseHouseCode("https://evil.example/HSE-1A2B3C4D"), null);
  assert.equal(formatInvoiceNumber(7), "INV-000007");
});

test("only our own database messages are shown to users", () => {
  assert.equal(friendlyError({ code: "P0001", message: "Invoice not found" }), "Invoice not found");
  console.error = () => {};
  assert.equal(friendlyError({ code: "XX000", message: "internal details" }), "Something went wrong. Please try again.");
});

describe("validation › validateReview (REQ-APPR-07)", () => {
  test("should allow approve without a reason", () => {
    assert.equal(validateReview("approved", ""), null);
  });
  test("should block reject without a reason (TC-APPR-008)", () => {
    assert.ok(validateReview("rejected", ""));
    assert.ok(validateReview("rejected", "  ab  "));
  });
  test("should allow reject with a 5-500 character reason", () => {
    assert.equal(validateReview("rejected", "Rate mismatch with PO"), null);
    assert.ok(validateReview("rejected", "x".repeat(501)));
  });
  test("should refuse any other decision", () => {
    assert.ok(validateReview("pending", ""));
  });
});

describe("validation › split invoice validators", () => {
  test("should name the product row that is wrong (TC-INV-009)", () => {
    assert.match(validateItem({ productName: "", quantity: "1", unitPrice: "1" }, 2) ?? "", /^Product 3:/);
  });
  test("should accept a valid row", () => {
    assert.equal(validateItem({ productName: "Cement", quantity: "2.5", unitPrice: "380" }, 0), null);
  });
  test("should require a part payment above 0 and below the total (TC-PAY-004..006)", () => {
    assert.equal(validatePartPayment("100", 38000_00), null);
    assert.ok(validatePartPayment("38000", 38000_00));
    assert.ok(validatePartPayment("0", 38000_00));
    assert.ok(validatePartPayment("", 38000_00));
  });
});

describe("house-code › QR link (TC-QR-004, TC-IDENT-007)", () => {
  const host = "app.example.com";
  const link = houseQrLink("https://app.example.com", "HSE-1A2B3C4D");
  test("should build a link to the find page", () => {
    assert.equal(link, "https://app.example.com/vendor/find?code=HSE-1A2B3C4D");
  });
  test("should read the House ID back from this app's link", () => {
    assert.equal(parseHouseCode(link, host), "HSE-1A2B3C4D");
  });
  test("should refuse the same link from another site, another path, or without a host", () => {
    assert.equal(parseHouseCode("https://evil.example/vendor/find?code=HSE-1A2B3C4D", host), null);
    assert.equal(parseHouseCode("https://app.example.com/other?code=HSE-1A2B3C4D", host), null);
    assert.equal(parseHouseCode(link), null);
  });
});

describe("errors › friendlySignUpError", () => {
  test("should explain a duplicate email (TC-AUTH-003)", () => {
    assert.match(friendlySignUpError({ code: "user_already_exists", message: "User already registered" }), /already exists/);
  });
  test("should hide unknown Supabase details", () => {
    console.error = () => {};
    assert.equal(friendlySignUpError({ code: "unexpected_failure", message: "Database error saving new user" }), "Could not create the account. Please try again.");
  });
});
