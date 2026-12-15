import "server-only";

import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTrustedClientIp } from "@/lib/client-ip";
import { hashIpAddress } from "@/lib/verification";

export async function writeAudit(
  request: NextRequest,
  input: {
    actorId?: string | null;
    action: string;
    targetType?: string;
    targetId?: string;
    details?: string;
  },
) {
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      details: input.details,
      ipAddress: hashIpAddress(getTrustedClientIp(request)),
      userAgent: request.headers.get("user-agent")?.slice(0, 512),
      createdBy: input.actorId ?? undefined,
    },
  });
}
