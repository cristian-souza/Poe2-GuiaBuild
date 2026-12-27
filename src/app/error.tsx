"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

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
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e03e48]/40 bg-[#e03e48]/15 text-[#f87171]">
        <AlertTriangle className="h-7 w-7" />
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
