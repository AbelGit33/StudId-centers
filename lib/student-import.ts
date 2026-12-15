import "server-only";

import { studentImportRowSchema } from "@/lib/student-management";
import { readXlsxMatrix } from "@/lib/xlsx";

export type ImportedStudentRow = {
  rowNumber: number;
  data: Record<string, unknown> | null;
  errors: string[];
  warnings: string[];
};

const headers = [
  "firstName", "middleName", "lastName", "firstNameAm", "middleNameAm", "lastNameAm",
  "gender", "dateOfBirth", "nationality", "phone", "email", "region", "zone", "woreda",
  "collegeCode", "departmentCode", "programCode", "programLevel", "studyYear", "semester",
  "admissionYear", "entryType", "emergencyName", "emergencyPhone", "emergencyRelation", "bloodGroup",
] as const;

export const STUDENT_IMPORT_HEADERS = headers;

export function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index] ?? "";
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  if (quoted) throw new Error("CSV contains an unclosed quoted field.");
  if (cell.length || row.length) {
    row.push(cell);
    if (row.some((value) => value.trim())) rows.push(row);
  }
  return rows;
}

export async function readStudentImport(buffer: Buffer, fileName: string) {
  const extension = fileName.toLowerCase().split(".").pop();
  let matrix: unknown[][];

  if (extension === "csv") {
    matrix = parseCsv(buffer.toString("utf8"));
  } else if (extension === "xlsx") {
    matrix = readXlsxMatrix(buffer);
  } else {
    throw new Error("Upload a .csv or .xlsx file.");
  }

  if (!matrix.length) throw new Error("The file is empty.");
  if (matrix.length > 501) throw new Error("Import files are limited to 500 student rows.");

  const headerRow = matrix[0]?.map((value) => String(value ?? "").trim()) ?? [];
  const headerIndexes = new Map(headerRow.map((header, index) => [header, index]));
  const missingHeaders = headers.filter((header) => !headerIndexes.has(header));
  if (missingHeaders.length) throw new Error(`Missing required columns: ${missingHeaders.join(", ")}.`);

  return matrix.slice(1).map((values, index): ImportedStudentRow => {
    const raw = Object.fromEntries(headers.map((header) => [
      header,
      String(values[headerIndexes.get(header) ?? -1] ?? "").trim(),
    ]));
    if (raw.dateOfBirth && /^\d+(?:\.\d+)?$/.test(raw.dateOfBirth)) {
      const date = new Date(Date.UTC(1899, 11, 30) + Number(raw.dateOfBirth) * 86_400_000);
      raw.dateOfBirth = date.toISOString().slice(0, 10);
    }
    const parsed = studentImportRowSchema.safeParse({
      ...raw,
      programLevel: raw.programLevel || "UNDERGRADUATE",
      studyYear: raw.studyYear || "1",
      semester: raw.semester || "1",
      admissionYear: raw.admissionYear || String(new Date().getFullYear()),
      entryType: raw.entryType || "REGULAR",
      bloodGroup: raw.bloodGroup || "",
      photoStorageKey: "",
    });

    return {
      rowNumber: index + 2,
      data: parsed.success ? { ...parsed.data, collegeCode: raw.collegeCode, departmentCode: raw.departmentCode, programCode: raw.programCode } : null,
      errors: parsed.success ? [] : parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
      warnings: [],
    };
  });
}
