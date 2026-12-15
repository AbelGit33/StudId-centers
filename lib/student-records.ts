import "server-only";

import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  formatStudentNumber,
  nextStudentSequence,
  type StudentRegistrationInput,
} from "@/lib/student-management";

export async function buildStudentCreateData(
  input: StudentRegistrationInput,
  actorId: string,
  studentNumber: string,
  database: PrismaClient | Prisma.TransactionClient = prisma,
): Promise<Prisma.StudentUncheckedCreateInput> {
  const department = await database.department.findFirst({
    where: {
      id: input.departmentId,
      collegeId: input.collegeId,
      deletedAt: null,
      programs: { some: { id: input.programId, deletedAt: null } },
    },
  });
  if (!department) throw new Error("The selected college, department, and program do not match.");

  return {
    studentNumber,
    firstName: input.firstName,
    middleName: input.middleName,
    lastName: input.lastName,
    firstNameAm: input.firstNameAm,
    middleNameAm: input.middleNameAm,
    lastNameAm: input.lastNameAm,
    gender: input.gender,
    dateOfBirth: new Date(`${input.dateOfBirth}T00:00:00.000Z`),
    nationality: input.nationality,
    email: input.email ?? null,
    phone: input.phone,
    region: input.region,
    zone: input.zone,
    woreda: input.woreda,
    programLevel: input.programLevel,
    studyYear: input.studyYear,
    semester: input.semester,
    admissionYear: input.admissionYear,
    entryType: input.entryType,
    emergencyName: input.emergencyName,
    emergencyPhone: input.emergencyPhone,
    emergencyRelation: input.emergencyRelation,
    bloodGroup: input.bloodGroup || null,
    photoStorageKey: input.photoStorageKey || null,
    enrollmentYear: input.admissionYear,
    status: "REGISTERED",
    collegeId: input.collegeId,
    departmentId: input.departmentId,
    programId: input.programId,
    createdBy: actorId,
  };
}

export async function createStudentRecords(inputs: readonly StudentRegistrationInput[], actorId: string) {
  return prisma.$transaction(async (transaction) => {
    const setting = await transaction.setting.findFirst({
      where: { key: "student.idFormat", deletedAt: null },
      select: { value: true },
    });
    const format = setting?.value ?? "INU-{YEAR}-{SEQ:4}";
    const existingNumbers = (await transaction.student.findMany({
      select: { studentNumber: true },
    })).map((student) => student.studentNumber);
    const created = [];

    for (const input of inputs) {
      const college = await transaction.college.findFirst({
        where: { id: input.collegeId, deletedAt: null },
        select: { code: true },
      });
      if (!college) throw new Error("The selected college is no longer available.");

      const sequence = nextStudentSequence(
        format,
        input.admissionYear,
        [...existingNumbers, ...created.map((student) => student.studentNumber)],
        college.code,
      );
      const studentNumber = formatStudentNumber(format, {
        year: input.admissionYear,
        sequence,
        collegeCode: college.code,
      });
      const data = await buildStudentCreateData(input, actorId, studentNumber, transaction);
      const student = await transaction.student.create({ data });
      created.push(student);
      await transaction.auditLog.create({
        data: {
          actorId,
          action: "STUDENT_CREATED",
          targetType: "Student",
          targetId: student.id,
          details: `status=REGISTERED; studentNumber=${student.studentNumber}`,
          createdBy: actorId,
        },
      });
    }

    return created;
  }, { timeout: 30_000 });
}

export function duplicateStudentWhere(input: StudentRegistrationInput): Prisma.StudentWhereInput {
  return {
    deletedAt: null,
    dateOfBirth: new Date(`${input.dateOfBirth}T00:00:00.000Z`),
    phone: input.phone,
  };
}

export async function findPossibleDuplicates(input: StudentRegistrationInput, excludeId?: string) {
  const candidates = await prisma.student.findMany({
    where: {
      ...duplicateStudentWhere(input),
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: {
      id: true,
      studentNumber: true,
      firstName: true,
      middleName: true,
      lastName: true,
      college: { select: { name: true } },
    },
    take: 50,
  });
  const normalize = (value: string) => value.trim().toLocaleLowerCase();
  return candidates.filter((student) =>
    normalize(student.firstName) === normalize(input.firstName) &&
    normalize(student.middleName) === normalize(input.middleName) &&
    normalize(student.lastName) === normalize(input.lastName),
  ).slice(0, 5);
}
