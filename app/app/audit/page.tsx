import Link from "next/link";
import { Download } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AuditPage({ searchParams }: Props) {
  await requireRole(["SUPER_ADMIN", "REGISTRAR"]);
  const raw = await searchParams;
  const userId = typeof raw.user === "string" ? raw.user : undefined;
  const action = typeof raw.action === "string" ? raw.action : undefined;
  const from = typeof raw.from === "string" ? raw.from : undefined;
  const to = typeof raw.to === "string" ? raw.to : undefined;
  const [entries, users] = await Promise.all([
    prisma.auditLog.findMany({
      where: {
        deletedAt: null,
        ...(userId ? { actorId: userId } : {}),
        ...(action ? { action: { contains: action } } : {}),
        ...((from || to) ? { createdAt: {
          ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
          ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
        } } : {}),
      },
      include: { actor: { select: { id: true, firstName: true, lastName: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.user.findMany({ where: { deletedAt: null }, select: { id: true, firstName: true, lastName: true, email: true }, orderBy: { lastName: "asc" } }),
  ]);
  const params = new URLSearchParams();
  if (userId) params.set("user", userId);
  if (action) params.set("action", action);
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="app-eyebrow">SECURITY & COMPLIANCE</p><h1 className="app-page-title">Audit log</h1></div>
        <Link className="app-filter-button" href={`/api/audit/export?${params.toString()}`}><Download className="mr-2 h-4 w-4" />Export CSV</Link>
      </div>
      <form className="app-panel grid gap-4 sm:grid-cols-2 xl:grid-cols-5" method="get">
        <label><span className="form-label">User</span><select className="form-input mt-2" name="user" defaultValue={userId ?? ""}><option value="">All users</option>{users.map((user) => <option key={user.id} value={user.id}>{user.firstName} {user.lastName}</option>)}</select></label>
        <label><span className="form-label">Action</span><input className="form-input mt-2" name="action" defaultValue={action ?? ""} placeholder="STUDENT_PHOTO" /></label>
        <label><span className="form-label">From</span><input className="form-input mt-2" type="date" name="from" defaultValue={from ?? ""} /></label>
        <label><span className="form-label">To</span><input className="form-input mt-2" type="date" name="to" defaultValue={to ?? ""} /></label>
        <button className="app-filter-button self-end" type="submit">Apply filters</button>
      </form>
      <section className="app-panel overflow-x-auto">
        <table className="student-table min-w-[900px]">
          <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td><time className="text-xs text-muted-foreground" dateTime={entry.createdAt.toISOString()}>{entry.createdAt.toLocaleString()}</time></td>
                <td><p className="text-sm font-semibold text-foreground">{entry.actor ? `${entry.actor.firstName} ${entry.actor.lastName}` : "System"}</p><p className="mt-1 text-xs text-muted-foreground">{entry.actor?.email ?? ""}</p></td>
                <td><span className="status-pill">{entry.action}</span></td>
                <td><p className="text-xs text-muted-foreground">{entry.targetType ?? "—"}{entry.targetId ? ` · ${entry.targetId.slice(0, 8)}` : ""}</p></td>
                <td><p className="max-w-md text-xs text-muted-foreground">{entry.details ?? "—"}</p></td>
              </tr>
            ))}
            {!entries.length && <tr><td className="py-12 text-center text-sm text-muted-foreground" colSpan={5}>No audit events match these filters.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
