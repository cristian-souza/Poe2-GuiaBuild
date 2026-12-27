import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { count, desc, eq } from "drizzle-orm";
import {
  Calendar,
  FileCode2,
  FolderKanban,
  MailCheck,
  Shield,
  ShieldCheck,
  ThumbsUp,
  Upload,
} from "lucide-react";
import { auth } from "@/auth";
import { db } from "@/db";
import { builds, buildVotes, userSavedBuilds, users } from "@/db/schema";
import { isUserAdmin } from "@/lib/admin-auth";
import { isPoeOAuthConfigured } from "@/lib/poe2-api";
import type { SavedBuildItem } from "@/components/profile/profile-builds-client";
import {
  ProfileDashboardClient,
  type ProfileUserData,
} from "@/components/profile/profile-dashboard-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Meu Perfil — Minhas Builds | PoE2 GuiaBuild",
  description:
    "Gerencie suas builds salvas, importe arquivos .build oficiais do Path of Exile 2 e configure sua conta.",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "EX";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/entrar?callbackUrl=/perfil");
  }

  let initialBuilds: SavedBuildItem[] = [];
  let votesTotal = 0;
  let publishedGuidesTotal = 0;
  let profileUser: ProfileUserData & { image: string | null } = {
    id: session.user.id,
    name: session.user.name ?? "Exilado",
    username: session.user.username ?? "exilado",
    email: session.user.email ?? "",
    image: session.user.image ?? null,
    role: session.user.role ?? "user",
    isVerifiedCreator: Boolean(session.user.isVerifiedCreator),
    emailVerified: Boolean(session.user.isEmailVerified),
    hasPassword: true,
    createdAt: new Date().toISOString(),
  };

  if (db) {
    const [dbUserRows, savedRows, votesCountRows, guidesCountRows] =
      await Promise.all([
        db
          .select({
            id: users.id,
            name: users.name,
            username: users.username,
            email: users.email,
            emailVerified: users.emailVerified,
            image: users.image,
            role: users.role,
            isVerifiedCreator: users.isVerifiedCreator,
            passwordHash: users.passwordHash,
            createdAt: users.createdAt,
          })
          .from(users)
          .where(eq(users.id, session.user.id))
          .limit(1),
        db
          .select()
          .from(userSavedBuilds)
          .where(eq(userSavedBuilds.userId, session.user.id))
          .orderBy(desc(userSavedBuilds.updatedAt)),
        db
          .select({ value: count() })
          .from(buildVotes)
          .where(eq(buildVotes.userId, session.user.id)),
        db
          .select({ value: count() })
          .from(builds)
          .where(eq(builds.authorId, session.user.id)),
      ]);

    const dbUser = dbUserRows[0];
    if (dbUser) {
      profileUser = {
        id: dbUser.id,
        name: dbUser.name ?? "Exilado",
        username: dbUser.username ?? "exilado",
        email: dbUser.email ?? "",
        image: dbUser.image ?? null,
        role: dbUser.role,
        isVerifiedCreator: dbUser.isVerifiedCreator,
        emailVerified: Boolean(dbUser.emailVerified),
        hasPassword: Boolean(dbUser.passwordHash),
        createdAt: dbUser.createdAt.toISOString(),
      };
    }

    initialBuilds = savedRows.map((r) => ({
      id: r.id,
      name: r.name,
      fileName: r.fileName,
      classId: r.classId,
      ascendancyId: r.ascendancyId,
      allocatedNodeIds: r.allocatedNodeIds ?? [],
      attributeChoices: r.attributeChoices ?? {},
      rimBonuses: r.rimBonuses ?? [],
      rawBuildJson: r.rawBuildJson,
      source: r.source,
      updatedAt: r.updatedAt.toISOString(),
    }));

    votesTotal = Number(votesCountRows[0]?.value ?? 0);
    publishedGuidesTotal = Number(guidesCountRows[0]?.value ?? 0);
  }

  const importedCount = initialBuilds.filter(
    (b) => b.source === "imported"
  ).length;
  const memberSince = new Date(profileUser.createdAt).toLocaleDateString(
    "pt-BR",
    { month: "short", year: "numeric" }
  );
  const canAccessAdmin = isUserAdmin({
    role: profileUser.role,
    email: profileUser.email,
    emailVerified: profileUser.emailVerified,
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-gradient-to-r from-[#232333] via-[#1c1c2c] to-[#131320] p-5 sm:p-6">
        <div className="flex items-center gap-4">
          {profileUser.image ? (
            <img
              src={profileUser.image}
              alt={profileUser.name}
              className="h-14 w-14 shrink-0 rounded-2xl border border-[#f2bf43]/40 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#f2bf43]/40 bg-gradient-to-br from-[#f2bf43]/25 to-[#fc7c00]/15 font-display text-lg font-extrabold text-[#f2bf43]">
              {getInitials(profileUser.name)}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-extrabold text-white sm:text-2xl">
                {profileUser.name}
              </h1>
              <span className="rounded-md border border-[#f2bf43]/30 bg-[#f2bf43]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#f2bf43]">
                @{profileUser.username}
              </span>
              {profileUser.isVerifiedCreator && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#22c55e]/40 bg-[#22c55e]/15 px-2 py-0.5 text-[10px] font-bold text-[#86efac]">
                  <ShieldCheck className="h-3 w-3" />
                  Criador Verificado
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#a9a9b8]">
              <span>{profileUser.email || "Conta conectada"}</span>
              {profileUser.emailVerified && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#22c55e]/30 bg-[#22c55e]/10 px-2 py-0.5 text-[11px] font-semibold text-[#86efac]">
                  <MailCheck className="h-3 w-3" />
                  E-mail verificado
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#f2bf43]" />
                Membro desde {memberSince}
              </span>
            </div>
          </div>
        </div>

        {canAccessAdmin && (
          <Link
            href="/admin"
            prefetch={false}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-4 py-2.5 text-xs font-extrabold text-[#f2bf43] shadow-md shadow-[#fc7c00]/10 transition hover:bg-[#f2bf43] hover:text-[#12121f]"
          >
            <Shield className="h-4 w-4" />
            Painel Admin
          </Link>
        )}
      </header>

      {/* Cards de resumo do usuário */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#232333] p-4">
          <div className="flex items-center justify-between text-[#a9a9b8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Builds Salvas
            </span>
            <FolderKanban className="h-4 w-4 text-[#f2bf43]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white">
            {initialBuilds.length}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#232333] p-4">
          <div className="flex items-center justify-between text-[#a9a9b8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Importadas .build
            </span>
            <Upload className="h-4 w-4 text-[#38bdf8]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white">
            {importedCount}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#232333] p-4">
          <div className="flex items-center justify-between text-[#a9a9b8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Guias Publicados
            </span>
            <FileCode2 className="h-4 w-4 text-[#a78bfa]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white">
            {publishedGuidesTotal}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#232333] p-4">
          <div className="flex items-center justify-between text-[#a9a9b8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Votos Dados
            </span>
            <ThumbsUp className="h-4 w-4 text-[#4ade80]" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-white">
            {votesTotal}
          </p>
        </div>
      </section>

      <ProfileDashboardClient
        user={profileUser}
        initialBuilds={initialBuilds}
        dbConfigured={Boolean(db)}
        poeOAuthConfigured={isPoeOAuthConfigured()}
      />
    </div>
  );
}
