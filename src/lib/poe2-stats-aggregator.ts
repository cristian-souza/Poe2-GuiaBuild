// Agregador de estatísticas, atributos derivados, efeitos de passivas e análise de Ganhos/Perdas para Path of Exile 2

export type StatCategory = "offense" | "defense" | "utility";
export type StatPolarity = "gain" | "loss" | "mechanic";

export interface AggregatedStat {
  key: string;
  text: string;
  category: StatCategory;
  polarity: StatPolarity;
  count: number;
  numericValue?: number;
}

export interface AttributeBreakdown {
  baseStr: number;
  baseDex: number;
  baseInt: number;
  addedStr: number;
  addedDex: number;
  addedInt: number;
  totalStr: number;
  totalDex: number;
  totalInt: number;
  // Regras oficiais do PoE 2:
  // 1 STR = +2 Vida Máxima | 1 DEX = +5 Taxa de Precisão | 1 INT = +2 Mana Máxima
  lifeFromStr: number;
  addedLifeFromStr: number;
  accuracyFromDex: number;
  addedAccuracyFromDex: number;
  manaFromInt: number;
  addedManaFromInt: number;
}

export interface TreeStatsSummary {
  attributes: AttributeBreakdown;
  allStats: AggregatedStat[];
  gains: AggregatedStat[];
  losses: AggregatedStat[];
  mechanics: AggregatedStat[];
  byCategory: {
    offense: AggregatedStat[];
    defense: AggregatedStat[];
    utility: AggregatedStat[];
  };
}

export interface NodeStatSource {
  id: string;
  isAttributeChoice?: boolean;
  chosenAttr?: "STR" | "DEX" | "INT";
  statsEn: string[];
  statsPt: string[];
}

export interface DeltaPreviewSummary {
  mode: "allocate" | "refund";
  pointDelta: number; // positivo ao alocar, negativo ao remover
  strDelta: number;
  dexDelta: number;
  intDelta: number;
  lifeDelta: number;
  accuracyDelta: number;
  manaDelta: number;
  gains: AggregatedStat[];
  losses: AggregatedStat[];
}

/**
 * Extrai ganhos/perdas exatos de FOR, DES e INT a partir das strings oficiais em inglês
 * (que seguem padrões consistentes do jogo).
 */
export function extractAttributeDeltaFromEnStats(statsEn: string[]): {
  str: number;
  dex: number;
  int: number;
} {
  let str = 0;
  let dex = 0;
  let int = 0;

  for (const raw of statsEn) {
    const line = raw.trim();
    if (!line) continue;

    // Ignora percentuais (% increased Strength) na contagem plana, mantendo apenas valores planos (+X / -X)
    if (/%/.test(line)) continue;

    // +X to all Attributes / -X to all Attributes
    const allMatch = line.match(/^([+-]?\d+)\s+to\s+all\s+Attributes$/i);
    if (allMatch) {
      const val = parseInt(allMatch[1], 10);
      str += val;
      dex += val;
      int += val;
      continue;
    }

    // +X to Strength and Dexterity / Strength and Intelligence / Dexterity and Intelligence
    const dualMatch = line.match(
      /^([+-]?\d+)\s+to\s+(Strength|Dexterity|Intelligence)\s+and\s+(Strength|Dexterity|Intelligence)$/i
    );
    if (dualMatch) {
      const val = parseInt(dualMatch[1], 10);
      const a = dualMatch[2].toLowerCase();
      const b = dualMatch[3].toLowerCase();
      if (a === "strength" || b === "strength") str += val;
      if (a === "dexterity" || b === "dexterity") dex += val;
      if (a === "intelligence" || b === "intelligence") int += val;
      continue;
    }

    // +X to Strength / +X to Dexterity / +X to Intelligence
    const singleMatch = line.match(
      /^([+-]?\d+)\s+to\s+(Strength|Dexterity|Intelligence)$/i
    );
    if (singleMatch) {
      const val = parseInt(singleMatch[1], 10);
      const attr = singleMatch[2].toLowerCase();
      if (attr === "strength") str += val;
      else if (attr === "dexterity") dex += val;
      else if (attr === "intelligence") int += val;
    }
  }

  return { str, dex, int };
}

/**
 * Resolve os stats exibíveis de uma fonte (substituindo o nó genérico de "+5 para qualquer atributo"
 * pelo atributo efetivamente escolhido pelo jogador).
 */
