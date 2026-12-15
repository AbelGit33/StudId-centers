import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getAdminOverview } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !["SUPER_ADMIN", "REGISTRAR"].includes(user.role.key)) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const overview = await getAdminOverview();
    return NextResponse.json(overview, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("Admin overview failed", error);
    return NextResponse.json({ error: "Dashboard data could not be loaded." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
