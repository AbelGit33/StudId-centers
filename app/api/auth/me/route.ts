import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ authenticated: false }, { status: 401 });

  return NextResponse.json(
    {
      authenticated: true,
      role: user.role.key,
      mustChangePassword: user.mustChangePassword,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
