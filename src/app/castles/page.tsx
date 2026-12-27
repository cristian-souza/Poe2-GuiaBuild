import type { Metadata } from "next";
import { fetchPoe2EndgameCastles } from "@/lib/poe2-api";
import { CastlesMapClient } from "@/components/poe2/castles-map-client";
import { CastlesAtlasGuide } from "@/components/poe2/castles-atlas-guide";
import { Poe2CastleCitadelIcon } from "@/components/poe2/poe2-icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Castelos & Mapas do Atlas — Conquerors of Wraeclast (Ao Vivo)",
  description:
    "Mapa ao vivo dos Castelos de Path of Exile 2 (API oficial GGG), guia dos 3 Castelos (Rathmire, Lazarin, Morukoa), Chefe Sevira, Cidadelas e layouts reais do Atlas.",
};

export default async function CastlesPage() {
  const snapshot = await fetchPoe2EndgameCastles("Conquerors of Wraeclast");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-2 rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2.5 py-0.5 text-xs font-semibold text-[#f2bf43]">
            <Poe2CastleCitadelIcon className="h-4 w-4 shrink-0" />
            API Pública Oficial GGG • {snapshot.league}
          </span>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            Castelos do Fim de Jogo & Mapas do Atlas
          </h1>
          <p className="max-w-3xl text-sm text-[#a9a9b8]">
            Acompanhe ao vivo o domínio das facções nos castelos de Wraeclast e
            consulte os mapas reais do Atlas, Cidadelas, os 3 Castelos da liga
            (Rathmire, Lazarin, Morukoa) e o guia do chefe Sevira.
          </p>
        </div>

        <span
          className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold ${
            snapshot.source === "ggg-live"
              ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
              : "border-white/15 bg-[#232333] text-[#a9a9b8]"
          }`}
        >
          {snapshot.source === "ggg-live"
            ? `GGG Ao Vivo • ${snapshot.totalCastles} castelos`
            : "Modo Offline"}
        </span>
      </div>

      {/* Mapa Interativo Ao Vivo (API Oficial GGG) */}
      <CastlesMapClient initialData={snapshot} />

      {/* Guia Completo de Castelos, Cidadelas, Mapas Reais do Atlas e Fontes */}
      <CastlesAtlasGuide />
    </div>
  );
}
