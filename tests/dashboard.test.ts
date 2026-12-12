import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dashboardKpis, formatShare } from "../src/lib/dashboard";
import type { DashboardStats } from "../src/lib/types";

const stats = (overrides: Partial<DashboardStats> = {}): DashboardStats => ({
  total_houses: 3, total_invoices: 5, pending_invoices: 1, rejected_invoices: 1,
  total_purchases: 197351.5, total_paid: 88000, outstanding: 109351.5, pending_amount: 12000,
  ...overrides,
});

describe("dashboardKpis", () => {
  it("matches the seed / worked example (requirements 08)", () => {
    const k = dashboardKpis(stats());
    assert.equal(k.approvedInvoices, 3);
    assert.equal(k.averageApproved, 65783.83); // 197,351.50 ÷ 3
    assert.equal(k.approvalRate, 0.75); // 3 approved of 4 reviewed
    assert.equal(formatShare(k.collectedShare), "44.5%"); // 88,000 ÷ 197,351.50 = 44.59…
  });

  it("returns null instead of 0% when there is nothing to divide by", () => {
    const k = dashboardKpis(stats({ total_invoices: 2, pending_invoices: 2, rejected_invoices: 0, total_purchases: 0, total_paid: 0 }));
    assert.deepEqual(k, { approvedInvoices: 0, collectedShare: null, approvalRate: null, averageApproved: null });
  });

  it("accepts numeric values that arrive as strings", () => {
    const k = dashboardKpis(stats({ total_purchases: "100.10" as unknown as number, total_paid: "100.10" as unknown as number }));
    assert.equal(k.collectedShare, 1);
  });
});

describe("formatShare", () => {
  it("rounds down, never shows 100% early, and handles float edge cases", () => {
    assert.equal(formatShare(0.9999), "99.9%");
    assert.equal(formatShare(1), "100.0%");
    assert.equal(formatShare(0.29), "29.0%");
    assert.equal(formatShare(0), "0.0%");
    assert.equal(formatShare(null), "–");
  });
});
