import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import {
  ascendancies,
  builds,
  buildVariants,
  patches,
  poeClasses,
  userSavedBuilds,
  users,
} from "@/db/schema";
import {
  getBuildProgressionSummary,
  parseBuildSkillsList,
  slugifyBuildFilename,
  type Poe2BuildFileSchema,
} from "@/lib/poe2-build-export";
import { POE2_ACT_STAGES, type ActStageId } from "@/data/poe2-acts-guide";
import type {
  GearSlotRecommendation,
  SkillGroupSetup,
} from "@/data/sample-builds";
import { enforceRateLimit } from "@/lib/rate-limit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const VALID_BUILD_TYPES = new Set(["starter", "endgame", "speed-leveling"]);
const VALID_BUDGETS = new Set(["ssf-zero", "barato", "medio", "alto"]);
const VALID_DIFFICULTIES = new Set(["Fácil", "Moderada", "Avançada"]);
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "profile:builds:publish",
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (limited) return limited;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Você precisa estar logado para publicar uma build." },
      { status: 401 }
    );
  }

  if (!db) {
    return NextResponse.json(
      { error: "Serviço de banco de dados indisponível no momento." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json(
      { error: "Identificador de build inválido." },
      { status: 400 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (body.confirmAuthorship !== true) {
    return NextResponse.json(
      {
        error:
          "Confirme que a build é de sua própria autoria antes de publicar.",
      },
      { status: 400 }
    );
  }

  const [saved] = await db
    .select()
    .from(userSavedBuilds)
    .where(
      and(
        eq(userSavedBuilds.id, id),
        eq(userSavedBuilds.userId, session.user.id)
      )
    )
    .limit(1);

  if (!saved) {
    return NextResponse.json(
      { error: "Build não encontrada no seu perfil." },
      { status: 404 }
    );
  }

  // Garante regra de própria autoria: apenas builds criadas pelo usuário no Planejador
  if (saved.source !== "planner") {
    return NextResponse.json(
      {
        error:
          "Apenas builds de própria autoria (criadas no Planejador) podem ser publicadas na comunidade.",
      },
      { status: 403 }
    );
  }

  const summaryPt =
    typeof body.summaryPt === "string" ? body.summaryPt.trim().slice(0, 2000) : "";
  if (summaryPt.length < 15) {
    return NextResponse.json(
      {
        error:
          "Escreva um resumo explicando como a build funciona (mínimo de 15 caracteres).",
      },
      { status: 400 }
    );
  }

  const rawObj =
    saved.rawBuildJson && typeof saved.rawBuildJson === "object"
      ? (saved.rawBuildJson as Partial<Poe2BuildFileSchema> & {
          publishedBuildId?: string;
          publishedSlug?: string;
        })
      : {};

  const parsedSkills = parseBuildSkillsList(rawObj.skills);
  const defaultMainSkillPt = parsedSkills[0]?.activeNamePt ?? saved.name;
  const defaultMainSkillEn = parsedSkills[0]?.activeNameEn ?? saved.name;

  const mainSkillPt =
    typeof body.mainSkillPt === "string" && body.mainSkillPt.trim()
      ? body.mainSkillPt.trim().slice(0, 80)
      : defaultMainSkillPt.slice(0, 80);
  const mainSkillEn =
    typeof body.mainSkillEn === "string" && body.mainSkillEn.trim()
      ? body.mainSkillEn.trim().slice(0, 80)
      : defaultMainSkillEn.slice(0, 80);

  const buildType =
    typeof body.buildType === "string" && VALID_BUILD_TYPES.has(body.buildType)
      ? body.buildType
      : "endgame";
  const budgetTier =
    typeof body.budgetTier === "string" && VALID_BUDGETS.has(body.budgetTier)
      ? body.budgetTier
      : "medio";
  const difficulty =
    typeof body.difficulty === "string" &&
    VALID_DIFFICULTIES.has(body.difficulty)
      ? body.difficulty
      : "Moderada";

  // Valida FKs (patch, class, ascendancy) no banco
  const [currentPatchRows, classRows, ascRows, userRows] = await Promise.all([
    db
      .select({ code: patches.code })
      .from(patches)
      .where(eq(patches.isCurrent, true))
      .limit(1),
    db
      .select({ id: poeClasses.id })
      .from(poeClasses)
      .where(eq(poeClasses.id, saved.classId))
      .limit(1),
    db
      .select({ id: ascendancies.id, classId: ascendancies.classId })
      .from(ascendancies)
      .where(eq(ascendancies.classId, saved.classId)),
    db
      .select({
        name: users.name,
        username: users.username,
        isVerifiedCreator: users.isVerifiedCreator,
      })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1),
  ]);

  const patchCode = currentPatchRows[0]?.code ?? "1.0.1";
  const validClassId = classRows[0]?.id;
  if (!validClassId) {
    return NextResponse.json(
      {
        error: `A classe "${saved.classId}" ainda não está disponível para publicação pública.`,
      },
      { status: 400 }
    );
  }

  const matchedAsc =
    ascRows.find((a) => a.id === saved.ascendancyId) ?? ascRows[0];
  if (!matchedAsc) {
    return NextResponse.json(
      {
        error: `Nenhuma ascendência encontrada no banco para a classe "${validClassId}".`,
      },
      { status: 400 }
    );
  }

  const authorUser = userRows[0];
  const authorName =
    authorUser?.name?.trim() ||
    authorUser?.username?.trim() ||
    session.user.name ||
    "Exilado";
  const isVerified = Boolean(authorUser?.isVerifiedCreator);

  // Converte skills do Planejador para o formato SkillGroupSetup do Guia Público
  const skillSetups: SkillGroupSetup[] = parsedSkills.map((g, idx) => ({
    id: `skill-${idx + 1}`,
    rolePt: idx === 0 ? "Habilidade Principal" : `Habilidade Auxiliar ${idx}`,
    activeGem: {
      namePt: g.activeNamePt,
      nameEn: g.activeNameEn,
      attribute: "INT",
      isSupport: false,
      notePt: g.levelRange ? `Faixa de nível: ${g.levelRange}` : undefined,
    },
    supports: g.supports.map((s) => ({
      namePt: s.namePt,
      nameEn: s.nameEn,
      attribute: "INT",
      isSupport: true,
    })),
  }));

  // Monta as variantes (1 por etapa preenchida se for Sequência, ou 1 variante única)
  const progression = getBuildProgressionSummary(rawObj);
  const actStages = rawObj.act_stages ?? {};

  const variantsToInsert: Array<{
    namePt: string;
    stageLabel: string;
    sortOrder: number;
    skillSetups: SkillGroupSetup[];
    gearSlots: GearSlotRecommendation[];
    passiveTreeData: {
      allocatedNodeIds: string[];
      ascendancyOrderPt: string[];
      spiritTotal: number;
    };
    notesMarkdownPt: string;
  }> = [];

  if (
    progression.mode === "progression" &&
    progression.filledStageIds.length > 0
  ) {
    progression.filledStageIds.forEach((stageId: ActStageId, idx: number) => {
      const meta = POE2_ACT_STAGES.find((s) => s.id === stageId);
      const stageData = actStages[stageId];
      variantsToInsert.push({
        namePt: meta?.labelPt ?? stageId,
        stageLabel: meta?.shortLabel ?? stageId,
        sortOrder: idx,
        skillSetups,
        gearSlots: stageData?.gearSlots ?? [],
        passiveTreeData: {
          allocatedNodeIds:
            stageData?.allocatedNodeIds?.length
              ? stageData.allocatedNodeIds
              : saved.allocatedNodeIds ?? [],
          ascendancyOrderPt: [],
          spiritTotal: 100,
        },
        notesMarkdownPt:
          stageData?.notesPt ??
          `Etapa ${meta?.labelPt ?? stageId} (${meta?.levelRange ?? ""}) da build ${saved.name}.`,
      });
    });
  } else {
    variantsToInsert.push({
      namePt:
        buildType === "starter"
          ? "League Starter / Campanha"
          : buildType === "speed-leveling"
            ? "Leveling Rápido"
            : "Endgame Principal",
      stageLabel: buildType === "endgame" ? "Endgame" : "Campanha",
      sortOrder: 0,
      skillSetups,
      gearSlots: Array.isArray(rawObj.inventory_slots)
        ? rawObj.inventory_slots
        : [],
      passiveTreeData: {
        allocatedNodeIds: saved.allocatedNodeIds ?? [],
        ascendancyOrderPt: [],
        spiritTotal: 100,
      },
      notesMarkdownPt: summaryPt,
    });
  }

  const tags = [
    "Comunidade",
    ...(progression.mode === "progression" ? ["Sequência por Atos"] : []),
    ...(buildType === "starter" ? ["League Starter"] : []),
    ...(buildType === "endgame" ? ["Endgame"] : []),
  ];

  // Verifica se esta build já foi publicada antes pelo mesmo autor (atualiza em vez de duplicar)
  let existingPublishedId: string | null = null;
  let finalSlug = rawObj.publishedSlug ?? "";

  if (
    typeof rawObj.publishedBuildId === "string" &&
    UUID_RE.test(rawObj.publishedBuildId)
  ) {
    const [existingPub] = await db
      .select({ id: builds.id, slug: builds.slug })
      .from(builds)
      .where(
        and(
          eq(builds.id, rawObj.publishedBuildId),
          eq(builds.authorId, session.user.id)
        )
      )
      .limit(1);
    if (existingPub) {
      existingPublishedId = existingPub.id;
      finalSlug = existingPub.slug;
    }
  }

  const { publishedRow, nextRawBuildJson } = await db.transaction(async (tx) => {
    let pubRow: typeof builds.$inferSelect;

    if (existingPublishedId) {
      const [updated] = await tx
        .update(builds)
        .set({
          titlePt: saved.name,
          titleEn: saved.name,
          summaryPt,
          authorName,
          isVerified,
          patchCode,
          classId: validClassId,
          ascendancyId: matchedAsc.id,
          mainSkillPt,
          mainSkillEn,
          buildType,
          budgetTier,
          difficulty,
          tags,
          status: "published",
          updatedAt: new Date(),
        })
        .where(eq(builds.id, existingPublishedId))
        .returning();

      pubRow = updated;

      // Substitui variantes pela versão mais recente
      await tx
        .delete(buildVariants)
        .where(eq(buildVariants.buildId, existingPublishedId));
      await tx.insert(buildVariants).values(
        variantsToInsert.map((v) => ({
          buildId: existingPublishedId!,
          ...v,
        }))
      );
    } else {
      const baseSlug = slugifyBuildFilename(saved.name);
      let candidateSlug = baseSlug;
      const [slugTaken] = await tx
        .select({ id: builds.id })
        .from(builds)
        .where(eq(builds.slug, candidateSlug))
        .limit(1);
      if (slugTaken) {
        candidateSlug = `${baseSlug}-${saved.id.slice(0, 6)}`;
      }
      finalSlug = candidateSlug;

      const [created] = await tx
        .insert(builds)
        .values({
          slug: finalSlug,
          titlePt: saved.name,
          titleEn: saved.name,
          summaryPt,
          authorId: session.user.id,
          authorName,
          isVerified,
          patchCode,
          classId: validClassId,
          ascendancyId: matchedAsc.id,
          mainSkillPt,
          mainSkillEn,
          buildType,
          budgetTier,
          tierRank: "A",
          difficulty,
          tags,
          status: "published",
        })
        .returning();

      pubRow = created;

      await tx.insert(buildVariants).values(
        variantsToInsert.map((v) => ({
          buildId: created.id,
          ...v,
        }))
      );
    }

    // Salva referência de publicação no rawBuildJson da build do perfil
    const nextRaw = {
      ...rawObj,
      publishedBuildId: pubRow.id,
      publishedSlug: pubRow.slug,
      publishedAt: new Date().toISOString(),
    };

    await tx
      .update(userSavedBuilds)
      .set({
        rawBuildJson: nextRaw,
        publishedBuildId: pubRow.id,
        updatedAt: new Date(),
      })
      .where(eq(userSavedBuilds.id, saved.id));

    return { publishedRow: pubRow, nextRawBuildJson: nextRaw };
  });

  revalidateTag("builds");

  return NextResponse.json(
    {
      published: true,
      updatedExisting: Boolean(existingPublishedId),
      slug: publishedRow.slug,
      buildId: publishedRow.id,
      rawBuildJson: nextRawBuildJson,
    },
    { status: existingPublishedId ? 200 : 201 }
  );
}
