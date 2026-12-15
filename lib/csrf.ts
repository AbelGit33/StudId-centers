import "server-only";

import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { getRequestOrigin } from "@/lib/request-origin";

export const CSRF_COOKIE = "inu_id_csrf";

function constantTimeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export async function verifyCsrf(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== getRequestOrigin(request)) return false;

  const cookieToken = (await cookies()).get(CSRF_COOKIE)?.value;
  const headerToken = request.headers.get("x-csrf-token");

  return Boolean(cookieToken && headerToken && constantTimeEqual(cookieToken, headerToken));
}
