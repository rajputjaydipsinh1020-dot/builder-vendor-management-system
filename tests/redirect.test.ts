import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { safeNextPath } from "../src/lib/redirect";

describe("redirect › safeNextPath", () => {
  test("should keep a path on this site (TC-QR-010)", () => {
    assert.equal(safeNextPath("/vendor/find?code=HSE-1A2B3C4D"), "/vendor/find?code=HSE-1A2B3C4D");
  });
  test("should send open-redirect attempts to the dashboard", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "/x?u=https://evil.example", "", "vendor"]) {
      assert.equal(safeNextPath(bad), "/", bad);
    }
  });
});
