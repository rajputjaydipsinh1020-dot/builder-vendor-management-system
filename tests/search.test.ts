import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { cleanSearch, invoiceNumberFrom, isUuid } from "../src/lib/search";

describe("search › cleanSearch", () => {
  test("should keep letters, digits, spaces and hyphens", () => {
    assert.equal(cleanSearch("  Green  Villa-A1 "), "Green Villa-A1");
  });
  test("should strip PostgREST filter syntax so the search cannot change the query", () => {
    assert.equal(cleanSearch("a%,status.eq.approved)"), "a status eq approved");
    assert.equal(cleanSearch("' OR 1=1 --"), "OR 1 1 --");
  });
  test("should cap the text at 60 characters and allow non-English letters", () => {
    assert.equal(cleanSearch("x".repeat(100)).length, 60);
    assert.equal(cleanSearch("शाह कंस्ट्रक्शन"), "शाह कंस्ट्रक्शन");
  });
});

describe("search › invoiceNumberFrom", () => {
  test("should read INV-000123, inv123 and 123", () => {
    assert.equal(invoiceNumberFrom("INV-000123"), 123);
    assert.equal(invoiceNumberFrom(" inv123 "), 123);
    assert.equal(invoiceNumberFrom("123"), 123);
  });
  test("should return null for names, zero and empty text", () => {
    assert.equal(invoiceNumberFrom("Patel Cement"), null);
    assert.equal(invoiceNumberFrom("INV-0"), null);
    assert.equal(invoiceNumberFrom(""), null);
  });
});

describe("search › isUuid", () => {
  test("should accept a database id and refuse anything else", () => {
    assert.ok(isUuid("3f1c2b4a-1d2e-4f50-9a6b-7c8d9e0f1a2b"));
    assert.ok(!isUuid("3f1c2b4a"));
    assert.ok(!isUuid("' or 1=1"));
  });
});
