import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateModule, validateNewPassword, validateRight, validateRole, validateUser, validateWidgets } from "../src/lib/admin-validation";
import { WIDGETS, enabledWidgets } from "../src/lib/dashboard-widgets";
import { navFor } from "../src/lib/nav";
import { PASSWORD_RULES, generatePassword, validateStrongPassword } from "../src/lib/password-rules";
import { ACTION_MAP, RIGHT_NAMES, hasPermission, permissionKey } from "../src/lib/rbac";

describe("validateStrongPassword (8-15, capital, small, number, special)", () => {
  it("accepts a password that meets every rule, at both length limits", () => {
    assert.equal(validateStrongPassword("Abcdef1!"), null); // 8
    assert.equal(validateStrongPassword("Abcdefghijklm1!"), null); // 15
  });

  it("names the first broken rule", () => {
    assert.match(validateStrongPassword("Abc1!") ?? "", /8 to 15/); // too short
    assert.match(validateStrongPassword("Abcdefghijklmn1!") ?? "", /8 to 15/); // 16
    assert.match(validateStrongPassword("abcdef1!") ?? "", /capital/);
    assert.match(validateStrongPassword("ABCDEF1!") ?? "", /small/);
    assert.match(validateStrongPassword("Abcdefg!") ?? "", /number/);
    assert.match(validateStrongPassword("Abcdefg1") ?? "", /special/);
  });

  it("a generated password always passes, and is not the same twice", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const password = generatePassword();
      assert.equal(validateStrongPassword(password), null, password);
      assert.ok(PASSWORD_RULES.every((rule) => rule.test(password)));
      seen.add(password);
    }
    assert.ok(seen.size > 190);
  });

  it("the change-password page also needs both fields to match", () => {
    assert.equal(validateNewPassword("Abcdef1!", "Abcdef1!"), null);
    assert.match(validateNewPassword("Abcdef1!", "Abcdef1?") ?? "", /do not match/);
    assert.match(validateNewPassword("weak", "weak") ?? "", /8 to 15/);
  });
});

describe("permissions", () => {
  const granted = new Set([permissionKey("Houses", "read"), permissionKey("Houses", "create")]);

  it("checks the module and the right together", () => {
    assert.equal(hasPermission(granted, "Houses", "create"), true);
    assert.equal(hasPermission(granted, "Houses", "delete"), false);
    assert.equal(hasPermission(granted, "Invoices", "read"), false);
  });

  it("the menu shows only modules the role may read", () => {
    const menu = navFor("builder", new Set([permissionKey("Dashboard", "read"), permissionKey("Houses", "read"), permissionKey("Invoices", "create")]));
    assert.deepEqual(menu.map((g) => g.title), ["Builder"]);
    assert.deepEqual(menu[0].links.map((l) => l.label), ["Dashboard", "Houses"]); // Invoices: create only, no read
    assert.deepEqual(navFor("admin", new Set()), []);
  });

  it("the super admin menu has the Admin, Builder and Vendor groups", () => {
    const all = new Set(["Dashboard", "Houses", "Invoices", "Users", "Roles", "Modules", "Rights"].map((m) => permissionKey(m, "read")));
    assert.deepEqual(navFor("admin", all).map((g) => g.title), ["Admin", "Builder", "Vendor"]);
  });
});

describe("action map", () => {
  it("lists every module-right once, with a preset right name", () => {
    const keys = ACTION_MAP.map((a) => permissionKey(a.module, a.right));
    assert.equal(new Set(keys).size, keys.length);
    assert.ok(ACTION_MAP.every((a) => (RIGHT_NAMES as readonly string[]).includes(a.right) && a.controls.length > 5));
  });
});

describe("dashboard widgets", () => {
  it("everything is on until a saved row switches it off", () => {
    assert.equal(enabledWidgets("builder", []).size, WIDGETS.builder.length);
    const on = enabledWidgets("builder", [{ widget_key: "card_paid", enabled: false }, { widget_key: "hero", enabled: true }]);
    assert.equal(on.has("card_paid"), false);
    assert.equal(on.has("hero"), true);
    assert.equal(on.size, WIDGETS.builder.length - 1);
  });

  it("ignores saved keys that are not in the catalogue", () => {
    assert.equal(enabledWidgets("vendor", [{ widget_key: "nonsense", enabled: true }]).size, WIDGETS.vendor.length);
  });

  it("every catalogue key is a valid database key", () => {
    for (const defs of Object.values(WIDGETS)) {
      assert.equal(validateWidgets(defs.map((d) => ({ key: d.key, enabled: true }))), null);
    }
    assert.ok(validateWidgets([{ key: "BAD KEY", enabled: true }]));
  });
});

describe("admin form validation", () => {
  const uuid = "123e4567-e89b-42d3-a456-426614174000";
  const user = { email: "a@b.co", password: "Abcdef1!", fullName: "Asha Rao", companyName: "", roleId: uuid, status: "active", avatarPath: "" };

  it("user: creating needs email and a strong password, editing does not", () => {
    assert.equal(validateUser(user, true), null);
    assert.match(validateUser({ ...user, password: "weak" }, true) ?? "", /Password/);
    assert.match(validateUser({ ...user, email: "nope" }, true) ?? "", /email/);
    assert.equal(validateUser({ ...user, email: "", password: "" }, false), null);
    assert.match(validateUser({ ...user, roleId: "x" }, false) ?? "", /role/i);
    assert.match(validateUser({ ...user, status: "gone" }, false) ?? "", /Active/);
  });

  it("user: only an uploaded avatar file name is accepted", () => {
    assert.equal(validateUser({ ...user, avatarPath: `${uuid}.png` }, false), null);
    assert.match(validateUser({ ...user, avatarPath: "../../etc/passwd" }, false) ?? "", /image/);
  });

  it("role: name, status, dashboard type (create only) and permission ids", () => {
    const role = { name: "Site Manager", kind: "builder", status: "active", permissions: [{ module_id: uuid, right_id: uuid }] };
    assert.equal(validateRole(role, true), null);
    assert.ok(validateRole({ ...role, name: "x" }, true));
    assert.ok(validateRole({ ...role, kind: "root" }, true));
    assert.equal(validateRole({ ...role, kind: "" }, false), null);
    assert.ok(validateRole({ ...role, permissions: [{ module_id: "1", right_id: uuid }] }, false));
  });

  it("module and right", () => {
    assert.equal(validateModule({ name: "Reports", status: "inactive" }), null);
    assert.ok(validateModule({ name: "R", status: "active" }));
    assert.equal(validateRight({ name: "create", url: "/houses/new", status: "active" }), null);
    assert.ok(validateRight({ name: "fly", url: "/x", status: "active" })); // not in the predefined list
    assert.ok(validateRight({ name: "read", url: "houses", status: "active" })); // must start with /
    assert.ok(validateRight({ name: "read", url: "/a b", status: "active" }));
  });
});