function resolveSourceStats(
  source: NodeStatSource,
  useEn: boolean
): { displayStats: string[]; enStats: string[] } {
  if (source.isAttributeChoice && source.chosenAttr) {
    const en =
      source.chosenAttr === "STR"
        ? "+5 to Strength"
        : source.chosenAttr === "DEX"
          ? "+5 to Dexterity"
          : "+5 to Intelligence";
    const pt =
      source.chosenAttr === "STR"
        ? "+5 de Força"
        : source.chosenAttr === "DEX"
          ? "+5 de Destreza"
          : "+5 de Inteligência";
    return {
      displayStats: [useEn ? en : pt],
      enStats: [en],
    };
  }
  return {
    displayStats: useEn ? source.statsEn : source.statsPt,
    enStats: source.statsEn,
  };
}

/**
 * Classifica um modificador como Ganho, Perda/Penalidade ou Mecânica neutra.
 */
export function classifyPolarity(text: string, numericValue?: number): StatPolarity {
  const lower = text.toLowerCase();

  // Casos claramente negativos (penalidades de Keystones, Notáveis com downside, valores negativos)
  const negativePatterns = [
    /(^|[\s(])-\d+(?:\.\d+)?%?/,
    /\breduzid[oa]s?\b/,
    /\bmenos\b/,
    /\bmenor\b/,
    /\bpenalidade\b/,
    /\bperde[rs]?\b/,
    /\bnão pode\b/,
    /\bnunca\b/,
    /\bse torna 1\b/,
    /\bmais lent[oa]s?\b/,
    /\bcusto.*aumentad[oa]/,
    /\baumentad[oa].*custo/,
    /\bdano recebido.*aumentad[oa]/,
    /\breduced\b/,
    /\bless\b/,
    /\bcannot\b/,
    /\bnever\b/,
    /\bbecomes 1\b/,
    /\bpenalty\b/,
    /\bslower\b/,
    /\bincreased.*cost\b/,
    /\bincreased damage taken\b/,
    /\bdownside\b/,
  ];

  // Exceções onde "reduzido/reduced" ou "menos/less" é um GANHO real no PoE 2!
  const positiveExceptions = [
    /custo.*reduzid[oa]/,
    /reduzid[oa].*custo/,
    /menos.*custo/,
    /dano recebido.*reduzid[oa]/,
    /menos dano recebido/,
    /requisitos.*reduzid[oa]/,
    /redução de requisitos/,
    /tempo de recarga.*reduzid[oa]/,
    /atraso.*reduzid[oa]/,
    /reduced.*cost/,
    /less.*cost/,
    /reduced.*mana cost/,
    /reduced.*requirements/,
    /reduced.*damage taken/,
    /less damage taken/,
    /reduced.*delay/,
    /reduced.*duration of.*on you/,
    /reduced.*effect of.*on you/,
    /reduced.*slow/,
    /penalidade.*reduzid[oa]/,
    /reduced.*penalty/,
  ];

  if (positiveExceptions.some((rx) => rx.test(lower))) {
    return "gain";
  }

  if (typeof numericValue === "number" && numericValue < 0) {
    return "loss";
  }

  if (negativePatterns.some((rx) => rx.test(lower))) {
    return "loss";
  }

  // Se tiver número positivo ou termos de ganho
  const positivePatterns = [
    /\+\d+/,
    /\d+%/,
    /\baumentad[oa]s?\b/,
    /\ba mais\b/,
    /\badiciona[il]s?\b/,
    /\bganha\b/,
    /\brecupera\b/,
    /\bregenera\b/,
    /\bchance de\b/,
    /\bextra\b/,
    /\bincreased\b/,
    /\bmore\b/,
    /\badditional\b/,
    /\bgain\b/,
    /\brecoup\b/,
    /\bregenerate\b/,
    /\bchance to\b/,
  ];

  if (positivePatterns.some((rx) => rx.test(lower))) {
    return "gain";
  }

  return "mechanic";
}

/**
 * Classifica o modificador nas 3 grandes categorias do painel (estilo PoB2 / PoE2).
 */
export function classifyCategory(text: string): StatCategory {
  const lower = text.toLowerCase();

  // Defesa & Recursos
  if (
    /\b(vida|life|mana|escudo de energia|energy shield|armadura|armour|armor|evas[ãa]o|evasion|bloqueio|block|resist[êe]ncia|resistance|esp[íi]rito|spirit|regenera|recarga|recharge|frasco|flask|atordoamento|stun|recoup|recupera|defesa|defen[cs]e|deflex|deflect|sangu[íi]neo|barreira|ward)\b/.test(
      lower
    )
  ) {
    return "defense";
  }

  // Ofensivo
  if (
    /\b(dano|damage|cr[íi]tico|critical|ataque|attack|conjura[çc][ãa]o|cast|m[áa]gic[oa]|spell|proj[ée]t|projectile|área de efeito|area of effect|penetra|penetrat|precis[ãa]o|accuracy|maldi[çc]|curse|sangramento|bleed|veneno|poison|inc[êe]ndio|ignite|choque|shock|congel|freeze|chill|eletrific|electrocute|lacaio|minion|totem|armadilha|trap|mina|mine|f[íi]sic[oa]|physical|fogo|fire|gelo|cold|raio|lightning|caos|chaos|elemental|acerto|hit|golpe|strike|arco|bow|besta|crossbow|cajado|staff|varinha|wand|espada|sword|machado|axe|ma[çc]a|mace|lan[çc]a|spear|adaga|dagger|garra|claw|desarmado|unarmed|quebra de armadura|armour break)\b/.test(
      lower
    )
  ) {
    return "offense";
  }

  return "utility";
}

/**
 * Agrega linhas de modificadores idênticos somando o primeiro valor numérico
 * quando o texto restante for exatamente igual.
 */
export function aggregateStatLines(lines: string[]): AggregatedStat[] {
  const numericGroups = new Map<
    string,
    {
      prefix: string;
      suffix: string;
      hadPlus: boolean;
      hadPercent: boolean;
      sum: number;
      count: number;
    }
  >();
  const textGroups = new Map<string, { text: string; count: number }>();

  // Regex para capturar o primeiro número simples (ex.: "+12%", "8%", "-10", "+15")
  // Evita agrupar linhas com múltiplos números distintos (ex.: "Adiciona 4 a 8 de dano")
  const singleNumRegex = /^([^\d+-]*)([+-]?)(\d+(?:\.\d+)?)(%?)(.*)$/;

  for (const raw of lines) {
    const clean = raw.replace(/\s+/g, " ").trim();
    if (!clean) continue;

    // Se houver mais de um número na frase (ex.: "4 a 8", "3% a cada 10"), mantém como texto exato
    const allNums = clean.match(/\d+(?:\.\d+)?/g);
    const match = allNums && allNums.length === 1 ? clean.match(singleNumRegex) : null;

    if (match) {
      const [, prefix, sign, numStr, percent, suffix] = match;
      const num = parseFloat(numStr) * (sign === "-" ? -1 : 1);
      const templateKey = `${prefix.toLowerCase()}#NUM${percent}#${suffix.toLowerCase()}`;
      const existing = numericGroups.get(templateKey);
      if (existing) {
        existing.sum = Math.round((existing.sum + num) * 100) / 100;
        existing.count += 1;
        if (sign === "+") existing.hadPlus = true;
      } else {
        numericGroups.set(templateKey, {
          prefix,
          suffix,
          hadPlus: sign === "+",
          hadPercent: percent === "%",
          sum: num,
          count: 1,
        });
      }
    } else {
      const key = clean.toLowerCase();
      const existing = textGroups.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        textGroups.set(key, { text: clean, count: 1 });
      }
    }
  }

  const results: AggregatedStat[] = [];

  for (const [key, g] of numericGroups) {
    if (g.sum === 0) continue; // ganho e perda se anularam exatamente
    const formattedSign = g.sum < 0 ? "-" : g.hadPlus ? "+" : "";
    const absVal = Math.abs(g.sum);
    const numDisplay = Number.isInteger(absVal) ? String(absVal) : absVal.toFixed(1);
    const text = `${g.prefix}${formattedSign}${numDisplay}${g.hadPercent ? "%" : ""}${g.suffix}`.trim();
    results.push({
      key,
      text,
      category: classifyCategory(text),
      polarity: classifyPolarity(text, g.sum),
      count: g.count,
      numericValue: g.sum,
    });
  }

  for (const [key, g] of textGroups) {
    results.push({
      key,
      text: g.text,
      category: classifyCategory(g.text),
      polarity: classifyPolarity(g.text),
      count: g.count,
    });
  }

  // Ordena: primeiro maior magnitude / contagem, depois alfabético
  results.sort((a, b) => {
    if (a.polarity !== b.polarity) {
      const order: Record<StatPolarity, number> = { loss: 0, gain: 1, mechanic: 2 };
      return order[a.polarity] - order[b.polarity];
    }
    const valA = Math.abs(a.numericValue ?? 0);
    const valB = Math.abs(b.numericValue ?? 0);
    if (valB !== valA) return valB - valA;
    return a.text.localeCompare(b.text);
  });

  return results;
}

