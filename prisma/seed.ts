import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { ACADEMIC_COLLEGES } from "../lib/academic-structure";

const prisma = new PrismaClient();
const DEMO_PASSWORD = "DemoPass!2026";
const seedDemo = process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_SEED === "true";
const resetDemoPasswords = process.env.RESET_DEMO_PASSWORDS === "true";

const roleRecords = [
  ["SUPER_ADMIN", "Super Admin", "Full system administration."],
  ["REGISTRAR", "Registrar", "University-wide student registration."],
  ["PRINT_OFFICER", "Print Officer", "ID card production queue."],
  ["COLLEGE_OFFICER", "College Officer", "Student records for one assigned college."],
  ["VERIFIER", "Verifier", "ID card verification."],
  ["STUDENT", "Student", "Personal student identity portal."],
] as const;

const staffRecords = [
  {
    roleKey: "SUPER_ADMIN",
    email: "superadmin@inu.edu.et",
    firstName: "Aster",
    lastName: "Demo",
    firstNameAm: "አስቴር",
    lastNameAm: "ሞዴል",
  },
  {
    roleKey: "REGISTRAR",
    email: "registrar@inu.edu.et",
    firstName: "Dawit",
    lastName: "Demo",
    firstNameAm: "ዳዊት",
    lastNameAm: "ሞዴል",
  },
  {
    roleKey: "PRINT_OFFICER",
    email: "print.officer@inu.edu.et",
    firstName: "Meron",
    lastName: "Demo",
    firstNameAm: "ሜሮን",
    lastNameAm: "ሞዴል",
  },
  {
    roleKey: "COLLEGE_OFFICER",
    email: "college.officer@inu.edu.et",
    firstName: "Abel",
    lastName: "Demo",
    firstNameAm: "አቤል",
    lastNameAm: "ሞዴል",
  },
  {
    roleKey: "VERIFIER",
    email: "verifier@inu.edu.et",
    firstName: "Liya",
    lastName: "Demo",
    firstNameAm: "ሊያ",
    lastNameAm: "ሞዴል",
  },
] as const;

const demoStudents = [
  ["Hana", "Mekonnen", "Bekele", "ሀና", "መኮንን", "በቀለ"],
  ["Dawit", "Abebe", "Tadesse", "ዳዊት", "አበበ", "ታደሰ"],
  ["Selam", "Worku", "Assefa", "ሰላም", "ወርቁ", "አሰፋ"],
  ["Mulu", "Girma", "Kebede", "ሙሉ", "ግርማ", "ከበደ"],
  ["Nahom", "Tesfaye", "Alemu", "ናሆም", "ተስፋዬ", "አለሙ"],
  ["Rahel", "Getachew", "Demissie", "ራሄል", "ጌታቸው", "ደምሴ"],
  ["Yonas", "Kassahun", "Fikru", "ዮናስ", "ካሳሁን", "ፍቅሩ"],
  ["Martha", "Tamiru", "Girma", "ማርታ", "ታምሩ", "ግርማ"],
  ["Biruk", "Solomon", "Worku", "ብሩክ", "ሰለሞን", "ወርቁ"],
  ["Tigist", "Ayele", "Bekele", "ትዕግስት", "አየለ", "በቀለ"],
  ["Samuel", "Kebede", "Mulugeta", "ሳሙኤል", "ከበደ", "ሙሉጌታ"],
  ["Bethlehem", "Tadesse", "Mekonnen", "ቤተልሔም", "ታደሰ", "መኮንን"],
  ["Henok", "Assefa", "Abebe", "ሄኖክ", "አሰፋ", "አበበ"],
  ["Eden", "Girma", "Worku", "ኤደን", "ግርማ", "ወርቁ"],
  ["Solomon", "Demissie", "Tesfaye", "ሰለሞን", "ደምሴ", "ተስፋዬ"],
  ["Fikir", "Alemu", "Getachew", "ፍቅር", "አለሙ", "ጌታቸው"],
  ["Mikiyas", "Bekele", "Tamiru", "ሚኪያስ", "በቀለ", "ታምሩ"],
  ["Saron", "Mulugeta", "Kassahun", "ሳሮን", "ሙሉጌታ", "ካሳሁን"],
  ["Abel", "Fikru", "Mekonnen", "አቤል", "ፍቅሩ", "መኮንን"],
  ["Lidya", "Worku", "Assefa", "ልድያ", "ወርቁ", "አሰፋ"],
  ["Birhanu", "Getachew", "Ayele", "ብርሃኑ", "ጌታቸው", "አየለ"],
  ["Meaza", "Tesfaye", "Kebede", "መአዛ", "ተስፋዬ", "ከበደ"],
  ["Tadesse", "Solomon", "Demissie", "ታደሰ", "ሰለሞን", "ደምሴ"],
  ["Genet", "Abebe", "Girma", "ገነት", "አበበ", "ግርማ"],
  ["Yared", "Tamiru", "Bekele", "ያሬድ", "ታምሩ", "በቀለ"],
  ["Mahlet", "Mekonnen", "Worku", "ማህሌት", "መኮንን", "ወርቁ"],
  ["Kalkidan", "Alemu", "Fikru", "ቃልኪዳን", "አለሙ", "ፍቅሩ"],
  ["Abenezer", "Kassahun", "Tadesse", "አቤኔዘር", "ካሳሁን", "ታደሰ"],
  ["Senait", "Assefa", "Mulugeta", "ሰናይት", "አሰፋ", "ሙሉጌታ"],
  ["Natnael", "Demissie", "Getachew", "ናትናኤል", "ደምሴ", "ጌታቸው"],
] as const;

