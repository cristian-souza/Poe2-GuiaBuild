"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Castle,
  Compass,
  Crown,
  ExternalLink,
  Flame,
  Map as MapIcon,
  Search,
  Shield,
  Sparkles,
  Swords,
} from "lucide-react";
import {
  ATLAS_REAL_MAPS,
  CAMPAIGN_ACTS_MAPS,
  RELIABLE_ATLAS_SOURCES,
  SEVIRA_BOSS_INFO,
  STORY_CASTLES,
  type AtlasMapEntry,
} from "@/data/poe2-castles-guide";

type GuideTab = "story-castles" | "atlas-maps" | "acts-maps" | "faction-war";

const TIER_BADGE: Record<AtlasMapEntry["layoutTier"], string> = {
  S: "border-[#f2bf43]/50 bg-[#f2bf43]/15 text-[#f2bf43]",
  A: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
  Pinnacle: "border-rose-400/45 bg-rose-500/15 text-rose-200",
};

export function CastlesAtlasGuide() {
  const [activeTab, setActiveTab] = useState<GuideTab>("story-castles");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [mapSearch, setMapSearch] = useState("");

  const filteredMaps = useMemo(() => {
    const q = mapSearch.trim().toLowerCase();
    return ATLAS_REAL_MAPS.filter((m) => {
      if (categoryFilter !== "ALL" && m.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${m.namePt} ${m.nameEn} ${m.biomePt} ${m.bossOrObjectivePt} ${m.rewardsPt}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, mapSearch]);

  return (
    <section
      aria-label="Guia Real de Castelos, Mapas do Atlas e Chefes"
      className="space-y-4 rounded-2xl border border-white/10 bg-gradient-to-br from-[#212134] via-[#1b1b2d] to-[#151524] p-4 shadow-xl sm:p-5"
    >
      {/* Cabeçalho + Abas */}
      <div className="flex flex-col gap-3 border-b border-white/10 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-white sm:text-lg">
            <MapIcon className="h-5 w-5 text-[#f2bf43]" />
            Guia Oficial de Castelos, Cidadelas & Mapas do Atlas (1.0.1)
          </h2>
          <p className="mt-0.5 text-xs text-[#a9a9b8]">
            Informações reais de progressão da liga{" "}
            <strong className="text-[#e2e2ea]">Conquerors of Wraeclast</strong>,
            layouts de mapas mais farmados, chefes Pinnacle e fontes oficiais.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Seções do guia de castelos e mapas"
          className="inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#12121f] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "story-castles"}
            onClick={() => setActiveTab("story-castles")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "story-castles"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <Castle className="h-3.5 w-3.5" />
            3 Castelos & Chefe Sevira
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "atlas-maps"}
            onClick={() => setActiveTab("atlas-maps")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "atlas-maps"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Endgame & Atlas ({ATLAS_REAL_MAPS.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "acts-maps"}
            onClick={() => setActiveTab("acts-maps")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "acts-maps"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            Mapas dos Atos ({CAMPAIGN_ACTS_MAPS.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "faction-war"}
            onClick={() => setActiveTab("faction-war")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === "faction-war"
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            Guerra de Facções & Fontes
          </button>
        </div>
      </div>

      {/* ABA 1: 3 CASTELOS DA LIGA + CHEFE SEVIRA */}
      {activeTab === "story-castles" && (
        <div className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-3">
            {STORY_CASTLES.map((castle) => (
              <div
                key={castle.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#151523] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${castle.accentClass}`}
                    >
                      {castle.signetRewardPt}
                    </span>
                    <span className="font-mono text-[10px] text-[#94a3b8]">
                      {castle.nameEn}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={castle.iconPath}
                      alt={castle.warlordPt}
                      className="h-11 w-11 shrink-0 rounded-xl border border-white/15 bg-[#0e0e19] object-contain p-1"
                    />
                    <div>
                      <h3 className="font-display text-base font-extrabold text-white">
                        {castle.namePt}
                      </h3>
                      <p className="text-xs font-semibold text-[#f2bf43]">
                        Chefe: {castle.warlordPt}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#ceced6]">
                    {castle.mechanicsPt}
                  </p>
                </div>

                <p className="mt-3 rounded-lg border border-white/5 bg-[#1d1d2f] px-3 py-2 text-[11px] text-[#fde68a]">
                  <strong>Dica:</strong> {castle.tipsPt}
                </p>
              </div>
            ))}
          </div>

          {/* Card Chefe Pinnacle da Liga: Sevira */}
          <div className="rounded-xl border border-rose-500/30 bg-gradient-to-br from-[#291722] via-[#1c1522] to-[#151523] p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={SEVIRA_BOSS_INFO.iconPath}
                alt={SEVIRA_BOSS_INFO.namePt}
                className="h-20 w-20 shrink-0 rounded-2xl border-2 border-rose-400/60 object-cover shadow-lg shadow-rose-950/60"
              />
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-400/40 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                  <Crown className="h-3.5 w-3.5" />
                  Chefe Pinnacle da Liga • Área Nv. {SEVIRA_BOSS_INFO.areaLevel}
                </span>
                <h3 className="mt-1.5 font-display text-lg font-extrabold text-white">
                  {SEVIRA_BOSS_INFO.namePt}{" "}
                  <span className="font-mono text-xs font-normal text-[#a9a9b8]">
                    ({SEVIRA_BOSS_INFO.nameEn})
                  </span>
                </h3>
                <p className="mt-0.5 text-xs text-[#ceced6]">
                  Local: <strong>{SEVIRA_BOSS_INFO.arenaPt}</strong> —{" "}
                  {SEVIRA_BOSS_INFO.entryRequirementPt}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>{SEVIRA_BOSS_INFO.criticalWarningPt}</span>
            </div>

            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {SEVIRA_BOSS_INFO.phases.map((p) => (
                <div
                  key={p.phase}
                  className="rounded-lg border border-white/10 bg-[#141422]/90 p-3 text-xs"
                >
                  <p className="font-bold text-[#f2bf43]">{p.phase}</p>
                  <p className="mt-1 leading-relaxed text-[#ceced6]">
                    {p.descPt}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-lg border border-white/10 bg-[#141422]/75 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Principais Recompensas
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-[#d7e5e0]">
                {SEVIRA_BOSS_INFO.notableRewardsPt.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: MAPAS REAIS DO ATLAS & CIDADELAS */}
      {activeTab === "atlas-maps" && (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-xl border border-white/10">
            <img
              src="/images/maps/endgame-atlas-banner.webp"
              alt="Atlas do Fim de Jogo de Path of Exile 2"
              className="h-44 w-full object-cover sm:h-52"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#12121f] via-[#12121f]/55 to-transparent" />
            <div className="absolute right-4 bottom-3 left-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <span className="rounded bg-[#f2bf43]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#f2bf43]">
                  ENDGAME ATLAS • WAYSTONES T1–T16
                </span>
                <h3 className="mt-1 font-display text-base font-extrabold text-white sm:text-lg">
                  Mapas Reais do Atlas, Torres Precursoras & Cidadelas
                </h3>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  "ALL",
                  "Farm / Layout",
                  "Cidadela",
                  "Castelo da Liga",
                  "Especial / Pinnacle",
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    categoryFilter === cat
                      ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                      : "border-white/10 bg-[#151523] text-[#ceced6] hover:border-white/25 hover:text-white"
                  }`}
                >
                  {cat === "ALL" ? "Todos os Mapas" : cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="search"
                value={mapSearch}
                onChange={(e) => setMapSearch(e.target.value)}
                placeholder="Buscar mapa, bioma ou chefe..."
                className="w-full rounded-lg border border-white/10 bg-[#151523] py-1.5 pr-3 pl-8 text-xs text-white placeholder-[#94a3b8] focus:border-[#f2bf43]/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {filteredMaps.map((m) => (
              <div
                key={m.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#151523] p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 font-display text-[10px] font-black ${TIER_BADGE[m.layoutTier]}`}
                      >
                        {m.layoutTier === "Pinnacle"
                          ? "PINNACLE"
                          : `TIER ${m.layoutTier}`}
                      </span>
                      <span className="rounded-md border border-white/10 bg-[#232336] px-2 py-0.5 text-[10px] font-semibold text-[#ceced6]">
                        {m.category}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#f2bf43]">
                      {m.minWaystone}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    {m.bossIconPath && (
                      <img
                        src={m.bossIconPath}
                        alt={m.bossOrObjectivePt}
                        className="h-12 w-12 shrink-0 rounded-xl border border-[#f2bf43]/40 object-cover shadow"
                      />
                    )}
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white">
                        {m.namePt}{" "}
                        <span className="font-mono text-xs font-normal text-[#94a3b8]">
                          ({m.nameEn})
                        </span>
                      </h3>
                      <p className="text-[11px] text-[#a9a9b8]">
                        Bioma: {m.biomePt} • {m.bossOrObjectivePt}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#d4d4df]">
                    {m.layoutNotesPt}
                  </p>
                </div>

                <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-1.5 text-[11px] font-medium text-emerald-200">
                  <strong>Recompensas:</strong> {m.rewardsPt}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 3: MAPAS DOS ATOS (CAMPANHA) */}
      {activeTab === "acts-maps" && (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-xl border border-white/10">
            <img
              src="/images/maps/acts-campaign-banner.webp"
              alt="Mapa da Campanha dos Atos de Wraeclast"
              className="h-44 w-full object-cover sm:h-52"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#12121f] via-[#12121f]/55 to-transparent" />
            <div className="absolute right-4 bottom-3 left-4">
              <span className="rounded bg-[#f2bf43]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#f2bf43]">
                CAMPANHA DE WRAECLAST • ATOS 1–6
              </span>
              <h3 className="mt-1 font-display text-base font-extrabold text-white sm:text-lg">
                Mapas dos Atos, Chefes & Recompensas Permanentes
              </h3>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            {CAMPAIGN_ACTS_MAPS.map((act) => (
              <div
                key={act.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#151523] p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2 py-0.5 font-display text-xs font-extrabold text-[#f2bf43]">
                      {act.actNumber}
                    </span>
                    <span className="font-mono text-[11px] text-[#a9a9b8]">
                      {act.levelRange} • {act.townPt}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-3">
                    <img
                      src={act.bossIconPath}
                      alt={act.finalBossPt}
                      className="h-14 w-14 shrink-0 rounded-xl border border-[#f2bf43]/45 bg-[#0e0e19] object-cover shadow"
                    />
                    <div className="min-w-0">
                      <h4 className="font-display text-base font-bold text-white">
                        {act.titlePt}
                      </h4>
                      <p className="text-xs text-[#a9a9b8]">
                        Região: {act.regionPt} • Chefe:{" "}
                        <strong className="text-[#fde68a]">
                          {act.finalBossPt}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {/* Zonas Principais */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {act.keyZonesPt.map((zone) => (
                      <span
                        key={zone}
                        className="rounded-md border border-white/10 bg-[#212134] px-2 py-0.5 text-[10px] font-medium text-[#d4d4df]"
                      >
                        {zone}
                      </span>
                    ))}
                  </div>

                  {/* Recompensas Permanentes com Ícones Oficiais do Jogo */}
                  <div className="mt-3 space-y-1.5 rounded-lg border border-white/5 bg-[#1b1b2d] p-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Recompensas Permanentes Obrigatórias
                    </span>
                    {act.permanentRewards.map((rew) => (
                      <div
                        key={rew.labelPt}
                        className="flex items-center gap-2 text-xs text-[#e2e2ea]"
                      >
                        <img
                          src={rew.iconPath}
                          alt={rew.labelPt}
                          className="h-6 w-6 shrink-0 rounded-md border border-white/10 bg-[#0e0e19] object-contain p-0.5"
                        />
                        <span>{rew.labelPt}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="mt-3 text-[11px] text-[#a9a9b8]">
                  <strong className="text-[#f2bf43]">Dica:</strong> {act.tipPt}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 4: GUERRA DE FACÇÕES, EXÉRCITO & FONTES CONFIÁVEIS */}
      {activeTab === "faction-war" && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#151523] p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
                <Shield className="h-4 w-4" />
                Exército, Ouro & Suprimentos
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#ceced6]">
                Reivindique <strong>The Last Bastion</strong> perto do Ziggurat
                e alinhe-se a <strong>Maraketh, Karui ou Ezomyte</strong>. Colete
                Suprimentos nos mapas e gaste Ouro para recrutar tropas; o limite
                do exército escala com o Poder dos mapas adjacentes concluídos.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#151523] p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-300">
                <Flame className="h-4 w-4" />
                Nós Normais vs. Espadas Flamejantes
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#ceced6]">
                Nós comuns enfrentam forças de ~50% do poder do seu exército. Já
                os nós marcados com <strong>espadas flamejantes</strong> escalam
                para ~75% de força, mas garantem itens de progressão como{" "}
                <strong>Beckon Warlord</strong> para resetar os castelos.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#151523] p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Sparkles className="h-4 w-4" />
                Escalonamento Global (+1% Raridade)
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#ceced6]">
                Cada castelo controlado pela sua facção concede{" "}
                <strong>+1% de Raridade de Itens nos Mapas</strong>. Além disso,
                o poder de cada castelo oscila por hora:{" "}
                <strong>−1% por vizinho inimigo</strong>,{" "}
                <strong>+0,5% próprio</strong> e{" "}
                <strong>+0,05% por comandante extra</strong>.
              </p>
            </div>
          </div>

          {/* Mecânicas Especiais da Guerra: Nuke de Castelo & Lua de Sangue */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300">
                Nuke de Castelo (Arma de Corrupção)
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#d7d7e2]">
                Periodicamente, um castelo carrega uma arma especial de destruição.
                Quem controlar o castelo no momento em que ela fica pronta pode
                dispará-la contra outro castelo — corrompendo os mapas da região
                (monstros <strong>2× mais resistentes</strong>,{" "}
                <strong>+50% XP e itens</strong> e imunes à Lua de Sangue).
              </p>
            </div>

            <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-300">
                Lua de Sangue & Marca de Silas
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#d7d7e2]">
                Eventos de <strong>Lua de Sangue</strong> amplificam o risco e o
                retorno de mapas sob domínio de guerra, conectando-se à{" "}
                <strong>Marca de Silas</strong> e à progressão rumo ao Santuário
                Sanguar (Sevira).
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#151523] p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
              Fontes Confiáveis & Referências Oficiais
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {RELIABLE_ATLAS_SOURCES.map((src) => (
                <a
                  key={src.name}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start justify-between gap-2 rounded-lg border border-white/10 bg-[#1c1c2e] p-3 transition hover:border-[#f2bf43]/50"
                >
                  <div>
                    <p className="text-xs font-bold text-white group-hover:text-[#f2bf43]">
                      {src.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#a9a9b8]">
                      {src.desc}
                    </p>
                  </div>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#94a3b8] group-hover:text-[#f2bf43]" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
