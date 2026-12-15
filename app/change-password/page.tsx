import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { PasswordChangeForm } from "@/components/auth/password-change-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Change password" };

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <main className="flex min-h-[calc(100svh-2rem)] items-center justify-center px-5 py-12">
      <section className="w-full max-w-[480px] rounded-[26px] border border-border/75 bg-card p-7 shadow-lift sm:p-10">
        <Link className="relative block h-12 w-[170px]" href="/" aria-label="Injibara University home">
          <span className="sr-only">INU ID</span>
          <span className="font-semibold text-primary">INU ID</span>
        </Link>
        <span className="mt-8 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ShieldCheck aria-hidden="true" className="h-6 w-6" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">Choose a new password</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          For your security, update the temporary password before continuing to your {user.role.name} workspace.
        </p>
        <PasswordChangeForm />
      </section>
    </main>
  );
}
