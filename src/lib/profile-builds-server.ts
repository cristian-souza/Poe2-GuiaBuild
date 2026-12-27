import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  detectClassAndAscendancyFromBuild,
  isValidPoe2ClassId,
  normalizeImportedGearSlot,
  parseMetadataGemId,
  parseOfficialPoe2BuildJson,
  type Poe2BuildFileSchema,
  type Poe2BuildSkillEntry,
} from "@/lib/poe2-build-export";
import { loadMergedPoe2Catalog } from "@/lib/pob-catalog-loader";
import {
  isInnateGrantedSkill,
  isInternalNonGemSkill,
  normalizeGemLookupKey,
  stripRomanTierSuffix,
} from "@/lib/poe2-skills-integrity";
import {
  translateItemModToPt,
  translateRuneSummaryToPt,
} from "@/lib/poe2-item-mods-i18n";
import type { GearSlotRecommendation } from "@/data/sample-builds";

interface CompactTreeLookup {
  gameIdToNodeId: Map<string, string>;
  nodeIdSet: Set<string>;
  ascByNameLower: Map<string, { classKey: string; slug: string }>;
  ascByIdLower: Map<string, { classKey: string; slug: string }>;
}

let cachedLookup: CompactTreeLookup | null = null;

async function getTreeLookup(): Promise<CompactTreeLookup> {
  if (cachedLookup) return cachedLookup;

  const filePath = path.join(
    process.cwd(),
    "public",
    "data",
    "poe2-passive-tree.json"
  );
  const raw = JSON.parse(await readFile(filePath, "utf8")) as {
    classes?: Array<{
      key: string;
      name: string;
      overridePairs?: Record<string, string>;
      ascendancies: Array<{
        id: string;
        slug: string;
        name: string;
        classKey: string;
        overridePairs?: Record<string, string>;
      }>;
    }>;
    skillOverrides?: Record<string, { gameId?: string }>;
    nodes: Array<{ id: string; gameId?: string }>;
  };

  const gameIdToNodeId = new Map<string, string>();
  const nodeIdSet = new Set<string>();
  const ascByNameLower = new Map<string, { classKey: string; slug: string }>();
  const ascByIdLower = new Map<string, { classKey: string; slug: string }>();

  for (const n of raw.nodes ?? []) {
    nodeIdSet.add(n.id);
    if (n.gameId) {
      gameIdToNodeId.set(n.gameId.toLowerCase(), n.id);
    }
  }

  // Mapeia também skillOverrides para o nodeId correspondente
  const overrideIdToGameId = new Map<string, string>();
  for (const [oid, ov] of Object.entries(raw.skillOverrides ?? {})) {
    if (ov?.gameId) overrideIdToGameId.set(oid, ov.gameId.toLowerCase());
  }

  for (const cls of raw.classes ?? []) {
    for (const [nodeId, ovId] of Object.entries(cls.overridePairs ?? {})) {
      const gId = overrideIdToGameId.get(ovId);
      if (gId && !gameIdToNodeId.has(gId)) {
        gameIdToNodeId.set(gId, nodeId);
      }
    }
    for (const asc of cls.ascendancies ?? []) {
      const ref = { classKey: cls.key, slug: asc.slug };
      ascByNameLower.set(asc.name.toLowerCase(), ref);
      ascByNameLower.set(asc.slug.toLowerCase(), ref);
      ascByIdLower.set(asc.id.toLowerCase(), ref);
      for (const [nodeId, ovId] of Object.entries(asc.overridePairs ?? {})) {
        const gId = overrideIdToGameId.get(ovId);
        if (gId && !gameIdToNodeId.has(gId)) {
          gameIdToNodeId.set(gId, nodeId);
        }
      }
    }
  }

  cachedLookup = {
    gameIdToNodeId,
    nodeIdSet,
    ascByNameLower,
    ascByIdLower,
  };
  return cachedLookup;
}

