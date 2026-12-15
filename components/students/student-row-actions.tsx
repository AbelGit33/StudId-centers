"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function StudentRowActions({ id, studentNumber, canSuspend }: { id: string; studentNumber: string; canSuspend: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function suspend() {
    if (!window.confirm(`Suspend ${studentNumber}?`)) return;
    setBusy(true);
    setError("");
    try {
      const csrf = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrf.ok) throw new Error("Could not start a secure request.");
      const { csrfToken } = await csrf.json() as { csrfToken: string };
      const response = await fetch(`/api/students/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({ status: "SUSPENDED" }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not suspend this student.");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not suspend this student.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center justify-end gap-2 whitespace-nowrap">
      <Link className="text-xs font-semibold text-primary hover:underline" href={`/app/students/${id}`}>View</Link>
      <Link className="text-xs font-semibold text-foreground hover:underline" href={`/app/students/${id}/edit`}>Edit</Link>
      {canSuspend && (
        <button className="text-xs font-semibold text-destructive hover:underline disabled:opacity-50" disabled={busy} onClick={() => void suspend()} type="button">
          {busy ? "Saving…" : "Suspend"}
        </button>
      )}
      {error && <span className="sr-only" role="alert">{error}</span>}
    </div>
  );
}

export function StudentStatusControl({ id, status, transitions }: { id: string; status: string; transitions: readonly string[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function transition(nextStatus: string) {
    setBusy(true);
    setError("");
    try {
      const csrf = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrf.ok) throw new Error("Could not start a secure request.");
      const { csrfToken } = await csrf.json() as { csrfToken: string };
      const response = await fetch(`/api/students/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update student status.");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not update student status.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {transitions.map((nextStatus) => (
        <button className="app-filter-button" disabled={busy} key={nextStatus} onClick={() => void transition(nextStatus)} type="button">
          Mark {nextStatus.replaceAll("_", " ").toLowerCase()}
        </button>
      ))}
      {error && <p className="form-error w-full" role="alert">{error}</p>}
      {!transitions.length && <span className="text-sm text-muted-foreground">No further status transitions are available.</span>}
      <span className="sr-only" aria-live="polite">Current status: {status}</span>
    </div>
  );
}
