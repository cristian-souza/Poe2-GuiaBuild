"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Droplets,
  Flame,
  GitBranch,
  Heart,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import type {
  BuildGuideRecord,
  BuildVariantData,
} from "@/data/sample-builds";
import { computeBuildOverviewReport } from "@/lib/poe2-build-stats";
import { RARITY_STYLES } from "@/lib/utils";

interface BuildOverviewStatsProps {
  build: BuildGuideRecord;
  variant: BuildVariantData;
  classNamePt: string;
  ascendancyNamePt: string;
  onNavigateTab: (tab: "skills" | "gear" | "tree") => void;
}

type ContributionTab = "gear" | "gems" | "class";

function ResistanceRow({
  label,
  value,
  barColor,
  textColor,
}: {
  label: string;
  value: number;
  barColor: string;
  textColor: string;
}) {
  const cap = 75;
  const pct = Math.min(100, Math.round((value / cap) * 100));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#ceced6]">{label}</span>
        <span className={`font-mono font-bold ${textColor}`}>
          {value > 0 ? `${value}%` : "Completar via Gear"}{" "}
          <span className="font-normal text-[#7f7f96]">/ {cap}%</span>
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#10101c]">
        <div
          className={`h-full rounded-full ${barColor} transition-all`}
          style={{ width: `${Math.max(value > 0 ? pct : 6, 0)}%` }}
        />
      </div>
    </div>
  );
}

