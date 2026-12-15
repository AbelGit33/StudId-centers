import { NextRequest, NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/request-origin";

const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

export function proxy(request: NextRequest) {
  const requestOrigin = getRequestOrigin(request);
  const origin = request.headers.get("origin");
  if (request.nextUrl.pathname.startsWith("/api/") && origin) {
    if (origin !== requestOrigin && !allowedOrigins.includes(origin)) {
      return NextResponse.json({ error: "Origin is not allowed." }, { status: 403 });
    }
  }

  if (request.method === "OPTIONS") {
    const response = new NextResponse(null, { status: 204 });
    if (origin && (origin === requestOrigin || allowedOrigins.includes(origin))) {
      response.headers.set("Access-Control-Allow-Origin", origin);
      response.headers.set("Access-Control-Allow-Credentials", "true");
      response.headers.set("Access-Control-Allow-Headers", "Content-Type, X-CSRF-Token");
      response.headers.set("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
    }
    return response;
  }

  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; frame-src 'self' https://www.google.com https://maps.google.com; object-src 'none'; img-src 'self' data: blob: https://storage.googleapis.com https://cdn.jsdelivr.net; media-src 'self' blob: https://cdn.jsdelivr.net; connect-src 'self' https://storage.googleapis.com https://cdn.jsdelivr.net; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=(), payment=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  if (process.env.NODE_ENV === "production") response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  if (request.nextUrl.pathname.startsWith("/_next/static/")) response.headers.set("Cache-Control", "public, max-age=31536000, immutable");
  else if (request.nextUrl.pathname.startsWith("/verify") || request.nextUrl.pathname.startsWith("/api/verify")) response.headers.set("Cache-Control", "no-store, private, max-age=0");
  else if (request.nextUrl.pathname.startsWith("/api/")) response.headers.set("Cache-Control", "no-store, private, max-age=0");
  return response;
}

export const config = {
  matcher: ["/((?!_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
