import type { NextRequest } from "next/server";

/**
 * Returns the public origin of a request, including when Next.js runs behind
 * Render's or another reverse proxy's TLS termination. Without this, the
 * internal request URL can be `https://localhost:3000`, which breaks
 * same-origin checks for every browser POST.
 */
export function getRequestOrigin(request: NextRequest) {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host");
  if (!host) return new URL(request.url).origin;

  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol =
    forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : new URL(request.url).protocol.replace(":", "");

  return `${protocol}://${host}`;
}
