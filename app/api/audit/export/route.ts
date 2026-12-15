import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  await requireRole(["SUPER_ADMIN", "REGISTRAR"]);
  const searchParams = request.nextUrl.searchParams;
  const userId = searchParams.get("user");
  const action = searchParams.get("action");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const entries = await prisma.auditLog.findMany({
    where: {
      deletedAt: null,
      ...(userId ? { actorId: userId } : {}),
      ...(action ? { action: { contains: action } } : {}),
      ...((from || to) ? { createdAt: {
        ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
        ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
      } } : {}),
    },
    include: { actor: { select: { firstName: true, lastName: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 10000,
  });
  const header = ["Created", "User", "Action", "Target Type", "Target ID", "Details"];
  const rows = entries.map((entry) => [
    entry.createdAt.toISOString(),
    entry.actor ? `${entry.actor.firstName} ${entry.actor.lastName} (${entry.actor.email ?? ""})` : "System",
    entry.action,
    entry.targetType ?? "",
    entry.targetId ?? "",
    entry.details ?? "",
  ]);
  const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const csv = [header, ...rows].map((row) => row.map(escape).join(",")).join("\n");
  return new NextResponse(`\ufeff${csv}`, {
    headers: {
      "Content-Type": "text/csv;charset=utf-8",
      "Content-Disposition": 'attachment; filename="inu-audit-log.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
