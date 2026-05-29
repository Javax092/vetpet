import type { ReactNode } from "react";

import { logoutAction } from "@/app/actions/auth";
import { MobileNav } from "@/components/app/mobile-nav";
import { Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";
import { getSession } from "@/server/auth/session";

export async function PageShell({
  title,
  subtitle,
  cockpitStats,
  children
}: {
  title: string;
  subtitle: string;
  cockpitStats?: {
    appointments: number;
    confirmedPets: number;
    pendingMessages: number;
    climate: "tranquilo" | "atencao" | "sobrecarga";
  };
  children: ReactNode;
}) {
  const session = await getSession();

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(20,184,166,0.12),transparent_24%),radial-gradient(circle_at_top_right,rgba(14,165,233,0.11),transparent_26%),linear-gradient(180deg,#f8fafc_0%,#ffffff_100%)]">
      <div className="mx-auto flex max-w-[1600px] gap-6 px-4 py-4 md:px-6">
        <Sidebar />
        <main className="min-w-0 flex-1 pb-24 lg:pb-8">
          <Topbar
            title={title}
            subtitle={subtitle}
            userName={session?.user.fullName ?? "VetFlow"}
            roleLabel={session?.user.role ?? "ADMIN"}
            cockpitStats={cockpitStats}
            logoutAction={logoutAction}
          />
          <div className="mt-6 space-y-6">{children}</div>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
