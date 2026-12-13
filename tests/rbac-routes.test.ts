// RBAC regression test: every API route that changes data must check the caller's role right first,
// and every right it checks must be one the Roles screen can give (ACTION_MAP). A new route that
// forgets authorize(...) makes this test fail.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, it } from "node:test";
import { friendlyError } from "../src/lib/errors";
import { ACTION_MAP, permissionKey, unauthorized } from "../src/lib/rbac";

const API = join(import.meta.dirname, "../src/app/api");
// Routes open to anyone or to every logged-in user (no module right involved).
const OPEN = new Set(["auth/login", "auth/register", "auth/logout", "auth/forgot-password", "auth/change-password"]);
const SELF = new Set(["profile", "profile/password"]); // own account only: authorizeUser()

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? routeFiles(path) : name === "route.ts" ? [path] : [];
  });
}

/** Each exported handler (GET / POST / PATCH / PUT / DELETE) with its own source text. */
function handlers(source: string) {
  const parts = source.split(/export const (GET|POST|PATCH|PUT|DELETE) = /).slice(1);
  const list: { method: string; body: string }[] = [];
  for (let i = 0; i < parts.length; i += 2) list.push({ method: parts[i], body: parts[i + 1] });
  return list;
}

const files = routeFiles(API).map((file) => ({
  file,
  name: relative(API, file).replace(/\/route\.ts$/, "").replace(/\[[^\]]+\]\/?/g, "").replace(/\/$/, ""),
  source: readFileSync(file, "utf8"),
}));
const known = new Set(ACTION_MAP.map((a) => permissionKey(a.module, a.right)));

describe("RBAC on every API route", () => {
  it("finds the API routes", () => assert.ok(files.length >= 20, `only ${files.length} route files`));

  for (const { name, source } of files) {
    if (OPEN.has(name)) continue;
    for (const { method, body } of handlers(source)) {
      it(`${method} /api/${name} checks a right before touching the database`, () => {
        const guard = SELF.has(name) ? body.indexOf("authorizeUser()") : body.search(/authorize\("(admin|builder|vendor)", \{ module: "/);
        assert.ok(guard >= 0, "no authorize(role, { module, right }) call");
        const db = body.search(/\.rpc\(|\.from\(|createClient\(\)/);
        assert.ok(db === -1 || guard < db, "the database is used before the right is checked");
      });
    }
  }

  it("every right a route checks exists in the action map (and so in the Roles screen)", () => {
    const checked = files.flatMap(({ source }) => [...source.matchAll(/\{ module: "(\w+)", right: "(\w+)" \}/g)].map((m) => permissionKey(m[1], m[2])));
    assert.ok(checked.length >= 15);
    for (const key of checked) assert.ok(known.has(key), `${key} is not in ACTION_MAP`);
  });
});

describe("403 Unauthorized messages", () => {
  it("name the missing module and right", () => {
    assert.equal(unauthorized("Invoices", "create"), "Unauthorized: your role does not have Invoices: create.");
  });

  it("the database refusal (42501) keeps our own text and never leaks other details", () => {
    assert.equal(friendlyError({ code: "42501", message: "Unauthorized: your role does not have Payments: create" }), "Unauthorized: your role does not have Payments: create");
    assert.equal(friendlyError({ code: "42501", message: "new row violates row-level security policy for table houses" }), "Unauthorized: you are not allowed to do that.");
  });
});
