"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Crown,
  ExternalLink,
  Flame,
  Globe,
  Shield,
  Skull,
  ThumbsUp,
  Trophy,
  Users,
} from "lucide-react";
import type { BuildGuideRecord } from "@/data/sample-builds";
import {
  ASCENDANCY_META_TOP1000,
  HARDCORE_LADDER_PLAYERS,
  LADDER_LEAGUE_NAME,
  LADDER_SNAPSHOT_DATE,
  SOFTCORE_LADDER_PLAYERS,
} from "@/data/poe2-rankings";
import { ALL_ASCENDANCIES } from "@/data/poe2-catalog";
import {
  BUDGET_LABELS,
  BUILD_TYPE_LABELS,
  TIER_STYLES,
  formatDatePtBr,
  type TierRank,
} from "@/lib/utils";

type RankingTab = "builds" | "players" | "ascendancies";
type BuildFocusFilter = "all" | "starter" | "endgame" | "bossing" | "hardcore";

const TIERS: { rank: TierRank; label: string; desc: string }[] = [
  {
    rank: "S",
    label: "Tier S — Meta Dominante",
    desc: "Melhor desempenho geral em velocidade de clear, dano em chefes Pinnacle e consistência no Patch 1.0.1.",
  },
  {
    rank: "A",
    label: "Tier A — Excelentes & Confiáveis",
    desc: "Muito fortes para todo o conteúdo de Fim de Jogo e excelentes para início de liga.",
  },
  {
    rank: "B",
    label: "Tier B — Sólidas / Nicho",
    desc: "Viáveis para mapas T16, exigindo um pouco mais de investimento ou estilo específico.",
  },
];

