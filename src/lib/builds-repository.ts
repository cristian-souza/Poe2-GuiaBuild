import { cache } from "react";
import { unstable_cache } from "next/cache";
import { SAMPLE_BUILDS, type BuildGuideRecord } from "@/data/sample-builds";
import {
  ALL_ASCENDANCIES,
  PATCHES,
  POE_CLASSES,
  type GameEntityItem,
} from "@/data/poe2-catalog";
import { loadMergedPoe2Catalog } from "@/lib/pob-catalog-loader";
import { db, isDatabaseConfigured } from "@/db";
import {
  ascendancies as ascendanciesTable,
  builds as buildsTable,
  buildVariants,
  patches as patchesTable,
  poeClasses as poeClassesTable,
} from "@/db/schema";
import { and, asc, desc, eq, inArray } from "drizzle-orm";

export interface BuildFilterParams {
  q?: string;
  classId?: string;
  ascendancyId?: string;
  buildType?: string;
  budgetTier?: string;
  tier?: string;
  difficulty?: string;
  patch?: string;
  tag?: string;
  sort?: "popular" | "recent" | "tier";
}

export interface BuildsCatalogFacets {
  totalPublished: number;
  classCounts: Record<string, number>;
  ascendancyCounts: Record<string, number>;
  tierCounts: Record<string, number>;
}

interface SourceCreditMeta {
  creatorName?: string;
  platform?: string;
  sourceUrl?: string;
  creatorUrl?: string;
  isTemporaryCurated?: boolean;
}

const TIER_ORDER: Record<string, number> = { S: 0, A: 1, B: 2, C: 3 };

function mapDbToRecord(
  row: typeof buildsTable.$inferSelect,
  variants: (typeof buildVariants.$inferSelect)[]
): BuildGuideRecord {
  let sourceCredit: SourceCreditMeta | undefined;
  for (const v of variants) {
    const treeJson = (v.passiveTreeData ?? {}) as {
      sourceCredit?: SourceCreditMeta;
    };
    if (treeJson.sourceCredit) {
      sourceCredit = treeJson.sourceCredit;
      break;
    }
  }

  return {
    id: row.id,
    slug: row.slug,
    titlePt: row.titlePt,
    titleEn: row.titleEn,
    summaryPt: row.summaryPt,
    authorName: row.authorName,
    isVerified: row.isVerified,
    patchCode: row.patchCode,
    classId: row.classId,
    ascendancyId: row.ascendancyId,
    mainSkillPt: row.mainSkillPt,
    mainSkillEn: row.mainSkillEn,
    buildType: row.buildType as BuildGuideRecord["buildType"],
    budgetTier: row.budgetTier as BuildGuideRecord["budgetTier"],
    tierRank: row.tierRank as BuildGuideRecord["tierRank"],
    difficulty: row.difficulty as BuildGuideRecord["difficulty"],
    tags: row.tags ?? [],
    youtubeId: row.youtubeUrl ?? undefined,
    pobCode: row.pobCode ?? undefined,
    sourcePlatform: sourceCredit?.platform,
    sourceUrl: sourceCredit?.sourceUrl,
    creatorUrl: sourceCredit?.creatorUrl,
    isTemporaryCurated: sourceCredit?.isTemporaryCurated,
    votesCount: row.votesCount,
    updatedAt: row.updatedAt.toISOString().slice(0, 10),
    variants: variants.map((v) => {
      const treeJson = (v.passiveTreeData ?? {}) as {
        allocatedNodeIds?: string[];
        weaponSet2NodeIds?: string[];
        ascendancyOrderPt?: string[];
        spiritTotal?: number;
      };
      return {
        id: v.id,
        namePt: v.namePt,
        stageLabel: v.stageLabel,
        sortOrder: v.sortOrder,
        spiritTotal: treeJson.spiritTotal ?? 100,
        skillSetups: (v.skillSetups ??
          []) as BuildGuideRecord["variants"][number]["skillSetups"],
        gearSlots: (v.gearSlots ??
          []) as BuildGuideRecord["variants"][number]["gearSlots"],
        allocatedNodeIds: treeJson.allocatedNodeIds ?? [],
        weaponSet2NodeIds: treeJson.weaponSet2NodeIds,
        ascendancyOrderPt: treeJson.ascendancyOrderPt ?? [],
        notesMarkdownPt: v.notesMarkdownPt,
      };
    }),
  };
}

