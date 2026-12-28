"use client";

import { useState } from "react";
import { BookOpen, Check, Copy, ExternalLink, RefreshCw, Sparkles } from "lucide-react";
import { RARITY_STYLES, type Rarity } from "@/lib/utils";
import { getItemIconUrls } from "@/lib/poe2-assets";
import { useOfficialIconMapReady } from "@/lib/use-icon-map";
import { GameAssetImage } from "./game-asset-image";

export interface ItemTooltipProps {
  namePt: string;
  nameEn: string;
  baseTypeEn?: string;
  rarity: Rarity;
  slot?: string;
  attribute?: string;
  tags?: string[];
  propertiesPt?: string[];
  requirementsPt?: string;
  implicitsPt?: string[];
  explicitsPt: string[];
  flavorPt?: string;
  runePt?: string;
  iconPath?: string;
  officialImageUrl?: string;
  compact?: boolean;
  showTradeLink?: boolean;
  patchCode?: string;
  patchStatus?: "new" | "changed";
  patchChangeNotePt?: string;
}

const RARITY_HEADER_GRADIENTS: Record<Rarity, string> = {
  unique:
    "from-[#3a1f0f] via-[#26140a] to-[#1a0e07] border-[#af6025]/70",
  rare: "from-[#332c12] via-[#221d0c] to-[#171409] border-[#c8a94e]/60",
  magic: "from-[#171f3b] via-[#11172b] to-[#0d1120] border-[#6680ff]/55",
  normal: "from-[#242430] via-[#1b1b26] to-[#14141d] border-[#a8a8b3]/40",
  gem: "from-[#0e2d2d] via-[#0a1f20] to-[#081618] border-[#1ba29b]/60",
};

const RARITY_DIVIDER: Record<Rarity, string> = {
  unique: "via-[#af6025]/60",
  rare: "via-[#c8a94e]/55",
  magic: "via-[#6680ff]/50",
  normal: "via-white/25",
  gem: "via-[#1ba29b]/55",
};

const ATTR_BADGE_STYLES: Record<string, string> = {
  STR: "border-red-500/40 bg-red-500/15 text-red-300",
  DEX: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  INT: "border-blue-500/40 bg-blue-500/15 text-blue-300",
  SPIRIT: "border-amber-400/45 bg-amber-400/15 text-amber-300",
};

