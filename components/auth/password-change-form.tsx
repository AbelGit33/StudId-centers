"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, ShieldCheck } from "lucide-react";

type CsrfResponse = { csrfToken: string };
type AuthResponse = { redirectTo?: string; error?: string };

export function PasswordChangeForm() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not start a secure password update.");
      const { csrfToken } = (await csrfResponse.json()) as CsrfResponse;
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = (await response.json()) as AuthResponse;
      if (!response.ok || !result.redirectTo) {
        setError(result.error ?? "Password update failed.");
        return;
      }
      router.replace(result.redirectTo);
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Password update failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="currentPassword" className="form-label">Temporary password</label>
        <input
          autoComplete="current-password"
          className="form-input mt-2"
          id="currentPassword"
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
          type="password"
          value={currentPassword}
        />
      </div>
      <div>
        <label htmlFor="newPassword" className="form-label">New password</label>
        <input
          autoComplete="new-password"
          className="form-input mt-2"
          id="newPassword"
          minLength={12}
          onChange={(event) => setNewPassword(event.target.value)}
          required
          type="password"
          value={newPassword}
        />
        <p className="mt-2 text-xs leading-5 text-muted-foreground">Use 12+ characters with uppercase, lowercase, a number, and a symbol.</p>
      </div>
      {error && <p aria-live="polite" className="form-error" role="alert">{error}</p>}
      <button className="login-submit group" disabled={busy} type="submit">
        {busy ? <LoaderCircle aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck aria-hidden="true" className="mr-2 h-4 w-4" />}
        {busy ? "Updating password..." : "Set new password"}
        {!busy && <ArrowRight aria-hidden="true" className="ml-auto h-4 w-4 transition-transform group-hover:translate-x-1" />}
      </button>
    </form>
  );
}
