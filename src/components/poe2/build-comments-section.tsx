"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";

export interface BuildCommentItem {
  id: string;
  body: string;
  createdAt: string;
  userId: string;
  authorName: string;
  authorUsername: string | null;
  authorImage: string | null;
  isVerifiedCreator: boolean;
}

interface BuildCommentsSectionProps {
  slug: string;
  isAuthenticated: boolean;
  currentUserId?: string | null;
  isAdmin?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "EX";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateTimePt(iso: string): string {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function BuildCommentsSection({
  slug,
  isAuthenticated,
  currentUserId,
  isAdmin = false,
}: BuildCommentsSectionProps) {
  const [items, setItems] = useState<BuildCommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(
          `/api/builds/${encodeURIComponent(slug)}/comments`,
          { cache: "no-store" }
        );
        const data = (await res.json().catch(() => ({}))) as {
          comments?: BuildCommentItem[];
        };
        if (active && Array.isArray(data.comments)) {
          setItems(data.comments);
        }
      } catch {
        // Silencioso na carga inicial
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const trimmed = body.trim();
    if (trimmed.length < 3) {
      setError("Escreva pelo menos 3 caracteres no seu comentário.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/builds/${encodeURIComponent(slug)}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body: trimmed }),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        comment?: BuildCommentItem;
        error?: string;
      };
      if (!res.ok || !data.comment) {
        setError(data.error ?? "Não foi possível enviar seu comentário.");
        return;
      }
      setItems((prev) => [data.comment!, ...prev]);
      setBody("");
    } catch {
      setError("Erro de conexão ao publicar comentário.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    setDeletingId(commentId);
    setError(null);
    try {
      const res = await fetch(
        `/api/builds/${encodeURIComponent(slug)}/comments/${encodeURIComponent(commentId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Não foi possível excluir o comentário.");
        return;
      }
      setItems((prev) => prev.filter((c) => c.id !== commentId));
    } catch {
      setError("Erro de conexão ao excluir comentário.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-[#1e1e30] p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
          <MessageSquare className="h-5 w-5 text-[#f2bf43]" />
          Comentários da Comunidade ({items.length})
        </h2>
      </div>

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="mb-6 space-y-2.5">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Compartilhe dúvidas, sugestões de itens ou sua experiência com esta build..."
            className="w-full resize-y rounded-xl border border-white/15 bg-[#171726] p-3 text-sm text-white placeholder-[#94a3b8] focus:border-[#f2bf43] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-[#94a3b8]">
              {body.trim().length}/1000 caracteres
            </span>
            <button
              type="submit"
              disabled={submitting || body.trim().length < 3}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#f2bf43] px-4 py-2 text-xs font-extrabold text-[#12121f] transition hover:bg-[#f5cb62] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              {submitting ? "Publicando..." : "Publicar Comentário"}
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171726] p-4">
          <p className="text-xs text-[#ceced6]">
            Entre na sua conta para tirar dúvidas e comentar nesta build.
          </p>
          <Link
            href={`/entrar?callbackUrl=${encodeURIComponent(`/builds/${slug}`)}`}
            className="rounded-lg bg-[#f2bf43] px-3.5 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62]"
          >
            Entrar para Comentar
          </Link>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-xl border border-[#ef4444]/40 bg-[#2a151c] p-3 text-xs text-[#fecaca]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-[#f87171]" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-xs text-[#94a3b8]">
          <Loader2 className="h-4 w-4 animate-spin text-[#f2bf43]" />
          Carregando comentários...
        </div>
      ) : items.length === 0 ? (
        <p className="py-6 text-center text-xs text-[#94a3b8]">
          Ainda não há comentários nesta build. Seja o primeiro a comentar!
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((c) => {
            const canDelete = isAdmin || (currentUserId && c.userId === currentUserId);
            return (
              <div
                key={c.id}
                className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#171726] p-3.5"
              >
                {c.authorImage ? (
                  <img
                    src={c.authorImage}
                    alt={c.authorName}
                    className="h-9 w-9 shrink-0 rounded-lg border border-white/15 object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#f2bf43]/30 bg-[#f2bf43]/15 font-display text-xs font-extrabold text-[#f2bf43]">
                    {getInitials(c.authorName)}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-bold text-white">
                        {c.authorName}
                      </span>
                      {c.authorUsername && (
                        <span className="font-mono text-[11px] text-[#f2bf43]">
                          @{c.authorUsername}
                        </span>
                      )}
                      {c.isVerifiedCreator && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#22c55e]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#86efac]">
                          <ShieldCheck className="h-3 w-3" />
                          Criador
                        </span>
                      )}
                      <span className="text-[11px] text-[#64748b]">•</span>
                      <span className="text-[11px] text-[#94a3b8]">
                        {formatDateTimePt(c.createdAt)}
                      </span>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        disabled={deletingId === c.id}
                        onClick={() => handleDelete(c.id)}
                        aria-label="Excluir comentário"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[#94a3b8] transition hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-50"
                      >
                        {deletingId === c.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                        Excluir
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-[#e2e2ea]">
                    {c.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
