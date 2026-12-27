import type { Metadata } from "next";
import { Suspense } from "react";
import { BuildsFilterBar } from "@/components/poe2/builds-filter-bar";
import { BuildCard } from "@/components/poe2/build-card";
import { BeginnerHubSection } from "@/components/poe2/beginner-hub-section";
import {
  getAllBuilds,
  getFilteredBuilds,
  type BuildFilterParams,
  type BuildsCatalogFacets,
} from "@/lib/builds-repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Iniciantes & League Starters — Path of Exile 2 (Patch 1.0.1)",
  description:
    "Guia para iniciantes de Path of Exile 2: dicas de build, dicas de jogo, como escolher a melhor rota na árvore de habilidades, tutoriais recentes do YouTube/Maxroll/Mobalytics e builds econômicas.",
};

export default async function StarterBuildsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const getStr = (v: string | string[] | undefined) =>
    typeof v === "string" ? v : undefined;

  const filters: BuildFilterParams = {
    q: getStr(params.q),
    classId: getStr(params.classId),
    ascendancyId: getStr(params.ascendancyId),
    buildType: "starter",
    budgetTier: getStr(params.budgetTier),
    tier: getStr(params.tier),
    difficulty: getStr(params.difficulty),
    patch: getStr(params.patch),
    tag: getStr(params.tag),
    sort: (getStr(params.sort) as BuildFilterParams["sort"]) ?? "recent",
  };

  const allBuilds = await getAllBuilds();
  const builds = await getFilteredBuilds(filters);

  // Facetas calculadas especificamente sobre builds iniciantes (League Starters)
  const starterOnly = allBuilds.filter((b) => b.buildType === "starter");
  const facets: BuildsCatalogFacets = {
    totalPublished: starterOnly.length,
    classCounts: {},
    ascendancyCounts: {},
    tierCounts: {},
  };
  for (const b of starterOnly) {
    facets.classCounts[b.classId] = (facets.classCounts[b.classId] ?? 0) + 1;
    facets.ascendancyCounts[b.ascendancyId] =
      (facets.ascendancyCounts[b.ascendancyId] ?? 0) + 1;
    facets.tierCounts[b.tierRank] = (facets.tierCounts[b.tierRank] ?? 0) + 1;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-block rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#f2bf43]">
            Início de Liga • Patch 1.0.1 • Conquerors of Wraeclast
          </span>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            Iniciantes & League Starters — Path of Exile 2
          </h1>
          <p className="max-w-3xl text-sm text-[#a9a9b8]">
            Dicas práticas de build e campanha, passo a passo para escolher a
            melhor rota na árvore de passivas, tutoriais recentes classificados
            e builds econômicas para evoluir do Ato 1 ao Endgame sem travar.
          </p>
        </div>

        <span className="rounded-lg border border-white/10 bg-[#1d1d2d] px-3 py-1.5 text-xs text-[#ceced6]">
          <strong className="text-[#f2bf43]">{builds.length}</strong>{" "}
          {builds.length === 1
            ? "build iniciante exibida"
            : "builds iniciantes exibidas"}
        </span>
      </div>

      {/* Central de Dicas, Rota de Habilidades e Tutoriais YouTube/Fontes */}
      <BeginnerHubSection />

      {/* Filtros + Catálogo de Builds Iniciantes (Mais recentes primeiro por padrão) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-white">
            Builds Recomendadas para Começar (League Starters)
          </h2>
          <span className="text-xs text-[#a9a9b8]">
            Ordenação padrão: <strong className="text-[#f2bf43]">Mais recentes primeiro</strong>
          </span>
        </div>

        <Suspense
          fallback={
            <div className="h-36 animate-pulse rounded-2xl bg-[#232333]" />
          }
        >
          <BuildsFilterBar
            basePath="/starter-builds"
            lockedBuildType="starter"
            defaultSort="recent"
            facets={facets}
          />
        </Suspense>

        {builds.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#232333] p-10 text-center">
            <p className="font-display text-base font-bold text-white">
              Nenhuma build iniciante encontrada com esses filtros
            </p>
            <p className="mt-1 text-xs text-[#a9a9b8]">
              Tente limpar ou alterar a classe, ascendência, tier ou orçamento
              selecionados.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {builds.map((build) => (
              <BuildCard key={build.id} build={build} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