const studentStatuses = [
  "DRAFT",
  "REGISTERED",
  "PENDING_PHOTO",
  "READY_FOR_PRINT",
  "PRINTED",
  "ACTIVE",
  "SUSPENDED",
  "REJECTED",
  "GRADUATED",
] as const;

/**
 * The original demo seed used a small set of placeholder departments. These
 * maps migrate any existing student to the matching official department when
 * the full academic catalogue is applied. They are intentionally explicit so
 * that rerunning the seed never guesses at a student's academic placement.
 */
const legacyProgramTargets: Record<string, string> = {
  "AGR-CRP-1": "AGR-PLS",
  "AGR-CRP-2": "AGR-HOR",
  "AGR-ANM-1": "AGR-ANM",
  "AGR-ANM-2": "AGR-VLT",
  "BE-ECN-1": "BE-ECN",
  "BE-ECN-2": "BE-ECN",
  "BE-MGT-1": "BE-MGT",
  "BE-MGT-2": "BE-ACF",
  "EBS-EDU-1": "EBS-EPM",
  "EBS-EDU-2": "EBS-TEC",
  "EBS-PSY-1": "EBS-PSY",
  "EBS-PSY-2": "EBS-SNE",
  "ET-CIV-1": "ET-CIV",
  "ET-CIV-2": "ET-CIV",
  "ET-ICT-1": "ET-CSC",
  "ET-ICT-2": "ET-ITE",
  "MHS-NUR-1": "MHS-NUR",
  "MHS-NUR-2": "MHS-MID",
  "MHS-PUB-1": "MHS-PUB",
  "MHS-PUB-2": "MHS-MLS",
  "NCS-BIO-1": "NCS-BIO",
  "NCS-BIO-2": "NCS-BIT",
  "NCS-MAT-1": "NCS-MAT",
  "NCS-MAT-2": "NCS-STA",
  "SSH-POL-1": "SSH-PIR",
  "SSH-POL-2": "SSH-PIR",
  "SSH-SOC-1": "SSH-SOC",
  "SSH-SOC-2": "SSH-SOC",
  "LAW-COM-1": "LAW-COM",
  "LAW-COM-2": "LAW-COM",
  "LAW-GOV-1": "LAW-COM",
  "LAW-GOV-2": "LAW-COM",
};

const legacyDepartmentTargets: Record<string, string> = {
  "AGR-CRP": "AGR-PLS",
  "AGR-ANM": "AGR-ANM",
  "BE-ECN": "BE-ECN",
  "BE-MGT": "BE-MGT",
  "EBS-EDU": "EBS-EPM",
  "EBS-PSY": "EBS-PSY",
  "ET-CIV": "ET-CIV",
  "ET-ICT": "ET-CSC",
  "MHS-NUR": "MHS-NUR",
  "MHS-PUB": "MHS-PUB",
  "NCS-BIO": "NCS-BIO",
  "NCS-MAT": "NCS-MAT",
  "SSH-POL": "SSH-PIR",
  "SSH-SOC": "SSH-SOC",
  "LAW-COM": "LAW-COM",
  "LAW-GOV": "LAW-COM",
};

const legacyProgramCodes = Object.keys(legacyProgramTargets);
const legacyDepartmentCodes = Object.keys(legacyDepartmentTargets);

