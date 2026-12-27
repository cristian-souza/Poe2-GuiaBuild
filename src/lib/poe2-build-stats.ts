import type {
  BuildGuideRecord,
  BuildVariantData,
} from "@/data/sample-builds";
import { aggregateGearStats, type GearStatsSummary } from "./poe2-gear-stats";

// Atributos iniciais oficiais de cada classe no Path of Exile 2 (Nível 1)
export const POE2_CLASS_BASE_ATTRIBUTES: Record<
  string,
  { str: number; dex: number; int: number; archetypePt: string }
> = {
  warrior: { str: 15, dex: 7, int: 7, archetypePt: "Força Pura (Armadura & Vida)" },
  witch: { str: 7, dex: 7, int: 15, archetypePt: "Inteligência Pura (Mana & ES)" },
  sorceress: { str: 7, dex: 7, int: 15, archetypePt: "Inteligência Pura (Elemental & ES)" },
  ranger: { str: 7, dex: 15, int: 7, archetypePt: "Destreza Pura (Evasão & Precisão)" },
  huntress: { str: 7, dex: 15, int: 7, archetypePt: "Destreza Pura (Lanças & Evasão)" },
  mercenary: { str: 11, dex: 11, int: 7, archetypePt: "Híbrido FOR/DES (Armadura & Evasão)" },
  duelist: { str: 11, dex: 11, int: 7, archetypePt: "Híbrido FOR/DES (Combate & Bloqueio)" },
  monk: { str: 7, dex: 11, int: 11, archetypePt: "Híbrido DES/INT (Evasão & ES)" },
  shadow: { str: 7, dex: 11, int: 11, archetypePt: "Híbrido DES/INT (Crítico & Evasão)" },
  druid: { str: 11, dex: 7, int: 11, archetypePt: "Híbrido FOR/INT (Armadura & ES)" },
};

export interface BuildOverviewReport {
  classBase: { str: number; dex: number; int: number; archetypePt: string };
  gearSummary: GearStatsSummary;
  attributes: {
    totalStr: number;
    totalDex: number;
    totalInt: number;
    fromGearStr: number;
    fromGearDex: number;
    fromGearInt: number;
    lifeFromStr: number;
    accuracyFromDex: number;
    manaFromInt: number;
  };
  spirit: {
    used: number;
    total: number;
    free: number;
    percent: number;
  };
  resources: {
    estimatedLifeBase: number;
    flatLifeFromGear: number;
    estimatedManaBase: number;
    flatManaFromGear: number;
    flatEsFromGear: number;
    lifeRecoveryHighlights: string[];
    manaRecoveryHighlights: string[];
  };
  resistances: {
    fire: number;
    cold: number;
    lightning: number;
    chaos: number;
  };
  offense: {
    damageTypes: string[];
    skillLevelsBonus: number;
    increasedDamagePct: number;
    speedBonusPct: number;
    critBonusPct: number;
    totalGemsCount: number;
    totalSupportsCount: number;
    highlights: string[];
  };
  defense: {
    layers: string[];
    highlights: string[];
  };
  passivesCount: number;
}

