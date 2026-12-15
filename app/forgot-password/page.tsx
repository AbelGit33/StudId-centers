import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-muted/30 px-4 py-10">
      <section className="w-full max-w-md rounded-[26px] border border-border bg-card p-7 shadow-lift sm:p-10">
        <p className="app-eyebrow">ACCOUNT RECOVERY</p>
        <h1 className="mt-3 text-2xl font-semibold text-foreground">Forgot password</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Enter your university email or student ID. Account details are not disclosed.</p>
        <ForgotPasswordForm />
      </section>
    </main>
  );
}
