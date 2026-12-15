import { z } from "zod";
import { STUDENT_STATUSES, type StudentStatus } from "@/lib/roles";

const optionalEmail = z.preprocess(
  (value) => value === "" ? undefined : typeof value === "string" ? value.trim().toLowerCase() : value,
  z.string().email().max(254).optional(),
);

const optionalText = (max = 120) => z.string().trim().max(max).optional().or(z.literal(""));

export const personalStepSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  middleName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  firstNameAm: z.string().trim().min(1).max(80),
  middleNameAm: z.string().trim().min(1).max(80),
  lastNameAm: z.string().trim().min(1).max(80),
  gender: z.enum(["FEMALE", "MALE"]),
  dateOfBirth: z.string().date().refine((value) => value <= new Date().toISOString().slice(0, 10), "Date of birth must be in the past."),
  nationality: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(7).max(24),
  email: optionalEmail,
  region: z.string().trim().min(1).max(100),
  zone: z.string().trim().min(1).max(100),
  woreda: z.string().trim().min(1).max(100),
});

export const academicStepSchema = z.object({
  collegeId: z.string().min(1),
  departmentId: z.string().min(1),
  programId: z.string().min(1),
  programLevel: z.enum(["UNDERGRADUATE", "POSTGRADUATE", "DOCTORAL"]),
  studyYear: z.coerce.number().int().min(1).max(12),
  semester: z.coerce.number().int().min(1).max(3),
  admissionYear: z.coerce.number().int().min(1990).max(2100),
  entryType: z.enum(["REGULAR", "EXTENSION", "TRANSFER", "DISTANCE"]),
});

export const emergencyStepSchema = z.object({
  emergencyName: z.string().trim().min(1).max(160),
  emergencyPhone: z.string().trim().min(7).max(24),
  emergencyRelation: z.string().trim().min(1).max(80),
  bloodGroup: z.enum(["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
});

export const photoStepSchema = z.object({
  photoStorageKey: optionalText(512),
});

export const studentRegistrationSchema = personalStepSchema
  .merge(academicStepSchema)
  .merge(emergencyStepSchema)
  .merge(photoStepSchema);

export const studentImportRowSchema = studentRegistrationSchema.omit({
  collegeId: true,
  departmentId: true,
  programId: true,
});

export type StudentRegistrationInput = z.infer<typeof studentRegistrationSchema>;

const transitions: Record<StudentStatus, readonly StudentStatus[]> = {
  DRAFT: ["REGISTERED"],
  REGISTERED: ["PENDING_PHOTO", "REJECTED"],
  PENDING_PHOTO: ["REGISTERED", "READY_FOR_PRINT", "REJECTED"],
  READY_FOR_PRINT: ["PRINTED", "REJECTED"],
  PRINTED: ["ACTIVE", "REJECTED"],
  ACTIVE: ["SUSPENDED", "GRADUATED"],
  SUSPENDED: ["ACTIVE", "GRADUATED"],
  REJECTED: ["REGISTERED"],
  GRADUATED: [],
};

export function isStudentStatus(value: string): value is StudentStatus {
  return (STUDENT_STATUSES as readonly string[]).includes(value);
}

export function canTransitionStudentStatus(from: string, to: string) {
  return isStudentStatus(from) && transitions[from].includes(to as StudentStatus);
}

export function getStudentStatusTransitions(status: string) {
  return isStudentStatus(status) ? transitions[status] : [];
}

export function formatStudentNumber(
  format: string,
  values: { year: number; sequence: number; collegeCode?: string },
) {
  if (!Number.isSafeInteger(values.year) || !Number.isSafeInteger(values.sequence) || values.sequence < 1) {
    throw new Error("Student ID year and sequence must be positive integers.");
  }

  return format.replace(/\{(YEAR|COLLEGE|SEQ(?::(\d+))?)\}/g, (_token, key: string, width?: string) => {
    if (key === "YEAR") return String(values.year);
    if (key === "COLLEGE") {
      if (!values.collegeCode) throw new Error("The ID format requires a college code.");
      return values.collegeCode;
    }

    return String(values.sequence).padStart(Number(width ?? 1), "0");
  });
}

export function studentNumberPattern(format: string, year: number, collegeCode?: string) {
  const tokenPattern = /\{(YEAR|COLLEGE|SEQ(?::\d+)?)\}/g;
  let pattern = "";
  let cursor = 0;
  let hasSequence = false;

  for (const match of format.matchAll(tokenPattern)) {
    const index = match.index ?? 0;
    pattern += escapeRegExp(format.slice(cursor, index));
    const token = match[1];
    if (token === "YEAR") pattern += escapeRegExp(String(year));
    else if (token === "COLLEGE") pattern += escapeRegExp(collegeCode ?? "");
    else {
      pattern += "(\\d+)";
      hasSequence = true;
    }
    cursor = index + match[0].length;
  }

  if (!hasSequence) throw new Error("Student ID format must include a {SEQ} token.");
  return new RegExp(`^${pattern}${escapeRegExp(format.slice(cursor))}$`);
}

export function nextStudentSequence(
  format: string,
  year: number,
  existingNumbers: readonly string[],
  collegeCode?: string,
) {
  const pattern = studentNumberPattern(format, year, collegeCode);
  const tokens = [...format.matchAll(/\{(YEAR|COLLEGE|SEQ(?::\d+)?)\}/g)];
  const sequenceTokens = tokens.filter(([token]) => token?.startsWith("{SEQ"));
  if (sequenceTokens.length !== 1) throw new Error("Student ID format must include exactly one {SEQ} token.");
  const sequenceGroupIndex = 1;

  return existingNumbers.reduce((next, studentNumber) => {
    const match = pattern.exec(studentNumber);
    if (!match) return next;
    return Math.max(next, Number(match[sequenceGroupIndex]) + 1);
  }, 1);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