/**
 * Calcula o resumo completo da árvore (atributos, derivados, efeitos agregados, ganhos e perdas).
 */
export function computeTreeStatsSummary(
  sources: NodeStatSource[],
  baseAttrs: { baseStr: number; baseDex: number; baseInt: number },
  useEn: boolean
): TreeStatsSummary {
  let addedStr = 0;
  let addedDex = 0;
  let addedInt = 0;
  const allDisplayLines: string[] = [];

  for (const src of sources) {
    const { displayStats, enStats } = resolveSourceStats(src, useEn);
    const attrDelta = extractAttributeDeltaFromEnStats(enStats);
    addedStr += attrDelta.str;
    addedDex += attrDelta.dex;
    addedInt += attrDelta.int;
    for (const line of displayStats) {
      allDisplayLines.push(line);
    }
  }

  const totalStr = baseAttrs.baseStr + addedStr;
  const totalDex = baseAttrs.baseDex + addedDex;
  const totalInt = baseAttrs.baseInt + addedInt;

  const attributes: AttributeBreakdown = {
    baseStr: baseAttrs.baseStr,
    baseDex: baseAttrs.baseDex,
    baseInt: baseAttrs.baseInt,
    addedStr,
    addedDex,
    addedInt,
    totalStr,
    totalDex,
    totalInt,
    lifeFromStr: totalStr * 2,
    addedLifeFromStr: addedStr * 2,
    accuracyFromDex: totalDex * 5,
    addedAccuracyFromDex: addedDex * 5,
    manaFromInt: totalInt * 2,
    addedManaFromInt: addedInt * 2,
  };

  const allStats = aggregateStatLines(allDisplayLines);
  const gains = allStats.filter((s) => s.polarity === "gain");
  const losses = allStats.filter((s) => s.polarity === "loss");
  const mechanics = allStats.filter((s) => s.polarity === "mechanic");

  return {
    attributes,
    allStats,
    gains,
    losses,
    mechanics,
    byCategory: {
      offense: allStats.filter((s) => s.category === "offense"),
      defense: allStats.filter((s) => s.category === "defense"),
      utility: allStats.filter((s) => s.category === "utility"),
    },
  };
}

