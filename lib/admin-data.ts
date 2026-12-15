import "server-only";

import { prisma } from "@/lib/prisma";

export async function getAdminOverview() {
  const now = new Date();
  const startToday = new Date(now);
  startToday.setHours(0, 0, 0, 0);
  const in30Days = new Date(now);
  in30Days.setDate(in30Days.getDate() + 30);

  const [
    totalStudents,
    issuedCards,
    pendingPhotos,
    expiringCards,
    scansToday,
    students,
    colleges,
    statuses,
    scans,
  ] = await Promise.all([
    prisma.student.count({ where: { deletedAt: null } }),
    prisma.idCard.count({ where: { status: { in: ["ACTIVE", "PRINTED"] }, deletedAt: null } }),
    prisma.photo.count({ where: { status: "PENDING_REVIEW", deletedAt: null } }),
    prisma.idCard.count({ where: { status: "ACTIVE", deletedAt: null, expiresAt: { gte: now, lte: in30Days } } }),
    prisma.scanLog.count({ where: { deletedAt: null, createdAt: { gte: startToday } } }),
    prisma.student.findMany({
      where: { deletedAt: null },
      select: { createdAt: true, status: true, college: { select: { id: true, name: true } } },
    }),
    prisma.college.findMany({ where: { deletedAt: null }, select: { id: true, name: true } }),
    prisma.student.groupBy({ by: ["status"], where: { deletedAt: null }, _count: { _all: true } }),
    prisma.scanLog.findMany({
      where: { deletedAt: null, createdAt: { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) } },
      select: { result: true, createdAt: true },
    }),
  ]);

  const monthMap = new Map<string, number>();
  for (let index = 11; index >= 0; index--) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    monthMap.set(date.toISOString().slice(0, 7), 0);
  }
  for (const student of students) {
    const month = student.createdAt.toISOString().slice(0, 7);
    if (monthMap.has(month)) monthMap.set(month, (monthMap.get(month) ?? 0) + 1);
  }
  const registrations = Array.from(monthMap.entries()).map(([month, count]) => ({
    month,
    registrations: count,
  }));

  const collegeCounts = new Map<string, number>(colleges.map((college) => [college.name, 0]));
  for (const student of students) {
    collegeCounts.set(student.college.name, (collegeCounts.get(student.college.name) ?? 0) + 1);
  }
  const studentsByCollege = Array.from(collegeCounts.entries()).map(([name, value]) => ({ name, value }));

  const verificationSuccess = scans.filter((scan) => scan.result === "VALID").length;
  const verificationFail = scans.length - verificationSuccess;
  const verification = [
    { name: "Success", value: verificationSuccess },
    { name: "Failed", value: verificationFail },
  ];

  const statusDistribution = statuses.map((entry) => ({
    name: entry.status,
    value: entry._count._all,
  }));

  const [pendingApprovals, printQueue, lostRequests, expiring] = await Promise.all([
    prisma.photo.count({ where: { status: "PENDING_REVIEW", deletedAt: null } }),
    prisma.student.count({ where: { status: "READY_FOR_PRINT", deletedAt: null } }),
    prisma.replacementRequest.count({ where: { status: "PENDING", deletedAt: null } }),
    prisma.idCard.findMany({
      where: { status: "ACTIVE", deletedAt: null, expiresAt: { gte: now, lte: in30Days } },
      include: { student: { select: { firstName: true, middleName: true, lastName: true, studentNumber: true } } },
      orderBy: { expiresAt: "asc" },
      take: 10,
    }),
  ]);

  return {
    kpis: {
      totalStudents,
      issuedCards,
      pendingApprovals,
      expiringIn30Days: expiringCards,
      scansToday,
    },
    registrations,
    studentsByCollege,
    verification,
    statusDistribution,
    queues: {
      pendingApprovals,
      printQueue,
      lostRequests,
      expiring: expiring.map((card) => ({
        id: card.id,
        cardNumber: card.cardNumber,
        studentNumber: card.student.studentNumber,
        name: `${card.student.firstName} ${card.student.middleName} ${card.student.lastName}`,
        expiresAt: card.expiresAt?.toISOString().slice(0, 10) ?? null,
      })),
    },
  };
}
