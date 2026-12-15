import Link from "next/link";
import { Printer } from "lucide-react";
import { PrintQueueActions } from "@/components/cards/print-queue-actions";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Print queue" };

export default async function PrintQueuePage() {
  await requireRole(["SUPER_ADMIN", "PRINT_OFFICER"]);
  const queue = await prisma.student.findMany({
    where: { status: "READY_FOR_PRINT", deletedAt: null },
    include: { college: true, department: true, idCards: { where: { status: "PENDING", deletedAt: null }, take: 1 } },
    orderBy: [{ college: { name: "asc" } }, { lastName: "asc" }],
    take: 100,
  });
  const printedCards = await prisma.idCard.findMany({
    where: { status: "PRINTED", deletedAt: null },
    include: { student: { select: { id: true, firstName: true, middleName: true, lastName: true, studentNumber: true } } },
    orderBy: { printedAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-7">
      <div>
        <p className="app-eyebrow">CARD PRODUCTION</p>
        <h1 className="app-page-title">Print queue</h1>
        <p className="mt-2 text-sm text-muted-foreground">Students whose records are ready for card production.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="app-stat-card"><span className="app-stat-icon"><Printer className="h-5 w-5" /></span><p className="mt-5 text-3xl font-semibold text-foreground">{queue.length}</p><p className="mt-1 text-sm text-muted-foreground">Ready to print</p></div>
      </div>
      <section className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">Students ready for printing</h2>
        {queue.length ? (
          <div className="mt-4 divide-y divide-border">
            {queue.map((student) => (
              <div className="flex flex-wrap items-center justify-between gap-4 py-4" key={student.id}>
                <div>
                  <p className="font-semibold text-foreground">{student.firstName} {student.middleName} {student.lastName}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{student.studentNumber} · {student.college.name} · {student.department.name}</p>
                </div>
                <span className="status-pill status-ready_for_print">{student.idCards[0]?.cardNumber ?? "ID pending"}</span>
                <Link className="text-xs font-semibold text-primary hover:underline" href={`/cards/${student.id}`}>Open 3D preview</Link>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">The print queue is clear. No student profiles are currently ready for print.</p>
        )}
      </section>
      <PrintQueueActions
        rows={queue.map((student) => ({
          studentId: student.id,
          cardId: student.idCards[0]?.id ?? "",
          name: `${student.firstName} ${student.middleName} ${student.lastName}`,
          studentNumber: student.studentNumber,
        }))}
        printed={printedCards.map((card) => ({
          studentId: card.student.id,
          cardId: card.id,
          name: `${card.student.firstName} ${card.student.middleName} ${card.student.lastName}`,
          studentNumber: card.student.studentNumber,
        }))}
      />
    </div>
  );
}