const fetchAllBuildsUncached = async (): Promise<BuildGuideRecord[]> => {
  if (isDatabaseConfigured && db) {
    try {
      const rows = await db
        .select()
        .from(buildsTable)
        .where(eq(buildsTable.status, "published"))
        .orderBy(desc(buildsTable.votesCount));

      if (rows.length > 0) {
        const publishedIds = rows.map((r) => r.id);
        const allVariants = await db
          .select()
          .from(buildVariants)
          .where(inArray(buildVariants.buildId, publishedIds))
          .orderBy(asc(buildVariants.sortOrder));

        const variantsByBuild = new Map<
          string,
          (typeof buildVariants.$inferSelect)[]
        >();
        for (const v of allVariants) {
          const arr = variantsByBuild.get(v.buildId);
          if (arr) arr.push(v);
          else variantsByBuild.set(v.buildId, [v]);
        }

        return rows.map((row) =>
          mapDbToRecord(row, variantsByBuild.get(row.id) ?? [])
        );
      }
    } catch (err) {
      console.error("[builds-repository] fallback para SAMPLE_BUILDS:", err);
    }
  }
  return SAMPLE_BUILDS;
};

const getAllBuildsCached = unstable_cache(
  fetchAllBuildsUncached,
  ["poe2-all-published-builds"],
  { revalidate: 60, tags: ["builds"] }
);

export const getAllBuilds = cache(async (): Promise<BuildGuideRecord[]> => {
  return getAllBuildsCached();
});

