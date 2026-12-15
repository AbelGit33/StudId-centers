import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-14">
      <div className="max-w-md text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-primary/10 text-primary">
          <SearchX aria-hidden="true" className="h-7 w-7" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-primary">404 · PAGE NOT FOUND</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">We couldn’t find that page.</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">The link may be outdated, or the page may have moved.</p>
        <Link className="app-filter-button mt-7" href="/">Return to Injibara University</Link>
      </div>
    </main>
  );
}
