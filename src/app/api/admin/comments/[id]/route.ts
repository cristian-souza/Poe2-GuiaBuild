import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { comments } from "@/db/schema";
import { requireAdminSession } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/rate-limit";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "admin:comments:delete",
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
        { error: "ID de comentário inválido." },
        { status: 400 }
      );
    }

    const [deleted] = await db
      .delete(comments)
      .where(eq(comments.id, id))
      .returning({ id: comments.id });

    if (!deleted) {
      return NextResponse.json(
        { error: "Comentário não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { deleted: true, id: deleted.id },
      { status: 200 }
    );
  } catch (err) {
    console.error("[admin:comments:delete] erro ao excluir comentário:", err);
    return NextResponse.json(
      { error: "Erro interno ao excluir comentário." },
      { status: 500 }
    );
  }
}
