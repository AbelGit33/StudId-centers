import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !["SUPER_ADMIN", "REGISTRAR", "VERIFIER", "PRINT_OFFICER"].includes(user.role.key)) {
    return NextResponse.json({ error: "Authorized access required." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const encoder = new TextEncoder();
  let cursor = new Date();
  let closed = false;
  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = (controller: ReadableStreamDefaultController<Uint8Array>) => {
    if (closed) return;
    closed = true;
    if (timer) clearInterval(timer);
    try {
      controller.close();
    } catch {
      // The client may have already ended the stream.
    }
  };
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(encoder.encode(": connected\n\n"));
      request.signal.addEventListener("abort", () => stop(controller), { once: true });
      timer = setInterval(async () => {
        if (closed || request.signal.aborted) {
          stop(controller);
          return;
        }
        try {
          const [scans, audits] = await Promise.all([
            prisma.scanLog.findMany({
              where: { deletedAt: null, createdAt: { gt: cursor } },
              orderBy: { createdAt: "asc" },
              take: 10,
              include: { student: { select: { firstName: true, lastName: true, studentNumber: true } } },
            }),
            prisma.auditLog.findMany({
              where: { deletedAt: null, createdAt: { gt: cursor } },
              orderBy: { createdAt: "asc" },
              take: 10,
              include: { actor: { select: { firstName: true, lastName: true } } },
            }),
          ]);
          const events = [
            ...scans.map((scan) => ({
              type: "scan",
              createdAt: scan.createdAt,
              title: scan.result,
              detail: scan.student ? `${scan.student.firstName} ${scan.student.lastName} · ${scan.student.studentNumber}` : "Unknown or unlinked scan",
            })),
            ...audits.map((audit) => ({
              type: "audit",
              createdAt: audit.createdAt,
              title: audit.action,
              detail: audit.details ?? (audit.actor ? `${audit.actor.firstName} ${audit.actor.lastName}` : "System"),
            })),
          ].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

          for (const event of events) {
            if (closed) return;
            controller.enqueue(encoder.encode(`event: activity\ndata: ${JSON.stringify({ ...event, createdAt: event.createdAt.toISOString() })}\n\n`));
            if (event.createdAt.getTime() > cursor.getTime()) cursor = event.createdAt;
          }
        } catch (error) {
          console.error("SSE activity poll failed", error);
        }
      }, 2000);
    },
    cancel() {
      closed = true;
      if (timer) clearInterval(timer);
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
