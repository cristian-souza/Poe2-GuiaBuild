import { NextResponse } from "next/server";
import {
  loadMergedPoe2Catalog,
  resolveOfficialItemNamePt,
} from "@/lib/pob-catalog-loader";
import { SAMPLE_BUILDS } from "@/data/sample-builds";
import type { Rarity } from "@/lib/utils";

export interface PlannerCatalogEntry {
  id: string;
  kind: "item" | "rune";
  namePt: string;
  nameEn: string;
  baseTypeEn: string;
  baseTypePt?: string;
  rarity: Exclude<Rarity, "gem">;
  slot: string;
  propertiesPt?: string[];
  requirementsPt?: string;
  implicitsPt: string[];
  explicitsPt: string[];
  flavorPt?: string;
  aliases?: string[];
}

let cachedPlannerEntries: PlannerCatalogEntry[] | null = null;

function buildPlannerCatalog(): PlannerCatalogEntry[] {
  if (cachedPlannerEntries) return cachedPlannerEntries;

  const merged = loadMergedPoe2Catalog();
  const entries: PlannerCatalogEntry[] = [];
  const seen = new Set<string>();

  // 1. Itens Raros e Mágicos curados das builds (modelos prontos PT-BR para Magic e Rare)
  for (const build of SAMPLE_BUILDS) {
    for (const variant of build.variants) {
      for (const slot of variant.gearSlots) {
        if (slot.rarity !== "rare" && slot.rarity !== "magic") continue;
        const dedupKey = `${slot.rarity}|${slot.itemNamePt.toLowerCase()}|${slot.baseTypeEn.toLowerCase()}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);

        entries.push({
          id: `tpl-${build.id}-${variant.id}-${slot.slotId}`,
          kind: "item",
          namePt: slot.itemNamePt,
          nameEn: slot.itemNameEn,
          baseTypeEn: slot.baseTypeEn,
          rarity: slot.rarity,
          slot: slot.slotLabelPt,
          implicitsPt: slot.implicitsPt ?? [],
          explicitsPt: slot.explicitsPt,
          flavorPt: slot.flavorPt,
        });
      }
    }
  }

  // 2. Catálogo completo mesclado e sanitizado (Únicos, Bases Normais, Runas, Soul Cores, Charms)
  // Observação oficial PoE 2: Gemas Ativas e de Suporte NÃO são encaixadas em equipamentos, portanto ficam fora do editor de itens.
  for (const item of merged.items) {
    if (
      item.type === "gem" ||
      item.type === "support" ||
      item.type === "currency" ||
      item.rarity === "gem"
    ) {
      continue;
    }

    const isRune = item.type === "rune";
    const kind: "item" | "rune" = isRune ? "rune" : "item";

    const dedupKey = `${kind}|${item.rarity}|${item.nameEn.toLowerCase()}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    entries.push({
      id: item.id,
      kind,
      namePt: item.namePt,
      nameEn: item.nameEn,
      baseTypeEn: item.baseTypeEn ?? item.nameEn,
      baseTypePt: item.baseTypePt,
      rarity: item.rarity,
      slot: item.slot ?? (isRune ? "Runa / Engaste" : "Equipamento"),
      propertiesPt: item.propertiesPt,
      requirementsPt: item.requirementsPt,
      implicitsPt: item.implicitsPt ?? [],
      explicitsPt: item.explicitsPt,
      flavorPt: item.flavorPt,
      aliases: item.aliases,
    });
  }

  cachedPlannerEntries = entries;
  return entries;
}

const SLOT_MATCHERS: Record<string, RegExp[]> = {
  talisman: [/\b(talisman|talismã)\b/i],
  weapon: [
    /\b(varinha|wand|cajado|bastão|staff|quarterstaff|espada|sword|longsword|shortsword|broadsword|greatsword|blade|rapier|sabre|cutlass|claymore|falchion|gladius|scimitar|maça|mace|hammer|greathammer|club|greatclub|maul|mallet|cudgel|machado|axe|cleaver|hatchet|chopper|lança|spear|adaga|dagger|shank|knife|kris|stiletto|arco|bow|besta|crossbow|garra|claw|mangual|flail|cetro|sceptre|talismã|talisman|arma)\b/i,
  ],
  weapon2: [
    /\b(varinha|wand|cajado|bastão|staff|quarterstaff|espada|sword|longsword|shortsword|broadsword|greatsword|blade|rapier|sabre|cutlass|claymore|falchion|gladius|scimitar|maça|mace|hammer|greathammer|club|greatclub|maul|mallet|cudgel|machado|axe|cleaver|hatchet|chopper|lança|spear|adaga|dagger|shank|knife|kris|stiletto|arco|bow|besta|crossbow|garra|claw|mangual|flail|cetro|sceptre|talismã|talisman|arma)\b/i,
  ],
  offhand: [/\b(escudo|shield|targe|broquel|buckler|focus|foco|aljava|quiver|mão secundária|talisman|talismã|sceptre|cetro)\b/i],
  offhand2: [/\b(escudo|shield|targe|broquel|buckler|focus|foco|aljava|quiver|mão secundária|talisman|talismã|sceptre|cetro)\b/i],
  helmet: [/\b(elmo|capacete|helm|helmet|hood|cap|mask|crown|tiara|circlet|greathelm|bascinet|coif|cowl|visor|hat|tricorne|burgonet|sallet|barbute)\b/i],
  body: [/\b(armadura corporal|armadura|body|body armour|robe|wyrmscale|regalia|raiment|veste|manto|couraça|plate|cuirass|coat|vest|mail|vestments|garb|brigandine|doublet|jacket|tunic)\b/i],
  amulet: [/\b(amuleto|amulet|pendant|chain)\b/i],
  ring1: [/\b(anel|ring|signet)\b/i],
  ring2: [/\b(anel|ring|signet)\b/i],
  gloves: [/\b(luvas|glove|gloves|gauntlets|wraps|mitts|bracers|cuffs|handwraps)\b/i],
  belt: [/\b(cinto|belt|sash)\b/i],
  boots: [/\b(botas|boots|greaves|sandals|shoes|slippers|sabatons|leggings|cuisses|treads|footwraps)\b/i],
  lifeFlask: [/frasco de vida|life flask/i],
  manaFlask: [/frasco de mana|mana flask/i],
  charm1: [/\b(charm|patuá)\b/i],
  charm2: [/\b(charm|patuá)\b/i],
  charm3: [/\b(charm|patuá)\b/i],
};

const SUBCATEGORY_MATCHERS: Record<string, RegExp> = {
  wand: /\b(varinha|wand)\b/i,
  staff: /\b(cajado|bastão|staff|quarterstaff)\b/i,
  sword: /\b(espada|sword|longsword|shortsword|broadsword|greatsword|blade|rapier|sabre|cutlass|claymore|falchion|gladius|scimitar)\b/i,
  mace: /\b(maça|mace|hammer|greathammer|club|greatclub|maul|mallet|cudgel)\b/i,
  axe: /\b(machado|axe|cleaver|hatchet|chopper)\b/i,
  bow: /\b(arco|bow)\b/i,
  crossbow: /\b(besta|crossbow)\b/i,
  spear: /\b(lança|spear)\b/i,
  dagger: /\b(adaga|dagger|shank|knife|kris|stiletto)\b/i,
  claw: /\b(garra|claw)\b/i,
  flail: /\b(mangual|flail)\b/i,
  sceptre: /\b(cetro|sceptre)\b/i,
  talisman: /\b(talismã|talisman)\b/i,
  shield: /\b(escudo|broquel|shield|targe|buckler)\b/i,
  focus: /\b(foco|focus)\b/i,
  quiver: /\b(aljava|quiver)\b/i,
  helmet: /\b(elmo|capacete|helm|helmet|hood|cap|mask|crown|tiara|circlet|greathelm|bascinet|coif|cowl|visor|hat|tricorne|burgonet|sallet|barbute)\b/i,
  body: /\b(armadura corporal|armadura|body|robe|wyrmscale|regalia|raiment|veste|manto|couraça|plate|cuirass|coat|vest|mail|vestments)\b/i,
  gloves: /\b(luvas|glove|gloves|gauntlets|wraps|mitts|bracers|cuffs|handwraps)\b/i,
  boots: /\b(botas|boots|greaves|sandals|shoes|slippers|sabatons|leggings|cuisses|treads|footwraps)\b/i,
  amulet: /\b(amuleto|amulet|pendant|chain)\b/i,
  ring: /\b(anel|ring|signet)\b/i,
  belt: /\b(cinto|belt|sash)\b/i,
  flask: /\b(frasco|flask)\b/i,
  charm: /\b(charm|patuá)\b/i,
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") ?? "all"; // all | item | rune
  const rarity = searchParams.get("rarity") ?? "all"; // all | normal | magic | rare | unique
  const category = searchParams.get("category") ?? ""; // subtipo opcional (wand, staff, boots, rune-only, soul-core...)
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const slotId = searchParams.get("slotId") ?? "";
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? 24) || 24));
  const offset = Math.max(0, Number(searchParams.get("offset") ?? 0) || 0);

  const all = buildPlannerCatalog();

  // Filtra primeiro por kind, slot, subcategoria e busca (para calcular contagens reais por raridade)
  const baseFiltered = all.filter((entry) => {
    if (kind === "item" && entry.kind !== "item") return false;
    if (kind === "rune" && entry.kind !== "rune") return false;

    if (category === "rune-only") {
      if (entry.kind !== "rune" || /soul core|núcleo d'alma/i.test(`${entry.nameEn} ${entry.slot}`)) {
        return false;
      }
    } else if (category === "soul-core") {
      if (entry.kind !== "rune" || !/soul core|núcleo d'alma/i.test(`${entry.nameEn} ${entry.slot}`)) {
        return false;
      }
    } else if (category && SUBCATEGORY_MATCHERS[category]) {
      const probe = `${entry.slot} ${entry.baseTypeEn}`;
      if (!SUBCATEGORY_MATCHERS[category].test(probe)) return false;
      if (category === "amulet" && /\b(charm|patuá)\b/i.test(probe)) return false;
      if (category === "shield" && /\b(elmo|helm|helmet)\b/i.test(probe)) return false;
    }

    if (slotId && entry.kind === "item" && SLOT_MATCHERS[slotId]) {
      const slotProbe = `${entry.slot} ${entry.baseTypeEn}`;
      if (slotId === "amulet" && /\b(charm|patuá)\b/i.test(slotProbe)) return false;
      if ((slotId === "offhand" || slotId === "offhand2") && /\b(elmo|helm|helmet)\b/i.test(slotProbe)) return false;
      const matches = SLOT_MATCHERS[slotId].some((re) => re.test(slotProbe));
      if (!matches) return false;
    }

    if (q) {
      const hay =
        `${entry.namePt} ${entry.nameEn} ${entry.baseTypeEn} ${entry.baseTypePt ?? ""} ${entry.slot} ${(entry.aliases ?? []).join(" ")} ${entry.explicitsPt.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const rarityCounts = {
    all: baseFiltered.length,
    normal: baseFiltered.filter((e) => e.rarity === "normal").length,
    magic: baseFiltered.filter((e) => e.rarity === "magic").length,
    rare: baseFiltered.filter((e) => e.rarity === "rare").length,
    unique: baseFiltered.filter((e) => e.rarity === "unique").length,
  };

  const finalFiltered =
    rarity === "all"
      ? baseFiltered
      : baseFiltered.filter((e) => e.rarity === rarity);

  return NextResponse.json({
    total: finalFiltered.length,
    rarityCounts,
    items: finalFiltered.slice(offset, offset + limit),
  });
}

/**
 * Traduz em lote nomes de equipamentos importados (EN -> PT-BR oficial GGG)
 * para exibição bilíngue no Paperdoll e Tooltip mesmo em builds salvas anteriormente.
 */
export async function POST(request: Request) {
  let body: {
    items?: Array<{
      slotId?: string;
      nameEn?: string;
      baseTypeEn?: string;
      rarity?: string;
    }>;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const list = Array.isArray(body.items) ? body.items.slice(0, 60) : [];
  const resolved: Record<
    string,
    { namePt: string; baseTypeEn?: string; baseTypePt?: string }
  > = Object.create(null);

  for (const item of list) {
    const key =
      item.slotId || `${item.rarity ?? ""}|${item.nameEn ?? ""}|${item.baseTypeEn ?? ""}`;
    if (!key || key === "__proto__" || key === "constructor" || key === "prototype") {
      continue;
    }
    resolved[key] = resolveOfficialItemNamePt({
      nameEn: item.nameEn,
      baseTypeEn: item.baseTypeEn,
      rarity: item.rarity,
    });
  }

  return NextResponse.json({ resolved });
}
