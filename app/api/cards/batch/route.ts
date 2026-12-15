import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/prisma";

const batchSchema = z.object({
  studentIds: z.array(z.string().min(1)).min(1).max(200),
  action: z.enum(["generate", "printed"]),
});

export async function POST(request: NextRequest) {
  if (!(await verifyCsrf(request))) return NextResponse.json({ error: "Your session expired. Refresh and retry." }, { status: 403 });
  const user = await requireRole(["SUPER_ADMIN", "PRINT_OFFICER"]);
  const input = batchSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Select at least one approved card." }, { status: 400 });

  const batchId = randomUUID();
  try {
    const result = await prisma.$transaction(async (transaction) => {
      const students = await transaction.student.findMany({
        where: { id: { in: input.data.studentIds }, status: "READY_FOR_PRINT", deletedAt: null },
        include: { idCards: { where: { deletedAt: null, status: "PENDING" }, orderBy: { createdAt: "desc" }, take: 1 } },
      });
      if (!students.length) return { ids: [] as string[], batchId };

      if (input.data.action === "printed") {
        for (const student of students) {
          const card = student.idCards[0];
          await transaction.student.update({
            where: { id: student.id },
            data: { status: "PRINTED" },
          });
          if (card) {
            await transaction.idCard.update({
              where: { id: card.id },
              data: { status: "PRINTED", printBatchId: batchId, printedAt: new Date() },
            });
          }
          await transaction.auditLog.create({
            data: {
              actorId: user.id,
              createdBy: user.id,
              action: "ID_CARD_PRINTED",
              targetType: "Student",
              targetId: student.id,
              details: `printBatchId=${batchId}${card ? `; cardNumber=${card.cardNumber}` : ""}`,
            },
          });
        }
      } else {
        for (const student of students) {
          const card = student.idCards[0];
          if (card) await transaction.idCard.update({
            where: { id: card.id },
            data: { printBatchId: batchId },
          });
        }
      }
      return { ids: students.map((student) => student.id), batchId };
    });
    return NextResponse.json({ batchId: result.batchId, studentIds: result.ids, count: result.ids.length });
  } catch (error) {
    console.error("Card batch action failed", error);
    return NextResponse.json({ error: "The print batch could not be updated." }, { status: 500 });
  }
}
