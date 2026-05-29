import { redirect } from "next/navigation";

import { logoutAction } from "@/app/actions/auth";
import { getSession } from "@/server/auth/session";

export default async function CreateWorkspacePage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.business) {
    redirect("/dashboard");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[linear-gradient(180deg,#edf4fb_0%,#f8fbfd_100%)] px-4">
      <section className="w-full max-w-xl rounded-lg border border-white/80 bg-white/95 p-8 shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Workspace</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Conta sem workspace valido</h1>
        <p className="mt-3 text-sm text-slate-500">
          Encontramos uma sessao sem workspace associado. Para evitar loop de redirecionamento, finalize a sessao atual e refaca o cadastro da conta.
        </p>
        <form action={logoutAction} className="mt-8">
          <button className="w-full rounded-2xl bg-slate-950 px-5 py-4 text-sm font-semibold text-white transition hover:bg-slate-800">
            Sair e voltar ao login
          </button>
        </form>
      </section>
    </main>
  );
}
