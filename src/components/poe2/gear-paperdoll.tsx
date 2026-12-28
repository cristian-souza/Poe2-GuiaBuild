"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  FlaskConical,
  LayoutGrid,
  Shield,
  Sparkles,
  Swords,
} from "lucide-react";
import type { GearSlotRecommendation } from "@/data/sample-builds";
import { getItemIconUrls } from "@/lib/poe2-assets";
import { useOfficialIconMapReady } from "@/lib/use-icon-map";
import { RARITY_STYLES, type Rarity } from "@/lib/utils";
import { GameAssetImage } from "./game-asset-image";
import { ItemTooltipCard } from "./item-tooltip";

type CanonicalSlotId =
  | "weapon"
  | "offhand"
  | "weapon2"
  | "offhand2"
  | "helmet"
  | "body"
  | "amulet"
  | "ring1"
  | "ring2"
  | "gloves"
  | "belt"
  | "boots"
  | "lifeFlask"
  | "manaFlask"
  | "charm1"
  | "charm2"
  | "charm3";

interface SlotMeta {
  id: CanonicalSlotId;
  labelPt: string;
  shortPt: string;
  emptyHintPt: string;
}

const SLOT_META: Record<CanonicalSlotId, SlotMeta> = {
  weapon: {
    id: "weapon",
    labelPt: "Arma Principal (Set I)",
    shortPt: "Arma I",
    emptyHintPt:
      "Slot principal de dano. Priorize níveis de habilidade (+Skill Levels), dano base/feitiços e velocidade de ataque ou conjuração.",
  },
  offhand: {
    id: "offhand",
    labelPt: "Mão Secundária (Set I)",
    shortPt: "Secundária I",
    emptyHintPt:
      "Escudo, Foco (Focus) ou Aljava (Quiver). Priorize bloqueio, Escudo de Energia, níveis de feitiço ou dano elemental.",
  },
  weapon2: {
    id: "weapon2",
    labelPt: "Arma Principal (Set II)",
    shortPt: "Arma II",
    emptyHintPt:
      "Conjunto secundário de armas (Weapon Set II) — ideal para maldições, utilitários, buffs ou troca de forma.",
  },
  offhand2: {
    id: "offhand2",
    labelPt: "Mão Secundária (Set II)",
    shortPt: "Secundária II",
    emptyHintPt:
      "Mão secundária do Conjunto II (Weapon Set II) para complementar utilidade ou defesa.",
  },
  helmet: {
    id: "helmet",
    labelPt: "Elmo",
    shortPt: "Elmo",
    emptyHintPt:
      "Slot flexível: priorize Vida Máxima ou Escudo de Energia, Resistências Elementais/Caos e Raridade de Itens.",
  },
  body: {
    id: "body",
    labelPt: "Armadura Corporal",
    shortPt: "Peitoral",
    emptyHintPt:
      "Maior fonte de defesa (Armadura, Evasão ou Escudo de Energia) e Espírito (+Spirit) no Path of Exile 2.",
  },
  amulet: {
    id: "amulet",
    labelPt: "Amuleto",
    shortPt: "Amuleto",
    emptyHintPt:
      "Excelente fonte de +Espírito, +Nível de Habilidades, Atributos e Óleo/Distilled Emotion (Anoint).",
  },
  ring1: {
    id: "ring1",
    labelPt: "Anel Esquerdo",
    shortPt: "Anel 1",
    emptyHintPt:
      "Priorize Resistências, Vida/Mana Máxima, Dano Flat em ataques ou Velocidade de Conjuração.",
  },
  ring2: {
    id: "ring2",
    labelPt: "Anel Direito",
    shortPt: "Anel 2",
    emptyHintPt:
      "Complete o cap de 75% de Resistências Elementais e Caos, além de Mana/Atributos necessários para gemas.",
  },
  gloves: {
    id: "gloves",
    labelPt: "Luvas",
    shortPt: "Luvas",
    emptyHintPt:
      "Priorize Velocidade de Ataque/Dano Flat (builds de ataque) ou Mana/ES/Resistências (builds de feitiço).",
  },
  belt: {
    id: "belt",
    labelPt: "Cinto",
    shortPt: "Cinto",
    emptyHintPt:
      "Procure cintos com +Espaços de Amuleto (Charm Slots), Vida/Mana Máxima e Resistências.",
  },
  boots: {
    id: "boots",
    labelPt: "Botas",
    shortPt: "Botas",
    emptyHintPt:
      "Priorize 30%–35% de Velocidade de Movimento (Movement Speed), Vida/ES e Resistências.",
  },
  lifeFlask: {
    id: "lifeFlask",
    labelPt: "Frasco de Vida",
    shortPt: "Vida",
    emptyHintPt:
      "Use um Ultimate Life Flask mágico com recuperação instantânea (ou instantânea em Vida Baixa) e ganho de cargas.",
  },
  manaFlask: {
    id: "manaFlask",
    labelPt: "Frasco de Mana",
    shortPt: "Mana",
    emptyHintPt:
      "Use um Ultimate Mana Flask mágico com aumento de recuperação ou redução de cargas consumidas.",
  },
  charm1: {
    id: "charm1",
    labelPt: "Amuleto (Charm 1)",
    shortPt: "Charm 1",
    emptyHintPt:
      "Ativa automaticamente ao sofrer efeitos negativos (ex: Stone Charm contra Atordoamento).",
  },
  charm2: {
    id: "charm2",
    labelPt: "Amuleto (Charm 2)",
    shortPt: "Charm 2",
    emptyHintPt:
      "Ativa automaticamente (ex: Thawing Charm contra Congelamento). Requer cinto com 2+ Charm Slots.",
  },
  charm3: {
    id: "charm3",
    labelPt: "Amuleto (Charm 3)",
    shortPt: "Charm 3",
    emptyHintPt:
      "Terceiro espaço de Charm (ex: Golden Charm para Raridade ou Amethyst Charm para Caos).",
  },
};

