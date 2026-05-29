import { redirect } from "next/navigation";

import { getSession } from "@/server/auth/session";

export default async function RecoverPasswordPage() {
  const session = await getSession();
  if (session?.business) redirect("/dashboard");
  if (session && !session.business) redirect("/create-workspace");

  return (
    <main className="grid min-h-screen place-items-center bg-[linear-gradient(180deg,#edf4fb_0%,#f8fbfd_100%)] px-4">
      <section className="w-full max-w-xl rounded-lg border border-white/80 bg-white/95 p-8 shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Acesso</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Recuperar senha</h1>
        <p className="mt-2 text-sm text-slate-500">Enviamos um link seguro para redefinicao com expiracao e trilha de auditoria.</p>
        <label className="mt-8 block">
          <span className="mb-2 block text-sm font-medium text-slate-600">E-mail corporativo</span>
          <input className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 outline-none transition focus:border-[color:var(--color-primary)] focus:bg-white" />
        </label>
        <button className="mt-6 w-full rounded-2xl bg-[color:var(--color-primary)] px-5 py-4 text-sm font-semibold text-white">
          Enviar link de recuperacao
        </button>
      </section>
    </main>
  );
}
