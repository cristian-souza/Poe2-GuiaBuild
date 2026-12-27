import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { userSavedBuilds } from "@/db/schema";
import { resolveImportedBuildFile } from "@/lib/profile-builds-server";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  mergeBuildFilesIntoProgression,
  slugifyBuildFilename,
  type Poe2BuildMode,
} from "@/lib/poe2-build-export";
import type { ActStageId } from "@/data/poe2-acts-guide";

interface BatchFileInput {
  rawText: string;
  fileName?: string;
  name?: string;
  stageId?: ActStageId;
}

type ConflictAction = "update" | "keep_both";

interface ExistingBuildRef {
  id: string;
  name: string;
  fileName: string;
  updatedAt: Date;
}

const VALID_STAGES = new Set<ActStageId>([
  "act1",
  "act2",
  "act3",
  "act4",
  "act5",
  "act6",
  "endgame",
]);

function normalizeBuildKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function findDuplicateBuild(
  existing: ExistingBuildRef[],
  incomingName: string,
  incomingFileName: string
): ExistingBuildRef | undefined {
  const nameKey = normalizeBuildKey(incomingName);
  const fileKey = incomingFileName.toLowerCase();
  return existing.find(
    (r) =>
      normalizeBuildKey(r.name) === nameKey ||
      r.fileName.toLowerCase() === fileKey
  );
}

