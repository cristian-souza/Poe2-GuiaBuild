"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Filter, RotateCcw, Search, Sparkles, X } from "lucide-react";
import { PATCHES, POE_CLASSES } from "@/data/poe2-catalog";
import type { BuildsCatalogFacets } from "@/lib/builds-repository";

const BUILD_TYPE_TABS = [
  { id: "", label: "Todas" },
  { id: "starter", label: "League Starter" },
  { id: "endgame", label: "Endgame" },
  { id: "speed-leveling", label: "Leveling Rápido" },
];

const TIER_OPTIONS = ["S", "A", "B", "C"] as const;

const BUDGET_LABELS_SHORT: Record<string, string> = {
  "ssf-zero": "SSF / Zero",
  barato: "Barato",
  medio: "Médio",
  alto: "Alto / Min-Max",
};

const BUILD_TYPE_SHORT: Record<string, string> = {
  starter: "League Starter",
  endgame: "Endgame",
  "speed-leveling": "Leveling Rápido",
};

export function BuildsFilterBar({
  basePath = "/builds",
  lockedBuildType,
  defaultSort = "popular",
  facets,
}: {
  basePath?: string;
  lockedBuildType?: string;
  defaultSort?: "popular" | "tier" | "recent";
  facets?: BuildsCatalogFacets;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [queryInput, setQueryInput] = useState(searchParams.get("q") ?? "");

  useEffect(() => {
    setQueryInput(searchParams.get("q") ?? "");
  }, [searchParams]);

  const selectedClassId = searchParams.get("classId") ?? "";
  const selectedAscId = searchParams.get("ascendancyId") ?? "";
  const selectedType = lockedBuildType ?? searchParams.get("buildType") ?? "";
  const selectedBudget = searchParams.get("budgetTier") ?? "";
  const selectedTier = searchParams.get("tier") ?? "";
  const selectedDifficulty = searchParams.get("difficulty") ?? "";
  const selectedPatch = searchParams.get("patch") ?? "";
  const selectedTag = searchParams.get("tag") ?? "";
  const selectedSort = searchParams.get("sort") ?? defaultSort;

  const activeClass = POE_CLASSES.find((c) => c.id === selectedClassId);
  const activeAsc = activeClass?.ascendancies.find(
    (a) => a.id === selectedAscId
  );

  const updateParam = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v) params.delete(k);
      else params.set(k, v);
    }
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `${basePath}?${qs}` : basePath);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam({ q: queryInput.trim() || null });
  };

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> =
    [];
  if (searchParams.get("q")) {
    activeChips.push({
      key: "q",
      label: `Busca: "${searchParams.get("q")}"`,
      onRemove: () => {
        setQueryInput("");
        updateParam({ q: null });
      },
    });
  }
  if (activeClass) {
    activeChips.push({
      key: "class",
      label: `Classe: ${activeClass.namePt}`,
      onRemove: () => updateParam({ classId: null, ascendancyId: null }),
    });
  }
  if (activeAsc) {
    activeChips.push({
      key: "asc",
      label: `Ascendência: ${activeAsc.namePt}`,
      onRemove: () => updateParam({ ascendancyId: null }),
    });
  }
  if (!lockedBuildType && selectedType) {
    activeChips.push({
      key: "type",
      label: BUILD_TYPE_SHORT[selectedType] ?? selectedType,
      onRemove: () => updateParam({ buildType: null }),
    });
  }
  if (selectedTier) {
    activeChips.push({
      key: "tier",
      label: `Tier ${selectedTier}`,
      onRemove: () => updateParam({ tier: null }),
    });
  }
  if (selectedBudget) {
    activeChips.push({
      key: "budget",
      label: `Orçamento: ${BUDGET_LABELS_SHORT[selectedBudget] ?? selectedBudget}`,
      onRemove: () => updateParam({ budgetTier: null }),
    });
  }
  if (selectedDifficulty) {
    activeChips.push({
      key: "difficulty",
      label: `Dificuldade: ${selectedDifficulty}`,
      onRemove: () => updateParam({ difficulty: null }),
    });
  }
  if (selectedPatch) {
    activeChips.push({
      key: "patch",
      label: `Patch ${selectedPatch}`,
      onRemove: () => updateParam({ patch: null }),
    });
  }
  if (selectedTag) {
    activeChips.push({
      key: "tag",
      label: `#${selectedTag}`,
      onRemove: () => updateParam({ tag: null }),
    });
  }

  const hasFilters = activeChips.length > 0;

  const selectClass =
    "w-full min-w-0 cursor-pointer rounded-lg border border-white/10 bg-[#171726] px-2.5 py-2 text-xs text-white transition hover:border-white/25 focus:border-[#f2bf43]/60 focus:outline-none";

  return (
    <section
      aria-label="Filtros de builds"
      className="space-y-4 rounded-2xl border border-white/10 bg-[#1d1d2d] p-4 shadow-xl sm:p-5"
    >
      {/* Barra Visual de Classes com Avatares Locais Oficiais + Contadores Reais */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
            <Sparkles className="h-3.5 w-3.5 text-[#f2bf43]" />
            Filtrar por Classe e Ascendência
          </span>
          {selectedClassId && (
            <button
              type="button"
              onClick={() =>
                updateParam({ classId: null, ascendancyId: null })
              }
              className="cursor-pointer text-[11px] font-medium text-[#f2bf43] hover:underline"
            >
              Mostrar todas as classes
            </button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => updateParam({ classId: null, ascendancyId: null })}
            className={`flex shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-3 py-2 text-[11px] font-semibold transition ${
              !selectedClassId
                ? "border-[#f2bf43] bg-[#f2bf43]/15 text-[#f2bf43] shadow-[0_0_16px_rgba(242,191,67,0.18)]"
                : "border-white/10 bg-[#151523] text-[#ceced6] hover:border-white/25 hover:text-white"
            }`}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#1f1f30] font-display text-xs font-extrabold">
              {facets ? facets.totalPublished : "ALL"}
            </span>
            <span>Todas</span>
          </button>

          {POE_CLASSES.map((c) => {
            const active = selectedClassId === c.id;
            const count = facets?.classCounts[c.id];
            const isEmpty = typeof count === "number" && count === 0;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() =>
                  updateParam({
                    classId: active ? null : c.id,
                    ascendancyId: null,
                  })
                }
                className={`group relative flex shrink-0 cursor-pointer flex-col items-center gap-1 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition ${
                  active
                    ? "border-[#f2bf43] bg-[#f2bf43]/15 text-[#f2bf43] shadow-[0_0_16px_rgba(242,191,67,0.18)]"
                    : isEmpty
                      ? "border-white/5 bg-[#151523]/60 text-[#8c8c9e] opacity-70 hover:border-white/20 hover:opacity-100"
                      : "border-white/10 bg-[#151523] text-[#ceced6] hover:border-white/25 hover:text-white"
                }`}
              >
                <div className="relative">
                  <img
                    src={`/avatars/classes/${c.id}.webp`}
                    alt={c.namePt}
                    className={`h-10 w-10 rounded-full object-cover ring-2 transition duration-200 group-hover:scale-105 ${
                      active ? "ring-[#f2bf43]" : "ring-white/10"
                    }`}
                  />
                  {typeof count === "number" && (
                    <span
                      className={`absolute -right-1 -bottom-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[9px] font-bold ${
                        active
                          ? "bg-[#f2bf43] text-[#12121f]"
                          : count > 0
                            ? "bg-[#2a2a3e] text-[#e2e2ea] ring-1 ring-white/15"
                            : "bg-[#1b1b2b] text-[#7a7a8c]"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </div>
                <span className="whitespace-nowrap">{c.namePt}</span>
              </button>
            );
          })}
        </div>

        {/* Sub-barra de Ascendências quando uma classe está selecionada */}
        {activeClass && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#f2bf43]/25 bg-[#151523] p-2.5">
            <span className="px-1 text-[10px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
              Ascendências ({activeClass.namePt}):
            </span>
            {activeClass.ascendancies.map((asc) => {
              const ascActive = selectedAscId === asc.id;
              const ascCount = facets?.ascendancyCounts[asc.id];
              const isEmpty = typeof ascCount === "number" && ascCount === 0;
              return (
                <button
                  key={asc.id}
                  type="button"
                  onClick={() =>
                    updateParam({
                      ascendancyId: ascActive ? null : asc.id,
                    })
                  }
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    ascActive
                      ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                      : isEmpty
                        ? "border-white/5 bg-[#1e1e30]/60 text-[#8c8c9e] hover:border-white/20 hover:text-white"
                        : "border-white/10 bg-[#1e1e30] text-[#ceced6] hover:border-white/25 hover:text-white"
                  }`}
                >
                  <img
                    src={`/avatars/ascendancies/${asc.id}.webp`}
                    alt={asc.namePt}
                    className="h-6 w-6 rounded-full object-cover ring-1 ring-black/40"
                  />
                  <span>{asc.namePt}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      ascActive ? "text-[#12121f]/75" : "text-[#a9a9b8]"
                    }`}
                  >
                    {asc.nameEn}
                  </span>
                  {typeof ascCount === "number" && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold ${
                        ascActive
                          ? "bg-[#12121f]/20 text-[#12121f]"
                          : "bg-white/10 text-[#ceced6]"
                      }`}
                    >
                      {ascCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Linha 2: Abas de Tipo + Busca */}
      <div className="flex flex-col gap-3 border-t border-white/5 pt-3.5 lg:flex-row lg:items-center">
        {!lockedBuildType && (
          <div className="inline-flex shrink-0 flex-wrap gap-1 rounded-xl border border-white/10 bg-[#141422] p-1">
            {BUILD_TYPE_TABS.map((tab) => {
              const active = selectedType === tab.id;
              return (
                <button
                  key={tab.id || "all"}
                  type="button"
                  onClick={() => updateParam({ buildType: tab.id || null })}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#f2bf43] text-[#12121f]"
                      : "text-[#ceced6] hover:bg-[#232333] hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#a9a9b8]" />
          <input
            type="search"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Buscar habilidade, classe, criador (Fubgun, Goratha, Ruetoo) ou site..."
            className="w-full rounded-lg border border-white/10 bg-[#151523] py-2 pr-20 pl-9 text-sm text-white placeholder-[#a9a9b8] focus:border-[#f2bf43]/60 focus:outline-none"
          />
          <button
            type="submit"
            className="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer rounded-md bg-[#363647] px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-[#f2bf43] hover:text-[#12121f]"
          >
            Buscar
          </button>
        </form>
      </div>

      {/* Linha 3: Tier + Orçamento + Dificuldade + Patch + Ordenação */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#a9a9b8]">Tier:</span>
          {TIER_OPTIONS.map((t) => {
            const active = selectedTier === t;
            const count = facets?.tierCounts[t];
            return (
              <button
                key={t}
                type="button"
                onClick={() => updateParam({ tier: active ? null : t })}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 font-display text-xs font-extrabold transition ${
                  active
                    ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                    : "border-white/10 bg-[#151523] text-[#ceced6] hover:border-white/25 hover:text-white"
                }`}
              >
                <span>{t}</span>
                {typeof count === "number" && (
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      active ? "text-[#12121f]/75" : "text-[#8c8c9e]"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[520px]">
          <select
            aria-label="Filtrar por Orçamento"
            value={selectedBudget}
            onChange={(e) =>
              updateParam({ budgetTier: e.target.value || null })
            }
            className={selectClass}
          >
            <option value="">Orçamento</option>
            <option value="ssf-zero">SSF / Zero</option>
            <option value="barato">Barato</option>
            <option value="medio">Médio</option>
            <option value="alto">Alto / Min-Max</option>
          </select>

          <select
            aria-label="Filtrar por Dificuldade"
            value={selectedDifficulty}
            onChange={(e) =>
              updateParam({ difficulty: e.target.value || null })
            }
            className={selectClass}
          >
            <option value="">Dificuldade</option>
            <option value="Iniciante">Iniciante</option>
            <option value="Moderada">Moderada</option>
            <option value="Avançada">Avançada</option>
          </select>

          <select
            aria-label="Filtrar por Patch"
            value={selectedPatch}
            onChange={(e) => updateParam({ patch: e.target.value || null })}
            className={selectClass}
          >
            <option value="">Patch</option>
            {PATCHES.map((p) => (
              <option key={p.code} value={p.code}>
                Patch {p.code}
              </option>
            ))}
          </select>

          <select
            aria-label="Ordenar builds"
            value={selectedSort}
            onChange={(e) => updateParam({ sort: e.target.value })}
            className="w-full min-w-0 cursor-pointer rounded-lg border border-[#f2bf43]/30 bg-[#171726] px-2.5 py-2 text-xs font-semibold text-[#f2bf43] focus:border-[#f2bf43] focus:outline-none"
          >
            <option value="popular">Populares</option>
            <option value="tier">Tier (S → C)</option>
            <option value="recent">Recentes</option>
          </select>
        </div>
      </div>

      {/* Linha 4: Tags rápidas + Chips de Filtros Ativos */}
      <div className="space-y-2.5 border-t border-white/5 pt-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[#a9a9b8]">
              <Filter className="h-3.5 w-3.5" />
              Tags:
            </span>
            {[
              { value: "League Starter", label: "League Starter" },
              { value: "Bossing", label: "Chefes (Bossing)" },
              { value: "Mapping", label: "Mapas (Clear)" },
              { value: "1 Botão", label: "1 Botão" },
              { value: "Crítico", label: "Crítico" },
              { value: "SSF", label: "SSF" },
              { value: "Hardcore", label: "Hardcore" },
            ].map(({ value: tag, label }) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => updateParam({ tag: active ? null : tag })}
                  className={`cursor-pointer rounded-md border px-2.5 py-0.5 text-[11px] font-medium transition ${
                    active
                      ? "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                      : "border-white/10 bg-[#151523] text-[#ceced6] hover:border-white/25 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {hasFilters && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setQueryInput("");
                router.push(basePath);
              }}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#f87171] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpar filtros ({activeChips.length})
            </button>
          )}
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#f2bf43]/35 bg-[#f2bf43]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#f2bf43] transition hover:bg-[#f2bf43]/20"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
