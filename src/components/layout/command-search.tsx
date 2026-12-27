"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { Search, X, Sparkles, Shield, ArrowRight } from "lucide-react";
import { RARITY_STYLES, TIER_STYLES, type Rarity, type TierRank } from "@/lib/utils";

interface SearchResultPayload {
  builds: {
    slug: string;
    titlePt: string;
    mainSkillPt: string;
    mainSkillEn: string;
    tierRank: TierRank;
    patchCode: string;
    authorName: string;
  }[];
  entities: {
    id: string;
    type: string;
    namePt: string;
    nameEn: string;
    rarity: Rarity;
    slot?: string;
  }[];
}

export function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultPayload>({
    builds: [],
    entities: [],
  });
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const closeModal = () => {
    setOpen(false);
    setTimeout(() => triggerRef.current?.focus(), 0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        closeModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setSearchError(false);
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          if (!cancelled) setSearchError(true);
          return;
        }
        const data = (await res.json()) as SearchResultPayload;
        if (!cancelled) setResults(data);
      } catch (err) {
        if (!cancelled && (err as { name?: string })?.name !== "AbortError") {
          setSearchError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, retryToken]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-white/10 bg-[#1b1b2b] px-2.5 py-1.5 text-xs text-[#a9a9b8] transition hover:border-[#f2bf43]/40 hover:text-white xl:px-3 xl:text-sm"
        aria-label="Abrir busca global (Ctrl+K)"
      >
        <Search className="h-4 w-4 shrink-0 text-[#f2bf43]" />
        <span className="hidden 2xl:inline">Buscar builds, gemas, itens...</span>
        <span className="hidden sm:inline 2xl:hidden">Buscar...</span>
        <kbd className="hidden rounded border border-white/15 bg-[#232333] px-1.5 py-0.5 font-mono text-[10px] text-[#ceced6] md:inline-block">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-16 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Busca global PoE 2"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-white/15 bg-[#1b1b2b] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3 focus-within:ring-2 focus-within:ring-inset focus-within:ring-[#f2bf43]/70">
              <Search className="h-5 w-5 text-[#f2bf43]" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Buscar builds, gemas e itens"
                placeholder="Digite em português ou inglês (ex: Sapos da Perdição, Ciclone, Headhunter)..."
                className="w-full bg-transparent text-sm text-white placeholder-[#a9a9b8] focus:outline-none"
              />
              <button
                type="button"
                onClick={closeModal}
                className="rounded-md p-2 text-[#a9a9b8] hover:bg-white/10 hover:text-white"
                aria-label="Fechar busca"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-4">
              {loading && (
                <p className="text-xs text-[#a9a9b8]">Buscando no catálogo...</p>
              )}

              {searchError && (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-2.5 text-xs text-rose-200"
                >
                  <span>Não foi possível consultar a busca agora.</span>
                  <button
                    type="button"
                    onClick={() => setRetryToken((t) => t + 1)}
                    className="shrink-0 rounded-md bg-rose-500/20 px-2.5 py-1 font-semibold text-rose-100 hover:bg-rose-500/30"
                  >
                    Tentar novamente
                  </button>
                </div>
              )}

              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#a9a9b8]">
                  <Shield className="h-3.5 w-3.5 text-[#f2bf43]" />
                  Builds ({results.builds.length})
                </div>
                {results.builds.length === 0 ? (
                  <p className="rounded-lg bg-[#232333]/60 p-3 text-xs text-[#a9a9b8]">
                    Nenhuma build encontrada para &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {results.builds.map((b) => (
                      <Link
                        key={b.slug}
                        href={`/builds/${b.slug}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between gap-3 rounded-lg border border-transparent bg-[#232333] px-3 py-2.5 transition hover:border-[#f2bf43]/40 hover:bg-[#2d2d40]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-bold ${TIER_STYLES[b.tierRank]}`}
                            >
                              {b.tierRank}
                            </span>
                            <p className="truncate text-sm font-medium text-white">
                              {b.titlePt}
                            </p>
                          </div>
                          <p className="mt-0.5 text-xs text-[#a9a9b8]">
                            {b.mainSkillPt}{" "}
                            <span className="text-[#ceced6]/70">({b.mainSkillEn})</span> • Por{" "}
                            {b.authorName} • Patch {b.patchCode}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#a9a9b8]" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#a9a9b8]">
                  <Sparkles className="h-3.5 w-3.5 text-[#fc7c00]" />
                  Itens Únicos & Gemas ({results.entities.length})
                </div>
                {results.entities.length === 0 ? (
                  <p className="rounded-lg bg-[#232333]/60 p-3 text-xs text-[#a9a9b8]">
                    Nenhum item ou gema encontrado.
                  </p>
                ) : (
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {results.entities.map((e) => {
                      const style = RARITY_STYLES[e.rarity];
                      return (
                        <Link
                          key={e.id}
                          href={`/database?q=${encodeURIComponent(e.nameEn)}`}
                          onClick={() => setOpen(false)}
                          className="rounded-lg border border-white/5 bg-[#232333] px-3 py-2 transition hover:border-white/20 hover:bg-[#2d2d40]"
                        >
                          <p className={`text-sm font-semibold ${style.text}`}>
                            {e.namePt}
                          </p>
                          <p className="text-xs text-[#a9a9b8]">
                            {e.nameEn} {e.slot ? `• ${e.slot}` : ""}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
