import Link from "next/link";
import { Home, Shield } from "lucide-react";
import { BrandLogoMark } from "@/components/layout/brand-logo";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center text-center">
      <div className="relative mb-5 flex h-20 w-20 items-center justify-center">
        <span
          aria-hidden="true"
          className="animate-brand-aura pointer-events-none absolute inset-0 rounded-full bg-gradient-to-br from-[#f2bf43]/30 via-[#fc7c00]/25 to-[#e03e48]/25 blur-xl"
        />
        <span
          aria-hidden="true"
          className="animate-brand-orbit pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#f2bf43]/30"
        />
        <BrandLogoMark className="animate-brand-float relative h-16 w-16 drop-shadow-[0_6px_18px_rgba(252,124,0,0.32)]" />
      </div>
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#f2bf43]">
        Erro 404 • Rota Perdida em Wraeclast
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
        Página não encontrada
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#a9a9b8]">
        A build, item ou página que você tentou acessar pode ter sido movida ou
        não existe mais no catálogo atual do Patch 1.0.1.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-[#f2bf43] px-5 py-2.5 text-sm font-bold text-[#12121f] transition hover:bg-[#f5cb62]"
        >
          <Home className="h-4 w-4" />
          Voltar ao Início
        </Link>
        <Link
          href="/builds"
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#232333] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
        >
          <Shield className="h-4 w-4" />
          Explorar Builds
        </Link>
      </div>
    </section>
  );
}
