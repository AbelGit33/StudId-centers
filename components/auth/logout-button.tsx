"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";

type CsrfResponse = { csrfToken: string };
type AuthResponse = { redirectTo?: string; error?: string };

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not start a secure sign-out request.");
      const { csrfToken } = (await csrfResponse.json()) as CsrfResponse;
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
      });
      const result = (await response.json()) as AuthResponse;
      if (!response.ok) throw new Error(result.error ?? "Sign-out failed.");
      router.replace(result.redirectTo ?? "/login");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Sign-out failed.");
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" className="logout-button" onClick={signOut} disabled={busy}>
        <LogOut aria-hidden="true" className="h-4 w-4" />
        {busy ? "Signing out..." : "Sign out"}
      </button>
      {error && <p className="mt-2 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}
