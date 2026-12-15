"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, LoaderCircle } from "lucide-react";

type CsrfResponse = { csrfToken: string };
type AuthResponse = { redirectTo?: string; error?: string };

export function LoginForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not start a secure sign-in session. Please retry.");
      const { csrfToken } = (await csrfResponse.json()) as CsrfResponse;

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({ identifier, password }),
      });
      const result = (await response.json()) as AuthResponse;

      if (!response.ok || !result.redirectTo) {
        setError(result.error ?? "Sign-in failed. Please try again.");
        return;
      }

      router.replace(result.redirectTo);
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-8 space-y-5" method="post" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="identifier" className="form-label">University email or student ID</label>
        <input
          autoComplete="username"
          autoFocus
          className="form-input mt-2"
          id="identifier"
          name="identifier"
          onChange={(event) => setIdentifier(event.target.value)}
          placeholder="name@inu.edu.et or INU-2026-0001"
          required
          value={identifier}
        />
        <p className="mt-2 text-xs leading-5 text-muted-foreground">Staff use their university email. Students use their student ID.</p>
      </div>
      <div>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="password" className="form-label">Password</label>
          <span className="text-xs text-muted-foreground">Secure staff and student access</span>
        </div>
        <input
          autoComplete="current-password"
          className="form-input mt-2"
          id="password"
          name="password"
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
      </div>
      {error && <p aria-live="polite" className="form-error" role="alert">{error}</p>}
      <Link className="block text-right text-xs font-semibold text-primary hover:underline" href="/forgot-password">Forgot password?</Link>
      <button className="login-submit group" disabled={busy} type="submit">
        {busy ? <LoaderCircle aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" /> : null}
        {busy ? "Signing in..." : "Sign in"}
        {!busy && <ArrowRight aria-hidden="true" className="ml-auto h-4 w-4 transition-transform group-hover:translate-x-1" />}
      </button>
    </form>
  );
}
