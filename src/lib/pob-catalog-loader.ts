import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  GAME_ENTITIES_DB,
  PATCH_101_GEM_CHANGE_NOTES_PT,
  PATCH_101_GEM_NAME_OVERRIDES_PT,
  type GameEntityItem,
} from "@/data/poe2-catalog";
import { translateItemModToPt } from "@/lib/poe2-item-mods-i18n";
import type { OfficialGggCatalogFile } from "../../scripts/sync-poe2-official";
import type { SyncedPobCatalogFile, SyncedPobEntity } from "../../scripts/sync-poe2-pob";
import type { Poe2DbGemEntry, Poe2DbGemsFile } from "../../scripts/sync-poe2db-gems";
import type { Poe2DbUniqueEntry, Poe2DbUniquesFile } from "../../scripts/sync-poe2db-uniques";

function normDedupKey(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

let cachedCatalog: {
  syncedAt: string | null;
  source: string;
  counts: {
    uniques: number;
    gems: number;
    supports: number;
    runes: number;
    currency: number;
    bases: number;
  };
  items: GameEntityItem[];
} | null = null;

const POB_META_LINE_RE =
  /^(Version:|Variant:|Selected Variant|Has Alt Variant|Source:|League:|Implicits:|Item Level:|Quality:|Radius:)/i;

function sanitizeExplicitLines(lines: string[]): string[] {
  const cleaned: string[] = [];
  const seenSkeleton = new Map<string, number>();

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed || POB_META_LINE_RE.test(trimmed)) continue;
    const clean = trimmed.replace(/\{[^}]+\}/g, "").replace(/\s{2,}/g, " ").trim();
    if (!clean || POB_META_LINE_RE.test(clean)) continue;

    const skeleton = clean
      .replace(/\(?[+-]?\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?\)?%?/g, "#")
      .toLowerCase();

    const existingIdx = seenSkeleton.get(skeleton);
    if (existingIdx !== undefined) {
      cleaned[existingIdx] = clean;
    } else {
      seenSkeleton.set(skeleton, cleaned.length);
      cleaned.push(clean);
    }
  }
  return cleaned;
}

/**
 * Carrega itens da API oficial da Grinding Gear Games e complementa gemas ausentes
 * com dados comunitários do PoE2DB.
 *
 * Metadados do Path of Building e do PoE2DB também podem enriquecer as entradas;
 * esses dados complementares não são apresentados como fonte oficial da GGG.
 */