const RARITY_SLOT_GLOW: Record<Rarity, string> = {
  unique:
    "border-[#b8692c]/80 bg-gradient-to-b from-[#331a0c]/85 via-[#180d07]/90 to-[#0c0a0d]/95 shadow-[inset_0_0_22px_rgba(175,96,37,0.28)]",
  rare: "border-[#c7a84a]/75 bg-gradient-to-b from-[#2b240f]/80 via-[#16130a]/90 to-[#0b0b10]/95 shadow-[inset_0_0_20px_rgba(200,169,78,0.2)]",
  magic:
    "border-[#607cf2]/75 bg-gradient-to-b from-[#131c3a]/80 via-[#0e1326]/90 to-[#0a0b12]/95 shadow-[inset_0_0_20px_rgba(96,124,242,0.24)]",
  normal:
    "border-[#8b8b96]/60 bg-gradient-to-b from-[#1e1e28]/80 to-[#0c0c12]/95",
  gem: "border-[#1ba29b]/75 bg-gradient-to-b from-[#0c2626]/80 to-[#090f12]/95",
};

function isTwoHandedWeapon(item?: GearSlotRecommendation): boolean {
  if (!item) return false;
  const probe = `${item.baseTypeEn} ${item.itemNameEn} ${item.slotLabelPt}`.toLowerCase();
  return (
    probe.includes("two-hand") ||
    probe.includes("two hand") ||
    probe.includes("duas mãos") ||
    probe.includes("greatsword") ||
    probe.includes("quarterstaff") ||
    probe.includes("greathammer") ||
    probe.includes("greatclub") ||
    probe.includes("crossbow") ||
    (probe.includes("staff") && !probe.includes("wand"))
  );
}

function normalizeSlotId(raw: string): CanonicalSlotId | null {
  const key = raw.trim().toLowerCase();
  const map: Record<string, CanonicalSlotId> = {
    weapon: "weapon",
    weapon1: "weapon",
    mainhand: "weapon",
    offhand: "offhand",
    offhand1: "offhand",
    shield: "offhand",
    weapon2: "weapon2",
    offhand2: "offhand2",
    helmet: "helmet",
    helm: "helmet",
    body: "body",
    chest: "body",
    amulet: "amulet",
    ring1: "ring1",
    ringleft: "ring1",
    ring2: "ring2",
    ringright: "ring2",
    gloves: "gloves",
    belt: "belt",
    boots: "boots",
    lifeflask: "lifeFlask",
    life_flask: "lifeFlask",
    manaflask: "manaFlask",
    mana_flask: "manaFlask",
    charm1: "charm1",
    charm2: "charm2",
    charm3: "charm3",
  };
  return map[key] ?? null;
}

