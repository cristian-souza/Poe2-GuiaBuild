"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Crown,
  Flame,
  GitBranch,
  Heart,
  LayoutGrid,
  Shield,
  Snowflake,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import type {
  GlobalBuildOverviewStats,
  PassiveTreeLiveSnapshot,
} from "@/lib/poe2-build-overview-stats";
import { translateClassNamePt } from "@/lib/poe2-tree-i18n";
import { RARITY_STYLES } from "@/lib/utils";

type EffectFilter = "all" | "offense" | "defense" | "utility" | "losses";

interface BuildOverviewPanelProps {
  buildName: string;
  activeClassId: string;
  activeActLabelPt: string;
  activeActLevelRange: string;
  stats: GlobalBuildOverviewStats;
  treeSnapshot: PassiveTreeLiveSnapshot | null;
  onNavigateSection: (section: "tree" | "skills" | "gear") => void;
}

export function BuildOverviewPanel({
  buildName,
  activeClassId,
  activeActLabelPt,
  activeActLevelRange,
  stats,
  treeSnapshot,
  onNavigateSection,
}: BuildOverviewPanelProps) {
  const [effectFilter, setEffectFilter] = useState<EffectFilter>("all");

  const filteredEffects = useMemo(() => {
    switch (effectFilter) {
      case "offense":
        return stats.combinedEffects.filter((e) => e.category === "offense");
      case "defense":
        return stats.combinedEffects.filter((e) => e.category === "defense");
      case "utility":
        return stats.combinedEffects.filter((e) => e.category === "utility");
      case "losses":
        return stats.combinedEffects.filter((e) => e.polarity === "loss");
      default:
        return stats.combinedEffects;
    }
  }, [stats.combinedEffects, effectFilter]);

  const { attributes, spirit, defenses, offense } = stats;
  const classPt = translateClassNamePt(activeClassId);
  const ascPt = treeSnapshot?.ascendancyNamePt || "";

  const resistances = [
    {
      id: "fire",
      label: "Fogo",
      value: defenses.fireRes,
      icon: Flame,
      barColor: "bg-orange-500",
      textColor: "text-orange-300",
    },
    {
      id: "cold",
      label: "Gelo",
      value: defenses.coldRes,
      icon: Snowflake,
      barColor: "bg-sky-400",
      textColor: "text-sky-300",
    },
    {
      id: "lightning",
      label: "Raio",
      value: defenses.lightningRes,
      icon: Zap,
      barColor: "bg-amber-300",
      textColor: "text-amber-200",
    },
    {
      id: "chaos",
      label: "Caos",
      value: defenses.chaosRes,
      icon: Sparkles,
      barColor: "bg-fuchsia-400",
      textColor: "text-fuchsia-300",
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. CABEÇALHO RESUMO DA BUILD + ATALHOS RÁPIDOS */}
      <div className="rounded-xl border border-[#f2bf43]/30 bg-gradient-to-r from-[#1e1b2d] via-[#181828] to-[#131322] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#f2bf43]">
                <LayoutGrid className="h-3.5 w-3.5" />
                Visão Geral Sincronizada
              </span>
              <span className="rounded border border-white/10 bg-[#12121f] px-2 py-0.5 font-mono text-[11px] text-[#ceced6]">
                {activeActLabelPt} ({activeActLevelRange})
              </span>
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                Tempo real • Árvore + Gemas + Equipamentos
              </span>
            </div>
            <h2 className="font-display text-lg font-extrabold text-white sm:text-xl">
              {buildName.trim() || `Build de ${classPt}`}
              <span className="ml-2 text-sm font-semibold text-[#f2bf43]">
                — {classPt}
                {ascPt ? ` (${ascPt})` : ""}
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSection("tree")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#12121f] px-3 py-1.5 text-xs font-semibold text-[#e2e2ea] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
            >
              <GitBranch className="h-3.5 w-3.5 text-[#f2bf43]" />
              Passivas: <strong>{treeSnapshot?.mainPoints ?? 0}</strong>/122
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection("skills")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#12121f] px-3 py-1.5 text-xs font-semibold text-[#e2e2ea] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
            >
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              Habilidades: <strong>{stats.skillImpacts.length}</strong>/9
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection("gear")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#12121f] px-3 py-1.5 text-xs font-semibold text-[#e2e2ea] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
            >
              <Shield className="h-3.5 w-3.5 text-sky-400" />
              Equipamentos: <strong>{stats.equippedCount}</strong>/{stats.totalGearSlots}
            </button>
          </div>
        </div>

        {/* Diagnóstico de Integridade Global */}
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {stats.integrityChecks.map((chk) => {
            const style =
              chk.severity === "error"
                ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                : chk.severity === "warning"
                  ? "border-amber-500/35 bg-amber-500/10 text-amber-200"
                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200";
            const Icon =
              chk.severity === "error"
                ? AlertCircle
                : chk.severity === "warning"
                  ? AlertTriangle
                  : CheckCircle2;
            return (
              <button
                key={chk.id}
                type="button"
                onClick={() => onNavigateSection(chk.section)}
                className={`group flex flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition hover:brightness-110 ${style}`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="line-clamp-1">{chk.titlePt}</span>
                  </span>
                  <ArrowRight className="h-3 w-3 shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                </div>
                <p className="line-clamp-2 text-[11px] opacity-85">
                  {chk.detailPt}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. BALANÇO DE ESPÍRITO (SPIRIT) EM TEMPO REAL */}
      <div
        className={`rounded-xl border p-4 ${
          spirit.status === "deficit"
            ? "border-rose-500/45 bg-gradient-to-br from-[#26141d] via-[#1a1524] to-[#131322]"
            : "border-[#f2bf43]/35 bg-gradient-to-br from-[#1f1c2b] via-[#171726] to-[#12121f]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-[#f2bf43]">
              <Sparkles className="h-4 w-4" />
              Balanço Global de Espírito (Spirit)
            </h3>
            <p className="mt-0.5 text-xs text-[#a9a9b8]">
              Sincronizado em tempo real entre Campanha, Equipamentos (Cetro, Armadura, Amuleto) e Gemas Persistentes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded-lg border border-white/10 bg-[#12121f] px-3 py-1.5 text-[#ceced6]">
              Disponível:{" "}
              <strong className="text-[#f2bf43]">{spirit.totalAvailable}</strong>
            </span>
            <span className="rounded-lg border border-white/10 bg-[#12121f] px-3 py-1.5 text-[#ceced6]">
              Reservado:{" "}
              <strong className="text-sky-300">{spirit.totalReserved}</strong>
            </span>
            <span
              className={`rounded-lg border px-3 py-1.5 font-bold ${
                spirit.freeSpirit < 0
                  ? "border-rose-500/50 bg-rose-500/20 text-rose-200"
                  : spirit.status === "tight"
                    ? "border-amber-500/45 bg-amber-500/15 text-amber-200"
                    : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              }`}
            >
              {spirit.freeSpirit < 0
                ? `Faltam ${Math.abs(spirit.freeSpirit)} de Espírito`
                : `${spirit.freeSpirit} Espírito livre`}
            </span>
          </div>
        </div>

        {/* Barra de utilização de Espírito */}
        <div className="mt-3">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0c0c16] ring-1 ring-white/10">
            <div
              className={`h-full transition-all duration-300 ${
                spirit.status === "deficit"
                  ? "bg-gradient-to-r from-rose-500 to-rose-400"
                  : spirit.status === "tight"
                    ? "bg-gradient-to-r from-amber-500 to-amber-300"
                    : "bg-gradient-to-r from-[#f2bf43] to-emerald-400"
              }`}
              style={{ width: `${spirit.utilizationPct}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10px] text-[#a9a9b8]">
            <span>
              Campanha: +{spirit.campaignBase} • Equipamentos: +{spirit.fromGear} • Árvore: +{spirit.fromTree}
            </span>
            <span>{spirit.utilizationPct}% utilizado</span>
          </div>
        </div>

        {/* Detalhamento: Fontes vs Consumidores */}
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-white/10 bg-[#12121f]/80 p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Fontes de Espírito (+{spirit.totalAvailable})
            </p>
            <div className="space-y-1.5">
              {spirit.sources.map((src) => (
                <div
                  key={src.id}
                  className="flex items-center justify-between gap-2 rounded border border-white/5 bg-[#181827] px-2.5 py-1.5 text-xs"
                >
                  <div className="min-w-0">
                    <span className="block truncate font-semibold text-white">
                      {src.label}
                    </span>
                    {src.sublabel && (
                      <span className="block truncate text-[10px] text-[#a9a9b8]">
                        {src.sublabel}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 font-mono font-bold text-emerald-300">
                    +{src.amount}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#12121f]/80 p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Habilidades que Reservam Espírito (-{spirit.totalReserved})
            </p>
            {spirit.consumers.length === 0 ? (
              <p className="text-xs text-[#a9a9b8]">
                Nenhuma habilidade persistente ou reserva de Espírito ativa no momento.
              </p>
            ) : (
              <div className="space-y-1.5">
                {spirit.consumers.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded border border-white/5 bg-[#181827] px-2.5 py-1.5 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="block truncate font-semibold text-white">
                        {c.label}
                      </span>
                      {c.sublabel && (
                        <span className="block truncate text-[10px] text-[#a9a9b8]">
                          {c.sublabel}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-mono font-bold text-amber-300">
                      {c.amount}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. ATRIBUTOS + RECURSOS & DEFESAS + OFENSIVA */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Coluna A: Atributos (FOR / DES / INT) */}
        <div className="rounded-xl border border-white/10 bg-[#181827] p-4">
          <h3 className="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
            <Crown className="h-4 w-4" />
            Atributos Consolidados
          </h3>
          <div className="space-y-2.5">
            {[
              {
                label: "Força (FOR)",
                total: attributes.totalStr,
                base: attributes.baseStr,
                tree: attributes.treeStr,
                gear: attributes.gearStr,
                derived: `+${attributes.lifeFromStr} Vida Máxima`,
                color: "text-rose-300 border-rose-500/30 bg-rose-500/10",
              },
              {
                label: "Destreza (DES)",
                total: attributes.totalDex,
                base: attributes.baseDex,
                tree: attributes.treeDex,
                gear: attributes.gearDex,
                derived: `+${attributes.accuracyFromDex} Precisão`,
                color: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
              },
              {
                label: "Inteligência (INT)",
                total: attributes.totalInt,
                base: attributes.baseInt,
                tree: attributes.treeInt,
                gear: attributes.gearInt,
                derived: `+${attributes.manaFromInt} Mana Máxima`,
                color: "text-sky-300 border-sky-500/30 bg-sky-500/10",
              },
            ].map((attr) => (
              <div
                key={attr.label}
                className="rounded-lg border border-white/10 bg-[#12121f] p-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#e2e2ea]">
                    {attr.label}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-sm font-bold ${attr.color}`}
                  >
                    {attr.total}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-1 font-mono text-[10px] text-[#a9a9b8]">
                  <span>
                    Base {attr.base} + Árvore {attr.tree} + Equip. {attr.gear}
                  </span>
                  <span className="text-[#ceced6]">{attr.derived}</span>
                </div>
              </div>
            ))}
          </div>

          {treeSnapshot && treeSnapshot.keystones.length > 0 && (
            <div className="mt-3 rounded-lg border border-[#f2bf43]/25 bg-[#12121f] p-2.5">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#f2bf43]">
                Pedras-Chave (Keystones)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {treeSnapshot.keystones.map((ks) => (
                  <span
                    key={ks}
                    className="rounded border border-[#f2bf43]/35 bg-[#f2bf43]/10 px-2 py-0.5 text-[11px] font-semibold text-[#f2bf43]"
                  >
                    {ks}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Coluna B: Sobrevivência & Resistências */}
        <div className="rounded-xl border border-white/10 bg-[#181827] p-4">
          <h3 className="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
            <Heart className="h-4 w-4 text-rose-400" />
            Recursos, Defesas &amp; Resistências
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-rose-500/25 bg-[#12121f] p-2.5">
              <span className="text-[10px] uppercase text-[#a9a9b8]">
                Vida Estimada
              </span>
              <p className="font-mono text-base font-bold text-rose-300">
                {defenses.estimatedLife}
              </p>
              <span className="font-mono text-[10px] text-[#8d8da1]">
                +{defenses.lifeFlatGear} equip.
                {defenses.lifeIncreasedPct > 0 ? ` • +${defenses.lifeIncreasedPct}%` : ""}
              </span>
            </div>

            <div className="rounded-lg border border-sky-500/25 bg-[#12121f] p-2.5">
              <span className="text-[10px] uppercase text-[#a9a9b8]">
                Mana Estimada
              </span>
              <p className="font-mono text-base font-bold text-sky-300">
                {defenses.estimatedMana}
              </p>
              <span className="font-mono text-[10px] text-[#8d8da1]">
                +{defenses.manaFlatGear} equip.
                {defenses.manaIncreasedPct > 0 ? ` • +${defenses.manaIncreasedPct}%` : ""}
              </span>
            </div>

            <div className="rounded-lg border border-white/10 bg-[#12121f] p-2">
              <span className="text-[10px] uppercase text-[#a9a9b8]">
                Escudo de Energia
              </span>
              <p className="font-mono text-sm font-bold text-cyan-300">
                {defenses.energyShieldFlat}
                {defenses.energyShieldIncreasedPct > 0 && (
                  <span className="ml-1 text-[10px] text-[#a9a9b8]">
                    (+{defenses.energyShieldIncreasedPct}%)
                  </span>
                )}
              </p>
            </div>

            <div className="rounded-lg border border-white/10 bg-[#12121f] p-2">
              <span className="text-[10px] uppercase text-[#a9a9b8]">
                Armadura / Evasão
              </span>
              <p className="font-mono text-sm font-bold text-[#e2e2ea]">
                {defenses.armourFlat}{" "}
                <span className="text-[#6f6f85]">/</span> {defenses.evasionFlat}
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {resistances.map((res) => {
              const Icon = res.icon;
              const pct = Math.max(0, Math.min(100, Math.round((res.value / defenses.resCap) * 100)));
              const capped = res.value >= defenses.resCap;
              return (
                <div key={res.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`inline-flex items-center gap-1.5 font-medium ${res.textColor}`}>
                      <Icon className="h-3.5 w-3.5" />
                      {res.label}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-white">
                      {res.value}%{" "}
                      <span className="text-[#8d8da1]">/ {defenses.resCap}%</span>
                      {capped && (
                        <span className="ml-1.5 rounded bg-emerald-500/20 px-1 py-0.5 text-[9px] text-emerald-300">
                          CAP
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0d0d17]">
                    <div
                      className={`h-full transition-all ${res.barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Coluna C: Ofensiva & Utilidade */}
        <div className="rounded-xl border border-white/10 bg-[#181827] p-4">
          <h3 className="mb-3 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
            <Swords className="h-4 w-4 text-amber-400" />
            Ofensiva &amp; Utilidade (Árvore + Equip.)
          </h3>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              { label: "Dano Geral", val: `+${offense.damageIncreasedPct}%` },
              { label: "Dano de Feitiço", val: `+${offense.spellDamagePct}%` },
              { label: "Dano de Ataque", val: `+${offense.attackDamagePct}%` },
              { label: "Dano de Lacaios", val: `+${offense.minionDamagePct}%` },
              { label: "Chance Crítica", val: `+${offense.critChancePct}%` },
              { label: "Bônus Crítico", val: `+${offense.critBonusPct}%` },
              { label: "Vel. Ataque", val: `+${offense.attackSpeedPct}%` },
              { label: "Vel. Conjuração", val: `+${offense.castSpeedPct}%` },
              { label: "Vel. Movimento", val: `+${offense.movementSpeedPct}%` },
              { label: "Nível de Skills", val: `+${offense.skillLevelBonus}` },
            ].map((m) => (
              <div
                key={m.label}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-[#12121f] px-2.5 py-2"
              >
                <span className="text-[11px] text-[#a9a9b8]">{m.label}</span>
                <span
                  className={`font-mono font-bold ${
                    m.val === "+0%" || m.val === "+0"
                      ? "text-[#6f6f85]"
                      : "text-[#f2bf43]"
                  }`}
                >
                  {m.val}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. COMO CADA EQUIPAMENTO E HABILIDADE AJUSTA A BUILD */}
      <div className="grid gap-4 xl:grid-cols-2">
        {/* Impacto por Equipamento */}
        <div className="rounded-xl border border-white/10 bg-[#181827] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
              <Shield className="h-4 w-4 text-sky-400" />
              Impacto por Equipamento ({stats.equipmentImpacts.length})
            </h3>
            <button
              type="button"
              onClick={() => onNavigateSection("gear")}
              className="text-[11px] font-semibold text-sky-300 hover:underline"
            >
              Editar Equipamentos →
            </button>
          </div>

          {stats.equipmentImpacts.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/15 bg-[#12121f] p-4 text-center text-xs text-[#a9a9b8]">
              Nenhum item equipado neste ato ainda.
            </p>
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {stats.equipmentImpacts.map((eq) => (
                <div
                  key={eq.slotId}
                  className="rounded-lg border border-white/10 bg-[#12121f] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] uppercase text-[#8d8da1]">
                        {eq.slotLabelPt}
                      </span>
                      <p
                        className={`truncate font-semibold ${RARITY_STYLES[eq.rarity].text}`}
                      >
                        {eq.itemNamePt}
                      </p>
                    </div>
                    {eq.spirit > 0 && (
                      <span className="shrink-0 rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#f2bf43]">
                        +{eq.spirit} Espírito
                      </span>
                    )}
                  </div>
                  {eq.highlights.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {eq.highlights.map((h, i) => (
                        <span
                          key={`${eq.slotId}-${i}`}
                          className="rounded border border-white/10 bg-[#1b1b2b] px-1.5 py-0.5 font-mono text-[10px] text-[#ceced6]"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Impacto por Habilidade & Suportes */}
        <div className="rounded-xl border border-white/10 bg-[#181827] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
              <Flame className="h-4 w-4 text-orange-400" />
              Habilidades &amp; Reservas ({stats.skillImpacts.length})
            </h3>
            <button
              type="button"
              onClick={() => onNavigateSection("skills")}
              className="text-[11px] font-semibold text-sky-300 hover:underline"
            >
              Editar Habilidades →
            </button>
          </div>

          {stats.skillImpacts.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/15 bg-[#12121f] p-4 text-center text-xs text-[#a9a9b8]">
              Nenhuma habilidade configurada ainda.
            </p>
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {stats.skillImpacts.map((sk) => (
                <div
                  key={sk.groupId}
                  className="rounded-lg border border-white/10 bg-[#12121f] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-white">
                      {sk.activeNamePt}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {sk.spiritReserved > 0 && (
                        <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                          -{sk.spiritReserved} Espírito
                        </span>
                      )}
                      <span className="rounded border border-white/10 bg-[#1b1b2b] px-1.5 py-0.5 font-mono text-[10px] text-[#a9a9b8]">
                        {sk.supportsCount} sup.
                      </span>
                    </div>
                  </div>
                  {sk.supportNamesPt.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {sk.supportNamesPt.map((sup, i) => (
                        <span
                          key={`${sk.groupId}-sup-${i}`}
                          className="rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-200"
                        >
                          {sup}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 5. EFEITOS CONSOLIDADOS DA BUILD (ÁRVORE + EQUIPAMENTOS) */}
      <div className="rounded-xl border border-white/10 bg-[#181827] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
            Efeitos Consolidados da Build ({filteredEffects.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "offense", label: "Ofensiva" },
                { id: "defense", label: "Defesa" },
                { id: "utility", label: "Utilidade" },
                { id: "losses", label: "Perdas" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEffectFilter(tab.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                  effectFilter === tab.id
                    ? "border-[#f2bf43]/60 bg-[#f2bf43]/15 text-[#f2bf43]"
                    : "border-white/10 bg-[#12121f] text-[#a9a9b8] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredEffects.length === 0 ? (
          <p className="text-xs text-[#a9a9b8]">
            Nenhum modificador nesta categoria ainda.
          </p>
        ) : (
          <div className="grid max-h-72 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEffects.map((ef) => (
              <div
                key={ef.key}
                className="flex items-start justify-between gap-2 rounded-lg border border-white/5 bg-[#12121f] px-2.5 py-1.5 text-[11px]"
              >
                <span
                  className={
                    ef.polarity === "loss"
                      ? "text-rose-300"
                      : "text-[#e2e2ea]"
                  }
                >
                  {ef.text}
                </span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                    ef.source === "both"
                      ? "bg-[#f2bf43]/20 text-[#f2bf43]"
                      : ef.source === "tree"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-sky-500/15 text-sky-300"
                  }`}
                >
                  {ef.source === "both"
                    ? "Ambos"
                    : ef.source === "tree"
                      ? "Árvore"
                      : "Equip."}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
