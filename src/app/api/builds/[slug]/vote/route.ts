import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { builds, buildVotes } from "@/db/schema";
import { ensurePublishedBuildInDb } from "@/lib/builds-repository";
import { enforceRateLimit } from "@/lib/rate-limit";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const cleanSlug = slug.trim().slice(0, 160);
  if (!cleanSlug || !db) {
    return NextResponse.json(
      { upvoted: false, votesCount: 0 },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const [session, buildRow] = await Promise.all([
      auth(),
      db
        .select({ id: builds.id, votesCount: builds.votesCount })
        .from(builds)
        .where(and(eq(builds.slug, cleanSlug), eq(builds.status, "published")))
        .limit(1)
        .then((rows) => rows[0] ?? null),
    ]);

    if (!buildRow) {
      return NextResponse.json(
        { upvoted: false, votesCount: null },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    let upvoted = false;
    if (session?.user?.id) {
      const [vote] = await db
        .select({ buildId: buildVotes.buildId })
        .from(buildVotes)
        .where(
          and(
            eq(buildVotes.userId, session.user.id),
            eq(buildVotes.buildId, buildRow.id)
          )
        )
        .limit(1);
      upvoted = Boolean(vote);
    }

    return NextResponse.json(
      { upvoted, votesCount: buildRow.votesCount },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[builds:vote:get] erro ao consultar curtida:", err);
    return NextResponse.json(
      { error: "Não foi possível consultar o status da curtida." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  const limited = await enforceRateLimit(request, {
    namespace: "builds:vote",
    limit: 30,
    windowMs: 5 * 60 * 1000,
  });
  if (limited) return limited;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Faça login para curtir esta build." },
      { status: 401 }
    );
  }

  if (!db) {
    return NextResponse.json(
      { error: "Serviço de banco de dados indisponível no momento." },
      { status: 503 }
    );
  }

  const { slug } = await context.params;
  const cleanSlug = slug.trim().slice(0, 160);
  if (!cleanSlug) {
    return NextResponse.json({ error: "Build inválida." }, { status: 400 });
  }

  try {
    const build = await ensurePublishedBuildInDb(cleanSlug);
    if (!build) {
      return NextResponse.json(
        { error: "Build não encontrada no catálogo." },
        { status: 404 }
      );
    }

    const userId = session.user.id;

    const result = await db.transaction(async (tx) => {
      const [existingVote] = await tx
        .select({ buildId: buildVotes.buildId })
        .from(buildVotes)
        .where(
          and(eq(buildVotes.userId, userId), eq(buildVotes.buildId, build.id))
        )
        .limit(1);

      if (existingVote) {
        await tx
          .delete(buildVotes)
          .where(
            and(eq(buildVotes.userId, userId), eq(buildVotes.buildId, build.id))
          );

        const [updated] = await tx
          .update(builds)
          .set({
            votesCount: sql`GREATEST(0, ${builds.votesCount} - 1)`,
          })
          .where(eq(builds.id, build.id))
          .returning({ votesCount: builds.votesCount });

        return {
          upvoted: false,
          votesCount: updated?.votesCount ?? Math.max(0, build.votesCount - 1),
        };
      }

      await tx
        .insert(buildVotes)
        .values({ userId, buildId: build.id })
        .onConflictDoNothing();

      const [updated] = await tx
        .update(builds)
        .set({
          votesCount: sql`${builds.votesCount} + 1`,
        })
        .where(eq(builds.id, build.id))
        .returning({ votesCount: builds.votesCount });

      return {
        upvoted: true,
        votesCount: updated?.votesCount ?? build.votesCount + 1,
      };
    });

    revalidateTag("builds");

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[builds:vote:post] erro ao salvar curtida:", err);
    return NextResponse.json(
      { error: "Não foi possível salvar sua curtida agora. Tente novamente." },
      { status: 500 }
    );
  }
}