export function loadMergedPoe2Catalog() {
  if (cachedCatalog) return cachedCatalog;

  const officialPath = path.join(
    process.cwd(),
    "src",
    "data",
    "generated",
    "poe2-official-catalog.json"
  );
  const metaPath = path.join(
    process.cwd(),
    "src",
    "data",
    "generated",
    "poe2-pob-catalog.json"
  );
  const poe2dbGemsPath = path.join(
    process.cwd(),
    "src",
    "data",
    "generated",
    "poe2db-gems-ptbr.json"
  );
  const poe2dbUniquesPath = path.join(
    process.cwd(),
    "src",
    "data",
    "generated",
    "poe2db-uniques-ptbr.json"
  );

  if (!existsSync(officialPath)) {
    cachedCatalog = {
      syncedAt: null,
      source: "local",
      counts: {
        uniques: GAME_ENTITIES_DB.filter((e) => e.type === "unique").length,
        gems: GAME_ENTITIES_DB.filter((e) => e.type === "gem").length,
        supports: GAME_ENTITIES_DB.filter((e) => e.type === "support").length,
        runes: GAME_ENTITIES_DB.filter((e) => e.type === "rune").length,
        currency: GAME_ENTITIES_DB.filter((e) => e.type === "currency").length,
        bases: GAME_ENTITIES_DB.filter((e) => e.type === "base").length,
      },
      items: GAME_ENTITIES_DB,
    };
    return cachedCatalog;
  }

  try {
    const official = JSON.parse(
      readFileSync(officialPath, "utf-8")
    ) as OfficialGggCatalogFile;

    // Índices auxiliares de metadados técnicos (stats/tags/implicits/explicits) para enriquecer itens oficiais GGG
    const metaByName = new Map<string, SyncedPobEntity>();
    const metaGemByName = new Map<string, SyncedPobEntity>();
    if (existsSync(metaPath)) {
      const metaRaw = JSON.parse(
        readFileSync(metaPath, "utf-8")
      ) as SyncedPobCatalogFile;
      for (const m of metaRaw.items) {
        const k = m.nameEn.trim().toLowerCase();
        if (m.type === "gem" || m.type === "support") {
          metaGemByName.set(k, m);
          const withoutRoman = k.replace(/\s+(i|ii|iii|iv|v)$/i, "").trim();
          if (withoutRoman && !metaGemByName.has(withoutRoman)) {
            metaGemByName.set(withoutRoman, m);
          }
        } else {
          if (!metaByName.has(`${m.type}|${k}`)) {
            metaByName.set(`${m.type}|${k}`, m);
          }
          if (!metaByName.has(k)) {
            metaByName.set(k, m);
          }
        }
      }
    }

    const curatedByName = new Map<string, GameEntityItem>();
    for (const c of GAME_ENTITIES_DB) {
      const k = c.nameEn.trim().toLowerCase();
      curatedByName.set(k, c);
      const withoutRoman = k.replace(/\s+(i|ii|iii|iv|v)$/i, "").trim();
      if (withoutRoman && !curatedByName.has(withoutRoman)) {
        curatedByName.set(withoutRoman, c);
      }
    }

    // Traduções PT-BR complementares (Patch 1.0.1) obtidas do PoE2DB comunitário.
    const poe2dbGemByName = new Map<string, Poe2DbGemEntry>();
    const poe2dbGemBaseByName = new Map<string, Poe2DbGemEntry>();
    let poe2dbAllGems: Poe2DbGemEntry[] = [];
    if (existsSync(poe2dbGemsPath)) {
      const poe2dbRaw = JSON.parse(
        readFileSync(poe2dbGemsPath, "utf-8")
      ) as Poe2DbGemsFile;
      poe2dbAllGems = Array.isArray(poe2dbRaw.items) ? poe2dbRaw.items : [];
      for (const g of poe2dbAllGems) {
        const k = g.nameEn.trim().toLowerCase();
        const kNorm = normDedupKey(g.nameEn);
        if (k && !poe2dbGemByName.has(k)) {
          poe2dbGemByName.set(k, g);
        }
        if (kNorm && !poe2dbGemByName.has(kNorm)) {
          poe2dbGemByName.set(kNorm, g);
        }
        const base = k.replace(/\s+(i|ii|iii|iv|v)$/i, "").trim();
        if (base && !poe2dbGemBaseByName.has(base)) {
          poe2dbGemBaseByName.set(base, g);
        }
      }
    }

    // Traduções oficiais PT-BR (Patch 1.0.1) de Itens Únicos extraídas de poe2db.tw/pt/Unique_item
    const poe2dbUniqueByKey = new Map<string, Poe2DbUniqueEntry>();
    if (existsSync(poe2dbUniquesPath)) {
      const uniquesRaw = JSON.parse(
        readFileSync(poe2dbUniquesPath, "utf-8")
      ) as Poe2DbUniquesFile;
      for (const u of uniquesRaw.items ?? []) {
        for (const cand of [u.namePt, u.nameEn, u.slug.replace(/_/g, " ")]) {
          const nk = normDedupKey(cand);
          if (nk && !poe2dbUniqueByKey.has(nk)) {
            poe2dbUniqueByKey.set(nk, u);
          }
        }
      }
    }

    const items: GameEntityItem[] = [];
    const seenGemKeys = new Set<string>();
    const uniqueIndexByName = new Map<string, number>();

    for (const off of official.items) {
      const keyLower = off.nameEn.trim().toLowerCase();
      const keyWithoutRoman = keyLower.replace(/\s+(i|ii|iii|iv|v)$/i, "").trim();
      const curated =
        curatedByName.get(keyLower) ?? curatedByName.get(keyWithoutRoman);

      if (off.type === "gem") {
        const keyNorm = normDedupKey(off.nameEn);
        if (seenGemKeys.has(keyLower) || seenGemKeys.has(keyNorm)) continue;

        const meta = metaGemByName.get(keyLower);
        const poe2dbExact =
          poe2dbGemByName.get(keyLower) ?? poe2dbGemByName.get(keyNorm);
        const poe2dbBase = poe2dbGemBaseByName.get(keyWithoutRoman);
        const hasRomanTier = /\s+(I|II|III|IV|V)$/.test(off.nameEn);
        const isSupport =
          poe2dbExact?.type === "support" ||
          meta?.type === "support" ||
          curated?.type === "support" ||
          hasRomanTier;

        const resolvedNamePt =
          PATCH_101_GEM_NAME_OVERRIDES_PT[keyLower] ??
          PATCH_101_GEM_NAME_OVERRIDES_PT[keyWithoutRoman] ??
          poe2dbExact?.namePt ??
          off.namePt;
        const poe2dbDesc = poe2dbExact?.descriptionPt || poe2dbBase?.descriptionPt;
        const resolvedAttribute =
          poe2dbExact?.attribute ??
          curated?.attribute ??
          meta?.attribute ??
          poe2dbBase?.attribute;

        const cleanExplicits =
          poe2dbDesc
            ? [poe2dbDesc]
            : curated?.explicitsPt && curated.explicitsPt.length > 0
              ? curated.explicitsPt
              : meta?.explicits && meta.explicits.length > 0
                ? sanitizeExplicitLines(meta.explicits)
                : [
                    isSupport
                      ? "Gema de Suporte Oficial — Path of Exile 2"
                      : "Gema de Habilidade Oficial — Path of Exile 2",
                  ];
        const patchChangeNotePt =
          curated?.patchChangeNotePt ??
          PATCH_101_GEM_CHANGE_NOTES_PT[keyLower] ??
          PATCH_101_GEM_CHANGE_NOTES_PT[keyWithoutRoman];

        seenGemKeys.add(keyLower);
        seenGemKeys.add(keyNorm);
        items.push({
          id: off.id,
          officialStaticId: off.officialStaticId,
          type: isSupport ? "support" : "gem",
          namePt: resolvedNamePt,
          nameEn: off.nameEn,
          rarity: "gem",
          attribute: resolvedAttribute,
          slot: isSupport
            ? "Gema de Suporte"
            : resolvedAttribute === "SPIRIT"
              ? "Gema de Espírito"
              : "Gema Ativa",
          tags: curated?.tags ?? meta?.tags ?? poe2dbExact?.tagsPt,
          propertiesPt:
            curated?.propertiesPt ??
            (poe2dbExact?.levelTextPt ? [poe2dbExact.levelTextPt] : undefined) ??
            meta?.properties,
          requirementsPt: curated?.requirementsPt ?? meta?.requirements,
          explicitsPt: cleanExplicits,
          spiritCost: curated?.spiritCost ?? meta?.spiritCost,
          iconPath: curated?.iconPath ?? meta?.iconPath,
          officialImageUrl: off.officialImageUrl ?? poe2dbExact?.iconUrl,
          aliases: off.aliases,
          patchCode: "1.0.1",
          patchStatus:
            curated?.patchStatus ?? (patchChangeNotePt ? "changed" : undefined),
          patchChangeNotePt,
        });
        continue;
      }

      if (off.type === "unique") {
        const uniqueKey = normDedupKey(off.nameEn);
        const isRunemasteredVariant = /^runemastered\b/i.test(
          off.baseTypeEn ?? ""
        );
        const existingIdx = uniqueIndexByName.get(uniqueKey);

        // Deduplica variantes "Runemastered ..." e bases repetidas do mesmo item único,
        // preservando a base alternativa em aliases para manter a busca funcionando.
        if (existingIdx !== undefined) {
          const existing = items[existingIdx];
          const existingIsRunemastered = /^runemastered\b/i.test(
            existing.baseTypeEn ?? ""
          );
          if (isRunemasteredVariant || !existingIsRunemastered) {
            if (off.baseTypeEn) {
              const aliasSet = new Set(existing.aliases ?? []);
              aliasSet.add(off.baseTypeEn);
              if (off.baseTypePt) aliasSet.add(off.baseTypePt);
              existing.aliases = Array.from(aliasSet);
            }
            continue;
          }
          // Se o existente era Runemastered e o atual é a base normal, substitui pelo normal
          items.splice(existingIdx, 1);
          uniqueIndexByName.delete(uniqueKey);
          for (const [uk, idx] of uniqueIndexByName.entries()) {
            if (idx > existingIdx) uniqueIndexByName.set(uk, idx - 1);
          }
        }

        const meta =
          metaByName.get(`unique|${keyLower}`) ?? metaByName.get(keyLower);
        const poe2dbUnique =
          poe2dbUniqueByKey.get(normDedupKey(off.namePt)) ??
          poe2dbUniqueByKey.get(uniqueKey);

        const cleanImplicits =
          poe2dbUnique && poe2dbUnique.implicitsPt.length > 0
            ? poe2dbUnique.implicitsPt
            : curated?.implicitsPt && curated.implicitsPt.length > 0
              ? curated.implicitsPt
              : meta?.implicits
                ? sanitizeExplicitLines(meta.implicits).map(translateItemModToPt)
                : undefined;

        const cleanExplicits =
          poe2dbUnique && poe2dbUnique.explicitsPt.length > 0
            ? poe2dbUnique.explicitsPt
            : curated?.explicitsPt && curated.explicitsPt.length > 0
              ? curated.explicitsPt
              : meta?.explicits && meta.explicits.length > 0
                ? sanitizeExplicitLines(meta.explicits).map(translateItemModToPt)
                : [
                    `Item Único Oficial (${off.slotPt}${off.baseTypePt ? ` • Base: ${off.baseTypePt}` : ""})`,
                  ];

        const resolvedReqPt =
          poe2dbUnique?.requirementsPt ||
          curated?.requirementsPt ||
          (meta?.requirements ? translateItemModToPt(meta.requirements) : undefined);

        uniqueIndexByName.set(uniqueKey, items.length);
        items.push({
          id: off.id,
          officialStaticId: off.officialStaticId,
          type: "unique",
          namePt: off.namePt,
          nameEn: off.nameEn,
          baseTypeEn: off.baseTypeEn,
          baseTypePt: off.baseTypePt,
          rarity: "unique",
          slot: off.slotPt,
          propertiesPt: curated?.propertiesPt ?? meta?.properties,
          requirementsPt: resolvedReqPt,
          implicitsPt:
            cleanImplicits && cleanImplicits.length > 0
              ? cleanImplicits
              : undefined,
          explicitsPt: cleanExplicits,
          flavorPt: curated?.flavorPt,
          officialImageUrl: off.officialImageUrl ?? poe2dbUnique?.iconUrl,
          aliases: off.aliases,
          patchCode: "1.0.1",
          patchStatus: curated?.patchStatus,
          patchChangeNotePt: curated?.patchChangeNotePt,
        });
        continue;
      }

      if (off.type === "rune") {
        const meta =
          metaByName.get(`rune|${keyLower}`) ?? metaByName.get(keyLower);
        const cleanExplicits =
          curated?.explicitsPt && curated.explicitsPt.length > 0
            ? curated.explicitsPt
            : meta?.explicits && meta.explicits.length > 0
              ? sanitizeExplicitLines(meta.explicits).map(translateItemModToPt)
              : [`${off.slotPt} oficial — engaste em armas ou armaduras`];

        items.push({
          id: off.id,
          officialStaticId: off.officialStaticId,
          type: "rune",
          namePt: off.namePt,
          nameEn: off.nameEn,
          baseTypeEn: off.baseTypeEn,
          baseTypePt: off.baseTypePt,
          rarity: off.rarity,
          slot: off.slotPt,
          requirementsPt: curated?.requirementsPt ?? meta?.requirements,
          explicitsPt: cleanExplicits,
          officialImageUrl: off.officialImageUrl,
          aliases: off.aliases,
          patchCode: "1.0.1",
          patchStatus: curated?.patchStatus,
          patchChangeNotePt: curated?.patchChangeNotePt,
        });
        continue;
      }

      if (off.type === "currency") {
        items.push({
          id: off.id,
          officialStaticId: off.officialStaticId,
          type: "currency",
          namePt: off.namePt,
          nameEn: off.nameEn,
          baseTypeEn: off.baseTypeEn,
          baseTypePt: off.baseTypePt,
          rarity: off.rarity,
          slot: off.slotPt,
          explicitsPt:
            curated?.explicitsPt && curated.explicitsPt.length > 0
              ? curated.explicitsPt
              : [`${off.categoryLabelPt} • ${off.slotPt}`],
          officialImageUrl: off.officialImageUrl,
          aliases: off.aliases,
          patchCode: "1.0.1",
          patchStatus: curated?.patchStatus,
          patchChangeNotePt: curated?.patchChangeNotePt,
        });
        continue;
      }

      // Base oficial (Armas, Armaduras, Acessórios, Frascos, Charms, Joias, Mapas, Sanctum, Wombgift)
      const meta =
        metaByName.get(`base|${keyLower}`) ?? metaByName.get(keyLower);
      const cleanImplicits =
        curated?.implicitsPt && curated.implicitsPt.length > 0
          ? curated.implicitsPt
          : meta?.implicits
            ? sanitizeExplicitLines(meta.implicits).map(translateItemModToPt)
            : undefined;
      const cleanExplicits =
        curated?.explicitsPt && curated.explicitsPt.length > 0
          ? curated.explicitsPt
          : meta?.explicits && meta.explicits.length > 0
            ? sanitizeExplicitLines(meta.explicits).map(translateItemModToPt)
            : meta?.properties && meta.properties.length > 0
              ? []
              : [`Base oficial de ${off.slotPt} (${off.categoryLabelPt})`];

      items.push({
        id: off.id,
        officialStaticId: off.officialStaticId,
        type: "base",
        namePt: off.namePt,
        nameEn: off.nameEn,
        baseTypeEn: off.baseTypeEn,
        baseTypePt: off.baseTypePt,
        rarity: off.rarity,
        slot: off.slotPt,
        propertiesPt: curated?.propertiesPt ?? meta?.properties,
        requirementsPt: curated?.requirementsPt ?? meta?.requirements,
        implicitsPt:
          cleanImplicits && cleanImplicits.length > 0
            ? cleanImplicits
            : undefined,
        explicitsPt: cleanExplicits,
        officialImageUrl: off.officialImageUrl,
        aliases: off.aliases,
        patchCode: "1.0.1",
        patchStatus: curated?.patchStatus,
        patchChangeNotePt: curated?.patchChangeNotePt,
      });
    }

    // Inclui gemas adicionais do PoE2DB comunitário ausentes na API trade2, como habilidades inatas de arma/ascendência.
    for (const g of poe2dbAllGems) {
      const k = g.nameEn.trim().toLowerCase();
      const kNorm = normDedupKey(g.nameEn);
      if (!k || seenGemKeys.has(k) || seenGemKeys.has(kNorm)) continue;
      seenGemKeys.add(k);
      seenGemKeys.add(kNorm);
      const meta = metaGemByName.get(k);
      items.push({
        id: g.id,
        type: g.type,
        namePt: g.namePt,
        nameEn: g.nameEn,
        rarity: "gem",
        attribute: g.attribute,
        slot:
          g.type === "support"
            ? "Gema de Suporte"
            : g.isSpirit
              ? "Gema de Espírito"
              : "Gema Ativa",
        tags: meta?.tags ?? g.tagsPt,
        propertiesPt: g.levelTextPt ? [g.levelTextPt] : meta?.properties,
        explicitsPt: g.descriptionPt
          ? [g.descriptionPt]
          : [
              g.type === "support"
                ? "Gema de Suporte Oficial — Path of Exile 2 (1.0.1)"
                : "Gema de Habilidade Oficial — Path of Exile 2 (1.0.1)",
            ],
        spiritCost: meta?.spiritCost,
        iconPath: meta?.iconPath,
        officialImageUrl: g.iconUrl,
        patchCode: "1.0.1",
      });
    }

    cachedCatalog = {
      syncedAt: official.syncedAt,
      source: official.sourceEn,
      counts: {
        uniques: items.filter((i) => i.type === "unique").length,
        gems: items.filter((i) => i.type === "gem").length,
        supports: items.filter((i) => i.type === "support").length,
        runes: items.filter((i) => i.type === "rune").length,
        currency: items.filter((i) => i.type === "currency").length,
        bases: items.filter((i) => i.type === "base").length,
      },
      items,
    };
    return cachedCatalog;
  } catch {
    return {
      syncedAt: null,
      source: "local",
      counts: {
        uniques: 0,
        gems: 0,
        supports: 0,
        runes: 0,
        currency: 0,
        bases: 0,
      },
      items: GAME_ENTITIES_DB,
    };
  }
}

