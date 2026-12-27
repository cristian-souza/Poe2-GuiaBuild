"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RotateCcw } from "lucide-react";
import { Poe2AlertCrestIcon } from "@/components/poe2/poe2-icons";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[GlobalError]", error);
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center text-center">
      <div className="relative mb-5 flex h-16 w-16 items-center justify-center">
        <span
          aria-hidden="true"
          className="animate-brand-aura pointer-events-none absolute inset-0 rounded-full bg-[#e03e48]/35 blur-xl"
        />
        <Poe2AlertCrestIcon className="animate-brand-float relative h-14 w-14 drop-shadow-[0_6px_16px_rgba(224,62,72,0.35)]" />
      </div>
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#f87171]">
        Erro Inesperado
      </p>
      <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
        Algo saiu fora do esperado
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#a9a9b8]">
        Não foi possível carregar esta seção agora. Você pode tentar recarregar
        o conteúdo ou voltar para a página inicial.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#f2bf43] px-5 py-2.5 text-sm font-bold text-[#12121f] transition hover:bg-[#f5cb62]"
        >
          <RotateCcw className="h-4 w-4" />
          Tentar novamente
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#232333] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
        >
          <Home className="h-4 w-4" />
          Ir para o Início
        </Link>
      </div>
    </section>
  );
}
