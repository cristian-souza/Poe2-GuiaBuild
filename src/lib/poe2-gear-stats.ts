import type { GearSlotRecommendation } from "@/data/sample-builds";

export type GearStatCategory = "offense" | "defense" | "utility";
export type GearStatPolarity = "gain" | "loss";

export interface GearAggregatedStat {
  key: string;
  text: string;
  category: GearStatCategory;
  polarity: GearStatPolarity;
  count: number;
  numericValue?: number;
}

export interface GearStatsSummary {
  str: number;
  dex: number;
  int: number;
  lifeFromStr: number;
  accuracyFromDex: number;
  manaFromInt: number;
  allStats: GearAggregatedStat[];
  gains: GearAggregatedStat[];
  losses: GearAggregatedStat[];
  byCategory: {
    offense: GearAggregatedStat[];
    defense: GearAggregatedStat[];
    utility: GearAggregatedStat[];
  };
  uniques: string[];
  runes: string[];
}

function parseRangeOrNumber(raw: string): number {
  const clean = raw.replace(/\./g, "").replace(",", ".");
  const rangeMatch = clean.match(/(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/);
  if (rangeMatch) {
    const a = parseFloat(rangeMatch[1]);
    const b = parseFloat(rangeMatch[2]);
    return Math.round((a + b) / 2);
  }
  const numMatch = clean.match(/([+-]?\d+(?:\.\d+)?)/);
  return numMatch ? parseFloat(numMatch[1]) : 0;
}

function extractAttributesFromLine(line: string): {
  str: number;
  dex: number;
  int: number;
} {
  let str = 0;
  let dex = 0;
  let int = 0;

  if (/%/.test(line)) return { str, dex, int };

  const normalized = line.trim();
  const lower = normalized.toLowerCase();

  // +X a todos os Atributos / +X to all Attributes
  if (
    lower.includes("todos os atributos") ||
    lower.includes("all attributes")
  ) {
    const val = parseRangeOrNumber(normalized);
    return { str: val, dex: val, int: val };
  }

  const val = parseRangeOrNumber(normalized);
  if (!val) return { str, dex, int };

  const hasStr = /\b(força|forca|strength)\b/i.test(normalized);
  const hasDex = /\b(destreza|dexterity)\b/i.test(normalized);
  const hasInt = /\b(inteligência|inteligencia|intelligence)\b/i.test(
    normalized
  );

  if (hasStr) str += val;
  if (hasDex) dex += val;
  if (hasInt) int += val;

  return { str, dex, int };
}

function classifyStatCategory(line: string): GearStatCategory {
  const lower = line.toLowerCase();

  if (
    /vida|life|escudo de energia|energy shield|armadura|armour|evasão|evasion|resistência|resistance|caos|chaos|bloqueio|block|guarda|guard|atordoamento|stun|congelad|frozen|resfriado|chilled/.test(
      lower
    )
  ) {
    return "defense";
  }

  if (
    /dano|damage|crítico|critical|velocidade de ataque|attack speed|velocidade de conjuração|cast speed|nível de|level of|feitiç|spell|ataque|attack|precisão|accuracy|queimadura|ignite|veneno|poison|sangramento|bleed/.test(
      lower
    )
  ) {
    return "offense";
  }

  return "utility";
}

function classifyStatPolarity(line: string): GearStatPolarity {
  const lower = line.toLowerCase();
  if (
    /^-\d/.test(lower.trim()) ||
    /redução|reduced|ignora o escudo|bypasses energy shield|recebe \d+ de dano|take \d+ .* damage|menos /.test(
      lower
    )
  ) {
    // Redução de cargas usadas ou dano recebido são ganhos, não perdas
    if (
      /cargas usadas|charges used|dano extra recebido|damage taken|potência de lentidão/.test(
        lower
      )
    ) {
      return "gain";
    }
    return "loss";
  }
  return "gain";
}

/**
 * Normaliza uma linha numérica para permitir agregação (ex: "+160 de Mana Máxima" + "+185 de Mana Máxima" -> "+345 de Mana Máxima")
 */
function buildTemplateAndValue(line: string): {
  key: string;
  template: string;
  value: number | null;
  hasPlus: boolean;
  isPercent: boolean;
} {
  const trimmed = line.trim();
  const match = trimmed.match(
    /^([+-]?)\(?(\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?)\)?(%?)(.*)$/
  );
  if (!match) {
    return {
      key: trimmed.toLowerCase(),
      template: trimmed,
      value: null,
      hasPlus: false,
      isPercent: false,
    };
  }

  const sign = match[1];
  const rawNum = match[2];
  const pct = match[3];
  const rest = match[4].trim();

  // Ignora linhas como "1.050" com ponto de milhar se não for decimal pequeno
  const parsed = parseRangeOrNumber(`${sign}${rawNum}`);
  const key = `${sign === "-" ? "-" : "+"}${pct}|${rest.toLowerCase()}`;

  return {
    key,
    template: rest,
    value: parsed,
    hasPlus: sign === "+",
    isPercent: pct === "%",
  };
}

export function aggregateGearStats(
  items: GearSlotRecommendation[]
): GearStatsSummary {
  let str = 0;
  let dex = 0;
  let int = 0;

  const uniques: string[] = [];
  const runes: string[] = [];

  const buckets = new Map<
    string,
    {
      template: string;
      totalValue: number | null;
      hasPlus: boolean;
      isPercent: boolean;
      count: number;
      category: GearStatCategory;
      polarity: GearStatPolarity;
      rawSample: string;
    }
  >();

  for (const item of items) {
    if (!item.itemNamePt.trim() && !item.itemNameEn.trim()) continue;

    if (item.rarity === "unique") {
      uniques.push(
        item.itemNamePt
          ? `${item.itemNamePt}${item.itemNameEn && item.itemNameEn !== item.itemNamePt ? ` (${item.itemNameEn})` : ""}`
          : item.itemNameEn
      );
    }

    const lines: string[] = [
      ...(item.implicitsPt ?? []),
      ...(item.explicitsPt ?? []),
    ];

    if (item.runePt?.trim()) {
      runes.push(item.runePt.trim());
      lines.push(item.runePt.trim());
    }

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      const delta = extractAttributesFromLine(line);
      str += delta.str;
      dex += delta.dex;
      int += delta.int;

      const parsed = buildTemplateAndValue(line);
      const existing = buckets.get(parsed.key);
      if (existing) {
        existing.count += 1;
        if (existing.totalValue !== null && parsed.value !== null) {
          existing.totalValue = Number(
            (existing.totalValue + parsed.value).toFixed(2)
          );
        }
      } else {
        buckets.set(parsed.key, {
          template: parsed.template,
          totalValue: parsed.value,
          hasPlus: parsed.hasPlus,
          isPercent: parsed.isPercent,
          count: 1,
          category: classifyStatCategory(line),
          polarity: classifyStatPolarity(line),
          rawSample: line,
        });
      }
    }
  }

  const allStats: GearAggregatedStat[] = [];
  for (const [key, b] of buckets.entries()) {
    let text = b.rawSample;
    if (b.totalValue !== null && b.count > 1) {
      const prefix = b.hasPlus && b.totalValue > 0 ? "+" : "";
      const suffix = b.isPercent ? "%" : "";
      text = `${prefix}${b.totalValue.toLocaleString("pt-BR")}${suffix} ${b.template}`;
    }
    allStats.push({
      key,
      text,
      category: b.category,
      polarity: b.polarity,
      count: b.count,
      numericValue: b.totalValue ?? undefined,
    });
  }

  // Ordena priorizando modificadores repetidos / numéricos maiores
  allStats.sort((a, b) => b.count - a.count || (b.numericValue ?? 0) - (a.numericValue ?? 0));

  return {
    str,
    dex,
    int,
    lifeFromStr: str * 2,
    accuracyFromDex: dex * 5,
    manaFromInt: int * 2,
    allStats,
    gains: allStats.filter((s) => s.polarity === "gain"),
    losses: allStats.filter((s) => s.polarity === "loss"),
    byCategory: {
      offense: allStats.filter((s) => s.category === "offense"),
      defense: allStats.filter((s) => s.category === "defense"),
      utility: allStats.filter((s) => s.category === "utility"),
    },
    uniques,
    runes,
  };
}
