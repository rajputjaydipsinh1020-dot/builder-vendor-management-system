import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mailEnv } from "../src/lib/mail/env";
import { INCLUDE_PASSWORD, welcomeEmail } from "../src/lib/mail/templates/welcome";

const input = { kind: "welcome" as const, name: "Asha <b>Rao</b>", email: "asha@example.com", password: "Abcdef1!", loginUrl: "https://app.example.com/login", year: 2026 };

describe("welcomeEmail", () => {
  it("has the logo, the login details, the login link and the copyright line", () => {
    const { subject, html, text } = welcomeEmail(input);
    assert.match(subject, /account is ready/);
    assert.ok(html.includes('src="cid:logo"'));
    assert.ok(html.includes("asha@example.com"));
    assert.ok(html.includes('href="https://app.example.com/login"'));
    assert.ok(html.includes("© 2026 Builder–Vendor") || html.includes("&copy; 2026 Builder–Vendor"));
    assert.ok(text.includes("https://app.example.com/login") && text.includes("© 2026 Builder–Vendor"));
  });

  it("escapes what the admin typed, so a name cannot inject HTML", () => {
    const { html } = welcomeEmail(input);
    assert.ok(!html.includes("<b>Rao</b>"));
    assert.ok(html.includes("Asha &lt;b&gt;Rao&lt;/b&gt;"));
  });

  it("includes the temporary password only while INCLUDE_PASSWORD is on", () => {
    const { html, text } = welcomeEmail(input);
    assert.equal(html.includes("Abcdef1!"), INCLUDE_PASSWORD);
    assert.equal(text.includes("Abcdef1!"), INCLUDE_PASSWORD);
  });

  it("the reset email says so", () => {
    assert.match(welcomeEmail({ ...input, kind: "reset" }).subject, /password was reset/);
  });
});

describe("mailEnv", () => {
  it("is null until the SMTP settings are filled in", () => {
    const saved = { ...process.env };
    delete process.env.SMTP_HOST; delete process.env.SMTP_USER; delete process.env.SMTP_PASS;
    assert.equal(mailEnv(), null);
    Object.assign(process.env, { SMTP_HOST: "smtp.example.com", SMTP_USER: "me@example.com", SMTP_PASS: "pw", SMTP_PORT: "465" });
    const env = mailEnv();
    assert.equal(env?.secure, true);
    assert.equal(env?.appUrl, "http://localhost:3000");
    process.env = saved;
  });
});