export function ItemTooltipCard({
  namePt,
  nameEn,
  baseTypeEn,
  rarity,
  slot,
  attribute,
  tags,
  propertiesPt,
  requirementsPt,
  implicitsPt,
  explicitsPt,
  flavorPt,
  runePt,
  iconPath,
  officialImageUrl,
  compact = false,
  showTradeLink = false,
  patchCode,
  patchStatus,
  patchChangeNotePt,
}: ItemTooltipProps) {
  useOfficialIconMapReady();
  const [copied, setCopied] = useState(false);
  const style = RARITY_STYLES[rarity];
  const headerGrad = RARITY_HEADER_GRADIENTS[rarity];
  const dividerColor = RARITY_DIVIDER[rarity];
  const iconUrls = getItemIconUrls({
    nameEn,
    baseTypeEn,
    slot,
    rarity,
    attribute,
    iconPath,
    officialImageUrl,
  });

  const poe2dbSlug = encodeURIComponent(
    nameEn
      .trim()
      .replace(/['’,]/g, "")
      .replace(/\s+/g, "_")
  );
  const poe2dbUrl = `https://poe2db.tw/pt/${poe2dbSlug}`;

  const handleCopyTradeName = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(nameEn);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard indisponível
    }
  };

  const cleanLine = (line: string) =>
    line.replace(/<[^>]+>/g, "").trim();
  const safeImplicits = (implicitsPt ?? []).map(cleanLine).filter(Boolean);
  const safeExplicits = (explicitsPt ?? []).map(cleanLine).filter(Boolean);

  const hasProperties = Boolean(propertiesPt && propertiesPt.length > 0);
  const hasRequirements = Boolean(requirementsPt);
  const hasImplicits = safeImplicits.length > 0;
  const hasExplicits = safeExplicits.length > 0;
  const hasTags = Boolean(tags && tags.length > 0);

  const englishLabel =
    baseTypeEn && baseTypeEn.toLowerCase() !== nameEn.toLowerCase()
      ? `${nameEn} • ${baseTypeEn}`
      : nameEn;

  return (
    <div
      className={`flex h-full flex-col overflow-hidden rounded-lg border ${style.border} bg-[#0e0e16] shadow-2xl`}
    >
      {/* Cabeçalho estilo tooltip in-game PoE 2 */}
      <div
        className={`relative flex flex-col gap-2 border-b bg-gradient-to-b ${headerGrad} px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2.5 sm:px-3.5`}
      >
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md border ${style.border} bg-[#09090f]/90 p-1 shadow-inner sm:h-14 sm:w-14 sm:p-1.5`}
          >
            <GameAssetImage
              urls={iconUrls}
              alt={nameEn}
              fallbackKind={rarity === "gem" ? "gem" : "item"}
              className="max-h-full max-w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p
                className={`break-words font-display text-sm font-bold leading-snug tracking-wide sm:truncate ${style.text}`}
                title={namePt}
              >
                {namePt}
              </p>
              {patchStatus === "new" && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  Novo {patchCode ?? "1.0.1"}
                </span>
              )}
              {patchStatus === "changed" && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-amber-400/50 bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-amber-300">
                  <RefreshCw className="h-2.5 w-2.5" />
                  Modificado {patchCode ?? "1.0.1"}
                </span>
              )}
            </div>
            <p
              className="break-words font-mono text-[11px] text-[#d6d3cb]/85 sm:truncate"
              title={`(${englishLabel})`}
            >
              ({englishLabel})
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-widest text-[#9f9aa8]">
                {style.labelPt}
                {slot ? ` • ${slot}` : ""}
              </span>
              {attribute && ATTR_BADGE_STYLES[attribute] && (
                <span
                  className={`rounded border px-1.5 py-px font-mono text-[9px] font-bold uppercase ${ATTR_BADGE_STYLES[attribute]}`}
                >
                  {attribute}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1.5 border-t border-white/10 pt-2 sm:border-t-0 sm:pt-0 sm:gap-1">
          <button
            type="button"
            onClick={handleCopyTradeName}
            title="Copiar nome oficial em inglês para busca no Trade"
            className="inline-flex items-center gap-1 rounded border border-[#8c734b]/45 bg-[#12121f]/90 px-2 py-1 text-[11px] font-medium text-[#e6decb] transition hover:border-[#f2bf43] hover:text-[#f2bf43]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Trade EN</span>
              </>
            )}
          </button>

          {showTradeLink && (
            <>
              <a
                href={poe2dbUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`Ver ${nameEn} no PoE2DB`}
                aria-label={`Ver ${nameEn} no PoE2DB`}
                className="inline-flex items-center justify-center rounded border border-white/15 bg-[#12121f]/90 p-2 text-[#a9a9b8] transition hover:border-[#5eead4]/60 hover:text-[#5eead4]"
              >
                <BookOpen className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.pathofexile.com/trade2/search/poe2/Standard"
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir site oficial de Trade do Path of Exile 2"
                aria-label={`Buscar ${nameEn} no Trade oficial do Path of Exile 2`}
                className="inline-flex items-center justify-center rounded border border-white/15 bg-[#12121f]/90 p-2 text-[#a9a9b8] transition hover:border-[#f2bf43]/60 hover:text-[#f2bf43]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </>
          )}
        </div>
      </div>

      {/* Corpo de atributos estilo in-game */}
      <div
        className={`flex-1 ${
          compact ? "space-y-2 p-3 text-xs" : "space-y-3 p-4 text-xs"
        }`}
      >
        {patchChangeNotePt && (
          <div
            className={`flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-[11px] leading-snug ${
              patchStatus === "new"
                ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200"
                : "border-amber-400/35 bg-amber-500/10 text-amber-200"
            }`}
          >
            {patchStatus === "new" ? (
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            ) : (
              <RefreshCw className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            )}
            <span>
              <strong>
                {patchStatus === "new"
                  ? `Novo no Patch ${patchCode ?? "1.0.1"}:`
                  : `O que mudou no Patch ${patchCode ?? "1.0.1"}:`}
              </strong>{" "}
              {patchChangeNotePt}
            </span>
          </div>
        )}

        {runePt && (
          <div className="flex items-center gap-2 rounded border border-[#c8a355]/35 bg-[#c8a355]/10 px-2.5 py-1.5 text-[11px] text-[#f2bf43]">
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 shrink-0 rotate-45 border border-[#f2bf43] bg-[#f2bf43]/30"
            />
            <span>
              <strong>Runa / Engaste:</strong> {runePt}
            </span>
          </div>
        )}

        {/* Tags da Gema / Habilidade */}
        {hasTags && (
          <div className="flex flex-wrap justify-center gap-1">
            {tags!.map((tag) => (
              <span
                key={tag}
                className="rounded border border-white/10 bg-[#181828] px-1.5 py-0.5 font-mono text-[10px] text-[#b4b4c6]"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Propriedades base (Dano, Crítico, APS, Armadura, Evasão, ES, Mana, Espírito, Tier) */}
        {hasProperties && (
          <div className="space-y-0.5 text-center text-[11px] text-[#d6d6e2]">
            {propertiesPt!.map((prop, i) => (
              <p key={i} className="leading-snug">
                {prop}
              </p>
            ))}
          </div>
        )}

        {/* Requisitos (Nível, Atributos, Armas) */}
        {hasRequirements && (
          <p className="text-center font-mono text-[11px] text-[#a9a9b8]">
            {requirementsPt}
          </p>
        )}

        {(hasProperties || hasRequirements || hasTags) &&
          (hasImplicits || hasExplicits) && (
            <div
              aria-hidden="true"
              className={`mx-auto h-px w-4/5 bg-gradient-to-r from-transparent ${dividerColor} to-transparent`}
            />
          )}

        {/* Modificadores Implícitos */}
        {hasImplicits && (
          <div className="space-y-1 text-center text-[#9ec5ff]">
            {safeImplicits.map((line, i) => (
              <p key={i} className="leading-snug">
                {line}
              </p>
            ))}
            {hasExplicits && (
              <div
                aria-hidden="true"
                className={`mx-auto mt-2 h-px w-4/5 bg-gradient-to-r from-transparent ${dividerColor} to-transparent`}
              />
            )}
          </div>
        )}

        {/* Modificadores Explícitos / Descrição completa */}
        {hasExplicits && (
          <div className="space-y-1.5 text-center text-[#8fb8ff]">
            {safeExplicits.map((line, i) => (
              <p key={i} className="break-words leading-snug">
                {line}
              </p>
            ))}
          </div>
        )}

        {flavorPt && (
          <div className="pt-1">
            <div
              aria-hidden="true"
              className={`mx-auto mb-2.5 h-px w-3/4 bg-gradient-to-r from-transparent ${dividerColor} to-transparent`}
            />
            <p className="text-center font-serif text-[11px] italic leading-relaxed text-[#c97a3d]/90">
              &ldquo;{flavorPt}&rdquo;
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
