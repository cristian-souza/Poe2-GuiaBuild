import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  ADMIN_ROLES,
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

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 }
    );
  }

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
}

export async function DELETE(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "admin:users:delete",
    limit: 30,
    windowMs: 5 * 60 * 1000,
  });
  if (limited) return limited;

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

  const [deleted] = await db
    .delete(users)
    .where(eq(users.id, id))
    .returning({ id: users.id });

  if (!deleted) {
    return NextResponse.json(
      { error: "Usuário não encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ deleted: true, id: deleted.id }, { status: 200 });
}
