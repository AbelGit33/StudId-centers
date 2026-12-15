import assert from "node:assert/strict";
import test from "node:test";
import { assertCollegeScope, assertRole, ForbiddenError } from "@/lib/rbac";

test("role checks allow an assigned role and deny other roles", () => {
  const registrar = { role: { key: "REGISTRAR" }, collegeId: null };
  assert.equal(assertRole(registrar, ["REGISTRAR", "SUPER_ADMIN"]), registrar);
  assert.throws(() => assertRole(registrar, ["VERIFIER"]), ForbiddenError);
});

test("college officers stay in their assigned college; administrators are not restricted", () => {
  const officer = { role: { key: "COLLEGE_OFFICER" }, collegeId: "college-aw" };
  const admin = { role: { key: "SUPER_ADMIN" }, collegeId: null };

  assert.equal(assertCollegeScope(officer, "college-aw"), "college-aw");
  assert.equal(assertCollegeScope(officer), "college-aw");
  assert.throws(() => assertCollegeScope(officer, "college-other"), ForbiddenError);
  assert.equal(assertCollegeScope(admin, "college-other"), null);
});