function makeUniqueBuildName(
  existing: ExistingBuildRef[],
  baseName: string
): { name: string; fileName: string } {
  let suffix = 2;
  while (
    existing.some(
      (r) =>
        normalizeBuildKey(r.name) ===
          normalizeBuildKey(`${baseName} (${suffix})`) ||
        r.fileName.toLowerCase() ===
          `${slugifyBuildFilename(`${baseName}-${suffix}`)}.build`
    )
  ) {
    suffix++;
  }
  const name = `${baseName} (${suffix})`.slice(0, 120);
  const fileName = `${slugifyBuildFilename(name)}.build`;
  return { name, fileName };
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Requisição inválida." },
      { status: 400 }
    );
  }

  const previewOnly = body.previewOnly === true;
  const MAX_RAW_TEXT_LENGTH = 2 * 1024 * 1024;
  const MAX_BATCH_FILES = 10;

  if (typeof body.rawText === "string" && body.rawText.length > MAX_RAW_TEXT_LENGTH) {
    return NextResponse.json(
      { error: "O arquivo .build excede o limite de 2 MB." },
      { status: 413 }
    );
  }
  if (Array.isArray(body.files)) {
    if (body.files.length > MAX_BATCH_FILES) {
      return NextResponse.json(
        { error: `Envie no máximo ${MAX_BATCH_FILES} arquivos .build por vez.` },
        { status: 400 }
      );
    }
    for (const f of body.files as BatchFileInput[]) {
      if (f && typeof f.rawText === "string" && f.rawText.length > MAX_RAW_TEXT_LENGTH) {
        return NextResponse.json(
          { error: "Um dos arquivos .build excede o limite de 2 MB." },
          { status: 413 }
        );
      }
    }
  }
  const fallbackClassId =
    typeof body.classId === "string" && body.classId.trim()
      ? body.classId.trim().toLowerCase()
      : "";

  // Modo previewOnly: apenas valida e reconcilia passivas, itens, gemas e habilidades
  // contra o catálogo oficial GGG — NÃO grava nada no banco de dados!
  if (previewOnly) {
    const limited = await enforceRateLimit(request, {
      namespace: "profile:builds:import-preview",
      limit: 20,
      windowMs: 5 * 60 * 1000,
    });
    if (limited) return limited;

    try {
      let rawToResolve = typeof body.rawText === "string" ? body.rawText : "";
      let customName =
        typeof body.name === "string" && body.name.trim()
          ? body.name.trim().slice(0, 120)
          : undefined;

      if (Array.isArray(body.files) && body.files.length > 0) {
        const rawFiles = (body.files as BatchFileInput[]).filter(
          (f) => f && typeof f.rawText === "string" && f.rawText.trim().length > 0
        );
        if (rawFiles.length === 0) {
          return NextResponse.json(
            { error: "Envie ao menos um arquivo .build válido." },
            { status: 400 }
          );
        }
        const sequenceName =
          typeof body.sequenceName === "string" && body.sequenceName.trim()
            ? body.sequenceName.trim().slice(0, 120)
            : "Sequência Importada";
        const mergedEntries = rawFiles.map((f, idx) => {
          const fallbackStage: ActStageId = (
            ["act1", "act2", "act3", "act4", "act5", "act6", "endgame"] as const
          )[Math.min(idx, 6)];
          const stageId: ActStageId =
            f.stageId && VALID_STAGES.has(f.stageId)
              ? f.stageId
              : fallbackStage;
          return {
            rawText: f.rawText,
            fileName: f.fileName?.trim() || `etapa-${idx + 1}.build`,
            stageId,
          };
        });
        const mergedObj = mergeBuildFilesIntoProgression(
          mergedEntries,
          sequenceName
        );
        rawToResolve = JSON.stringify(mergedObj);
        customName = sequenceName;
      }

      if (!rawToResolve.trim()) {
        return NextResponse.json(
          { error: "Envie o conteúdo de um arquivo .build válido." },
          { status: 400 }
        );
      }

      const resolved = await resolveImportedBuildFile(
        rawToResolve,
        customName,
        fallbackClassId
      );
      const finalName = customName || resolved.name;

      return NextResponse.json(
        {
          previewOnly: true,
          mode:
            resolved.rawBuildJson.build_mode ??
            (resolved.actsCount >= 2 ? "progression" : "single"),
          resolved: {
            name: finalName,
            classId: resolved.classId,
            ascendancyId: resolved.ascendancyId,
            allocatedNodeIds: resolved.allocatedNodeIds,
            attributeChoices: resolved.attributeChoices,
            rawBuildJson: { ...resolved.rawBuildJson, name: finalName },
          },
          matchedCount: resolved.allocatedNodeIds.length,
          unmatchedIds: resolved.unmatchedIds,
          equipmentCount: resolved.equipmentCount,
          matchedItemsCount: resolved.matchedItemsCount,
          unmatchedItems: resolved.unmatchedItems,
          skillsCount: resolved.skillsCount,
          matchedSkillsCount: resolved.matchedSkillsCount,
          unmatchedSkills: resolved.unmatchedSkills,
          actsCount: resolved.actsCount,
        },
        { status: 200 }
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível validar o arquivo .build.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Faça login para importar arquivos .build no seu perfil." },
      { status: 401 }
    );
  }

  if (!db) {
    return NextResponse.json(
      { error: "Banco de dados não configurado (.env.local)." },
      { status: 503 }
    );
  }

  const conflictAction: ConflictAction | undefined =
    body.conflictAction === "update" || body.conflictAction === "keep_both"
      ? body.conflictAction
      : undefined;

  const existingRows: ExistingBuildRef[] = await db
    .select({
      id: userSavedBuilds.id,
      name: userSavedBuilds.name,
      fileName: userSavedBuilds.fileName,
      updatedAt: userSavedBuilds.updatedAt,
    })
    .from(userSavedBuilds)
    .where(eq(userSavedBuilds.userId, session.user.id));

  // ── IMPORTAÇÃO EM LOTE (vários arquivos .build: Mesma Sequência ou Builds Únicas) ──
  if (Array.isArray(body.files) && body.files.length > 0) {
    const rawFiles = (body.files as BatchFileInput[]).filter(
      (f) => f && typeof f.rawText === "string" && f.rawText.trim().length > 0
    );
    if (rawFiles.length === 0) {
      return NextResponse.json(
        { error: "Envie ao menos um arquivo .build válido." },
        { status: 400 }
      );
    }

    const importMode: Poe2BuildMode =
      body.importMode === "progression" ? "progression" : "single";

    try {
      if (importMode === "progression") {
        const sequenceName =
          typeof body.sequenceName === "string"
            ? body.sequenceName.trim().slice(0, 120)
            : "";
        if (sequenceName.length < 2) {
          return NextResponse.json(
            {
              error:
                "Informe um nome para a sequência (mínimo de 2 caracteres) antes de importar.",
            },
            { status: 400 }
          );
        }

        const mergedEntries = rawFiles.map((f, idx) => {
          const fallbackStage: ActStageId = (
            ["act1", "act2", "act3", "act4", "act5", "act6", "endgame"] as const
          )[Math.min(idx, 6)];
          const stageId: ActStageId =
            f.stageId && VALID_STAGES.has(f.stageId)
              ? f.stageId
              : fallbackStage;
          return {
            rawText: f.rawText,
            fileName: f.fileName?.trim() || `etapa-${idx + 1}.build`,
            stageId,
          };
        });

        const mergedObj = mergeBuildFilesIntoProgression(
          mergedEntries,
          sequenceName
        );
        const resolved = await resolveImportedBuildFile(
          JSON.stringify(mergedObj),
          sequenceName,
          fallbackClassId
        );
        const fileName = `${slugifyBuildFilename(sequenceName)}.build`;
        const duplicate = findDuplicateBuild(
          existingRows,
          sequenceName,
          fileName
        );

        if (duplicate && !conflictAction) {
          return NextResponse.json(
            {
              conflict: true,
              mode: "progression",
              error: `A sequência "${duplicate.name}" já existe no seu perfil. Deseja atualizar a build existente?`,
              conflicts: [
                {
                  existingId: duplicate.id,
                  existingName: duplicate.name,
                  existingFileName: duplicate.fileName,
                  incomingName: sequenceName,
                  existingUpdatedAt: duplicate.updatedAt,
                },
              ],
            },
            { status: 409 }
          );
        }

        if (duplicate && conflictAction === "update") {
          const [updated] = await db
            .update(userSavedBuilds)
            .set({
              name: sequenceName,
              fileName,
              classId: resolved.classId,
              ascendancyId: resolved.ascendancyId,
              allocatedNodeIds: resolved.allocatedNodeIds,
              attributeChoices: resolved.attributeChoices,
              rawBuildJson: resolved.rawBuildJson,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(userSavedBuilds.id, duplicate.id),
                eq(userSavedBuilds.userId, session.user.id)
              )
            )
            .returning();

          return NextResponse.json(
            {
              mode: "progression",
              updatedExisting: true,
              build: updated,
              builds: [updated],
              importedCount: 1,
              updatedCount: 1,
              stagesCount: Object.keys(mergedObj.act_stages ?? {}).length,
              matchedCount: resolved.allocatedNodeIds.length,
              unmatchedIds: resolved.unmatchedIds,
              equipmentCount: resolved.equipmentCount,
              matchedItemsCount: resolved.matchedItemsCount,
              unmatchedItems: resolved.unmatchedItems,
              skillsCount: resolved.skillsCount,
              matchedSkillsCount: resolved.matchedSkillsCount,
              unmatchedSkills: resolved.unmatchedSkills,
              actsCount: Object.keys(mergedObj.act_stages ?? {}).length,
            },
            { status: 200 }
          );
        }

        let finalSeqName = sequenceName;
        let finalSeqFile = fileName;
        if (duplicate && conflictAction === "keep_both") {
          const unique = makeUniqueBuildName(existingRows, sequenceName);
          finalSeqName = unique.name;
          finalSeqFile = unique.fileName;
          resolved.rawBuildJson.name = finalSeqName;
        }

        const [created] = await db
          .insert(userSavedBuilds)
          .values({
            userId: session.user.id,
            name: finalSeqName,
            fileName: finalSeqFile,
            classId: resolved.classId,
            ascendancyId: resolved.ascendancyId,
            allocatedNodeIds: resolved.allocatedNodeIds,
            attributeChoices: resolved.attributeChoices,
            rimBonuses: [],
            rawBuildJson: resolved.rawBuildJson,
            source: "imported",
          })
          .returning();

        return NextResponse.json(
          {
            mode: "progression",
            build: created,
            builds: [created],
            importedCount: 1,
            updatedCount: 0,
            stagesCount: Object.keys(mergedObj.act_stages ?? {}).length,
            matchedCount: resolved.allocatedNodeIds.length,
            unmatchedIds: resolved.unmatchedIds,
            equipmentCount: resolved.equipmentCount,
            matchedItemsCount: resolved.matchedItemsCount,
            unmatchedItems: resolved.unmatchedItems,
            skillsCount: resolved.skillsCount,
            actsCount: Object.keys(mergedObj.act_stages ?? {}).length,
          },
          { status: 201 }
        );
      }

      // Modo "single": pré-resolve e verifica conflitos antes de gravar
      const preparedItems: Array<{
        fName: string;
        finalName: string;
        fileName: string;
        resolved: Awaited<ReturnType<typeof resolveImportedBuildFile>>;
        duplicate?: ExistingBuildRef;
      }> = [];
      const errors: Array<{ fileName: string; error: string }> = [];

      for (let i = 0; i < rawFiles.length; i++) {
        const f = rawFiles[i];
        const fName = f.fileName?.trim() || `build-${i + 1}.build`;
        const customItemName =
          typeof f.name === "string" && f.name.trim().length >= 2
            ? f.name.trim().slice(0, 120)
            : undefined;

        try {
          const resolved = await resolveImportedBuildFile(
            f.rawText,
            customItemName,
            fallbackClassId
          );
          const finalName = customItemName || resolved.name;
          if (finalName.trim().length < 2) {
            errors.push({
              fileName: fName,
              error: "Nome da build inválido (mínimo de 2 caracteres).",
            });
            continue;
          }
          const fileName = `${slugifyBuildFilename(finalName)}.build`;
          const duplicate = findDuplicateBuild(
            existingRows,
            finalName,
            fileName
          );
          preparedItems.push({ fName, finalName, fileName, resolved, duplicate });
        } catch (itemErr) {
          errors.push({
            fileName: fName,
            error:
              itemErr instanceof Error
                ? itemErr.message
                : "Erro ao processar arquivo.",
          });
        }
      }

      if (preparedItems.length === 0) {
        return NextResponse.json(
          {
            error:
              errors[0]?.error ??
              "Nenhum arquivo .build pôde ser importado.",
            errors,
          },
          { status: 400 }
        );
      }

      const conflicts = preparedItems
        .filter((p) => Boolean(p.duplicate))
        .map((p) => ({
          existingId: p.duplicate!.id,
          existingName: p.duplicate!.name,
          existingFileName: p.duplicate!.fileName,
          incomingName: p.finalName,
          existingUpdatedAt: p.duplicate!.updatedAt,
        }));

      if (conflicts.length > 0 && !conflictAction) {
        return NextResponse.json(
          {
            conflict: true,
            mode: "single",
            error:
              conflicts.length === 1
                ? `A build "${conflicts[0].existingName}" já existe no seu perfil. Deseja atualizar a build existente?`
                : `${conflicts.length} builds já existem no seu perfil. Deseja atualizar as builds existentes?`,
            conflicts,
          },
          { status: 409 }
        );
      }

      const savedBuilds = [];
      let updatedCount = 0;

      for (const item of preparedItems) {
        const enrichedRaw = {
          ...item.resolved.rawBuildJson,
          name: item.finalName,
          build_mode:
            item.resolved.rawBuildJson.build_mode ??
            (item.resolved.actsCount >= 2 ? "progression" : "single"),
        };

        if (item.duplicate && conflictAction === "update") {
          const [updated] = await db
            .update(userSavedBuilds)
            .set({
              name: item.finalName,
              fileName: item.fileName,
              classId: item.resolved.classId,
              ascendancyId: item.resolved.ascendancyId,
              allocatedNodeIds: item.resolved.allocatedNodeIds,
              attributeChoices: item.resolved.attributeChoices,
              rawBuildJson: enrichedRaw,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(userSavedBuilds.id, item.duplicate.id),
                eq(userSavedBuilds.userId, session.user.id)
              )
            )
            .returning();
          if (updated) {
            savedBuilds.push(updated);
            updatedCount++;
          }
        } else {
          let insertName = item.finalName;
          let insertFile = item.fileName;
          if (item.duplicate && conflictAction === "keep_both") {
            const unique = makeUniqueBuildName(existingRows, item.finalName);
            insertName = unique.name;
            insertFile = unique.fileName;
            enrichedRaw.name = insertName;
          }
          const [created] = await db
            .insert(userSavedBuilds)
            .values({
              userId: session.user.id,
              name: insertName,
              fileName: insertFile,
              classId: item.resolved.classId,
              ascendancyId: item.resolved.ascendancyId,
              allocatedNodeIds: item.resolved.allocatedNodeIds,
              attributeChoices: item.resolved.attributeChoices,
              rimBonuses: [],
              rawBuildJson: enrichedRaw,
              source: "imported",
            })
            .returning();
          if (created) {
            savedBuilds.push(created);
            existingRows.push({
              id: created.id,
              name: created.name,
              fileName: created.fileName,
              updatedAt: created.updatedAt,
            });
          }
        }
      }

      return NextResponse.json(
        {
          mode: "single",
          build: savedBuilds[0],
          builds: savedBuilds,
          importedCount: savedBuilds.length,
          updatedCount,
          errors,
        },
        { status: updatedCount > 0 && updatedCount === savedBuilds.length ? 200 : 201 }
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível importar os arquivos .build.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  // ── IMPORTAÇÃO DE ARQUIVO ÚNICO ──
  const rawText = typeof body.rawText === "string" ? body.rawText : "";
  if (!rawText.trim()) {
    return NextResponse.json(
      { error: "Envie o conteúdo de um arquivo .build válido." },
      { status: 400 }
    );
  }

  const customName =
    typeof body.name === "string" && body.name.trim()
      ? body.name.trim().slice(0, 120)
      : undefined;

  const targetBuildId =
    typeof body.targetBuildId === "string" && body.targetBuildId.trim()
      ? body.targetBuildId.trim()
      : undefined;

  try {
    const resolved = await resolveImportedBuildFile(
      rawText,
      customName,
      fallbackClassId
    );
    const finalName = customName || resolved.name;
    const fileName = `${slugifyBuildFilename(finalName || resolved.fileName)}.build`;

    // Se targetBuildId foi enviado, atualiza diretamente a build em que o usuário está trabalhando
    // (tanto para atualizar a própria build quanto para adicionar/atualizar um ato na mesma sequência)
    if (targetBuildId) {
      const targetExisting = existingRows.find((r) => r.id === targetBuildId);
      if (targetExisting) {
        const updateName = customName || targetExisting.name;
        const updateFileName = `${slugifyBuildFilename(updateName)}.build`;
        const [updated] = await db
          .update(userSavedBuilds)
          .set({
            name: updateName,
            fileName: updateFileName,
            classId: resolved.classId,
            ascendancyId: resolved.ascendancyId,
            allocatedNodeIds: resolved.allocatedNodeIds,
            attributeChoices: resolved.attributeChoices,
            rawBuildJson: { ...resolved.rawBuildJson, name: updateName },
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(userSavedBuilds.id, targetExisting.id),
              eq(userSavedBuilds.userId, session.user.id)
            )
          )
          .returning();

        return NextResponse.json(
          {
            mode:
              resolved.rawBuildJson.build_mode ??
              (resolved.actsCount >= 2 ? "progression" : "single"),
            updatedExisting: true,
            build: updated,
            builds: [updated],
            matchedCount: resolved.allocatedNodeIds.length,
            unmatchedIds: resolved.unmatchedIds,
            equipmentCount: resolved.equipmentCount,
            matchedItemsCount: resolved.matchedItemsCount,
            unmatchedItems: resolved.unmatchedItems,
            skillsCount: resolved.skillsCount,
            matchedSkillsCount: resolved.matchedSkillsCount,
            unmatchedSkills: resolved.unmatchedSkills,
            actsCount: resolved.actsCount,
          },
          { status: 200 }
        );
      }
    }

    const duplicate = findDuplicateBuild(existingRows, finalName, fileName);

    if (duplicate && !conflictAction) {
      return NextResponse.json(
        {
          conflict: true,
          mode:
            resolved.rawBuildJson.build_mode ??
            (resolved.actsCount >= 2 ? "progression" : "single"),
          error: `A build "${duplicate.name}" já existe no seu perfil. Deseja atualizar a build existente?`,
          conflicts: [
            {
              existingId: duplicate.id,
              existingName: duplicate.name,
              existingFileName: duplicate.fileName,
              incomingName: finalName,
              existingUpdatedAt: duplicate.updatedAt,
            },
          ],
        },
        { status: 409 }
      );
    }

    if (duplicate && conflictAction === "update") {
      const [updated] = await db
        .update(userSavedBuilds)
        .set({
          name: finalName,
          fileName,
          classId: resolved.classId,
          ascendancyId: resolved.ascendancyId,
          allocatedNodeIds: resolved.allocatedNodeIds,
          attributeChoices: resolved.attributeChoices,
          rawBuildJson: { ...resolved.rawBuildJson, name: finalName },
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(userSavedBuilds.id, duplicate.id),
            eq(userSavedBuilds.userId, session.user.id)
          )
        )
        .returning();

      return NextResponse.json(
        {
          mode:
            resolved.rawBuildJson.build_mode ??
            (resolved.actsCount >= 2 ? "progression" : "single"),
          updatedExisting: true,
          build: updated,
          builds: [updated],
          matchedCount: resolved.allocatedNodeIds.length,
          unmatchedIds: resolved.unmatchedIds,
          equipmentCount: resolved.equipmentCount,
          matchedItemsCount: resolved.matchedItemsCount,
          unmatchedItems: resolved.unmatchedItems,
          skillsCount: resolved.skillsCount,
          matchedSkillsCount: resolved.matchedSkillsCount,
          unmatchedSkills: resolved.unmatchedSkills,
          actsCount: resolved.actsCount,
        },
        { status: 200 }
      );
    }

    let insertName = finalName;
    let insertFile = fileName;
    if (duplicate && conflictAction === "keep_both") {
      const unique = makeUniqueBuildName(existingRows, finalName);
      insertName = unique.name;
      insertFile = unique.fileName;
    }

    const [created] = await db
      .insert(userSavedBuilds)
      .values({
        userId: session.user.id,
        name: insertName,
        fileName: insertFile,
        classId: resolved.classId,
        ascendancyId: resolved.ascendancyId,
        allocatedNodeIds: resolved.allocatedNodeIds,
        attributeChoices: resolved.attributeChoices,
        rimBonuses: [],
        rawBuildJson: { ...resolved.rawBuildJson, name: insertName },
        source: "imported",
      })
      .returning();

    return NextResponse.json(
      {
        mode:
          resolved.rawBuildJson.build_mode ??
          (resolved.actsCount >= 2 ? "progression" : "single"),
        build: created,
        builds: [created],
        matchedCount: resolved.allocatedNodeIds.length,
        unmatchedIds: resolved.unmatchedIds,
        equipmentCount: resolved.equipmentCount,
        matchedItemsCount: resolved.matchedItemsCount,
        unmatchedItems: resolved.unmatchedItems,
        skillsCount: resolved.skillsCount,
        matchedSkillsCount: resolved.matchedSkillsCount,
        unmatchedSkills: resolved.unmatchedSkills,
        actsCount: resolved.actsCount,
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Não foi possível interpretar o arquivo .build.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
