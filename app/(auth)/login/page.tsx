import Link from "next/link";
import { redirect } from "next/navigation";
import { LockKeyhole, MessageCircleMore, PawPrint, Sparkles } from "lucide-react";

import { loginAction } from "@/app/actions/auth";
import { getSession } from "@/server/auth/session";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (session?.business) redirect("/dashboard");
  if (session && !session.business) redirect("/create-workspace");
  const params = await searchParams;

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(20,184,166,0.14),transparent_22%),radial-gradient(circle_at_top_right,rgba(14,165,233,0.12),transparent_26%),linear-gradient(180deg,#f8fafc_0%,#ffffff_100%)] px-4 py-8">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="glass-grid relative overflow-hidden rounded-lg border border-white/80 bg-[linear-gradient(160deg,#14b8a6_0%,#0ea5e9_68%,#22c55e_100%)] p-8 text-white shadow-[0_30px_80px_rgba(20,184,166,0.24)] md:p-10">
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-lg bg-white/18">
              <PawPrint className="size-6" />
            </div>
            <div>
              <p className="text-xl font-semibold tracking-tight">VetFlow</p>
              <p className="text-sm text-cyan-50/90">Veterinary OS</p>
            </div>
          </div>
          <h1 className="mt-6 max-w-xl text-4xl font-semibold tracking-tight md:text-5xl">
            Sistema Operacional da Clinica Veterinaria.
          </h1>
          <p className="mt-5 max-w-lg text-base text-cyan-50/90">
            Atendimento acolhedor, agenda precisa, prontuario de pets e WhatsApp com contexto para clinicas, petshops e profissionais autonomos.
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { icon: MessageCircleMore, title: "Atendimento 24/7", text: "Triagem e agendamento pelo WhatsApp com contexto real." },
              { icon: Sparkles, title: "IA operacional", text: "Sugere horarios validos, detecta urgencia e encaminha humano." },
              { icon: LockKeyhole, title: "Governanca", text: "Roles, auditoria, webhook seguro e trilha de automacoes." }
            ].map((item) => (
              <div key={item.title} className="rounded-lg border border-white/12 bg-white/10 p-5 backdrop-blur">
                <item.icon className="size-5" />
                <h2 className="mt-4 text-lg font-semibold">{item.title}</h2>
                <p className="mt-2 text-sm text-cyan-50/80">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-white/80 bg-white/95 p-8 shadow-[0_24px_60px_rgba(15,23,42,0.08)] md:p-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Acesso seguro</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Entrar no VetFlow</h2>
            <p className="mt-2 text-sm text-slate-500">Use seu workspace para acessar operacao, conversas e agenda em tempo real.</p>
          </div>
          <form action={loginAction} className="mt-8 space-y-4">
            {[
              { label: "E-mail corporativo", placeholder: "contato@clinica.com", name: "email" },
              { label: "Senha", placeholder: "Sua senha segura", name: "password" }
            ].map((field) => (
              <label key={field.label} className="block">
                <span className="mb-2 block text-sm font-medium text-slate-600">{field.label}</span>
                <input
                  type={field.label === "Senha" ? "password" : "email"}
                  name={field.name}
                  placeholder={field.placeholder}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-slate-950 outline-none transition focus:border-[color:var(--color-primary)] focus:bg-white"
                />
              </label>
            ))}
            {params.error ? <p className="text-sm text-rose-600">{params.error}</p> : null}
            <button className="premium-hover w-full rounded-lg bg-[linear-gradient(135deg,#14b8a6_0%,#0ea5e9_100%)] px-5 py-4 text-sm font-semibold text-white shadow-[0_20px_40px_rgba(20,184,166,0.22)]">
              Entrar na operacao
            </button>
          </form>
          <div className="mt-6 flex items-center justify-between text-sm text-slate-500">
            <Link href="/recuperar-senha" className="hover:text-slate-900">Recuperar senha</Link>
            <Link href="/cadastro" className="font-semibold text-[color:var(--color-primary)]">Criar conta</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
