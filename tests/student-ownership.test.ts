import assert from "node:assert/strict";
import test from "node:test";
import { assertOwnStudentData, StudentOwnershipError } from "../lib/student-ownership";

test("student can access only its matching student user", () => {
  assert.equal(assertOwnStudentData("user-1", "user-1"), true);
});

test("student cannot access another student's profile", () => {
  assert.throws(() => assertOwnStudentData("user-1", "user-2"), StudentOwnershipError);
});

test("missing ownership identity is denied", () => {
  assert.throws(() => assertOwnStudentData(null, "user-2"), StudentOwnershipError);
  assert.throws(() => assertOwnStudentData("user-1", null), StudentOwnershipError);
});
