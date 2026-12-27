import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { buildVotes } from "@/db/schema";
import {
  getAscendancyMeta,
  getBuildBySlug,
  getClassMeta,
} from "@/lib/builds-repository";
import { BuildDetailClient } from "@/components/poe2/build-detail-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const build = await getBuildBySlug(slug);
  if (!build) {
    return { title: "Build não encontrada" };
  }

  return {
    title: `${build.titlePt} (Patch ${build.patchCode})`,
    description: build.summaryPt,
    openGraph: {
      title: build.titlePt,
      description: build.summaryPt,
      type: "article",
    },
  };
}

export default async function BuildDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [build, session] = await Promise.all([
    getBuildBySlug(slug),
    auth(),
  ]);

  if (!build) {
    notFound();
  }

  let initialUpvoted = false;
  if (session?.user?.id && db && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(build.id)) {
    try {
      const [vote] = await db
        .select({ buildId: buildVotes.buildId })
        .from(buildVotes)
        .where(
          and(
            eq(buildVotes.userId, session.user.id),
            eq(buildVotes.buildId, build.id)
          )
        )
        .limit(1);
      initialUpvoted = Boolean(vote);
    } catch {
      initialUpvoted = false;
    }
  }

  const poeClass = getClassMeta(build.classId);
  const ascendancy = getAscendancyMeta(build.ascendancyId);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: build.titlePt,
    alternativeHeadline: build.titleEn,
    description: build.summaryPt,
    author: {
      "@type": "Person",
      name: build.authorName,
    },
    dateModified: build.updatedAt,
    inLanguage: "pt-BR",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-2xl bg-[#232333]" />
        }
      >
        <BuildDetailClient
          build={build}
          classNamePt={poeClass?.namePt ?? build.classId}
          ascendancyNamePt={ascendancy?.namePt ?? build.ascendancyId}
          ascendancyNameEn={ascendancy?.nameEn ?? build.ascendancyId}
          isAuthenticated={Boolean(session?.user?.id)}
          initialUpvoted={initialUpvoted}
        />
      </Suspense>
    </>
  );
}
