import { describe, expect, it } from "vitest";
import { assertOwnStudentData, StudentOwnershipError } from "../lib/student-ownership";
import { classifyVerificationStatus, generateVerificationToken, verifyTokenSignature } from "../lib/verification";

describe("Phase 9 security unit tests", () => {
  it("validates ownership boundaries", () => {
    expect(assertOwnStudentData("student-1", "student-1")).toBe(true);
    expect(() => assertOwnStudentData("student-1", "student-2")).toThrow(StudentOwnershipError);
  });

  it("validates and classifies verification tokens", () => {
    const generated = generateVerificationToken();
    expect(verifyTokenSignature(generated.token)?.randomId).toBe(generated.randomId);
    expect(classifyVerificationStatus({ signatureValid: true, cardFound: true, cardStatus: "ACTIVE", expiresAt: new Date("2099-01-01") })).toBe("VALID");
  });
});
