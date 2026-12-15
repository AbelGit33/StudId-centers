import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/roles";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.mustChangePassword ? "/change-password" : ROLE_HOME[user.role.key as keyof typeof ROLE_HOME]);

  return (
    <main className="login-page">
      <section className="login-story" aria-label="Injibara University">
        <Image src="/campus-gate.jpg" alt="" fill priority sizes="50vw" className="object-cover" style={{ objectPosition: "center 43%" }} />
        <div className="login-story-overlay" />
        <Link className="relative z-10 inline-flex w-fit items-center gap-3" href="/" aria-label="Back to Injibara University home">
          <Image src="/inu-dark-logo.png" alt="Injibara University" width={240} height={52} className="h-auto w-[210px] object-contain object-left" />
        </Link>
        <div className="relative z-10 mt-auto max-w-xl">
          <span className="login-story-tag"><ShieldCheck aria-hidden="true" className="h-4 w-4" /> Injibara University · Student Identity</span>
          <h1 className="mt-7 text-4xl font-semibold leading-[1.08] tracking-[-0.045em] text-white sm:text-5xl">
            Your university journey, all in one place.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-white/75">
            A secure, connected experience for students and the university teams who support them.
          </p>
          <div className="mt-9 flex items-center gap-2 text-sm text-white/70">
            <LockKeyhole aria-hidden="true" className="h-4 w-4 text-gold-300" />
            Private university access
          </div>
        </div>
        <p className="relative z-10 mt-12 text-xs text-white/55">© {new Date().getFullYear()} Injibara University</p>
      </section>

      <section className="login-form-panel">
        <div className="w-full max-w-[440px]">
          <Link href="/" className="login-back"><ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back to university</Link>
          <div className="mt-12 sm:mt-16">
            <span className="login-kicker">INU ID · SECURE PORTAL</span>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-4xl">Welcome back</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">Sign in with your university email or student ID to continue.</p>
          </div>
          <LoginForm />
          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-border/70 bg-muted/55 p-4">
            <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-xs leading-5 text-muted-foreground">Demo accounts require a password update on first sign-in. Your session is private and protected.</p>
          </div>
          <p className="mt-7 text-center text-xs text-muted-foreground">
            Need access help?{" "}
            <a className="font-semibold text-primary hover:underline" href="mailto:injibarauniversity@inu.edu.et">Contact the university</a>
          </p>
        </div>
      </section>
    </main>
  );
}
