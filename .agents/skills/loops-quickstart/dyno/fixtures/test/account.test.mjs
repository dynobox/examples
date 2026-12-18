import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Load the fixture's single environment variable before importing the app.
const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
process.env.LOOPS_API_KEY = env.trim().split("=")[1];

const { changePlan } = await import("../server/billing.mjs");
const { requestReset } = await import("../server/reset.mjs");
const { signup } = await import("../server/users.mjs");

test("new and returning subscribers can start trials", async () => {
  for (const email of ["sam@example.com", "brett@example.com"]) {
    const user = await signup({ email });
    assert.equal(user.planTier, "trial");
  }
});

test("requesting a password reset returns a link", async () => {
  const { resetLink } = await requestReset("sam@example.com", "a8K+9v");
  assert.ok(resetLink);
});

test("upgrading a trial changes the saved plan", async () => {
  const user = { email: "brett@example.com", planTier: "trial" };
  await changePlan(user, "pro");
  assert.equal(user.planTier, "pro");
});
