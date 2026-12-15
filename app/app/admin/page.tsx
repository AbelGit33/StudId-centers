import { requireRole } from "@/lib/auth";
import { getAdminOverview } from "@/lib/admin-data";
import { LiveDashboard } from "@/components/admin/live-dashboard";

export const metadata = { title: "Overview" };

export default async function AdminPage() {
  await requireRole(["SUPER_ADMIN", "REGISTRAR"]);
  const overview = await getAdminOverview();
  return <LiveDashboard initial={overview} />;
}
