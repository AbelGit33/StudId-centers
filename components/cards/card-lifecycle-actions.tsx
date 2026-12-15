"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Ban, CircleAlert, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CardLifecycleActions({ cardId, initialStatus }: { cardId: string; initialStatus: string }) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function run(action: "issue" | "revoke" | "lost" | "reissue") {
    setBusy(true);
    setNotice("");
    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not secure this lifecycle action.");
      const { csrfToken } = await csrfResponse.json() as { csrfToken: string };
      const response = await fetch(`/api/cards/${cardId}/lifecycle`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: JSON.stringify({ action }),
      });
      const result = await response.json() as { error?: string; status?: string };
      if (!response.ok) throw new Error(result.error ?? "Lifecycle action failed.");
      setStatus(result.status ?? status);
      setNotice(action === "reissue" ? "Token reissued. The previous QR is now invalid." : `Card ${action === "issue" ? "issued" : action === "revoke" ? "revoked" : "marked lost"}.`);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Lifecycle action failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Card lifecycle</h2>
        <span className={`status-pill status-${status.toLowerCase()}`}>{status}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={busy} onClick={() => void run("issue")}><ShieldCheck className="mr-2 h-4 w-4" />Issue</Button>
        <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={() => void run("revoke")}><Ban className="mr-2 h-4 w-4" />Revoke</Button>
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void run("lost")}><CircleAlert className="mr-2 h-4 w-4" />Mark lost</Button>
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void run("reissue")}><KeyRound className="mr-2 h-4 w-4" />Reissue</Button>
      </div>
      {notice && <p className="text-sm text-primary" role="status">{notice}</p>}
    </div>
  );
}
