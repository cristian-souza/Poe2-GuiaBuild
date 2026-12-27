"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[AdminError]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg py-12">
      <div className="rounded-2xl border border-[#ef4444]/40 bg-[#232333] p-6 text-center">
        <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-[#f87171]" />
        <h2 className="font-display text-lg font-bold text-white">
          Não foi possível carregar o Painel Administrativo
        </h2>
        <p className="mt-2 text-xs text-[#ceced6]">
          {error.message ||
            "Ocorreu um erro inesperado ao consultar os dados do painel."}
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#f2bf43] px-4 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Tentar novamente
          </button>
          <Link
            href="/"
            className="rounded-lg border border-white/15 bg-[#1b1b2b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#2b2b3d]"
          >
            Ir para o Início
          </Link>
        </div>
      </div>
    </div>
  );
}
