import test from "node:test";
import assert from "node:assert/strict";
import {
  createAdminSessionToken,
  verifyAdminSessionToken,
  hashPassword,
  verifyPasswordHash,
} from "../lib/admin-session.js";

test("createAdminSessionToken and verifyAdminSessionToken validate HMAC tokens", async () => {
  const secret = "super-secret-env-key";
  const token = await createAdminSessionToken(secret);

  assert.equal(await verifyAdminSessionToken(token, secret), true);
  assert.equal(await verifyAdminSessionToken(token, "wrong-secret"), false);
  assert.equal(await verifyAdminSessionToken(`${token}x`, secret), false);
  // Legacy raw-password fallback compatibility
  assert.equal(await verifyAdminSessionToken(secret, secret), true);
});

test("hashPassword and verifyPasswordHash verify PBKDF2-SHA256 hashes", async () => {
  const record = await hashPassword("MyNewSecurePass123!");
  assert.ok(record.salt);
  assert.ok(record.hash);

  assert.equal(await verifyPasswordHash("MyNewSecurePass123!", record), true);
  assert.equal(await verifyPasswordHash("wrong-password", record), false);
});
