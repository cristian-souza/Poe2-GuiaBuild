import { cache } from "react";
import { ilike, or } from "drizzle-orm";
import { db, isDatabaseConfigured } from "@/db";
import { gameEntitiesDb } from "@/db/schema";
import type { GameEntityItem } from "@/data/poe2-catalog";
import { loadMergedPoe2Catalog } from "@/lib/pob-catalog-loader";

interface StoredStatsJson {
  baseTypePt?: string;
  propertiesPt?: string[];
  requirementsPt?: string;
  implicitsPt?: string[];
  explicitsPt?: string[];
  flavorPt?: string | null;
  spiritCost?: number | null;
  tags?: string[];
  aliases?: string[];
  iconPath?: string;
  officialImageUrl?: string;
  officialStaticId?: string;
  patchStatus?: GameEntityItem["patchStatus"];
  patchChangeNotePt?: string;
}

function mapDbRowToEntity(
  row: typeof gameEntitiesDb.$inferSelect
): GameEntityItem {
  const stats = (row.statsJson ?? {}) as StoredStatsJson;
  return {
    id: row.id,
    type: row.type as GameEntityItem["type"],
    namePt: row.namePt,
    nameEn: row.nameEn,
    baseTypeEn: row.baseTypeEn ?? undefined,
    baseTypePt: stats.baseTypePt,
    rarity: row.rarity as GameEntityItem["rarity"],
    attribute: (row.attribute ?? undefined) as GameEntityItem["attribute"],
    slot: row.slot ?? undefined,
    propertiesPt: stats.propertiesPt,
    requirementsPt: stats.requirementsPt,
    implicitsPt: stats.implicitsPt,
    explicitsPt: Array.isArray(stats.explicitsPt) ? stats.explicitsPt : [],
    flavorPt: stats.flavorPt ?? undefined,
    spiritCost: stats.spiritCost ?? undefined,
    tags: stats.tags,
    aliases: stats.aliases,
    iconPath: stats.iconPath,
    officialImageUrl: stats.officialImageUrl,
    officialStaticId: stats.officialStaticId,
    patchCode: row.patchCode,
    patchStatus: stats.patchStatus,
    patchChangeNotePt: stats.patchChangeNotePt,
  };
}

export interface CatalogCounts {
  uniques: number;
  gems: number;
  supports: number;
  runes: number;
  currency: number;
  bases: number;
}

export interface CatalogRepositoryResult {
  items: GameEntityItem[];
  source: "postgres" | "merged-json";
  counts: CatalogCounts;
  syncedAt: string | null;
}

function computeCounts(items: GameEntityItem[]): CatalogCounts {
  const counts: CatalogCounts = {
    uniques: 0,
    gems: 0,
    supports: 0,
    runes: 0,
    currency: 0,
    bases: 0,
  };
  for (const item of items) {
    if (item.type === "unique") counts.uniques++;
    else if (item.type === "gem") counts.gems++;
    else if (item.type === "support") counts.supports++;
    else if (item.type === "rune") counts.runes++;
    else if (item.type === "currency") counts.currency++;
    else if (item.type === "base") counts.bases++;
  }
  return counts;
}

const fetchCatalogFromDbUncached = async (): Promise<CatalogRepositoryResult> => {
  if (isDatabaseConfigured && db) {
    try {
      const rows = await db.select().from(gameEntitiesDb);
      // Só substitui o catálogo completo em disco se o banco já tiver sido sincronizado (>= 100 itens)
      if (rows.length >= 100) {
        const items = rows.map(mapDbRowToEntity);
        return {
          items,
          source: "postgres",
          counts: computeCounts(items),
          syncedAt: new Date().toISOString(),
        };
      }
    } catch (err) {
      console.error(
        "[catalog-repository] fallback para catálogo local:",
        err
      );
    }
  }

  const merged = loadMergedPoe2Catalog();
  return {
    items: merged.items,
    source: "merged-json",
    counts: merged.counts,
    syncedAt: merged.syncedAt,
  };
};

const CATALOG_CACHE_TTL_MS = 5 * 60 * 1000;

interface InMemoryCatalogCache {
  data: CatalogRepositoryResult | null;
  expiresAt: number;
  inFlight: Promise<CatalogRepositoryResult> | null;
}

const globalForCatalog = globalThis as unknown as {
  __poe2CatalogCache?: InMemoryCatalogCache;
};

function getMemoryCache(): InMemoryCatalogCache {
  if (!globalForCatalog.__poe2CatalogCache) {
    globalForCatalog.__poe2CatalogCache = {
      data: null,
      expiresAt: 0,
      inFlight: null,
    };
  }
  return globalForCatalog.__poe2CatalogCache;
}

/**
 * Cache em memória com TTL (5 min) e deduplicação de chamadas concorrentes.
 * Substitui `unstable_cache` do Next.js, cujo limite rígido de 2MB rejeitava
 * o catálogo completo (~2,96MB) gerando unhandledRejection.
 */
async function getCatalogCached(): Promise<CatalogRepositoryResult> {
  const store = getMemoryCache();
  const now = Date.now();

  if (store.data && now < store.expiresAt) {
    return store.data;
  }

  if (!store.inFlight) {
    store.inFlight = fetchCatalogFromDbUncached()
      .then((result) => {
        store.data = result;
        store.expiresAt = Date.now() + CATALOG_CACHE_TTL_MS;
        return result;
      })
      .finally(() => {
        store.inFlight = null;
      });
  }

  return store.inFlight;
}

export const getCatalogEntities = cache(
  async (): Promise<CatalogRepositoryResult> => {
    return getCatalogCached();
  }
);

export async function searchCatalogEntities(
  query: string,
  limit = 6
): Promise<GameEntityItem[]> {
  const q = query.trim();

  if (isDatabaseConfigured && db && q.length >= 2) {
    try {
      const pattern = `%${q}%`;
      const rows = await db
        .select()
        .from(gameEntitiesDb)
        .where(
          or(
            ilike(gameEntitiesDb.namePt, pattern),
            ilike(gameEntitiesDb.nameEn, pattern),
            ilike(gameEntitiesDb.baseTypeEn, pattern)
          )
        )
        .limit(limit);

      if (rows.length > 0) {
        return rows.map(mapDbRowToEntity);
      }
    } catch (err) {
      console.error("[catalog-repository] erro na busca SQL:", err);
    }
  }

  const { items } = await getCatalogEntities();
  if (!q) return items.slice(0, limit);
  const lower = q.toLowerCase();
  return items
    .filter((e) =>
      `${e.namePt} ${e.nameEn} ${e.baseTypeEn ?? ""}`
        .toLowerCase()
        .includes(lower)
    )
    .slice(0, limit);
}