function normalizeItemLookupKey(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function enrichGearSlotsWithCatalog(slots: GearSlotRecommendation[]): {
  enriched: GearSlotRecommendation[];
  matchedItemsCount: number;
  unmatchedItems: string[];
} {
  if (slots.length === 0) {
    return { enriched: slots, matchedItemsCount: 0, unmatchedItems: [] };
  }

  const catalog = loadMergedPoe2Catalog();
  const uniqueByKey = new Map<string, (typeof catalog.items)[number]>();
  const baseByKey = new Map<string, (typeof catalog.items)[number]>();
  const sortedBaseEntries: Array<{
    nameEn: string;
    namePt: string;
    item: (typeof catalog.items)[number];
  }> = [];

  for (const item of catalog.items) {
    if (item.type !== "unique" && item.type !== "base") continue;
    const targetMap = item.type === "unique" ? uniqueByKey : baseByKey;
    const keys = [
      item.nameEn,
      item.namePt,
      ...(item.aliases ?? []),
    ]
      .map(normalizeItemLookupKey)
      .filter(Boolean);

    for (const k of keys) {
      if (!targetMap.has(k)) targetMap.set(k, item);
    }
    if (item.type === "base") {
      sortedBaseEntries.push({
        nameEn: item.nameEn,
        namePt: item.namePt,
        item,
      });
    }
  }

  // Ordena bases da mais longa para a mais curta para casar a base exata dentro de nomes mágicos
  sortedBaseEntries.sort((a, b) => b.nameEn.length - a.nameEn.length);

  let matchedItemsCount = 0;
  const unmatchedItems: string[] = [];

  const enriched = slots.map((slot) => {
    const nameKey = normalizeItemLookupKey(slot.itemNameEn || slot.itemNamePt);
    const baseKey = normalizeItemLookupKey(slot.baseTypeEn || "");

    let match: (typeof catalog.items)[number] | undefined;

    // 1. Itens Únicos: busca estritamente entre Únicos oficiais GGG (nunca substitui por outro item)
    if (slot.rarity === "unique") {
      match = uniqueByKey.get(nameKey);
    } else {
      // 2. Itens Normais / Mágicos / Raros: busca correspondência exata na base oficial GGG
      match = baseByKey.get(baseKey) ?? baseByKey.get(nameKey);

      // 3. Fallback controlado: extrai a base oficial exata contida como palavra inteira no nome mágico
      if (!match && nameKey) {
        for (const cand of sortedBaseEntries) {
          const escapedEn = normalizeItemLookupKey(cand.nameEn).replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
          );
          const escapedPt = normalizeItemLookupKey(cand.namePt).replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
          );
          if (
            (escapedEn.length >= 4 &&
              new RegExp(`(?:^|\\s)${escapedEn}(?:$|\\s)`, "i").test(nameKey)) ||
            (escapedPt.length >= 4 &&
              new RegExp(`(?:^|\\s)${escapedPt}(?:$|\\s)`, "i").test(nameKey))
          ) {
            match = cand.item;
            break;
          }
        }
      }
    }

    const cleanAndTranslate = (lines?: string[]) =>
      lines
        ?.map((l) => translateItemModToPt(l.replace(/<[^>]+>/g, "").trim()))
        .filter(Boolean);

    const translatedRune = slot.runePt?.trim()
      ? translateRuneSummaryToPt(slot.runePt)
      : slot.runePt;

    if (!match) {
      // NÃO substitui por outro item: preserva exatamente o item importado, traduzindo modificadores para PT-BR
      unmatchedItems.push(slot.itemNameEn || slot.itemNamePt || slot.slotId);
      return {
        ...slot,
        ...(translatedRune ? { runePt: translatedRune } : {}),
        implicitsPt: cleanAndTranslate(slot.implicitsPt),
        explicitsPt: cleanAndTranslate(slot.explicitsPt) ?? [],
      };
    }

    matchedItemsCount++;

    const isUnique = slot.rarity === "unique" && match.type === "unique";
    const resolvedBaseEn = isUnique
      ? match.baseTypeEn || slot.baseTypeEn
      : match.nameEn;

    // Usa o nome oficial PT-BR do catálogo da nossa base de dados para evitar divergências
    // (preservando itemNameEn e baseTypeEn originais em inglês para exibição entre parênteses)
    const needsCatalogPt =
      !slot.itemNamePt?.trim() ||
      slot.itemNamePt.trim().toLowerCase() ===
        (slot.itemNameEn || "").trim().toLowerCase() ||
      isUnique;

    const safeImplicits = cleanAndTranslate(slot.implicitsPt);
    const safeExplicits = cleanAndTranslate(slot.explicitsPt) ?? [];

    return {
      ...slot,
      itemNamePt: needsCatalogPt && match.namePt ? match.namePt : slot.itemNamePt,
      itemNameEn: isUnique ? match.nameEn : slot.itemNameEn || match.nameEn,
      baseTypeEn: resolvedBaseEn,
      ...(translatedRune ? { runePt: translatedRune } : {}),
      implicitsPt:
        safeImplicits && safeImplicits.length > 0
          ? safeImplicits
          : cleanAndTranslate(match.implicitsPt),
      explicitsPt:
        safeExplicits.length > 0
          ? safeExplicits
          : (cleanAndTranslate([
              ...(match.propertiesPt ?? []),
              ...match.explicitsPt,
            ]) ?? []),
      flavorPt: slot.flavorPt || match.flavorPt,
    };
  });

  return { enriched, matchedItemsCount, unmatchedItems };
}

