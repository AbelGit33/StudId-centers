import { BadgeCheck, ShieldCheck } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "ID verification" };

export default async function VerifyPage() {
  await requireRole(["SUPER_ADMIN", "VERIFIER"]);
  const [activeCards, scans] = await Promise.all([
    prisma.idCard.count({ where: { status: "ACTIVE", deletedAt: null } }),
    prisma.scanLog.count({ where: { deletedAt: null } }),
  ]);

  return (
    <div className="space-y-7">
      <div>
        <p className="app-eyebrow">IDENTITY SERVICES</p>
        <h1 className="app-page-title">ID verification</h1>
        <p className="mt-2 text-sm text-muted-foreground">Verification workspace access is restricted to authorized staff.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="app-stat-card"><span className="app-stat-icon"><BadgeCheck className="h-5 w-5" /></span><p className="mt-5 text-3xl font-semibold text-foreground">{activeCards}</p><p className="mt-1 text-sm text-muted-foreground">Active demo ID cards</p></div>
        <div className="app-stat-card"><span className="app-stat-icon"><ShieldCheck className="h-5 w-5" /></span><p className="mt-5 text-3xl font-semibold text-foreground">{scans}</p><p className="mt-1 text-sm text-muted-foreground">Recorded verification scans</p></div>
      </div>
      <div className="app-panel">
        <h2 className="text-lg font-semibold text-foreground">Verification access</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          This Phase 2 workspace confirms the verifier role and prepares the protected route. QR capture and scan workflows remain reserved for a later phase.
        </p>
      </div>
    </div>
  );
}
