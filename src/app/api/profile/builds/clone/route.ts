import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/db";
import { userSavedBuilds } from "@/db/schema";
import { getBuildBySlug } from "@/lib/builds-repository";
import {
  slugifyBuildFilename,
  type Poe2BuildSkillEntry,
} from "@/lib/poe2-build-export";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, {
    namespace: "profile:builds:clone",
    limit: 20,
    windowMs: 10 * 60 * 1000,
  });
  if (limited) return limited;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Faça login para copiar esta build para o seu perfil." },
      { status: 401 }
    );
  }

  if (!db) {
    return NextResponse.json(
      { error: "Banco de dados não configurado (.env.local)." },
      { status: 503 }
    );
  }

  let body: { slug?: string; variantId?: string };
  try {
    body = (await request.json()) as { slug?: string; variantId?: string };
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const slug = typeof body.slug === "string" ? body.slug.trim() : "";
  if (!slug) {
    return NextResponse.json(
      { error: "Informe o slug da build para copiar." },
      { status: 400 }
    );
  }

  const build = await getBuildBySlug(slug);
  if (!build) {
    return NextResponse.json(
      { error: "Build não encontrada." },
      { status: 404 }
    );
  }

  const selectedVariant =
    build.variants.find((v) => v.id === body.variantId) ?? build.variants[0];

  if (!selectedVariant) {
    return NextResponse.json(
      { error: "Esta build não possui variantes configuradas." },
      { status: 400 }
    );
  }

  // Converte os grupos de habilidades para o formato de gemas do Planejador
  const skills: Poe2BuildSkillEntry[] = selectedVariant.skillSetups.map(
    (setup) => ({
      id: setup.id,
      rolePt: setup.rolePt,
      activeNamePt: setup.activeGem.namePt,
      activeNameEn: setup.activeGem.nameEn,
      attribute: setup.activeGem.attribute,
      spiritCost: setup.activeGem.spiritCost,
      supports: setup.supports.map((sup) => ({
        namePt: sup.namePt,
        nameEn: sup.nameEn,
        attribute: sup.attribute === "SPIRIT" ? "INT" : sup.attribute,
        notePt: sup.notePt,
      })),
    })
  );

  const buildCopyName =
    build.variants.length > 1
      ? `${build.titlePt} (${selectedVariant.stageLabel})`.slice(0, 120)
      : build.titlePt.slice(0, 120);

  const fileName = `${slugifyBuildFilename(buildCopyName)}.build`;

  const rawBuildJson = {
    name: buildCopyName,
    author: build.authorName,
    description: build.summaryPt,
    classId: build.classId,
    ascendancyId: build.ascendancyId,
    passives: selectedVariant.allocatedNodeIds ?? [],
    skills,
    inventory_slots: selectedVariant.gearSlots ?? [],
    clonedFrom: {
      slug: build.slug,
      variantId: selectedVariant.id,
      variantName: selectedVariant.namePt,
      authorName: build.authorName,
      sourcePlatform: build.sourcePlatform ?? null,
      sourceUrl: build.sourceUrl ?? null,
      clonedAt: new Date().toISOString(),
    },
  };

  const [created] = await db
    .insert(userSavedBuilds)
    .values({
      userId: session.user.id,
      name: buildCopyName,
      fileName,
      classId: build.classId,
      ascendancyId: build.ascendancyId,
      allocatedNodeIds: selectedVariant.allocatedNodeIds ?? [],
      attributeChoices: {},
      rimBonuses: [],
      rawBuildJson,
      source: "imported",
      updatedAt: new Date(),
    })
    .returning();

  return NextResponse.json({
    ok: true,
    build: {
      id: created.id,
      name: created.name,
      fileName: created.fileName,
    },
    plannerUrl: `/build-planner?saved=${created.id}`,
    profileUrl: "/perfil",
    counts: {
      passives: (selectedVariant.allocatedNodeIds ?? []).length,
      skills: skills.length,
      gear: (selectedVariant.gearSlots ?? []).length,
    },
  });
}
