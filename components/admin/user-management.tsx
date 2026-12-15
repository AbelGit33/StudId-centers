"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { LoaderCircle, Plus, RotateCcw, UserCog, UserMinus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";

type UserRow = { id: string; email: string | null; firstName: string; lastName: string; roleKey: string; roleName: string; collegeName: string | null; active: boolean; locked: boolean };

export function UserManagement({ users, colleges, roles }: { users: UserRow[]; colleges: Array<{ id: string; name: string }>; roles: Array<{ key: string; name: string }> }) {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", firstName: "", lastName: "", roleKey: "REGISTRAR", collegeId: "" });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  function update(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function csrfToken() {
    const response = await fetch("/api/auth/csrf", { cache: "no-store" });
    if (!response.ok) throw new Error("Could not secure this request.");
    return (await response.json() as { csrfToken: string }).csrfToken;
  }

  async function create() {
    setBusy(true);
    setNotice("");
    try {
      const csrf = await csrfToken();
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
        body: JSON.stringify({ action: "create", ...form }),
      });
      const result = await response.json() as { error?: string; temporaryPassword?: string };
      if (!response.ok) throw new Error(result.error ?? "User could not be created.");
      setNotice(`User created. Temporary password: ${result.temporaryPassword}`);
      setForm({ email: "", firstName: "", lastName: "", roleKey: "REGISTRAR", collegeId: "" });
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "User could not be created.");
    } finally {
      setBusy(false);
    }
  }

  async function manage(action: "deactivate" | "reactivate" | "reset", userId: string) {
    setBusy(true);
    setNotice("");
    try {
      const csrf = await csrfToken();
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
        body: JSON.stringify({ action, userId }),
      });
      const result = await response.json() as { error?: string; temporaryPassword?: string };
      if (!response.ok) throw new Error(result.error ?? "User action failed.");
      setNotice(action === "reset" ? `Password reset. Temporary password: ${result.temporaryPassword}` : `User ${action === "deactivate" ? "deactivated" : "reactivated"}.`);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "User action failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="app-panel">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground"><UserCog className="h-5 w-5 text-primary" />Create staff user</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label><span className="form-label">First name</span><input className="form-input mt-2" name="firstName" value={form.firstName} onChange={update} /></label>
          <label><span className="form-label">Last name</span><input className="form-input mt-2" name="lastName" value={form.lastName} onChange={update} /></label>
          <label><span className="form-label">Email</span><input className="form-input mt-2" name="email" type="email" value={form.email} onChange={update} /></label>
          <label><span className="form-label">Role</span><select className="form-input mt-2" name="roleKey" value={form.roleKey} onChange={update}>{roles.map((role) => <option key={role.key} value={role.key}>{role.name}</option>)}</select></label>
          <label><span className="form-label">College scope</span><select className="form-input mt-2" name="collegeId" value={form.collegeId} onChange={update} disabled={form.roleKey !== "COLLEGE_OFFICER"}><option value="">None / unrestricted</option>{colleges.map((college) => <option key={college.id} value={college.id}>{college.name}</option>)}</select></label>
        </div>
        {notice && <p className="mt-4 text-sm text-primary" role="status">{notice}</p>}
        <div className="mt-5 flex justify-end"><Button type="button" disabled={busy || !form.email || !form.firstName || !form.lastName} onClick={() => void create()}>{busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}Create user</Button></div>
      </section>
      <section className="app-panel overflow-x-auto">
        <table className="student-table min-w-[900px]">
          <thead><tr><th>User</th><th>Role</th><th>College scope</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td><p className="font-semibold text-foreground">{user.firstName} {user.lastName}</p><p className="mt-1 text-xs text-muted-foreground">{user.email}</p></td>
                <td><span className="status-pill">{user.roleName}</span></td>
                <td className="text-sm text-muted-foreground">{user.collegeName ?? "University-wide"}</td>
                <td><span className={`status-pill ${user.active ? "status-active" : "status-rejected"}`}>{user.active ? user.locked ? "Locked" : "Active" : "Inactive"}</span></td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void manage("reset", user.id)}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>
                    {user.active ? <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={() => void manage("deactivate", user.id)}><UserMinus className="mr-2 h-4 w-4" />Deactivate</Button> : <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void manage("reactivate", user.id)}><UserPlus className="mr-2 h-4 w-4" />Reactivate</Button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