/**
 * Calcula a prévia de Ganho e Perda ao passar o mouse em um nó para alocar ou remover.
 */
export function computeDeltaPreview(
  affectedSources: NodeStatSource[],
  mode: "allocate" | "refund",
  useEn: boolean
): DeltaPreviewSummary {
  let str = 0;
  let dex = 0;
  let int = 0;
  const lines: string[] = [];

  for (const src of affectedSources) {
    const { displayStats, enStats } = resolveSourceStats(src, useEn);
    const attrDelta = extractAttributeDeltaFromEnStats(enStats);
    str += attrDelta.str;
    dex += attrDelta.dex;
    int += attrDelta.int;
    for (const line of displayStats) {
      lines.push(line);
    }
  }

  const aggregated = aggregateStatLines(lines);
  const mult = mode === "allocate" ? 1 : -1;

  // Ao alocar: gains do nó são ganhos, losses do nó são perdas.
  // Ao remover (refund): gains do nó viram PERDAS, e losses (penalidades) do nó viram GANHOS (alívio)!
  const gains =
    mode === "allocate"
      ? aggregated.filter((s) => s.polarity === "gain" || s.polarity === "mechanic")
      : aggregated.filter((s) => s.polarity === "loss");
  const losses =
    mode === "allocate"
      ? aggregated.filter((s) => s.polarity === "loss")
      : aggregated.filter((s) => s.polarity === "gain" || s.polarity === "mechanic");

  return {
    mode,
    pointDelta: affectedSources.length * mult,
    strDelta: str * mult,
    dexDelta: dex * mult,
    intDelta: int * mult,
    lifeDelta: str * 2 * mult,
    accuracyDelta: dex * 5 * mult,
    manaDelta: int * 2 * mult,
    gains,
    losses,
  };
}
