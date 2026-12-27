import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { comments, users } from "@/db/schema";
import { isUserAdmin } from "@/lib/admin-auth";
import { enforceRateLimit } from "@/lib/rate-limit";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RouteContext {
  params: Promise<{ slug: string; id: string }>;
}

export async function DELETE(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "builds:comments:delete",
    limit: 20,
    windowMs: 10 * 60 * 1000,
  });
  if (limited) return limited;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Faça login para remover comentários." },
      { status: 401 }
    );
  }

  if (!db) {
    return NextResponse.json(
      { error: "Banco de dados indisponível no momento." },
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

  try {
    const [existing] = await db
      .select({ id: comments.id, userId: comments.userId })
      .from(comments)
      .where(eq(comments.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Comentário não encontrado." },
        { status: 404 }
      );
    }

    let canDelete = existing.userId === session.user.id;
    if (!canDelete) {
      const [dbUser] = await db
        .select({
          role: users.role,
          email: users.email,
          emailVerified: users.emailVerified,
        })
        .from(users)
        .where(eq(users.id, session.user.id))
        .limit(1);
      if (dbUser && isUserAdmin(dbUser)) {
        canDelete = true;
      }
    }

    if (!canDelete) {
      return NextResponse.json(
        { error: "Você só pode excluir seus próprios comentários." },
        { status: 403 }
      );
    }

    await db.delete(comments).where(eq(comments.id, id));
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    console.error("[builds:comments:delete] erro ao excluir comentário:", err);
    return NextResponse.json(
      { error: "Não foi possível excluir o comentário." },
      { status: 500 }
    );
  }
}
