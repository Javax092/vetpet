import Link from "next/link";
import { redirect } from "next/navigation";

import { RegisterForm } from "@/components/auth/register-form";
import { getSession } from "@/server/auth/session";

export default async function SignupPage() {
  const session = await getSession();
  if (session?.business) redirect("/dashboard");
  if (session && !session.business) redirect("/create-workspace");

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#edf4fb_0%,#f8fbfd_100%)] px-4 py-8">
      <div className="mx-auto max-w-2xl rounded-lg border border-white/80 bg-white/95 p-8 shadow-[0_24px_60px_rgba(15,23,42,0.08)] md:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Onboarding premium</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Cadastrar empresa</h1>
        <p className="mt-2 text-sm text-slate-500">Crie sua operacao VetFlow com workspace, usuarios e configuracoes iniciais.</p>
        <RegisterForm />
        <p className="mt-4 text-sm text-slate-500">
          Ja possui conta? <Link href="/login" className="font-semibold text-[color:var(--color-primary)]">Entrar</Link>
        </p>
      </div>
    </main>
  );
}
