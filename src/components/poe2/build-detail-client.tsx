"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BookmarkPlus,
  BookOpen,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  ExternalLink,
  Flame,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  Loader2,
  Lock,
  Share2,
  Shield,
  Swords,
  Terminal,
  ThumbsUp,
} from "lucide-react";
import type { BuildGuideRecord } from "@/data/sample-builds";
import {
  BUDGET_LABELS,
  BUILD_TYPE_LABELS,
  TIER_STYLES,
  formatDatePtBr,
} from "@/lib/utils";
import { SkillGemsPanel } from "./skill-gems-panel";
import { GearPaperdoll } from "./gear-paperdoll";
import { BuildOverviewStats } from "./build-overview-stats";
import { BuildCommentsSection } from "./build-comments-section";

const PassiveTreeViewer = dynamic(
  () => import("./passive-tree-viewer").then((m) => m.PassiveTreeViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[420px] items-center justify-center rounded-xl border border-white/10 bg-[#171726] p-8 text-sm text-[#a9a9b8]">
        Carregando árvore de passivas interativa...
      </div>
    ),
  }
);

function getSafeExternalUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

type TabId = "overview" | "skills" | "gear" | "tree" | "guide";

const VALID_TABS: TabId[] = ["overview", "skills", "gear", "tree", "guide"];

function deriveBuildHighlights(build: BuildGuideRecord): {
  strengths: string[];
  weaknesses: string[];
  vendorRegex?: string;
} {
  if (build.slug === "plant-oracle-druid-leveling-endgame") {
    return {
      strengths: [
        "Clear de tela inteira desde o Nível 1 com Emaranhar (Entangle)",
        "Estilo de jogo confortável de 1 botão com Tempestade automática via Cast on Critical",
        "Controle de grupo pesado (lentidão e aprisionamento à distância)",
        "Transição suave da campanha direto para mapas Endgame sem respec",
      ],
      weaknesses: [
        "Defesas iniciais dependem de manter Vida e Resistências atualizadas nos equipamentos",
        "Pode consumir bastante Mana em lutas longas antes de escalar Regeneração",
      ],
      vendorRegex:
        '"y: (r|m)" "\\d+% i.+mov|ph.*da|ell.*ge$|^\\+.*l sp.*ls$|^\\+.*al sp.*ls$|spiri|st spe|\\d.+life" "s: (am|ri|be|wa|st|gl|boo|bod|he|fo)"',
    };
  }

  const strengths: string[] = [];
  const weaknesses: string[] = [];

  if (build.tags.some((t) => t.toLowerCase().includes("1 botão"))) {
    strengths.push("Rotação extremamente fluida de 1 botão com reação em cadeia");
  }
  if (
    build.tags.some((t) =>
      ["clear insano", "mapping", "velocidade"].includes(t.toLowerCase())
    )
  ) {
    strengths.push("Velocidade de limpeza (Clear Speed) excelente em mapas densos");
  }
  if (build.tags.some((t) => t.toLowerCase().includes("boss"))) {
    strengths.push("Alto potencial de dano em alvo único contra Chefes Pinnacle");
  }
  if (build.buildType === "starter" || build.budgetTier === "ssf-zero") {
    strengths.push("Viável em início de liga (League Starter) com baixo investimento");
  }
  if (build.tags.some((t) => ["tank", "hardcore"].includes(t.toLowerCase()))) {
    strengths.push("Camadas defensivas sólidas e alta sobrevivência");
  }
  if (strengths.length < 3) {
    strengths.push(`Escalonamento consistente com ${build.mainSkillPt} no Patch ${build.patchCode}`);
    strengths.push("Progressão clara por variantes e prioridades de status");
  }

  if (build.budgetTier === "alto" || build.budgetTier === "medio") {
    weaknesses.push("Exige investimento progressivo em itens-chave para atingir o teto de dano");
  } else {
    weaknesses.push("Escalonamento de endgame T16 exige troca gradual para peças raras otimizadas");
  }
  if (build.difficulty === "Avançada") {
    weaknesses.push("Requer bom posicionamento e domínio da rotação de habilidades");
  } else {
    weaknesses.push("Atenção ao cap de 75% de Resistências Elementais e Caos ao entrar em mapas");
  }

  return {
    strengths: strengths.slice(0, 4),
    weaknesses: weaknesses.slice(0, 3),
    vendorRegex:
      build.buildType === "starter"
        ? '"y: (r|m)" "movement speed|maximum life|spirit|resistance"'
        : undefined,
  };
}

