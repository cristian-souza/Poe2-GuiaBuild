"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Flame,
  Filter,
  Layers,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { OFFICIAL_COMMUNITY_LINKS } from "@/data/poe2-catalog";
import {
  parseBuildSkillsList,
  parseMetadataGemId,
  serializeParsedSkillGroups,
  type ParsedSkillGroupItem,
  type Poe2BuildSkillEntry,
} from "@/lib/poe2-build-export";
import { getItemIconUrls } from "@/lib/poe2-assets";
import { useOfficialIconMapReady } from "@/lib/use-icon-map";
import {
  countSocketableSkillGroups,
  MAX_SKILL_GROUPS_POE2,
  MAX_SUPPORTS_PER_SKILL_POE2,
  lookupGemInCatalog,
  normalizeGemLookupKey,
  stripRomanTierSuffix,
  validateSkillGroupsIntegrity,
  type GemCatalogEntry,
  type SkillIntegrityReport,
} from "@/lib/poe2-skills-integrity";
import { translateClassNamePt } from "@/lib/poe2-tree-i18n";
import { GameAssetImage } from "./game-asset-image";

export function skillGroupsToBuildEntries(
  groups: ParsedSkillGroupItem[]
): Poe2BuildSkillEntry[] {
  return serializeParsedSkillGroups(groups);
}

interface GemsApiResponse {
  items: GemCatalogEntry[];
  total: number;
  counts: {
    all: number;
    gem: number;
    support: number;
    byAttribute: { STR: number; DEX: number; INT: number; SPIRIT: number };
    new101: number;
    modified101: number;
  };
  availableTags: string[];
}

const ATTR_STYLES: Record<
  string,
  { label: string; badge: string; border: string }
> = {
  STR: {
    label: "FOR",
    badge: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    border: "border-rose-500/35",
  },
  DEX: {
    label: "DES",
    badge: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    border: "border-emerald-500/35",
  },
  INT: {
    label: "INT",
    badge: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    border: "border-sky-500/35",
  },
  SPIRIT: {
    label: "ESP",
    badge: "border-[#f2bf43]/45 bg-[#f2bf43]/15 text-[#f2bf43]",
    border: "border-[#f2bf43]/40",
  },
};

function parseLevelInterval(
  value: string
): [number, number] | number | undefined {
  const normalized = value
    .replace(/^\s*(?:lv|lvl|nv\.?|nível)\s*/i, "")
    .replace(/[–—]/g, "-")
    .trim();
  const range = /^(\d+)\s*-\s*(\d+)$/.exec(normalized);
  if (range) return [Number(range[1]), Number(range[2])];
  const singleLevel = /^(\d+)\+?$/.exec(normalized);
  return singleLevel ? Number(singleLevel[1]) : undefined;
}

const TAG_LABELS_PT: Record<string, string> = {
  Spell: "Feitiço (Spell)",
  Attack: "Ataque (Attack)",
  Projectile: "Projétil (Projectile)",
  AoE: "Área (AoE)",
  Melee: "Corpo a Corpo (Melee)",
  Minion: "Lacaio (Minion)",
  Fire: "Fogo (Fire)",
  Cold: "Gelo (Cold)",
  Lightning: "Raio (Lightning)",
  Physical: "Físico (Physical)",
  Chaos: "Caos (Chaos)",
  Curse: "Maldição (Curse)",
  Buff: "Buff / Aura",
  Persistent: "Persistente (Espírito)",
  Shapeshift: "Metamorfose (Shapeshift)",
  Plant: "Planta (Plant)",
};

const TAG_PT_MAP: Record<string, string> = {
  spell: "Magia",
  attack: "Ataque",
  projectile: "Projétil",
  aoe: "Área",
  melee: "Corpo a Corpo",
  minion: "Lacaio",
  fire: "Fogo",
  cold: "Frio",
  lightning: "Eletricidade",
  physical: "Física",
  chaos: "Caos",
  curse: "Maldição",
  buff: "Bônus",
  persistent: "Recorrente",
  shapeshift: "Metamorfose",
  plant: "Planta",
  duration: "Duração",
  strike: "Golpe",
  slam: "Pancada",
  warcry: "Clamor",
  trigger: "Ativação",
  channelling: "Canalização",
  movement: "Deslocamento",
  nova: "Nova",
  mark: "Marca",
  aura: "Aura",
  herald: "Arauto",
  meta: "Meta",
  hazard: "Ameaça",
  grenade: "Granada",
  trap: "Armadilha",
  banner: "Estandarte",
  companion: "Companheiro",
  command: "Comando",
  detonator: "Detonação",
  payoff: "Retorno",
  totem: "Totem",
  summon: "Invocação",
  support: "Reforço",
  bow: "Arco",
  crossbow: "Besta",
  quarterstaff: "Bastão",
  spear: "Lança",
  sword: "Espada",
  mace: "Maça",
  undead: "Morto-vivo",
  sustained: "Sustentação",
  remnant: "Vestígio",
  orb: "Orbe",
  chaining: "Propagação",
};

function translateTagPt(tag: string): string {
  return TAG_PT_MAP[tag.trim().toLowerCase()] ?? tag;
}

function getGemVisualUrls(
  nameEn: string,
  catalogEntry?: GemCatalogEntry
): string[] {
  const canonicalName = catalogEntry?.nameEn || nameEn;
  const baseUrls = getItemIconUrls({
    nameEn: canonicalName,
    rarity: "gem",
    attribute: catalogEntry?.attribute ?? "INT",
    iconPath: catalogEntry?.iconPath,
  });
  return baseUrls;
}

