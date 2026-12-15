import assert from "node:assert/strict";
import test from "node:test";
import {
  canTransitionStudentStatus,
  formatStudentNumber,
  nextStudentSequence,
  studentNumberPattern,
} from "@/lib/student-management";

test("formats configurable student numbers with year, college, and padded sequence", () => {
  assert.equal(
    formatStudentNumber("INU-{YEAR}-{COLLEGE}-{SEQ:5}", { year: 2026, collegeCode: "AGR", sequence: 42 }),
    "INU-2026-AGR-00042",
  );
  assert.equal(formatStudentNumber("STU/{YEAR}/{SEQ}", { year: 2025, sequence: 7 }), "STU/2025/7");
});

test("next student sequence finds the highest matching ID and ignores other formats", () => {
  assert.equal(
    nextStudentSequence("INU-{YEAR}-{SEQ:4}", 2026, ["INU-2026-0003", "INU-2026-0012", "INU-2025-0099", "other"]),
    13,
  );
  assert.equal(nextStudentSequence("INU-{YEAR}-{COLLEGE}-{SEQ:3}", 2026, ["INU-2026-AGR-019"], "AGR"), 20);
  assert.throws(() => studentNumberPattern("INU-{YEAR}", 2026), /include a \{SEQ\}/);
});

test("student status rules allow valid next steps and reject bypasses", () => {
  assert.equal(canTransitionStudentStatus("DRAFT", "REGISTERED"), true);
  assert.equal(canTransitionStudentStatus("DRAFT", "ACTIVE"), false);
  assert.equal(canTransitionStudentStatus("REGISTERED", "PENDING_PHOTO"), true);
  assert.equal(canTransitionStudentStatus("ACTIVE", "SUSPENDED"), true);
  assert.equal(canTransitionStudentStatus("GRADUATED", "ACTIVE"), false);
  assert.equal(canTransitionStudentStatus("unknown", "ACTIVE"), false);
});