export function BuildDetailClient({
  build,
  classNamePt,
  ascendancyNamePt,
  ascendancyNameEn,
  isAuthenticated = false,
  currentUserId = null,
  isAdmin = false,
  initialUpvoted = false,
}: {
  build: BuildGuideRecord;
  classNamePt: string;
  ascendancyNamePt: string;
  ascendancyNameEn: string;
  isAuthenticated?: boolean;
  currentUserId?: string | null;
  isAdmin?: boolean;
  initialUpvoted?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTab = (() => {
    const t = searchParams.get("tab") as TabId | null;
    return t && VALID_TABS.includes(t) ? t : "overview";
  })();

  const initialVariantId = (() => {
    const vParam = searchParams.get("variant");
    if (vParam && build.variants.some((v) => v.id === vParam)) {
      return vParam;
    }
    return build.variants[0]?.id ?? "";
  })();

  const initialWeaponSet: 1 | 2 =
    searchParams.get("weaponSet") === "set2" ? 2 : 1;

  const [selectedVariantId, setSelectedVariantId] = useState(initialVariantId);
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [weaponSet, setWeaponSet] = useState<1 | 2>(initialWeaponSet);
  const [copiedPob, setCopiedPob] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedRegex, setCopiedRegex] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [cloneResult, setCloneResult] = useState<{
    type: "success" | "error";
    text: string;
    plannerUrl?: string;
    profileUrl?: string;
  } | null>(null);
  const [upvoted, setUpvoted] = useState(initialUpvoted);
  const [votesCount, setVotesCount] = useState(build.votesCount);
  const [voting, setVoting] = useState(false);
  const [voteError, setVoteError] = useState<string | null>(null);

  useEffect(() => {
    setUpvoted(initialUpvoted);
    setVotesCount(build.votesCount);
  }, [build.slug, build.votesCount, initialUpvoted]);

  useEffect(() => {
    let active = true;
    const syncVote = async () => {
      try {
        const res = await fetch(
          `/api/builds/${encodeURIComponent(build.slug)}/vote`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json().catch(() => ({}))) as {
          upvoted?: boolean;
          votesCount?: number | null;
        };
        if (!active) return;
        if (typeof data.upvoted === "boolean") {
          setUpvoted(data.upvoted);
        }
        if (typeof data.votesCount === "number") {
          setVotesCount(data.votesCount);
        }
      } catch {
        // Mantém estado SSR
      }
    };
    void syncVote();
    return () => {
      active = false;
    };
  }, [build.slug]);

  const handleToggleVote = async () => {
    if (!isAuthenticated) {
      router.push(`/entrar?callbackUrl=${encodeURIComponent(`/builds/${build.slug}`)}`);
      return;
    }
    if (voting) return;
    setVoteError(null);
    const prevUpvoted = upvoted;
    const prevCount = votesCount;
    setUpvoted(!prevUpvoted);
    setVotesCount(Math.max(0, prevCount + (prevUpvoted ? -1 : 1)));
    setVoting(true);
    try {
      const res = await fetch(`/api/builds/${encodeURIComponent(build.slug)}/vote`, {
        method: "POST",
      });
      if (res.status === 401) {
        setUpvoted(prevUpvoted);
        setVotesCount(prevCount);
        router.push(`/entrar?callbackUrl=${encodeURIComponent(`/builds/${build.slug}`)}`);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        upvoted?: boolean;
        votesCount?: number;
        error?: string;
      };
      if (!res.ok || typeof data.upvoted !== "boolean") {
        setUpvoted(prevUpvoted);
        setVotesCount(prevCount);
        setVoteError(data.error ?? "Não foi possível registrar sua curtida.");
        return;
      }
      setUpvoted(data.upvoted);
      if (typeof data.votesCount === "number") {
        setVotesCount(data.votesCount);
      }
      router.refresh();
    } catch {
      setUpvoted(prevUpvoted);
      setVotesCount(prevCount);
      setVoteError("Erro de conexão ao registrar curtida.");
    } finally {
      setVoting(false);
    }
  };

  const variant =
    build.variants.find((v) => v.id === selectedVariantId) ?? build.variants[0];
  const budget = BUDGET_LABELS[build.budgetTier];
  const highlights = useMemo(() => deriveBuildHighlights(build), [build]);

  const syncUrlParams = (updates: {
    tab?: TabId;
    variant?: string;
    weaponSet?: 1 | 2;
  }) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (updates.tab) url.searchParams.set("tab", updates.tab);
    if (updates.variant) url.searchParams.set("variant", updates.variant);
    if (updates.weaponSet) {
      url.searchParams.set("weaponSet", updates.weaponSet === 2 ? "set2" : "set1");
    }
    window.history.replaceState(null, "", url.toString());
  };

  const handleTabChange = (tab: TabId) => {
    setActiveTab(tab);
    syncUrlParams({ tab });
  };

  const handleVariantChange = (variantId: string) => {
    setSelectedVariantId(variantId);
    syncUrlParams({ variant: variantId });
  };

  const handleWeaponSetChange = (set: 1 | 2) => {
    setWeaponSet(set);
    syncUrlParams({ weaponSet: set });
  };

  const handleCopyPob = async () => {
    if (!build.pobCode) return;
    try {
      await navigator.clipboard.writeText(build.pobCode);
      setCopiedPob(true);
      setTimeout(() => setCopiedPob(false), 1800);
    } catch {
      // ignorar
    }
  };

  const handleShareUrl = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", activeTab);
      if (variant?.id) url.searchParams.set("variant", variant.id);
      url.searchParams.set("weaponSet", weaponSet === 2 ? "set2" : "set1");
      await navigator.clipboard.writeText(url.toString());
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // ignorar
    }
  };

  const handleCopyRegex = async () => {
    if (!highlights.vendorRegex) return;
    try {
      await navigator.clipboard.writeText(highlights.vendorRegex);
      setCopiedRegex(true);
      setTimeout(() => setCopiedRegex(false), 1800);
    } catch {
      // ignorar
    }
  };

  const handleCloneToProfile = async () => {
    if (!isAuthenticated) {
      router.push(`/entrar?callbackUrl=${encodeURIComponent(`/builds/${build.slug}`)}`);
      return;
    }
    setCloning(true);
    setCloneResult(null);
    try {
      const res = await fetch("/api/profile/builds/clone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: build.slug,
          variantId: variant?.id,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        plannerUrl?: string;
        profileUrl?: string;
        counts?: { passives: number; skills: number; gear: number };
      };

      if (!res.ok) {
        setCloneResult({
          type: "error",
          text: data.error ?? "Não foi possível copiar a build para o perfil.",
        });
        return;
      }

      const c = data.counts;
      const details = c
        ? ` (${c.skills} grupos de gemas, ${c.gear} equipamentos e ${c.passives} passivas)`
        : "";
      setCloneResult({
        type: "success",
        text: `Build copiada para o seu perfil com sucesso${details}! Agora você pode editar livremente no Planejador.`,
        plannerUrl: data.plannerUrl,
        profileUrl: data.profileUrl,
      });
    } catch {
      setCloneResult({
        type: "error",
        text: "Erro de comunicação ao copiar a build para o perfil.",
      });
    } finally {
      setCloning(false);
    }
  };

  const tabs: { id: TabId; label: string; icon: React.ReactNode; badge?: string }[] =
    [
      {
        id: "overview",
        label: "Visão Geral",
        icon: <LayoutDashboard className="h-4 w-4" />,
      },
      {
        id: "skills",
        label: "Gemas & Espírito",
        icon: <Flame className="h-4 w-4" />,
        badge: variant ? `${variant.skillSetups.length}` : undefined,
      },
      {
        id: "gear",
        label: "Equipamentos & Mercado",
        icon: <Shield className="h-4 w-4" />,
        badge: variant ? `${variant.gearSlots.length}` : undefined,
      },
      {
        id: "tree",
        label: "Árvore de Passivas",
        icon: <GitBranch className="h-4 w-4" />,
      },
      {
        id: "guide",
        label: "Guia & Progressão",
        icon: <BookOpen className="h-4 w-4" />,
      },
    ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/builds"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a9a9b8] transition hover:text-[#f2bf43]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar aos Guias de Builds
        </Link>

        <span className="font-mono text-[11px] text-[#a9a9b8]">
          Atualizado em {formatDatePtBr(build.updatedAt)} • Patch {build.patchCode}
        </span>
      </div>

      {/* Hero da Build (estilo Mobalytics PoE 2) */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#242438] via-[#1c1c2e] to-[#131320] p-4 shadow-xl sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-[#f2bf43]/10 blur-3xl sm:-right-16 sm:-top-16 sm:h-64 sm:w-64"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-md border px-2.5 py-0.5 font-display text-xs font-extrabold ${TIER_STYLES[build.tierRank]}`}
            >
              Tier {build.tierRank}
            </span>
            <span className="rounded-md border border-[#f2bf43]/35 bg-[#12121f] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#f2bf43]">
              Patch {build.patchCode}
            </span>
            <span className="rounded-md bg-[#343449] px-2.5 py-0.5 text-xs font-semibold text-[#e2e2ea]">
              {BUILD_TYPE_LABELS[build.buildType]}
            </span>
            <span className="rounded-md border border-white/10 bg-[#171726] px-2.5 py-0.5 text-xs text-[#ceced6]">
              Dificuldade: {build.difficulty}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={cloning}
              onClick={handleCloneToProfile}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#f2bf43] px-3.5 py-1.5 text-xs font-extrabold text-[#12121f] shadow-md shadow-[#f2bf43]/20 transition hover:bg-[#f5cb62] disabled:opacity-60"
            >
              {cloning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <BookmarkPlus className="h-3.5 w-3.5" />
              )}
              {cloning ? "Copiando..." : "Copiar para o Perfil"}
            </button>

            <button
              type="button"
              onClick={handleShareUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#171726] px-3 py-1.5 text-xs font-semibold text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
            >
              {copiedShare ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Link copiado!
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  Compartilhar
                </>
              )}
            </button>

            {build.pobCode && (
              <button
                type="button"
                onClick={handleCopyPob}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-3 py-1.5 text-xs font-semibold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
              >
                {copiedPob ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    PoB2 copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar PoB2
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              disabled={voting}
              onClick={handleToggleVote}
              aria-pressed={upvoted}
              title={
                isAuthenticated
                  ? upvoted
                    ? "Remover seu voto"
                    : "Votar nesta build"
                  : "Entre para votar nesta build"
              }
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                upvoted
                  ? "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                  : "border-white/10 bg-[#171726] text-white hover:border-[#f2bf43]/40"
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5 text-[#f2bf43]" />
              {votesCount.toLocaleString("pt-BR")}
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[#f2bf43]/60 bg-[#12121f] shadow-lg">
            <img
              src={
                build.ascendancyId
                  ? `/avatars/ascendancies/${build.ascendancyId}.webp`
                  : `/avatars/classes/${build.classId}.webp`
              }
              alt={ascendancyNamePt}
              className="h-full w-full object-cover object-center"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="break-words font-display text-xl font-extrabold tracking-tight text-white sm:text-3xl">
              {build.titlePt}
            </h1>
            <p className="mt-1 break-words font-mono text-xs text-[#a9a9b8]">
              {build.titleEn}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {build.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-white/10 bg-[#171726]/90 px-2 py-0.5 text-[11px] font-medium text-[#ceced6]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        <p className="relative z-10 mt-3.5 max-w-3xl text-sm leading-relaxed text-[#d4d4df]">
          {build.summaryPt}
        </p>

        {/* Metadados principais */}
        <div className="relative z-10 mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/5 bg-[#151523]/90 p-3">
            <span className="block text-[10px] uppercase tracking-wider text-[#a9a9b8]">
              Classe / Ascendência
            </span>
            <p className="mt-0.5 text-sm font-bold text-white">
              {ascendancyNamePt}
            </p>
            <p className="font-mono text-[11px] text-[#a9a9b8]">
              {ascendancyNameEn} • {classNamePt}
            </p>
          </div>

          <div className="rounded-xl border border-white/5 bg-[#151523]/90 p-3">
            <span className="block text-[10px] uppercase tracking-wider text-[#a9a9b8]">
              Habilidade Principal
            </span>
            <p className="mt-0.5 text-sm font-bold text-[#f2bf43]">
              {build.mainSkillPt}
            </p>
            <p className="font-mono text-[11px] text-[#a9a9b8]">
              {build.mainSkillEn}
            </p>
          </div>

          <div className="rounded-xl border border-white/5 bg-[#151523]/90 p-3">
            <span className="block text-[10px] uppercase tracking-wider text-[#a9a9b8]">
              Orçamento Estimado
            </span>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-white">
              <Coins className="h-4 w-4 text-[#f2bf43]" />
              {budget.pt}
            </p>
            <p className="font-mono text-[11px] text-[#a9a9b8]">{budget.hint}</p>
          </div>

          <div className="rounded-xl border border-white/5 bg-[#151523]/90 p-3">
            <span className="block text-[10px] uppercase tracking-wider text-[#a9a9b8]">
              Criador & Referência
            </span>
            <p className="mt-0.5 flex items-center gap-1 text-sm font-bold text-white">
              {build.isVerified && (
                <BadgeCheck className="h-4 w-4 shrink-0 text-[#38bdf8]" />
              )}
              <span className="truncate">{build.authorName}</span>
            </p>
            {build.sourcePlatform && getSafeExternalUrl(build.sourceUrl) ? (
              <a
                href={getSafeExternalUrl(build.sourceUrl)!}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#f2bf43] hover:underline"
              >
                Fonte: {build.sourcePlatform}
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <p className="text-[11px] text-[#a9a9b8]">
                Espírito total: {variant?.spiritTotal ?? 100} Spirit
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Aviso de Modo Visualização + Feedback de Cópia para o Perfil */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171726] px-4 py-2.5 text-xs">
        <span className="inline-flex items-center gap-2 text-[#ceced6]">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[#f2bf43]" />
          <span>
            <strong className="text-white">Modo visualização:</strong> nesta
            página você inspeciona gemas, equipamentos e árvore. Para editar,
            copie a build para o seu perfil.
          </span>
        </span>
        <button
          type="button"
          disabled={cloning}
          onClick={handleCloneToProfile}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-3 py-1 text-[11px] font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f] disabled:opacity-60"
        >
          <BookmarkPlus className="h-3.5 w-3.5" />
          Copiar & Editar no Perfil
        </button>
      </div>

      {cloneResult && (
        <div
          role={cloneResult.type === "error" ? "alert" : "status"}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            cloneResult.type === "success"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-100"
              : "border-rose-500/40 bg-rose-500/10 text-rose-100"
          }`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            {cloneResult.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            {cloneResult.text}
          </span>
          {cloneResult.type === "success" && (
            <div className="flex flex-wrap items-center gap-2">
              {cloneResult.plannerUrl && (
                <Link
                  href={cloneResult.plannerUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2bf43] px-3 py-1.5 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62]"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  Editar no Planejador
                </Link>
              )}
              {cloneResult.profileUrl && (
                <Link
                  href={cloneResult.profileUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1b1b2b] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#f2bf43]/50"
                >
                  <FolderKanban className="h-3.5 w-3.5 text-[#f2bf43]" />
                  Ver no Meu Perfil
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {/* Barra de Variantes + Seletor Global de Weapon Set I / II (sincronizado na URL) */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#1e1e30] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
            Variante / Estágio:
          </span>
          {build.variants.map((v) => {
            const isSelected = v.id === variant?.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => handleVariantChange(v.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                    : "border-white/10 bg-[#151523] text-[#ceced6] hover:border-white/25 hover:text-white"
                }`}
              >
                {v.namePt}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
            <Swords className="h-3.5 w-3.5 text-[#f2bf43]" />
            Conjunto:
          </span>
          <div className="inline-flex rounded-lg border border-white/10 bg-[#12121f] p-0.5">
            <button
              type="button"
              onClick={() => handleWeaponSetChange(1)}
              className={`rounded-md px-2.5 py-1 font-display text-xs font-bold transition ${
                weaponSet === 1
                  ? "bg-[#363647] text-[#f2bf43]"
                  : "text-[#a9a9b8] hover:text-white"
              }`}
            >
              Set I
            </button>
            <button
              type="button"
              onClick={() => handleWeaponSetChange(2)}
              className={`rounded-md px-2.5 py-1 font-display text-xs font-bold transition ${
                weaponSet === 2
                  ? "bg-[#363647] text-[#f2bf43]"
                  : "text-[#a9a9b8] hover:text-white"
              }`}
            >
              Set II
            </button>
          </div>
        </div>
      </section>

      {/* Sticky Tabs */}
      <div
        role="tablist"
        aria-label="Seções da build"
        className="sticky top-[102px] xl:top-16 z-30 flex gap-1.5 overflow-x-auto rounded-xl border border-white/10 bg-[#171726]/95 p-1.5 shadow-lg backdrop-blur-md"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-[#343449] text-[#f2bf43] shadow-sm"
                  : "text-[#a9a9b8] hover:bg-[#232333] hover:text-white"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? "bg-[#f2bf43]/20 text-[#f2bf43]"
                      : "bg-white/5 text-[#a9a9b8]"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Conteúdo da Aba Ativa */}
      {variant && (
        <div role="tabpanel">
          {activeTab === "overview" && (
            <div className="space-y-5">
              {/* Painel completo de Atributos, Dano, Recuperação e Contribuição por Fonte */}
              <BuildOverviewStats
                build={build}
                variant={variant}
                classNamePt={classNamePt}
                ascendancyNamePt={ascendancyNamePt}
                onNavigateTab={(tab) => handleTabChange(tab)}
              />

              {/* Pontos Fortes & Pontos de Atenção (estilo Mobalytics) */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/20 bg-[#1a2224]/70 p-4 sm:p-5">
                  <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Pontos Fortes
                  </h2>
                  <ul className="space-y-2 text-xs leading-relaxed text-[#d7e5e0]">
                    {highlights.strengths.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-amber-500/20 bg-[#241f1a]/70 p-4 sm:p-5">
                  <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                    Pontos de Atenção
                  </h2>
                  <ul className="space-y-2 text-xs leading-relaxed text-[#e8dfd2]">
                    {highlights.weaknesses.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Regex de Busca no Vendedor (estilo Mobalytics Leveling Guides) */}
              {highlights.vendorRegex && (
                <div className="rounded-xl border border-[#f2bf43]/25 bg-[#1a1824] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Terminal className="h-4 w-4 text-[#f2bf43]" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
                        Regex de Busca nos Vendedores (In-Game)
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyRegex}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2.5 py-1 text-[11px] font-semibold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
                    >
                      {copiedRegex ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Regex copiada!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar Regex
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-[#a9a9b8]">
                    Cole na barra de pesquisa dos vendedores na cidade para
                    destacar automaticamente upgrades recomendados durante a
                    campanha:
                  </p>
                  <code className="mt-2 block overflow-x-auto rounded-lg border border-white/10 bg-[#0f0f19] px-3 py-2 font-mono text-[11px] text-[#e2e2ea]">
                    {highlights.vendorRegex}
                  </code>
                </div>
              )}
            </div>
          )}

          {activeTab === "skills" && (
            <SkillGemsPanel
              setups={variant.skillSetups}
              spiritTotal={variant.spiritTotal}
            />
          )}

          {activeTab === "gear" && (
            <GearPaperdoll
              key={variant.id}
              slots={variant.gearSlots}
              weaponSet={weaponSet}
              onWeaponSetChange={handleWeaponSetChange}
            />
          )}

          {activeTab === "tree" && (
            <PassiveTreeViewer
              allocatedNodeIds={variant.allocatedNodeIds}
              ascendancyOrderPt={variant.ascendancyOrderPt}
              classId={build.classId}
              ascendancyId={build.ascendancyId}
              classNamePt={classNamePt}
              ascendancyNamePt={ascendancyNamePt}
              readOnly
            />
          )}

          {activeTab === "guide" && (
            <article className="space-y-4 rounded-xl border border-white/10 bg-[#1e1e30] p-6">
              <h2 className="font-display text-lg font-bold text-[#f2bf43]">
                Notas & Estratégia — {variant.namePt}
              </h2>
              <div className="space-y-3 text-sm leading-relaxed text-[#ceced6]">
                {variant.notesMarkdownPt.split("\n").map((line, idx) => {
                  if (line.startsWith("### ")) {
                    return (
                      <h3
                        key={idx}
                        className="pt-2 font-display text-base font-bold text-white"
                      >
                        {line.replace("### ", "")}
                      </h3>
                    );
                  }
                  if (line.startsWith("- ") || /^\d+\.\s/.test(line)) {
                    return (
                      <p key={idx} className="pl-3 text-[#ceced6]">
                        {line}
                      </p>
                    );
                  }
                  return <p key={idx}>{line}</p>;
                })}
              </div>
            </article>
          )}
        </div>
      )}

      {voteError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[#ef4444]/40 bg-[#2a151c] px-4 py-3 text-xs text-[#fecaca]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#f87171]" />
          <span>{voteError}</span>
        </div>
      )}

      <BuildCommentsSection
        slug={build.slug}
        isAuthenticated={isAuthenticated}
        currentUserId={currentUserId}
        isAdmin={isAdmin}
      />
    </div>
  );
}
