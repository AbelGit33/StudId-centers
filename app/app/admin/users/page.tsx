import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserManagement } from "@/components/admin/user-management";

export const metadata = { title: "User management" };

export default async function AdminUsersPage() {
  await requireRole(["SUPER_ADMIN"]);
  const [users, colleges, roles] = await Promise.all([
    prisma.user.findMany({
      include: { role: true, college: true },
      orderBy: { lastName: "asc" },
    }),
    prisma.college.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.role.findMany({ where: { key: { not: "STUDENT" } }, select: { key: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <div><p className="app-eyebrow">ADMINISTRATION</p><h1 className="app-page-title">User management</h1></div>
      <UserManagement
        users={users.map((user) => ({
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          roleKey: user.role.key,
          roleName: user.role.name,
          collegeName: user.college?.name ?? null,
          active: !user.deletedAt,
          locked: Boolean(user.lockedUntil && user.lockedUntil > new Date()),
        }))}
        colleges={colleges}
        roles={roles}
      />
    </div>
  );
}
