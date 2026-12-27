import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import {
  Poe2ForgeToolsIcon,
  Poe2GrimoireIcon,
} from "@/components/poe2/poe2-icons";

export const metadata: Metadata = {
  title: "Glossário PT-BR/EN & Ferramentas de Path of Exile 2",
  description:
    "Glossário bilíngue de mecânicas do Path of Exile 2 e diretório das melhores ferramentas da comunidade (Trade, PoB2, Overlays, Filtros e Databases).",
};

const GLOSSARY_TERMS = [
  {
    pt: "Espírito",
    en: "Spirit",
    desc: "Recurso dedicado no PoE 2 para reservar Auras, Arautos (Heralds), Minions permanentes e Meta Gems (Cast on Critical). Obtido na campanha e em equipamentos (Amuleto/Armadura/Cetro).",
  },
  {
    pt: "Pós-Choque",
    en: "Aftershock",
    desc: "Explosão secundária gerada após habilidades de Slam, muito escalada pela ascendência Titã.",
  },
  {
    pt: "Murchar",
    en: "Wither",
    desc: "Debuff cumulativo que aumenta o dano de Caos sofrido pelo inimigo. Essencial em builds de Essence Drain / Contagion e Acólito de Chayula.",
  },
  {
    pt: "Sangue de Gigante",
    en: "Giant's Blood",
    desc: "Keystone de Força que permite empunhar Maças, Machados e Espadas de Duas Mãos em apenas uma mão, triplicando os requisitos de atributo.",
  },
  {
    pt: "Eletrocussão",
    en: "Electrocute",
    desc: "Efeito de controle de grupo de Raio que paralisa inimigos e chefes por alguns segundos ao atingir o acúmulo máximo.",
  },
  {
    pt: "Quebra de Armadura",
    en: "Armour Break",
    desc: "Remove a armadura do alvo e faz com que ele sofra mais dano físico quando totalmente quebrada (Fully Broken Armour).",
  },
  {
    pt: "Mente Sobre a Matéria",
    en: "Mind Over Matter (MoM)",
    desc: "Keystone de Inteligência que faz todo o dano ser absorvido pela Mana antes da Vida.",
  },
  {
    pt: "Conjunto de Armas (Weapon Set)",
    en: "Weapon Set Passive Points",
    desc: "Permite alocar pontos da árvore de passivas exclusivos para a Arma 1 (ex: Clear) e Arma 2 (ex: Bossing/Maldições), trocando automaticamente ao usar a skill.",
  },
];

const COMMUNITY_TOOLS = [
  {
    name: "Path of Exile 2 Trade Oficial",
    category: "Trade & Economia",
    url: "https://www.pathofexile.com/trade2",
    desc: "Site oficial da GGG para buscar e negociar itens. Use o botão 'Trade EN' nos nossos cards para copiar o nome exato.",
  },
  {
    name: "Path of Building 2 (PoB2)",
    category: "Planejador de Builds",
    url: "https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2",
    desc: "Calculadora offline completa de DPS, defesas e simulação de equipamentos/passivas para PoE 2.",
  },
  {
    name: "poe2k Overlay & Diretório",
    category: "Overlay & Price-Check",
    url: "https://poe2k.com/",
    desc: "Overlay gratuito de price-check in-game (Overwolf) com filtros percentuais inteligentes e diretório da comunidade.",
  },
  {
    name: "PoE2DB",
    category: "Datamining & Modificadores",
    url: "https://poe2db.tw/",
    desc: "Referência técnica completa de pesos de modificadores, tiers de crafting, chefes e drops.",
  },
  {
    name: "FilterBlade (NeverSink)",
    category: "Loot Filter",
    url: "https://www.filterblade.xyz/?game=Poe2",
    desc: "Editor visual de filtros de loot (.filter) para destacar moedas, uniques e bases valiosas no chão.",
  },
  {
    name: "GGG Skill Tree Export (GitHub)",
    category: "Dados Oficiais",
    url: "https://github.com/grindinggear/poe2-skilltree-export",
    desc: "Repositório oficial da Grinding Gear Games que alimenta a Árvore de Passivas do PoE2 GuiaBuild.",
  },
];

export default function ToolsAndGlossaryPage() {
  return (
    <div className="space-y-10">
      <div className="space-y-1.5">
        <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
          Glossário Bilíngue & Ferramentas PoE 2
        </h1>
        <p className="text-sm text-[#a9a9b8]">
          Tradução de mecânicas essenciais (PT-BR ↔ EN) e curadoria das
          principais ferramentas da comunidade para jogar e negociar melhor.
        </p>
      </div>

      {/* Glossário */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2.5 font-display text-lg font-bold text-[#f2bf43]">
          <Poe2GrimoireIcon className="h-6 w-6 shrink-0" />
          Glossário de Mecânicas (PT-BR ↔ EN)
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {GLOSSARY_TERMS.map((term) => (
            <article
              key={term.en}
              className="rounded-xl border border-white/10 bg-[#232333] p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-base font-bold text-white">
                  {term.pt}
                </h3>
                <span className="rounded bg-[#1b1b2b] px-2 py-0.5 font-mono text-xs text-[#f2bf43]">
                  {term.en}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#ceced6]">
                {term.desc}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Diretório de Ferramentas */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2.5 font-display text-lg font-bold text-[#fc7c00]">
          <Poe2ForgeToolsIcon className="h-6 w-6 shrink-0" />
          Diretório de Ferramentas da Comunidade
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {COMMUNITY_TOOLS.map((tool) => (
            <a
              key={tool.name}
              href={tool.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#232333] p-4 transition hover:-translate-y-0.5 hover:border-[#f2bf43]/50 hover:bg-[#2a2a3d]"
            >
              <div>
                <span className="inline-block rounded bg-[#1b1b2b] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#f2bf43]">
                  {tool.category}
                </span>
                <h3 className="mt-2 flex items-center justify-between gap-2 font-display text-sm font-bold text-white group-hover:text-[#f2bf43]">
                  <span>{tool.name}</span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#a9a9b8] group-hover:text-[#f2bf43]" />
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#a9a9b8]">
                  {tool.desc}
                </p>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
