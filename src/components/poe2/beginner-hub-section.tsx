"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Calendar,
  Compass,
  ExternalLink,
  GitBranch,
  GraduationCap,
  Lightbulb,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  BEGINNER_TUTORIALS,
  BUILD_CHOICE_TIPS,
  GAMEPLAY_ESSENTIAL_TIPS,
  SKILL_ROUTE_STEPS,
  type TutorialCategory,
  type TutorialSource,
} from "@/data/poe2-beginner-hub";
import { formatDatePtBr } from "@/lib/utils";

type HubTab = "tips" | "route" | "tutorials";

const SOURCE_BADGE_STYLES: Record<TutorialSource, string> = {
  YouTube: "border-rose-500/35 bg-rose-500/15 text-rose-200",
  Maxroll: "border-sky-500/35 bg-sky-500/15 text-sky-200",
  Mobalytics: "border-amber-500/35 bg-amber-500/15 text-amber-200",
  Ferramenta: "border-emerald-500/35 bg-emerald-500/15 text-emerald-200",
};

const TIER_BADGE_STYLES: Record<string, string> = {
  Essencial: "border-[#f2bf43]/40 bg-[#f2bf43]/15 text-[#f2bf43]",
  Recomendado: "border-emerald-400/35 bg-emerald-500/10 text-emerald-300",
  Aprofundamento: "border-purple-400/35 bg-purple-500/10 text-purple-300",
};

