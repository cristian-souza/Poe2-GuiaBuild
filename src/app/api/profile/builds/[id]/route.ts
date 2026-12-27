import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { builds, userSavedBuilds } from "@/db/schema";
import {
  isValidPoe2ClassId,
  slugifyBuildFilename,
} from "@/lib/poe2-build-export";
import { reconcileRawBuildJsonWithCatalog } from "@/lib/profile-builds-server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Autenticação necessária." },
      { status: 401 }
    );
  }
  if (!db) {
    return NextResponse.json(
      { error: "Banco de dados não configurado." },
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
  const [row] = await db
    .select()
    .from(userSavedBuilds)
    .where(
      and(
        eq(userSavedBuilds.id, id),
        eq(userSavedBuilds.userId, session.user.id)
      )
    )
    .limit(1);

  if (!row) {
    return NextResponse.json(
      { error: "Build não encontrada no seu perfil." },
      { status: 404 }
    );
  }

  const reconciled = reconcileRawBuildJsonWithCatalog(row.rawBuildJson ?? null);
  return NextResponse.json({
    build: {
      ...row,
      rawBuildJson: reconciled.rawBuildJson,
    },
    catalogValidation: {
      matchedItemsCount: reconciled.matchedItemsCount,
      unmatchedItems: reconciled.unmatchedItems,
      matchedSkillsCount: reconciled.matchedSkillsCount,
      unmatchedSkills: reconciled.unmatchedSkills,
    },
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Autenticação necessária." },
      { status: 401 }
    );
  }
  if (!db) {
    return NextResponse.json(
      { error: "Banco de dados não configurado." },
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

  const updates: Partial<typeof userSavedBuilds.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (body.name !== undefined) {
    const cleanName = typeof body.name === "string" ? body.name.trim() : "";
    if (cleanName.length < 2) {
      return NextResponse.json(
        {
          error:
            "Informe um nome válido para a build (mínimo de 2 caracteres) antes de atualizar.",
        },
        { status: 400 }
      );
    }
    updates.name = cleanName.slice(0, 120);
  }
  if (typeof body.fileName === "string" && body.fileName.trim()) {
    updates.fileName = `${slugifyBuildFilename(body.fileName.trim())}.build`;
  } else if (updates.name) {
    updates.fileName = `${slugifyBuildFilename(updates.name)}.build`;
  }
  if (typeof body.classId === "string" && body.classId.trim()) {
    const cleanClassId = body.classId.trim().toLowerCase();
    if (!isValidPoe2ClassId(cleanClassId)) {
      return NextResponse.json(
        { error: "Classe do Path of Exile 2 inválida." },
        { status: 400 }
      );
    }
    updates.classId = cleanClassId;
  }
  if (typeof body.ascendancyId === "string") {
    updates.ascendancyId = body.ascendancyId.trim().toLowerCase().slice(0, 64);
  }
  if (Array.isArray(body.allocatedNodeIds)) {
    updates.allocatedNodeIds = body.allocatedNodeIds.slice(0, 500).map(String);
  }
  if (
    body.attributeChoices &&
    typeof body.attributeChoices === "object" &&
    !Array.isArray(body.attributeChoices)
  ) {
    const safeChoices: Record<string, "STR" | "DEX" | "INT"> = {};
    for (const [k, v] of Object.entries(
      body.attributeChoices as Record<string, unknown>
    ).slice(0, 500)) {
      if (v === "STR" || v === "DEX" || v === "INT") {
        safeChoices[String(k).slice(0, 64)] = v;
      }
    }
    updates.attributeChoices = safeChoices;
  }
  if (Array.isArray(body.rimBonuses)) {
    updates.rimBonuses = body.rimBonuses.slice(0, 50).map(String);
  }
  if (body.rawBuildJson !== undefined) {
    const serialized = JSON.stringify(body.rawBuildJson);
    if (serialized.length > 512 * 1024) {
      return NextResponse.json(
        { error: "Os dados da build excedem o limite máximo de 512 KB." },
        { status: 413 }
      );
    }
    // Preserva metadados de publicação gerenciados pelo servidor
    const [currentRow] = await db
      .select({ rawBuildJson: userSavedBuilds.rawBuildJson })
      .from(userSavedBuilds)
      .where(
        and(
          eq(userSavedBuilds.id, id),
          eq(userSavedBuilds.userId, session.user.id)
        )
      )
      .limit(1);

    const prevRaw =
      currentRow?.rawBuildJson && typeof currentRow.rawBuildJson === "object"
        ? (currentRow.rawBuildJson as Record<string, unknown>)
        : null;

    const reconciled = reconcileRawBuildJsonWithCatalog(body.rawBuildJson);
    if (
      reconciled.rawBuildJson &&
      typeof reconciled.rawBuildJson === "object" &&
      !Array.isArray(reconciled.rawBuildJson)
    ) {
      const nextRaw = { ...(reconciled.rawBuildJson as Record<string, unknown>) };
      delete nextRaw.publishedBuildId;
      delete nextRaw.publishedSlug;
      delete nextRaw.publishedAt;
      if (prevRaw?.publishedBuildId) nextRaw.publishedBuildId = prevRaw.publishedBuildId;
      if (prevRaw?.publishedSlug) nextRaw.publishedSlug = prevRaw.publishedSlug;
      if (prevRaw?.publishedAt) nextRaw.publishedAt = prevRaw.publishedAt;
      updates.rawBuildJson = nextRaw;
    } else {
      updates.rawBuildJson = reconciled.rawBuildJson;
    }
  }

  const [updated] = await db
    .update(userSavedBuilds)
    .set(updates)
    .where(
      and(
        eq(userSavedBuilds.id, id),
        eq(userSavedBuilds.userId, session.user.id)
      )
    )
    .returning();

  if (!updated) {
    return NextResponse.json(
      { error: "Build não encontrada no seu perfil." },
      { status: 404 }
    );
  }

  return NextResponse.json({ build: updated });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Autenticação necessária." },
      { status: 401 }
    );
  }
  if (!db) {
    return NextResponse.json(
      { error: "Banco de dados não configurado." },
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
  const [deleted] = await db
    .delete(userSavedBuilds)
    .where(
      and(
        eq(userSavedBuilds.id, id),
        eq(userSavedBuilds.userId, session.user.id)
      )
    )
    .returning();

  if (!deleted) {
    return NextResponse.json(
      { error: "Build não encontrada no seu perfil." },
      { status: 404 }
    );
  }

  // Se a build foi publicada na comunidade pelo próprio usuário (ou curadoria temporária vinculada ao perfil),
  // remove também da tabela pública `builds` para desaparecer imediatamente de /builds.
  const rawObj =
    deleted.rawBuildJson && typeof deleted.rawBuildJson === "object"
      ? (deleted.rawBuildJson as {
          publishedBuildId?: string;
          publishedSlug?: string;
        })
      : null;

  if (
    typeof rawObj?.publishedBuildId === "string" &&
    UUID_RE.test(rawObj.publishedBuildId)
  ) {
    await db
      .delete(builds)
      .where(
        and(
          eq(builds.id, rawObj.publishedBuildId),
          eq(builds.authorId, session.user.id)
        )
      );
    revalidateTag("builds");
  } else if (typeof rawObj?.publishedSlug === "string" && rawObj.publishedSlug) {
    await db
      .delete(builds)
      .where(
        and(
          eq(builds.slug, rawObj.publishedSlug),
          eq(builds.authorId, session.user.id)
        )
      );
    revalidateTag("builds");
  }

  return NextResponse.json({ ok: true, id: deleted.id });
}
