import type { Metadata } from "next";
import { redirect } from "next/navigation";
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
    redirect("/");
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
