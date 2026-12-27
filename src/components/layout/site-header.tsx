import Link from "next/link";
import { eq } from "drizzle-orm";
import { Flame, LogIn, Shield, User } from "lucide-react";
import { auth } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { isUserAdmin } from "@/lib/admin-auth";
import { CommandSearch } from "./command-search";
import { HeaderNav } from "./header-nav";
import {
  ProfileModalButton,
  type HeaderProfileUser,
} from "./profile-modal-button";
import { getCurrentPatch } from "@/lib/builds-repository";

const NAV_ITEMS = [
  { href: "/", label: "Início" },
  { href: "/builds", label: "Builds" },
  { href: "/build-planner", label: "Planejador" },
  { href: "/starter-builds", label: "Iniciantes" },
  { href: "/tier-list", label: "Ranking" },
  { href: "/database", label: "Catálogo" },
  { href: "/castles", label: "Castelos" },
  { href: "/ferramentas", label: "Glossário" },
];

export async function SiteHeader() {
  const patch = getCurrentPatch();
  const session = await auth();
  const isLoggedIn = Boolean(session?.user?.id);

  let headerUser: HeaderProfileUser | null = null;
  let showAdminLink = false;
  if (session?.user?.id) {
    headerUser = {
      id: session.user.id,
      name: session.user.name ?? "Exilado",
      username: session.user.username ?? "exilado",
      email: session.user.email ?? "",
      image: session.user.image ?? null,
      hasPassword: true,
    };
    showAdminLink = isUserAdmin({
      role: session.user.role,
      email: session.user.email,
      emailVerified: session.user.isEmailVerified,
    });

    if (db) {
      try {
        const [dbUser] = await db
          .select({
            id: users.id,
            name: users.name,
            username: users.username,
            email: users.email,
            emailVerified: users.emailVerified,
            image: users.image,
            role: users.role,
            passwordHash: users.passwordHash,
          })
          .from(users)
          .where(eq(users.id, session.user.id))
          .limit(1);

        if (dbUser) {
          headerUser = {
            id: dbUser.id,
            name: dbUser.name ?? "Exilado",
            username: dbUser.username ?? "exilado",
            email: dbUser.email ?? "",
            image: dbUser.image ?? null,
            hasPassword: Boolean(dbUser.passwordHash),
          };
          showAdminLink = isUserAdmin({
            role: dbUser.role,
            email: dbUser.email,
            emailVerified: dbUser.emailVerified,
          });
        }
      } catch {
        // Mantém fallback da sessão caso a consulta falhe
      }
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#232333]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-4 xl:gap-5">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 font-display text-base font-bold tracking-tight text-white sm:text-lg"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#f2bf43] to-[#fc7c00] text-[#12121f] shadow-md shadow-[#fc7c00]/20">
              <Flame className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-none whitespace-nowrap">
              <span>
                PoE2 <span className="text-[#f2bf43]">GuiaBuild</span>
              </span>
              <span className="mt-0.5 font-sans text-[10px] font-medium uppercase tracking-widest text-[#a9a9b8]">
                Brasil • Patch {patch.code}
              </span>
            </span>
          </Link>

          <HeaderNav items={NAV_ITEMS} variant="desktop" />
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <CommandSearch />

          {isLoggedIn && headerUser ? (
            <div className="flex shrink-0 items-center gap-2">
              {showAdminLink && (
                <Link
                  href="/admin"
                  prefetch={false}
                  aria-label="Painel Administrativo"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-2.5 py-2 text-xs font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f] sm:px-3"
                  title="Abrir Painel Administrativo"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Admin</span>
                </Link>
              )}
              <Link
                href="/perfil"
                prefetch={false}
                aria-label="Meu Perfil"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-[#1b1b2b] px-2.5 py-2 text-xs font-semibold text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:bg-[#232333] hover:text-white sm:px-3"
                title="Ir para o meu perfil e builds salvas"
              >
                <User className="h-3.5 w-3.5 text-[#f2bf43]" />
                <span className="hidden sm:inline">Perfil</span>
              </Link>
              <ProfileModalButton user={headerUser} />
            </div>
          ) : (
            <Link
              href="/entrar"
              aria-label="Entrar na conta"
              title="Entrar na conta"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#f2bf43] px-3 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62] sm:px-3.5 sm:text-sm"
            >
              <LogIn className="h-4 w-4" />
              <span className="hidden sm:inline">Entrar</span>
            </Link>
          )}
        </div>
      </div>

      {/* Sub-navegação compacta abaixo de 1280px (evita sobreposição com a busca) */}
      <HeaderNav items={NAV_ITEMS} variant="mobile" />
    </header>
  );
}
