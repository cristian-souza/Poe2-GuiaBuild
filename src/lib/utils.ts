import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type Rarity = "normal" | "magic" | "rare" | "unique" | "gem";
export type TierRank = "S" | "A" | "B" | "C";
export type BudgetTier = "ssf-zero" | "barato" | "medio" | "alto";
export type BuildType = "starter" | "endgame" | "speed-leveling";

export const RARITY_STYLES: Record<
  Rarity,
  { text: string; border: string; bg: string; labelPt: string }
> = {
  normal: {
    text: "text-[#C8C8C8]",
    border: "border-[#C8C8C8]/35",
    bg: "bg-[#C8C8C8]/10",
    labelPt: "Normal",
  },
  magic: {
    text: "text-[#8888FF]",
    border: "border-[#8888FF]/45",
    bg: "bg-[#8888FF]/10",
    labelPt: "Mágico",
  },
  rare: {
    text: "text-[#FFFF77]",
    border: "border-[#FFFF77]/45",
    bg: "bg-[#FFFF77]/10",
    labelPt: "Raro",
  },
  unique: {
    text: "text-[#AF6025]",
    border: "border-[#AF6025]/60",
    bg: "bg-[#AF6025]/15",
    labelPt: "Único",
  },
  gem: {
    text: "text-[#1BA29B]",
    border: "border-[#1BA29B]/50",
    bg: "bg-[#1BA29B]/15",
    labelPt: "Gema",
  },
};

export const TIER_STYLES: Record<TierRank, string> = {
  S: "bg-[#F2BF43]/15 text-[#F2BF43] border-[#F2BF43]/50",
  A: "bg-[#C084FC]/15 text-[#D8B4FE] border-[#C084FC]/45",
  B: "bg-[#38BDF8]/15 text-[#7DD3FC] border-[#38BDF8]/45",
  C: "bg-[#94A3B8]/15 text-[#CBD5E1] border-[#94A3B8]/35",
};

export const BUDGET_LABELS: Record<BudgetTier, { pt: string; hint: string }> = {
  "ssf-zero": { pt: "SSF / Zero Custo", hint: "0 Divine" },
  barato: { pt: "Barato", hint: "Exalted Orbs" },
  medio: { pt: "Médio", hint: "1–15 Divines" },
  alto: { pt: "Alto / Min-Max", hint: "20+ Divines" },
};

export const BUILD_TYPE_LABELS: Record<BuildType, string> = {
  starter: "Iniciante",
  endgame: "Fim de Jogo",
  "speed-leveling": "Evolução Rápida",
};

export function formatDatePtBr(isoDate: string): string {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}