/**
 * Valida e reconcilia habilidades ativas e gemas de suporte de uma build
 * diretamente contra o catálogo oficial GGG da nossa base de dados.
 */
export function validateAndReconcileSkillsWithCatalog(
  rawSkills: Poe2BuildSkillEntry[] | undefined
): {
  reconciled: Poe2BuildSkillEntry[];
  matchedSkillsCount: number;
  unmatchedSkills: string[];
} {
  if (!Array.isArray(rawSkills) || rawSkills.length === 0) {
    return { reconciled: [], matchedSkillsCount: 0, unmatchedSkills: [] };
  }

  const catalog = loadMergedPoe2Catalog();
  const gemLookup = new Map<string, (typeof catalog.items)[number]>();
  for (const item of catalog.items) {
    if (item.type !== "gem" && item.type !== "support") continue;
    const kEn = normalizeGemLookupKey(item.nameEn);
    const kPt = normalizeGemLookupKey(item.namePt);
    const bEn = stripRomanTierSuffix(kEn);
    const bPt = stripRomanTierSuffix(kPt);
    if (kEn && !gemLookup.has(kEn)) gemLookup.set(kEn, item);
    if (kPt && !gemLookup.has(kPt)) gemLookup.set(kPt, item);
    if (bEn && bEn !== kEn && !gemLookup.has(bEn)) gemLookup.set(bEn, item);
    if (bPt && bPt !== kPt && !gemLookup.has(bPt)) gemLookup.set(bPt, item);
  }

  const findOfficialGem = (rawId: string) => {
    const parsed = parseMetadataGemId(rawId);
    const key = normalizeGemLookupKey(parsed.nameEn || rawId);
    if (!key) return undefined;
    const base = stripRomanTierSuffix(key);
    return (
      gemLookup.get(key) ??
      (base ? gemLookup.get(base) : undefined) ??
      gemLookup.get(`${base || key} i`)
    );
  };

  let matchedSkillsCount = 0;
  const unmatchedSet = new Set<string>();

  const filteredRawSkills = rawSkills.filter((entry) => {
    const rawId = typeof entry === "string" ? entry : entry?.id || "";
    return !isInternalNonGemSkill(rawId);
  });

  const reconciled = filteredRawSkills.map((entry): Poe2BuildSkillEntry => {
    if (typeof entry === "string") {
      const activeMatch = entry ? findOfficialGem(entry) : undefined;
      if (activeMatch) {
        matchedSkillsCount++;
        return activeMatch.nameEn;
      }
      const parsedEntryName = parseMetadataGemId(entry).nameEn || entry;
      if (
        entry &&
        !isInnateGrantedSkill(entry) &&
        !isInnateGrantedSkill(parsedEntryName)
      ) {
        unmatchedSet.add(parsedEntryName);
      }
      return entry;
    }

    const activeRaw = entry.id || "";
    const activeMatch = activeRaw ? findOfficialGem(activeRaw) : undefined;
    if (activeMatch) {
      matchedSkillsCount++;
    } else {
      const parsedActiveName = parseMetadataGemId(activeRaw).nameEn || activeRaw;
      if (
        activeRaw &&
        !isInnateGrantedSkill(activeRaw) &&
        !isInnateGrantedSkill(parsedActiveName)
      ) {
        unmatchedSet.add(parsedActiveName);
      }
    }

    const supports = Array.isArray(entry.support_skills)
      ? entry.support_skills.map((sup) => {
          const supRaw = sup.id || "";
          const supMatch = supRaw ? findOfficialGem(supRaw) : undefined;
          if (supMatch) {
            matchedSkillsCount++;
            return { ...sup, id: supMatch.nameEn };
          }
          if (supRaw) {
            unmatchedSet.add(parseMetadataGemId(supRaw).nameEn || supRaw);
          }
          return sup;
        })
      : undefined;

    return {
      ...entry,
      id: activeMatch ? activeMatch.nameEn : entry.id,
      ...(supports ? { support_skills: supports } : {}),
    };
  });

  return {
    reconciled,
    matchedSkillsCount,
    unmatchedSkills: Array.from(unmatchedSet),
  };
}

