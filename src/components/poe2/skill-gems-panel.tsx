"use client";

import { useState } from "react";
import { Check, Copy, Sparkles } from "lucide-react";
import type { SkillGemLink, SkillGroupSetup } from "@/data/sample-builds";
import { getItemIconUrls } from "@/lib/poe2-assets";
import { useOfficialIconMapReady } from "@/lib/use-icon-map";
import { GameAssetImage } from "./game-asset-image";

const ATTR_STYLES: Record<
  SkillGemLink["attribute"],
  { dot: string; badge: string; border: string }
> = {
  STR: {
    dot: "bg-[#ef4444]",
    badge: "text-[#fca5a5] bg-[#ef4444]/15 border-[#ef4444]/40",
    border: "border-[#ef4444]/35",
  },
  DEX: {
    dot: "bg-[#22c55e]",
    badge: "text-[#86efac] bg-[#22c55e]/15 border-[#22c55e]/40",
    border: "border-[#22c55e]/35",
  },
  INT: {
    dot: "bg-[#3b82f6]",
    badge: "text-[#93c5fd] bg-[#3b82f6]/15 border-[#3b82f6]/40",
    border: "border-[#3b82f6]/35",
  },
  SPIRIT: {
    dot: "bg-[#f2bf43]",
    badge: "text-[#fde047] bg-[#f2bf43]/15 border-[#f2bf43]/45",
    border: "border-[#f2bf43]/40",
  },
};

export function SkillGemsPanel({
  setups,
  spiritTotal,
}: {
  setups: SkillGroupSetup[];
  spiritTotal: number;
}) {
  useOfficialIconMapReady();
  const [copiedGem, setCopiedGem] = useState<string | null>(null);

  const spiritUsed = setups.reduce(
    (acc, g) => acc + (g.activeGem.spiritCost ?? 0),
    0
  );
  const spiritPercent = Math.min(100, Math.round((spiritUsed / spiritTotal) * 100));

  const copyGemEn = async (nameEn: string) => {
    try {
      await navigator.clipboard.writeText(nameEn);
      setCopiedGem(nameEn);
      setTimeout(() => setCopiedGem(null), 1500);
    } catch {
      // ignorar
    }
  };

  return (
    <div className="space-y-4">
      {/* Barra de Espírito (Spirit Reservation) */}
      <div className="rounded-xl border border-[#f2bf43]/30 bg-[#1b1b2b] p-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Sparkles className="h-4 w-4 text-[#f2bf43]" />
            Reserva de Espírito (Spirit)
          </span>
          <span className="font-mono font-bold text-[#f2bf43]">
            {spiritUsed} / {spiritTotal} Spirit ({spiritPercent}%)
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#12121f]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#f2bf43] to-[#fc7c00] transition-all"
            style={{ width: `${spiritPercent}%` }}
          />
        </div>
      </div>

      {/* Grupos de Gemas */}
      <div className="grid gap-4 lg:grid-cols-2">
        {setups.map((group) => {
          const activeStyle = ATTR_STYLES[group.activeGem.attribute];
          return (
            <div
              key={group.id}
              className="rounded-xl border border-white/10 bg-[#232333] p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#a9a9b8]">
                  {group.rolePt}
                </span>
                {group.activeGem.spiritCost && (
                  <span className="rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#f2bf43]">
                    {group.activeGem.spiritCost} Spirit
                  </span>
                )}
              </div>

              {/* Gema Ativa */}
              <div
                className={`mb-3 flex items-center justify-between gap-2 rounded-lg border ${activeStyle.border} bg-[#1b1b2b] p-3`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#12121f] p-1">
                    <GameAssetImage
                      urls={getItemIconUrls({
                        nameEn: group.activeGem.nameEn,
                        rarity: "gem",
                        attribute: group.activeGem.attribute,
                      })}
                      alt={group.activeGem.nameEn}
                      fallbackKind="gem"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">
                      {group.activeGem.namePt}
                    </p>
                    <p className="font-mono text-[11px] text-[#a9a9b8]">
                      {group.activeGem.nameEn}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyGemEn(group.activeGem.nameEn)}
                  className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#232333] px-2 py-1 text-[11px] text-[#ceced6] hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
                >
                  {copiedGem === group.activeGem.nameEn ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  EN
                </button>
              </div>

              {/* Gemas de Suporte */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#a9a9b8]">
                  Gemas de Suporte ({group.supports.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {group.supports.map((sup) => {
                    const sStyle = ATTR_STYLES[sup.attribute];
                    return (
                      <button
                        key={sup.nameEn}
                        type="button"
                        onClick={() => copyGemEn(sup.nameEn)}
                        title={`Clique para copiar "${sup.nameEn}"`}
                        className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition hover:brightness-125 ${sStyle.badge}`}
                      >
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${sStyle.dot}`}
                        />
                        <span>
                          <strong className="font-semibold">{sup.namePt}</strong>{" "}
                          <span className="font-mono text-[10px] opacity-80">
                            ({sup.nameEn})
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