function extractFirstNumber(text: string): number {
  const clean = text.replace(/\./g, "").replace(",", ".");
  const range = clean.match(/(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/);
  if (range) {
    return Math.round((parseFloat(range[1]) + parseFloat(range[2])) / 2);
  }
  const m = clean.match(/([+-]?\d+(?:\.\d+)?)/);
  return m ? Math.abs(parseFloat(m[1])) : 0;
}

export function computeBuildOverviewReport(
  build: BuildGuideRecord,
  variant: BuildVariantData
): BuildOverviewReport {
  const classBase = POE2_CLASS_BASE_ATTRIBUTES[build.classId] ?? {
    str: 10,
    dex: 10,
    int: 10,
    archetypePt: "Equilibrado",
  };

  const gearSummary = aggregateGearStats(variant.gearSlots);

  const totalStr = classBase.str + gearSummary.str;
  const totalDex = classBase.dex + gearSummary.dex;
  const totalInt = classBase.int + gearSummary.int;

  const spiritUsed = variant.skillSetups.reduce(
    (acc, sg) => acc + (sg.activeGem.spiritCost ?? 0),
    0
  );
  const spiritTotal = Math.max(variant.spiritTotal || 100, spiritUsed);
  const spiritFree = Math.max(0, spiritTotal - spiritUsed);
  const spiritPercent = Math.min(
    100,
    Math.round((spiritUsed / spiritTotal) * 100)
  );

  // Coleta todas as linhas de equipamentos, runas, gemas e notas para extrair métricas reais
  const gearLines: string[] = [];
  for (const slot of variant.gearSlots) {
    gearLines.push(...(slot.implicitsPt ?? []), ...(slot.explicitsPt ?? []));
    if (slot.runePt) gearLines.push(slot.runePt);
  }

  let flatLifeFromGear = 0;
  let flatManaFromGear = 0;
  let flatEsFromGear = 0;
  let fireRes = 0;
  let coldRes = 0;
  let lightningRes = 0;
  let chaosRes = 0;
  let skillLevelsBonus = 0;
  let increasedDamagePct = 0;
  let speedBonusPct = 0;
  let critBonusPct = 0;

  const lifeRecoveryHighlights = new Set<string>();
  const manaRecoveryHighlights = new Set<string>();
  const defenseLayers = new Set<string>();
  const offenseHighlights = new Set<string>();

  for (const raw of gearLines) {
    const line = raw.trim();
    const lower = line.toLowerCase();
    const val = extractFirstNumber(line);

    // Vida, Mana, ES planos
    if (!lower.includes("%") && /(vida máxima|maximum life|\+\d+.*vida)/.test(lower)) {
      flatLifeFromGear += val;
    }
    if (!lower.includes("%") && /(mana máxima|maximum mana|\+\d+.*mana)/.test(lower)) {
      flatManaFromGear += val;
    }
    if (!lower.includes("%") && /(escudo de energia|energy shield)/.test(lower)) {
      flatEsFromGear += val;
    }

    // Resistências
    if (/(todas as resistências elementais|all elemental resistances)/.test(lower)) {
      const r = val || 15;
      fireRes += r;
      coldRes += r;
      lightningRes += r;
    } else {
      if (/(resistência.*fogo|fire resistance)/.test(lower)) fireRes += val || 25;
      if (/(resistência.*gelo|cold resistance)/.test(lower)) coldRes += val || 25;
      if (/(resistência.*raio|lightning resistance)/.test(lower)) lightningRes += val || 25;
    }
    if (/(resistência.*caos|chaos resistance)/.test(lower)) chaosRes += val || 20;

    // Níveis de skill, dano %, velocidade %, crítico %
    if (/(ao nível de|nível de habilidades|level of .* skills|level of all)/.test(lower)) {
      skillLevelsBonus += val || 1;
      offenseHighlights.add(line);
    }
    if (lower.includes("%") && /(dano|damage)/.test(lower) && !/(recebido|taken)/.test(lower)) {
      increasedDamagePct += val;
    }
    if (lower.includes("%") && /(velocidade de conjuração|velocidade de ataque|cast speed|attack speed)/.test(lower)) {
      speedBonusPct += val;
    }
    if (lower.includes("%") && /(crítico|critical)/.test(lower)) {
      critBonusPct += val;
    }

    // Recuperação de Vida & Mana
    if (/(regenera.*vida|life regeneration|roubo de vida|life leech|recoup.*life|recupera.*vida|frasco de vida)/.test(lower)) {
      lifeRecoveryHighlights.add(line);
    }
    if (/(regenera.*mana|mana regeneration|roubo de mana|mana leech|mana ao matar|mana on kill|remanescentes de mana|mana remnants)/.test(lower)) {
      manaRecoveryHighlights.add(line);
    }

    // Camadas defensivas
    if (/(armadura|armour|armor)/.test(lower)) defenseLayers.add("Armadura (Mitigação Física)");
    if (/(evasão|evasion)/.test(lower)) defenseLayers.add("Evasão (Desvio de Ataques)");
    if (/(escudo de energia|energy shield)/.test(lower)) defenseLayers.add("Escudo de Energia (ES)");
    if (/(bloqueio|block)/.test(lower)) defenseLayers.add("Bloqueio com Escudo");
  }

  // Analisa resumo, tags, notas e gemas para tipos de dano e mecânicas defensivas/recuperação
  const fullText = [
    build.titlePt,
    build.summaryPt,
    build.mainSkillPt,
    build.mainSkillEn,
    ...build.tags,
    ...variant.ascendancyOrderPt,
    variant.notesMarkdownPt,
    ...variant.skillSetups.flatMap((g) => [
      g.activeGem.namePt,
      g.activeGem.nameEn,
      ...g.supports.flatMap((s) => [s.namePt, s.nameEn]),
    ]),
  ]
    .join(" ")
    .toLowerCase();

  const damageTypes: string[] = [];
  if (/(raio|relâmpago|trovo|trovão|lightning|spark|shock|choque|archmage|arquimago)/.test(fullText))
    damageTypes.push("Raio");
  if (/(fogo|chama|incendi|queim|fire|ignite|infernal)/.test(fullText))
    damageTypes.push("Fogo");
  if (/(gelo|congel|permafrost|cold|freeze|frost|ice)/.test(fullText))
    damageTypes.push("Gelo");
  if (/(caos|veneno|contágio|chama negra|chaos|poison|blackflame|wither)/.test(fullText))
    damageTypes.push("Caos / Veneno");
  if (/(físic|sangramento|armadura|ciclone|estouro|escudo|physical|bleed|slam|cyclone)/.test(fullText))
    damageTypes.push("Físico");
  if (damageTypes.length === 0) damageTypes.push("Elemental / Híbrido");

  if (/(mind over matter|mente sobre a matéria)/.test(fullText)) {
    defenseLayers.add("Mente Sobre a Matéria (Dano vai para Mana)");
  }
  if (/(chaos inoculation|inoculação do caos)/.test(fullText)) {
    defenseLayers.add("Inoculação do Caos (Imune a Caos)");
  }
  if (/(ghost dance|dança fantasma|wind dancer|vento protetor)/.test(fullText)) {
    defenseLayers.add("Ghost Dance / Wind Dancer");
  }
  if (/(sorcery ward|guarda arcana)/.test(fullText)) {
    defenseLayers.add("Guarda Arcana (Barreira Elemental)");
  }
  if (/(neurotoxin|neurotoxina|pin|imobilização|congelamento)/.test(fullText)) {
    defenseLayers.add("Controle de Grupo (Slow / Freeze / Pin)");
  }
  if (/(grim feast|banquete sombrio)/.test(fullText)) {
    defenseLayers.add("Banquete Sombrio (Overflow de ES)");
  }

  if (/(mana remnants|remanescentes de mana|archmage|arquimago)/.test(fullText)) {
    manaRecoveryHighlights.add("Remanescentes de Mana / Escalonamento de Mana Máxima");
  }
  if (/(blood mage|maga de sangue|vitality siphon|sifão de vitalidade|sanguimanc)/.test(fullText)) {
    lifeRecoveryHighlights.add("Sifão de Vitalidade / Remanescentes de Vida (Sustain em combate)");
  }
  if (/(enduring elixirs|alquimia persistente|pathfinder|desbravadora)/.test(fullText)) {
    lifeRecoveryHighlights.add("Frasco de Vida contínuo da Desbravadora");
  }
  if (lifeRecoveryHighlights.size === 0) {
    lifeRecoveryHighlights.add("Frasco de Vida + Regeneração/Roubo nos equipamentos");
  }
  if (manaRecoveryHighlights.size === 0) {
    manaRecoveryHighlights.add("Regeneração base de Mana (4%/s da Mana Máxima) + Frasco de Mana");
  }

  const totalSupportsCount = variant.skillSetups.reduce(
    (acc, sg) => acc + sg.supports.length,
    0
  );

  // Referência PoE 2 para personagem endgame nível ~85:
  // Vida base ~1.050 (+ 2 por STR + Vida dos itens) | Mana base ~380 (+ 2 por INT + Mana dos itens)
  const lifeFromStr = totalStr * 2;
  const accuracyFromDex = totalDex * 5;
  const manaFromInt = totalInt * 2;

  return {
    classBase,
    gearSummary,
    attributes: {
      totalStr,
      totalDex,
      totalInt,
      fromGearStr: gearSummary.str,
      fromGearDex: gearSummary.dex,
      fromGearInt: gearSummary.int,
      lifeFromStr,
      accuracyFromDex,
      manaFromInt,
    },
    spirit: {
      used: spiritUsed,
      total: spiritTotal,
      free: spiritFree,
      percent: spiritPercent,
    },
    resources: {
      estimatedLifeBase: 1050 + lifeFromStr + flatLifeFromGear,
      flatLifeFromGear,
      estimatedManaBase: 380 + manaFromInt + flatManaFromGear,
      flatManaFromGear,
      flatEsFromGear,
      lifeRecoveryHighlights: Array.from(lifeRecoveryHighlights).slice(0, 4),
      manaRecoveryHighlights: Array.from(manaRecoveryHighlights).slice(0, 4),
    },
    resistances: {
      fire: Math.min(90, fireRes),
      cold: Math.min(90, coldRes),
      lightning: Math.min(90, lightningRes),
      chaos: Math.min(90, chaosRes),
    },
    offense: {
      damageTypes,
      skillLevelsBonus,
      increasedDamagePct: Math.round(increasedDamagePct),
      speedBonusPct: Math.round(speedBonusPct),
      critBonusPct: Math.round(critBonusPct),
      totalGemsCount: variant.skillSetups.length,
      totalSupportsCount,
      highlights: [
        ...Array.from(offenseHighlights),
        ...gearSummary.byCategory.offense.map((s) => s.text),
      ].slice(0, 6),
    },
    defense: {
      layers:
        defenseLayers.size > 0
          ? Array.from(defenseLayers)
          : ["Cap de 75% Resistências Elementais", "Vida Máxima + Mobilidade"],
      highlights: gearSummary.byCategory.defense
        .map((s) => s.text)
        .slice(0, 6),
    },
    passivesCount: variant.allocatedNodeIds.length,
  };
}