function SlotSilhouette({ slotId }: { slotId: CanonicalSlotId }) {
  const cls = "h-7 w-7 text-[#6b5c43]/40";
  switch (slotId) {
    case "weapon":
    case "weapon2":
      return <Swords className="h-9 w-9 text-[#6b5c43]/35" />;
    case "offhand":
    case "offhand2":
      return <Shield className="h-9 w-9 text-[#6b5c43]/35" />;
    case "lifeFlask":
      return <FlaskConical className="h-7 w-7 text-rose-500/35" />;
    case "manaFlask":
      return <FlaskConical className="h-7 w-7 text-sky-500/35" />;
    case "charm1":
    case "charm2":
    case "charm3":
      return <Sparkles className="h-4 w-4 text-[#8c734b]/40" />;
    default:
      return (
        <span className={`${cls} flex items-center justify-center text-[10px] font-display uppercase tracking-widest`}>
          {SLOT_META[slotId].shortPt.slice(0, 3)}
        </span>
      );
  }
}

interface PaperdollSlotBoxProps {
  slotId: CanonicalSlotId;
  item?: GearSlotRecommendation;
  ghostItem?: GearSlotRecommendation;
  selected: boolean;
  onSelect: (slotId: CanonicalSlotId) => void;
  onHover: (slotId: CanonicalSlotId | null) => void;
  className?: string;
  imagePadding?: string;
  compactLabel?: boolean;
  flaskTint?: "life" | "mana";
}