export function SkillsPlannerPanel({
  groups,
  onChange,
  activeClassId = "",
  availableSpirit,
  spiritFromGear = 0,
  onIntegritySync,
}: {
  groups: ParsedSkillGroupItem[];
  onChange: (next: ParsedSkillGroupItem[]) => void;
  activeClassId?: string;
  availableSpirit?: number;
  spiritFromGear?: number;
  onIntegritySync?: (payload: {
    integrity: SkillIntegrityReport;
    catalogMap: Map<string, GemCatalogEntry>;
  }) => void;
}) {
  // Grupo selecionado como alvo para engastar Gemas de Suporte
  useOfficialIconMapReady();
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    groups[0]?.id ?? null
  );
  const [copiedGem, setCopiedGem] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    type: "info" | "error";
    text: string;
  } | null>(null);
  const [showIssuesList, setShowIssuesList] = useState(true);
  const [mobileView, setMobileView] = useState<"skills" | "catalog">("skills");
  const [socketingTarget, setSocketingTarget] = useState<{
    groupId: string;
    slotIndex: number | null;
  } | null>(null);

  const startSocketing = (groupId: string, slotIndex: number | null = null) => {
    setSelectedGroupId(groupId);
    setSocketingTarget({ groupId, slotIndex });
    setCatalogKind("support");
    setMobileView("catalog");
  };

  const cancelSocketing = () => {
    setSocketingTarget(null);
    setMobileView("skills");
    setCatalogKind("gem");
  };

  // Estado dos filtros do catálogo de Gemas & Suportes
  const [catalogKind, setCatalogKind] = useState<"gem" | "support">("gem");
  const [prioritizeClassAffinity, setPrioritizeClassAffinity] =
    useState<boolean>(Boolean(activeClassId));
  const [attrFilter, setAttrFilter] = useState<
    "all" | "STR" | "DEX" | "INT" | "SPIRIT"
  >("all");
  const [tagFilter, setTagFilter] = useState<string>("");
  const [patchFilter, setPatchFilter] = useState<"all" | "new" | "changed">(
    "all"
  );
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [limit, setLimit] = useState(36);

  const activeClassPt = activeClassId
    ? translateClassNamePt(activeClassId)
    : "";

  // Reativa a priorização por afinidade ao trocar de classe na Árvore de Habilidades
  useEffect(() => {
    if (activeClassId) {
      setPrioritizeClassAffinity(true);
      setLimit(36);
    }
  }, [activeClassId]);

  // Dados carregados da API /api/poe2/gems
  const [catalogData, setCatalogData] = useState<GemsApiResponse | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  // Cache de metadados do catálogo para todas as gemas/suportes presentes na build (validação de integridade!)
  const [resolvedCatalogMap, setResolvedCatalogMap] = useState<
    Map<string, GemCatalogEntry>
  >(() => new Map());

  // Entrada manual opcional (caso queira digitar nome fora do catálogo)
  const [manualOpen, setManualOpen] = useState(false);
  const [manualGemName, setManualGemName] = useState("");

  // Mantém selectedGroupId sincronizado quando grupos mudam
  useEffect(() => {
    if (groups.length === 0) {
      setSelectedGroupId(null);
      return;
    }
    if (!selectedGroupId || !groups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupId(groups[0].id);
    }
  }, [groups, selectedGroupId]);

  // Debounce da busca
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setLimit(36);
    }, 180);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Busca no catálogo /api/poe2/gems
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoadingCatalog(true);

    const qs = new URLSearchParams({
      kind: catalogKind,
      attribute: attrFilter,
      patchFilter,
      limit: String(limit),
      offset: "0",
    });
    if (activeClassId) {
      qs.set("classId", activeClassId);
      if (prioritizeClassAffinity) qs.set("classAffinity", "1");
    }
    if (tagFilter) qs.set("tag", tagFilter);
    if (debouncedSearch) qs.set("q", debouncedSearch);

    fetch(`/api/poe2/gems?${qs.toString()}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: GemsApiResponse) => {
        if (!active) return;
        setCatalogData(data);
        if (Array.isArray(data.items) && data.items.length > 0) {
          setResolvedCatalogMap((prev) => {
            const next = new Map(prev);
            for (const entry of data.items) {
              const kEn = normalizeGemLookupKey(entry.nameEn);
              const kPt = normalizeGemLookupKey(entry.namePt);
              const baseEn = stripRomanTierSuffix(kEn);
              if (kEn) next.set(kEn, entry);
              if (kPt) next.set(kPt, entry);
              if (baseEn && !next.has(baseEn)) next.set(baseEn, entry);
            }
            return next;
          });
        }
      })
      .catch(() => {
        // ignora abort
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    catalogKind,
    attrFilter,
    tagFilter,
    patchFilter,
    debouncedSearch,
    limit,
    activeClassId,
    prioritizeClassAffinity,
  ]);

  // Resolve todas as gemas/suportes atuais da build contra o catálogo oficial para integridade
  const buildGemNamesSignature = useMemo(() => {
    const names: string[] = [];
    for (const g of groups) {
      if (g.activeNameEn) names.push(g.activeNameEn);
      for (const s of g.supports) {
        if (s.nameEn) names.push(s.nameEn);
      }
    }
    return Array.from(new Set(names)).sort().join("|");
  }, [groups]);

  useEffect(() => {
    if (!buildGemNamesSignature) return;
    const names = buildGemNamesSignature.split("|").filter(Boolean);
    const missing = names.filter((n) => !lookupGemInCatalog(resolvedCatalogMap, n));
    if (missing.length === 0) return;

    let active = true;
    fetch("/api/poe2/gems", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ names: missing }),
    })
      .then((r) => r.json())
      .then((data: { resolved?: Record<string, GemCatalogEntry> }) => {
        if (!active || !data.resolved) return;
        setResolvedCatalogMap((prev) => {
          const next = new Map(prev);
          for (const [key, entry] of Object.entries(data.resolved!)) {
            next.set(key, entry);
          }
          return next;
        });
      })
      .catch(() => {
        // silencioso
      });

    return () => {
      active = false;
    };
  }, [buildGemNamesSignature, resolvedCatalogMap]);

  // Relatório de Integridade em tempo real (sincronizado com Espírito real dos equipamentos e árvore)
  const integrity = useMemo(
    () =>
      validateSkillGroupsIntegrity(groups, resolvedCatalogMap, {
        availableSpirit,
      }),
    [groups, resolvedCatalogMap, availableSpirit]
  );

  useEffect(() => {
    onIntegritySync?.({ integrity, catalogMap: resolvedCatalogMap });
  }, [integrity, resolvedCatalogMap, onIntegritySync]);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) ?? null,
    [groups, selectedGroupId]
  );

  const notify = (type: "info" | "error", text: string) => {
    setActionNotice({ type, text });
    setTimeout(() => setActionNotice(null), 3500);
  };

  // Adicionar Gema Ativa (do catálogo ou manual)
  const handleAddActiveGem = (entry: {
    id: string;
    nameEn: string;
    namePt: string;
  }) => {
    if (countSocketableSkillGroups(groups) >= MAX_SKILL_GROUPS_POE2) {
      notify(
        "error",
        `Limite atingido: no Path of Exile 2 você pode equipar no máximo ${MAX_SKILL_GROUPS_POE2} habilidades ativas.`
      );
      return;
    }

    const nextGroup: ParsedSkillGroupItem = {
      id: `sk-${Date.now()}-${entry.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      activeId: entry.nameEn,
      activeNameEn: entry.nameEn,
      activeNamePt: entry.namePt,
      supports: [],
    };
    onChange([...groups, nextGroup]);
    setSelectedGroupId(nextGroup.id);
    notify("info", `Habilidade "${entry.namePt}" adicionada à build!`);
  };

  // Engastar Gema de Suporte na habilidade selecionada (com validação oficial PoE 2!)
  const handleSocketSupportGem = (
    entry: { id: string; nameEn: string; namePt: string },
    targetId?: string
  ) => {
    const groupId = targetId ?? selectedGroupId;
    const target = groups.find((g) => g.id === groupId);
    if (!target) {
      notify(
        "error",
        "Adicione ou selecione uma Habilidade Ativa à esquerda antes de engastar um suporte."
      );
      return;
    }

    if (target.supports.length >= MAX_SUPPORTS_PER_SKILL_POE2) {
      notify(
        "error",
        `"${target.activeNamePt}" já atingiu o máximo de ${MAX_SUPPORTS_PER_SKILL_POE2} Gemas de Suporte (6-link PoE 2).`
      );
      return;
    }

    const supBaseKey = stripRomanTierSuffix(
      normalizeGemLookupKey(entry.nameEn || entry.namePt)
    );
    const alreadyInThisSkill = target.supports.some(
      (s) =>
        stripRomanTierSuffix(normalizeGemLookupKey(s.nameEn || s.namePt)) ===
        supBaseKey
    );
    if (alreadyInThisSkill) {
      notify(
        "error",
        `"${entry.namePt}" já está engastado em "${target.activeNamePt}". Uma mesma habilidade não pode receber o mesmo suporte duplicado.`
      );
      return;
    }

    onChange(
      groups.map((g) =>
        g.id === target.id
          ? {
              ...g,
              supports: [
                ...g.supports,
                {
                  id: entry.nameEn,
                  nameEn: entry.nameEn,
                  namePt: entry.namePt,
                },
              ],
            }
          : g
      )
    );
    notify("info", `"${entry.namePt}" engastado em ${target.activeNamePt}!`);
  };

  const handleRemoveGroup = (id: string) => {
    onChange(groups.filter((g) => g.id !== id));
  };

  const handleMoveGroup = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= groups.length) return;
    const copy = [...groups];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    onChange(copy);
  };

  const handleRemoveSupport = (groupId: string, supIdx: number) => {
    onChange(
      groups.map((g) =>
        g.id === groupId
          ? { ...g, supports: g.supports.filter((_, i) => i !== supIdx) }
          : g
      )
    );
  };

  const handleLevelRangeChange = (groupId: string, levelRange: string) => {
    const levelInterval = parseLevelInterval(levelRange);
    onChange(
      groups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              levelRange: levelRange || undefined,
              levelInterval,
            }
          : g
      )
    );
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = manualGemName.trim();
    if (raw.length < 2) return;
    const { nameEn, namePt } = parseMetadataGemId(raw);
    if (catalogKind === "gem") {
      handleAddActiveGem({ id: raw, nameEn, namePt });
    } else {
      handleSocketSupportGem({ id: raw, nameEn, namePt });
    }
    setManualGemName("");
  };

  const handleCopy = async (nameEn: string) => {
    try {
      await navigator.clipboard.writeText(nameEn);
      setCopiedGem(nameEn);
      setTimeout(() => setCopiedGem(null), 1500);
    } catch {
      // ignora
    }
  };

  const handleExportSkillsJson = () => {
    const payload = {
      skills: skillGroupsToBuildEntries(groups),
      groups,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "poe2-skills.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportSkillsJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        let imported: ParsedSkillGroupItem[] = [];

        if (Array.isArray(parsed)) {
          // Pode ser ParsedSkillGroupItem[] ou Poe2BuildSkillEntry[]
          if (
            parsed.length > 0 &&
            parsed[0] &&
            typeof parsed[0] === "object" &&
            "activeNameEn" in parsed[0]
          ) {
            imported = parsed as ParsedSkillGroupItem[];
          } else {
            imported = parseBuildSkillsList(parsed);
          }
        } else if (parsed && typeof parsed === "object") {
          const obj = parsed as Record<string, unknown>;
          if (Array.isArray(obj.groups) && obj.groups.length > 0) {
            imported = obj.groups as ParsedSkillGroupItem[];
          } else if (Array.isArray(obj.skills)) {
            imported = parseBuildSkillsList(obj.skills);
          }
        }

        if (imported.length === 0) {
          notify(
            "error",
            `Nenhuma habilidade encontrada no arquivo "${file.name}".`
          );
          return;
        }

        onChange(imported);
        setSelectedGroupId(imported[0]?.id ?? null);
        notify(
          "info",
          `${imported.length} habilidade(s) importada(s) do arquivo "${file.name}"!`
        );
      } catch {
        notify("error", "Arquivo JSON inválido. Verifique o formato do arquivo.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const resetFilters = () => {
    setAttrFilter("all");
    setTagFilter("");
    setPatchFilter("all");
    setPrioritizeClassAffinity(false);
    setSearchInput("");
    setDebouncedSearch("");
    setLimit(36);
  };

  const visibleCatalogItems = catalogData?.items ?? [];

  const hasActiveFilters =
    attrFilter !== "all" ||
    Boolean(tagFilter) ||
    patchFilter !== "all" ||
    Boolean(searchInput.trim());

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-x-clip">
      {/* Cabeçalho + Painel de Integridade PoE 2 */}
      <div className="rounded-xl border border-white/10 bg-[#1b1b2b] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-[#f2bf43]">
              <Flame className="h-4 w-4" />
              Editor de Gemas de Habilidade &amp; Suportes
            </h2>
            <p className="mt-0.5 text-xs text-[#a9a9b8]">
              Catálogo oficial PoE 2 (Patch 1.0.1)
              {activeClassPt ? ` • Classe ativa: ${activeClassPt}` : ""} •
              Regras oficiais de engaste (até 9 ativas, 5 suportes por habilidade;
              suportes podem ser reutilizados em habilidades diferentes).{" "}
              <a
                href={OFFICIAL_COMMUNITY_LINKS.patch101PostBr}
                target="_blank"
                rel="noreferrer"
                className="text-[#f2bf43] underline decoration-[#f2bf43]/40 underline-offset-2 hover:text-white"
              >
                Notas oficiais
              </a>
            </p>
          </div>

          {/* Métricas + Exportar JSON + Status de Integridade */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {groups.length > 0 && (
              <button
                type="button"
                onClick={handleExportSkillsJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#12121f] px-2.5 py-1 text-[11px] font-medium text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar JSON
              </button>
            )}

            <span className="rounded-lg border border-white/10 bg-[#12121f] px-2.5 py-1 font-mono text-[11px] text-[#e2e2ea]">
              Ativas:{" "}
              <strong
                className={
                  countSocketableSkillGroups(groups) > MAX_SKILL_GROUPS_POE2
                    ? "text-rose-400"
                    : "text-[#f2bf43]"
                }
              >
                {countSocketableSkillGroups(groups)}/{MAX_SKILL_GROUPS_POE2}
              </strong>
            </span>
            <span className="rounded-lg border border-white/10 bg-[#12121f] px-2.5 py-1 font-mono text-[11px] text-[#e2e2ea]">
              Suportes únicos:{" "}
              <strong className="text-emerald-300">
                {integrity.uniqueSupportsCount}
              </strong>
            </span>
            {(integrity.estimatedSpiritCost > 0 || (availableSpirit ?? 0) > 0) && (() => {
              const cap = availableSpirit ?? 100;
              const deficit = integrity.estimatedSpiritCost > cap;
              return (
                <span
                  title={
                    spiritFromGear > 0
                      ? `Espírito disponível: ${cap} (+${spiritFromGear} vindos dos seus equipamentos) • Reservado pelas habilidades: ${integrity.estimatedSpiritCost}`
                      : `Espírito disponível: ${cap} • Reservado pelas habilidades: ${integrity.estimatedSpiritCost}`
                  }
                  className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] ${
                    deficit
                      ? "border-rose-500/45 bg-rose-500/15 text-rose-300"
                      : "border-[#f2bf43]/35 bg-[#f2bf43]/10 text-[#f2bf43]"
                  }`}
                >
                  Espírito:{" "}
                  <strong>
                    {integrity.estimatedSpiritCost}/{cap}
                  </strong>
                  {spiritFromGear > 0 && (
                    <span className="ml-1 text-[10px] text-emerald-300">
                      (+{spiritFromGear} equip.)
                    </span>
                  )}
                </span>
              );
            })()}

            <button
              type="button"
              onClick={() => setShowIssuesList((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                integrity.errorCount > 0
                  ? "border-rose-500/45 bg-rose-500/15 text-rose-300"
                  : integrity.warningCount > 0
                    ? "border-amber-500/45 bg-amber-500/15 text-amber-300"
                    : "border-emerald-500/45 bg-emerald-500/15 text-emerald-300"
              }`}
            >
              {integrity.errorCount > 0 ? (
                <>
                  <AlertCircle className="h-3.5 w-3.5" />
                  {integrity.errorCount} erro(s)
                  {integrity.warningCount > 0
                    ? ` • ${integrity.warningCount} aviso(s)`
                    : ""}
                </>
              ) : integrity.warningCount > 0 ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {integrity.warningCount} aviso(s) de integridade
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Integridade PoE 2 OK
                </>
              )}
            </button>
          </div>
        </div>

        {/* Lista de Erros / Avisos de Integridade */}
        {showIssuesList && integrity.issues.length > 0 && (
          <div
            role="region"
            aria-label="Alertas de integridade das gemas"
            className="mt-3 space-y-1.5 border-t border-white/10 pt-3"
          >
            {integrity.issues.map((issue) => (
              <div
                key={issue.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                  issue.severity === "error"
                    ? "border-rose-500/35 bg-rose-500/10 text-rose-200"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-200"
                }`}
              >
                <div className="flex items-start gap-2">
                  {issue.severity === "error" ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  )}
                  <div>
                    <p className="font-semibold">{issue.titlePt}</p>
                    <p className="text-[11px] opacity-90">{issue.detailPt}</p>
                  </div>
                </div>

                {issue.groupId && typeof issue.supportIndex === "number" && (
                  <button
                    type="button"
                    onClick={() =>
                      handleRemoveSupport(issue.groupId!, issue.supportIndex!)
                    }
                    className="rounded-md border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-100 transition hover:bg-rose-500 hover:text-white"
                  >
                    Remover suporte
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Feedback de ação (sucesso / bloqueio de regra) */}
      {actionNotice && (
        <div
          role={actionNotice.type === "error" ? "alert" : "status"}
          className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
            actionNotice.type === "error"
              ? "border-rose-500/40 bg-rose-500/15 text-rose-200"
              : "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
          }`}
        >
          {actionNotice.text}
        </div>
      )}

      {/* Alternador Mobile (< lg) entre Minhas Habilidades e Catálogo — evita rolar 2000px para engastar suportes */}
      <div
        role="tablist"
        aria-label="Alternar entre suas habilidades e o catálogo"
        className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-[#141422] p-1 lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === "skills"}
          onClick={() => setMobileView("skills")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
            mobileView === "skills"
              ? "bg-[#343449] text-[#f2bf43] shadow-sm"
              : "text-[#a9a9b8] hover:text-white"
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          Minhas Skills ({countSocketableSkillGroups(groups)}/{MAX_SKILL_GROUPS_POE2})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === "catalog"}
          onClick={() => setMobileView("catalog")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
            mobileView === "catalog"
              ? "bg-[#f2bf43] text-[#12121f] shadow-sm"
              : "text-[#a9a9b8] hover:text-white"
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
          Catálogo ({catalogKind === "gem" ? "Ativas" : "Suportes"})
        </button>
      </div>

      {/* Layout Principal em 2 Colunas: Esquerda (Suas Habilidades) | Direita (Catálogo com Filtros) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr]">
        {/* COLUNA ESQUERDA: Habilidades Ativas & Engastes de Suporte da Build */}
        <section
          aria-label="Habilidades configuradas na build"
          className={`min-w-0 space-y-3 ${mobileView === "skills" ? "block" : "hidden lg:block"}`}
        >
          {groups.length === 0 ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#151523] p-6 text-center sm:min-h-[360px] sm:p-8">
              <Flame className="mb-3 h-10 w-10 text-[#f2bf43]/60" />
              <p className="font-display text-base font-bold text-white">
                Nenhuma gema cadastrada nesta build ainda
              </p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-[#a9a9b8]">
                Selecione suas <strong>Gemas Ativas</strong> no catálogo
                (ou importe um arquivo <code>.build</code>) e depois toque em
                qualquer espaço livre de suporte para engastar até 5 Gemas de
                Suporte por habilidade.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCatalogKind("gem");
                  setMobileView("catalog");
                }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#f2bf43] px-4 py-2.5 text-xs font-bold text-[#12121f] transition hover:bg-[#f7cd63]"
              >
                <Plus className="h-4 w-4" />
                Explorar Gemas Ativas no Catálogo
              </button>
            </div>
          ) : (
            groups.map((group, gIdx) => {
              const isSelected = group.id === selectedGroupId;
              const activeMeta = lookupGemInCatalog(
                resolvedCatalogMap,
                group.activeNameEn || group.activeNamePt
              );
              const attrStyle =
                ATTR_STYLES[activeMeta?.attribute ?? "INT"] ?? ATTR_STYLES.INT;
              const activeUrls = getGemVisualUrls(
                group.activeNameEn,
                activeMeta
              );
              const groupIssues = integrity.issues.filter(
                (i) => i.groupId === group.id
              );
              const hasGroupError = groupIssues.some(
                (i) => i.severity === "error"
              );
              const emptySlotsCount = Math.max(
                0,
                MAX_SUPPORTS_PER_SKILL_POE2 - group.supports.length
              );
              const resolvedSupports = group.supports.map((sup) => ({
                sup,
                meta: lookupGemInCatalog(
                  resolvedCatalogMap,
                  sup.nameEn || sup.namePt
                ),
              }));

              const isSocketingThisGroup =
                socketingTarget?.groupId === group.id;

              return (
                <div
                  key={group.id}
                  onClick={() => setSelectedGroupId(group.id)}
                  className={`cursor-pointer rounded-xl border p-4 transition-all duration-150 ${
                    hasGroupError
                      ? isSelected
                        ? "border-rose-400 bg-[#221526] ring-2 ring-[#f2bf43]/55 shadow-[0_0_22px_rgba(242,191,67,0.14)]"
                        : "border-rose-500/50 bg-[#1c1320] hover:border-rose-400/80 hover:bg-[#221526]"
                      : isSelected
                        ? "border-[#f2bf43] bg-gradient-to-br from-[#231f37] via-[#1b1b30] to-[#151526] ring-2 ring-[#f2bf43]/55 shadow-[0_0_24px_rgba(242,191,67,0.16)]"
                        : "border-white/10 bg-[#151524] hover:border-[#f2bf43]/55 hover:bg-[#1c1c31] hover:shadow-md hover:shadow-black/30"
                  }`}
                >
                  {/* Cabeçalho da Gema Ativa */}
                  <div className="flex flex-col gap-2 border-b border-white/10 pb-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedGroupId(group.id);
                      }}
                      className="flex w-full min-w-0 items-center gap-3 text-left sm:w-auto sm:flex-1"
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border bg-[#0d111b] p-1.5 ${attrStyle.border}`}
                      >
                        <GameAssetImage
                          urls={activeUrls}
                          alt={group.activeNameEn}
                          fallbackKind="gem"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] text-[#7f7f94]">
                            #{gIdx + 1}
                          </span>
                          <p className="min-w-0 basis-full whitespace-normal break-words font-display text-base font-bold leading-snug text-white sm:flex-1 sm:basis-auto sm:text-sm">
                            {activeMeta?.namePt || group.activeNamePt}
                          </p>
                          {activeMeta?.attribute && (
                            <span
                              className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${attrStyle.badge}`}
                            >
                              {attrStyle.label}
                            </span>
                          )}
                          {activeMeta && (
                            <span
                              title="Verificada no catálogo oficial PoE 2"
                              className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300"
                            >
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              Catálogo
                            </span>
                          )}
                          {isSelected && (
                            <span className="rounded-full border border-[#f2bf43]/50 bg-[#f2bf43]/20 px-2 py-0.5 text-[9px] font-bold text-[#f2bf43]">
                              Selecionada • Alvo de Suportes
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 whitespace-normal break-words font-mono text-[11px] leading-snug text-[#a9a9b8]">
                          {group.activeNameEn}
                          {activeMeta?.spiritCost
                            ? ` • ${activeMeta.spiritCost} Espírito`
                            : ""}
                        </p>
                      </div>
                    </button>

                    {/* Controles da Habilidade */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-1"
                    >
                      <input
                        type="text"
                        value={group.levelRange ?? ""}
                        onChange={(e) =>
                          handleLevelRangeChange(group.id, e.target.value)
                        }
                        placeholder="Nv. 1-100"
                        aria-label={`Faixa de nível para ${activeMeta?.namePt || group.activeNamePt}`}
                        title="Faixa de nível opcional (ex.: 1-100 ou 14-60)"
                        className="w-20 rounded border border-white/10 bg-[#10101c] px-2 py-1.5 text-[11px] text-[#ceced6] placeholder-[#64748b] focus:border-[#f2bf43] focus:outline-none sm:py-1 sm:text-[10px]"
                      />
                      <button
                        type="button"
                        disabled={gIdx === 0}
                        onClick={() => handleMoveGroup(gIdx, -1)}
                        title="Mover para cima"
                        className="rounded border border-white/10 bg-[#1b1b2b] p-2 text-[#ceced6] hover:text-white disabled:opacity-30 sm:p-1"
                      >
                        <ArrowUp className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={gIdx === groups.length - 1}
                        onClick={() => handleMoveGroup(gIdx, 1)}
                        title="Mover para baixo"
                        className="rounded border border-white/10 bg-[#1b1b2b] p-2 text-[#ceced6] hover:text-white disabled:opacity-30 sm:p-1"
                      >
                        <ArrowDown className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(group.activeNameEn)}
                        title="Copiar nome oficial EN"
                        className="rounded border border-white/10 bg-[#1b1b2b] p-2 text-[#ceced6] hover:border-[#f2bf43]/50 hover:text-[#f2bf43] sm:p-1"
                      >
                        {copiedGem === group.activeNameEn ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400 sm:h-3 sm:w-3" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveGroup(group.id)}
                        title="Remover habilidade"
                        className="rounded border border-rose-500/25 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/25 sm:p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Atributos, Tags, Propriedades e Efeitos Base da Habilidade */}
                  {activeMeta &&
                    (activeMeta.tags.length > 0 ||
                      activeMeta.propertiesPt.length > 0 ||
                      activeMeta.explicitsPt.length > 0) && (
                      <div className="mt-2.5 space-y-1.5 rounded-lg border border-white/5 bg-[#10101c] px-3 py-2 text-[11px]">
                        {activeMeta.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {activeMeta.tags.slice(0, 8).map((tag) => (
                              <span
                                key={tag}
                                className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-[#a9a9b8]"
                              >
                                {translateTagPt(tag)}
                              </span>
                            ))}
                          </div>
                        )}
                        {activeMeta.propertiesPt.length > 0 && (
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] text-[#f2bf43]/90">
                            {activeMeta.propertiesPt.slice(0, 4).map((prop, pIdx) => (
                              <span key={pIdx}>{prop}</span>
                            ))}
                          </div>
                        )}
                        {activeMeta.explicitsPt.length > 0 && (
                          <p className="text-[11px] leading-snug text-[#ceced6]">
                            {activeMeta.explicitsPt[0]}
                          </p>
                        )}
                      </div>
                    )}

                  {/* Engastes de Suporte (5 slots oficiais PoE 2) */}
                  <div className="mt-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#a9a9b8]">
                        Engastes de Suporte ({group.supports.length}/
                        {MAX_SUPPORTS_PER_SKILL_POE2})
                      </span>
                      <div className="flex items-center gap-2">
                        {isSocketingThisGroup ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              cancelSocketing();
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-400/45 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/30"
                          >
                            <X className="h-3 w-3" />
                            Cancelar engaste
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startSocketing(group.id, null);
                            }}
                            className="text-[11px] font-semibold text-[#f2bf43] hover:underline"
                          >
                            + Escolher suporte no catálogo
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {resolvedSupports.map(({ sup, meta: supMeta }, sIdx) => {
                        const supAttr =
                          ATTR_STYLES[supMeta?.attribute ?? "DEX"] ??
                          ATTR_STYLES.DEX;
                        const supUrls = getGemVisualUrls(
                          supMeta?.nameEn ?? sup.nameEn,
                          supMeta
                        );
                        const supIssue = integrity.issues.find(
                          (i) =>
                            i.groupId === group.id && i.supportIndex === sIdx
                        );

                        return (
                          <div
                            key={`${sup.id}-${sIdx}`}
                            className={`flex items-start justify-between gap-2 rounded-lg border px-2.5 py-2 ${
                              supIssue?.severity === "error"
                                ? "border-rose-500/50 bg-rose-500/15"
                                : supIssue?.severity === "warning"
                                  ? "border-amber-500/40 bg-amber-500/10"
                                  : "border-white/10 bg-[#10101c]"
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-2">
                              <div
                                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border bg-[#090912] p-0.5 ${supAttr.border}`}
                              >
                                <GameAssetImage
                                  urls={supUrls}
                                  alt={sup.nameEn}
                                  fallbackKind="gem"
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1">
                                  <p className="min-w-0 basis-full whitespace-normal break-words text-xs font-semibold leading-snug text-white sm:basis-auto">
                                    {supMeta?.namePt || sup.namePt}
                                  </p>
                                  {supMeta?.attribute && (
                                    <span
                                      className={`rounded border px-1 font-mono text-[8px] font-bold ${supAttr.badge}`}
                                    >
                                      {supAttr.label}
                                    </span>
                                  )}
                                </div>
                                <p className="whitespace-normal break-words font-mono text-[10px] leading-snug text-[#94a3b8]">
                                  {supMeta?.nameEn ?? sup.nameEn}
                                </p>
                                {supMeta?.explicitsPt[0] && (
                                  <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#ceced6]">
                                    {supMeta.explicitsPt[0]}
                                  </p>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveSupport(group.id, sIdx)
                              }
                              title="Remover suporte"
                              className="shrink-0 rounded p-1 text-[#8d8da0] hover:bg-rose-500/20 hover:text-rose-300"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}

                      {/* Slots livres clicáveis até completar 5 */}
                      {Array.from({ length: emptySlotsCount }).map((_, idx) => {
                        const isActiveSlot =
                          isSocketingThisGroup &&
                          socketingTarget?.slotIndex === idx;
                        return (
                          <button
                            key={`empty-${group.id}-${idx}`}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isActiveSlot) {
                                cancelSocketing();
                              } else {
                                startSocketing(group.id, idx);
                              }
                            }}
                            className={`flex items-center justify-center gap-1.5 rounded-lg border border-dashed px-2.5 py-2.5 text-[11px] font-medium transition sm:py-2 ${
                              isActiveSlot
                                ? "border-[#f2bf43] bg-[#f2bf43]/15 text-[#f2bf43]"
                                : "border-white/10 bg-[#10101c]/50 text-[#7f7f94] hover:border-[#f2bf43]/55 hover:bg-[#f2bf43]/10 hover:text-[#f2bf43]"
                            }`}
                          >
                            {isActiveSlot ? (
                              <>
                                <X className="h-3 w-3" />
                                Cancelar engaste
                              </>
                            ) : (
                              <>
                                <Plus className="h-3 w-3" />
                                Engaste livre
                              </>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Prévia combinada: Como fica a Habilidade após engastar os suportes */}
                  {group.supports.length > 0 && (
                    <div className="mt-3 rounded-lg border border-[#1ba29b]/30 bg-[#0d1820] px-3 py-2.5 text-[11px]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold uppercase tracking-wider text-[#5eead4] text-[10px]">
                          Resultado após engastar ({group.supports.length + 1}-Link)
                        </span>
                        <span className="font-mono text-[10px] text-[#a9a9b8]">
                          {group.activeNamePt} + {group.supports.length} suporte(s)
                        </span>
                      </div>
                      <ul className="mt-1.5 space-y-1 text-[11px] text-[#d6e7ec]">
                        {activeMeta?.propertiesPt.slice(0, 2).map((p, i) => (
                          <li key={`base-p-${i}`} className="text-[#f2bf43]/95">
                            • Base: {p}
                          </li>
                        ))}
                        {resolvedSupports.map(({ sup, meta }, idx) => (
                          <li key={`eff-${idx}`} className="leading-snug">
                            <span className="font-semibold text-white">
                              + {sup.namePt}:
                            </span>{" "}
                            <span className="text-[#c5d6dc]">
                              {meta?.explicitsPt[0] ??
                                meta?.propertiesPt[0] ??
                                "Modificador de suporte aplicado à habilidade"}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>

        {/* COLUNA DIREITA: Catálogo Interativo de Gemas & Suportes com Filtros */}
        <aside
          aria-label="Catálogo de Gemas e Suportes"
          className={`h-fit min-w-0 space-y-3 rounded-xl border border-white/10 bg-[#181828] p-3.5 sm:p-4 ${
            mobileView === "catalog" ? "block" : "hidden lg:block"
          }`}
        >
          {/* Abas do Catálogo: Gemas Ativas vs Gemas de Suporte */}
          <div
            role="tablist"
            aria-label="Tipo de Gema no Catálogo"
            className="grid grid-cols-2 gap-1.5 rounded-lg border border-white/10 bg-[#10101c] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={catalogKind === "gem"}
              onClick={() => {
                setCatalogKind("gem");
                setLimit(36);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold transition ${
                catalogKind === "gem"
                  ? "bg-[#f2bf43] text-[#12121f]"
                  : "text-[#a9a9b8] hover:text-white"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Gemas Ativas
              {catalogData && (
                <span className="font-mono text-[10px] opacity-80">
                  ({catalogData.counts.gem})
                </span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={catalogKind === "support"}
              onClick={() => {
                setCatalogKind("support");
                setLimit(36);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold transition ${
                catalogKind === "support"
                  ? "bg-[#f2bf43] text-[#12121f]"
                  : "text-[#a9a9b8] hover:text-white"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Suportes
              {catalogData && (
                <span className="font-mono text-[10px] opacity-80">
                  ({catalogData.counts.support})
                </span>
              )}
            </button>
          </div>

          {/* Contexto do Alvo quando na aba de Suportes */}
          {catalogKind === "support" && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f2bf43]/35 bg-[#f2bf43]/10 px-3 py-2 text-[11px] text-[#fde68a]">
              <div className="min-w-0 flex-1">
                {selectedGroup ? (
                  <span>
                    Engastando em:{" "}
                    <strong className="text-white">
                      {selectedGroup.activeNamePt}
                    </strong>{" "}
                    ({selectedGroup.supports.length}/
                    {MAX_SUPPORTS_PER_SKILL_POE2})
                  </span>
                ) : (
                  <span>
                    Adicione uma <strong>Gema Ativa</strong> primeiro para poder
                    engastar suportes.
                  </span>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={cancelSocketing}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-400/45 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/30"
                >
                  <X className="h-3 w-3" />
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSocketingTarget(null);
                    setMobileView("skills");
                  }}
                  className="rounded-md border border-[#f2bf43]/45 bg-[#12121f] px-2.5 py-1 text-[11px] font-bold text-[#f2bf43] lg:hidden"
                >
                  Concluir
                </button>
              </div>
            </div>
          )}

          {/* Busca + Filtros do Catálogo */}
          <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#12121f] p-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7f7f94]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  catalogKind === "gem"
                    ? "Buscar gema ativa (PT, EN ou efeito)..."
                    : "Buscar gema de suporte (PT, EN ou efeito)..."
                }
                aria-label="Buscar no catálogo de gemas"
                className="w-full rounded-lg border border-white/10 bg-[#19192b] py-2 pr-3 pl-8 text-xs text-white placeholder-[#7f7f94] focus:border-[#f2bf43] focus:outline-none"
              />
            </div>

            {/* Prioridade por afinidade de classe (sincronizada com a Árvore de Habilidades) */}
            {activeClassPt && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#f2bf43]/30 bg-[#f2bf43]/10 px-2.5 py-1.5 text-[11px]">
                <label
                  className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#fde68a]"
                  title="Classe não bloqueia gemas; confira os requisitos de atributo, nível e arma."
                >
                  <input
                    type="checkbox"
                    checked={prioritizeClassAffinity}
                    onChange={(e) => {
                      setPrioritizeClassAffinity(e.target.checked);
                      setLimit(36);
                    }}
                    aria-describedby="class-affinity-help"
                    className="h-3.5 w-3.5 accent-[#f2bf43]"
                  />
                  Priorizar afinidade com {activeClassPt}
                </label>
                <span id="class-affinity-help" className="sr-only">
                  A classe não bloqueia gemas; cumpra os requisitos de
                  atributo, nível e arma.
                </span>
                <span className="font-mono text-[10px] text-[#f2bf43]">
                  {catalogData?.total ?? 0} itens
                </span>
              </div>
            )}

            {/* Filtro por Atributo */}
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { key: "all", label: "Todos" },
                  { key: "STR", label: "Força" },
                  { key: "DEX", label: "Destreza" },
                  { key: "INT", label: "Inteligência" },
                  { key: "SPIRIT", label: "Espírito" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setAttrFilter(opt.key);
                    setLimit(36);
                  }}
                  className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                    attrFilter === opt.key
                      ? "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                      : "border-white/10 bg-[#1a1a2c] text-[#a9a9b8] hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Filtro por Tag + Patch 1.0.1 */}
            <div className="grid grid-cols-2 gap-2">
              <select
                value={tagFilter}
                onChange={(e) => {
                  setTagFilter(e.target.value);
                  setLimit(36);
                }}
                aria-label="Filtrar por tag de habilidade"
                className="w-full min-w-0 truncate rounded-lg border border-white/10 bg-[#19192b] px-2.5 py-1.5 text-[11px] text-white focus:border-[#f2bf43] focus:outline-none"
              >
                <option value="">Todas as Tags</option>
                {(catalogData?.availableTags ?? Object.keys(TAG_LABELS_PT)).map(
                  (tag) => (
                    <option key={tag} value={tag}>
                      {TAG_LABELS_PT[tag] ?? tag}
                    </option>
                  )
                )}
              </select>

              <select
                value={patchFilter}
                onChange={(e) => {
                  setPatchFilter(
                    e.target.value as "all" | "new" | "changed"
                  );
                  setLimit(36);
                }}
                aria-label="Filtrar por novidades do Patch 1.0.1"
                className="w-full min-w-0 truncate rounded-lg border border-white/10 bg-[#19192b] px-2.5 py-1.5 text-[11px] text-white focus:border-[#f2bf43] focus:outline-none"
              >
                <option value="all">Patch: Todos</option>
                <option value="new">
                  Novos 1.0.1 ({catalogData?.counts.new101 ?? 0})
                </option>
                <option value="changed">
                  Modificados 1.0.1 ({catalogData?.counts.modified101 ?? 0})
                </option>
              </select>
            </div>

            {/* Opções extras + Zerar filtros */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]">
              <span className="inline-flex items-center gap-1 text-[#7f7f94]">
                <Filter className="h-3 w-3" />
                {catalogData?.total ?? 0} resultados
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 font-semibold text-[#f2bf43] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  Zerar filtros
                </button>
              )}
            </div>
          </div>

          {/* Lista de Gemas do Catálogo (sem scroll duplo no mobile) */}
          <div className="space-y-2 lg:max-h-[520px] lg:overflow-y-auto lg:pr-1">
            {loadingCatalog && !catalogData ? (
              <p className="py-8 text-center text-xs text-[#a9a9b8]">
                Carregando catálogo oficial de gemas...
              </p>
            ) : visibleCatalogItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-white/10 bg-[#12121f] p-6 text-center text-xs text-[#a9a9b8]">
                Nenhuma gema encontrada com esses filtros.
              </div>
            ) : (
              visibleCatalogItems.map((entry) => {
                const attrStyle =
                  ATTR_STYLES[entry.attribute ?? "INT"] ?? ATTR_STYLES.INT;
                const urls = getGemVisualUrls(entry.nameEn, entry);
                const baseKey = stripRomanTierSuffix(
                  normalizeGemLookupKey(entry.nameEn)
                );
                const usedInGroups =
                  catalogKind === "support"
                    ? integrity.usedSupportsMap[baseKey] ?? []
                    : [];
                const alreadyInSelectedGroup =
                  catalogKind === "support" &&
                  Boolean(
                    selectedGroup &&
                      selectedGroup.supports.some(
                        (s) =>
                          stripRomanTierSuffix(
                            normalizeGemLookupKey(s.nameEn || s.namePt)
                          ) === baseKey
                      )
                  );
                const isSupportFull =
                  catalogKind === "support" &&
                  Boolean(
                    selectedGroup &&
                      selectedGroup.supports.length >=
                        MAX_SUPPORTS_PER_SKILL_POE2
                  );
                const isActiveMaxed =
                  catalogKind === "gem" &&
                  countSocketableSkillGroups(groups) >=
                    MAX_SKILL_GROUPS_POE2;
                const disabledBtn =
                  catalogKind === "support"
                    ? alreadyInSelectedGroup || !selectedGroup || isSupportFull
                    : isActiveMaxed;

                return (
                  <div
                    key={entry.id}
                    className={`rounded-lg border p-2.5 transition ${
                      alreadyInSelectedGroup
                        ? "border-white/5 bg-[#11111d]/70 opacity-70"
                        : "border-white/10 bg-[#12121f] hover:border-[#f2bf43]/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-[#090912] p-1 ${attrStyle.border}`}
                        >
                          <GameAssetImage
                            urls={urls}
                            alt={entry.nameEn}
                            fallbackKind="gem"
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="min-w-0 basis-full whitespace-normal break-words text-xs font-bold leading-snug text-white sm:flex-1 sm:basis-auto">
                              {entry.namePt}
                            </p>
                            {entry.attribute && (
                              <span
                                className={`rounded border px-1 py-0.2 font-mono text-[9px] font-bold ${attrStyle.badge}`}
                              >
                                {attrStyle.label}
                              </span>
                            )}
                            {entry.patchStatus === "new" && (
                              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                Novo 1.0.1
                              </span>
                            )}
                            {entry.patchStatus === "changed" && (
                              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                Mod. 1.0.1
                              </span>
                            )}
                          </div>
                          <p className="whitespace-normal break-words font-mono text-[10px] leading-snug text-[#94a3b8]">
                            {entry.nameEn}
                            {entry.spiritCost
                              ? ` • ${entry.spiritCost} Espírito`
                              : ""}
                          </p>
                          {entry.propertiesPt[0] && (
                            <p className="mt-0.5 font-mono text-[10px] text-[#f2bf43]/85">
                              {entry.propertiesPt.slice(0, 2).join(" • ")}
                            </p>
                          )}
                          {entry.explicitsPt[0] && (
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#ceced6]">
                              {entry.explicitsPt[0]}
                            </p>
                          )}
                          {entry.patchChangeNotePt && (
                            <p
                              className="mt-0.5 line-clamp-3 text-[10px] leading-snug text-amber-200/90"
                              title={entry.patchChangeNotePt}
                            >
                              {entry.patchChangeNotePt}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={disabledBtn}
                        onClick={() =>
                          catalogKind === "gem"
                            ? handleAddActiveGem(entry)
                            : handleSocketSupportGem(entry)
                        }
                        className="shrink-0 rounded-md border border-[#f2bf43]/45 bg-[#f2bf43]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/5 disabled:text-[#7f7f94]"
                      >
                        {alreadyInSelectedGroup
                          ? "Engastada"
                          : catalogKind === "gem"
                            ? "+ Ativa"
                            : "+ Engastar"}
                      </button>
                    </div>

                    {usedInGroups.length > 0 && !alreadyInSelectedGroup && (
                      <p className="mt-1.5 text-[10px] text-sky-300/90">
                        Também em:{" "}
                        <strong>
                          {usedInGroups.map((u) => u.groupNamePt).join(", ")}
                        </strong>{" "}
                        (permitido no PoE 2 1.0.1)
                      </p>
                    )}
                  </div>
                );
              })
            )}

            {catalogData && visibleCatalogItems.length < catalogData.total && (
              <button
                type="button"
                onClick={() => setLimit((prev) => prev + 36)}
                className="w-full rounded-lg border border-white/10 bg-[#12121f] py-2 text-xs font-semibold text-[#ceced6] transition hover:border-[#f2bf43]/40 hover:text-[#f2bf43]"
              >
                Carregar mais ({visibleCatalogItems.length} de{" "}
                {catalogData.total})
              </button>
            )}
          </div>

          {/* Entrada Manual Opcional (para gemas customizadas) */}
          <div className="border-t border-white/10 pt-2.5">
            <button
              type="button"
              onClick={() => setManualOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#a9a9b8] hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#f2bf43]" />
              {manualOpen
                ? "Ocultar adição manual"
                : "Adicionar gema manualmente por nome"}
            </button>
            {manualOpen && (
              <form
                onSubmit={handleManualSubmit}
                className="mt-2 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={manualGemName}
                  onChange={(e) => setManualGemName(e.target.value)}
                  placeholder={
                    catalogKind === "gem"
                      ? "Nome da gema ativa (ex: Entangle)..."
                      : "Nome do suporte (ex: Swift Affliction)..."
                  }
                  className="flex-1 rounded-lg border border-white/10 bg-[#12121f] px-2.5 py-1.5 text-xs text-white placeholder-[#64748b] focus:border-[#f2bf43] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-[#f2bf43]/45 bg-[#f2bf43]/15 px-3 py-1.5 text-xs font-semibold text-[#f2bf43] hover:bg-[#f2bf43] hover:text-[#12121f]"
                >
                  Adicionar
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