function applyBuildFilters(
  list: BuildGuideRecord[],
  filters: BuildFilterParams
): BuildGuideRecord[] {
  const q = filters.q?.trim().toLowerCase();

  let result = list.filter((b) => {
    if (filters.classId && b.classId !== filters.classId) return false;
    if (filters.ascendancyId && b.ascendancyId !== filters.ascendancyId)
      return false;
    if (filters.buildType && b.buildType !== filters.buildType) return false;
    if (filters.budgetTier && b.budgetTier !== filters.budgetTier) return false;
    if (filters.tier && b.tierRank.toUpperCase() !== filters.tier.toUpperCase())
      return false;
    if (filters.difficulty && b.difficulty !== filters.difficulty) return false;
    if (filters.patch && b.patchCode !== filters.patch) return false;
    if (
      filters.tag &&
      !b.tags.some((t) => t.toLowerCase() === filters.tag!.toLowerCase())
    ) {
      return false;
    }
    if (q) {
      const haystack = [
        b.titlePt,
        b.titleEn,
        b.mainSkillPt,
        b.mainSkillEn,
        b.authorName,
        b.sourcePlatform ?? "",
        b.summaryPt,
        ...b.tags,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  if (filters.sort === "recent") {
    result = [...result].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } else if (filters.sort === "tier") {
    result = [...result].sort(
      (a, b) =>
        (TIER_ORDER[a.tierRank] ?? 9) - (TIER_ORDER[b.tierRank] ?? 9) ||
        b.votesCount - a.votesCount
    );
  } else {
    result = [...result].sort((a, b) => b.votesCount - a.votesCount);
  }

  return result;
}

export async function getFilteredBuilds(
  filters: BuildFilterParams
): Promise<BuildGuideRecord[]> {
  const list = await getAllBuilds();
  return applyBuildFilters(list, filters);
}

export async function getBuildsCatalogWithFacets(
  filters: BuildFilterParams
): Promise<{
  builds: BuildGuideRecord[];
  facets: BuildsCatalogFacets;
}> {
  const all = await getAllBuilds();
  const classCounts: Record<string, number> = {};
  const ascendancyCounts: Record<string, number> = {};
  const tierCounts: Record<string, number> = {};

  for (const b of all) {
    classCounts[b.classId] = (classCounts[b.classId] ?? 0) + 1;
    ascendancyCounts[b.ascendancyId] =
      (ascendancyCounts[b.ascendancyId] ?? 0) + 1;
    tierCounts[b.tierRank] = (tierCounts[b.tierRank] ?? 0) + 1;
  }

  return {
    builds: applyBuildFilters(all, filters),
    facets: {
      totalPublished: all.length,
      classCounts,
      ascendancyCounts,
      tierCounts,
    },
  };
}

export const getBuildBySlug = cache(
  async (slug: string): Promise<BuildGuideRecord | null> => {
    if (isDatabaseConfigured && db) {
      try {
        const [row] = await db
          .select()
          .from(buildsTable)
          .where(
            and(
              eq(buildsTable.slug, slug),
              eq(buildsTable.status, "published")
            )
          )
          .limit(1);

        if (row) {
          const variants = await db
            .select()
            .from(buildVariants)
            .where(eq(buildVariants.buildId, row.id))
            .orderBy(asc(buildVariants.sortOrder));

          return mapDbToRecord(row, variants);
        }
      } catch (err) {
        console.error("[builds-repository] erro em getBuildBySlug:", err);
      }
    }
    const list = await getAllBuilds();
    return list.find((b) => b.slug === slug) ?? null;
  }
);

export async function ensurePublishedBuildInDb(
  slug: string
): Promise<{ id: string; votesCount: number } | null> {
  if (!isDatabaseConfigured || !db) return null;

  const [existing] = await db
    .select({ id: buildsTable.id, votesCount: buildsTable.votesCount })
    .from(buildsTable)
    .where(and(eq(buildsTable.slug, slug), eq(buildsTable.status, "published")))
    .limit(1);

  if (existing) return existing;

  const sample = SAMPLE_BUILDS.find((b) => b.slug === slug);
  if (!sample) return null;

  const patchMeta =
    PATCHES.find((p) => p.code === sample.patchCode) ?? PATCHES[0];
  const classMeta = POE_CLASSES.find((c) => c.id === sample.classId);
  const ascMeta = ALL_ASCENDANCIES.find((a) => a.id === sample.ascendancyId);

  if (!patchMeta || !classMeta || !ascMeta) return null;

  await db
    .insert(patchesTable)
    .values({
      code: patchMeta.code,
      name: patchMeta.name,
      isCurrent: patchMeta.isCurrent,
      releasedAt: new Date(patchMeta.releasedAt),
    })
    .onConflictDoNothing();

  await db
    .insert(poeClassesTable)
    .values({
      id: classMeta.id,
      namePt: classMeta.namePt,
      nameEn: classMeta.nameEn,
      primaryAttributes: classMeta.primaryAttributes,
      accentColor: classMeta.accentColor,
    })
    .onConflictDoNothing();

  await db
    .insert(ascendanciesTable)
    .values({
      id: ascMeta.id,
      classId: ascMeta.classId,
      namePt: ascMeta.namePt,
      nameEn: ascMeta.nameEn,
      taglinePt: ascMeta.taglinePt,
    })
    .onConflictDoNothing();

  const [inserted] = await db
    .insert(buildsTable)
    .values({
      slug: sample.slug,
      titlePt: sample.titlePt,
      titleEn: sample.titleEn,
      summaryPt: sample.summaryPt,
      authorName: sample.authorName,
      isVerified: sample.isVerified,
      patchCode: sample.patchCode,
      classId: sample.classId,
      ascendancyId: sample.ascendancyId,
      mainSkillPt: sample.mainSkillPt,
      mainSkillEn: sample.mainSkillEn,
      buildType: sample.buildType,
      budgetTier: sample.budgetTier,
      tierRank: sample.tierRank,
      difficulty: sample.difficulty,
      tags: sample.tags,
      youtubeUrl: sample.youtubeId ?? null,
      pobCode: sample.pobCode ?? null,
      votesCount: sample.votesCount,
      status: "published",
      updatedAt: new Date(sample.updatedAt),
    })
    .onConflictDoNothing()
    .returning({ id: buildsTable.id, votesCount: buildsTable.votesCount });

  if (inserted) {
    for (const v of sample.variants) {
      await db.insert(buildVariants).values({
        buildId: inserted.id,
        namePt: v.namePt,
        stageLabel: v.stageLabel,
        sortOrder: v.sortOrder,
        skillSetups: v.skillSetups,
        gearSlots: v.gearSlots,
        passiveTreeData: {
          allocatedNodeIds: v.allocatedNodeIds,
          weaponSet2NodeIds: v.weaponSet2NodeIds ?? [],
          ascendancyOrderPt: v.ascendancyOrderPt,
          spiritTotal: v.spiritTotal,
        },
        notesMarkdownPt: v.notesMarkdownPt,
      });
    }
    return inserted;
  }

  const [afterConflict] = await db
    .select({ id: buildsTable.id, votesCount: buildsTable.votesCount })
    .from(buildsTable)
    .where(and(eq(buildsTable.slug, slug), eq(buildsTable.status, "published")))
    .limit(1);

  return afterConflict ?? null;
}

export function getClassMeta(classId: string) {
  return POE_CLASSES.find((c) => c.id === classId);
}

export function getAscendancyMeta(ascendancyId: string) {
  return ALL_ASCENDANCIES.find((a) => a.id === ascendancyId);
}

export function getCurrentPatch() {
  return PATCHES.find((p) => p.isCurrent) ?? PATCHES[0];
}

export async function searchGlobalEntities(query: string): Promise<{
  builds: BuildGuideRecord[];
  entities: GameEntityItem[];
}> {
  const [allBuilds, catalog] = await Promise.all([
    getAllBuilds(),
    Promise.resolve(loadMergedPoe2Catalog().items),
  ]);
  const q = query.trim().toLowerCase();
  if (!q) {
    return {
      builds: allBuilds.slice(0, 4),
      entities: catalog.slice(0, 4),
    };
  }
  const matchedBuilds = allBuilds
    .filter((b) =>
      `${b.titlePt} ${b.titleEn} ${b.mainSkillPt} ${b.mainSkillEn} ${b.authorName} ${b.sourcePlatform ?? ""}`
        .toLowerCase()
        .includes(q)
    )
    .slice(0, 5);

  const matchedEntities = catalog
    .filter((e) =>
      `${e.namePt} ${e.nameEn} ${e.baseTypeEn ?? ""}`.toLowerCase().includes(q)
    )
    .slice(0, 6);

  return { builds: matchedBuilds, entities: matchedEntities };
}
