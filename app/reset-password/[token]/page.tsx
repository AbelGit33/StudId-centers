import { ResetPasswordForm } from "@/components/auth/reset-password-form";

type Props = { params: Promise<{ token: string }> };

export default async function ResetPasswordPage({ params }: Props) {
  const { token } = await params;
  return (
    <main className="grid min-h-screen place-items-center bg-muted/30 px-4 py-10">
      <section className="w-full max-w-md rounded-[26px] border border-border bg-card p-7 shadow-lift sm:p-10">
        <p className="app-eyebrow">ACCOUNT RECOVERY</p>
        <h1 className="mt-3 text-2xl font-semibold text-foreground">Reset password</h1>
        <ResetPasswordForm token={decodeURIComponent(token)} />
      </section>
    </main>
  );
}
