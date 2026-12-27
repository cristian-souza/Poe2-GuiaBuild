import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { builds } from "@/db/schema";
import { isPlainJsonObject, requireAdminSession } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/rate-limit";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_STATUSES = new Set(["published", "draft"]);
const VALID_TIERS = new Set(["S", "A", "B", "C"]);

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "admin:builds:patch",
    limit: 60,
    windowMs: 5 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    const gate = await requireAdminSession();
    if (!gate.ok) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }
    if (!db) {
      return NextResponse.json(
        { error: "Banco de dados indisponível." },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "ID de build inválido." },
        { status: 400 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Corpo da requisição inválido." },
        { status: 400 }
      );
    }

    if (!isPlainJsonObject(rawBody)) {
      return NextResponse.json(
        { error: "Corpo da requisição deve ser um objeto JSON." },
        { status: 400 }
      );
    }
    const body = rawBody;

    const updates: Partial<typeof builds.$inferInsert> = {};

    if (body.status !== undefined) {
      if (typeof body.status !== "string" || !VALID_STATUSES.has(body.status)) {
        return NextResponse.json(
          { error: "Status inválido. Use 'published' ou 'draft'." },
          { status: 400 }
        );
      }
      updates.status = body.status;
    }

    if (body.isVerified !== undefined) {
      if (typeof body.isVerified !== "boolean") {
        return NextResponse.json(
          { error: "Valor inválido para Build Verificada." },
          { status: 400 }
        );
      }
      updates.isVerified = body.isVerified;
    }

    if (body.tierRank !== undefined) {
      if (
        typeof body.tierRank !== "string" ||
        !VALID_TIERS.has(body.tierRank)
      ) {
        return NextResponse.json(
          { error: "Tier inválido. Use 'S', 'A', 'B' ou 'C'." },
          { status: 400 }
        );
      }
      updates.tierRank = body.tierRank;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "Nenhum campo válido enviado para atualização." },
        { status: 400 }
      );
    }

    updates.updatedAt = new Date();

    const [updated] = await db
      .update(builds)
      .set(updates)
      .where(eq(builds.id, id))
      .returning({
        id: builds.id,
        slug: builds.slug,
        status: builds.status,
        isVerified: builds.isVerified,
        tierRank: builds.tierRank,
        updatedAt: builds.updatedAt,
      });

    if (!updated) {
      return NextResponse.json(
        { error: "Build não encontrada." },
        { status: 404 }
      );
    }

    revalidateTag("builds");

    return NextResponse.json(
      {
        build: {
          ...updated,
          updatedAt: updated.updatedAt.toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[admin:builds:patch] erro ao atualizar build:", err);
    return NextResponse.json(
      { error: "Erro interno ao atualizar build." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "admin:builds:delete",
    limit: 30,
    windowMs: 5 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    const gate = await requireAdminSession();
    if (!gate.ok) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }
    if (!db) {
      return NextResponse.json(
        { error: "Banco de dados indisponível." },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "ID de build inválido." },
        { status: 400 }
      );
    }

    const [deleted] = await db
      .delete(builds)
      .where(eq(builds.id, id))
      .returning({ id: builds.id });

    if (!deleted) {
      return NextResponse.json(
        { error: "Build não encontrada." },
        { status: 404 }
      );
    }

    revalidateTag("builds");

    return NextResponse.json(
      { deleted: true, id: deleted.id },
      { status: 200 }
    );
  } catch (err) {
    console.error("[admin:builds:delete] erro ao excluir build:", err);
    return NextResponse.json(
      { error: "Erro interno ao excluir build." },
      { status: 500 }
    );
  }
}