export function BeginnerHubSection() {
  const [activeTab, setActiveTab] = useState<HubTab>("tips");
  const [sourceFilter, setSourceFilter] = useState<TutorialSource | "ALL">("ALL");
  const [categoryFilter, setCategoryFilter] = useState<TutorialCategory | "ALL">("ALL");

  const filteredTutorials = useMemo(() => {
    return BEGINNER_TUTORIALS.filter((item) => {
      if (sourceFilter !== "ALL" && item.source !== sourceFilter) return false;
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) return false;
      return true;
    }).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }, [sourceFilter, categoryFilter]);

  return (
    <section
      aria-label="Central de Dicas e Tutoriais para Iniciantes"
      className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#212134] via-[#1b1b2d] to-[#151524] p-4 shadow-xl sm:p-5"
    >
      {/* Cabeçalho + Abas do Hub */}
      <div className="flex flex-col gap-3 border-b border-white/10 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-white sm:text-lg">
            <GraduationCap className="h-5 w-5 text-[#f2bf43]" />
            Guia Rápido para Iniciantes — PoE 2
          </h2>
          <p className="mt-0.5 text-xs text-[#a9a9b8]">
            Dicas de escolha de build, fundamentos do jogo, como traçar a melhor
            rota na árvore e tutoriais classificados (mais recentes primeiro).
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Seções do guia iniciante"
          className="inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#12121f] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tips"}
            onClick={() => setActiveTab("tips")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "tips"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Dicas de Build & Jogo
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "route"}
            onClick={() => setActiveTab("route")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "route"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Rota de Habilidades
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tutorials"}
            onClick={() => setActiveTab("tutorials")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "tutorials"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <PlayCircle className="h-3.5 w-3.5" />
            YouTube & Referências ({BEGINNER_TUTORIALS.length})
          </button>
        </div>
      </div>

      {/* Aba 1: Dicas de Build & Jogo */}
      {activeTab === "tips" && (
        <div className="mt-4 space-y-5">
          {/* Como escolher sua primeira build */}
          <div>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
              <Sparkles className="h-3.5 w-3.5" />
              Qual estilo de build combina com você?
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {BUILD_CHOICE_TIPS.map((tip) => (
                <Link
                  key={tip.id}
                  href={tip.filterHref}
                  className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#151523] p-3.5 transition hover:border-[#f2bf43]/50 hover:bg-[#1c1c2e]"
                >
                  <div>
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${tip.accentClass}`}
                    >
                      {tip.styleBadge}
                    </span>
                    <h4 className="mt-2 text-sm font-bold text-white transition group-hover:text-[#f2bf43]">
                      {tip.titlePt}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#a9a9b8]">
                      {tip.descriptionPt}
                    </p>
                  </div>
                  <div className="mt-3 border-t border-white/5 pt-2 text-[11px]">
                    <span className="block text-[#8c8c9e]">Recomendadas:</span>
                    <span className="font-semibold text-[#e2e2ea]">
                      {tip.recommendedClassesPt}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* 6 Dicas Essenciais de Jogo */}
          <div>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              6 Regras de Ouro na Campanha e Início do Endgame
            </h3>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {GAMEPLAY_ESSENTIAL_TIPS.map((tip) => (
                <div
                  key={tip.id}
                  className="flex flex-col justify-between rounded-xl border border-white/8 bg-[#151523] p-3.5"
                >
                  <div>
                    <span className="inline-block rounded bg-[#232336] px-2 py-0.5 text-[10px] font-semibold text-[#f2bf43]">
                      {tip.tag}
                    </span>
                    <h4 className="mt-1.5 text-sm font-bold text-white">
                      {tip.titlePt}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[#a9a9b8]">
                      {tip.summaryPt}
                    </p>
                  </div>
                  <p className="mt-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1.5 text-[11px] font-medium text-emerald-200">
                    Dica prática: {tip.actionTipPt}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Aba 2: Como Escolher a Melhor Rota de Habilidades */}
      {activeTab === "route" && (
        <div className="mt-4 space-y-4">
          {/* Mapa rápido das 3 regiões da árvore */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                Esquerda • Força (STR)
              </span>
              <p className="mt-1 text-xs text-[#d7d7e2]">
                Armadura, Vida Máxima, Bloqueio, Golpes Pesados (Slams), Totens e
                Atordoamento. Ideal para <strong>Guerreiro</strong> e híbridos com{" "}
                <strong>Mercenário / Duelista / Druida</strong>.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Direita • Destreza (DEX)
              </span>
              <p className="mt-1 text-xs text-[#d7d7e2]">
                Evasão, Precisão, Velocidade de Ataque, Projéteis, Veneno e
                Armadilhas. Ideal para <strong>Patrulheira / Caçadora</strong> e
                híbridos com <strong>Sombra / Monge</strong>.
              </p>
            </div>
            <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-3.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Topo • Inteligência (INT)
              </span>
              <p className="mt-1 text-xs text-[#d7d7e2]">
                Mana Máxima, Escudo de Energia, Dano Elemental, Maldições, Crítico
                de Feitiços e Lacaios. Ideal para <strong>Bruxa</strong> e{" "}
                <strong>Feiticeira</strong>.
              </p>
            </div>
          </div>

          {/* Passo a passo em 5 etapas */}
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
            {SKILL_ROUTE_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#151523] p-3.5"
              >
                <div>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/15 font-display text-xs font-extrabold text-[#f2bf43]">
                    {item.step}
                  </span>
                  <h4 className="mt-2 text-xs font-bold leading-snug text-white">
                    {item.titlePt}
                  </h4>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#a9a9b8]">
                    {item.summaryPt}
                  </p>
                </div>
                <p className="mt-2.5 border-t border-white/5 pt-2 text-[10px] font-semibold text-[#fde68a]">
                  {item.ruleOfThumbPt}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f2bf43]/25 bg-[#151523] px-4 py-3 text-xs">
            <span className="text-[#ceced6]">
              Quer testar sua rota antes de gastar Ouro no jogo? Simule os nós,
              atributos e ganhos em tempo real no Planejador.
            </span>
            <Link
              href="/build-planner"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2bf43] px-3.5 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62]"
            >
              <GitBranch className="h-3.5 w-3.5" />
              Abrir Planejador de Árvore
            </Link>
          </div>
        </div>
      )}

      {/* Aba 3: Tutoriais YouTube & Referências Classificadas (Mais Recente Primeiro) */}
      {activeTab === "tutorials" && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["ALL", "YouTube", "Maxroll", "Mobalytics", "Ferramenta"] as const).map(
                (src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSourceFilter(src)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      sourceFilter === src
                        ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                        : "border-white/10 bg-[#151523] text-[#ceced6] hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {src === "ALL" ? "Todas as Fontes" : src}
                  </button>
                )
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  "ALL",
                  "Guia Iniciante",
                  "Árvore de Passivas",
                  "Builds Starter",
                  "Mecânicas & Loot",
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                    categoryFilter === cat
                      ? "border-[#f2bf43]/60 bg-[#f2bf43]/15 text-[#f2bf43]"
                      : "border-white/10 bg-[#151523] text-[#a9a9b8] hover:text-white"
                  }`}
                >
                  {cat === "ALL" ? "Todos os Temas" : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#94a3b8]">
            <span>
              Exibindo <strong className="text-white">{filteredTutorials.length}</strong>{" "}
              referências curadas
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#f2bf43]">
              <Calendar className="h-3 w-3" />
              Ordenado: Mais recente primeiro
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {filteredTutorials.map((ref) => (
              <a
                key={ref.id}
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#151523] p-4 transition hover:border-[#f2bf43]/50 hover:bg-[#1b1b2e]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${SOURCE_BADGE_STYLES[ref.source]}`}
                      >
                        {ref.source === "YouTube" && (
                          <PlayCircle className="h-3 w-3" />
                        )}
                        {ref.source === "Ferramenta" && (
                          <Wrench className="h-3 w-3" />
                        )}
                        {(ref.source === "Maxroll" ||
                          ref.source === "Mobalytics") && (
                          <BookOpen className="h-3 w-3" />
                        )}
                        {ref.source}
                      </span>

                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${TIER_BADGE_STYLES[ref.tier]}`}
                      >
                        {ref.tier}
                      </span>

                      <span className="rounded-md border border-white/10 bg-[#232336] px-1.5 py-0.5 font-mono text-[10px] text-[#ceced6]">
                        {ref.language} • v{ref.patchCode}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#a9a9b8]">
                      <Calendar className="h-3 w-3 text-[#f2bf43]" />
                      {formatDatePtBr(ref.publishedAt)}
                    </span>
                  </div>

                  <h4 className="mt-2.5 flex items-start justify-between gap-2 text-sm font-bold text-white transition group-hover:text-[#f2bf43]">
                    <span>{ref.titlePt}</span>
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#94a3b8] group-hover:text-[#f2bf43]" />
                  </h4>

                  <p className="mt-1 text-xs leading-relaxed text-[#a9a9b8]">
                    {ref.summaryPt}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2.5 text-[11px]">
                  <span className="font-semibold text-[#e2e2ea]">
                    Criador/Fonte: {ref.creator}
                  </span>
                  <span className="text-[#94a3b8]">
                    {ref.category} • {ref.durationOrFormat}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
