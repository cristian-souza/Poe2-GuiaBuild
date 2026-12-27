import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { auth } from "@/auth";
import { requireAdminSession } from "@/lib/admin-auth";
import { getAdminOverviewData } from "@/lib/admin-queries";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Painel Administrativo — PoE2 GuiaBuild",
  description:
    "Gerencie contas cadastradas, builds publicadas, builds salvas e comentários do PoE2 GuiaBuild.",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const gate = await requireAdminSession();

  if (!gate.ok) {
    if (gate.status === 401) {
      redirect("/entrar?callbackUrl=/admin");
    }

    const session = await auth();
    return (
      <div className="mx-auto max-w-lg py-12">
        <div className="rounded-2xl border border-[#ef4444]/40 bg-[#232333] p-6 text-center shadow-2xl sm:p-8">
          <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-[#f87171]" />
          <h1 className="font-display text-xl font-extrabold text-white">
            {gate.status === 503
              ? "Banco de dados indisponível"
              : "Acesso restrito a administradores"}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#ceced6]">
            {gate.error}
          </p>
          {session?.user?.email && gate.status === 403 && (
            <p className="mt-2 rounded-lg border border-white/10 bg-[#171726] px-3 py-2 text-[11px] text-[#a9a9b8]">
              Conta logada atualmente:{" "}
              <strong className="text-white">{session.user.email}</strong>
            </p>
          )}
          <div className="mt-6 flex justify-center gap-2.5">
            <Link
              href="/"
              className="rounded-xl bg-[#f2bf43] px-4 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62]"
            >
              Voltar para o Início
            </Link>
            <Link
              href="/perfil"
              className="rounded-xl border border-white/15 bg-[#171726] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#2b2b3d]"
            >
              Meu Perfil
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const initialData = await getAdminOverviewData();

  return (
    <div className="py-6">
      <AdminDashboardClient
        initialData={initialData}
        currentAdminId={gate.admin.id}
      />
    </div>
  );
}
