import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { CSRF_COOKIE } from "@/lib/csrf";

export const dynamic = "force-dynamic";

export async function GET() {
  const token = randomBytes(32).toString("base64url");
  const response = NextResponse.json({ csrfToken: token });
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.cookies.set(CSRF_COOKIE, token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}
