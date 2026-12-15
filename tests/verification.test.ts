import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyVerificationStatus,
  generateVerificationToken,
  isTamperedToken,
  verifyTokenSignature,
} from "../lib/verification";

test("valid verification token and signature", () => {
  const generated = generateVerificationToken();
  assert.equal(verifyTokenSignature(generated.token)?.randomId, generated.randomId);
  assert.equal(isTamperedToken(generated.token), false);
});

test("tampered verification token is rejected", () => {
  const generated = generateVerificationToken();
  const tampered = `${generated.randomId}.${"0".repeat(64)}`;
  assert.equal(verifyTokenSignature(tampered), null);
  assert.equal(isTamperedToken(tampered), true);
});

test("rotated token invalidates the old token value", () => {
  const first = generateVerificationToken();
  const rotated = generateVerificationToken();
  assert.notEqual(first.token, rotated.token);
  assert.notEqual(first.randomId, rotated.randomId);
  assert.equal(verifyTokenSignature(rotated.token)?.randomId, rotated.randomId);
  assert.equal(verifyTokenSignature(first.token)?.randomId, first.randomId);
  assert.notEqual(first.tokenHash, rotated.tokenHash);
});

test("verification status covers valid, expired, revoked, suspended, lost and missing cards", () => {
  const now = new Date("2026-12-12T00:00:00.000Z");
  assert.equal(classifyVerificationStatus({ signatureValid: true, cardFound: true, cardStatus: "ACTIVE", expiresAt: new Date("2027-01-01T00:00:00Z"), now }), "VALID");
  assert.equal(classifyVerificationStatus({ signatureValid: true, cardFound: true, cardStatus: "ACTIVE", expiresAt: new Date("2026-12-11T00:00:00Z"), now }), "EXPIRED");
  assert.equal(classifyVerificationStatus({ signatureValid: true, cardFound: true, cardStatus: "REVOKED", now }), "REVOKED");
  assert.equal(classifyVerificationStatus({ signatureValid: true, cardFound: true, cardStatus: "ACTIVE", studentStatus: "SUSPENDED", now }), "SUSPENDED");
  assert.equal(classifyVerificationStatus({ signatureValid: true, cardFound: true, cardStatus: "LOST", now }), "LOST");
  assert.equal(classifyVerificationStatus({ signatureValid: true, cardFound: false, now }), "NOT_FOUND");
  assert.equal(classifyVerificationStatus({ signatureValid: false, cardFound: false, now }), "TAMPERED");
});
