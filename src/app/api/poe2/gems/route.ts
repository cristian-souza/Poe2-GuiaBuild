import { NextResponse } from "next/server";
import { loadMergedPoe2Catalog } from "@/lib/pob-catalog-loader";
import {
  lookupGemInCatalog,
  normalizeGemLookupKey,
  stripRomanTierSuffix,
  type GemCatalogEntry,
} from "@/lib/poe2-skills-integrity";
import { translateItemModToPt } from "@/lib/poe2-item-mods-i18n";

let cachedGems: GemCatalogEntry[] | null = null;
let cachedLookupMap: Map<string, GemCatalogEntry> | null = null;

function getGemsCatalog(): {
  list: GemCatalogEntry[];
  lookup: Map<string, GemCatalogEntry>;
} {
  if (cachedGems && cachedLookupMap) {
    return { list: cachedGems, lookup: cachedLookupMap };
  }

  const merged = loadMergedPoe2Catalog();
  const list: GemCatalogEntry[] = [];
  const lookup = new Map<string, GemCatalogEntry>();
  const seen = new Set<string>();

  for (const item of merged.items) {
    if (item.type !== "gem" && item.type !== "support") continue;
    const dedup = `${item.type}|${item.nameEn.toLowerCase()}`;
    if (seen.has(dedup)) continue;
    seen.add(dedup);

    const entry: GemCatalogEntry = {
      id: item.id,
      type: item.type,
      namePt: item.namePt,
      nameEn: item.nameEn,
      attribute: item.attribute,
      tags: item.tags ?? [],
      propertiesPt: (item.propertiesPt ?? []).map(translateItemModToPt),
      explicitsPt: (item.explicitsPt ?? []).map(translateItemModToPt),
      spiritCost: item.spiritCost,
      iconPath: item.iconPath,
      patchCode: item.patchCode,
      patchStatus: item.patchStatus,
      patchChangeNotePt: item.patchChangeNotePt,
    };
    list.push(entry);

    const keyEn = normalizeGemLookupKey(entry.nameEn);
    const keyPt = normalizeGemLookupKey(entry.namePt);
    const baseEn = stripRomanTierSuffix(keyEn);
    const basePt = stripRomanTierSuffix(keyPt);

    if (keyEn && !lookup.has(keyEn)) lookup.set(keyEn, entry);
    if (keyPt && !lookup.has(keyPt)) lookup.set(keyPt, entry);
    // Indexa também a raiz sem tier romano (ex: "Brutality I" -> "brutality")
    if (baseEn && baseEn !== keyEn && !lookup.has(baseEn)) {
      lookup.set(baseEn, entry);
    }
    if (basePt && basePt !== keyPt && !lookup.has(basePt)) {
      lookup.set(basePt, entry);
    }
  }

  cachedGems = list;
  cachedLookupMap = lookup;
  return { list, lookup };
}

const FEATURED_TAGS = [
  "Spell",
  "Attack",
  "Projectile",
  "AoE",
  "Melee",
  "Minion",
  "Fire",
  "Cold",
  "Lightning",
  "Physical",
  "Chaos",
  "Curse",
  "Buff",
  "Persistent",
  "Shapeshift",
  "Plant",
];

const CLASS_GEM_PROFILES: Record<
  string,
  {
    attributes: Array<"STR" | "DEX" | "INT" | "SPIRIT">;
    preferredTags: string[];
    iconHint?: RegExp;
  }
> = {
  druid: {
    attributes: ["STR", "INT", "SPIRIT"],
    preferredTags: ["Plant", "Shapeshift", "Spell", "Physical", "Fire", "Lightning", "Cold", "Duration", "AoE"],
    iconHint: /druid|plant|vine|entangle|bear|wolf|wyvern|volcano|thunder/i,
  },
  witch: {
    attributes: ["INT", "SPIRIT"],
    preferredTags: ["Minion", "Chaos", "Curse", "Spell", "Physical", "Duration"],
    iconHint: /witch|skeleton|minion|bone|contagion|essence|curse|dark|chaos/i,
  },
  sorceress: {
    attributes: ["INT", "SPIRIT"],
    preferredTags: ["Spell", "Fire", "Cold", "Lightning", "AoE", "Projectile"],
    iconHint: /sorc|spark|fire|frost|ice|lightning|arc|comet|orb|flame/i,
  },
  ranger: {
    attributes: ["DEX", "SPIRIT"],
    preferredTags: ["Attack", "Projectile", "Lightning", "Cold", "Chaos", "Bow"],
    iconHint: /arrow|bow|rain|volley|poison|snipe|escape|barrage/i,
  },
  huntress: {
    attributes: ["DEX", "SPIRIT"],
    preferredTags: ["Attack", "Projectile", "Melee", "Physical", "Lightning"],
    iconHint: /spear|lance|huntress|whirl|parry|fang/i,
  },
  mercenary: {
    attributes: ["STR", "DEX", "SPIRIT"],
    preferredTags: ["Attack", "Projectile", "Fire", "Lightning", "Cold", "AoE"],
    iconHint: /crossbow|bolt|grenade|shot|ammo|flash|frag|gas/i,
  },
  warrior: {
    attributes: ["STR", "SPIRIT"],
    preferredTags: ["Attack", "Melee", "Physical", "Fire", "AoE", "Buff"],
    iconHint: /slam|strike|mace|hammer|warcry|totem|quake|sunder|shield/i,
  },
  monk: {
    attributes: ["DEX", "INT", "SPIRIT"],
    preferredTags: ["Attack", "Melee", "Cold", "Lightning", "Physical"],
    iconHint: /monk|staff|palm|bell|tempest|flurry|ice strike|wave/i,
  },
  duelist: {
    attributes: ["STR", "DEX", "SPIRIT"],
    preferredTags: ["Attack", "Melee", "Physical", "Projectile"],
    iconHint: /sword|axe|cleave|cyclone|lacerate|bleed/i,
  },
  shadow: {
    attributes: ["DEX", "INT", "SPIRIT"],
    preferredTags: ["Attack", "Spell", "Chaos", "Cold", "Lightning"],
    iconHint: /dagger|trap|shadow|ambush|viper|blade/i,
  },
};

