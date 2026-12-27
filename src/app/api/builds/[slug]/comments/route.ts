import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { builds, comments, users } from "@/db/schema";
import { ensurePublishedBuildInDb } from "@/lib/builds-repository";
import { enforceRateLimit } from "@/lib/rate-limit";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  if (!db) {
    return NextResponse.json({ comments: [] }, { status: 200 });
  }

  const { slug } = await context.params;
  const cleanSlug = slug.trim().slice(0, 160);
  if (!cleanSlug) {
    return NextResponse.json({ comments: [] }, { status: 200 });
  }

  try {
    const [build] = await db
      .select({ id: builds.id })
      .from(builds)
      .where(and(eq(builds.slug, cleanSlug), eq(builds.status, "published")))
      .limit(1);

    if (!build) {
      return NextResponse.json({ comments: [] }, { status: 200 });
    }

    const rows = await db
      .select({
        id: comments.id,
        body: comments.body,
        createdAt: comments.createdAt,
        userId: comments.userId,
        authorName: users.name,
        authorUsername: users.username,
        authorImage: users.image,
        isVerifiedCreator: users.isVerifiedCreator,
      })
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.buildId, build.id))
      .orderBy(desc(comments.createdAt))
      .limit(100);

    return NextResponse.json(
      {
        comments: rows.map((r) => ({
          id: r.id,
          body: r.body,
          createdAt: r.createdAt.toISOString(),
          userId: r.userId,
          authorName: r.authorName ?? "Exilado",
          authorUsername: r.authorUsername ?? null,
          authorImage: r.authorImage ?? null,
          isVerifiedCreator: Boolean(r.isVerifiedCreator),
        })),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[builds:comments:get] erro ao listar comentários:", err);
    return NextResponse.json(
      { error: "Não foi possível carregar os comentários." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "builds:comments:post",
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });
  if (limited) return limited;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Faça login para comentar nesta build." },
      { status: 401 }
    );
  }

  if (!db) {
    return NextResponse.json(
      { error: "Banco de dados indisponível no momento." },
      { status: 503 }
    );
  }

  const { slug } = await context.params;
  const cleanSlug = slug.trim().slice(0, 160);
  if (!cleanSlug) {
    return NextResponse.json({ error: "Build inválida." }, { status: 400 });
  }

  let bodyText = "";
  try {
    const raw = (await request.json()) as { body?: unknown };
    bodyText = typeof raw?.body === "string" ? raw.body.trim() : "";
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 }
    );
  }

  if (bodyText.length < 3 || bodyText.length > 1000) {
    return NextResponse.json(
      { error: "O comentário deve ter entre 3 e 1000 caracteres." },
      { status: 400 }
    );
  }

  try {
    const build = await ensurePublishedBuildInDb(cleanSlug);
    if (!build) {
      return NextResponse.json(
        { error: "Build não encontrada no catálogo." },
        { status: 404 }
      );
    }

    const [created] = await db
      .insert(comments)
      .values({
        buildId: build.id,
        userId: session.user.id,
        body: bodyText,
      })
      .returning({
        id: comments.id,
        body: comments.body,
        createdAt: comments.createdAt,
        userId: comments.userId,
      });

    const [author] = await db
      .select({
        name: users.name,
        username: users.username,
        image: users.image,
        isVerifiedCreator: users.isVerifiedCreator,
      })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1);

    return NextResponse.json(
      {
        comment: {
          id: created.id,
          body: created.body,
          createdAt: created.createdAt.toISOString(),
          userId: created.userId,
          authorName: author?.name ?? session.user.name ?? "Exilado",
          authorUsername: author?.username ?? session.user.username ?? null,
          authorImage: author?.image ?? session.user.image ?? null,
          isVerifiedCreator: Boolean(author?.isVerifiedCreator),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[builds:comments:post] erro ao criar comentário:", err);
    return NextResponse.json(
      { error: "Não foi possível publicar seu comentário agora." },
      { status: 500 }
    );
  }
}
