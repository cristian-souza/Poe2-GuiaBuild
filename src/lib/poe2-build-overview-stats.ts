import type { GearSlotRecommendation } from "@/data/sample-builds";
import type { ActStageId } from "@/data/poe2-acts-guide";
import type { ParsedSkillGroupItem } from "@/lib/poe2-build-export";
import { aggregateGearStats, type GearStatsSummary } from "@/lib/poe2-gear-stats";
import type { TreeStatsSummary } from "@/lib/poe2-stats-aggregator";
import type {
  GemCatalogEntry,
  SkillIntegrityReport,
} from "@/lib/poe2-skills-integrity";
import { lookupGemInCatalog } from "@/lib/poe2-skills-integrity";

export interface PassiveTreeLiveSnapshot {
  classId: string;
  ascendancyId: string;
  ascendancyNamePt: string;
  mainPoints: number;
  ascPoints: number;
  rimCount: number;
  keystones: string[];
  notables: string[];
  str: number;
  dex: number;
  int: number;
  statsSummary: TreeStatsSummary;
}

export interface SpiritSourceItem {
  id: string;
  label: string;
  sublabel?: string;
  kind: "campaign" | "gear" | "tree" | "skill";
  amount: number; // positivo = concede Espírito, negativo = reserva Espírito
}

export interface EquipmentImpactEntry {
  slotId: string;
  slotLabelPt: string;
  itemNamePt: string;
  itemNameEn: string;
  rarity: GearSlotRecommendation["rarity"];
  spirit: number;
  life: number;
  mana: number;
  energyShield: number;
  armour: number;
  evasion: number;
  str: number;
  dex: number;
  int: number;
  fireRes: number;
  coldRes: number;
  lightningRes: number;
  chaosRes: number;
  movementSpeedPct: number;
  highlights: string[];
}

export interface SkillImpactEntry {
  groupId: string;
  activeNamePt: string;
  activeNameEn: string;
  attribute: "STR" | "DEX" | "INT" | "SPIRIT";
  supportsCount: number;
  supportNamesPt: string[];
  spiritReserved: number;
  tags: string[];
  isPersistent: boolean;
}

export interface GlobalIntegrityCheck {
  id: string;
  severity: "ok" | "warning" | "error";
  section: "tree" | "skills" | "gear";
  titlePt: string;
  detailPt: string;
}

export interface GlobalBuildOverviewStats {
  // Atributos totais sincronizados (Base + Árvore + Equipamentos)
  attributes: {
    baseStr: number;
    baseDex: number;
    baseInt: number;
    treeStr: number;
    treeDex: number;
    treeInt: number;
    gearStr: number;
    gearDex: number;
    gearInt: number;
    totalStr: number;
    totalDex: number;
    totalInt: number;
    lifeFromStr: number;
    accuracyFromDex: number;
    manaFromInt: number;
  };

  // Espírito sincronizado em tempo real (Campanha + Equipamentos + Árvore - Habilidades)
  spirit: {
    campaignBase: number;
    fromGear: number;
    fromTree: number;
    totalAvailable: number;
    totalReserved: number;
    freeSpirit: number;
    utilizationPct: number;
    status: "ok" | "tight" | "deficit";
    sources: SpiritSourceItem[];
    consumers: SpiritSourceItem[];
  };

  // Recursos e Defesas consolidadas
  defenses: {
    estimatedLife: number;
    lifeFlatGear: number;
    lifeFlatTree: number;
    lifeIncreasedPct: number;
    estimatedMana: number;
    manaFlatGear: number;
    manaFlatTree: number;
    manaIncreasedPct: number;
    energyShieldFlat: number;
    energyShieldIncreasedPct: number;
    armourFlat: number;
    armourIncreasedPct: number;
    evasionFlat: number;
    evasionIncreasedPct: number;
    fireRes: number;
    coldRes: number;
    lightningRes: number;
    chaosRes: number;
    resCap: number;
  };

  // Ofensiva & Utilidade consolidadas
  offense: {
    damageIncreasedPct: number;
    spellDamagePct: number;
    attackDamagePct: number;
    minionDamagePct: number;
    critChancePct: number;
    critBonusPct: number;
    attackSpeedPct: number;
    castSpeedPct: number;
    movementSpeedPct: number;
    skillLevelBonus: number;
  };

  // Impacto individual de cada equipamento e habilidade
  equipmentImpacts: EquipmentImpactEntry[];
  skillImpacts: SkillImpactEntry[];

