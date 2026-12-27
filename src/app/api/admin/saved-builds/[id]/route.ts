import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userSavedBuilds } from "@/db/schema";
import { requireAdminSession } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/rate-limit";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "admin:saved-builds:delete",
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
        { error: "ID de build salva inválido." },
        { status: 400 }
      );
    }

    const [deleted] = await db
      .delete(userSavedBuilds)
      .where(eq(userSavedBuilds.id, id))
      .returning({ id: userSavedBuilds.id });

    if (!deleted) {
      return NextResponse.json(
        { error: "Build salva não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { deleted: true, id: deleted.id },
      { status: 200 }
    );
  } catch (err) {
    console.error("[admin:saved-builds:delete] erro ao excluir build salva:", err);
    return NextResponse.json(
      { error: "Erro interno ao excluir build salva." },
      { status: 500 }
    );
  }
}
