import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { builds, buildVotes, users } from "@/db/schema";
import {
  ADMIN_ROLES,
  isAdminEmail,
  isPlainJsonObject,
  requireAdminSession,
  validateSelfAdminMutation,
  type UserRole,
} from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/rate-limit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "admin:users:patch",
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
    if (!id || id.length > 128) {
      return NextResponse.json(
        { error: "ID de usuário inválido." },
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

    const updates: Partial<typeof users.$inferInsert> = {};

    if (body.role !== undefined) {
      if (
        typeof body.role !== "string" ||
        !(ADMIN_ROLES as readonly string[]).includes(body.role)
      ) {
        return NextResponse.json(
          { error: "Papel inválido. Use 'user', 'creator' ou 'admin'." },
          { status: 400 }
        );
      }

      const selfCheck = validateSelfAdminMutation(gate.admin.id, id, {
        action: "update",
        nextRole: body.role,
      });
      if (!selfCheck.allowed) {
        return NextResponse.json({ error: selfCheck.error }, { status: 400 });
      }

      if (body.role !== "admin") {
        const [target] = await db
          .select({ email: users.email })
          .from(users)
          .where(eq(users.id, id))
          .limit(1);
        if (target && isAdminEmail(target.email)) {
          return NextResponse.json(
            {
              error:
                "Este e-mail está fixado em ADMIN_EMAILS no servidor. Remova-o da variável de ambiente antes de rebaixar a conta.",
            },
            { status: 400 }
          );
        }
      }

      updates.role = body.role as UserRole;
    }

    if (body.isVerifiedCreator !== undefined) {
      if (typeof body.isVerifiedCreator !== "boolean") {
        return NextResponse.json(
          { error: "Valor inválido para Criador Verificado." },
          { status: 400 }
        );
      }
      updates.isVerifiedCreator = body.isVerifiedCreator;
    }

    if (body.emailVerified !== undefined) {
      if (typeof body.emailVerified !== "boolean") {
        return NextResponse.json(
          { error: "Valor inválido para status de e-mail verificado." },
          { status: 400 }
        );
      }
      updates.emailVerified = body.emailVerified ? new Date() : null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "Nenhum campo válido enviado para atualização." },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        name: users.name,
        username: users.username,
        email: users.email,
        role: users.role,
        isVerifiedCreator: users.isVerifiedCreator,
        emailVerified: users.emailVerified,
      });

    if (!updated) {
      return NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        user: {
          ...updated,
          emailVerified: Boolean(updated.emailVerified),
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[admin:users:patch] erro ao atualizar usuário:", err);
    return NextResponse.json(
      { error: "Erro interno ao atualizar usuário." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "admin:users:delete",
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
    if (!id || id.length > 128) {
      return NextResponse.json(
        { error: "ID de usuário inválido." },
        { status: 400 }
      );
    }

    const selfCheck = validateSelfAdminMutation(gate.admin.id, id, {
      action: "delete",
    });
    if (!selfCheck.allowed) {
      return NextResponse.json({ error: selfCheck.error }, { status: 400 });
    }

    const result = await db.transaction(async (tx) => {
      const votedRows = await tx
        .select({ buildId: buildVotes.buildId })
        .from(buildVotes)
        .where(eq(buildVotes.userId, id));

      const [deleted] = await tx
        .delete(users)
        .where(eq(users.id, id))
        .returning({ id: users.id });

      if (!deleted) {
        return { deleted: null, hadVotes: false };
      }

      const votedBuildIds = votedRows.map((r) => r.buildId);
      if (votedBuildIds.length > 0) {
        await tx
          .update(builds)
          .set({ votesCount: sql`GREATEST(${builds.votesCount} - 1, 0)` })
          .where(inArray(builds.id, votedBuildIds));
      }

      return { deleted, hadVotes: votedBuildIds.length > 0 };
    });

    if (!result.deleted) {
      return NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    if (result.hadVotes) {
      revalidateTag("builds");
    }

    return NextResponse.json(
      { deleted: true, id: result.deleted.id },
      { status: 200 }
    );
  } catch (err) {
    console.error("[admin:users:delete] erro ao excluir usuário:", err);
    return NextResponse.json(
      { error: "Erro interno ao excluir usuário." },
      { status: 500 }
    );
  }
}