export function BuildOverviewStats({
  build,
  variant,
  classNamePt,
  ascendancyNamePt,
  onNavigateTab,
}: BuildOverviewStatsProps) {
  const [sourceTab, setSourceTab] = useState<ContributionTab>("gear");

  const report = useMemo(
    () => computeBuildOverviewReport(build, variant),
    [build, variant]
  );

  return (
    <div className="space-y-4">
      {/* Bloco 1: Ficha de Atributos da Classe + Espírito (estilo Character Sheet PoE 2) */}
      <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#212134] to-[#171726] p-4 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-[#f2bf43]">
              <Activity className="h-4 w-4" />
              Ficha de Atributos & Recursos — {classNamePt} ({ascendancyNamePt})
            </h2>
            <p className="mt-0.5 text-xs text-[#a9a9b8]">
              Arquétipo: <strong className="text-[#e2e2ea]">{report.classBase.archetypePt}</strong> •
              Regras PoE 2: 1 FOR = +2 Vida | 1 DES = +5 Precisão | 1 INT = +2 Mana
            </p>
          </div>
          <span className="rounded-md border border-white/10 bg-[#12121f] px-2.5 py-1 font-mono text-[11px] text-[#a9a9b8]">
            Base da classe + Equipamentos da variante
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Força */}
          <div className="rounded-xl border border-rose-500/25 bg-[#151523] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                Força (STR)
              </span>
              <span className="font-display text-xl font-extrabold text-white">
                {report.attributes.totalStr}
              </span>
            </div>
            <p className="mt-1 font-mono text-[10px] text-[#94a3b8]">
              Base {report.classBase.str} + Itens {report.attributes.fromGearStr}
            </p>
            <p className="mt-1.5 text-[11px] font-semibold text-rose-200">
              +{report.attributes.lifeFromStr} Vida Máxima derivada
            </p>
          </div>

          {/* Destreza */}
          <div className="rounded-xl border border-emerald-500/25 bg-[#151523] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Destreza (DEX)
              </span>
              <span className="font-display text-xl font-extrabold text-white">
                {report.attributes.totalDex}
              </span>
            </div>
            <p className="mt-1 font-mono text-[10px] text-[#94a3b8]">
              Base {report.classBase.dex} + Itens {report.attributes.fromGearDex}
            </p>
            <p className="mt-1.5 text-[11px] font-semibold text-emerald-200">
              +{report.attributes.accuracyFromDex} Precisão derivada
            </p>
          </div>

          {/* Inteligência */}
          <div className="rounded-xl border border-sky-500/25 bg-[#151523] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Inteligência (INT)
              </span>
              <span className="font-display text-xl font-extrabold text-white">
                {report.attributes.totalInt}
              </span>
            </div>
            <p className="mt-1 font-mono text-[10px] text-[#94a3b8]">
              Base {report.classBase.int} + Itens {report.attributes.fromGearInt}
            </p>
            <p className="mt-1.5 text-[11px] font-semibold text-sky-200">
              +{report.attributes.manaFromInt} Mana Máxima derivada
            </p>
          </div>

          {/* Espírito */}
          <div className="rounded-xl border border-[#f2bf43]/30 bg-[#151523] p-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#f2bf43]">
                <Sparkles className="h-3.5 w-3.5" />
                Espírito
              </span>
              <span className="font-display text-xl font-extrabold text-white">
                {report.spirit.used}
                <span className="text-xs font-normal text-[#94a3b8]">
                  /{report.spirit.total}
                </span>
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0e0e19]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#f2bf43] to-[#fc7c00]"
                style={{ width: `${report.spirit.percent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-[#fde68a]">
              {report.spirit.free} Spirit livre ({report.spirit.percent}% reservado)
            </p>
          </div>
        </div>
      </section>

      {/* Bloco 2: Estatísticas de Dano, Recuperação de Vida/Mana e Defesas */}
      <section className="grid gap-4 lg:grid-cols-3">
        {/* Card Ofensivo & Dano */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1e1e30] p-4 sm:p-5">
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-orange-300">
              <Swords className="h-4 w-4 text-[#fc7c00]" />
              Dano & Escalonamento
            </h3>

            <div className="rounded-xl border border-white/5 bg-[#151523] p-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                Habilidade Principal
              </span>
              <p className="mt-0.5 text-sm font-bold text-[#f2bf43]">
                {build.mainSkillPt}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {report.offense.damageTypes.map((dt) => (
                  <span
                    key={dt}
                    className="rounded-md border border-orange-400/30 bg-orange-500/10 px-2 py-0.5 text-[10px] font-bold text-orange-200"
                  >
                    {dt}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-white/5 bg-[#151523] p-2.5">
                <span className="block text-[10px] text-[#94a3b8]">
                  +Níveis de Skill (Gear)
                </span>
                <span className="font-mono text-sm font-bold text-white">
                  +{report.offense.skillLevelsBonus}
                </span>
              </div>
              <div className="rounded-lg border border-white/5 bg-[#151523] p-2.5">
                <span className="block text-[10px] text-[#94a3b8]">
                  % Dano nos Itens
                </span>
                <span className="font-mono text-sm font-bold text-white">
                  {report.offense.increasedDamagePct > 0
                    ? `+${report.offense.increasedDamagePct}%`
                    : "Via Gemas/Árvore"}
                </span>
              </div>
              <div className="rounded-lg border border-white/5 bg-[#151523] p-2.5">
                <span className="block text-[10px] text-[#94a3b8]">
                  Vel. Ataque/Conj.
                </span>
                <span className="font-mono text-sm font-bold text-white">
                  {report.offense.speedBonusPct > 0
                    ? `+${report.offense.speedBonusPct}%`
                    : "Base + Suportes"}
                </span>
              </div>
              <div className="rounded-lg border border-white/5 bg-[#151523] p-2.5">
                <span className="block text-[10px] text-[#94a3b8]">
                  Setup de Gemas
                </span>
                <span className="font-mono text-sm font-bold text-white">
                  {report.offense.totalGemsCount} ativas •{" "}
                  {report.offense.totalSupportsCount} sup.
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab("skills")}
            className="mt-3 cursor-pointer text-left text-xs font-semibold text-[#f2bf43] hover:underline"
          >
            Inspecionar todas as gemas e suportes →
          </button>
        </div>

        {/* Card Vida, Mana & Recuperação */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1e1e30] p-4 sm:p-5">
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-rose-300">
              <Heart className="h-4 w-4 text-rose-400" />
              Vida, Mana & Recuperação
            </h3>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-rose-500/20 bg-[#151523] p-2.5">
                <span className="block text-[10px] font-semibold text-rose-300">
                  Vida Est.
                </span>
                <p className="mt-0.5 font-mono text-sm font-extrabold text-white">
                  ~{report.resources.estimatedLifeBase.toLocaleString("pt-BR")}
                </p>
                {report.resources.flatLifeFromGear > 0 && (
                  <span className="text-[10px] text-[#94a3b8]">
                    +{report.resources.flatLifeFromGear} gear
                  </span>
                )}
              </div>

              <div className="rounded-xl border border-sky-500/20 bg-[#151523] p-2.5">
                <span className="block text-[10px] font-semibold text-sky-300">
                  Mana Est.
                </span>
                <p className="mt-0.5 font-mono text-sm font-extrabold text-white">
                  ~{report.resources.estimatedManaBase.toLocaleString("pt-BR")}
                </p>
                {report.resources.flatManaFromGear > 0 && (
                  <span className="text-[10px] text-[#94a3b8]">
                    +{report.resources.flatManaFromGear} gear
                  </span>
                )}
              </div>

              <div className="rounded-xl border border-indigo-400/25 bg-[#151523] p-2.5">
                <span className="block text-[10px] font-semibold text-indigo-300">
                  ES (Gear)
                </span>
                <p className="mt-0.5 font-mono text-sm font-extrabold text-white">
                  {report.resources.flatEsFromGear > 0
                    ? `+${report.resources.flatEsFromGear}`
                    : "Híbrido"}
                </p>
                <span className="text-[10px] text-[#94a3b8]">Recarga auto</span>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-white/5 bg-[#151523] p-3 text-xs">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-rose-300">
                  <Heart className="h-3 w-3" />
                  Recuperação de Vida
                </p>
                <ul className="mt-1 space-y-1 text-[11px] text-[#ceced6]">
                  {report.resources.lifeRecoveryHighlights.map((item) => (
                    <li key={item} className="leading-snug">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-white/5 pt-2">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
                  <Droplets className="h-3 w-3" />
                  Recuperação de Mana
                </p>
                <ul className="mt-1 space-y-1 text-[11px] text-[#ceced6]">
                  {report.resources.manaRecoveryHighlights.map((item) => (
                    <li key={item} className="leading-snug">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <span className="mt-3 block text-[10px] text-[#8c8c9e]">
            * Estimativa baseada no nível ~85 + atributos da classe + itens listados.
          </span>
        </div>

        {/* Card Defesas & Resistências */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1e1e30] p-4 sm:p-5">
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-sky-300">
              <Shield className="h-4 w-4 text-sky-400" />
              Resistências & Mitigação
            </h3>

            <div className="space-y-2 rounded-xl border border-white/5 bg-[#151523] p-3">
              <ResistanceRow
                label="Fogo (Fire)"
                value={report.resistances.fire}
                barColor="bg-orange-500"
                textColor="text-orange-300"
              />
              <ResistanceRow
                label="Gelo (Cold)"
                value={report.resistances.cold}
                barColor="bg-sky-400"
                textColor="text-sky-300"
              />
              <ResistanceRow
                label="Raio (Lightning)"
                value={report.resistances.lightning}
                barColor="bg-yellow-400"
                textColor="text-yellow-300"
              />
              <ResistanceRow
                label="Caos (Chaos)"
                value={report.resistances.chaos}
                barColor="bg-purple-400"
                textColor="text-purple-300"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-[#a9a9b8]">
                Camadas Defensivas Ativas
              </span>
              <div className="flex flex-wrap gap-1.5">
                {report.defense.layers.map((layer) => (
                  <span
                    key={layer}
                    className="rounded-md border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-200"
                  >
                    {layer}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab("gear")}
            className="mt-3 cursor-pointer text-left text-xs font-semibold text-[#f2bf43] hover:underline"
          >
            Ver equipamentos e runas detalhados →
          </button>
        </div>
      </section>

      {/* Bloco 3: O que cada fonte está proporcionando (Equipamentos | Gemas | Classe & Passivas) */}
      <section className="rounded-2xl border border-white/10 bg-[#1e1e30] p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-white">
              <Zap className="h-4 w-4 text-[#f2bf43]" />
              O que cada componente está proporcionando
            </h2>
            <p className="mt-0.5 text-xs text-[#a9a9b8]">
              Veja o impacto separado de Equipamentos/Runas, Gemas/Suportes e
              Classe/Passivas nesta variante.
            </p>
          </div>

          <div className="flex w-full gap-1 overflow-x-auto rounded-xl border border-white/10 bg-[#141422] p-1 sm:inline-flex sm:w-auto sm:overflow-visible">
            <button
              type="button"
              onClick={() => setSourceTab("gear")}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                sourceTab === "gear"
                  ? "bg-[#f2bf43] text-[#12121f]"
                  : "text-[#ceced6] hover:text-white"
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Equipamentos ({variant.gearSlots.length})
            </button>
            <button
              type="button"
              onClick={() => setSourceTab("gems")}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                sourceTab === "gems"
                  ? "bg-[#f2bf43] text-[#12121f]"
                  : "text-[#ceced6] hover:text-white"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Gemas ({variant.skillSetups.length})
            </button>
            <button
              type="button"
              onClick={() => setSourceTab("class")}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                sourceTab === "class"
                  ? "bg-[#f2bf43] text-[#12121f]"
                  : "text-[#ceced6] hover:text-white"
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Classe & Árvore
            </button>
          </div>
        </div>

        {sourceTab === "gear" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-white/5 bg-[#151523] p-4">
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                Bônus Agregados dos Equipamentos & Runas
              </h3>
              {report.gearSummary.gains.length === 0 ? (
                <p className="text-xs text-[#94a3b8]">
                  Nenhum modificador numérico cadastrado nos itens desta variante.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs text-[#d7d7e2]">
                  {report.gearSummary.gains.slice(0, 12).map((stat) => (
                    <li
                      key={stat.key}
                      className="flex items-start justify-between gap-2 rounded-md bg-[#1c1c2e]/70 px-2.5 py-1.5"
                    >
                      <span>{stat.text}</span>
                      {stat.count > 1 && (
                        <span className="shrink-0 rounded bg-[#2a2a40] px-1.5 py-0.5 font-mono text-[10px] text-[#f2bf43]">
                          ×{stat.count}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-white/5 bg-[#151523] p-4">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
                  Peças Equipadas ({variant.gearSlots.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {variant.gearSlots.map((slot) => (
                    <button
                      key={slot.slotId}
                      type="button"
                      onClick={() => onNavigateTab("gear")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#1e1e30] px-2.5 py-1.5 text-xs transition hover:border-[#f2bf43]/50"
                    >
                      <span className={RARITY_STYLES[slot.rarity].text}>●</span>
                      <span className="font-semibold text-[#e2e2ea]">
                        {slot.itemNamePt}
                      </span>
                      <span className="font-mono text-[10px] text-[#94a3b8]">
                        ({slot.slotLabelPt.split(" ")[0]})
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {report.gearSummary.runes.length > 0 && (
                <div className="rounded-xl border border-white/5 bg-[#151523] p-4">
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                    Runas & Núcleos d&apos;Alma Encaixados
                  </h3>
                  <ul className="space-y-1 text-xs text-[#ceced6]">
                    {report.gearSummary.runes.map((r, i) => (
                      <li key={`${r}-${i}`}>• {r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {sourceTab === "gems" && (
          <div className="grid gap-3 md:grid-cols-2">
            {variant.skillSetups.map((sg) => (
              <div
                key={sg.id}
                className="rounded-xl border border-white/8 bg-[#151523] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                      {sg.rolePt}
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-[#f2bf43]">
                      {sg.activeGem.namePt}{" "}
                      <span className="font-mono text-[11px] font-normal text-[#a9a9b8]">
                        ({sg.activeGem.nameEn})
                      </span>
                    </p>
                  </div>
                  {sg.activeGem.spiritCost ? (
                    <span className="shrink-0 rounded-md border border-[#f2bf43]/35 bg-[#f2bf43]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#f2bf43]">
                      {sg.activeGem.spiritCost} Spirit
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-md border border-white/10 bg-[#232336] px-2 py-0.5 font-mono text-[10px] text-[#ceced6]">
                      {sg.activeGem.attribute}
                    </span>
                  )}
                </div>

                {sg.supports.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {sg.supports.map((sup) => (
                      <span
                        key={`${sg.id}-${sup.nameEn}`}
                        className="rounded-md border border-white/10 bg-[#232336] px-2 py-0.5 text-[11px] text-[#e2e2ea]"
                        title={sup.notePt ?? sup.nameEn}
                      >
                        {sup.namePt}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {sourceTab === "class" && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-white/5 bg-[#151523] p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
                Resumo da Árvore & Classe
              </h3>
              <ul className="space-y-2 text-xs text-[#ceced6]">
                <li>
                  • Classe base: <strong className="text-white">{classNamePt}</strong>{" "}
                  (FOR {report.classBase.str} / DES {report.classBase.dex} / INT{" "}
                  {report.classBase.int})
                </li>
                <li>
                  • Ascendência: <strong className="text-white">{ascendancyNamePt}</strong>
                </li>
                <li>
                  • Pontos mapeados na árvore:{" "}
                  <strong className="text-[#f2bf43]">
                    {report.passivesCount > 0
                      ? `${report.passivesCount} nós alocados`
                      : "Guia de rota & ordem de ascendência"}
                  </strong>
                </li>
              </ul>
              <button
                type="button"
                onClick={() => onNavigateTab("tree")}
                className="mt-3 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#f2bf43] hover:underline"
              >
                Visualizar Árvore de Passivas →
              </button>
            </div>

            <div className="rounded-xl border border-white/5 bg-[#151523] p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
                Ordem de Ascendência ({ascendancyNamePt})
              </h3>
              {variant.ascendancyOrderPt.length === 0 ? (
                <p className="text-xs text-[#94a3b8]">
                  Ordem de ascendência não especificada nesta variante.
                </p>
              ) : (
                <ol className="space-y-1.5 text-xs text-[#ceced6]">
                  {variant.ascendancyOrderPt.map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#f2bf43]/15 font-mono text-[10px] font-bold text-[#f2bf43]">
                        {i + 1}
                      </span>
                      <span>{step.replace(/^\d+\.\s*/, "")}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