/**
 * Sempre que uma build salva é carregada do banco de dados, valida e reconcilia
 * equipamentos, habilidades ativas e suportes contra o catálogo oficial atual,
 * garantindo zero divergência com a nossa base de dados.
 */
export function reconcileRawBuildJsonWithCatalog(raw: unknown): {
  rawBuildJson: unknown;
  matchedItemsCount: number;
  unmatchedItems: string[];
  matchedSkillsCount: number;
  unmatchedSkills: string[];
} {
  if (!raw || typeof raw !== "object") {
    return {
      rawBuildJson: raw,
      matchedItemsCount: 0,
      unmatchedItems: [],
      matchedSkillsCount: 0,
      unmatchedSkills: [],
    };
  }

  const clone = structuredClone(raw) as Partial<Poe2BuildFileSchema>;
  const allUnmatchedItems = new Set<string>();
  let matchedItemsCount = 0;

  if (Array.isArray(clone.inventory_slots) && clone.inventory_slots.length > 0) {
    const normalized = clone.inventory_slots
      .map((rawItem) => normalizeImportedGearSlot(rawItem))
      .filter((s): s is GearSlotRecommendation => Boolean(s));
    const res = enrichGearSlotsWithCatalog(normalized);
    clone.inventory_slots = res.enriched;
    matchedItemsCount += res.matchedItemsCount;
    for (const u of res.unmatchedItems) allUnmatchedItems.add(u);
  }

  if (clone.act_stages && typeof clone.act_stages === "object") {
    for (const stage of Object.values(clone.act_stages)) {
      if (!stage) continue;
      if (Array.isArray(stage.gearSlots)) {
        const normalized = stage.gearSlots
          .map((rawItem) => normalizeImportedGearSlot(rawItem))
          .filter((s): s is GearSlotRecommendation => Boolean(s));
        const res = enrichGearSlotsWithCatalog(normalized);
        stage.gearSlots = res.enriched;
        matchedItemsCount += res.matchedItemsCount;
        for (const u of res.unmatchedItems) allUnmatchedItems.add(u);
      }
      if (Array.isArray(stage.skills) && stage.skills.length > 0) {
        const stageSkillsRes = validateAndReconcileSkillsWithCatalog(stage.skills);
        stage.skills = stageSkillsRes.reconciled;
      }
    }
  }

  const skillsRes = validateAndReconcileSkillsWithCatalog(clone.skills);
  if (Array.isArray(clone.skills) && clone.skills.length > 0) {
    clone.skills = skillsRes.reconciled;
  }

  return {
    rawBuildJson: clone,
    matchedItemsCount,
    unmatchedItems: Array.from(allUnmatchedItems),
    matchedSkillsCount: skillsRes.matchedSkillsCount,
    unmatchedSkills: skillsRes.unmatchedSkills,
  };
}

