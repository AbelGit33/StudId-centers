import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getAppUrl } from "@/lib/app-url";
import { prisma } from "@/lib/prisma";

export type VerificationStatus = "VALID" | "EXPIRED" | "REVOKED" | "SUSPENDED" | "LOST" | "NOT_FOUND" | "TAMPERED";

function verificationSecret() {
  const secret = process.env.VERIFICATION_SECRET || process.env.AUTH_SECRET;
  if (!secret && process.env.NODE_ENV !== "production") return "inu-id-verification-test-secret-32";
  if (!secret || secret.length < 32) throw new Error("VERIFICATION_SECRET or a 32-character AUTH_SECRET is required.");
  return secret;
}

export function hashIpAddress(ipAddress: string) {
  return createHmac("sha256", verificationSecret()).update(ipAddress.trim()).digest("hex");
}

export function generateVerificationToken() {
  const randomId = randomBytes(18).toString("base64url");
  const signature = createHmac("sha256", verificationSecret()).update(randomId).digest("hex");
  return { randomId, token: `${randomId}.${signature}`, tokenHash: signature };
}

export function verificationUrl(token: string) {
  return `${getAppUrl()}/verify/${encodeURIComponent(token)}`;
}

export function verifyTokenSignature(token: string) {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !/^[a-f0-9]{64}$/i.test(parts[1])) return null;
  const [randomId, suppliedSignature] = parts;
  const expected = createHmac("sha256", verificationSecret()).update(randomId).digest();
  const supplied = Buffer.from(suppliedSignature, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  return { randomId, tokenHash: suppliedSignature.toLowerCase() };
}

export async function issueVerificationToken(cardId: string, activate = false) {
  const generated = generateVerificationToken();
  const card = await prisma.idCard.update({
    where: { id: cardId },
    data: {
      verificationRandomId: generated.randomId,
      verificationTokenHash: generated.tokenHash,
      verificationTokenIssuedAt: new Date(),
      ...(activate ? { status: "ACTIVE", issuedAt: new Date() } : {}),
    },
  });
  return { card, token: generated.token };
}

export async function reissueVerificationToken(cardId: string) {
  return issueVerificationToken(cardId, true);
}

export async function rotateVerificationToken(cardId: string) {
  return reissueVerificationToken(cardId);
}

export function isTamperedToken(token: string) {
  return Boolean(token) && !verifyTokenSignature(token);
}

const verificationWindows = new Map<string, { count: number; resetAt: number }>();

export function consumeVerificationRateLimit(ipAddress: string, limit = 60) {
  const now = Date.now();
  const current = verificationWindows.get(ipAddress);
  if (!current || current.resetAt <= now) {
    verificationWindows.set(ipAddress, { count: 1, resetAt: now + 60_000 });
    return { allowed: true, remaining: limit - 1 };
  }
  if (current.count >= limit) return { allowed: false, remaining: 0 };
  current.count++;
  return { allowed: true, remaining: Math.max(0, limit - current.count) };
}

export function hashVerifierToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function classifyVerificationStatus(input: {
  signatureValid: boolean;
  cardFound: boolean;
  cardStatus?: string;
  studentStatus?: string;
  expiresAt?: Date | null;
  now?: Date;
}): VerificationStatus {
  if (!input.signatureValid) return "TAMPERED";
  if (!input.cardFound) return "NOT_FOUND";
  if (input.cardStatus === "REVOKED") return "REVOKED";
  if (input.cardStatus === "LOST") return "LOST";
  if (input.studentStatus === "SUSPENDED") return "SUSPENDED";
  if (input.expiresAt && input.expiresAt.getTime() <= (input.now ?? new Date()).getTime()) return "EXPIRED";
  if (input.cardStatus !== "ACTIVE" && input.cardStatus !== "PRINTED") return "NOT_FOUND";
  return "VALID";
}