function PaperdollSlotBox({
  slotId,
  item,
  ghostItem,
  selected,
  onSelect,
  onHover,
  className = "",
  imagePadding = "p-2",
  compactLabel = false,
  flaskTint,
}: PaperdollSlotBoxProps) {
  useOfficialIconMapReady();
  const meta = SLOT_META[slotId];
  const rarityClass = item
    ? RARITY_SLOT_GLOW[item.rarity]
    : "border-[#544630]/75 bg-[#09090e]/85 hover:border-[#8e7448]/90";

  const flaskBg =
    !item && flaskTint === "life"
      ? "bg-gradient-to-b from-[#210b0e]/60 to-[#09090e]/90"
      : !item && flaskTint === "mana"
        ? "bg-gradient-to-b from-[#0b1526]/60 to-[#09090e]/90"
        : "";

  const displayItem = item ?? ghostItem;
  const iconUrls = displayItem
    ? getItemIconUrls({
        nameEn: displayItem.itemNameEn,
        baseTypeEn: displayItem.baseTypeEn,
        slot: displayItem.slotLabelPt,
        rarity: displayItem.rarity,
      })
    : [];

  return (
    <button
      type="button"
      onClick={() => onSelect(slotId)}
      onMouseEnter={() => onHover(slotId)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(slotId)}
      onBlur={() => onHover(null)}
      aria-label={`${meta.labelPt}: ${item ? item.itemNamePt : "Espaço flexível"}`}
      aria-pressed={selected}
      className={`group relative flex flex-col items-center justify-center overflow-hidden border transition-all duration-150 focus-visible:outline-none ${rarityClass} ${flaskBg} ${
        selected
          ? "ring-2 ring-[#f2bf43] ring-offset-1 ring-offset-[#0a0a0f]"
          : "hover:border-[#c8a355]"
      } ${className}`}
    >
      {/* Moldura interna dupla estilo PoE 2 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3px] border border-[#c8a355]/15 transition group-hover:border-[#c8a355]/35"
      />

      {/* Indicador de Runa / Engaste */}
      {item?.runePt && (
        <span
          title={`Engaste: ${item.runePt}`}
          className="pointer-events-none absolute right-1.5 top-1.5 z-10 flex items-center gap-0.5"
        >
          <span className="h-2 w-2 rotate-45 border border-[#f2bf43] bg-[#f2bf43]/40 shadow-[0_0_6px_rgba(242,191,67,0.7)]" />
        </span>
      )}

      {/* Conteúdo visual do slot */}
      <div
        className={`relative z-[1] flex h-full w-full items-center justify-center ${imagePadding}`}
      >
        {item ? (
          <GameAssetImage
            urls={iconUrls}
            alt={item.itemNameEn}
            fallbackKind="item"
            className="max-h-full max-w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)] transition-transform duration-150 group-hover:scale-105"
          />
        ) : ghostItem ? (
          <div className="relative flex h-full w-full items-center justify-center opacity-30 grayscale">
            <GameAssetImage
              urls={iconUrls}
              alt={`${ghostItem.itemNameEn} (2 Mãos)`}
              fallbackKind="item"
              className="max-h-full max-w-full object-contain"
            />
            <span className="absolute rounded bg-black/75 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#ceced6]">
              2 Mãos
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-1 opacity-75 transition group-hover:opacity-100">
            <SlotSilhouette slotId={slotId} />
            {!compactLabel && (
              <span className="text-[9px] font-medium uppercase tracking-wider text-[#8c7d65]">
                {meta.shortPt}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Etiqueta sutil no rodapé ao passar o mouse (para itens equipados) */}
      {item && !compactLabel && (
        <span
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 truncate bg-gradient-to-t from-black/95 via-black/75 to-transparent px-1.5 pb-1 pt-3 text-center text-[10px] font-semibold opacity-0 transition-opacity duration-150 group-hover:opacity-100 ${RARITY_STYLES[item.rarity].text}`}
        >
          {item.itemNamePt}
        </span>
      )}
    </button>
  );
}

export function GearPaperdoll({
  slots,
  weaponSet: controlledWeaponSet,
  onWeaponSetChange,
}: {
  slots: GearSlotRecommendation[];
  weaponSet?: 1 | 2;
  onWeaponSetChange?: (set: 1 | 2) => void;
}) {
  const [internalWeaponSet, setInternalWeaponSet] = useState<1 | 2>(1);
  const weaponSet = controlledWeaponSet ?? internalWeaponSet;
  const setWeaponSet = (next: 1 | 2) => {
    setInternalWeaponSet(next);
    onWeaponSetChange?.(next);
  };
  const [viewMode, setViewMode] = useState<"paperdoll" | "grid">("paperdoll");
  const [hoveredSlotId, setHoveredSlotId] = useState<CanonicalSlotId | null>(
    null
  );
  const [copiedAll, setCopiedAll] = useState(false);

  const slotMap = useMemo(() => {
    const map: Partial<Record<CanonicalSlotId, GearSlotRecommendation>> = {};
    for (const s of slots) {
      const normalized = normalizeSlotId(s.slotId);
      if (normalized) {
        map[normalized] = s;
      }
    }
    return map;
  }, [slots]);

  const initialSlot: CanonicalSlotId = useMemo(() => {
    const first = slots
      .map((s) => normalizeSlotId(s.slotId))
      .find((id): id is CanonicalSlotId => id !== null);
    return first ?? "weapon";
  }, [slots]);

  const [selectedSlotId, setSelectedSlotId] =
    useState<CanonicalSlotId>(initialSlot);

  const activeWeaponSlot: CanonicalSlotId =
    weaponSet === 1 ? "weapon" : "weapon2";
  const activeOffhandSlot: CanonicalSlotId =
    weaponSet === 1 ? "offhand" : "offhand2";

  const mainWeaponItem = slotMap[activeWeaponSlot];
  const offhandItem = slotMap[activeOffhandSlot];
  const showTwoHandGhost =
    !offhandItem && isTwoHandedWeapon(mainWeaponItem);

  // Slot exibido no painel de inspeção: hover tem prioridade, senão o clicado
  const inspectedSlotId = hoveredSlotId ?? selectedSlotId;
  const inspectedItem = slotMap[inspectedSlotId];
  const inspectedMeta = SLOT_META[inspectedSlotId];

  const handleCopyAllTradeNames = async () => {
    const names = slots.map((s) => `${s.slotLabelPt}: ${s.itemNameEn}`).join("\n");
    try {
      await navigator.clipboard.writeText(names);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // ignorar
    }
  };

  return (
    <div className="space-y-4">
      {/* Barra superior de Dica + Alternador de Visualização */}
      <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#1b1b2b] px-3.5 py-3 text-xs text-[#ceced6] md:flex-row md:items-center md:justify-between md:px-4">
        <p className="min-w-0 leading-relaxed md:flex-1">
          <strong className="text-[#f2bf43]">Inventário PoE 2:</strong>{" "}
          <span className="md:hidden">
            Toque em qualquer equipamento para ver os atributos e copiar o nome em inglês (
            <span className="rounded border border-white/15 bg-[#232333] px-1.5 py-0.5 font-mono text-[11px]">
              Trade EN
            </span>
            ).
          </span>
          <span className="hidden md:inline">
            Passe o mouse ou clique em qualquer equipamento para inspecionar os
            atributos e copiar o nome em inglês (
            <span className="rounded border border-white/15 bg-[#232333] px-1.5 py-0.5 font-mono text-[11px]">
              Trade EN
            </span>
            ) para o mercado oficial.
          </span>
        </p>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 md:justify-end">
          <button
            type="button"
            onClick={handleCopyAllTradeNames}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#232333] px-2.5 py-1.5 text-[11px] font-medium text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
          >
            {copiedAll ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Lista copiada
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copiar lista EN
              </>
            )}
          </button>

          <div className="inline-flex rounded-lg border border-white/10 bg-[#12121f] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("paperdoll")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                viewMode === "paperdoll"
                  ? "bg-[#363647] text-[#f2bf43]"
                  : "text-[#a9a9b8] hover:text-white"
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Inventário
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                viewMode === "grid"
                  ? "bg-[#363647] text-[#f2bf43]"
                  : "text-[#a9a9b8] hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grade ({slots.length})
            </button>
          </div>
        </div>
      </div>

      {viewMode === "paperdoll" ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)]">
          {/* Painel Paperdoll Oficial PoE 2 */}
          <div className="relative overflow-hidden rounded-xl border-2 border-[#6e5a3b] bg-[#0b0b10] p-3 shadow-[0_20px_50px_rgba(0,0,0,0.75)] sm:p-5">
            {/* Moldura interna dourada envelhecida */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-1.5 rounded-lg border border-[#9c804e]/35"
            />

            {/* Fundo atmosférico gótico (vinheta + pilares sutis) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(128,104,64,0.16),transparent_62%),radial-gradient(ellipse_at_15%_85%,rgba(130,85,40,0.12),transparent_50%),radial-gradient(ellipse_at_85%_85%,rgba(100,115,150,0.10),transparent_50%),linear-gradient(180deg,#15151d_0%,#0b0b10_100%)]"
            />

            {/* Ornamentos de canto */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 border-l-2 border-t-2 border-[#c8a355]/70"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-2.5 h-3 w-3 border-r-2 border-t-2 border-[#c8a355]/70"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b-2 border-l-2 border-[#c8a355]/70"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b-2 border-r-2 border-[#c8a355]/70"
            />

            {/* Grid 5 colunas fiel à tela oficial do PoE 2 — fluido sem cortes no mobile */}
            <div className="relative z-10 mx-auto max-w-[660px]">
              <div className="grid grid-cols-[1.12fr_0.82fr_1.38fr_0.82fr_1.12fr] items-start gap-1.5 sm:gap-3">
                {/* COLUNA 1: ARMA PRINCIPAL (com abas I / II) */}
                <div className="flex min-w-0 flex-col items-stretch pt-1">
                  <div className="z-20 mx-auto mb-[-1px] flex">
                    <button
                      type="button"
                      onClick={() => {
                        setWeaponSet(1);
                        setSelectedSlotId("weapon");
                      }}
                      className={`border border-[#6e5a3b] px-2 py-0.5 font-display text-[10px] font-bold tracking-widest transition sm:px-3 sm:text-xs ${
                        weaponSet === 1
                          ? "border-b-transparent bg-[#1d1810] text-[#f2bf43]"
                          : "bg-[#0c0c12] text-[#7a7060] hover:text-[#ceced6]"
                      }`}
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWeaponSet(2);
                        setSelectedSlotId("weapon2");
                      }}
                      className={`border border-l-0 border-[#6e5a3b] px-2 py-0.5 font-display text-[10px] font-bold tracking-widest transition sm:px-3 sm:text-xs ${
                        weaponSet === 2
                          ? "border-b-transparent bg-[#1d1810] text-[#f2bf43]"
                          : "bg-[#0c0c12] text-[#7a7060] hover:text-[#ceced6]"
                      }`}
                    >
                      II
                    </button>
                  </div>
                  <PaperdollSlotBox
                    slotId={activeWeaponSlot}
                    item={mainWeaponItem}
                    selected={selectedSlotId === activeWeaponSlot}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="aspect-[1/2.2] w-full sm:aspect-auto sm:h-[268px]"
                    imagePadding="p-1.5 sm:p-3"
                  />
                </div>

                {/* COLUNA 2: ANEL ESQUERDO -> LUVAS -> FRASCO DE VIDA */}
                <div className="flex min-w-0 flex-col items-center gap-2 pt-[74px] sm:gap-3 sm:pt-[164px]">
                  <PaperdollSlotBox
                    slotId="ring1"
                    item={slotMap.ring1}
                    selected={selectedSlotId === "ring1"}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="h-10 w-10 sm:h-16 sm:w-16"
                    imagePadding="p-1 sm:p-1.5"
                    compactLabel
                  />
                  <PaperdollSlotBox
                    slotId="gloves"
                    item={slotMap.gloves}
                    selected={selectedSlotId === "gloves"}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="mt-0.5 aspect-square w-full sm:mt-1 sm:aspect-auto sm:h-[110px]"
                    imagePadding="p-1 sm:p-2"
                  />
                  <PaperdollSlotBox
                    slotId="lifeFlask"
                    item={slotMap.lifeFlask}
                    selected={selectedSlotId === "lifeFlask"}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="aspect-[1/1.75] w-9 sm:aspect-auto sm:h-[106px] sm:w-[62px]"
                    imagePadding="p-1 sm:p-1.5"
                    compactLabel
                    flaskTint="life"
                  />
                </div>

                {/* COLUNA 3 (CENTRO): ELMO -> ARMADURA -> CINTO -> 3 CHARMS */}
                <div className="flex min-w-0 flex-col items-center gap-2 sm:gap-3">
                  <PaperdollSlotBox
                    slotId="helmet"
                    item={slotMap.helmet}
                    selected={selectedSlotId === "helmet"}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="aspect-square w-[82%] max-w-[116px] sm:aspect-auto sm:h-[112px] sm:w-[116px]"
                    imagePadding="p-1.5 sm:p-2"
                  />
                  <PaperdollSlotBox
                    slotId="body"
                    item={slotMap.body}
                    selected={selectedSlotId === "body"}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="aspect-[1/1.4] w-[88%] max-w-[126px] sm:aspect-auto sm:h-[172px] sm:w-[126px]"
                    imagePadding="p-1.5 sm:p-2"
                  />
                  <PaperdollSlotBox
                    slotId="belt"
                    item={slotMap.belt}
                    selected={selectedSlotId === "belt"}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="h-9 w-full sm:h-[52px]"
                    imagePadding="px-1.5 py-1 sm:px-2"
                    compactLabel
                  />

                  {/* Caixa de 3 Amuletos (Charms) idêntica à base do inventário PoE 2 */}
                  <div className="mt-0.5 w-full sm:mt-1">
                    <div className="grid grid-cols-3 gap-0.5 border border-[#5c4b30]/85 bg-[#08080c]/95 p-0.5 shadow-inner sm:gap-1 sm:p-1">
                      {(["charm1", "charm2", "charm3"] as const).map(
                        (charmId) => (
                          <PaperdollSlotBox
                            key={charmId}
                            slotId={charmId}
                            item={slotMap[charmId]}
                            selected={selectedSlotId === charmId}
                            onSelect={setSelectedSlotId}
                            onHover={setHoveredSlotId}
                            className="h-11 w-full sm:h-[64px]"
                            imagePadding="p-0.5 sm:p-1"
                            compactLabel
                          />
                        )
                      )}
                    </div>
                    <p className="mt-1 text-center font-mono text-[8px] uppercase tracking-wider text-[#b5a78f] sm:text-[9px] sm:tracking-widest">
                      Amuletos (Charms)
                    </p>
                  </div>
                </div>

                {/* COLUNA 4: AMULETO -> ANEL DIREITO -> BOTAS -> FRASCO DE MANA */}
                <div className="flex min-w-0 flex-col items-center gap-2 pt-[30px] sm:gap-3 sm:pt-[90px]">
                  <PaperdollSlotBox
                    slotId="amulet"
                    item={slotMap.amulet}
                    selected={selectedSlotId === "amulet"}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="h-10 w-10 sm:h-16 sm:w-16"
                    imagePadding="p-1 sm:p-1.5"
                    compactLabel
                  />
                  <PaperdollSlotBox
                    slotId="ring2"
                    item={slotMap.ring2}
                    selected={selectedSlotId === "ring2"}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="h-10 w-10 sm:h-16 sm:w-16"
                    imagePadding="p-1 sm:p-1.5"
                    compactLabel
                  />
                  <PaperdollSlotBox
                    slotId="boots"
                    item={slotMap.boots}
                    selected={selectedSlotId === "boots"}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="mt-0.5 aspect-square w-full sm:mt-1 sm:aspect-auto sm:h-[110px]"
                    imagePadding="p-1 sm:p-2"
                  />
                  <PaperdollSlotBox
                    slotId="manaFlask"
                    item={slotMap.manaFlask}
                    selected={selectedSlotId === "manaFlask"}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="aspect-[1/1.75] w-9 sm:aspect-auto sm:h-[106px] sm:w-[62px]"
                    imagePadding="p-1 sm:p-1.5"
                    compactLabel
                    flaskTint="mana"
                  />
                </div>

                {/* COLUNA 5: MÃO SECUNDÁRIA / ESCUDO / FOCO (com abas I / II) */}
                <div className="flex min-w-0 flex-col items-stretch pt-1">
                  <div className="z-20 mx-auto mb-[-1px] flex">
                    <button
                      type="button"
                      onClick={() => {
                        setWeaponSet(1);
                        setSelectedSlotId("offhand");
                      }}
                      className={`border border-[#6e5a3b] px-2 py-0.5 font-display text-[10px] font-bold tracking-widest transition sm:px-3 sm:text-xs ${
                        weaponSet === 1
                          ? "border-b-transparent bg-[#1d1810] text-[#f2bf43]"
                          : "bg-[#0c0c12] text-[#7a7060] hover:text-[#ceced6]"
                      }`}
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWeaponSet(2);
                        setSelectedSlotId("offhand2");
                      }}
                      className={`border border-l-0 border-[#6e5a3b] px-2 py-0.5 font-display text-[10px] font-bold tracking-widest transition sm:px-3 sm:text-xs ${
                        weaponSet === 2
                          ? "border-b-transparent bg-[#1d1810] text-[#f2bf43]"
                          : "bg-[#0c0c12] text-[#7a7060] hover:text-[#ceced6]"
                      }`}
                    >
                      II
                    </button>
                  </div>
                  <PaperdollSlotBox
                    slotId={activeOffhandSlot}
                    item={offhandItem}
                    ghostItem={showTwoHandGhost ? mainWeaponItem : undefined}
                    selected={selectedSlotId === activeOffhandSlot}
                    onSelect={setSelectedSlotId}
                    onHover={setHoveredSlotId}
                    className="aspect-[1/2.2] w-full sm:aspect-auto sm:h-[268px]"
                    imagePadding="p-1.5 sm:p-3"
                  />
                </div>
              </div>

              {/* Legenda discreta de raridade na base do painel */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-[#6e5a3b]/30 pt-3 text-[10px] uppercase tracking-wider text-[#b5a78f] sm:gap-x-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#af6025]" />
                  Único
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#c8a94e]" />
                  Raro
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#607cf2]" />
                  Mágico
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rotate-45 border border-[#f2bf43] bg-[#f2bf43]/40" />
                  Com Runa / Engaste
                </span>
              </div>
            </div>
          </div>

          {/* Painel Lateral de Inspeção do Item Selecionado */}
          <aside className="space-y-4 lg:sticky lg:top-32">
            <div className="rounded-xl border border-[#6e5a3b]/55 bg-[#151521] p-4 shadow-xl">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
                  <Shield className="h-3.5 w-3.5" />
                  {inspectedItem?.slotLabelPt ?? inspectedMeta.labelPt}
                </span>
                <span className="rounded bg-[#232333] px-2 py-0.5 font-mono text-[10px] text-[#a9a9b8]">
                  {hoveredSlotId ? "Prévia" : "Selecionado"}
                </span>
              </div>

              {inspectedItem ? (
                <div className="space-y-3">
                  <ItemTooltipCard
                    namePt={inspectedItem.itemNamePt}
                    nameEn={inspectedItem.itemNameEn}
                    baseTypeEn={inspectedItem.baseTypeEn}
                    rarity={inspectedItem.rarity}
                    slot={inspectedItem.slotLabelPt}
                    implicitsPt={inspectedItem.implicitsPt}
                    explicitsPt={inspectedItem.explicitsPt}
                    flavorPt={inspectedItem.flavorPt}
                    runePt={inspectedItem.runePt}
                    showTradeLink
                  />

                  {inspectedItem.priorityStatsPt.length > 0 && (
                    <div className="rounded-lg border border-white/10 bg-[#1b1b2b] p-3">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#f2bf43]">
                        Prioridade de Status (O que buscar)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {inspectedItem.priorityStatsPt.map((stat) => (
                          <span
                            key={stat}
                            className="rounded-md border border-white/10 bg-[#12121f] px-2 py-1 text-[11px] text-[#ceced6]"
                          >
                            {stat}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[#6e5a3b]/50 bg-[#0d0d16] p-5 text-center">
                  <p className="font-display text-sm font-bold text-[#e6decb]">
                    {inspectedMeta.labelPt} — Slot Flexível
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#a9a9b8]">
                    {inspectedMeta.emptyHintPt}
                  </p>
                </div>
              )}
            </div>

            {/* Navegação rápida dos itens da build */}
            <div className="rounded-xl border border-white/10 bg-[#1b1b2b] p-3.5">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
                Itens recomendados nesta variante ({slots.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {slots.map((s) => {
                  const id = normalizeSlotId(s.slotId);
                  if (!id) return null;
                  const isActive = selectedSlotId === id;
                  return (
                    <button
                      key={s.slotId}
                      type="button"
                      onClick={() => {
                        if (id === "weapon2" || id === "offhand2") {
                          setWeaponSet(2);
                        } else if (id === "weapon" || id === "offhand") {
                          setWeaponSet(1);
                        }
                        setSelectedSlotId(id);
                      }}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                        isActive
                          ? "border-[#f2bf43] bg-[#f2bf43]/15 text-[#f2bf43]"
                          : "border-white/10 bg-[#141422] text-[#ceced6] hover:border-white/25 hover:text-white"
                      }`}
                    >
                      <span className={RARITY_STYLES[s.rarity].text}>●</span>{" "}
                      {s.itemNamePt}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      ) : (
        /* Modo Grade Detalhada (alternativa para leitura rápida de todos os cards) */
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {slots.map((slot) => (
            <div
              key={slot.slotId}
              className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-[#232333] p-3.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#a9a9b8]">
                  <Shield className="h-3.5 w-3.5 text-[#f2bf43]" />
                  {slot.slotLabelPt}
                </span>
              </div>

              <ItemTooltipCard
                namePt={slot.itemNamePt}
                nameEn={slot.itemNameEn}
                baseTypeEn={slot.baseTypeEn}
                rarity={slot.rarity}
                slot={slot.slotLabelPt}
                implicitsPt={slot.implicitsPt}
                explicitsPt={slot.explicitsPt}
                flavorPt={slot.flavorPt}
                runePt={slot.runePt}
                compact
                showTradeLink
              />

              {slot.priorityStatsPt.length > 0 && (
                <div className="mt-auto pt-1">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
                    Prioridade de Status
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {slot.priorityStatsPt.map((stat) => (
                      <span
                        key={stat}
                        className="rounded-md border border-white/10 bg-[#1b1b2b] px-2 py-0.5 text-[11px] text-[#ceced6]"
                      >
                        {stat}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
