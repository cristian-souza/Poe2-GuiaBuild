import type { Metadata } from "next";
import { Suspense } from "react";
import { BuildsFilterBar } from "@/components/poe2/builds-filter-bar";
import { BuildCard } from "@/components/poe2/build-card";
import {
  getBuildsCatalogWithFacets,
  type BuildFilterParams,
} from "@/lib/builds-repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Catálogo de Builds de Path of Exile 2",
  description:
    "Filtre builds de Path of Exile 2 por classe, ascendência, League Starter, Endgame, Tier, orçamento e patch. Todos os itens e skills em pt-BR com nome em inglês para Trade.",
};

export default async function BuildsPage({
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
    buildType: getStr(params.buildType),
    budgetTier: getStr(params.budgetTier),
    tier: getStr(params.tier),
    difficulty: getStr(params.difficulty),
    patch: getStr(params.patch),
    tag: getStr(params.tag),
    sort: (getStr(params.sort) as BuildFilterParams["sort"]) ?? "popular",
  };

  const { builds, facets } = await getBuildsCatalogWithFacets(filters);
  const isFiltered = builds.length !== facets.totalPublished;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#f2bf43]/30 bg-[#f2bf43]/10 px-3 py-0.5 font-mono text-[11px] font-semibold text-[#f2bf43]">
              Patch 1.0.1 • Conquerors of Wraeclast
            </span>
            <a
              href="https://pathofexile2.com/br/community/post/24312"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-medium text-[#a9a9b8] underline-offset-2 hover:text-[#f2bf43] hover:underline"
            >
              Ver notas oficiais 1.0.1 (BR) ↗
            </a>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            Guias de Builds — Path of Exile 2
          </h1>
          <p className="max-w-2xl text-sm text-[#a9a9b8]">
            Explore builds curadas e da comunidade por classe, ascendência,
            League Starter, Endgame, Tier e orçamento. Todos os itens, gemas e
            runas em PT-BR com crédito ao criador original e termos em inglês
            para Trade.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-lg border border-white/10 bg-[#1d1d2d] px-3 py-1.5 text-[#ceced6]">
            <strong className="text-[#f2bf43]">{builds.length}</strong>{" "}
            {isFiltered ? `de ${facets.totalPublished} ` : ""}
            {builds.length === 1 ? "guia exibido" : "guias exibidos"}
          </span>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="h-44 animate-pulse rounded-2xl bg-[#232333]" />
        }
      >
        <BuildsFilterBar basePath="/builds" facets={facets} />
      </Suspense>

      {builds.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#232333] p-10 text-center">
          <p className="font-display text-base font-bold text-white">
            Nenhuma build encontrada com esses filtros
          </p>
          <p className="mt-1 text-xs text-[#a9a9b8]">
            Tente remover alguns filtros ou buscar pelo nome da habilidade em
            português ou inglês.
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
  );
}