let cachedItemTranslationIndex: {
  uniqueByEn: Map<string, string>;
  baseByEn: Map<string, { namePt: string; nameEn: string }>;
  sortedBases: Array<{ nameEn: string; namePt: string; lower: string; re: RegExp }>;
} | null = null;

function getItemTranslationIndex() {
  if (cachedItemTranslationIndex) return cachedItemTranslationIndex;
  const catalog = loadMergedPoe2Catalog();
  const uniqueByEn = new Map<string, string>();
  const baseByEn = new Map<string, { namePt: string; nameEn: string }>();

  for (const item of catalog.items) {
    if (item.type === "unique") {
      const k = item.nameEn.trim().toLowerCase();
      if (!uniqueByEn.has(k)) uniqueByEn.set(k, item.namePt);
      if (item.baseTypeEn && item.baseTypePt) {
        const bk = item.baseTypeEn.trim().toLowerCase();
        if (!baseByEn.has(bk)) {
          baseByEn.set(bk, { namePt: item.baseTypePt, nameEn: item.baseTypeEn });
        }
      }
    } else if (item.type === "base" || item.type === "rune" || item.type === "currency") {
      const k = item.nameEn.trim().toLowerCase();
      if (!baseByEn.has(k)) {
        baseByEn.set(k, { namePt: item.namePt, nameEn: item.nameEn });
      }
    }
  }

  const sortedBases = Array.from(baseByEn.values())
    .filter((b) => b.nameEn.length >= 3)
    .sort((a, b) => b.nameEn.length - a.nameEn.length)
    .map((b) => {
      const escaped = b.nameEn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return {
        ...b,
        lower: b.nameEn.toLowerCase(),
        re: new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, "i"),
      };
    });

  cachedItemTranslationIndex = { uniqueByEn, baseByEn, sortedBases };
  return cachedItemTranslationIndex;
}

