import type { Metadata } from "next";
import { getAllBuilds, getCurrentPatch } from "@/lib/builds-repository";
import { RankingHubClient } from "@/components/poe2/ranking-hub-client";
import { Poe2CrownCrestIcon } from "@/components/poe2/poe2-icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ranking de Builds, Ladder de Jogadores & Meta — Path of Exile 2 (Patch 1.0.1)",
  description:
    "Tier List atualizada das melhores builds de Path of Exile 2, Ladder dos Top jogadores Nv. 100 (Softcore e Hardcore) e Meta de Ascendências no Top 1.000.",
};

export default async function TierListPage() {
  const [builds, patch] = await Promise.all([
    getAllBuilds(),
    Promise.resolve(getCurrentPatch()),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#f2bf43]">
            <Poe2CrownCrestIcon className="h-4 w-4 shrink-0" />
            Patch {patch.code} — {patch.name}
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            Ranking, Ladder de Jogadores & Meta — PoE 2
          </h1>
          <p className="max-w-3xl text-sm text-[#a9a9b8]">
            Compare as builds mais fortes por objetivo, acompanhe o ranking dos
            jogadores Nv. 100 da liga <strong>Conquerors of Wraeclast</strong>{" "}
            (Softcore e Hardcore) e veja quais ascendências dominam o Top 1.000.
          </p>
        </div>
      </div>

      <RankingHubClient builds={builds} />
    </div>
  );
}