function scoreGemForClass(entry: GemCatalogEntry, classId: string): number {
  const profile = CLASS_GEM_PROFILES[classId.toLowerCase()];
  if (!profile) return 1;

  let score = 0;
  const hay = `${entry.nameEn} ${entry.iconPath ?? ""}`;
  if (profile.iconHint && profile.iconHint.test(hay)) score += 6;
  if (entry.attribute && profile.attributes.includes(entry.attribute)) score += 2;
  const lowerTags = new Set(entry.tags.map((t) => t.toLowerCase()));
  for (const pt of profile.preferredTags) {
    if (lowerTags.has(pt.toLowerCase())) score += 1;
  }
  return score;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") ?? "all"; // all | gem | support
  const attribute = searchParams.get("attribute") ?? "all"; // all | STR | DEX | INT | SPIRIT
  const classId = (searchParams.get("classId") ?? "").trim().toLowerCase();
  const classOnly = searchParams.get("classOnly") === "1";
  const tag = (searchParams.get("tag") ?? "").trim().toLowerCase();
  const patchFilter = searchParams.get("patchFilter") ?? "all"; // all | new | changed
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? 36) || 36));
  const offset = Math.max(0, Number(searchParams.get("offset") ?? 0) || 0);

  const { list } = getGemsCatalog();

  // Filtro base (sem kind e attribute, para calcular contadores precisos)
  const searchFiltered = list.filter((entry) => {
    if (classOnly && classId && CLASS_GEM_PROFILES[classId]) {
      const score = scoreGemForClass(entry, classId);
      // Para gemas ativas exige afinidade real com a classe; para suportes exige atributo compatível
      if (entry.type === "gem" && score < 3) return false;
      if (entry.type === "support" && score < 2) return false;
    }
    if (tag) {
      const hasTag = entry.tags.some((t) => t.toLowerCase() === tag);
      if (!hasTag) return false;
    }
    if (patchFilter === "new" && entry.patchStatus !== "new") return false;
    if (patchFilter === "changed" && entry.patchStatus !== "changed") return false;

    if (q) {
      const hay = [
        entry.namePt,
        entry.nameEn,
        ...entry.tags,
        ...entry.explicitsPt,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const counts = {
    all: searchFiltered.length,
    gem: 0,
    support: 0,
    byAttribute: { STR: 0, DEX: 0, INT: 0, SPIRIT: 0 },
    new101: 0,
    modified101: 0,
  };

  for (const item of searchFiltered) {
    if (item.type === "gem") counts.gem++;
    else counts.support++;
    if (item.patchStatus === "new") counts.new101++;
    if (item.patchStatus === "changed") counts.modified101++;

    if (kind === "all" || item.type === kind) {
      if (item.attribute && item.attribute in counts.byAttribute) {
        counts.byAttribute[item.attribute]++;
      }
    }
  }

  const finalFiltered = searchFiltered.filter((entry) => {
    if (kind === "gem" && entry.type !== "gem") return false;
    if (kind === "support" && entry.type !== "support") return false;
    if (attribute !== "all" && entry.attribute !== attribute) return false;
    return true;
  });

  // Se uma classe está ativa, prioriza no topo as habilidades/suportes mais relevantes para aquela classe
  const orderedFinal =
    classId && CLASS_GEM_PROFILES[classId] && !q
      ? [...finalFiltered].sort(
          (a, b) => scoreGemForClass(b, classId) - scoreGemForClass(a, classId)
        )
      : finalFiltered;

  return NextResponse.json({
    items: orderedFinal.slice(offset, offset + limit),
    total: orderedFinal.length,
    counts,
    availableTags: FEATURED_TAGS,
  });
}

/**
 * Resolve uma lista de nomes de gemas/suportes contra o catálogo oficial PoE 2
 * para validações de integridade no Editor de Gemas & Habilidades.
 */
export async function POST(request: Request) {
  let body: { names?: string[] };
  try {
    body = (await request.json()) as { names?: string[] };
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const names = Array.isArray(body.names) ? body.names.slice(0, 120) : [];
  const { lookup } = getGemsCatalog();

  const resolved: Record<string, GemCatalogEntry> = {};
  for (const raw of names) {
    if (typeof raw !== "string") continue;
    const key = normalizeGemLookupKey(raw);
    if (!key) continue;
    const match = lookupGemInCatalog(lookup, raw);
    if (match) {
      resolved[key] = match;
      const baseKey = stripRomanTierSuffix(key);
      if (baseKey) resolved[baseKey] = match;
    }
  }

  return NextResponse.json({ resolved });
}
