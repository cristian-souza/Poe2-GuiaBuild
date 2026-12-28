import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { User, LogIn } from "lucide-react";
import { auth } from "@/auth";
import { db } from "@/db";
import { userSavedBuilds } from "@/db/schema";
import { reconcileRawBuildJsonWithCatalog } from "@/lib/profile-builds-server";
import { BuildPlannerClient } from "@/components/poe2/build-planner-client";

export const metadata: Metadata = {
  title: "Planejador de Builds — Árvore Passiva & Equipamentos | PoE2 GuiaBuild",
  description:
    "Crie sua própria build de Path of Exile 2 na árvore passiva oficial completa, monte e edite seus equipamentos no inventário PoE 2, baixe no formato oficial .build e salve no perfil.",
};

interface BuildPlannerPageProps {
  searchParams?: Promise<{ saved?: string }>;
}

export default async function BuildPlannerPage({
  searchParams,
}: BuildPlannerPageProps) {
  const session = await auth();
  const isAuthenticated = Boolean(session?.user?.id);
  const sp = (await searchParams) ?? {};

  let savedBuild: {
    id: string;
    name: string;
    classId: string;
    ascendancyId: string;
    allocatedNodeIds: string[];
    attributeChoices: Record<string, "STR" | "DEX" | "INT">;
    rimBonuses: string[];
    rawBuildJson: unknown;
  } | null = null;

  let savedProfileBuilds: {
    id: string;
    name: string;
    classId: string;
    ascendancyId: string;
  }[] = [];

  if (isAuthenticated && session?.user?.id && db) {
    const userId = session.user.id;
    const savedId =
      sp.saved &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        sp.saved
      )
        ? sp.saved
        : null;

    const [profileResult, selectedResult] = await Promise.allSettled([
      db
        .select({
          id: userSavedBuilds.id,
          name: userSavedBuilds.name,
          classId: userSavedBuilds.classId,
          ascendancyId: userSavedBuilds.ascendancyId,
        })
        .from(userSavedBuilds)
        .where(eq(userSavedBuilds.userId, userId))
        .orderBy(desc(userSavedBuilds.updatedAt)),
      savedId
        ? db
            .select()
            .from(userSavedBuilds)
            .where(
              and(
                eq(userSavedBuilds.id, savedId),
                eq(userSavedBuilds.userId, userId)
              )
            )
            .limit(1)
        : Promise.resolve([]),
    ]);

    if (profileResult.status === "fulfilled") {
      savedProfileBuilds = profileResult.value;
    }

    if (
      selectedResult.status === "fulfilled" &&
      selectedResult.value.length > 0
    ) {
      const row = selectedResult.value[0];
      const reconciled = reconcileRawBuildJsonWithCatalog(
        row.rawBuildJson ?? null
      );
      savedBuild = {
        id: row.id,
        name: row.name,
        classId: row.classId,
        ascendancyId: row.ascendancyId,
        allocatedNodeIds: row.allocatedNodeIds ?? [],
        attributeChoices: row.attributeChoices ?? {},
        rimBonuses: row.rimBonuses ?? [],
        rawBuildJson: reconciled.rawBuildJson,
      };
    }
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1720px] space-y-2.5">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-gradient-to-r from-[#232333] via-[#1c1c2c] to-[#131320] px-3 py-2 sm:px-4 sm:py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#f2bf43]">
            Patch 1.0.1 • Árvore Oficial GGG
          </span>
          <h1 className="font-display text-sm font-extrabold text-white sm:text-lg">
            Planejador de Builds — Árvore Passiva &amp; Equipamentos
          </h1>
          {savedBuild && (
            <span className="rounded border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-2 py-0.5 text-[10px] font-semibold text-[#7dd3fc]">
              Editando: {savedBuild.name}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <p className="hidden text-[11px] text-[#a9a9b8] xl:block">
            Clique em qualquer nó para traçar a menor rota • Passe o mouse para ver ganhos e perdas
          </p>
          {isAuthenticated ? (
            <Link
              href="/perfil"
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2.5 py-1 text-[11px] font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
            >
              <User className="h-3.5 w-3.5" />
              Minhas Builds / Importar .build
            </Link>
          ) : (
            <Link
              href="/entrar?callbackUrl=/build-planner"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1b1b2b] px-2.5 py-1 text-[11px] font-semibold text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
            >
              <LogIn className="h-3.5 w-3.5" />
              Entrar para salvar ou importar no perfil
            </Link>
          )}
        </div>
      </header>

      <BuildPlannerClient
        allocatedNodeIds={savedBuild?.allocatedNodeIds ?? []}
        classId={savedBuild?.classId ?? "witch"}
        ascendancyId={savedBuild?.ascendancyId ?? ""}
        isAuthenticated={isAuthenticated}
        initialSavedBuildId={savedBuild?.id}
        initialBuildName={savedBuild?.name}
        initialAttributeChoices={savedBuild?.attributeChoices}
        initialRimBonuses={savedBuild?.rimBonuses}
        initialRawBuildJson={savedBuild?.rawBuildJson}
        savedProfileBuilds={savedProfileBuilds}
      />
    </div>
  );
}
