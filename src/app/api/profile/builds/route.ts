import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { userSavedBuilds } from "@/db/schema";
import {
  isValidPoe2ClassId,
  slugifyBuildFilename,
} from "@/lib/poe2-build-export";
import { enforceRateLimit } from "@/lib/rate-limit";

function normalizeBuildKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Você precisa estar logado para ver suas builds salvas." },
      { status: 401 }
    );
  }

  if (!db) {
    return NextResponse.json(
      { error: "Serviço de banco de dados indisponível no momento." },
      { status: 503 }
    );
  }

  const rows = await db
    .select()
    .from(userSavedBuilds)
    .where(eq(userSavedBuilds.userId, session.user.id))
    .orderBy(desc(userSavedBuilds.updatedAt));

  return NextResponse.json({ builds: rows });
}

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, {
    namespace: "profile:builds:post",
    limit: 30,
    windowMs: 10 * 60 * 1000,
  });
  if (limited) return limited;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Faça login para salvar builds no seu perfil." },
      { status: 401 }
    );
  }

  if (!db) {
    return NextResponse.json(
      { error: "Serviço de banco de dados indisponível no momento." },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Corpo JSON inválido." },
      { status: 400 }
    );
  }

  const rawName = typeof body.name === "string" ? body.name.trim() : "";
  if (rawName.length < 2) {
    return NextResponse.json(
      {
        error:
          "Informe um nome para a build (mínimo de 2 caracteres) antes de salvar no perfil.",
      },
      { status: 400 }
    );
  }
  const name = rawName.slice(0, 120);
  const fileNameInput =
    typeof body.fileName === "string" && body.fileName.trim()
      ? body.fileName.trim()
      : name;
  const fileName = `${slugifyBuildFilename(fileNameInput)}.build`;
  const rawClassId =
    typeof body.classId === "string" ? body.classId.trim().toLowerCase() : "";
  if (!isValidPoe2ClassId(rawClassId)) {
    return NextResponse.json(
      {
        error:
          "Selecione uma classe válida do Path of Exile 2 antes de salvar a build no perfil.",
      },
      { status: 400 }
    );
  }
  const classId = rawClassId;
  const ascendancyId =
    typeof body.ascendancyId === "string"
      ? body.ascendancyId.trim().toLowerCase()
      : "";
  const allocatedNodeIds = Array.isArray(body.allocatedNodeIds)
    ? body.allocatedNodeIds.slice(0, 500).map(String)
    : [];
  const attributeChoices: Record<string, "STR" | "DEX" | "INT"> = {};
  if (
    body.attributeChoices &&
    typeof body.attributeChoices === "object" &&
    !Array.isArray(body.attributeChoices)
  ) {
    for (const [k, v] of Object.entries(
      body.attributeChoices as Record<string, unknown>
    ).slice(0, 500)) {
      if (v === "STR" || v === "DEX" || v === "INT") {
        attributeChoices[String(k).slice(0, 64)] = v;
      }
    }
  }
  const rimBonuses = Array.isArray(body.rimBonuses)
    ? body.rimBonuses.slice(0, 50).map(String)
    : [];

  let safeRawBuildJson: unknown = null;
  if (body.rawBuildJson !== undefined && body.rawBuildJson !== null) {
    const serialized = JSON.stringify(body.rawBuildJson);
    if (serialized.length > 512 * 1024) {
      return NextResponse.json(
        { error: "Os dados da build excedem o limite máximo de 512 KB." },
        { status: 413 }
      );
    }
    if (typeof body.rawBuildJson === "object" && !Array.isArray(body.rawBuildJson)) {
      const cleaned = { ...(body.rawBuildJson as Record<string, unknown>) };
      delete cleaned.publishedBuildId;
      delete cleaned.publishedSlug;
      delete cleaned.publishedAt;
      safeRawBuildJson = cleaned;
    } else {
      safeRawBuildJson = body.rawBuildJson;
    }
  }

  const conflictAction =
    body.conflictAction === "update" || body.conflictAction === "keep_both"
      ? body.conflictAction
      : undefined;

  // Verifica se já existe build com mesmo nome ou arquivo no perfil do usuário
  const existingRows = await db
    .select({
      id: userSavedBuilds.id,
      name: userSavedBuilds.name,
      fileName: userSavedBuilds.fileName,
      updatedAt: userSavedBuilds.updatedAt,
    })
    .from(userSavedBuilds)
    .where(eq(userSavedBuilds.userId, session.user.id));

  const targetNameKey = normalizeBuildKey(name);
  const targetFileKey = fileName.toLowerCase();
  const duplicate = existingRows.find(
    (r) =>
      normalizeBuildKey(r.name) === targetNameKey ||
      r.fileName.toLowerCase() === targetFileKey
  );

  if (duplicate && !conflictAction) {
    return NextResponse.json(
      {
        conflict: true,
        error: `Já existe uma build chamada "${duplicate.name}" no seu perfil. Deseja atualizar a build existente?`,
        conflicts: [
          {
            existingId: duplicate.id,
            existingName: duplicate.name,
            existingFileName: duplicate.fileName,
            incomingName: name,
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
        name,
        fileName,
        classId,
        ascendancyId,
        allocatedNodeIds,
        attributeChoices,
        rimBonuses,
        rawBuildJson: safeRawBuildJson,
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
      { build: updated, updatedExisting: true },
      { status: 200 }
    );
  }

  let finalName = name;
  let finalFileName = fileName;
  if (duplicate && conflictAction === "keep_both") {
    let suffix = 2;
    while (
      existingRows.some(
        (r) =>
          normalizeBuildKey(r.name) ===
            normalizeBuildKey(`${name} (${suffix})`) ||
          r.fileName.toLowerCase() ===
            `${slugifyBuildFilename(`${name}-${suffix}`)}.build`
      )
    ) {
      suffix++;
    }
    finalName = `${name} (${suffix})`.slice(0, 120);
    finalFileName = `${slugifyBuildFilename(finalName)}.build`;
  }

  const [created] = await db
    .insert(userSavedBuilds)
    .values({
      userId: session.user.id,
      name: finalName,
      fileName: finalFileName,
      classId,
      ascendancyId,
      allocatedNodeIds,
      attributeChoices,
      rimBonuses,
      rawBuildJson: safeRawBuildJson,
      source: "planner",
    })
    .returning();

  return NextResponse.json({ build: created }, { status: 201 });
}