export async function resolveImportedBuildFile(
  rawText: string,
  customName?: string,
  fallbackClassId = ""
) {
  const parsed = parseOfficialPoe2BuildJson(rawText, customName);
  const mainGearResult = enrichGearSlotsWithCatalog(parsed.normalizedInventorySlots);
  parsed.rawBuildJson.inventory_slots = mainGearResult.enriched;

  const allUnmatchedItems = new Set<string>(mainGearResult.unmatchedItems);
  let totalMatchedItems = mainGearResult.matchedItemsCount;

  const lookup = await getTreeLookup();

  if (parsed.rawBuildJson.act_stages) {
    for (const [k, st] of Object.entries(parsed.rawBuildJson.act_stages)) {
      if (!st) continue;
      if (Array.isArray(st.gearSlots)) {
        const res = enrichGearSlotsWithCatalog(st.gearSlots);
        st.gearSlots = res.enriched;
        for (const u of res.unmatchedItems) allUnmatchedItems.add(u);
        if (totalMatchedItems === 0) totalMatchedItems += res.matchedItemsCount;
      }
      if (Array.isArray(st.skills) && st.skills.length > 0) {
        const stSkillsRes = validateAndReconcileSkillsWithCatalog(st.skills);
        st.skills = stSkillsRes.reconciled;
      }
      if (Array.isArray(st.allocatedNodeIds) && st.allocatedNodeIds.length > 0) {
        const mappedStageNodes: string[] = [];
        const mappedStageAttrs: Record<string, "STR" | "DEX" | "INT"> = {};
        for (const rawNodeId of st.allocatedNodeIds) {
          const key = String(rawNodeId ?? "").trim();
          if (!key) continue;
          const mappedId =
            lookup.gameIdToNodeId.get(key.toLowerCase()) ??
            (lookup.nodeIdSet.has(key) ? key : undefined);
          if (mappedId && !mappedStageNodes.includes(mappedId)) {
            mappedStageNodes.push(mappedId);
            const attr = st.attributeChoices?.[key] ?? st.attributeChoices?.[mappedId];
            if (attr) mappedStageAttrs[mappedId] = attr;
          }
        }
        if (mappedStageNodes.length > 0) {
          st.allocatedNodeIds = mappedStageNodes;
          if (Object.keys(mappedStageAttrs).length > 0) {
            st.attributeChoices = mappedStageAttrs;
          }
        }
      }
      parsed.normalizedActStages[k as keyof typeof parsed.normalizedActStages] = st;
    }
  }

  const skillsValidation = validateAndReconcileSkillsWithCatalog(
    parsed.rawBuildJson.skills
  );
  if (Array.isArray(parsed.rawBuildJson.skills) && parsed.rawBuildJson.skills.length > 0) {
    parsed.rawBuildJson.skills = skillsValidation.reconciled;
  }

  let classId = isValidPoe2ClassId(fallbackClassId)
    ? fallbackClassId.trim().toLowerCase()
    : "";
  let ascendancyId = "";

  // 1. Detecção inteligente via campos do JSON (class, ascendancy) e nome/arquivo
  const autoDetected = detectClassAndAscendancyFromBuild({
    classNameRaw: parsed.classNameRaw,
    ascendancyNameRaw: parsed.ascendancyNameRaw,
    buildName: parsed.name,
    fileName: customName || parsed.fileName,
  });
  if (autoDetected.classId) {
    classId = autoDetected.classId;
  }
  if (autoDetected.ascendancySlug) {
    ascendancyId = autoDetected.ascendancySlug;
  }

  // 2. Validação/enriquecimento contra o lookup oficial da árvore de passivas
  if (parsed.ascendancyNameRaw) {
    const key = parsed.ascendancyNameRaw.toLowerCase();
    const matched =
      lookup.ascByNameLower.get(key) ?? lookup.ascByIdLower.get(key);
    if (matched) {
      classId = matched.classKey;
      ascendancyId = matched.slug;
    }
  }

  if (!classId) {
    throw new Error(
      `Não foi possível identificar a classe automaticamente para "${customName?.trim() || parsed.name}". Selecione a classe base antes de importar.`
    );
  }

  const allocatedNodeIds: string[] = [];
  const attributeChoices: Record<string, "STR" | "DEX" | "INT"> = {};
  const unmatchedIds: string[] = [];

  for (const entry of parsed.passiveEntries) {
    const mappedId =
      lookup.gameIdToNodeId.get(entry.gameId.toLowerCase()) ??
      (lookup.nodeIdSet.has(entry.gameId) ? entry.gameId : undefined);

    if (mappedId) {
      if (!allocatedNodeIds.includes(mappedId)) {
        allocatedNodeIds.push(mappedId);
      }
      if (entry.chosenAttr) {
        attributeChoices[mappedId] = entry.chosenAttr;
      }
    } else {
      unmatchedIds.push(entry.gameId);
    }
  }

  const totalEquipments = Object.values(parsed.normalizedActStages).reduce(
    (sum, st) => sum + (st?.gearSlots?.length ?? 0),
    0
  );

  return {
    name: customName?.trim() || parsed.name,
    fileName: parsed.fileName,
    classId,
    ascendancyId,
    allocatedNodeIds,
    attributeChoices,
    unmatchedIds,
    equipmentCount: parsed.normalizedInventorySlots.length || totalEquipments,
    matchedItemsCount: totalMatchedItems,
    unmatchedItems: Array.from(allUnmatchedItems),
    skillsCount: Array.isArray(parsed.rawBuildJson.skills)
      ? parsed.rawBuildJson.skills.length
      : 0,
    matchedSkillsCount: skillsValidation.matchedSkillsCount,
    unmatchedSkills: skillsValidation.unmatchedSkills,
    actsCount: Object.keys(parsed.normalizedActStages).length,
    rawBuildJson: parsed.rawBuildJson,
  };
}
