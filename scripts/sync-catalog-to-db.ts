for (const envFile of [".env.local", ".env"]) {
  try {
    process.loadEnvFile?.(envFile);
  } catch {
    // Arquivo opcional
  }
}

import { db, isDatabaseConfigured } from "../src/db";
import { gameEntitiesDb, patches } from "../src/db/schema";
import { PATCHES } from "../src/data/poe2-catalog";
import { loadMergedPoe2Catalog } from "../src/lib/pob-catalog-loader";

const BATCH_SIZE = 200;

async function syncCatalogToDb() {
  if (!isDatabaseConfigured || !db) {
    console.error("DATABASE_URL não configurada em .env.local.");
    process.exit(1);
  }

  console.log("Garantindo patches no PostgreSQL...");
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

  const validPatchCodes = new Set(PATCHES.map((p) => p.code));
  const fallbackPatch = PATCHES.find((p) => p.isCurrent)?.code ?? PATCHES[0].code;

  const merged = loadMergedPoe2Catalog();
  console.log(`Sincronizando ${merged.items.length} entidades para game_entities_db...`);

  let synced = 0;
  for (let i = 0; i < merged.items.length; i += BATCH_SIZE) {
    const chunk = merged.items.slice(i, i + BATCH_SIZE);
    for (const item of chunk) {
      const patchCode = validPatchCodes.has(item.patchCode)
        ? item.patchCode
        : fallbackPatch;

      const statsJson = {
        baseTypePt: item.baseTypePt ?? null,
        propertiesPt: item.propertiesPt ?? null,
        requirementsPt: item.requirementsPt ?? null,
        implicitsPt: item.implicitsPt ?? [],
        explicitsPt: item.explicitsPt ?? [],
        flavorPt: item.flavorPt ?? null,
        spiritCost: item.spiritCost ?? null,
        tags: item.tags ?? null,
        aliases: item.aliases ?? null,
        iconPath: item.iconPath ?? null,
        officialImageUrl: item.officialImageUrl ?? null,
        officialStaticId: item.officialStaticId ?? null,
        patchStatus: item.patchStatus ?? null,
        patchChangeNotePt: item.patchChangeNotePt ?? null,
      };

      await db
        .insert(gameEntitiesDb)
        .values({
          id: item.id,
          type: item.type,
          namePt: item.namePt,
          nameEn: item.nameEn,
          baseTypeEn: item.baseTypeEn ?? null,
          rarity: item.rarity,
          attribute: item.attribute ?? null,
          slot: item.slot ?? null,
          statsJson,
          patchCode,
        })
        .onConflictDoUpdate({
          target: gameEntitiesDb.id,
          set: {
            type: item.type,
            namePt: item.namePt,
            nameEn: item.nameEn,
            baseTypeEn: item.baseTypeEn ?? null,
            rarity: item.rarity,
            attribute: item.attribute ?? null,
            slot: item.slot ?? null,
            statsJson,
            patchCode,
          },
        });
      synced++;
    }
    console.log(`  Progresso: ${synced}/${merged.items.length}`);
  }

  console.log(`Sincronização concluída: ${synced} itens em game_entities_db.`);
  process.exit(0);
}

syncCatalogToDb().catch((err) => {
  console.error("Erro ao sincronizar catálogo no PostgreSQL:", err);
  process.exit(1);
});
