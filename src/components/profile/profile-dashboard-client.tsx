"use client";

import { useState } from "react";
import { FolderKanban, Link2 } from "lucide-react";
import {
  ProfileBuildsClient,
  type SavedBuildItem,
} from "./profile-builds-client";

export interface ProfileUserData {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  isVerifiedCreator: boolean;
  emailVerified: boolean;
  hasPassword: boolean;
  createdAt: string;
}

interface ProfileDashboardClientProps {
  user: ProfileUserData;
  initialBuilds: SavedBuildItem[];
  dbConfigured: boolean;
  poeOAuthConfigured: boolean;
}

export function ProfileDashboardClient({
  initialBuilds,
  dbConfigured,
  poeOAuthConfigured,
}: ProfileDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<"builds" | "integrations">(
    "builds"
  );

  return (
    <div className="space-y-5">
      {/* Navegação por abas */}
      <div
        role="tablist"
        aria-label="Seções do perfil"
        className="flex flex-wrap gap-2 border-b border-white/10 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "builds"}
          onClick={() => setActiveTab("builds")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "builds"
              ? "bg-[#f2bf43] text-[#12121f]"
              : "border border-white/10 bg-[#232333] text-[#ceced6] hover:text-white"
          }`}
        >
          <FolderKanban className="h-4 w-4" />
          Minhas Builds ({initialBuilds.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "integrations"}
          onClick={() => setActiveTab("integrations")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "integrations"
              ? "bg-[#f2bf43] text-[#12121f]"
              : "border border-white/10 bg-[#232333] text-[#ceced6] hover:text-white"
          }`}
        >
          <Link2 className="h-4 w-4" />
          Integrações
        </button>
      </div>

      {activeTab === "builds" && (
        <ProfileBuildsClient
          initialBuilds={initialBuilds}
          dbConfigured={dbConfigured}
        />
      )}

      {activeTab === "integrations" && (
        <section className="rounded-2xl border border-white/10 bg-[#232333] p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-white">
            Integrações & Sincronização
          </h2>
          <p className="mt-1 text-xs text-[#a9a9b8]">
            Conecte sua conta Path of Exile 2 (API oficial da GGG) assim que a
            aprovação OAuth 2.1 estiver ativa.
          </p>

          <div className="mt-4 rounded-xl border border-white/10 bg-[#1b1b2b] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Path of Exile 2 — Grinding Gear Games (OAuth 2.1)
                </h3>
                <p className="mt-0.5 text-xs text-[#a9a9b8]">
                  Importe personagens, árvore de passivas e equipamentos direto
                  da sua conta PoE 2.
                </p>
              </div>
              {poeOAuthConfigured ? (
                <a
                  href="/api/poe2/oauth/start"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2bf43] px-3.5 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62]"
                >
                  <Link2 className="h-4 w-4" />
                  Conectar Conta GGG
                </a>
              ) : (
                <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#94a3b8]">
                  Em breve (aguardando credenciais GGG)
                </span>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
