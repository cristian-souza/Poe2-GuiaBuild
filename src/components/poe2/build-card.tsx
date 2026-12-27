import Link from "next/link";
import {
  BadgeCheck,
  Clock,
  Coins,
  Flame,
  Gauge,
  Globe,
  Layers,
  ThumbsUp,
} from "lucide-react";
import type { BuildGuideRecord } from "@/data/sample-builds";
import { getAscendancyMeta, getClassMeta } from "@/lib/builds-repository";
import {
  BUDGET_LABELS,
  BUILD_TYPE_LABELS,
  TIER_STYLES,
  formatDatePtBr,
} from "@/lib/utils";

const BUDGET_BADGE_COLORS: Record<string, string> = {
  "ssf-zero": "border-emerald-400/30 bg-emerald-500/10 text-emerald-300",
  barato: "border-lime-400/30 bg-lime-500/10 text-lime-300",
  medio: "border-amber-400/30 bg-amber-500/10 text-amber-300",
  alto: "border-purple-400/30 bg-purple-500/10 text-purple-300",
};

const BUILD_TYPE_STYLES: Record<string, string> = {
  starter: "border-emerald-400/30 bg-emerald-500/15 text-emerald-200",
  endgame: "border-amber-400/30 bg-amber-500/15 text-amber-200",
  "speed-leveling": "border-sky-400/30 bg-sky-500/15 text-sky-200",
};

export function BuildCard({ build }: { build: BuildGuideRecord }) {
  const poeClass = getClassMeta(build.classId);
  const ascendancy = getAscendancyMeta(build.ascendancyId);
  const budget = BUDGET_LABELS[build.budgetTier];
  const accentColor = poeClass?.accentColor ?? "#f2bf43";
  const avatarSrc = build.ascendancyId
    ? `/avatars/ascendancies/${build.ascendancyId}.webp`
    : `/avatars/classes/${build.classId}.webp`;

  return (
    <Link
      href={`/builds/${build.slug}`}
      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#232336] via-[#1d1d2f] to-[#171726] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#f2bf43]/55 hover:shadow-[0_14px_32px_rgba(0,0,0,0.45)]"
    >
      {/* Faixa de cor da classe no topo */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 opacity-80 transition group-hover:opacity-100"
        style={{ backgroundColor: accentColor }}
      />

      <div className="space-y-3">
        {/* Topo: Avatar da Ascendência + Classe/Tipo/Patch + Votos */}
        <div className="flex items-start justify-between gap-3 pt-0.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative shrink-0">
              <img
                src={avatarSrc}
                alt={ascendancy?.namePt ?? build.ascendancyId}
                className="h-14 w-14 rounded-full object-cover shadow-md transition duration-300 group-hover:scale-105"
                style={{
                  boxShadow: `0 0 0 2px ${accentColor}80`,
                }}
              />
              <span
                className={`absolute -right-1 -bottom-1 flex h-6 min-w-[24px] items-center justify-center rounded-md border px-1 font-display text-[11px] font-black leading-none shadow-md ${TIER_STYLES[build.tierRank]}`}
              >
                {build.tierRank}
              </span>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                    BUILD_TYPE_STYLES[build.buildType] ??
                    "border-white/15 bg-[#343449] text-[#e2e2ea]"
                  }`}
                >
                  {BUILD_TYPE_LABELS[build.buildType]}
                </span>
                <span className="rounded-md border border-white/10 bg-[#12121f] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#f2bf43]">
                  v{build.patchCode}
                </span>
              </div>
              <p className="truncate text-xs font-bold text-white">
                {ascendancy?.namePt ?? build.ascendancyId}{" "}
                <span className="font-medium text-[#a9a9b8]">
                  • {poeClass?.namePt ?? build.classId}
                </span>
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-[#141422] px-2 py-1 text-xs font-bold text-[#e2e2ea]">
            <ThumbsUp className="h-3.5 w-3.5 text-[#f2bf43]" />
            {build.votesCount.toLocaleString("pt-BR")}
          </span>
        </div>

        {/* Título + Resumo curto */}
        <div>
          <h3 className="line-clamp-2 min-h-[2.6rem] font-sans text-[15px] font-bold leading-snug text-white transition group-hover:text-[#f2bf43]">
            {build.titlePt}
          </h3>
          <p className="mt-1 line-clamp-2 min-h-[2.15rem] text-xs leading-relaxed text-[#a9a9b8]">
            {build.summaryPt}
          </p>
        </div>

        {/* Habilidade Principal */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#131322] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#f2bf43]/15 text-[#f2bf43]">
              <Flame className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <span className="block truncate text-xs font-bold text-[#f2bf43]">
                {build.mainSkillPt}
              </span>
              <span className="block truncate font-mono text-[10px] text-[#94a3b8]">
                {build.mainSkillEn}
              </span>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/10 bg-[#1e1e30] px-2 py-0.5 text-[10px] font-semibold text-[#ceced6]">
            <Layers className="h-3 w-3 text-[#a9a9b8]" />
            {build.variants.length}{" "}
            {build.variants.length === 1 ? "guia" : "etapas"}
          </span>
        </div>

        {/* Indicadores intuitivos: Orçamento + Dificuldade + Tags */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
              BUDGET_BADGE_COLORS[build.budgetTier] ??
              "border-white/10 bg-[#2a2a3e] text-[#d4d4df]"
            }`}
          >
            <Coins className="h-3 w-3" />
            {budget.pt}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#232336] px-2 py-0.5 text-[10px] font-semibold text-[#ceced6]">
            <Gauge className="h-3 w-3 text-[#a9a9b8]" />
            {build.difficulty}
          </span>
          {build.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-white/5 bg-[#2a2a3e]/80 px-2 py-0.5 text-[10px] font-medium text-[#c8c8d6]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Rodapé de Crédito do Criador + Site de Referência */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px]">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="inline-flex min-w-0 items-center gap-1 font-semibold text-[#e2e2ea]">
            {build.isVerified && (
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" />
            )}
            <span className="truncate">{build.authorName}</span>
          </span>

          {build.sourcePlatform && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#f2bf43]/25 bg-[#f2bf43]/10 px-2 py-0.5 text-[10px] font-semibold text-[#f2bf43]">
              <Globe className="h-2.5 w-2.5" />
              {build.sourcePlatform}
            </span>
          )}
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 text-[#94a3b8]">
          <Clock className="h-3 w-3" />
          {formatDatePtBr(build.updatedAt)}
        </span>
      </div>
    </Link>
  );
}
