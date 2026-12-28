"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  FolderKanban,
  Loader2,
  MailCheck,
  MessageSquare,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  Users,
} from "lucide-react";
import { BrandLogoMark } from "@/components/layout/brand-logo";
import type {
  AdminBuildRow,
  AdminOverviewPayload,
  AdminUserRow,
} from "@/lib/admin-queries";

interface AdminDashboardClientProps {
  initialData: AdminOverviewPayload;
  currentAdminId: string;
}

type AdminTab = "users" | "builds" | "saved" | "comments";

function formatDatePt(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

export function AdminDashboardClient({
  initialData,
  currentAdminId,
}: AdminDashboardClientProps) {
  const [data, setData] = useState<AdminOverviewPayload>(initialData);
  const [activeTab, setActiveTab] = useState<AdminTab>("users");
  const [refreshing, setRefreshing] = useState(false);

  // Busca e filtros
  const [userQuery, setUserQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "user" | "creator" | "admin">("all");
  const [buildQuery, setBuildQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [savedQuery, setSavedQuery] = useState("");
  const [commentQuery, setCommentQuery] = useState("");

  // Estado de ação/confirmação
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showFeedback = (type: "success" | "error", text: string) => {
    setFeedback({ type, text });
  };

  const refreshOverview = async (silent = false) => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const payload = (await res.json().catch(() => ({}))) as
        | AdminOverviewPayload
        | { error?: string };
      if (!res.ok || !("stats" in payload)) {
        if (!silent) {
          showFeedback(
            "error",
            ("error" in payload && payload.error) ||
              "Não foi possível atualizar os dados."
          );
        }
        return;
      }
      setData(payload);
      if (!silent) {
        showFeedback("success", "Dados do painel atualizados.");
      }
    } catch {
      if (!silent) {
        showFeedback("error", "Erro de conexão ao atualizar o painel.");
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleUpdateUser = async (
    userId: string,
    patch: {
      role?: "user" | "creator" | "admin";
      isVerifiedCreator?: boolean;
      emailVerified?: boolean;
    }
  ) => {
    const key = `user:${userId}`;
    setBusyKey(key);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const result = (await res.json().catch(() => ({}))) as {
        error?: string;
        user?: Partial<AdminUserRow>;
      };
      if (!res.ok) {
        showFeedback("error", result.error ?? "Erro ao atualizar usuário.");
        return;
      }
      await refreshOverview(true);
      showFeedback("success", "Conta atualizada com sucesso.");
    } catch {
      showFeedback("error", "Erro de conexão ao atualizar conta.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    const key = `user:${userId}`;
    setBusyKey(key);
    setConfirmDeleteKey(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      const result = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showFeedback("error", result.error ?? "Erro ao excluir conta.");
        return;
      }
      await refreshOverview(true);
      showFeedback("success", "Conta removida com sucesso.");
    } catch {
      showFeedback("error", "Erro de conexão ao excluir conta.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateBuild = async (
    buildId: string,
    patch: {
      status?: "published" | "draft";
      isVerified?: boolean;
      tierRank?: "S" | "A" | "B" | "C";
    }
  ) => {
    const key = `build:${buildId}`;
    setBusyKey(key);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/builds/${encodeURIComponent(buildId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const result = (await res.json().catch(() => ({}))) as {
        error?: string;
        build?: Partial<AdminBuildRow>;
      };
      if (!res.ok) {
        showFeedback("error", result.error ?? "Erro ao atualizar build.");
        return;
      }
      await refreshOverview(true);
      showFeedback("success", "Build atualizada com sucesso.");
    } catch {
      showFeedback("error", "Erro de conexão ao atualizar build.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteBuild = async (buildId: string) => {
    const key = `build:${buildId}`;
    setBusyKey(key);
    setConfirmDeleteKey(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/builds/${encodeURIComponent(buildId)}`, {
        method: "DELETE",
      });
      const result = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showFeedback("error", result.error ?? "Erro ao excluir build.");
        return;
      }
      await refreshOverview(true);
      showFeedback("success", "Build excluída com sucesso.");
    } catch {
      showFeedback("error", "Erro de conexão ao excluir build.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteSavedBuild = async (savedId: string) => {
    const key = `saved:${savedId}`;
    setBusyKey(key);
    setConfirmDeleteKey(null);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/saved-builds/${encodeURIComponent(savedId)}`,
        { method: "DELETE" }
      );
      const result = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showFeedback("error", result.error ?? "Erro ao excluir build salva.");
        return;
      }
      await refreshOverview(true);
      showFeedback("success", "Build salva excluída com sucesso.");
    } catch {
      showFeedback("error", "Erro de conexão ao excluir build salva.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const key = `comment:${commentId}`;
    setBusyKey(key);
    setConfirmDeleteKey(null);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/comments/${encodeURIComponent(commentId)}`,
        { method: "DELETE" }
      );
      const result = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showFeedback("error", result.error ?? "Erro ao excluir comentário.");
        return;
      }
      await refreshOverview(true);
      showFeedback("success", "Comentário removido com sucesso.");
    } catch {
      showFeedback("error", "Erro de conexão ao excluir comentário.");
    } finally {
      setBusyKey(null);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return data.users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username ?? "").toLowerCase().includes(q)
      );
    });
  }, [data.users, roleFilter, userQuery]);

  const filteredBuilds = useMemo(() => {
    const q = buildQuery.trim().toLowerCase();
    return data.builds.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.titlePt.toLowerCase().includes(q) ||
        b.authorName.toLowerCase().includes(q) ||
        b.classId.toLowerCase().includes(q) ||
        b.ascendancyId.toLowerCase().includes(q) ||
        b.mainSkillPt.toLowerCase().includes(q)
      );
    });
  }, [buildQuery, data.builds, statusFilter]);

  const filteredSavedBuilds = useMemo(() => {
    const q = savedQuery.trim().toLowerCase();
    return data.savedBuilds.filter((sb) => {
      if (!q) return true;
      return (
        sb.name.toLowerCase().includes(q) ||
        sb.ownerName.toLowerCase().includes(q) ||
        sb.ownerEmail.toLowerCase().includes(q) ||
        sb.classId.toLowerCase().includes(q)
      );
    });
  }, [data.savedBuilds, savedQuery]);

  const filteredComments = useMemo(() => {
    const q = commentQuery.trim().toLowerCase();
    return data.comments.filter((c) => {
      if (!q) return true;
      return (
        c.body.toLowerCase().includes(q) ||
        c.authorName.toLowerCase().includes(q) ||
        c.authorEmail.toLowerCase().includes(q) ||
        c.buildTitle.toLowerCase().includes(q)
      );
    });
  }, [commentQuery, data.comments]);

  const { stats } = data;

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Painel */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#f2bf43]/25 bg-gradient-to-r from-[#232333] via-[#1c1c2c] to-[#131320] p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-brand-aura pointer-events-none absolute inset-0 rounded-xl bg-[#fc7c00]/25 blur-md"
            />
            <BrandLogoMark className="relative h-12 w-12 drop-shadow-[0_2px_10px_rgba(242,191,67,0.28)]" />
            <span
              aria-hidden="true"
              className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-[#f2bf43]/60 bg-[#12121f] text-[#f2bf43] shadow-sm"
            >
              <Shield className="h-3 w-3" />
            </span>
          </div>
          <div>
            <h1 className="font-display text-xl font-extrabold text-white sm:text-2xl">
              Painel Administrativo
            </h1>
            <p className="mt-0.5 text-xs text-[#a9a9b8]">
              Gerencie contas cadastradas, selos de verificação, builds
              publicadas, builds salvas e comentários da comunidade.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => refreshOverview(false)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#171726] px-3.5 py-2 text-xs font-bold text-[#e2e2ea] transition hover:border-[#f2bf43]/50 hover:text-white disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-[#f2bf43] ${refreshing ? "animate-spin" : ""}`}
          />
          {refreshing ? "Atualizando..." : "Atualizar dados"}
        </button>
      </header>

      {/* Cards de resumo */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-white/10 bg-[#232333] p-4">
          <div className="flex items-center justify-between text-[#a9a9b8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Contas
            </span>
            <Users className="h-4 w-4 text-[#f2bf43]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white">
            {stats.totalUsers}
          </p>
          <p className="mt-0.5 text-[11px] text-[#94a3b8]">
            {stats.verifiedEmails} e-mails confirmados
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#232333] p-4">
          <div className="flex items-center justify-between text-[#a9a9b8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Criadores
            </span>
            <ShieldCheck className="h-4 w-4 text-[#4ade80]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white">
            {stats.verifiedCreators}
          </p>
          <p className="mt-0.5 text-[11px] text-[#94a3b8]">selo verificado</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#232333] p-4">
          <div className="flex items-center justify-between text-[#a9a9b8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Publicadas
            </span>
            <FileCode2 className="h-4 w-4 text-[#a78bfa]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white">
            {stats.publishedBuilds}
          </p>
          <p className="mt-0.5 text-[11px] text-[#94a3b8]">
            {stats.draftBuilds} em rascunho
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#232333] p-4">
          <div className="flex items-center justify-between text-[#a9a9b8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Builds Salvas
            </span>
            <FolderKanban className="h-4 w-4 text-[#38bdf8]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white">
            {stats.savedBuilds}
          </p>
          <p className="mt-0.5 text-[11px] text-[#94a3b8]">nos perfis</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#232333] p-4">
          <div className="flex items-center justify-between text-[#a9a9b8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Votos
            </span>
            <ThumbsUp className="h-4 w-4 text-[#fbbf24]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white">
            {stats.totalVotes}
          </p>
          <p className="mt-0.5 text-[11px] text-[#94a3b8]">em guias</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#232333] p-4">
          <div className="flex items-center justify-between text-[#a9a9b8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Comentários
            </span>
            <MessageSquare className="h-4 w-4 text-[#fb7185]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white">
            {stats.totalComments}
          </p>
          <p className="mt-0.5 text-[11px] text-[#94a3b8]">na comunidade</p>
        </div>
      </section>

      {/* Banner de feedback */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === "success"
              ? "border-[#22c55e]/40 bg-[#14261c] text-[#bbf7d0]"
              : "border-[#ef4444]/40 bg-[#2a151c] text-[#fecaca]"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ade80]" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-[#f87171]" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer text-[11px] opacity-75 hover:opacity-100"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Abas */}
      <div
        role="tablist"
        aria-label="Seções do painel administrativo"
        className="flex flex-wrap gap-2 border-b border-white/10 pb-3"
      >
        {(
          [
            {
              id: "users" as const,
              label: `Contas (${data.users.length})`,
              icon: Users,
            },
            {
              id: "builds" as const,
              label: `Builds Publicadas (${data.builds.length})`,
              icon: FileCode2,
            },
            {
              id: "saved" as const,
              label: `Builds Salvas (${data.savedBuilds.length})`,
              icon: FolderKanban,
            },
            {
              id: "comments" as const,
              label: `Comentários (${data.comments.length})`,
              icon: MessageSquare,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setConfirmDeleteKey(null);
              }}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                active
                  ? "bg-[#f2bf43] text-[#12121f]"
                  : "border border-white/10 bg-[#232333] text-[#ceced6] hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ABA: CONTAS */}
      {activeTab === "users" && (
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#232333] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="relative w-full min-w-0 flex-1 sm:min-w-[240px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="search"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Buscar por nome, @username ou e-mail..."
                className="w-full rounded-xl border border-white/15 bg-[#171726] py-2 pr-3 pl-9 text-xs text-white placeholder-[#94a3b8] focus:border-[#f2bf43] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(["all", "admin", "creator", "user"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                    roleFilter === r
                      ? "bg-[#f2bf43] text-[#12121f]"
                      : "border border-white/10 bg-[#171726] text-[#a9a9b8] hover:text-white"
                  }`}
                >
                  {r === "all"
                    ? "Todos"
                    : r === "admin"
                      ? "Admin"
                      : r === "creator"
                        ? "Criador"
                        : "Usuário"}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#94a3b8]">
                  <th className="py-2.5 pr-3">Usuário</th>
                  <th className="px-3 py-2.5">Papel</th>
                  <th className="px-3 py-2.5">Verificações</th>
                  <th className="px-3 py-2.5">Conteúdo</th>
                  <th className="px-3 py-2.5">Cadastro</th>
                  <th className="py-2.5 pl-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentAdminId;
                  const key = `user:${u.id}`;
                  const isBusy = busyKey === key;
                  const confirming = confirmDeleteKey === key;

                  return (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{u.name}</span>
                          {u.username && (
                            <span className="font-mono text-[11px] text-[#f2bf43]">
                              @{u.username}
                            </span>
                          )}
                          {isSelf && (
                            <span className="rounded bg-[#f2bf43]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f2bf43]">
                              Você
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#94a3b8]">
                          {u.email || "Sem e-mail"}
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <select
                          aria-label={`Papel de ${u.name}`}
                          disabled={isSelf || isBusy}
                          value={u.role}
                          onChange={(e) =>
                            handleUpdateUser(u.id, {
                              role: e.target.value as "user" | "creator" | "admin",
                            })
                          }
                          className="rounded-lg border border-white/15 bg-[#171726] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-[#f2bf43] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <option value="user">Usuário</option>
                          <option value="creator">Criador</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleUpdateUser(u.id, {
                                isVerifiedCreator: !u.isVerifiedCreator,
                              })
                            }
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition disabled:opacity-50 ${
                              u.isVerifiedCreator
                                ? "border-[#22c55e]/40 bg-[#22c55e]/15 text-[#86efac]"
                                : "border-white/10 bg-[#171726] text-[#94a3b8] hover:text-white"
                            }`}
                          >
                            <ShieldCheck className="h-3 w-3" />
                            {u.isVerifiedCreator ? "Criador Verificado" : "Marcar Criador"}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleUpdateUser(u.id, {
                                emailVerified: !u.emailVerified,
                              })
                            }
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition disabled:opacity-50 ${
                              u.emailVerified
                                ? "border-[#38bdf8]/40 bg-[#38bdf8]/15 text-[#7dd3fc]"
                                : "border-white/10 bg-[#171726] text-[#94a3b8] hover:text-white"
                            }`}
                          >
                            <MailCheck className="h-3 w-3" />
                            {u.emailVerified ? "E-mail OK" : "Pendente"}
                          </button>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-[11px] text-[#ceced6]">
                        <div>{u.publishedBuildsCount} publicadas</div>
                        <div className="text-[#94a3b8]">
                          {u.savedBuildsCount} salvas
                        </div>
                      </td>

                      <td className="px-3 py-3 text-[11px] text-[#94a3b8]">
                        {formatDatePt(u.createdAt)}
                      </td>

                      <td className="py-3 pl-3 text-right">
                        {isSelf ? (
                          <span className="text-[11px] text-[#64748b]">
                            Protegida
                          </span>
                        ) : confirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteUser(u.id)}
                              className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-[11px] text-[#ceced6] hover:text-white"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteKey(key)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                            Excluir
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-[#94a3b8]"
                    >
                      Nenhuma conta encontrada para esse filtro.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ABA: BUILDS PUBLICADAS */}
      {activeTab === "builds" && (
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#232333] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="relative w-full min-w-0 flex-1 sm:min-w-[240px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="search"
                value={buildQuery}
                onChange={(e) => setBuildQuery(e.target.value)}
                placeholder="Buscar por título, autor, classe ou skill..."
                className="w-full rounded-xl border border-white/15 bg-[#171726] py-2 pr-3 pl-9 text-xs text-white placeholder-[#94a3b8] focus:border-[#f2bf43] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(["all", "published", "draft"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                    statusFilter === st
                      ? "bg-[#f2bf43] text-[#12121f]"
                      : "border border-white/10 bg-[#171726] text-[#a9a9b8] hover:text-white"
                  }`}
                >
                  {st === "all"
                    ? "Todas"
                    : st === "published"
                      ? "Publicadas"
                      : "Rascunhos"}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#94a3b8]">
                  <th className="py-2.5 pr-3">Build</th>
                  <th className="px-3 py-2.5">Autor / Patch</th>
                  <th className="px-3 py-2.5">Tier</th>
                  <th className="px-3 py-2.5">Status & Selo</th>
                  <th className="px-3 py-2.5">Votos</th>
                  <th className="py-2.5 pl-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredBuilds.map((b) => {
                  const key = `build:${b.id}`;
                  const isBusy = busyKey === key;
                  const confirming = confirmDeleteKey === key;
                  const isPublished = b.status === "published";

                  return (
                    <tr key={b.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-white">
                            {b.titlePt}
                          </span>
                          <Link
                            href={`/builds/${b.slug}`}
                            target="_blank"
                            className="text-[#94a3b8] hover:text-[#f2bf43]"
                            title="Abrir página da build"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#94a3b8]">
                          {b.classId} • {b.ascendancyId} • {b.mainSkillPt}
                        </div>
                      </td>

                      <td className="px-3 py-3 text-[11px]">
                        <div className="font-semibold text-[#e2e2ea]">
                          {b.authorName}
                        </div>
                        <div className="text-[#94a3b8]">
                          Patch {b.patchCode} • {formatDatePt(b.updatedAt)}
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <select
                          aria-label={`Tier da build ${b.titlePt}`}
                          disabled={isBusy}
                          value={b.tierRank}
                          onChange={(e) =>
                            handleUpdateBuild(b.id, {
                              tierRank: e.target.value as "S" | "A" | "B" | "C",
                            })
                          }
                          className="rounded-lg border border-white/15 bg-[#171726] px-2 py-1 text-xs font-extrabold text-[#f2bf43] focus:border-[#f2bf43] focus:outline-none disabled:opacity-50"
                        >
                          <option value="S">Tier S</option>
                          <option value="A">Tier A</option>
                          <option value="B">Tier B</option>
                          <option value="C">Tier C</option>
                        </select>
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleUpdateBuild(b.id, {
                                status: isPublished ? "draft" : "published",
                              })
                            }
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition disabled:opacity-50 ${
                              isPublished
                                ? "border-[#22c55e]/40 bg-[#22c55e]/15 text-[#86efac]"
                                : "border-amber-500/40 bg-amber-500/15 text-amber-200"
                            }`}
                          >
                            {isPublished ? (
                              <Eye className="h-3 w-3" />
                            ) : (
                              <EyeOff className="h-3 w-3" />
                            )}
                            {isPublished ? "Publicada" : "Rascunho"}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleUpdateBuild(b.id, {
                                isVerified: !b.isVerified,
                              })
                            }
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition disabled:opacity-50 ${
                              b.isVerified
                                ? "border-[#f2bf43]/40 bg-[#f2bf43]/15 text-[#f2bf43]"
                                : "border-white/10 bg-[#171726] text-[#94a3b8] hover:text-white"
                            }`}
                          >
                            <BadgeCheck className="h-3 w-3" />
                            {b.isVerified ? "Verificada" : "Verificar"}
                          </button>
                        </div>
                      </td>

                      <td className="px-3 py-3 font-mono text-xs text-[#e2e2ea]">
                        {b.votesCount}
                      </td>

                      <td className="py-3 pl-3 text-right">
                        {confirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteBuild(b.id)}
                              className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-[11px] text-[#ceced6] hover:text-white"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteKey(key)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                            Excluir
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredBuilds.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-[#94a3b8]"
                    >
                      Nenhuma build encontrada para esse filtro.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ABA: BUILDS SALVAS */}
      {activeTab === "saved" && (
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#232333] p-4 sm:p-5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
            <input
              type="search"
              value={savedQuery}
              onChange={(e) => setSavedQuery(e.target.value)}
              placeholder="Buscar por nome da build, dono ou classe..."
              className="w-full rounded-xl border border-white/15 bg-[#171726] py-2 pr-3 pl-9 text-xs text-white placeholder-[#94a3b8] focus:border-[#f2bf43] focus:outline-none"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#94a3b8]">
                  <th className="py-2.5 pr-3">Build Salva</th>
                  <th className="px-3 py-2.5">Usuário</th>
                  <th className="px-3 py-2.5">Origem</th>
                  <th className="px-3 py-2.5">Atualizada em</th>
                  <th className="py-2.5 pl-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredSavedBuilds.map((sb) => {
                  const key = `saved:${sb.id}`;
                  const isBusy = busyKey === key;
                  const confirming = confirmDeleteKey === key;

                  return (
                    <tr key={sb.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-3">
                        <div className="font-bold text-white">{sb.name}</div>
                        <div className="mt-0.5 text-[11px] text-[#94a3b8]">
                          {sb.classId}
                          {sb.ascendancyId ? ` • ${sb.ascendancyId}` : ""} •{" "}
                          <span className="font-mono">{sb.fileName}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[11px]">
                        <div className="font-semibold text-[#e2e2ea]">
                          {sb.ownerName}
                        </div>
                        <div className="text-[#94a3b8]">{sb.ownerEmail}</div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-md border border-white/10 bg-[#171726] px-2 py-0.5 text-[11px] font-semibold text-[#ceced6]">
                          {sb.source === "imported" ? "Importada .build" : "Planejador"}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-[11px] text-[#94a3b8]">
                        {formatDatePt(sb.updatedAt)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        {confirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteSavedBuild(sb.id)}
                              className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-[11px] text-[#ceced6] hover:text-white"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteKey(key)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            Excluir
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredSavedBuilds.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-xs text-[#94a3b8]"
                    >
                      Nenhuma build salva encontrada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ABA: COMENTÁRIOS */}
      {activeTab === "comments" && (
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#232333] p-4 sm:p-5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
            <input
              type="search"
              value={commentQuery}
              onChange={(e) => setCommentQuery(e.target.value)}
              placeholder="Buscar por texto, autor ou build..."
              className="w-full rounded-xl border border-white/15 bg-[#171726] py-2 pr-3 pl-9 text-xs text-white placeholder-[#94a3b8] focus:border-[#f2bf43] focus:outline-none"
            />
          </div>

          <div className="space-y-2.5">
            {filteredComments.map((c) => {
              const key = `comment:${c.id}`;
              const isBusy = busyKey === key;
              const confirming = confirmDeleteKey === key;

              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-white/10 bg-[#171726] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-white">
                        {c.authorName}
                      </span>
                      <span className="text-[11px] text-[#94a3b8]">
                        {c.authorEmail}
                      </span>
                      <span className="text-[11px] text-[#64748b]">•</span>
                      <span className="text-[11px] text-[#94a3b8]">
                        {formatDatePt(c.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#e2e2ea]">
                      {c.body}
                    </p>
                    {c.buildSlug && (
                      <Link
                        href={`/builds/${c.buildSlug}`}
                        target="_blank"
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#f2bf43] hover:underline"
                      >
                        Em: {c.buildTitle}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>

                  <div className="shrink-0">
                    {confirming ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteComment(c.id)}
                          className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-[11px] text-[#ceced6] hover:text-white"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteKey(key)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remover
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredComments.length === 0 && (
              <p className="py-8 text-center text-xs text-[#94a3b8]">
                Nenhum comentário encontrado.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
