"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  Eye,
  FlaskConical,
  Gem,
  RotateCcw,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import type { GearSlotRecommendation } from "@/data/sample-builds";
import {
  getActClassRecommendation,
  POE2_ACT_STAGES,
  type ActStageId,
} from "@/data/poe2-acts-guide";
import { POE_CLASSES } from "@/data/poe2-catalog";
import type { PlannerCatalogEntry } from "@/app/api/poe2/catalog/route";
import { getItemIconUrls } from "@/lib/poe2-assets";
import { useOfficialIconMapReady } from "@/lib/use-icon-map";
import { normalizeImportedGearSlot } from "@/lib/poe2-build-export";
import { aggregateGearStats } from "@/lib/poe2-gear-stats";
import { RARITY_STYLES, type Rarity } from "@/lib/utils";
import { GameAssetImage } from "./game-asset-image";
import { ItemTooltipCard } from "./item-tooltip";
import type { SavedProfileBuildOption } from "./build-planner-client";

type CanonicalSlotId =
  | "talisman"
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

type EditorTab = "catalog" | "runes" | "custom";
type RuneSubFilter = "" | "rune-only" | "soul-core";
type CatalogRarityFilter = "all" | Exclude<Rarity, "gem">;
type StatsTabFilter =
  | "all"
  | "gains"
  | "losses"
  | "offense"
  | "defense"
  | "utility";

interface SlotDef {
  id: CanonicalSlotId;
  labelPt: string;
  shortPt: string;
  defaultBaseEn: string;
  presetSlotMatchers: RegExp[];
}

