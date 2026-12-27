import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { builds, buildVotes } from "@/db/schema";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Faça login para votar nesta build." },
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

  const [build] = await db
    .select({ id: builds.id, votesCount: builds.votesCount })
    .from(builds)
    .where(and(eq(builds.slug, cleanSlug), eq(builds.status, "published")))
    .limit(1);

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

  return NextResponse.json(result);
}
