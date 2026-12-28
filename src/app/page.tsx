import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogoMark } from "@/components/layout/brand-logo";
import {
  Poe2CrownCrestIcon,
  Poe2GrimoireIcon,
  Poe2RelicGemIcon,
  Poe2ShieldCrestIcon,
} from "@/components/poe2/poe2-icons";
import {
  BEGINNER_GUIDES,
  POE_CLASSES,
  TOP_CHARACTERS,
} from "@/data/poe2-catalog";
import { getAllBuilds, getCurrentPatch } from "@/lib/builds-repository";
import { fetchPoe2CurrencyExchange } from "@/lib/poe2-api";
import { BuildCard } from "@/components/poe2/build-card";
import { EconomyTicker } from "@/components/poe2/economy-ticker";
import { GameAssetImage } from "@/components/poe2/game-asset-image";
import {
  getAscendancyPortraitUrls,
  getClassPortraitUrls,
} from "@/lib/poe2-assets";
import { TIER_STYLES, formatDatePtBr } from "@/lib/utils";

export default async function HomePage() {
  const [builds, patch, economy] = await Promise.all([
    getAllBuilds(),
    Promise.resolve(getCurrentPatch()),
    fetchPoe2CurrencyExchange(),
  ]);

  const featuredBuilds = builds.slice(0, 5);

  return (
    <div className="min-w-0 max-w-full space-y-10 overflow-x-clip">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#f2bf43]/25 bg-gradient-to-br from-[#232333] via-[#1c1c2e] to-[#12121f] p-5 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#fc7c00]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#f2bf43]/10 blur-3xl"
        />

        <div className="relative flex min-w-0 items-center justify-between gap-8">
          <div className="min-w-0 max-w-3xl flex-1 space-y-4">
            <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-[#f2bf43]/35 bg-[#12121f]/70 px-3 py-1 text-xs font-semibold text-[#f2bf43] shadow-inner shadow-[#fc7c00]/10">
              <BrandLogoMark className="h-4 w-4 shrink-0" />
              <span className="break-words">
                Patch {patch.code} — {patch.name}
              </span>
            </div>

            <h1 className="break-words font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Builds, Árvores de Passivas e Guias de{" "}
              <span className="text-[#f2bf43]">Path of Exile 2</span>
            </h1>

            <p className="text-sm leading-relaxed text-[#ceced6] sm:text-base">
              Guias completos em <strong>Português (pt-BR)</strong> com os{" "}
              <strong>nomes oficiais em inglês lado a lado</strong> para copiar
              e buscar direto no Trade. Explore League Starters, setups de
              Endgame, gemas de Espírito e árvore interativa.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/builds"
                className="inline-flex items-center gap-2 rounded-xl bg-[#f2bf43] px-5 py-3 text-sm font-bold text-[#12121f] shadow-lg shadow-[#f2bf43]/20 transition hover:bg-[#f5cb62]"
              >
                Explorar Builds
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/starter-builds"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#232333] px-5 py-3 text-sm font-semibold text-white transition hover:border-[#f2bf43]/50 hover:bg-[#363647]"
              >
                Builds Iniciantes {patch.code}
              </Link>
              <Link
                href="/tier-list"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#1b1b2b] px-5 py-3 text-sm font-semibold text-[#ceced6] transition hover:border-[#f2bf43]/40 hover:text-white"
              >
                <Poe2CrownCrestIcon className="h-4 w-4 shrink-0" />
                Ranking Atual
              </Link>
            </div>
          </div>

          {/* Emblema monumental decorativo no Hero (desktop) */}
          <div
            aria-hidden="true"
            className="relative hidden shrink-0 items-center justify-center lg:flex lg:h-52 lg:w-52"
          >
            <span className="animate-brand-aura pointer-events-none absolute inset-4 rounded-full bg-gradient-to-br from-[#f2bf43]/25 via-[#fc7c00]/20 to-[#e03e48]/15 blur-2xl" />
            <span className="animate-brand-orbit pointer-events-none absolute inset-1 rounded-full border border-dashed border-[#f2bf43]/25" />
            <span className="pointer-events-none absolute inset-5 rounded-full border border-[#f2bf43]/15 bg-[#12121f]/50" />
            <BrandLogoMark className="animate-brand-float relative h-32 w-32 drop-shadow-[0_10px_28px_rgba(252,124,0,0.32)]" />
          </div>
        </div>
      </section>

      {/* Economia PoE 2 — Currency Exchange */}
      <EconomyTicker economy={economy} />

      {/* Atalho por Classe */}
      <section aria-label="Filtrar por classe">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#a9a9b8]">
            Navegar por Classe ({POE_CLASSES.length} Classes • 27 Ascendências)
          </h2>
          <Link
            href="/builds"
            className="text-xs font-medium text-[#f2bf43] hover:underline"
          >
            Ver todas as classes →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {POE_CLASSES.map((c) => (
            <Link
              key={c.id}
              href={`/builds?classId=${c.id}`}
              className="group flex flex-col items-center rounded-xl border border-white/10 bg-[#232333] p-3 text-center transition hover:-translate-y-0.5 hover:border-[#f2bf43]/50 hover:bg-[#2d2d40]"
            >
              <div
                className="mb-2.5 h-[56px] w-[72px] overflow-hidden rounded-lg border-2 bg-[#141422] shadow-inner"
                style={{ borderColor: c.accentColor }}
              >
                <GameAssetImage
                  urls={getClassPortraitUrls(c.id)}
                  alt={c.namePt}
                  fallbackKind="character"
                  className="h-full w-full object-cover object-center transition duration-300 group-hover:scale-105"
                />
              </div>
              <span className="block font-sans text-xs font-bold text-white group-hover:text-[#f2bf43]">
                {c.namePt}
              </span>
              <span className="block font-mono text-[10px] text-[#a9a9b8]">
                {c.nameEn} • {c.ascendancies.length} asc.
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Grid de 3 Colunas (Arquitetura inspirada no Mobalytics PoE 2) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Coluna 1: Verified Builds + Featured Builds */}
        <div className="flex min-w-0 flex-col gap-4">
          <Link
            href="/builds"
            className="group flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[#f2bf43]/30 bg-gradient-to-r from-[#232333] to-[#2c2536] p-4 transition hover:border-[#f2bf43] sm:p-5"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-display text-base font-bold text-white group-hover:text-[#f2bf43]">
                <Poe2ShieldCrestIcon className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                Builds Verificadas
              </p>
              <p className="mt-1 text-xs text-[#a9a9b8]">
                Setups testados do Ato 1 ao T16 por criadores especialistas.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#f2bf43]" />
          </Link>

          <div className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#232333] p-4">
            <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-white">
              Builds em Destaque
            </h2>
            <div className="divide-y divide-white/5">
              {featuredBuilds.map((b) => (
                <Link
                  key={b.slug}
                  href={`/builds/${b.slug}`}
                  className="group flex min-w-0 items-start gap-2.5 py-2.5 first:pt-0 last:pb-0"
                >
                  <span
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${TIER_STYLES[b.tierRank]}`}
                  >
                    {b.tierRank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium text-white group-hover:text-[#f2bf43]">
                      {b.titlePt}
                    </p>
                    <p className="truncate text-[11px] text-[#a9a9b8]">
                      {b.mainSkillPt} ({b.mainSkillEn}) •{" "}
                      {formatDatePtBr(b.updatedAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Coluna 2: Guias PoE 2 */}
        <div className="flex min-w-0 flex-col gap-4">
          <Link
            href="/starter-builds"
            className="group flex min-w-0 items-center justify-between gap-3 rounded-xl border border-white/10 bg-gradient-to-r from-[#232333] to-[#232b3b] p-4 transition hover:border-[#38bdf8]/60 sm:p-5"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-display text-base font-bold text-white group-hover:text-[#38bdf8]">
                <Poe2GrimoireIcon className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                Guias & Progressão
              </p>
              <p className="mt-1 text-xs text-[#a9a9b8]">
                Campanha, Crafting, Economia de Trade e Atlas Endgame.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#38bdf8]" />
          </Link>

          <div className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#232333] p-4">
            <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-white">
              Guias Essenciais
            </h2>
            <div className="divide-y divide-white/5">
              {BEGINNER_GUIDES.map((g) => (
                <Link
                  key={g.slug}
                  href="/starter-builds"
                  className="group block min-w-0 py-2.5 first:pt-0 last:pb-0"
                >
                  <p className="line-clamp-1 text-sm font-medium text-white group-hover:text-[#f2bf43]">
                    {g.titlePt}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#a9a9b8]">
                    {g.category} • {g.readTime} • {formatDatePtBr(g.updatedAt)}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Coluna 3: Resumo 1.0 + Top Characters */}
        <div className="flex min-w-0 flex-col gap-4">
          <Link
            href="/tier-list"
            className="group flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[#fc7c00]/30 bg-gradient-to-r from-[#232333] to-[#322229] p-4 transition hover:border-[#fc7c00] sm:p-5"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-display text-base font-bold text-white group-hover:text-[#fc7c00]">
                <Poe2CrownCrestIcon className="h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                Meta {patch.code} & Ranking
              </p>
              <p className="mt-1 text-xs text-[#a9a9b8]">
                Rankings atualizados de Ascendências, Iniciantes e Chefes.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#fc7c00]" />
          </Link>

          <div className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#232333] p-4">
            <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-white">
              Top Personagens da Liga
            </h2>
            <div className="divide-y divide-white/5">
              {TOP_CHARACTERS.map((char, idx) => (
                <Link
                  key={char.name}
                  href={`/builds/${char.buildSlug}`}
                  className="group flex items-center justify-between gap-2.5 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="h-[35px] w-[45px] shrink-0 overflow-hidden rounded-md border border-white/15 bg-[#141422]">
                      <GameAssetImage
                        urls={getAscendancyPortraitUrls(
                          char.ascendancyEn.toLowerCase().replace(/\s+/g, "-")
                        )}
                        alt={char.ascendancyPt}
                        fallbackKind="character"
                        className="h-full w-full object-cover object-center"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white group-hover:text-[#f2bf43]">
                        <span className="mr-1.5 font-mono text-xs text-[#a9a9b8]">
                          #{idx + 1}
                        </span>
                        {char.name}
                      </p>
                      <p className="truncate text-[11px] text-[#a9a9b8]">
                        Nv. {char.level} {char.ascendancyPt} ({char.ascendancyEn})
                        • Por {char.creator}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#a9a9b8] group-hover:text-[#f2bf43]" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Cards de Builds Populares */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Builds Mais Populares do Patch {patch.code}
            </h2>
            <p className="text-xs text-[#a9a9b8]">
              Clique em qualquer build para abrir variantes, gemas, equipamentos
              com botão Trade EN e árvore interativa.
            </p>
          </div>
          <Link
            href="/builds"
            className="hidden items-center gap-1 text-sm font-semibold text-[#f2bf43] hover:underline sm:inline-flex"
          >
            Ver catálogo completo
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {builds.slice(0, 6).map((build) => (
            <BuildCard key={build.id} build={build} />
          ))}
        </div>

        <div className="pt-1 sm:hidden">
          <Link
            href="/builds"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-4 py-2.5 text-sm font-semibold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
          >
            Ver catálogo completo
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Banner Catálogo de Itens Únicos */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#af6025]/45 bg-gradient-to-r from-[#232333] via-[#2b2025] to-[#1b1b2b] p-6 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#d97736]">
            <Poe2RelicGemIcon className="h-5 w-5 shrink-0" />
            Catálogo Bilíngue (PT-BR + EN)
          </p>
          <h2 className="font-display text-xl font-bold text-white">
            Explore Itens Únicos e Gemas de Path of Exile 2
          </h2>
          <p className="text-sm text-[#ceced6]">
            Consulte atributos no estilo do jogo e copie o nome em inglês em 1
            clique para buscar no mercado oficial (Trade).
          </p>
        </div>
        <Link
          href="/database"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#fc7c00] px-5 py-3 text-sm font-bold text-[#12121f] transition hover:bg-[#ff942e]"
        >
          Abrir Catálogo
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
