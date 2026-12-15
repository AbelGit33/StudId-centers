import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ReplacementReviewActions } from "@/components/students/replacement-review-actions";

export const metadata = { title: "Replacement requests" };

export default async function ReplacementQueuePage() {
  await requireRole(["SUPER_ADMIN", "REGISTRAR"]);
  const requests = await prisma.replacementRequest.findMany({
    where: { status: "PENDING", deletedAt: null },
    include: { student: { include: { college: true, department: true } }, requestedBy: { select: { email: true } } },
    orderBy: { createdAt: "asc" },
  });
  return (
    <div className="space-y-7">
      <div><p className="app-eyebrow">REGISTRAR OFFICE</p><h1 className="app-page-title">Replacement requests</h1><p className="mt-2 text-sm text-muted-foreground">Approve lost, damaged or name-change requests and reissue a secure card token.</p></div>
      {requests.length ? (
        <div className="space-y-4">
          {requests.map((request) => (
            <section className="app-panel" key={request.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="app-eyebrow">{request.requestType.replaceAll("_", " ")}</p>
                  <h2 className="mt-2 text-lg font-semibold text-foreground">{request.student.firstName} {request.student.middleName} {request.student.lastName}</h2>
                  <p className="mt-1 text-sm text-primary">{request.student.studentNumber}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{request.student.college.name} · {request.student.department.name}</p>
                </div>
                <time className="text-xs text-muted-foreground" dateTime={request.createdAt.toISOString()}>{request.createdAt.toLocaleString()}</time>
              </div>
              <div className="mt-5 rounded-xl bg-muted/50 p-4">
                <p className="text-xs font-semibold text-muted-foreground">Student reason</p>
                <p className="mt-2 text-sm text-foreground">{request.reason}</p>
                {request.documentStorageKey && <p className="mt-2 break-all text-xs text-muted-foreground">Supporting document stored privately: {request.documentStorageKey}</p>}
              </div>
              <ReplacementReviewActions requestId={request.id} />
            </section>
          ))}
        </div>
      ) : (
        <section className="app-panel py-12 text-center"><h2 className="font-semibold text-foreground">No replacement requests waiting</h2><p className="mt-2 text-sm text-muted-foreground">New student requests will appear here.</p></section>
      )}
    </div>
  );
}