  // Estatísticas agregadas combinadas (Árvore + Equipamentos)
  gearSummary: GearStatsSummary;
  combinedEffects: Array<{
    key: string;
    text: string;
    category: "offense" | "defense" | "utility";
    polarity: "gain" | "loss" | "mechanic";
    source: "tree" | "gear" | "both";
  }>;

  // Diagnóstico de integridade global cruzando as 3 ferramentas
  integrityChecks: GlobalIntegrityCheck[];
  equippedCount: number;
  totalGearSlots: number;
}

/**
 * Espírito base estimado obtido na campanha por Ato no Path of Exile 2:
 * Ato 1 (Rei nas Brumas): +30 | Ato 3 (Ignagduk): +30 | Ato 6 / Endgame (Campanha completa): 100.
 */
export function getCampaignBaseSpiritForAct(act: ActStageId): number {
  switch (act) {
    case "act1":
      return 30;
    case "act2":
      return 30;
    case "act3":
      return 60;
    case "act4":
      return 60;
    case "act5":
      return 60;
    case "act6":
    case "endgame":
    default:
      return 100;
  }
}

function parseFirstSignedNumber(raw: string): number {
  const clean = raw.replace(/\./g, "").replace(",", ".");
  const rangeMatch = clean.match(/([+-]?\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/);
  if (rangeMatch) {
    const a = parseFloat(rangeMatch[1]);
    const b = parseFloat(rangeMatch[2]);
    return Math.round((a + b) / 2);
  }
  const m = clean.match(/([+-]?\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : 0;
}

interface ExtractedNumericMetrics {
  spiritFlat: number;
  lifeFlat: number;
  lifePct: number;
  manaFlat: number;
  manaPct: number;
  esFlat: number;
  esPct: number;
  armourFlat: number;
  armourPct: number;
  evasionFlat: number;
  evasionPct: number;
  fireRes: number;
  coldRes: number;
  lightningRes: number;
  chaosRes: number;
  damagePct: number;
  spellDamagePct: number;
  attackDamagePct: number;
  minionDamagePct: number;
  critChancePct: number;
  critBonusPct: number;
  attackSpeedPct: number;
  castSpeedPct: number;
  movementSpeedPct: number;
  skillLevelBonus: number;
  str: number;
  dex: number;
  int: number;
}

function createEmptyMetrics(): ExtractedNumericMetrics {
  return {
    spiritFlat: 0,
    lifeFlat: 0,
    lifePct: 0,
    manaFlat: 0,
    manaPct: 0,
    esFlat: 0,
    esPct: 0,
    armourFlat: 0,
    armourPct: 0,
    evasionFlat: 0,
    evasionPct: 0,
    fireRes: 0,
    coldRes: 0,
    lightningRes: 0,
    chaosRes: 0,
    damagePct: 0,
    spellDamagePct: 0,
    attackDamagePct: 0,
    minionDamagePct: 0,
    critChancePct: 0,
    critBonusPct: 0,
    attackSpeedPct: 0,
    castSpeedPct: 0,
    movementSpeedPct: 0,
    skillLevelBonus: 0,
    str: 0,
    dex: 0,
    int: 0,
  };
}

function accumulateStatLine(metrics: ExtractedNumericMetrics, rawLine: string) {
  const line = rawLine.trim();
  if (!line) return;
  const lower = line.toLowerCase();
  const val = parseFirstSignedNumber(line);
  if (!val) return;
  const isPct = /%/.test(line);

  // Propriedades diretas vindas do PoB2 (EN ou PT-BR)
  const propSpirit = /^(?:spirit|esp[ií]rito):\s*(\d+)/i.exec(line);
  if (propSpirit) {
    metrics.spiritFlat += Number(propSpirit[1]);
    return;
  }
  const propArmour = /^(?:armour|armadura):\s*(\d+)/i.exec(line);
  if (propArmour) {
    metrics.armourFlat += Number(propArmour[1]);
    return;
  }
  const propEvasion = /^(?:evasion(?:\s+rating)?|evas[ãa]o):\s*(\d+)/i.exec(line);
  if (propEvasion) {
    metrics.evasionFlat += Number(propEvasion[1]);
    return;
  }
  const propEs = /^(?:energy shield|escudo de energia):\s*(\d+)/i.exec(line);
  if (propEs) {
    metrics.esFlat += Number(propEs[1]);
    return;
  }

  // Espírito plano (+X to Spirit / +X de Espírito / +X to maximum Spirit)
  if (
    !isPct &&
    /\b(spirit|esp[ií]rito)\b/i.test(lower) &&
    !/reservation|reserva|cost|custo|efficiency|efici[êe]ncia/i.test(lower)
  ) {
    metrics.spiritFlat += val;
    return;
  }

  // Atributos planos
  if (!isPct) {
    if (/all attributes|todos os atributos/i.test(lower)) {
      metrics.str += val;
      metrics.dex += val;
      metrics.int += val;
      return;
    }
    let matchedAttr = false;
    if (/\b(strength|for[çc]a)\b/i.test(lower)) {
      metrics.str += val;
      matchedAttr = true;
    }
    if (/\b(dexterity|destreza)\b/i.test(lower)) {
      metrics.dex += val;
      matchedAttr = true;
    }
    if (/\b(intelligence|intelig[êe]ncia)\b/i.test(lower)) {
      metrics.int += val;
      matchedAttr = true;
    }
    if (matchedAttr) return;
  }

  // Resistências
  if (/all elemental resistances|todas as resist[êe]ncias elementais/i.test(lower)) {
    metrics.fireRes += val;
    metrics.coldRes += val;
    metrics.lightningRes += val;
    return;
  }
  if (/fire resistance|resist[êe]ncia a fogo/i.test(lower) && !/maximum|m[áa]xima/i.test(lower)) {
    metrics.fireRes += val;
    return;
  }
  if (/cold resistance|resist[êe]ncia a gelo/i.test(lower) && !/maximum|m[áa]xima/i.test(lower)) {
    metrics.coldRes += val;
    return;
  }
  if (/lightning resistance|resist[êe]ncia a raio/i.test(lower) && !/maximum|m[áa]xima/i.test(lower)) {
    metrics.lightningRes += val;
    return;
  }
  if (/chaos resistance|resist[êe]ncia a caos/i.test(lower) && !/maximum|m[áa]xima/i.test(lower)) {
    metrics.chaosRes += val;
    return;
  }

  // Vida & Mana
  if (/maximum life|vida m[áa]xima/i.test(lower)) {
    if (isPct) metrics.lifePct += val;
    else metrics.lifeFlat += val;
    return;
  }
  if (/maximum mana|mana m[áa]xima/i.test(lower)) {
    if (isPct) metrics.manaPct += val;
    else metrics.manaFlat += val;
    return;
  }

  // Defesas
  if (/energy shield|escudo de energia/i.test(lower) && !/recharge|recarga|delay|atraso/i.test(lower)) {
    if (isPct) metrics.esPct += val;
    else metrics.esFlat += val;
    return;
  }
  if (/\b(armour|armadura)\b/i.test(lower) && !/break|quebra/i.test(lower)) {
    if (isPct) metrics.armourPct += val;
    else metrics.armourFlat += val;
    return;
  }
  if (/\b(evasion|evas[ãa]o)\b/i.test(lower)) {
    if (isPct) metrics.evasionPct += val;
    else metrics.evasionFlat += val;
    return;
  }

  // Velocidade de movimento
  if (/movement speed|velocidade de movimento/i.test(lower)) {
    metrics.movementSpeedPct += val;
    return;
  }

  // Nível de habilidades
  if (/level of all|n[íi]vel de todas|n[íi]vel de habilidades/i.test(lower)) {
    metrics.skillLevelBonus += val;
    return;
  }

  // Crítico
  if (/critical (hit|strike) chance|chance de (acerto )?cr[íi]tico/i.test(lower)) {
    metrics.critChancePct += val;
    return;
  }
  if (/critical damage bonus|dano cr[íi]tico|multiplicador cr[íi]tico/i.test(lower)) {
    metrics.critBonusPct += val;
    return;
  }

  // Velocidade de ataque / conjuração
  if (/attack speed|velocidade de ataque/i.test(lower)) {
    metrics.attackSpeedPct += val;
  }
  if (/cast speed|velocidade de conjura[çc][ãa]o/i.test(lower)) {
    metrics.castSpeedPct += val;
  }

  // Dano %
  if (isPct && /(damage|dano)/i.test(lower) && !/taken|recebido|mana/i.test(lower)) {
    if (/minion|lacaio/i.test(lower)) {
      metrics.minionDamagePct += val;
    } else if (/spell|feiti[çc]/i.test(lower)) {
      metrics.spellDamagePct += val;
    } else if (/attack|ataque/i.test(lower)) {
      metrics.attackDamagePct += val;
    } else {
      metrics.damagePct += val;
    }
  }
}

function inferItemBaseSpiritFallback(item: GearSlotRecommendation): number {
  // Cetros (Sceptres) no PoE 2 concedem 100 de Espírito base inato mesmo quando o JSON não lista "Spirit: 100"
  const base = `${item.baseTypeEn ?? ""} ${item.itemNameEn ?? ""} ${item.itemNamePt ?? ""}`.toLowerCase();
  if (/\b(sceptre|cetro)\b/i.test(base)) {
    return 100;
  }
  return 0;
}

function extractLocalSpiritIncreasedPct(lines: string[]): number {
  let pct = 0;
  for (const raw of lines) {
    const line = raw.trim();
    const mEn = /(\d+(?:\.\d+)?)%\s+increased\s+Spirit\b/i.exec(line);
    if (mEn) {
      pct += parseFloat(mEn[1]);
      continue;
    }
    const mPt = /esp[ií]rito\s+aumentado\s+em\s+(\d+(?:\.\d+)?)%/i.exec(line);
    if (mPt) {
      pct += parseFloat(mPt[1]);
    }
  }
  return pct;
}

export function extractGearSpiritSummary(
  itemsBySlot: Partial<Record<string, GearSlotRecommendation>>
): { totalFromGear: number; sources: SpiritSourceItem[] } {
  let totalFromGear = 0;
  const sources: SpiritSourceItem[] = [];

  for (const [slotId, item] of Object.entries(itemsBySlot)) {
    if (!item || (!item.itemNamePt.trim() && !item.itemNameEn.trim())) continue;
    // Ignora Weapon Set II no cálculo ativo principal para não duplicar Cetros
    if (slotId === "weapon2" || slotId === "offhand2") continue;

    const m = createEmptyMetrics();
    const lines = [
      ...(item.implicitsPt ?? []),
      ...(item.explicitsPt ?? []),
      ...(item.runePt?.trim() ? [item.runePt.trim()] : []),
    ];
    for (const l of lines) accumulateStatLine(m, l);

    let itemSpirit = m.spiritFlat;
    // Se é um Cetro e nenhuma linha explicitou "Spirit: 100", adiciona os 100 de Espírito inato do Cetro
    // e aplica o modificador local "% increased Spirit" (ex.: 100 * 1.24 = 124 Espírito)
    const hasExplicitBaseSpirit = lines.some((l) =>
      /^(?:spirit|esp[ií]rito):\s*\d+/i.test(l.trim())
    );
    if (!hasExplicitBaseSpirit) {
      const baseSpirit = inferItemBaseSpiritFallback(item);
      if (baseSpirit > 0) {
        const localPct = extractLocalSpiritIncreasedPct(lines);
        itemSpirit += Math.floor(baseSpirit * (1 + localPct / 100));
      }
    }

    if (itemSpirit > 0) {
      totalFromGear += itemSpirit;
      sources.push({
        id: `gear:${slotId}`,
        label: item.itemNamePt || item.itemNameEn,
        sublabel: item.slotLabelPt,
        kind: "gear",
        amount: itemSpirit,
      });
    }
  }

  return { totalFromGear, sources };
}

export function computeGlobalBuildOverviewStats(params: {
  activeAct: ActStageId;
  itemsBySlot: Partial<Record<string, GearSlotRecommendation>>;
  skillGroups: ParsedSkillGroupItem[];
  treeSnapshot: PassiveTreeLiveSnapshot | null;
  gemCatalogMap?: Map<string, GemCatalogEntry>;
  skillIntegrity?: SkillIntegrityReport | null;
}): GlobalBuildOverviewStats {
  const {
    activeAct,
    itemsBySlot,
    skillGroups,
    treeSnapshot,
    gemCatalogMap,
    skillIntegrity,
  } = params;

  // 1. Equipamentos ativos (Set I + slots principais)
  const activeItems = Object.entries(itemsBySlot)
    .filter(([slotId, item]) => {
      if (!item) return false;
      if (slotId === "weapon2" || slotId === "offhand2") return false;
      return Boolean(item.itemNamePt.trim() || item.itemNameEn.trim());
    })
    .map(([slotId, item]) => ({ slotId, item: item as GearSlotRecommendation }));

  const gearSummary = aggregateGearStats(activeItems.map((e) => e.item));

  const gearTotalMetrics = createEmptyMetrics();
  const equipmentImpacts: EquipmentImpactEntry[] = [];
  const spiritSources: SpiritSourceItem[] = [];

  const campaignBaseSpirit = getCampaignBaseSpiritForAct(activeAct);
  spiritSources.push({
    id: "campaign-base",
    label: `Campanha (${activeAct === "endgame" ? "Completa" : activeAct.toUpperCase()})`,
    sublabel: "Espírito base de chefes de campanha",
    kind: "campaign",
    amount: campaignBaseSpirit,
  });

  let spiritFromGear = 0;

  for (const { slotId, item } of activeItems) {
    const m = createEmptyMetrics();
    const lines = [
      ...(item.implicitsPt ?? []),
      ...(item.explicitsPt ?? []),
      ...(item.runePt?.trim() ? [item.runePt.trim()] : []),
    ];
    for (const l of lines) {
      accumulateStatLine(m, l);
    }

    const hasExplicitBaseSpirit = lines.some((l) =>
      /^(?:spirit|esp[ií]rito):\s*\d+/i.test(l.trim())
    );
    if (!hasExplicitBaseSpirit) {
      const baseSpirit = inferItemBaseSpiritFallback(item);
      if (baseSpirit > 0) {
        const localPct = extractLocalSpiritIncreasedPct(lines);
        m.spiritFlat += Math.floor(baseSpirit * (1 + localPct / 100));
      }
    }

    // Acumula no total dos equipamentos
    (Object.keys(gearTotalMetrics) as Array<keyof ExtractedNumericMetrics>).forEach(
      (k) => {
        gearTotalMetrics[k] += m[k];
      }
    );

    if (m.spiritFlat > 0) {
      spiritFromGear += m.spiritFlat;
      spiritSources.push({
        id: `gear:${slotId}`,
        label: item.itemNamePt || item.itemNameEn,
        sublabel: item.slotLabelPt,
        kind: "gear",
        amount: m.spiritFlat,
      });
    }

    const highlights: string[] = [];
    if (m.spiritFlat > 0) highlights.push(`+${m.spiritFlat} Espírito`);
    if (m.lifeFlat > 0) highlights.push(`+${m.lifeFlat} Vida`);
    if (m.manaFlat > 0) highlights.push(`+${m.manaFlat} Mana`);
    if (m.esFlat > 0) highlights.push(`+${m.esFlat} ES`);
    if (m.armourFlat > 0) highlights.push(`+${m.armourFlat} Armadura`);
    if (m.evasionFlat > 0) highlights.push(`+${m.evasionFlat} Evasão`);
    if (m.fireRes > 0) highlights.push(`+${m.fireRes}% Fogo`);
    if (m.coldRes > 0) highlights.push(`+${m.coldRes}% Gelo`);
    if (m.lightningRes > 0) highlights.push(`+${m.lightningRes}% Raio`);
    if (m.chaosRes > 0) highlights.push(`+${m.chaosRes}% Caos`);
    if (m.movementSpeedPct > 0) highlights.push(`+${m.movementSpeedPct}% Vel. Mov.`);
    if (m.str > 0) highlights.push(`+${m.str} FOR`);
    if (m.dex > 0) highlights.push(`+${m.dex} DES`);
    if (m.int > 0) highlights.push(`+${m.int} INT`);

    equipmentImpacts.push({
      slotId,
      slotLabelPt: item.slotLabelPt,
      itemNamePt: item.itemNamePt || item.itemNameEn,
      itemNameEn: item.itemNameEn || item.baseTypeEn || "",
      rarity: item.rarity,
      spirit: m.spiritFlat,
      life: m.lifeFlat,
      mana: m.manaFlat,
      energyShield: m.esFlat,
      armour: m.armourFlat,
      evasion: m.evasionFlat,
      str: m.str,
      dex: m.dex,
      int: m.int,
      fireRes: m.fireRes,
      coldRes: m.coldRes,
      lightningRes: m.lightningRes,
      chaosRes: m.chaosRes,
      movementSpeedPct: m.movementSpeedPct,
      highlights,
    });
  }

  // 2. Estatísticas da Árvore Passiva + Bônus de Campanha
  const treeMetrics = createEmptyMetrics();
  if (treeSnapshot?.statsSummary?.allStats) {
    for (const st of treeSnapshot.statsSummary.allStats) {
      accumulateStatLine(treeMetrics, st.text);
    }
  }

  const spiritFromTree = Math.max(0, Math.round(treeMetrics.spiritFlat));
  if (spiritFromTree > 0) {
    spiritSources.push({
      id: "tree-spirit",
      label: "Árvore Passiva & Bônus",
      sublabel: `${treeSnapshot?.mainPoints ?? 0} pontos alocados`,
      kind: "tree",
      amount: spiritFromTree,
    });
  }

  // 3. Habilidades & Reserva de Espírito
  const skillImpacts: SkillImpactEntry[] = [];
  const spiritConsumers: SpiritSourceItem[] = [];
  let totalSpiritReserved = 0;

  for (const g of skillGroups) {
    const entry = gemCatalogMap
      ? lookupGemInCatalog(gemCatalogMap, g.activeNameEn || g.activeNamePt || g.activeId)
      : undefined;
    const spiritCost =
      entry?.spiritCost && entry.spiritCost > 0
        ? entry.spiritCost
        : entry?.attribute === "SPIRIT" ||
            entry?.tags?.some((t) => /persistent|aura|spirit/i.test(t))
          ? 30
          : 0;

    if (spiritCost > 0) {
      totalSpiritReserved += spiritCost;
      spiritConsumers.push({
        id: `skill:${g.id}`,
        label: g.activeNamePt || g.activeNameEn,
        sublabel: `${g.supports.length} suporte(s)`,
        kind: "skill",
        amount: -spiritCost,
      });
    }

    skillImpacts.push({
      groupId: g.id,
      activeNamePt: g.activeNamePt || g.activeNameEn,
      activeNameEn: g.activeNameEn,
      attribute: entry?.attribute ?? "INT",
      supportsCount: g.supports.length,
      supportNamesPt: g.supports.map((s) => s.namePt || s.nameEn),
      spiritReserved: spiritCost,
      tags: entry?.tags ?? [],
      isPersistent: spiritCost > 0,
    });
  }

  if (
    totalSpiritReserved === 0 &&
    skillIntegrity &&
    skillIntegrity.estimatedSpiritCost > 0
  ) {
    totalSpiritReserved = skillIntegrity.estimatedSpiritCost;
  }

  const totalSpiritAvailable =
    campaignBaseSpirit + spiritFromGear + spiritFromTree;
  const freeSpirit = totalSpiritAvailable - totalSpiritReserved;
  const utilizationPct =
    totalSpiritAvailable > 0
      ? Math.min(100, Math.round((totalSpiritReserved / totalSpiritAvailable) * 100))
      : totalSpiritReserved > 0
        ? 100
        : 0;
  const spiritStatus: "ok" | "tight" | "deficit" =
    freeSpirit < 0 ? "deficit" : freeSpirit <= 15 && totalSpiritReserved > 0 ? "tight" : "ok";

  // 4. Atributos combinados (Base da Classe + Árvore + Equipamentos)
  const baseStr = treeSnapshot?.statsSummary.attributes.baseStr ?? 7;
  const baseDex = treeSnapshot?.statsSummary.attributes.baseDex ?? 7;
  const baseInt = treeSnapshot?.statsSummary.attributes.baseInt ?? 7;
  const treeStr = treeSnapshot?.statsSummary.attributes.addedStr ?? 0;
  const treeDex = treeSnapshot?.statsSummary.attributes.addedDex ?? 0;
  const treeInt = treeSnapshot?.statsSummary.attributes.addedInt ?? 0;
  const gearStr = gearSummary.str;
  const gearDex = gearSummary.dex;
  const gearInt = gearSummary.int;

  const totalStr = baseStr + treeStr + gearStr;
  const totalDex = baseDex + treeDex + gearDex;
  const totalInt = baseInt + treeInt + gearInt;

  const lifeFromStr = totalStr * 2;
  const accuracyFromDex = totalDex * 5;
  const manaFromInt = totalInt * 2;

  // Estimativa de Vida e Mana (Base PoE 2 inicial + atributos + flat + %)
  const rawLifeBase = 28 + lifeFromStr + gearTotalMetrics.lifeFlat + treeMetrics.lifeFlat;
  const lifeIncreasedPct = gearTotalMetrics.lifePct + treeMetrics.lifePct;
  const estimatedLife = Math.round(rawLifeBase * (1 + lifeIncreasedPct / 100));

  const rawManaBase = 34 + manaFromInt + gearTotalMetrics.manaFlat + treeMetrics.manaFlat;
  const manaIncreasedPct = gearTotalMetrics.manaPct + treeMetrics.manaPct;
  const estimatedMana = Math.round(rawManaBase * (1 + manaIncreasedPct / 100));

  // 5. Efeitos combinados (Árvore + Equipamentos)
  const combinedMap = new Map<
    string,
    {
      key: string;
      text: string;
      category: "offense" | "defense" | "utility";
      polarity: "gain" | "loss" | "mechanic";
      source: "tree" | "gear" | "both";
    }
  >();

  for (const st of treeSnapshot?.statsSummary.allStats ?? []) {
    combinedMap.set(`tree|${st.key}`, {
      key: `tree|${st.key}`,
      text: st.text,
      category: st.category,
      polarity: st.polarity,
      source: "tree",
    });
  }
  for (const st of gearSummary.allStats) {
    const existingTree = combinedMap.get(`tree|${st.key}`);
    if (existingTree) {
      existingTree.source = "both";
    } else {
      combinedMap.set(`gear|${st.key}`, {
        key: `gear|${st.key}`,
        text: st.text,
        category: st.category,
        polarity: st.polarity,
        source: "gear",
      });
    }
  }

  // 6. Checagens de Integridade Global cruzando Árvore + Gemas + Equipamentos
  const integrityChecks: GlobalIntegrityCheck[] = [];

  if (freeSpirit < 0) {
    integrityChecks.push({
      id: "spirit-deficit",
      severity: "error",
      section: "gear",
      titlePt: `Faltam ${Math.abs(freeSpirit)} de Espírito para suas habilidades`,
      detailPt: `Suas gemas reservam ${totalSpiritReserved} de Espírito, mas você tem ${totalSpiritAvailable} disponível (${campaignBaseSpirit} campanha + ${spiritFromGear} equipamentos + ${spiritFromTree} árvore). Equipe um Cetro, Armadura ou Amuleto com Espírito ou reduza reservas.`,
    });
  } else if (totalSpiritReserved > 0) {
    integrityChecks.push({
      id: "spirit-ok",
      severity: "ok",
      section: "skills",
      titlePt: `Espírito suprido (${totalSpiritReserved}/${totalSpiritAvailable} • ${freeSpirit} livre)`,
      detailPt:
        spiritFromGear > 0
          ? `Seus equipamentos fornecem +${spiritFromGear} de Espírito, suprindo perfeitamente as habilidades persistentes da build.`
          : `Espírito da campanha/árvore (${totalSpiritAvailable}) supre todas as habilidades persistentes.`,
    });
  }

  if (skillIntegrity && skillIntegrity.errorCount > 0) {
    integrityChecks.push({
      id: "skills-errors",
      severity: "error",
      section: "skills",
      titlePt: `${skillIntegrity.errorCount} erro(s) de integridade em Gemas & Habilidades`,
      detailPt: `Revise os alertas na aba Gemas & Habilidades (suportes duplicados ou gemas em espaço incorreto).`,
    });
  } else if (skillGroups.length === 0) {
    integrityChecks.push({
      id: "skills-empty",
      severity: "warning",
      section: "skills",
      titlePt: "Nenhuma habilidade configurada ainda",
      detailPt: "Adicione suas gemas ativas e suportes na aba Gemas & Habilidades.",
    });
  } else {
    integrityChecks.push({
      id: "skills-ok",
      severity: "ok",
      section: "skills",
      titlePt: `${skillGroups.length} habilidades configuradas e válidas`,
      detailPt: "Todas as gemas ativas e suportes estão sincronizados com a classe da build.",
    });
  }

  const equippedCount = activeItems.length;
  if (equippedCount === 0) {
    integrityChecks.push({
      id: "gear-empty",
      severity: "warning",
      section: "gear",
      titlePt: "Nenhum equipamento equipado neste Ato",
      detailPt: "Adicione itens ou importe via Link / PoB2 na aba Equipamentos & Itens.",
    });
  } else {
    const lowRes: string[] = [];
    const totalFire = gearTotalMetrics.fireRes + treeMetrics.fireRes;
    const totalCold = gearTotalMetrics.coldRes + treeMetrics.coldRes;
    const totalLightning = gearTotalMetrics.lightningRes + treeMetrics.lightningRes;
    if (activeAct === "endgame") {
      if (totalFire < 75) lowRes.push(`Fogo (${totalFire}%)`);
      if (totalCold < 75) lowRes.push(`Gelo (${totalCold}%)`);
      if (totalLightning < 75) lowRes.push(`Raio (${totalLightning}%)`);
    }
    if (lowRes.length > 0) {
      integrityChecks.push({
        id: "res-below-cap",
        severity: "warning",
        section: "gear",
        titlePt: `Resistências abaixo do limite (75%): ${lowRes.join(", ")}`,
        detailPt: "No Endgame, busque atingir 75% nas resistências elementais usando equipamentos, runas ou passivas.",
      });
    } else {
      integrityChecks.push({
        id: "gear-ok",
        severity: "ok",
        section: "gear",
        titlePt: `${equippedCount} equipamento(s) ativo(s) sincronizado(s)`,
        detailPt: `Contribuindo com +${gearStr} FOR, +${gearDex} DES, +${gearInt} INT e +${spiritFromGear} Espírito.`,
      });
    }
  }

  const mainPts = treeSnapshot?.mainPoints ?? 0;
  if (mainPts === 0) {
    integrityChecks.push({
      id: "tree-empty",
      severity: "warning",
      section: "tree",
      titlePt: "Nenhum ponto alocado na Árvore Passiva",
      detailPt: "Aloque nós na aba Árvore Passiva para calcular ganhos de atributos e sinergias.",
    });
  } else {
    integrityChecks.push({
      id: "tree-ok",
      severity: "ok",
      section: "tree",
      titlePt: `Árvore Passiva com ${mainPts} pontos alocados`,
      detailPt: `Fornecendo +${treeStr} FOR, +${treeDex} DES, +${treeInt} INT${treeSnapshot?.ascPoints ? ` e ${treeSnapshot.ascPoints} pts de Ascendência` : ""}.`,
    });
  }

  return {
    attributes: {
      baseStr,
      baseDex,
      baseInt,
      treeStr,
      treeDex,
      treeInt,
      gearStr,
      gearDex,
      gearInt,
      totalStr,
      totalDex,
      totalInt,
      lifeFromStr,
      accuracyFromDex,
      manaFromInt,
    },
    spirit: {
      campaignBase: campaignBaseSpirit,
      fromGear: spiritFromGear,
      fromTree: spiritFromTree,
      totalAvailable: totalSpiritAvailable,
      totalReserved: totalSpiritReserved,
      freeSpirit,
      utilizationPct,
      status: spiritStatus,
      sources: spiritSources,
      consumers: spiritConsumers,
    },
    defenses: {
      estimatedLife,
      lifeFlatGear: Math.round(gearTotalMetrics.lifeFlat),
      lifeFlatTree: Math.round(treeMetrics.lifeFlat),
      lifeIncreasedPct: Math.round(lifeIncreasedPct),
      estimatedMana,
      manaFlatGear: Math.round(gearTotalMetrics.manaFlat),
      manaFlatTree: Math.round(treeMetrics.manaFlat),
      manaIncreasedPct: Math.round(manaIncreasedPct),
      energyShieldFlat: Math.round(gearTotalMetrics.esFlat + treeMetrics.esFlat),
      energyShieldIncreasedPct: Math.round(gearTotalMetrics.esPct + treeMetrics.esPct),
      armourFlat: Math.round(gearTotalMetrics.armourFlat + treeMetrics.armourFlat),
      armourIncreasedPct: Math.round(gearTotalMetrics.armourPct + treeMetrics.armourPct),
      evasionFlat: Math.round(gearTotalMetrics.evasionFlat + treeMetrics.evasionFlat),
      evasionIncreasedPct: Math.round(gearTotalMetrics.evasionPct + treeMetrics.evasionPct),
      fireRes: Math.round(gearTotalMetrics.fireRes + treeMetrics.fireRes),
      coldRes: Math.round(gearTotalMetrics.coldRes + treeMetrics.coldRes),
      lightningRes: Math.round(gearTotalMetrics.lightningRes + treeMetrics.lightningRes),
      chaosRes: Math.round(gearTotalMetrics.chaosRes + treeMetrics.chaosRes),
      resCap: 75,
    },
    offense: {
      damageIncreasedPct: Math.round(gearTotalMetrics.damagePct + treeMetrics.damagePct),
      spellDamagePct: Math.round(gearTotalMetrics.spellDamagePct + treeMetrics.spellDamagePct),
      attackDamagePct: Math.round(gearTotalMetrics.attackDamagePct + treeMetrics.attackDamagePct),
      minionDamagePct: Math.round(gearTotalMetrics.minionDamagePct + treeMetrics.minionDamagePct),
      critChancePct: Math.round(gearTotalMetrics.critChancePct + treeMetrics.critChancePct),
      critBonusPct: Math.round(gearTotalMetrics.critBonusPct + treeMetrics.critBonusPct),
      attackSpeedPct: Math.round(gearTotalMetrics.attackSpeedPct + treeMetrics.attackSpeedPct),
      castSpeedPct: Math.round(gearTotalMetrics.castSpeedPct + treeMetrics.castSpeedPct),
      movementSpeedPct: Math.round(
        gearTotalMetrics.movementSpeedPct + treeMetrics.movementSpeedPct
      ),
      skillLevelBonus: Math.round(
        gearTotalMetrics.skillLevelBonus + treeMetrics.skillLevelBonus
      ),
    },
    equipmentImpacts,
    skillImpacts,
    gearSummary,
    combinedEffects: Array.from(combinedMap.values()),
    integrityChecks,
    equippedCount,
    totalGearSlots: 15,
  };
}
