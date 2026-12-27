for (const envFile of [".env.local", ".env"]) {
  try {
    process.loadEnvFile?.(envFile);
  } catch {
    // Arquivo opcional
  }
}

import { eq } from "drizzle-orm";
import { db, isDatabaseConfigured } from "./index";
import {
  ascendancies,
  builds,
  buildVariants,
  gameEntitiesDb,
  patches,
  poeClasses,
} from "./schema";
import {
  GAME_ENTITIES_DB,
  PATCHES,
  POE_CLASSES,
} from "../data/poe2-catalog";
import { SAMPLE_BUILDS } from "../data/sample-builds";

async function seed() {
  if (!isDatabaseConfigured || !db) {
    console.error(
      "DATABASE_URL não configurada. Copie .env.example para .env.local e preencha sua URL do Supabase."
    );
    process.exit(1);
  }

  console.log("Seeding patches...");
  for (const p of PATCHES) {
    await db
      .insert(patches)
      .values({
        code: p.code,
        name: p.name,
        isCurrent: p.isCurrent,
        releasedAt: new Date(p.releasedAt),
      })
      .onConflictDoNothing();
  }

  console.log("Seeding classes e ascendências...");
  for (const c of POE_CLASSES) {
    await db
      .insert(poeClasses)
      .values({
        id: c.id,
        namePt: c.namePt,
        nameEn: c.nameEn,
        primaryAttributes: c.primaryAttributes,
        accentColor: c.accentColor,
      })
      .onConflictDoNothing();

    for (const a of c.ascendancies) {
      await db
        .insert(ascendancies)
        .values({
          id: a.id,
          classId: a.classId,
          namePt: a.namePt,
          nameEn: a.nameEn,
          taglinePt: a.taglinePt,
        })
        .onConflictDoNothing();
    }
  }

  console.log("Seeding database de itens únicos, gemas, suportes e runas...");
  for (const e of GAME_ENTITIES_DB) {
    await db
      .insert(gameEntitiesDb)
      .values({
        id: e.id,
        type: e.type,
        namePt: e.namePt,
        nameEn: e.nameEn,
        baseTypeEn: e.baseTypeEn ?? null,
        rarity: e.rarity,
        attribute: e.attribute ?? null,
        slot: e.slot ?? null,
        statsJson: {
          implicitsPt: e.implicitsPt ?? [],
          explicitsPt: e.explicitsPt,
          flavorPt: e.flavorPt ?? null,
          spiritCost: e.spiritCost ?? null,
        },
        patchCode: e.patchCode,
      })
      .onConflictDoUpdate({
        target: gameEntitiesDb.id,
        set: {
          type: e.type,
          namePt: e.namePt,
          nameEn: e.nameEn,
          baseTypeEn: e.baseTypeEn ?? null,
          rarity: e.rarity,
          attribute: e.attribute ?? null,
          slot: e.slot ?? null,
          statsJson: {
            implicitsPt: e.implicitsPt ?? [],
            explicitsPt: e.explicitsPt,
            flavorPt: e.flavorPt ?? null,
            spiritCost: e.spiritCost ?? null,
          },
          patchCode: e.patchCode,
        },
      });
  }

  console.log("Seeding builds e variantes (upsert)...");
  for (const b of SAMPLE_BUILDS) {
    const [upserted] = await db
      .insert(builds)
      .values({
        slug: b.slug,
        titlePt: b.titlePt,
        titleEn: b.titleEn,
        summaryPt: b.summaryPt,
        authorName: b.authorName,
        isVerified: b.isVerified,
        patchCode: b.patchCode,
        classId: b.classId,
        ascendancyId: b.ascendancyId,
        mainSkillPt: b.mainSkillPt,
        mainSkillEn: b.mainSkillEn,
        buildType: b.buildType,
        budgetTier: b.budgetTier,
        tierRank: b.tierRank,
        difficulty: b.difficulty,
        tags: b.tags,
        youtubeUrl: b.youtubeId ?? null,
        pobCode: b.pobCode ?? null,
        votesCount: b.votesCount,
        status: "published",
        updatedAt: new Date(b.updatedAt),
      })
      .onConflictDoUpdate({
        target: builds.slug,
        set: {
          titlePt: b.titlePt,
          titleEn: b.titleEn,
          summaryPt: b.summaryPt,
          authorName: b.authorName,
          isVerified: b.isVerified,
          patchCode: b.patchCode,
          classId: b.classId,
          ascendancyId: b.ascendancyId,
          mainSkillPt: b.mainSkillPt,
          mainSkillEn: b.mainSkillEn,
          buildType: b.buildType,
          budgetTier: b.budgetTier,
          tierRank: b.tierRank,
          difficulty: b.difficulty,
          tags: b.tags,
          youtubeUrl: b.youtubeId ?? null,
          pobCode: b.pobCode ?? null,
          votesCount: b.votesCount,
          updatedAt: new Date(b.updatedAt),
        },
      })
      .returning();

    if (upserted) {
      await db
        .delete(buildVariants)
        .where(eq(buildVariants.buildId, upserted.id));

      for (const v of b.variants) {
        await db.insert(buildVariants).values({
          buildId: upserted.id,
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
    }
  }

  console.log("Seed concluído com sucesso!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Erro ao executar seed:", err);
  process.exit(1);
});