const SLOT_DEFS: Record<CanonicalSlotId, SlotDef> = {
  talisman: {
    id: "talisman",
    labelPt: "Talismã (Metamorfose)",
    shortPt: "Talismã",
    defaultBaseEn: "Changeling Talisman",
    presetSlotMatchers: [/\b(talisman|talismã)\b/i],
  },
  weapon: {
    id: "weapon",
    labelPt: "Arma Principal (Set I)",
    shortPt: "Arma I",
    defaultBaseEn: "Siphoning Wand",
    presetSlotMatchers: [/\b(varinha|wand|cajado|bastão|staff|quarterstaff|espada|sword|longsword|shortsword|blade|maça|mace|hammer|club|machado|axe|lança|spear|adaga|dagger|arco|bow|besta|crossbow|garra|claw|mangual|flail|cetro|sceptre|talismã|talisman|arma)\b/i],
  },
  offhand: {
    id: "offhand",
    labelPt: "Mão Secundária (Set I)",
    shortPt: "Secundária I",
    defaultBaseEn: "Plumed Focus",
    presetSlotMatchers: [/\b(escudo|shield|targe|broquel|buckler|focus|foco|aljava|quiver|mão secundária|talisman|talismã|sceptre|cetro)\b/i],
  },
  weapon2: {
    id: "weapon2",
    labelPt: "Arma Principal (Set II)",
    shortPt: "Arma II",
    defaultBaseEn: "Chiming Staff",
    presetSlotMatchers: [/\b(varinha|wand|cajado|bastão|staff|quarterstaff|espada|sword|longsword|shortsword|blade|maça|mace|hammer|club|machado|axe|lança|spear|adaga|dagger|arco|bow|besta|crossbow|garra|claw|mangual|flail|cetro|sceptre|talismã|talisman|arma)\b/i],
  },
  offhand2: {
    id: "offhand2",
    labelPt: "Mão Secundária (Set II)",
    shortPt: "Secundária II",
    defaultBaseEn: "Array Buckler",
    presetSlotMatchers: [/\b(escudo|shield|targe|broquel|buckler|focus|foco|aljava|quiver|mão secundária|talisman|talismã|sceptre|cetro)\b/i],
  },
  helmet: {
    id: "helmet",
    labelPt: "Elmo",
    shortPt: "Elmo",
    defaultBaseEn: "Kamasan Tiara",
    presetSlotMatchers: [/\b(elmo|capacete|helm|helmet|hood|cap|mask|crown|circlet|tiara|greathelm|bascinet|coif|cowl)\b/i],
  },
  body: {
    id: "body",
    labelPt: "Armadura Corporal",
    shortPt: "Peitoral",
    defaultBaseEn: "Vile Robe",
    presetSlotMatchers: [/\b(armadura|body|robe|wyrmscale|regalia|raiment|plate|cuirass|coat|vest|mail|vestments)\b/i],
  },
  amulet: {
    id: "amulet",
    labelPt: "Amuleto",
    shortPt: "Amuleto",
    defaultBaseEn: "Solar Amulet",
    presetSlotMatchers: [/\b(amuleto|amulet|pendant|chain)\b/i],
  },
  ring1: {
    id: "ring1",
    labelPt: "Anel Esquerdo",
    shortPt: "Anel 1",
    defaultBaseEn: "Breach Ring",
    presetSlotMatchers: [/\b(anel|ring|signet)\b/i],
  },
  ring2: {
    id: "ring2",
    labelPt: "Anel Direito",
    shortPt: "Anel 2",
    defaultBaseEn: "Sapphire Ring",
    presetSlotMatchers: [/\b(anel|ring|signet)\b/i],
  },
  gloves: {
    id: "gloves",
    labelPt: "Luvas",
    shortPt: "Luvas",
    defaultBaseEn: "Sirenscale Gloves",
    presetSlotMatchers: [/\b(luvas|glove|gloves|gauntlets|wraps|mitts|bracers|cuffs)\b/i],
  },
  belt: {
    id: "belt",
    labelPt: "Cinto",
    shortPt: "Cinto",
    defaultBaseEn: "Utility Belt",
    presetSlotMatchers: [/\b(cinto|belt|sash)\b/i],
  },
  boots: {
    id: "boots",
    labelPt: "Botas",
    shortPt: "Botas",
    defaultBaseEn: "Arcane Slippers",
    presetSlotMatchers: [/\b(botas|boots|greaves|sandals|shoes|slippers|sabatons|leggings)\b/i],
  },
  lifeFlask: {
    id: "lifeFlask",
    labelPt: "Frasco de Vida",
    shortPt: "Vida",
    defaultBaseEn: "Ultimate Life Flask",
    presetSlotMatchers: [/frasco de vida|life flask/i],
  },
  manaFlask: {
    id: "manaFlask",
    labelPt: "Frasco de Mana",
    shortPt: "Mana",
    defaultBaseEn: "Ultimate Mana Flask",
    presetSlotMatchers: [/frasco de mana|mana flask/i],
  },
  charm1: {
    id: "charm1",
    labelPt: "Patuá (Charm 1)",
    shortPt: "Patuá 1",
    defaultBaseEn: "Stone Charm",
    presetSlotMatchers: [/\b(charm|patuá)\b/i],
  },
  charm2: {
    id: "charm2",
    labelPt: "Patuá (Charm 2)",
    shortPt: "Patuá 2",
    defaultBaseEn: "Thawing Charm",
    presetSlotMatchers: [/\b(charm|patuá)\b/i],
  },
  charm3: {
    id: "charm3",
    labelPt: "Patuá (Charm 3)",
    shortPt: "Patuá 3",
    defaultBaseEn: "Golden Charm",
    presetSlotMatchers: [/\b(charm|patuá)\b/i],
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

const RUNE_SUGGESTIONS = [
  "Runa de Ferro (+20% Dano Físico / Defesas)",
  "Runa do Deserto (+12% Res Fogo)",
  "Runa Glacial (+12% Res Gelo)",
  "Runa da Tempestade (+12% Res Raio)",
  "Runa Corporal (+25 Vida Máxima)",
  "Runa Mental (+20 Mana Máxima)",
  "Runa da Visão (+Crítico / Precisão)",
  "Núcleo d'Alma de Quipolatl (+5% Velocidade)",
  "Núcleo d'Alma de Zalatl (+2% Mana Máxima)",
  "Núcleo d'Alma de Citaqualotl (+5% Todas Res)",
  "Núcleo d'Alma de Tacati (+7% Res Caos)",
  "Núcleo d'Alma de Azcapa (+15 Espírito / Raridade)",
];

function createEmptyItem(slotId: CanonicalSlotId): GearSlotRecommendation {
  const def = SLOT_DEFS[slotId];
  return {
    slotId,
    slotLabelPt: def.labelPt,
    itemNamePt: "",
    itemNameEn: "",
    baseTypeEn: def.defaultBaseEn,
    rarity:
      slotId.includes("Flask") || slotId.startsWith("charm") ? "magic" : "rare",
    runePt: "",
    priorityStatsPt: [],
    implicitsPt: [],
    explicitsPt: [],
    flavorPt: "",
  };
}

function normalizeSlotId(raw: string): CanonicalSlotId | null {
  const key = raw.trim().toLowerCase();
  const map: Record<string, CanonicalSlotId> = {
    talisman: "talisman",
    weapon: "weapon",
    offhand: "offhand",
    weapon2: "weapon2",
    offhand2: "offhand2",
    helmet: "helmet",
    body: "body",
    amulet: "amulet",
    ring1: "ring1",
    ring2: "ring2",
    gloves: "gloves",
    belt: "belt",
    boots: "boots",
    lifeflask: "lifeFlask",
    manaflask: "manaFlask",
    charm1: "charm1",
    charm2: "charm2",
    charm3: "charm3",
  };
  return map[key] ?? null;
}

function SlotSilhouette({ slotId }: { slotId: CanonicalSlotId }) {
  switch (slotId) {
    case "talisman":
      return <Sparkles className="h-5 w-5 text-amber-400/50" />;
    case "weapon":
    case "weapon2":
      return <Swords className="h-8 w-8 text-[#6b5c43]/40" />;
    case "offhand":
    case "offhand2":
      return <Shield className="h-8 w-8 text-[#6b5c43]/40" />;
    case "lifeFlask":
      return <FlaskConical className="h-6 w-6 text-rose-500/40" />;
    case "manaFlask":
      return <FlaskConical className="h-6 w-6 text-sky-500/40" />;
    case "charm1":
    case "charm2":
    case "charm3":
      return <Sparkles className="h-4 w-4 text-[#8c734b]/45" />;
    default:
      return (
        <span className="font-display text-[10px] uppercase tracking-widest text-[#8c7d65]/65">
          {SLOT_DEFS[slotId].shortPt.slice(0, 3)}
        </span>
      );
  }
}

export function GearPlannerEditor({
  activeAct,
  activeClassId,
  itemsBySlot,
  onItemsBySlotChange,
  isAuthenticated,
  activeSavedBuildId,
  isLoadedBuild,
  savedProfileBuilds,
  loadedBuildActGear,
  onImportedActGear,
}: {
  activeAct: ActStageId;
  activeClassId: string;
  itemsBySlot: Partial<Record<string, GearSlotRecommendation>>;
  onItemsBySlotChange: (
    next: Partial<Record<string, GearSlotRecommendation>>
  ) => void;
  isAuthenticated: boolean;
  activeSavedBuildId?: string;
  isLoadedBuild?: boolean;
  savedProfileBuilds: SavedProfileBuildOption[];
  loadedBuildName?: string;
  loadedBuildActGear?: Partial<
    Record<ActStageId, Partial<Record<string, GearSlotRecommendation>>>
  >;
  onImportedActGear?: (
    stageId: ActStageId,
    slots: Partial<Record<string, GearSlotRecommendation>>
  ) => void;
}) {
  useOfficialIconMapReady();
  const router = useRouter();
  const [selectedSlotId, setSelectedSlotId] =
    useState<CanonicalSlotId>("weapon");
  const [weaponSet, setWeaponSet] = useState<1 | 2>(1);
  const [editorTab, setEditorTab] = useState<EditorTab>("catalog");
  const [presetQuery, setPresetQuery] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("");
  const [catalogRarity, setCatalogRarity] =
    useState<CatalogRarityFilter>("all");
  const [runeSubFilter, setRuneSubFilter] = useState<RuneSubFilter>("");
  const [onlyCurrentSlot, setOnlyCurrentSlot] = useState(false);
  const [statsTab, setStatsTab] = useState<StatsTabFilter>("all");
  const [copiedTradeList, setCopiedTradeList] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pobImportInput, setPobImportInput] = useState("");
  const [importingPob, setImportingPob] = useState(false);
  const [pobError, setPobError] = useState<string | null>(null);
  const [undoGearSnapshot, setUndoGearSnapshot] = useState<{
    act: ActStageId;
    slots: Partial<Record<string, GearSlotRecommendation>>;
    count: number;
  } | null>(null);
  const [translatedNamesMap, setTranslatedNamesMap] = useState<
    Record<string, { namePt: string; baseTypeEn?: string; baseTypePt?: string }>
  >({});
  const [hoveredSlotPreview, setHoveredSlotPreview] = useState<{
    slotId: CanonicalSlotId;
    left: number;
    top: number;
  } | null>(null);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const previewCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const previewPopupRef = useRef<HTMLDivElement | null>(null);

  const clearPreviewCloseTimer = useCallback(() => {
    if (previewCloseTimerRef.current) {
      clearTimeout(previewCloseTimerRef.current);
      previewCloseTimerRef.current = null;
    }
  }, []);

  const scheduleCloseSlotPreview = useCallback(() => {
    clearPreviewCloseTimer();
    previewCloseTimerRef.current = setTimeout(() => {
      setHoveredSlotPreview(null);
      previewCloseTimerRef.current = null;
    }, 140);
  }, [clearPreviewCloseTimer]);

  const openSlotPreview = useCallback(
    (slotId: CanonicalSlotId, anchorEl: HTMLElement) => {
      const item = itemsBySlot[slotId];
      if (!item || (!item.itemNamePt.trim() && !item.itemNameEn.trim())) {
        return;
      }
      clearPreviewCloseTimer();
      const rect = anchorEl.getBoundingClientRect();
      const gap = 12;
      const popupWidth = Math.min(430, window.innerWidth - 24);
      const fitsRight = rect.right + gap + popupWidth <= window.innerWidth - 12;
      const left = fitsRight
        ? rect.right + gap
        : Math.max(12, rect.left - popupWidth - gap);
      const top = Math.max(12, Math.min(rect.top, window.innerHeight - 260));
      setHoveredSlotPreview({ slotId, left, top });
    },
    [itemsBySlot, clearPreviewCloseTimer]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearPreviewCloseTimer();
        setHoveredSlotPreview(null);
      }
    };
    const handleScroll = () => {
      setHoveredSlotPreview(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      clearPreviewCloseTimer();
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [clearPreviewCloseTimer]);

  useLayoutEffect(() => {
    if (!hoveredSlotPreview || !previewPopupRef.current) return;
    const popupRect = previewPopupRef.current.getBoundingClientRect();
    const maxTop = window.innerHeight - popupRect.height - 12;
    if (popupRect.bottom > window.innerHeight - 12) {
      const adjustedTop = Math.max(12, maxTop);
      if (Math.abs(adjustedTop - hoveredSlotPreview.top) > 2) {
        setHoveredSlotPreview((prev) =>
          prev ? { ...prev, top: adjustedTop } : null
        );
      }
    }
  }, [hoveredSlotPreview]);

  // Traduz automaticamente itens já salvos/importados cujo itemNamePt ainda está igual ao inglês
  useEffect(() => {
    const pending: Array<{
      slotId: string;
      nameEn: string;
      baseTypeEn?: string;
      rarity?: string;
    }> = [];

    for (const [, item] of Object.entries(itemsBySlot)) {
      if (!item) continue;
      const en = (item.itemNameEn || "").trim();
      const pt = (item.itemNamePt || "").trim();
      const baseEn = (item.baseTypeEn || "").trim();
      if (!en && !baseEn) continue;
      const needsTranslation = !pt || pt.toLowerCase() === en.toLowerCase();
      if (!needsTranslation) continue;
      const cacheKey = `${item.rarity}|${en.toLowerCase()}|${baseEn.toLowerCase()}`;
      if (translatedNamesMap[cacheKey]) continue;
      pending.push({
        slotId: cacheKey,
        nameEn: en || baseEn,
        baseTypeEn: baseEn || undefined,
        rarity: item.rarity,
      });
    }

    if (pending.length === 0) return;

    let active = true;
    fetch("/api/poe2/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: pending }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            resolved?: Record<
              string,
              { namePt: string; baseTypeEn?: string; baseTypePt?: string }
            >;
          } | null
        ) => {
          if (!active || !data?.resolved) return;
          setTranslatedNamesMap((prev) => ({ ...prev, ...data.resolved }));
        }
      )
      .catch(() => {
        // ignora falha de rede
      });

    return () => {
      active = false;
    };
  }, [itemsBySlot, translatedNamesMap]);

  const getDisplayNamePt = (item: GearSlotRecommendation): string => {
    const pt = (item.itemNamePt || "").trim();
    const en = (item.itemNameEn || "").trim();
    const baseEn = (item.baseTypeEn || "").trim();
    if (pt && pt.toLowerCase() !== en.toLowerCase()) return pt;
    const cacheKey = `${item.rarity}|${en.toLowerCase()}|${baseEn.toLowerCase()}`;
    const resolved = translatedNamesMap[cacheKey];
    if (resolved?.namePt) return resolved.namePt;
    return pt || en || baseEn;
  };

  const handleImportFromPoeNinja = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = pobImportInput.trim();
    if (raw.length < 5) return;
    setImportingPob(true);
    setPobError(null);
    try {
      const res = await fetch("/api/poe2/import-pob", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: raw }),
      });
      const data = (await res.json()) as {
        gearSlots?: GearSlotRecommendation[];
        sourceLabel?: string;
        matchedItemsCount?: number;
        unmatchedItems?: string[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.gearSlots)) {
        throw new Error(data.error || "Falha ao importar equipamentos.");
      }
      const next: Partial<Record<string, GearSlotRecommendation>> = {};
      for (const slot of data.gearSlots) {
        next[slot.slotId] = slot;
      }
      onItemsBySlotChange(next);
      onImportedActGear?.(activeAct, next);
      setUndoGearSnapshot(null);
      setPobImportInput("");
      const unmatched = Array.isArray(data.unmatchedItems)
        ? data.unmatchedItems
        : [];
      const fromSource = data.sourceLabel ? ` de ${data.sourceLabel}` : "";
      setStatusMessage(
        unmatched.length > 0
          ? `${data.gearSlots.length} equipamentos importados${fromSource} (${unmatched.length} fora do catálogo oficial: ${unmatched.slice(0, 3).join(", ")}).`
          : `${data.gearSlots.length} equipamentos importados${fromSource} e 100% validados no catálogo oficial! Clique em "Salvar no Perfil" para gravar.`
      );
      setTimeout(() => setStatusMessage(null), 5000);
    } catch (err) {
      setPobError(
        err instanceof Error
          ? err.message
          : "Não foi possível importar os equipamentos do link/código informado."
      );
    } finally {
      setImportingPob(false);
    }
  };

  const actMeta =
    POE2_ACT_STAGES.find((a) => a.id === activeAct) ?? POE2_ACT_STAGES[0];
  const classMeta = POE_CLASSES.find(
    (c) => c.id === activeClassId.toLowerCase()
  );
  const actRecommendation = useMemo(
    () => getActClassRecommendation(activeAct, activeClassId),
    [activeAct, activeClassId]
  );

  // Determina se a build atual foi carregada do perfil/importada ou está sendo criada do zero
  const isLoadedOrImportedBuild = Boolean(
    isLoadedBuild ||
      activeSavedBuildId ||
      (loadedBuildActGear && Object.keys(loadedBuildActGear).length > 0)
  );

  const applyActRecommendedKit = () => {
    if (isLoadedOrImportedBuild) return;

    // Salva backup dos itens atuais antes de alterar, permitindo desfazer em 1 clique
    const currentValidCount = Object.values(itemsBySlot).filter(
      (i) => i && (i.itemNamePt.trim() || i.itemNameEn.trim())
    ).length;
    if (currentValidCount > 0) {
      setUndoGearSnapshot({
        act: activeAct,
        slots: { ...itemsBySlot },
        count: currentValidCount,
      });
    }

    const next: Partial<Record<string, GearSlotRecommendation>> = {
      ...itemsBySlot,
    };

    // Build feita do zero: aplica os equipamentos recomendados do Ato
    for (const slot of actRecommendation.starterSlots) {
      next[slot.slotId] = slot;
    }
    onItemsBySlotChange(next);
    setStatusMessage(
      `Kit recomendado do ${actMeta.shortLabel} (${classMeta?.namePt ?? activeClassId}) aplicado!`
    );
    setTimeout(() => setStatusMessage(null), 3200);
  };

  const handleUndoKitChange = () => {
    if (!undoGearSnapshot) return;
    onItemsBySlotChange({ ...undoGearSnapshot.slots });
    setStatusMessage(
      `Restaurados os ${undoGearSnapshot.count} itens anteriores do ${actMeta.shortLabel}!`
    );
    setUndoGearSnapshot(null);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const activeWeaponSlot: CanonicalSlotId =
    weaponSet === 1 ? "weapon" : "weapon2";
  const activeOffhandSlot: CanonicalSlotId =
    weaponSet === 1 ? "offhand" : "offhand2";

  const currentItem = useMemo(
    () => itemsBySlot[selectedSlotId] ?? createEmptyItem(selectedSlotId),
    [itemsBySlot, selectedSlotId]
  );

  const hasCurrentItemContent = Boolean(
    currentItem.itemNamePt.trim() || currentItem.itemNameEn.trim()
  );

  // Lista de itens ativos no Paperdoll (respeitando o Weapon Set ativo I ou II)
  const activeEquippedItems = useMemo(() => {
    const ignoredWeapon = weaponSet === 1 ? "weapon2" : "weapon";
    const ignoredOffhand = weaponSet === 1 ? "offhand2" : "offhand";
    return Object.entries(itemsBySlot)
      .filter(([slotId, item]) => {
        if (!item) return false;
        if (slotId === ignoredWeapon || slotId === ignoredOffhand) return false;
        return Boolean(item.itemNamePt.trim() || item.itemNameEn.trim());
      })
      .map(([, item]) => item as GearSlotRecommendation);
  }, [itemsBySlot, weaponSet]);

  const gearSummary = useMemo(
    () => aggregateGearStats(activeEquippedItems),
    [activeEquippedItems]
  );

  const visibleEffects = useMemo(() => {
    switch (statsTab) {
      case "gains":
        return gearSummary.gains;
      case "losses":
        return gearSummary.losses;
      case "offense":
        return gearSummary.byCategory.offense;
      case "defense":
        return gearSummary.byCategory.defense;
      case "utility":
        return gearSummary.byCategory.utility;
      default:
        return gearSummary.allStats;
    }
  }, [gearSummary, statsTab]);

  const updateCurrentSlot = (patch: Partial<GearSlotRecommendation>) => {
    const base = itemsBySlot[selectedSlotId] ?? createEmptyItem(selectedSlotId);
    onItemsBySlotChange({
      ...itemsBySlot,
      [selectedSlotId]: {
        ...base,
        ...patch,
        slotId: selectedSlotId,
        slotLabelPt: SLOT_DEFS[selectedSlotId].labelPt,
      },
    });
  };

  const clearCurrentSlot = () => {
    const next = { ...itemsBySlot };
    delete next[selectedSlotId];
    onItemsBySlotChange(next);
  };

  const clearAllSlots = () => {
    const currentValidCount = Object.values(itemsBySlot).filter(
      (i) => i && (i.itemNamePt.trim() || i.itemNameEn.trim())
    ).length;
    if (currentValidCount > 0) {
      setUndoGearSnapshot({
        act: activeAct,
        slots: { ...itemsBySlot },
        count: currentValidCount,
      });
    }
    onItemsBySlotChange({});
    setStatusMessage(`Espaços do ${actMeta.shortLabel} limpos.`);
    setTimeout(() => setStatusMessage(null), 2200);
  };

  const [catalogItems, setCatalogItems] = useState<PlannerCatalogEntry[]>([]);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [catalogOffset, setCatalogOffset] = useState(0);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [rarityCounts, setRarityCounts] = useState({
    all: 0,
    normal: 0,
    magic: 0,
    rare: 0,
    unique: 0,
  });

  // Busca paginada no catálogo completo (/api/poe2/catalog)
  useEffect(() => {
    if (editorTab === "custom") return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setCatalogLoading(true);
      try {
        const isRunesTab = editorTab === "runes";
        const params = new URLSearchParams({
          kind: isRunesTab ? "rune" : "item",
          rarity: isRunesTab ? "all" : catalogRarity,
          limit: "24",
          offset: "0",
        });
        if (isRunesTab && runeSubFilter) {
          params.set("category", runeSubFilter);
        } else if (!isRunesTab && catalogCategory) {
          params.set("category", catalogCategory);
        }
        if (presetQuery.trim()) params.set("q", presetQuery.trim());
        if (!isRunesTab && onlyCurrentSlot) {
          params.set("slotId", selectedSlotId);
        }

        const res = await fetch(`/api/poe2/catalog?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          total: number;
          rarityCounts: {
            all: number;
            normal: number;
            magic: number;
            rare: number;
            unique: number;
          };
          items: PlannerCatalogEntry[];
        };
        setCatalogItems(data.items);
        setCatalogTotal(data.total);
        setCatalogOffset(data.items.length);
        setRarityCounts(data.rarityCounts);
      } catch {
        // abortado ou erro transitório
      } finally {
        setCatalogLoading(false);
      }
    }, 140);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    editorTab,
    catalogCategory,
    catalogRarity,
    runeSubFilter,
    presetQuery,
    onlyCurrentSlot,
    selectedSlotId,
  ]);

  const loadMoreCatalogItems = async () => {
    setCatalogLoading(true);
    try {
      const isRunesTab = editorTab === "runes";
      const params = new URLSearchParams({
        kind: isRunesTab ? "rune" : "item",
        rarity: isRunesTab ? "all" : catalogRarity,
        limit: "24",
        offset: String(catalogOffset),
      });
      if (isRunesTab && runeSubFilter) {
        params.set("category", runeSubFilter);
      } else if (!isRunesTab && catalogCategory) {
        params.set("category", catalogCategory);
      }
      if (presetQuery.trim()) params.set("q", presetQuery.trim());
      if (!isRunesTab && onlyCurrentSlot) {
        params.set("slotId", selectedSlotId);
      }

      const res = await fetch(`/api/poe2/catalog?${params.toString()}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        total: number;
        items: PlannerCatalogEntry[];
      };
      setCatalogItems((prev) => [...prev, ...data.items]);
      setCatalogTotal(data.total);
      setCatalogOffset((prev) => prev + data.items.length);
    } catch {
      // ignora
    } finally {
      setCatalogLoading(false);
    }
  };

  const hasActiveCatalogFilters = Boolean(
    catalogCategory ||
      catalogRarity !== "all" ||
      runeSubFilter ||
      onlyCurrentSlot ||
      presetQuery.trim()
  );

  const resetCatalogFilters = () => {
    setCatalogCategory("");
    setCatalogRarity("all");
    setRuneSubFilter("");
    setOnlyCurrentSlot(false);
    setPresetQuery("");
  };

  const applyCatalogEntry = (entry: PlannerCatalogEntry) => {
    if (entry.kind === "rune") {
      const summary = entry.explicitsPt[0]
        ? `${entry.namePt} (${entry.explicitsPt[0]})`
        : entry.namePt;
      updateCurrentSlot({ runePt: summary });
      setStatusMessage(`Engaste aplicado: ${entry.namePt}`);
      setTimeout(() => setStatusMessage(null), 2000);
      return;
    }

    updateCurrentSlot({
      itemNamePt: entry.namePt,
      itemNameEn: entry.nameEn,
      baseTypeEn: entry.baseTypeEn || entry.nameEn,
      rarity: entry.rarity,
      implicitsPt: entry.implicitsPt ?? [],
      explicitsPt: entry.explicitsPt,
      flavorPt: entry.flavorPt ?? "",
    });
  };

  const handleExportJson = () => {
    const data = Object.values(itemsBySlot).filter(
      (i): i is GearSlotRecommendation =>
        Boolean(i && (i.itemNamePt.trim() || i.itemNameEn.trim()))
    );
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "poe2-equipamentos.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const next: Partial<Record<string, GearSlotRecommendation>> = {};

        const extractFromSource = (src: unknown) => {
          if (Array.isArray(src)) {
            for (const entry of src) {
              const norm = normalizeImportedGearSlot(entry);
              if (norm) {
                const canonical = normalizeSlotId(norm.slotId);
                if (canonical) next[canonical] = { ...norm, slotId: canonical };
              }
            }
          } else if (src && typeof src === "object") {
            for (const [k, v] of Object.entries(src as Record<string, unknown>)) {
              const norm = normalizeImportedGearSlot(v, k);
              if (norm) {
                const canonical = normalizeSlotId(norm.slotId);
                if (canonical) next[canonical] = { ...norm, slotId: canonical };
              }
            }
          }
        };

        if (Array.isArray(parsed)) {
          extractFromSource(parsed);
        } else if (parsed && typeof parsed === "object") {
          const obj = parsed as Record<string, unknown>;
          if (obj.inventory_slots) {
            extractFromSource(obj.inventory_slots);
          } else if (obj.gearSlots) {
            extractFromSource(obj.gearSlots);
          } else if (obj.items) {
            extractFromSource(obj.items);
          } else if (obj.equipment) {
            extractFromSource(obj.equipment);
          } else if (
            obj.act_stages &&
            typeof obj.act_stages === "object"
          ) {
            const stages = obj.act_stages as Record<string, { gearSlots?: unknown }>;
            const targetStage =
              stages[activeAct] ??
              Object.values(stages).find(
                (s) => Array.isArray(s?.gearSlots) && s.gearSlots.length > 0
              );
            if (targetStage?.gearSlots) {
              extractFromSource(targetStage.gearSlots);
            }
          } else {
            extractFromSource(obj);
          }
        }

        const count = Object.keys(next).length;
        if (count === 0) {
          setStatusMessage(
            "Nenhum equipamento reconhecido no arquivo JSON/build."
          );
          setTimeout(() => setStatusMessage(null), 3200);
          return;
        }
        onItemsBySlotChange(next);
        setStatusMessage(
          `${count} equipamento(s) importado(s) do arquivo "${file.name}"!`
        );
        setTimeout(() => setStatusMessage(null), 3500);
      } catch {
        setStatusMessage("Arquivo JSON inválido.");
        setTimeout(() => setStatusMessage(null), 2600);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCopyTradeList = async () => {
    const lines = activeEquippedItems
      .filter((i) => i.itemNameEn.trim() || i.baseTypeEn.trim())
      .map(
        (i) =>
          `${i.slotLabelPt}: ${i.itemNameEn.trim() || i.baseTypeEn.trim()}`
      );
    if (lines.length === 0) return;
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedTradeList(true);
      setTimeout(() => setCopiedTradeList(false), 1800);
    } catch {
      // ignora
    }
  };

  const renderSlotButton = (
    slotId: CanonicalSlotId,
    className: string,
    compactLabel = false,
    flaskTint?: "life" | "mana"
  ) => {
    const item = itemsBySlot[slotId];
    const hasItem = Boolean(
      item && (item.itemNamePt.trim() || item.itemNameEn.trim())
    );
    const isSelected = selectedSlotId === slotId;
    const iconUrls =
      hasItem && item
        ? getItemIconUrls({
            nameEn: item.itemNameEn || item.baseTypeEn,
            baseTypeEn: item.baseTypeEn,
            slot: item.slotLabelPt,
            rarity: item.rarity,
          })
        : [];

    const rarityClass =
      hasItem && item
        ? RARITY_SLOT_GLOW[item.rarity]
        : "border-[#544630]/75 bg-[#09090e]/85 hover:border-[#8e7448]/90";

    const tintClass =
      !hasItem && flaskTint === "life"
        ? "bg-gradient-to-b from-[#210b0e]/60 to-[#09090e]/90"
        : !hasItem && flaskTint === "mana"
          ? "bg-gradient-to-b from-[#0b1526]/60 to-[#09090e]/90"
          : "";

    return (
      <button
        type="button"
        onClick={() => {
          setSelectedSlotId(slotId);
          setHoveredSlotPreview(null);
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse" && hasItem) {
            openSlotPreview(slotId, e.currentTarget);
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") {
            scheduleCloseSlotPreview();
          }
        }}
        aria-pressed={isSelected}
        aria-label={`Editar ${SLOT_DEFS[slotId].labelPt}`}
        className={`group relative flex flex-col items-center justify-center overflow-hidden border transition-all duration-150 ${rarityClass} ${tintClass} ${
          isSelected
            ? "ring-2 ring-[#f2bf43] ring-offset-1 ring-offset-[#0a0a0f]"
            : "hover:border-[#c8a355]"
        } ${className}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] border border-[#c8a355]/15 group-hover:border-[#c8a355]/35"
        />

        {hasItem && item?.runePt?.trim() && (
          <span
            title={`Engaste: ${item.runePt}`}
            className="pointer-events-none absolute right-1 top-1 z-10 h-2 w-2 rotate-45 border border-[#f2bf43] bg-[#f2bf43]/40 shadow-[0_0_6px_rgba(242,191,67,0.7)] sm:right-1.5 sm:top-1.5"
          />
        )}

        <div className="relative z-[1] flex h-full w-full items-center justify-center p-1 sm:p-2">
          {hasItem && item ? (
            <GameAssetImage
              urls={iconUrls}
              alt={item.itemNameEn || item.itemNamePt}
              fallbackKind="item"
              className="max-h-full max-w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)] transition-transform duration-150 group-hover:scale-105"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-0.5 opacity-80 transition group-hover:opacity-100">
              <SlotSilhouette slotId={slotId} />
              {!compactLabel && (
                <span className="hidden text-[9px] font-medium uppercase tracking-wider text-[#8c7d65] sm:inline">
                  {SLOT_DEFS[slotId].shortPt}
                </span>
              )}
            </div>
          )}
        </div>

        {hasItem && item && !compactLabel && (() => {
          const displayPt = getDisplayNamePt(item);
          const displayEn = (item.itemNameEn || item.baseTypeEn || "").trim();
          const showEnSubtitle =
            Boolean(displayEn) &&
            displayEn.toLowerCase() !== displayPt.toLowerCase();
          return (
            <span
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden flex-col items-center bg-gradient-to-t from-black/95 via-black/80 to-transparent px-1.5 pb-1 pt-3 text-center leading-tight sm:flex"
              title={showEnSubtitle ? `${displayPt} (${displayEn})` : displayPt}
            >
              <span
                className={`w-full truncate text-[10px] font-semibold ${RARITY_STYLES[item.rarity].text}`}
              >
                {displayPt}
              </span>
              {showEnSubtitle && (
                <span className="w-full truncate font-mono text-[8px] text-[#c7c2b6]/80">
                  ({displayEn})
                </span>
              )}
            </span>
          );
        })()}
      </button>
    );
  };

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-x-clip">
      {/* Barra de Ferramentas: Apenas Builds Salvas no Perfil */}
      <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#1b1b2b] p-3 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
          <span className="shrink-0 font-semibold text-[#f2bf43]">
            Builds do Perfil:
          </span>

          {!isAuthenticated ? (
            <Link
              href="/entrar?callbackUrl=/build-planner"
              className="rounded-lg border border-white/15 bg-[#12121f] px-3 py-1.5 text-xs text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
            >
              Entre para selecionar suas builds salvas
            </Link>
          ) : savedProfileBuilds.length === 0 ? (
            <span className="rounded-lg border border-white/10 bg-[#12121f] px-3 py-1.5 text-xs text-[#a9a9b8]">
              Nenhuma build salva no perfil ainda (salve na aba Árvore)
            </span>
          ) : (
            <select
              aria-label="Selecionar build salva no perfil"
              value={activeSavedBuildId ?? ""}
              onChange={(e) => {
                const id = e.target.value;
                router.push(
                  id ? `/build-planner?saved=${encodeURIComponent(id)}` : "/build-planner"
                );
              }}
              className="w-full min-w-0 max-w-full truncate rounded-lg border border-[#f2bf43]/40 bg-[#12121f] px-3 py-1.5 text-xs font-medium text-white focus:border-[#f2bf43] focus:outline-none sm:w-auto sm:max-w-[280px]"
            >
              <option value="">Rascunho atual (sem build vinculada)</option>
              {savedProfileBuilds.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}

          {statusMessage && (
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
              {statusMessage}
            </span>
          )}
        </div>

        <form
          onSubmit={handleImportFromPoeNinja}
          className="flex w-full flex-wrap items-center gap-2 border-t border-white/10 pt-2.5 sm:w-auto sm:border-t-0 sm:pt-0"
        >
          <input
            type="text"
            value={pobImportInput}
            onChange={(e) => {
              setPobImportInput(e.target.value);
              if (pobError) setPobError(null);
            }}
            placeholder="Link (poe.ninja, pobb.in, maxroll, pob.codes, poe2db, pastebin) ou código PoB2"
            title="Suporta poe.ninja, pobb.in, maxroll.gg/poe2/pob, pob.codes, poe2db.tw, Pastebin, Rentry, GitHub Raw, pob://, código PoB2 ou JSON .build"
            className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#12121f] px-2.5 py-1.5 text-[11px] text-white placeholder-[#7f7f94] focus:border-[#f2bf43] focus:outline-none sm:w-72 sm:flex-none"
          />
          <button
            type="submit"
            disabled={importingPob || pobImportInput.trim().length < 5}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#f2bf43]/45 bg-[#f2bf43]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {importingPob ? "Importando..." : "Importar Link / PoB2"}
          </button>
          {pobError && (
            <span className="w-full text-[11px] text-rose-300">{pobError}</span>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyTradeList}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#232333] px-2.5 py-1.5 text-[11px] font-medium text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
          >
            {copiedTradeList ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Lista EN copiada
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copiar Trade EN
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#232333] px-2.5 py-1.5 text-[11px] font-medium text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar JSON
          </button>

          <button
            type="button"
            onClick={clearAllSlots}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-medium text-rose-300 transition hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpar tudo
          </button>
        </div>
      </div>

      {/* Card Compacto de Recomendações do Ato & Classe */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#f2bf43]/25 bg-gradient-to-r from-[#1d1a26] via-[#181828] to-[#141422] p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#f2bf43]">
              {actMeta.labelPt}
            </span>
            <span className="font-mono text-[11px] text-[#a9a9b8]">
              {classMeta?.namePt ?? activeClassId} • {actMeta.levelRange}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-[#d4d4df]">
            <strong className="text-[#f2bf43]">Foco:</strong>{" "}
            {actRecommendation.weaponHintPt} •{" "}
            <strong className="text-[#ceced6]">Engaste:</strong>{" "}
            {actRecommendation.runeHintPt} •{" "}
            <strong className="text-[#ceced6]">Charm:</strong>{" "}
            {actRecommendation.charmHintPt}
          </p>
        </div>

        {!isLoadedOrImportedBuild && (
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <div className="flex flex-wrap items-center justify-end gap-2">
              {undoGearSnapshot && undoGearSnapshot.act === activeAct && (
                <button
                  type="button"
                  onClick={handleUndoKitChange}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 px-3 py-1.5 text-[11px] font-bold text-sky-300 transition hover:bg-sky-500/25"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Desfazer ({undoGearSnapshot.count} itens)
                </button>
              )}
              <button
                type="button"
                onClick={applyActRecommendedKit}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#f2bf43]/45 bg-[#f2bf43]/15 px-3 py-1.5 text-[11px] font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Aplicar kit do {actMeta.shortLabel}
              </button>
            </div>
            <span className="font-mono text-[10px] text-[#a9a9b8]">
              Build nova • itens recomendados
            </span>
          </div>
        )}
      </div>

      {/* Layout Principal: Mobile (Paperdoll -> Editor -> Stats) | Desktop xl (Esquerda: Paperdoll + Stats | Direita: Editor) */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1.08fr)_minmax(430px,0.92fr)] xl:gap-5">
        {/* BLOCO 1: PAPERDOLL INTERATIVO PoE 2 */}
        <div className="relative min-w-0 overflow-hidden rounded-xl border-2 border-[#6e5a3b] bg-[#0b0b10] p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] sm:p-5 xl:col-start-1 xl:row-start-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1.5 rounded-lg border border-[#9c804e]/35"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(128,104,64,0.16),transparent_62%),linear-gradient(180deg,#15151d_0%,#0b0b10_100%)]"
          />

          <div className="relative z-10 mx-auto max-w-[650px]">
            <p className="mb-2.5 text-center text-[11px] text-[#b4a894] sm:mb-3">
              <span className="sm:hidden">
                Toque em qualquer espaço para editar ou trocar o item logo abaixo.
              </span>
              <span className="hidden sm:inline">
                Passe o mouse sobre um item para ver a prévia in-game ou clique
                em qualquer espaço para editar, filtrar por raridade ou aplicar
                Runas e Núcleos d&apos;Alma.
              </span>
            </p>

            {/* 5 colunas fluidas no mobile (< sm) sem cortes; 6 colunas com Talismã lateral no sm+ */}
            <div className="grid grid-cols-[1.12fr_0.82fr_1.38fr_0.82fr_1.12fr] items-start gap-1.5 sm:grid-cols-[0.58fr_1.15fr_0.85fr_1.4fr_0.85fr_1.15fr] sm:gap-2.5">
              {/* COLUNA 0 (DESKTOP sm+): TALISMÃ */}
              <div className="hidden flex-col items-center pt-7 sm:flex">
                {renderSlotButton("talisman", "h-[154px] w-full", true)}
                <span className="mt-1 text-center font-mono text-[8px] uppercase tracking-widest text-[#8c7d65]">
                  Talismã
                </span>
              </div>

              {/* COLUNA 1: ARMA I / II */}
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
                {renderSlotButton(
                  activeWeaponSlot,
                  "aspect-[1/2.2] w-full sm:aspect-auto sm:h-[268px]"
                )}
              </div>

              {/* COLUNA 2: ANEL 1 -> LUVAS -> FRASCO DE VIDA */}
              <div className="flex min-w-0 flex-col items-center gap-2 pt-[74px] sm:gap-3 sm:pt-[164px]">
                {renderSlotButton(
                  "ring1",
                  "h-10 w-10 sm:h-16 sm:w-16",
                  true
                )}
                {renderSlotButton(
                  "gloves",
                  "mt-0.5 aspect-square w-full sm:mt-1 sm:aspect-auto sm:h-[110px]"
                )}
                {renderSlotButton(
                  "lifeFlask",
                  "aspect-[1/1.75] w-9 sm:aspect-auto sm:h-[106px] sm:w-[62px]",
                  true,
                  "life"
                )}
              </div>

              {/* COLUNA 3: ELMO -> PEITORAL -> CINTO -> 3 CHARMS */}
              <div className="flex min-w-0 flex-col items-center gap-2 sm:gap-3">
                {renderSlotButton(
                  "helmet",
                  "aspect-square w-[82%] max-w-[116px] sm:aspect-auto sm:h-[112px] sm:w-[116px]"
                )}
                {renderSlotButton(
                  "body",
                  "aspect-[1/1.4] w-[88%] max-w-[126px] sm:aspect-auto sm:h-[172px] sm:w-[126px]"
                )}
                {renderSlotButton(
                  "belt",
                  "h-9 w-full sm:h-[52px]",
                  true
                )}

                <div className="mt-0.5 w-full sm:mt-1">
                  <div className="grid grid-cols-3 gap-0.5 border border-[#5c4b30]/85 bg-[#08080c]/95 p-0.5 sm:gap-1 sm:p-1">
                    {(["charm1", "charm2", "charm3"] as const).map((cid) => (
                      <div key={cid}>
                        {renderSlotButton(
                          cid,
                          "h-11 w-full sm:h-[64px]",
                          true
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="mt-1 text-center font-mono text-[8px] uppercase tracking-wider text-[#8c7d65] sm:text-[9px] sm:tracking-widest">
                    Patuás (Charms)
                  </p>
                </div>
              </div>

              {/* COLUNA 4: AMULETO -> ANEL 2 -> BOTAS -> FRASCO DE MANA */}
              <div className="flex min-w-0 flex-col items-center gap-2 pt-[30px] sm:gap-3 sm:pt-[90px]">
                {renderSlotButton(
                  "amulet",
                  "h-10 w-10 sm:h-16 sm:w-16",
                  true
                )}
                {renderSlotButton(
                  "ring2",
                  "h-10 w-10 sm:h-16 sm:w-16",
                  true
                )}
                {renderSlotButton(
                  "boots",
                  "mt-0.5 aspect-square w-full sm:mt-1 sm:aspect-auto sm:h-[110px]"
                )}
                {renderSlotButton(
                  "manaFlask",
                  "aspect-[1/1.75] w-9 sm:aspect-auto sm:h-[106px] sm:w-[62px]",
                  true,
                  "mana"
                )}
              </div>

              {/* COLUNA 5: MÃO SECUNDÁRIA I / II */}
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
                {renderSlotButton(
                  activeOffhandSlot,
                  "aspect-[1/2.2] w-full sm:aspect-auto sm:h-[268px]"
                )}
              </div>
            </div>

            {/* Faixa compacta de Talismã exclusiva Mobile (< sm) para manter o grid principal em 5 colunas sem cortes */}
            <div className="mt-2.5 flex items-center justify-between gap-2.5 rounded-lg border border-[#5c4b30]/60 bg-[#0d0d16]/90 px-2.5 py-2 sm:hidden">
              <div className="flex min-w-0 items-center gap-2.5">
                {renderSlotButton("talisman", "h-11 w-11 shrink-0", true)}
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#f2bf43]">
                    Talismã (Metamorfose)
                  </p>
                  <p className="truncate text-[11px] text-[#a9a9b8]">
                    {itemsBySlot.talisman?.itemNamePt ||
                      itemsBySlot.talisman?.itemNameEn ||
                      "Toque para equipar talismã"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSlotId("talisman")}
                className="shrink-0 rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-2.5 py-1 text-[11px] font-semibold text-[#f2bf43]"
              >
                Editar
              </button>
            </div>
          </div>
        </div>

        {/* BLOCO 2: PAINEL DE EDIÇÃO DO SLOT (Logo abaixo do Paperdoll no mobile; Coluna Direita no desktop xl+) */}
        <div className="min-w-0 space-y-4 xl:col-start-2 xl:row-span-2 xl:row-start-1">
          <div className="overflow-hidden rounded-xl border border-[#6e5a3b]/55 bg-[#171726] shadow-xl">
            {/* Cabeçalho do Slot Selecionado + Resumo Compacto */}
            <div className="border-b border-white/10 bg-[#131320] px-3.5 py-3 sm:px-5 sm:py-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="font-display text-sm font-bold uppercase tracking-wider text-[#f2bf43]">
                    {SLOT_DEFS[selectedSlotId].labelPt}
                  </span>
                  <p className="break-words text-[11px] text-[#a9a9b8]">
                    {hasCurrentItemContent
                      ? `${getDisplayNamePt(currentItem)}${currentItem.itemNameEn && currentItem.itemNameEn.toLowerCase() !== getDisplayNamePt(currentItem).toLowerCase() ? ` (${currentItem.itemNameEn})` : ""} • ${RARITY_STYLES[currentItem.rarity].labelPt}`
                      : "Espaço vazio — escolha um item ou personalize"}
                  </p>
                </div>

                {hasCurrentItemContent && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMobilePreviewOpen(true)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-2.5 py-1 text-[11px] font-semibold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
                    >
                      <Eye className="h-3 w-3" />
                      Prévia
                    </button>
                    <button
                      type="button"
                      onClick={clearCurrentSlot}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3 w-3" />
                      Limpar
                    </button>
                  </div>
                )}
              </div>

              {/* 3 Abas Principais do Editor */}
              <div
                role="tablist"
                aria-label="Modo de edição do slot"
                className="mt-3 grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-[#0d0d17] p-1"
              >
                {(
                  [
                    {
                      id: "catalog",
                      label: "Equipamentos",
                      shortLabel: "Itens",
                      icon: <Shield className="h-3.5 w-3.5 shrink-0" />,
                    },
                    {
                      id: "runes",
                      label: "Runas & Engaste",
                      shortLabel: "Runas",
                      icon: <Gem className="h-3.5 w-3.5 shrink-0" />,
                    },
                    {
                      id: "custom",
                      label: "Personalizar",
                      shortLabel: "Editar",
                      icon: <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />,
                    },
                  ] as const
                ).map((tab) => {
                  const active = editorTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setEditorTab(tab.id)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition sm:py-1.5 ${
                        active
                          ? "bg-[#f2bf43] text-[#12121f] shadow-sm"
                          : "text-[#a9a9b8] hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      {tab.icon}
                      <span className="sm:hidden">{tab.shortLabel}</span>
                      <span className="hidden truncate sm:inline">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CONTEÚDO DA ABA 1: CATÁLOGO DE ITENS */}
            {editorTab === "catalog" && (
              <div className="space-y-3 p-4 sm:p-5">
                {/* Busca + 2 Selects Compactos (Subcategoria & Raridade) */}
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#a9a9b8]" />
                  <input
                    type="search"
                    value={presetQuery}
                    onChange={(e) => setPresetQuery(e.target.value)}
                    placeholder="Buscar item ou base (ex: Windscream, Solar Amulet, Wand)..."
                    className="w-full rounded-lg border border-white/10 bg-[#11111e] py-2 pl-9 pr-3 text-xs text-white placeholder-[#8d8da0] focus:border-[#f2bf43] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Filtrar por tipo de equipamento"
                    value={catalogCategory}
                    onChange={(e) => setCatalogCategory(e.target.value)}
                    className="w-full min-w-0 truncate rounded-lg border border-white/10 bg-[#11111e] px-2.5 py-2 text-xs text-[#e2e2ea] focus:border-[#f2bf43] focus:outline-none"
                  >
                    <option value="">Todos os tipos</option>
                    <optgroup label="Armas">
                      <option value="wand">Varinha (Wand)</option>
                      <option value="staff">Cajado / Bastão</option>
                      <option value="sword">Espada (Sword)</option>
                      <option value="mace">Maça (Mace)</option>
                      <option value="bow">Arco (Bow)</option>
                      <option value="crossbow">Besta (Crossbow)</option>
                      <option value="spear">Lança (Spear)</option>
                      <option value="dagger">Adaga (Dagger)</option>
                      <option value="sceptre">Cetro (Sceptre)</option>
                      <option value="talisman">Talismã (Talisman)</option>
                    </optgroup>
                    <optgroup label="Armaduras & Mão Secundária">
                      <option value="helmet">Capacete / Elmo</option>
                      <option value="body">Armadura Corporal</option>
                      <option value="gloves">Luvas</option>
                      <option value="boots">Botas</option>
                      <option value="shield">Escudo / Broquel</option>
                      <option value="focus">Foco (Focus)</option>
                      <option value="quiver">Aljava (Quiver)</option>
                    </optgroup>
                    <optgroup label="Acessórios & Consumíveis">
                      <option value="amulet">Amuleto</option>
                      <option value="ring">Anel</option>
                      <option value="belt">Cinto</option>
                      <option value="flask">Frasco (Flask)</option>
                      <option value="charm">Charm (Amuleto)</option>
                    </optgroup>
                  </select>

                  <select
                    aria-label="Filtrar por raridade"
                    value={catalogRarity}
                    onChange={(e) =>
                      setCatalogRarity(e.target.value as CatalogRarityFilter)
                    }
                    className="w-full min-w-0 truncate rounded-lg border border-white/10 bg-[#11111e] px-2.5 py-2 text-xs text-[#e2e2ea] focus:border-[#f2bf43] focus:outline-none"
                  >
                    <option value="all">
                      Todas raridades ({rarityCounts.all})
                    </option>
                    <option value="unique">
                      Único ({rarityCounts.unique})
                    </option>
                    <option value="rare">Raro ({rarityCounts.rare})</option>
                    <option value="magic">
                      Mágico ({rarityCounts.magic})
                    </option>
                    <option value="normal">
                      Normal / Base ({rarityCounts.normal})
                    </option>
                  </select>
                </div>

                {/* Linha discreta: compatibilidade com o slot + zerar filtros */}
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[#ceced6]">
                    <input
                      type="checkbox"
                      checked={onlyCurrentSlot}
                      onChange={(e) => setOnlyCurrentSlot(e.target.checked)}
                      className="rounded border-white/20 bg-[#1b1b2b] accent-[#f2bf43]"
                    />
                    <span>
                      Mostrar apenas compatíveis com{" "}
                      <strong className="text-[#f2bf43]">
                        {SLOT_DEFS[selectedSlotId].shortPt}
                      </strong>
                    </span>
                  </label>

                  {hasActiveCatalogFilters && (
                    <button
                      type="button"
                      onClick={resetCatalogFilters}
                      className="font-semibold text-[#f2bf43] hover:underline"
                    >
                      Zerar filtros
                    </button>
                  )}
                </div>

                {/* Lista de Itens com Ícones Individuais */}
                {catalogLoading && catalogItems.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#a9a9b8]">
                    Carregando catálogo PoE 2...
                  </p>
                ) : catalogItems.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-white/10 bg-[#11111e] p-6 text-center text-xs text-[#8d8da0]">
                    Nenhum item encontrado com esses filtros.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid max-h-[380px] grid-cols-1 gap-2 overflow-x-hidden overflow-y-auto pr-1 sm:grid-cols-2">
                      {catalogItems.map((entry) => {
                        const iconUrls = getItemIconUrls({
                          nameEn: entry.nameEn,
                          baseTypeEn: entry.baseTypeEn,
                          slot: entry.slot,
                          rarity: entry.rarity,
                        });
                        const rStyle = RARITY_STYLES[entry.rarity];
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => applyCatalogEntry(entry)}
                            className={`flex w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-lg border ${rStyle.border} bg-[#121220] p-2 text-left transition hover:bg-[#1e1e33]`}
                          >
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${rStyle.border} bg-[#0b0b13] p-1`}
                            >
                              <GameAssetImage
                                urls={iconUrls}
                                alt={entry.nameEn}
                                fallbackKind="item"
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p
                                className={`truncate text-xs font-bold ${rStyle.text}`}
                              >
                                {entry.namePt}
                              </p>
                              <p className="truncate font-mono text-[10px] text-[#a9a9b8]">
                                {entry.baseTypeEn &&
                                entry.baseTypeEn !== entry.nameEn
                                  ? `${entry.nameEn} • ${entry.baseTypeEn}`
                                  : entry.nameEn}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {catalogItems.length < catalogTotal && (
                      <div className="flex items-center justify-between border-t border-white/5 pt-2 text-[11px] text-[#a9a9b8]">
                        <span>
                          Mostrando {catalogItems.length} de {catalogTotal}
                        </span>
                        <button
                          type="button"
                          disabled={catalogLoading}
                          onClick={loadMoreCatalogItems}
                          className="rounded-md border border-white/15 bg-[#1b1b2b] px-3 py-1 font-semibold text-[#f2bf43] transition hover:border-[#f2bf43] disabled:opacity-50"
                        >
                          {catalogLoading ? "Carregando..." : "Carregar mais"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* CONTEÚDO DA ABA 2: RUNAS & NÚCLEOS D'ALMA */}
            {editorTab === "runes" && (
              <div className="space-y-3 p-4 sm:p-5">
                {currentItem.runePt?.trim() && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[#f2bf43]/35 bg-[#f2bf43]/10 px-3 py-2 text-xs text-[#f2bf43]">
                    <span className="truncate">
                      <strong>Engaste atual:</strong> {currentItem.runePt}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCurrentSlot({ runePt: "" })}
                      className="shrink-0 text-[11px] font-semibold text-rose-300 hover:underline"
                    >
                      Remover
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: "", label: "Todos" },
                        { id: "rune-only", label: "Runas Kalguuranas" },
                        { id: "soul-core", label: "Núcleos d'Alma" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id || "all-runes"}
                        type="button"
                        onClick={() => setRuneSubFilter(f.id)}
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                          runeSubFilter === f.id
                            ? "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                            : "border-white/10 bg-[#11111e] text-[#ceced6] hover:border-white/25"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {hasActiveCatalogFilters && (
                    <button
                      type="button"
                      onClick={resetCatalogFilters}
                      className="text-[11px] font-semibold text-[#f2bf43] hover:underline"
                    >
                      Zerar
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#a9a9b8]" />
                  <input
                    type="search"
                    value={presetQuery}
                    onChange={(e) => setPresetQuery(e.target.value)}
                    placeholder="Buscar Runa ou Núcleo d'Alma (ex: Ferro, Tacati, Quipolatl)..."
                    className="w-full rounded-lg border border-white/10 bg-[#11111e] py-2 pl-9 pr-3 text-xs text-white placeholder-[#8d8da0] focus:border-[#f2bf43] focus:outline-none"
                  />
                </div>

                <div className="grid max-h-[380px] grid-cols-1 gap-2 overflow-x-hidden overflow-y-auto pr-1 sm:grid-cols-2">
                  {catalogItems.map((entry) => {
                    const iconUrls = getItemIconUrls({
                      nameEn: entry.nameEn,
                      baseTypeEn: entry.baseTypeEn,
                      slot: entry.slot,
                      rarity: entry.rarity,
                    });
                    const rStyle = RARITY_STYLES[entry.rarity];
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => applyCatalogEntry(entry)}
                        className={`flex w-full min-w-0 items-start gap-2.5 overflow-hidden rounded-lg border ${rStyle.border} bg-[#121220] p-2 text-left transition hover:bg-[#1e1e33]`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${rStyle.border} bg-[#0b0b13] p-1`}
                        >
                          <GameAssetImage
                            urls={iconUrls}
                            alt={entry.nameEn}
                            fallbackKind="item"
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-xs font-bold ${rStyle.text}`}
                          >
                            {entry.namePt}
                          </p>
                          <p className="line-clamp-2 text-[10px] leading-snug text-[#a9a9b8]">
                            {entry.explicitsPt[0] ?? entry.nameEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <p className="text-[10px] text-[#8d8da0]">
                  No Path of Exile 2, Gemas ficam no painel de Habilidades; em
                  Equipamentos encaixam-se Runas e Núcleos d&apos;Alma.
                </p>
              </div>
            )}

            {/* CONTEÚDO DA ABA 3: EDIÇÃO MANUAL DE ATRIBUTOS */}
            {editorTab === "custom" && (
              <div className="space-y-3 p-4 sm:p-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#ceced6]">
                      Nome do Item (PT-BR)
                    </span>
                    <input
                      type="text"
                      value={currentItem.itemNamePt}
                      onChange={(e) =>
                        updateCurrentSlot({ itemNamePt: e.target.value })
                      }
                      placeholder="Ex: Varinha Rara de Arquimago"
                      className="w-full rounded-lg border border-white/10 bg-[#11111e] px-3 py-2 text-xs text-white placeholder-[#7f7f94] focus:border-[#f2bf43] focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#ceced6]">
                      Nome Oficial EN (Trade)
                    </span>
                    <input
                      type="text"
                      value={currentItem.itemNameEn}
                      onChange={(e) =>
                        updateCurrentSlot({ itemNameEn: e.target.value })
                      }
                      placeholder="Ex: Siphoning Wand ou Windscream"
                      className="w-full rounded-lg border border-white/10 bg-[#11111e] px-3 py-2 font-mono text-xs text-white placeholder-[#7f7f94] focus:border-[#f2bf43] focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#ceced6]">
                      Tipo Base (EN)
                    </span>
                    <input
                      type="text"
                      value={currentItem.baseTypeEn}
                      onChange={(e) =>
                        updateCurrentSlot({ baseTypeEn: e.target.value })
                      }
                      placeholder={SLOT_DEFS[selectedSlotId].defaultBaseEn}
                      className="w-full rounded-lg border border-white/10 bg-[#11111e] px-3 py-2 font-mono text-xs text-white placeholder-[#7f7f94] focus:border-[#f2bf43] focus:outline-none"
                    />
                  </label>

                  <div className="space-y-1 text-xs">
                    <span className="block font-medium text-[#ceced6]">
                      Raridade
                    </span>
                    <div className="grid grid-cols-4 gap-1">
                      {(["normal", "magic", "rare", "unique"] as const).map(
                        (r) => {
                          const active = currentItem.rarity === r;
                          return (
                            <button
                              key={r}
                              type="button"
                              onClick={() => updateCurrentSlot({ rarity: r })}
                              className={`rounded-md border px-1.5 py-2 text-[11px] font-semibold transition ${
                                active
                                  ? `${RARITY_STYLES[r].border} ${RARITY_STYLES[r].bg} ${RARITY_STYLES[r].text}`
                                  : "border-white/10 bg-[#11111e] text-[#a9a9b8] hover:text-white"
                              }`}
                            >
                              {RARITY_STYLES[r].labelPt}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <label className="block font-medium text-[#ceced6]">
                    Runa / Núcleo d&apos;Alma (Engaste)
                  </label>
                  <input
                    type="text"
                    list="poe2-rune-suggestions"
                    value={currentItem.runePt ?? ""}
                    onChange={(e) =>
                      updateCurrentSlot({ runePt: e.target.value })
                    }
                    placeholder="Ex: 2x Runa de Ferro (+20% ES) ou Núcleo d'Alma de Quipolatl"
                    className="w-full rounded-lg border border-white/10 bg-[#11111e] px-3 py-2 text-xs text-white placeholder-[#7f7f94] focus:border-[#f2bf43] focus:outline-none"
                  />
                  <datalist id="poe2-rune-suggestions">
                    {RUNE_SUGGESTIONS.map((r) => (
                      <option key={r} value={r} />
                    ))}
                  </datalist>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#ceced6]">
                      Implícitos (1 por linha)
                    </span>
                    <textarea
                      rows={3}
                      value={(currentItem.implicitsPt ?? []).join("\n")}
                      onChange={(e) =>
                        updateCurrentSlot({
                          implicitsPt: e.target.value
                            .split("\n")
                            .map((l) => l.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="+(10–15) de Espírito"
                      className="w-full rounded-lg border border-white/10 bg-[#11111e] px-3 py-2 text-xs text-white placeholder-[#7f7f94] focus:border-[#f2bf43] focus:outline-none"
                    />
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="font-medium text-[#ceced6]">
                      Modificadores / Atributos (1 por linha)
                    </span>
                    <textarea
                      rows={3}
                      value={currentItem.explicitsPt.join("\n")}
                      onChange={(e) =>
                        updateCurrentSlot({
                          explicitsPt: e.target.value
                            .split("\n")
                            .map((l) => l.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder={
                        "+4 ao nível de Gemas de Feitiço\n+160 de Mana Máxima"
                      }
                      className="w-full rounded-lg border border-white/10 bg-[#11111e] px-3 py-2 text-xs text-white placeholder-[#7f7f94] focus:border-[#f2bf43] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-[#ceced6]">
                    Prioridade de Status (separados por vírgula)
                  </span>
                  <input
                    type="text"
                    value={currentItem.priorityStatsPt.join(", ")}
                    onChange={(e) =>
                      updateCurrentSlot({
                        priorityStatsPt: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Vida Máxima, Resistências Elementais, Velocidade de Movimento"
                    className="w-full rounded-lg border border-white/10 bg-[#11111e] px-3 py-2 text-xs text-white placeholder-[#7f7f94] focus:border-[#f2bf43] focus:outline-none"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        {/* BLOCO 3: ATRIBUTOS & EFEITOS DERIVADOS TOTAIS DOS ITENS (abaixo do Editor no mobile; abaixo do Paperdoll no desktop xl+) */}
        <section className="min-w-0 space-y-4 rounded-xl border border-white/10 bg-[#141422] p-3.5 shadow-xl sm:p-4 xl:col-start-1 xl:row-start-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#d4d4df]">
              Atributos &amp; Efeitos Derivados (Itens — Set{" "}
              {weaponSet === 1 ? "I" : "II"})
            </h2>
            <span className="font-mono text-[11px] text-[#a9a9b8]">
              PoE 2 (1:2 / 1:5 / 1:2)
            </span>
          </div>

          {/* 3 Cards Coloridos: FOR / DES / INT */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
            <div className="rounded-xl border border-rose-500/35 bg-gradient-to-b from-[#2b151e] to-[#1a1017] p-2 text-center sm:p-3">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-rose-300">
                FOR (STR)
              </span>
              <p className="mt-1 font-mono text-lg font-extrabold text-white sm:text-2xl">
                +{gearSummary.str}
              </p>
              <div className="mt-1.5 border-t border-rose-500/20 pt-1 text-[10px] font-semibold text-rose-200 sm:mt-2 sm:pt-1.5 sm:text-[11px]">
                +{gearSummary.lifeFromStr} Vida Máx.
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/35 bg-gradient-to-b from-[#132920] to-[#0f1a18] p-2 text-center sm:p-3">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                DES (DEX)
              </span>
              <p className="mt-1 font-mono text-lg font-extrabold text-white sm:text-2xl">
                +{gearSummary.dex}
              </p>
              <div className="mt-1.5 border-t border-emerald-500/20 pt-1 text-[10px] font-semibold text-emerald-200 sm:mt-2 sm:pt-1.5 sm:text-[11px]">
                +{gearSummary.accuracyFromDex} Precisão
              </div>
            </div>

            <div className="rounded-xl border border-blue-500/35 bg-gradient-to-b from-[#14203a] to-[#101627] p-2 text-center sm:p-3">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-blue-300">
                INT
              </span>
              <p className="mt-1 font-mono text-lg font-extrabold text-white sm:text-2xl">
                +{gearSummary.int}
              </p>
              <div className="mt-1.5 border-t border-blue-500/20 pt-1 text-[10px] font-semibold text-blue-200 sm:mt-2 sm:pt-1.5 sm:text-[11px]">
                +{gearSummary.manaFromInt} Mana Máx.
              </div>
            </div>
          </div>

          {/* Bloco: EFEITOS DOS EQUIPAMENTOS */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-[#10101c] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white">
                Efeitos dos Equipamentos
              </h3>
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold">
                <span className="rounded border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                  +{gearSummary.gains.length}
                </span>
                <span className="rounded border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 text-rose-300">
                  -{gearSummary.losses.length}
                </span>
              </div>
            </div>

            {/* Abas de filtro de efeitos */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  {
                    id: "all",
                    label: `Todos (${gearSummary.allStats.length})`,
                  },
                  {
                    id: "gains",
                    label: `Ganhos (${gearSummary.gains.length})`,
                  },
                  {
                    id: "losses",
                    label: `Perdas (${gearSummary.losses.length})`,
                  },
                  {
                    id: "offense",
                    label: `Ofensivo (${gearSummary.byCategory.offense.length})`,
                  },
                  {
                    id: "defense",
                    label: `Defesa (${gearSummary.byCategory.defense.length})`,
                  },
                  {
                    id: "utility",
                    label: `Utilidade (${gearSummary.byCategory.utility.length})`,
                  },
                ] as const
              ).map((t) => {
                const active = statsTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStatsTab(t.id)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "border-[#f2bf43] bg-[#f2bf43]/15 text-[#f2bf43]"
                        : "border-white/10 bg-[#191929] text-[#ceced6] hover:border-white/25"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Lista de efeitos agregados */}
            {visibleEffects.length === 0 ? (
              <p className="rounded-lg border border-dashed border-white/10 bg-[#151524] p-4 text-center text-xs text-[#a9a9b8]">
                Equipe itens no inventário acima para ver a soma total de
                atributos e efeitos derivados.
              </p>
            ) : (
              <div className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
                {visibleEffects.map((stat) => {
                  const isLoss = stat.polarity === "loss";
                  return (
                    <div
                      key={stat.key}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                        isLoss
                          ? "border-rose-500/25 bg-rose-500/10 text-rose-100"
                          : "border-emerald-500/25 bg-emerald-500/10 text-emerald-100"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {isLoss ? (
                          <TrendingDown className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                        ) : (
                          <TrendingUp className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        )}
                        <span className="break-words leading-snug">
                          {stat.text}
                        </span>
                      </div>
                      {stat.count > 1 && (
                        <span className="shrink-0 rounded bg-black/40 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#ceced6]">
                          {stat.count}×
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bloco: ÚNICOS & RUNAS EQUIPADAS */}
          {(gearSummary.uniques.length > 0 || gearSummary.runes.length > 0) && (
            <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#10101c] p-3.5">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#d4d4df]">
                Únicos &amp; Runas Equipadas
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {gearSummary.uniques.map((u, idx) => (
                  <span
                    key={`u-${idx}`}
                    className="rounded-md border border-[#af6025]/50 bg-[#af6025]/15 px-2.5 py-1 text-[11px] font-semibold text-[#f59e0b]"
                  >
                    {u}
                  </span>
                ))}
                {gearSummary.runes.map((r, idx) => (
                  <span
                    key={`r-${idx}`}
                    className="rounded-md border border-[#f2bf43]/35 bg-[#f2bf43]/10 px-2.5 py-1 text-[11px] font-medium text-[#f2bf43]"
                  >
                    ◆ {r}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modal sob demanda de Prévia In-Game do Item Selecionado (ideal para Mobile e botão Prévia) */}
      {mobilePreviewOpen && hasCurrentItemContent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Prévia In-Game do Item"
          onClick={() => setMobilePreviewOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-white/15 bg-[#0c0c14] p-2.5 shadow-2xl"
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
                Prévia In-Game do Item
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditorTab("custom");
                    setMobilePreviewOpen(false);
                  }}
                  className="text-[11px] font-semibold text-[#f2bf43] hover:underline"
                >
                  Editar atributos →
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePreviewOpen(false)}
                  aria-label="Fechar prévia"
                  className="rounded-lg p-1 text-[#a9a9b8] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <ItemTooltipCard
              namePt={getDisplayNamePt(currentItem)}
              nameEn={currentItem.itemNameEn || currentItem.baseTypeEn}
              baseTypeEn={currentItem.baseTypeEn}
              rarity={currentItem.rarity}
              slot={SLOT_DEFS[selectedSlotId].labelPt}
              implicitsPt={currentItem.implicitsPt}
              explicitsPt={
                currentItem.explicitsPt.length > 0
                  ? currentItem.explicitsPt
                  : ["Adicione os modificadores na aba Personalizar."]
              }
              runePt={currentItem.runePt || undefined}
              flavorPt={currentItem.flavorPt || undefined}
              showTradeLink
            />
          </div>
        </div>
      )}

      {/* Popup flutuante de Prévia In-Game ao passar o mouse sobre o item */}
      {hoveredSlotPreview && (() => {
        const hoveredItem = itemsBySlot[hoveredSlotPreview.slotId];
        if (
          !hoveredItem ||
          (!hoveredItem.itemNamePt.trim() && !hoveredItem.itemNameEn.trim())
        ) {
          return null;
        }
        return (
          <div
            ref={previewPopupRef}
            role="tooltip"
            onMouseEnter={clearPreviewCloseTimer}
            onMouseLeave={scheduleCloseSlotPreview}
            style={{
              left: hoveredSlotPreview.left,
              top: hoveredSlotPreview.top,
              width: "min(430px, calc(100vw - 24px))",
            }}
            className="fixed z-50 max-h-[calc(100vh-24px)] overflow-y-auto rounded-xl border border-white/15 bg-[#0c0c14]/95 p-2 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-md"
          >
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
                Prévia In-Game do Item
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedSlotId(hoveredSlotPreview.slotId);
                  setEditorTab("custom");
                  setHoveredSlotPreview(null);
                }}
                className="text-[11px] font-semibold text-[#f2bf43] hover:underline"
              >
                Editar atributos →
              </button>
            </div>
            <ItemTooltipCard
              namePt={getDisplayNamePt(hoveredItem)}
              nameEn={hoveredItem.itemNameEn || hoveredItem.baseTypeEn}
              baseTypeEn={hoveredItem.baseTypeEn}
              rarity={hoveredItem.rarity}
              slot={SLOT_DEFS[hoveredSlotPreview.slotId].labelPt}
              implicitsPt={hoveredItem.implicitsPt}
              explicitsPt={
                hoveredItem.explicitsPt.length > 0
                  ? hoveredItem.explicitsPt
                  : ["Adicione os modificadores na aba Personalizar."]
              }
              runePt={hoveredItem.runePt || undefined}
              flavorPt={hoveredItem.flavorPt || undefined}
              showTradeLink
            />
          </div>
        );
      })()}
    </div>
  );
}
