import Link from "next/link";
import { ShieldX } from "lucide-react";

export const metadata = { title: "Access denied" };

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-14">
      <div className="max-w-md text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300">
          <ShieldX aria-hidden="true" className="h-7 w-7" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-primary">403 · ACCESS DENIED</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">This area isn’t available to your role.</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">Your account does not have permission to access this page. Contact your university administrator if you need access.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link className="app-filter-button" href="/app">Return to workspace</Link>
          <Link className="app-secondary-button" href="/">Back to home</Link>
        </div>
      </div>
    </main>
  );
}