/**
 * Resolve o nome oficial PT-BR da GGG para qualquer item importado em inglês
 * (Único, Normal, Mágico ou Raro), retornando também o `baseTypeEn` oficial.
 */
export function resolveOfficialItemNamePt(input: {
  nameEn?: string;
  baseTypeEn?: string;
  rarity?: string;
}): { namePt: string; baseTypeEn?: string; baseTypePt?: string } {
  const nameEn = (input.nameEn ?? "").trim();
  const baseTypeEn = (input.baseTypeEn ?? "").trim();
  const rarity = (input.rarity ?? "").toLowerCase();
  const { uniqueByEn, baseByEn, sortedBases } = getItemTranslationIndex();

  // 1. Único oficial
  if (rarity === "unique" && nameEn) {
    const uPt = uniqueByEn.get(nameEn.toLowerCase());
    const bHit = baseTypeEn ? baseByEn.get(baseTypeEn.toLowerCase()) : undefined;
    if (uPt) {
      return {
        namePt: uPt,
        baseTypeEn: bHit?.nameEn ?? (baseTypeEn || undefined),
        baseTypePt: bHit?.namePt,
      };
    }
  }

  // 2. Match exato por baseTypeEn ou nameEn
  if (baseTypeEn) {
    const bHit = baseByEn.get(baseTypeEn.toLowerCase());
    if (bHit) {
      return { namePt: bHit.namePt, baseTypeEn: bHit.nameEn, baseTypePt: bHit.namePt };
    }
  }
  if (nameEn) {
    const directHit =
      uniqueByEn.get(nameEn.toLowerCase()) ??
      baseByEn.get(nameEn.toLowerCase())?.namePt;
    if (directHit) {
      const bHit = baseByEn.get(nameEn.toLowerCase());
      return {
        namePt: directHit,
        baseTypeEn: bHit?.nameEn ?? (baseTypeEn || undefined),
        baseTypePt: bHit?.namePt,
      };
    }
  }

  // 3. Item Mágico/Raro cujo nome em inglês contém a base oficial (ex: "Brimmed Helm of the Wrestler" -> "Elmo com Aba")
  const probe = `${baseTypeEn} ${nameEn}`.trim();
  const probeLower = probe.toLowerCase();
  if (probeLower) {
    for (const b of sortedBases) {
      if (probeLower.includes(b.lower) && b.re.test(probe)) {
        return { namePt: b.namePt, baseTypeEn: b.nameEn, baseTypePt: b.namePt };
      }
    }
  }

  return {
    namePt: nameEn || baseTypeEn,
    baseTypeEn: baseTypeEn || undefined,
  };
}
