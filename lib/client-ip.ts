import type { NextRequest } from "next/server";

export function getTrustedClientIp(request: NextRequest) {
  const trustedProxyIps = (process.env.TRUSTED_PROXY_IPS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (!trustedProxyIps.length) return "direct";
  const candidate = request.headers.get("x-real-ip")
    ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!candidate) return "direct";
  const allowed = trustedProxyIps.some((trusted) => {
    if (trusted === "*") return true;
    if (trusted.endsWith("/32")) return candidate === trusted.slice(0, -3);
    if (trusted.endsWith("/24")) {
      const prefix = trusted.slice(0, -3).split(".").slice(0, 3).join(".");
      return candidate.split(".").slice(0, 3).join(".") === prefix;
    }
    return candidate === trusted;
  });
  return allowed ? candidate : "direct";
}
