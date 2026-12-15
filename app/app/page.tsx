import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/roles";

export default async function AppIndexPage() {
  const user = await requireUser();
  redirect(ROLE_HOME[user.role.key as keyof typeof ROLE_HOME]);
}