export function RankingHubClient({
  builds,
}: {
  builds: BuildGuideRecord[];
}) {
  const [activeTab, setActiveTab] = useState<RankingTab>("builds");
  const [buildFocus, setBuildFocus] = useState<BuildFocusFilter>("all");
  const [ladderMode, setLadderMode] = useState<"softcore" | "hardcore">(
    "softcore"
  );

  const ascMap = useMemo(
    () => new Map(ALL_ASCENDANCIES.map((a) => [a.id, a])),
    []
  );

  const filteredBuilds = useMemo(() => {
    return builds.filter((b) => {
      if (buildFocus === "starter") return b.buildType === "starter";
      if (buildFocus === "endgame") return b.buildType === "endgame";
      if (buildFocus === "bossing")
        return b.tags.some((t) => t.toLowerCase().includes("boss"));
      if (buildFocus === "hardcore")
        return b.tags.some((t) =>
          ["hardcore", "ssf", "tank"].includes(t.toLowerCase())
        );
      return true;
    });
  }, [builds, buildFocus]);

  const ladderEntries =
    ladderMode === "softcore"
      ? SOFTCORE_LADDER_PLAYERS
      : HARDCORE_LADDER_PLAYERS;

  return (
    <div className="min-w-0 max-w-full space-y-5 overflow-x-clip">
      {/* Navegação Principal do Ranking */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#1d1d2d] p-2.5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Tipo de ranking"
          className="flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "builds"}
            onClick={() => setActiveTab("builds")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:px-4 sm:text-sm ${
              activeTab === "builds"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "bg-[#151523] text-[#ceced6] hover:bg-[#2a2a3e] hover:text-white"
            }`}
          >
            <Trophy className="h-4 w-4" />
            Ranking de Builds ({builds.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "players"}
            onClick={() => setActiveTab("players")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:px-4 sm:text-sm ${
              activeTab === "players"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "bg-[#151523] text-[#ceced6] hover:bg-[#2a2a3e] hover:text-white"
            }`}
          >
            <Users className="h-4 w-4" />
            Ladder de Jogadores (Nv. 100)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "ascendancies"}
            onClick={() => setActiveTab("ascendancies")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:px-4 sm:text-sm ${
              activeTab === "ascendancies"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "bg-[#151523] text-[#ceced6] hover:bg-[#2a2a3e] hover:text-white"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Meta de Ascendências (Top 1.000)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <a
            href="https://pathofexile2.com/ladders"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#151523] px-2.5 py-1.5 font-semibold text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
          >
            Ladder Oficial GGG
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://poe.ninja"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#151523] px-2.5 py-1.5 font-semibold text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
          >
            poe.ninja
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* ABA 1: RANKING DE BUILDS (TIER LIST) */}
      {activeTab === "builds" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "Todas" },
                  { id: "starter", label: "League Starters" },
                  { id: "endgame", label: "Endgame T16" },
                  { id: "bossing", label: "Chefes (Bossing)" },
                  { id: "hardcore", label: "Hardcore / SSF" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setBuildFocus(f.id)}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    buildFocus === f.id
                      ? "border-[#f2bf43] bg-[#f2bf43]/15 text-[#f2bf43]"
                      : "border-white/10 bg-[#1b1b2b] text-[#ceced6] hover:border-white/25 hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#a9a9b8]">
              Exibindo <strong className="text-white">{filteredBuilds.length}</strong>{" "}
              builds classificadas
            </span>
          </div>

          <div className="space-y-4">
            {TIERS.map((tier) => {
              const items = filteredBuilds.filter(
                (b) => b.tierRank === tier.rank
              );
              if (items.length === 0 && tier.rank === "B") return null;
              return (
                <section
                  key={tier.rank}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#232333]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#1b1b2b] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border font-display text-lg font-black ${TIER_STYLES[tier.rank]}`}
                      >
                        {tier.rank}
                      </span>
                      <div>
                        <h2 className="font-display text-sm font-bold text-white">
                          {tier.label}
                        </h2>
                        <p className="text-xs text-[#a9a9b8]">{tier.desc}</p>
                      </div>
                    </div>
                    <span className="rounded-md border border-white/10 bg-[#141422] px-2.5 py-1 font-mono text-xs text-[#ceced6]">
                      {items.length} {items.length === 1 ? "build" : "builds"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
                    {items.length === 0 ? (
                      <p className="text-xs text-[#a9a9b8]">
                        Nenhuma build neste tier para o filtro selecionado.
                      </p>
                    ) : (
                      items.map((b) => {
                        const asc = ascMap.get(b.ascendancyId);
                        const budget = BUDGET_LABELS[b.budgetTier];
                        return (
                          <Link
                            key={b.slug}
                            href={`/builds/${b.slug}`}
                            className="group flex w-full min-w-0 items-center justify-between gap-3 overflow-hidden rounded-xl border border-white/10 bg-[#171726] p-3 transition hover:border-[#f2bf43]/55 hover:bg-[#212136]"
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <img
                                src={`/avatars/ascendancies/${b.ascendancyId}.webp`}
                                alt={asc?.namePt ?? b.ascendancyId}
                                className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-[#f2bf43]/35 transition group-hover:scale-105 sm:h-12 sm:w-12"
                              />
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <p className="truncate text-sm font-bold text-white group-hover:text-[#f2bf43]">
                                  {b.mainSkillPt}
                                </p>
                                <p className="truncate text-[11px] text-[#a9a9b8]">
                                  {asc?.namePt ?? b.ascendancyId} •{" "}
                                  {BUILD_TYPE_LABELS[b.buildType]} • {budget.pt}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#e2e2ea]">
                                    {b.isVerified && (
                                      <BadgeCheck className="h-3 w-3 text-[#38bdf8]" />
                                    )}
                                    {b.authorName}
                                  </span>
                                  {b.sourcePlatform && (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-[#f2bf43]/10 px-1.5 py-0.2 font-semibold text-[#f2bf43]">
                                      <Globe className="h-2.5 w-2.5" />
                                      {b.sourcePlatform}
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-0.5 text-[#94a3b8]">
                                    <ThumbsUp className="h-2.5 w-2.5 text-[#f2bf43]" />
                                    {b.votesCount.toLocaleString("pt-BR")}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <ArrowRight className="h-4 w-4 shrink-0 text-[#a9a9b8] transition group-hover:translate-x-0.5 group-hover:text-[#f2bf43]" />
                          </Link>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* ABA 2: LADDER DE JOGADORES (SOFTCORE & HARDCORE) */}
      {activeTab === "players" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f2bf43]/25 bg-gradient-to-r from-[#232336] via-[#1c1c2e] to-[#171726] p-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Crown className="h-4 w-4 text-[#f2bf43]" />
                <h2 className="font-display text-sm font-extrabold text-white sm:text-base">
                  Top Jogadores — Liga {LADDER_LEAGUE_NAME}
                </h2>
              </div>
              <p className="text-xs text-[#a9a9b8]">
                Referência oficial da corrida ao Nível 100 (atualizado em{" "}
                <strong className="text-[#e2e2ea]">
                  {formatDatePtBr(LADDER_SNAPSHOT_DATE)}
                </strong>
                ). O primeiro jogador a atingir Nv. 100 em cada liga recebe o
                título histórico <em>Mártir do Primeiro Édito</em>.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-white/10 bg-[#12121f] p-1">
              <button
                type="button"
                onClick={() => setLadderMode("softcore")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  ladderMode === "softcore"
                    ? "bg-[#f2bf43] text-[#12121f]"
                    : "text-[#ceced6] hover:text-white"
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                Softcore ({SOFTCORE_LADDER_PLAYERS.length})
              </button>
              <button
                type="button"
                onClick={() => setLadderMode("hardcore")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  ladderMode === "hardcore"
                    ? "bg-rose-500 text-white"
                    : "text-[#ceced6] hover:text-white"
                }`}
              >
                <Skull className="h-3.5 w-3.5" />
                Hardcore ({HARDCORE_LADDER_PLAYERS.length})
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#1d1d2d]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-[#151523] text-[11px] uppercase tracking-wider text-[#94a3b8]">
                  <tr>
                    <th className="px-4 py-3">Pos.</th>
                    <th className="px-4 py-3">Jogador / Personagem</th>
                    <th className="px-4 py-3">Ascendência</th>
                    <th className="px-4 py-3">Nível</th>
                    <th className="px-4 py-3 text-right">Guia Relacionado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {ladderEntries.map((player) => (
                    <tr
                      key={`${player.league}-${player.rank}`}
                      className="transition hover:bg-[#26263b]/60"
                    >
                      <td className="px-4 py-3 font-display text-sm font-black">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${
                            player.rank === 1
                              ? "border-[#f2bf43]/60 bg-[#f2bf43]/20 text-[#f2bf43]"
                              : player.rank === 2
                                ? "border-slate-300/40 bg-slate-300/15 text-slate-200"
                                : player.rank === 3
                                  ? "border-amber-600/50 bg-amber-600/20 text-amber-300"
                                  : "border-white/10 bg-[#141422] text-[#a9a9b8]"
                          }`}
                        >
                          #{player.rank}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-bold text-white">
                          {player.characterName}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] text-[#a9a9b8]">
                            {player.accountName}
                          </span>
                          {player.badgePt && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2 py-0.5 text-[10px] font-bold text-[#f2bf43]">
                              <Crown className="h-2.5 w-2.5" />
                              {player.badgePt}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={`/avatars/ascendancies/${player.ascendancyId}.webp`}
                            alt={player.ascendancyPt}
                            className="h-9 w-9 rounded-full object-cover ring-1 ring-white/20"
                          />
                          <div>
                            <p className="font-semibold text-white">
                              {player.ascendancyPt}
                            </p>
                            <p className="font-mono text-[10px] text-[#94a3b8]">
                              {player.ascendancyEn}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span className="rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                          Nv. {player.level}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right">
                        {player.relatedBuildSlug ? (
                          <Link
                            href={`/builds/${player.relatedBuildSlug}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-2.5 py-1 text-[11px] font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
                          >
                            Ver Build
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        ) : (
                          <Link
                            href={`/builds?ascendancyId=${player.ascendancyId}`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#a9a9b8] hover:text-[#f2bf43]"
                          >
                            Filtrar classe →
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: META DE ASCENDÊNCIAS NO TOP 1.000 */}
      {activeTab === "ascendancies" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#1d1d2d] p-4">
            <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-white sm:text-base">
              <Flame className="h-4 w-4 text-[#f2bf43]" />
              Participação das Ascendências no Top 1.000 de Experiência (poe.ninja)
            </h2>
            <p className="mt-1 text-xs text-[#a9a9b8]">
              Enquanto <strong>Mestre das Armas</strong> lidera o volume geral de
              personagens criados na 1.0, o topo do Ladder de experiência favorece
              ascendências com alta sobrevivência e velocidade constante como{" "}
              <strong>Ritualista</strong>, <strong>Estrategista</strong> e{" "}
              <strong>Acólito de Chayula</strong>.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {ASCENDANCY_META_TOP1000.map((entry) => (
              <Link
                key={entry.ascendancyId}
                href={`/builds?ascendancyId=${entry.ascendancyId}`}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1d1d2d] p-4 transition hover:border-[#f2bf43]/50 hover:bg-[#232338]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={`/avatars/ascendancies/${entry.ascendancyId}.webp`}
                        alt={entry.ascendancyPt}
                        className="h-12 w-12 rounded-full object-cover ring-2 ring-[#f2bf43]/35 transition group-hover:scale-105"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#94a3b8]">
                            #{entry.rank}
                          </span>
                          <h3 className="text-sm font-bold text-white group-hover:text-[#f2bf43]">
                            {entry.ascendancyPt}
                          </h3>
                          <span
                            className={`rounded border px-1.5 py-0.2 font-display text-[10px] font-black ${TIER_STYLES[entry.tier]}`}
                          >
                            {entry.tier}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-[#94a3b8]">
                          {entry.ascendancyEn}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-display text-lg font-extrabold text-[#f2bf43]">
                        {entry.top1000SharePct.toFixed(1)}%
                      </span>
                      <span className="block text-[10px] text-[#94a3b8]">
                        do Top 1.000
                      </span>
                    </div>
                  </div>

                  {/* Barra de participação */}
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#12121f]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#f2bf43] to-[#fc7c00]"
                      style={{
                        width: `${Math.min(100, Math.round(entry.top1000SharePct * 4.5))}%`,
                      }}
                    />
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#ceced6]">
                    {entry.highlightPt}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-2.5 text-[11px]">
                  <span className="truncate font-semibold text-[#fde68a]">
                    {entry.signatureSkillsPt}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#a9a9b8] group-hover:text-[#f2bf43]">
                    Ver builds
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