function required<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Missing ${label} in the academic seed.`);
  return value;
}

async function seedDemoRecords(
  passwordHash: string,
  roles: Map<string, string>,
  collegeIds: Map<string, string>,
  departments: Map<string, { id: string; collegeId: string; programId: string }>,
) {
  if (resetDemoPasswords) {
    console.warn("RESET_DEMO_PASSWORDS=true: restoring demo account passwords and first-login password changes.");
  }
  const demoCollegeId = required(collegeIds.get("AGR"), "College of Agriculture");

  for (const staff of staffRecords) {
    const roleId = required(roles.get(staff.roleKey), `role ${staff.roleKey}`);

    await prisma.user.upsert({
      where: { email: staff.email },
      update: {
        firstName: staff.firstName,
        lastName: staff.lastName,
        firstNameAm: staff.firstNameAm,
        lastNameAm: staff.lastNameAm,
        roleId,
        collegeId: staff.roleKey === "COLLEGE_OFFICER" ? demoCollegeId : null,
        failedLoginAttempts: 0,
        lockedUntil: null,
        deletedAt: null,
        ...(resetDemoPasswords ? { passwordHash, mustChangePassword: true } : {}),
      },
      create: {
        email: staff.email,
        passwordHash,
        firstName: staff.firstName,
        lastName: staff.lastName,
        firstNameAm: staff.firstNameAm,
        lastNameAm: staff.lastNameAm,
        roleId,
        collegeId: staff.roleKey === "COLLEGE_OFFICER" ? demoCollegeId : null,
        mustChangePassword: true,
      },
    });
  }

  const studentRoleId = required(roles.get("STUDENT"), "student role");

  for (const [index, names] of demoStudents.entries()) {
    const [firstName, middleName, lastName, firstNameAm, middleNameAm, lastNameAm] = names;
    const college = ACADEMIC_COLLEGES[index % ACADEMIC_COLLEGES.length];
    if (!college) throw new Error(`Missing college for demo student ${index + 1}.`);
    const departmentRecord =
      college.departments[Math.floor(index / ACADEMIC_COLLEGES.length) % college.departments.length];
    if (!departmentRecord) throw new Error(`Missing department for demo student ${index + 1}.`);
    const programRecord = departmentRecord.programs[0];
    if (!programRecord) throw new Error(`Missing programme for demo student ${index + 1}.`);

    const plannedCollegeId = required(collegeIds.get(college.code), `college ${college.code}`);
    const plannedDepartment = required(departments.get(departmentRecord.code), `department ${departmentRecord.code}`);
    const plannedProgram = required(
      departments.get(departmentRecord.code),
      `programme ${programRecord.code}`,
    );

    const studentNumber = `INU-2026-${String(index + 1).padStart(4, "0")}`;
    const studentId = studentNumber;
    const status = studentStatuses[index % studentStatuses.length];
    const studentEmail = `student${String(index + 1).padStart(4, "0")}@example.edu.et`;

    const existingStudent = await prisma.student.findUnique({
      where: { studentNumber },
      select: { collegeId: true },
    });
    const collegeId = existingStudent?.collegeId ?? plannedCollegeId;

    const user = await prisma.user.upsert({
      where: { studentId },
      update: {
        firstName,
        lastName,
        firstNameAm,
        lastNameAm,
        roleId: studentRoleId,
        collegeId,
        email: studentEmail,
        failedLoginAttempts: 0,
        lockedUntil: null,
        deletedAt: null,
        ...(resetDemoPasswords ? { passwordHash, mustChangePassword: true } : {}),
      },
      create: {
        studentId,
        email: studentEmail,
        passwordHash,
        firstName,
        lastName,
        firstNameAm,
        lastNameAm,
        roleId: studentRoleId,
        collegeId: plannedDepartment.collegeId,
        mustChangePassword: true,
      },
    });

    const student = await prisma.student.upsert({
      where: { studentNumber },
      update: {
        firstName,
        middleName,
        lastName,
        firstNameAm,
        middleNameAm,
        lastNameAm,
        email: studentEmail,
        deletedAt: null,
      },
      create: {
        studentNumber,
        firstName,
        middleName,
        lastName,
        firstNameAm,
        middleNameAm,
        lastNameAm,
        gender: index % 2 === 0 ? "FEMALE" : "MALE",
        email: studentEmail,
        enrollmentYear: 2022 + (index % 5),
        status,
        collegeId: plannedDepartment.collegeId,
        departmentId: plannedDepartment.id,
        programId: plannedProgram.programId,
        userId: user.id,
      },
    });

    const cardStatus = status === "ACTIVE" ? "ACTIVE" : "PENDING";
    await prisma.idCard.upsert({
      where: { cardNumber: `ID-${studentNumber}` },
      update: { deletedAt: null },
      create: {
        cardNumber: `ID-${studentNumber}`,
        studentId: student.id,
        status: cardStatus,
        issuedAt: cardStatus === "ACTIVE" ? new Date("2026-01-15T00:00:00.000Z") : null,
        expiresAt: cardStatus === "ACTIVE" ? new Date("2030-01-15T00:00:00.000Z") : null,
      },
    });
  }
}

function initialAdminValues() {
  return {
    email: (process.env.INITIAL_ADMIN_EMAIL ?? "").trim().toLowerCase(),
    password: process.env.INITIAL_ADMIN_PASSWORD ?? "",
    firstName: (process.env.INITIAL_ADMIN_FIRST_NAME ?? "System").trim() || "System",
    lastName: (process.env.INITIAL_ADMIN_LAST_NAME ?? "Administrator").trim() || "Administrator",
    firstNameAm: (process.env.INITIAL_ADMIN_FIRST_NAME_AM ?? "ሲስተም").trim() || "ሲስተም",
    lastNameAm: (process.env.INITIAL_ADMIN_LAST_NAME_AM ?? "አስተዳዳሪ").trim() || "አስተዳዳሪ",
  };
}

async function ensureInitialAdmin(roles: Map<string, string>, requiredAdmin: boolean) {
  const admin = initialAdminValues();
  const roleId = required(roles.get("SUPER_ADMIN"), "super admin role");
  const existingSuperAdmin = await prisma.user.findFirst({
    where: { roleId, deletedAt: null },
    select: { email: true },
  });

  if (!admin.email && !admin.password) {
    if (requiredAdmin && !existingSuperAdmin) {
      throw new Error(
        "No Super Admin account exists. Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD (at least 12 characters) for the first production deploy.",
      );
    }
    return;
  }

  if (!admin.email || !admin.password) {
    throw new Error("Set both INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD, or leave both unset.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(admin.email)) {
    throw new Error("INITIAL_ADMIN_EMAIL must be a valid email address.");
  }
  if (admin.password.length < 12) {
    throw new Error("INITIAL_ADMIN_PASSWORD must contain at least 12 characters.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: admin.email },
    select: { id: true },
  });

  if (existingUser) {
    await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        roleId,
        firstName: admin.firstName,
        lastName: admin.lastName,
        firstNameAm: admin.firstNameAm,
        lastNameAm: admin.lastNameAm,
        deletedAt: null,
      },
    });
    console.info(`Initial administrator ${admin.email} already exists; the existing password was kept.`);
    return;
  }

  await prisma.user.create({
    data: {
      email: admin.email,
      passwordHash: await hash(admin.password, 12),
      firstName: admin.firstName,
      lastName: admin.lastName,
      firstNameAm: admin.firstNameAm,
      lastNameAm: admin.lastNameAm,
      roleId,
      mustChangePassword: true,
    },
  });
  console.info(`Created initial administrator ${admin.email}; a password change is required at first sign-in.`);
}

async function main() {
  const passwordHash = seedDemo ? await hash(DEMO_PASSWORD, 12) : null;
  const roles = new Map<string, string>();

  for (const [key, name, description] of roleRecords) {
    const role = await prisma.role.upsert({
      where: { key },
      update: { name, description, deletedAt: null },
      create: { key, name, description },
    });
    roles.set(key, role.id);
  }

  const collegeIds = new Map<string, string>();
  const departments = new Map<string, { id: string; collegeId: string; programId: string }>();

  for (const record of ACADEMIC_COLLEGES) {
    const college = await prisma.college.upsert({
      where: { code: record.code },
      update: { name: record.name, nameAm: record.nameAm, deletedAt: null },
      create: { code: record.code, name: record.name, nameAm: record.nameAm },
    });
    collegeIds.set(record.code, college.id);

    for (const departmentRecord of record.departments) {
      const department = await prisma.department.upsert({
        where: { code: departmentRecord.code },
        update: {
          name: departmentRecord.name,
          nameAm: departmentRecord.nameAm,
          collegeId: college.id,
          deletedAt: null,
        },
        create: {
          code: departmentRecord.code,
          name: departmentRecord.name,
          nameAm: departmentRecord.nameAm,
          collegeId: college.id,
        },
      });

      for (const programRecord of departmentRecord.programs) {
        const program = await prisma.program.upsert({
          where: { code: programRecord.code },
          update: {
            name: programRecord.name,
            nameAm: programRecord.nameAm,
            durationYears: programRecord.durationYears,
            departmentId: department.id,
            deletedAt: null,
          },
          create: {
            code: programRecord.code,
            name: programRecord.name,
            nameAm: programRecord.nameAm,
            durationYears: programRecord.durationYears,
            departmentId: department.id,
          },
        });

        departments.set(departmentRecord.code, {
          id: department.id,
          collegeId: college.id,
          programId: program.id,
        });
      }
    }
  }

  const students = await prisma.student.findMany({
    select: {
      id: true,
      collegeId: true,
      departmentId: true,
      programId: true,
      department: { select: { code: true } },
      program: { select: { code: true } },
    },
  });

  for (const student of students) {
    const targetCode =
      legacyProgramTargets[student.program.code] ??
      legacyDepartmentTargets[student.department.code];
    if (!targetCode) continue;
    const target = required(departments.get(targetCode), `target department ${targetCode}`);

    if (
      student.collegeId !== target.collegeId ||
      student.departmentId !== target.id ||
      student.programId !== target.programId
    ) {
      await prisma.student.update({
        where: { id: student.id },
        data: {
          collegeId: target.collegeId,
          departmentId: target.id,
          programId: target.programId,
        },
      });
    }
  }

  const officialDepartmentCodes = new Set(
    ACADEMIC_COLLEGES.flatMap((college) => college.departments.map((department) => department.code)),
  );
  const officialProgramCodes = new Set(
    ACADEMIC_COLLEGES.flatMap((college) =>
      college.departments.flatMap((department) => department.programs.map((program) => program.code)),
    ),
  );

  const staleProgramCodes = legacyProgramCodes.filter((code) => !officialProgramCodes.has(code));
  if (staleProgramCodes.length > 0) {
    await prisma.program.deleteMany({ where: { code: { in: staleProgramCodes } } });
  }

  const staleDepartmentCodes = legacyDepartmentCodes.filter((code) => !officialDepartmentCodes.has(code));
  if (staleDepartmentCodes.length > 0) {
    await prisma.department.deleteMany({ where: { code: { in: staleDepartmentCodes } } });
  }

  const unplacedStudents = await prisma.student.count({
    where: {
      OR: [
        { department: { code: { notIn: [...officialDepartmentCodes] } } },
        { program: { code: { notIn: [...officialProgramCodes] } } },
      ],
    },
  });
  if (unplacedStudents > 0) {
    throw new Error(`${unplacedStudents} student record(s) still reference a legacy department or programme.`);
  }

  if (seedDemo && passwordHash) {
    await seedDemoRecords(passwordHash, roles, collegeIds, departments);
  }

  await ensureInitialAdmin(roles, !seedDemo);

  const settings = [
    ["login.maxAttempts", "5"],
    ["login.lockoutMinutes", "15"],
    ["idCard.validityYears", "4"],
    ["card.validityYears", "4"],
    ["card.defaultTemplate", "classic"],
    ["card.signatoryName", "Aster Mekonnen"],
    ["brand.universityName", "INJIBARA UNIVERSITY"],
    ["brand.universityNameAm", "የኢንጅባራ ዩኒቨርሲቲ"],
    ["student.idFormat", "INU-{YEAR}-{SEQ:4}"],
    ["privacy.retentionDays", "365"],
  ];
  for (const [key, value] of settings) {
    await prisma.setting.upsert({
      where: { key },
      update: { value, deletedAt: null },
      create: { key, value },
    });
  }

  const programCount = ACADEMIC_COLLEGES.reduce(
    (total, college) =>
      total + college.departments.reduce((sum, department) => sum + department.programs.length, 0),
    0,
  );
  const departmentCount = ACADEMIC_COLLEGES.reduce(
    (total, college) => total + college.departments.length,
    0,
  );

  if (seedDemo) {
    console.info("\nINU ID demo accounts — all passwords are temporary and require a first-login change.");
    console.info(`Shared temporary password: ${DEMO_PASSWORD}`);
    console.info("Staff accounts:");
    for (const staff of staffRecords) {
      const role = roleRecords.find(([key]) => key === staff.roleKey);
      console.info(`  ${role?.[1] ?? staff.roleKey}: ${staff.email}`);
    }
    console.info("Student accounts: INU-2026-0001 through INU-2026-0030");
    console.info("College Officer scope: College of Agriculture (AGR).");
    console.info(
      `Seeded ${ACADEMIC_COLLEGES.length} colleges, ${departmentCount} departments, ${programCount} programmes, and ${demoStudents.length} students.`,
    );
  } else {
    console.info(
      `Seeded ${ACADEMIC_COLLEGES.length} colleges, ${departmentCount} departments, and ${programCount} programmes. Demo accounts were skipped.`,
    );
  }
}

main()
  .catch((error: unknown) => {
    console.error("INU ID seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
