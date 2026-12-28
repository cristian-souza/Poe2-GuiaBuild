"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Castle,
  ChevronRight,
  Compass,
  GitBranch,
  Home,
  LogIn,
  Sparkles,
  Swords,
  Trophy,
  User,
  Wrench,
  X,
} from "lucide-react";
import type { NavItem } from "./header-nav";
import type { HeaderProfileUser } from "./profile-modal-button";

interface MobileNavDrawerProps {
  items: readonly NavItem[];
  patchCode: string;
  isLoggedIn: boolean;
  user: HeaderProfileUser | null;
}

const NAV_META: Record<
  string,
  {
    icon: React.ComponentType<{ className?: string }>;
    subtitle: string;
  }
> = {
  "/": { icon: Home, subtitle: "Destaques e atalhos" },
  "/builds": { icon: Swords, subtitle: "Guias completos do meta" },
  "/build-planner": { icon: GitBranch, subtitle: "Árvore passiva e .build" },
  "/starter-builds": { icon: Compass, subtitle: "League Starters e campanha" },
  "/tier-list": { icon: Trophy, subtitle: "Ranking do patch atual" },
  "/database": { icon: BookOpen, subtitle: "Gemas, únicos e itens base" },
  "/castles": { icon: Castle, subtitle: "Estratégias e drops" },
  "/ferramentas": { icon: Wrench, subtitle: "Termos PT-BR e Trade EN" },
};

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileNavDrawer({
  items,
  patchCode,
  isLoggedIn,
  user,
}: MobileNavDrawerProps) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fecha automaticamente ao navegar para outra rota
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Fecha com ESC e trava o scroll do body quando aberto
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const drawerContent = (
    <div
      id="mobile-nav-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Menu de navegação"
      aria-hidden={!open}
      className={`fixed inset-0 z-50 xl:hidden ${
        open ? "pointer-events-auto" : "pointer-events-none"
      }`}
    >
      {/* Backdrop escuro com blur */}
      <div
        onClick={() => setOpen(false)}
        className={`absolute inset-0 bg-[#090912]/75 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Painel lateral deslizante */}
      <aside
        className={`absolute top-0 right-0 flex h-full w-[min(86vw,340px)] flex-col border-l border-[#f2bf43]/20 bg-gradient-to-b from-[#1f1f30] via-[#171726] to-[#12121f] shadow-[-12px_0_40px_rgba(0,0,0,0.65)] transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Linha decorativa dourada no topo */}
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#f2bf43]/70 to-transparent"
        />

        {/* Cabeçalho do menu */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#f2bf43]/30 bg-[#f2bf43]/10 text-[#f2bf43]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="font-[family-name:var(--font-cinzel)] text-sm font-bold tracking-wide text-white">
                PoE2 GuiaBuild
              </p>
              <span className="inline-flex items-center rounded bg-[#f2bf43]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#f2bf43]">
                Patch {patchCode}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fechar menu de navegação"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#ceced6] transition hover:border-[#f2bf43]/40 hover:bg-[#2a2a3f] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Lista de links de navegação */}
        <nav
          aria-label="Navegação mobile"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        >
          <p className="px-2.5 pb-1.5 text-[10px] font-bold tracking-widest text-[#8e8ea0] uppercase">
            Navegação
          </p>

          {items.map((item) => {
            const isActive = isRouteActive(pathname, item.href);
            const meta = NAV_META[item.href] ?? {
              icon: Compass,
              subtitle: "",
            };
            const Icon = meta.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`group flex items-center justify-between rounded-xl border px-3 py-2.5 transition-all ${
                  isActive
                    ? "border-[#f2bf43]/40 bg-gradient-to-r from-[#f2bf43]/14 via-[#2c2c42] to-[#232336] text-white shadow-[inset_3px_0_0_#f2bf43]"
                    : "border-transparent bg-transparent text-[#ceced6] hover:border-white/10 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      isActive
                        ? "border-[#f2bf43]/40 bg-[#f2bf43]/15 text-[#f2bf43]"
                        : "border-white/10 bg-[#1b1b2b] text-[#9c9cb0] group-hover:border-[#f2bf43]/30 group-hover:text-[#f2bf43]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold leading-snug">
                      {item.label}
                    </p>
                    {meta.subtitle ? (
                      <p className="truncate text-[11px] text-[#8e8ea0]">
                        {meta.subtitle}
                      </p>
                    ) : null}
                  </div>
                </div>

                <ChevronRight
                  className={`h-4 w-4 shrink-0 transition-transform ${
                    isActive
                      ? "text-[#f2bf43]"
                      : "text-[#6c6c82] group-hover:translate-x-0.5 group-hover:text-[#ceced6]"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Rodapé com ação de conta */}
        <div className="border-t border-white/10 bg-[#141422]/90 p-4">
          {isLoggedIn && user ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#1c1c2e] px-3 py-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#f2bf43]/40 bg-[#f2bf43]/15 text-xs font-bold text-[#f2bf43]">
                  {(user.name || "E").slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-[#8e8ea0]">
                    @{user.username}
                  </p>
                </div>
              </div>

              <Link
                href="/perfil"
                prefetch={false}
                onClick={() => setOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#f2bf43] px-4 py-2.5 text-sm font-bold text-[#12121f] shadow-[0_4px_18px_rgba(242,191,67,0.22)] transition hover:bg-[#f5cb62]"
              >
                <User className="h-4 w-4" />
                Meu Perfil e Builds
              </Link>
            </div>
          ) : (
            <Link
              href="/entrar"
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#f2bf43] px-4 py-2.5 text-sm font-bold text-[#12121f] shadow-[0_4px_18px_rgba(242,191,67,0.22)] transition hover:bg-[#f5cb62]"
            >
              <LogIn className="h-4 w-4" />
              Entrar na Conta
            </Link>
          )}
        </div>
      </aside>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Fechar menu de navegação" : "Abrir menu de navegação"}
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        className={`group relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 xl:hidden ${
          open
            ? "border-[#f2bf43]/60 bg-[#2a2a3f] shadow-[0_0_16px_rgba(242,191,67,0.2)]"
            : "border-white/15 bg-[#1b1b2b] hover:border-[#f2bf43]/50 hover:bg-[#252538]"
        }`}
      >
        <span className="flex h-4 w-5 flex-col items-center justify-between">
          <span
            className={`block h-0.5 w-5 rounded-full bg-current transition-all duration-300 ${
              open
                ? "translate-y-[7px] rotate-45 bg-[#f2bf43]"
                : "bg-[#e5e5ef] group-hover:bg-[#f2bf43]"
            }`}
          />
          <span
            className={`block h-0.5 w-3.5 self-end rounded-full bg-current transition-all duration-200 ${
              open
                ? "scale-x-0 opacity-0"
                : "bg-[#f2bf43] group-hover:w-5"
            }`}
          />
          <span
            className={`block h-0.5 w-5 rounded-full bg-current transition-all duration-300 ${
              open
                ? "-translate-y-[7px] -rotate-45 bg-[#f2bf43]"
                : "bg-[#e5e5ef] group-hover:bg-[#f2bf43]"
            }`}
          />
        </span>
      </button>

      {mounted ? createPortal(drawerContent, document.body) : null}
    </>
  );
}
