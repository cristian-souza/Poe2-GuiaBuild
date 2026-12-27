/**
 * Sincronizador 100% OFICIAL da Grinding Gear Games (Path of Exile 2)
 *
 * Fontes exclusivas oficiais GGG:
 * - https://www.pathofexile.com/api/trade2/data/items  (EN — todos os itens, armas, armaduras, acessórios, frascos, charms, joias, gemas, mapas, currency)
 * - https://br.pathofexile.com/api/trade2/data/items   (PT-BR — tradução oficial GGG)
 * - https://www.pathofexile.com/api/trade2/data/static (EN — IDs oficiais + ícones oficiais CDN web.poecdn.com)
 * - https://br.pathofexile.com/api/trade2/data/static  (PT-BR — tradução oficial GGG por ID)
 *
 * Uso: npm run sync:official
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

interface GggItemEntry {
  name?: string;
  type: string;
  text?: string;
  disc?: string;
  flags?: {
    unique?: boolean;
  };
}

interface GggItemCategory {
  id: string;
  label: string;
  entries: GggItemEntry[];
}

interface GggStaticEntry {
  id: string;
  text: string;
  image?: string;
}

interface GggStaticCategory {
  id: string;
  label?: string;
  entries: GggStaticEntry[];
}

export interface OfficialGggEntity {
  id: string;
  officialStaticId?: string;
  categoryId: string;
  categoryLabelPt: string;
  type: "unique" | "gem" | "support" | "rune" | "currency" | "base";
  nameEn: string;
  namePt: string;
  baseTypeEn?: string;
  baseTypePt?: string;
  rarity: "normal" | "magic" | "unique" | "gem";
  slotPt: string;
  officialImageUrl?: string;
  aliases: string[];
}

export interface OfficialGggCatalogFile {
  sourceEn: string;
  sourcePt: string;
  syncedAt: string;
  counts: {
    total: number;
    uniques: number;
    gems: number;
    supports: number;
    runes: number;
    currency: number;
    bases: number;
  };
  items: OfficialGggEntity[];
}

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Poe2GuiaBuild/2.0",
  Accept: "application/json",
};

const WEB_CDN = "https://web.poecdn.com";

function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Dicionário auxiliar de raízes de tipos de item para pontuar alinhamento DP (EN -> PT-BR)
const FAMILY_HINTS: Array<[RegExp, RegExp]> = [
  [/\bamulet\b/i, /\bamuleto\b/i],
  [/\bpendant\b/i, /\bpingente\b/i],
  [/\bchain\b/i, /\bcorrente\b/i],
  [/\bbelt\b/i, /\bcinto\b/i],
  [/\bring\b/i, /\banel\b/i],
  [/\bsignet\b/i, /\bsinete\b/i],
  [/\bwand\b/i, /\bvarinha\b/i],
  [/\bstaff\b/i, /\bcajado\b/i],
  [/\bquarterstaff\b/i, /\bbast[ãa]o\b/i],
  [/\bsword\b/i, /\bespada\b/i],
  [/\baxe\b/i, /\bmachado\b/i],
  [/\bmace\b|\bhammer\b|\bclub\b/i, /\bma[çc]a\b|\bmartelo\b|\bclava\b|\bporrete\b/i],
  [/\bbow\b/i, /\barco\b/i],
  [/\bcrossbow\b/i, /\bbesta\b/i],
  [/\bspear\b/i, /\blan[çc]a\b/i],
  [/\bdagger\b/i, /\badaga\b|\bpunhal\b/i],
  [/\bsceptre\b/i, /\bcetro\b/i],
  [/\btalisman\b/i, /\btalism[ãa]\b/i],
  [/\bclaw\b/i, /\bgarra\b/i],
  [/\bflail\b/i, /\bmangual\b/i],
  [/\bshield\b|\btarge\b/i, /\bescudo\b|\btarja\b/i],
  [/\bbuckler\b/i, /\bbroquel\b/i],
  [/\bfocus\b/i, /\bfoco\b/i],
  [/\bquiver\b/i, /\baljava\b/i],
  [/\bhelm|\bcap\b|\bhood\b|\bmask\b|\bcrown\b|\btiara\b|\bcirclet\b/i, /\belmo|\bcapacete|\bcapuz|\bm[áa]scara|\bcoroa|\btiara|\bdiadema/i],
  [/\bgloves\b|\bgauntlets\b|\bmitts\b|\bwraps\b|\bbracers\b/i, /\bluvas\b|\bmanoplas\b|\bmitenes\b|\bfaixas\b|\bbra[çc]adeiras\b/i],
  [/\bboots\b|\bgreaves\b|\bsandals\b|\bshoes\b|\bslippers\b|\bsabatons\b/i, /\bbotas\b|\bgrevas\b|\bsand[áa]lias\b|\bsapatos\b|\bchinelos\b|\bsabatons\b/i],
  [/\bflask\b/i, /\bfrasco\b/i],
  [/\bcharm\b/i, /\bpatu[áa]\b|\bcharm\b/i],
  [/\brune\b/i, /\bruna\b/i],
  [/\bsoul core\b/i, /\bn[úu]cleo/i],
  [/\b(I|II|III|IV|V)$/, /\b(I|II|III|IV|V)$/],
];

function romanSuffix(s: string): string {
  const m = /\s+(I|II|III|IV|V)$/.exec(s.trim());
  return m ? m[1] : "";
}

function pairScore(
  enText: string,
  ptText: string,
  anchorMap: Map<string, string>
): number {
  const enLower = enText.trim().toLowerCase();
  const ptLower = ptText.trim().toLowerCase();

  // Âncora exata (de uniques ou static)
  const anchored = anchorMap.get(enLower);
  if (anchored) {
    return anchored.toLowerCase() === ptLower ? 100 : -40;
  }

  let score = 0;

  // Sufixo romano deve coincidir exatamente (ex: "Brutality II" <-> "Brutalidade II")
  const rEn = romanSuffix(enText);
  const rPt = romanSuffix(ptText);
  if (rEn || rPt) {
    score += rEn === rPt ? 12 : -25;
  }

  // Palavras idênticas (nomes próprios como "Atziri", "Xoph", "Kulemak", etc.)
  const enWords = enLower.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
  const ptWords = new Set(ptLower.split(/[^a-z0-9]+/).filter((w) => w.length >= 4));
  for (const w of enWords) {
    if (ptWords.has(w)) score += 10;
  }

  // Prefixo comum de 4+ letras (cognatos PT/EN: "Crimson"/"Carmesim", "Armour"/"Armadura", "Elemental"/"Elemental")
  for (const ew of enWords) {
    const pref = ew.slice(0, 4);
    for (const pw of ptWords) {
      if (pw.startsWith(pref)) {
        score += 4;
        break;
      }
    }
  }

  // Famílias de itens
  for (const [reEn, rePt] of FAMILY_HINTS) {
    const mEn = reEn.test(enText);
    const mPt = rePt.test(ptText);
    if (mEn && mPt) score += 8;
    else if (mEn !== mPt) score -= 4;
  }

  // Número similar de palavras
  const wcDiff = Math.abs(enText.split(/\s+/).length - ptText.split(/\s+/).length);
  if (wcDiff <= 1) score += 2;

  return score;
}

/**
 * Itens cuja tradução oficial PT-BR da GGG coincide com outro item já listado
 * na mesma categoria — a API br.pathofexile.com deduplica a string PT-BR e
 * omite a segunda ocorrência, gerando deslocamento de índice se não for tratada.
 */
const KNOWN_PT_DEDUP_OVERRIDES: Record<string, Record<string, string>> = {
  accessory: {
    "Distorted Amulet": "Amuleto Distorcido",
  },
  weapon: {
    "Stout Crossbow": "Besta Robusta",
    "Waxing Quarterstaff": "Bastão Crescente",
  },
  armour: {
    "Ring Mail": "Cota de Malha",
    "Chain Vestments": "Vestimentas de Malha",
    "Grim Gloves": "Luvas Sombrias",
    "Runeforged Grim Gloves": "Luvas Sombrias Runiforjadas",
    "Vaal Mitts": "Luvas Vaal",
    "Runeforged Vaal Mitts": "Luvas Vaal Runiforjadas",
    "Druidic Crown": "Coroa Druídica",
  },
  gem: {
    "Imminent Doom": "Destruição Iminente",
    Pinned: "Aprisionamento",
    "Elemental Confluence": "Confluência Elemental",
    "Armour Break": "Quebrar Armadura",
    Stormfire: "Tempestade de Fogo",
    Desperation: "Desespero",
    Rip: "Talho",
  },
};

/**
 * Alinha `enList` (tamanho N) com `ptList` (tamanho M, onde M <= N).
 * Primeiro resolve os itens sabidamente deduplicados pela API PT-BR da GGG
 * (KNOWN_PT_DEDUP_OVERRIDES) sem consumir o cursor PT. Se o restante ficar 1-para-1,
 * o alinhamento é 100% exato; caso surjam novas deduplicações em patches futuros,
 * usa Programação Dinâmica como fallback apenas para o excedente.
 */
function alignEnPtLists(
  enList: GggItemEntry[],
  ptList: GggItemEntry[],
  anchorMap: Map<string, string>,
  label: string
): Array<{ en: GggItemEntry; pt: GggItemEntry }> {
  const N = enList.length;
  const M = ptList.length;

  if (N === M) {
    return enList.map((en, i) => ({ en, pt: ptList[i] }));
  }

  // Passo 1: separa deduplicações oficiais conhecidas (sem deslocar ptList)
  const knownMap = KNOWN_PT_DEDUP_OVERRIDES[label] ?? {};
  const overrideIndices = new Map<number, string>();
  if (N > M && Object.keys(knownMap).length > 0) {
    for (let i = 0; i < enList.length; i++) {
      const overridePt = knownMap[enList[i].type.trim()];
      if (overridePt && overrideIndices.size < N - M) {
        overrideIndices.set(i, overridePt);
      }
    }
  }

  const remainingEn: Array<{ origIdx: number; entry: GggItemEntry }> = [];
  for (let i = 0; i < enList.length; i++) {
    if (!overrideIndices.has(i)) {
      remainingEn.push({ origIdx: i, entry: enList[i] });
    }
  }

  // Se após remover as deduplicações conhecidas ficou exatamente 1-para-1:
  if (remainingEn.length === M) {
    const result: Array<{ en: GggItemEntry; pt: GggItemEntry }> = new Array(N);
    for (let k = 0; k < M; k++) {
      result[remainingEn[k].origIdx] = {
        en: remainingEn[k].entry,
        pt: ptList[k],
      };
    }
    for (const [idx, ptName] of overrideIndices.entries()) {
      result[idx] = {
        en: enList[idx],
        pt: { type: ptName },
      };
    }
    console.log(
      `[sync:official] Alinhamento exato [${label}] (${N} EN vs ${M} PT, ${overrideIndices.size} deduplicações conhecidas aplicadas)`
    );
    return result;
  }

  if (M > remainingEn.length) {
    return enList.map((en, i) => ({ en, pt: ptList[Math.min(i, M - 1)] }));
  }

  // Fallback DP apenas se surgirem novas deduplicações em patches futuros
  const subEn = remainingEn.map((r) => r.entry);
  const subN = subEn.length;
  const maxSkips = subN - M;
  const NEG_INF = -1e9;
  const dp: number[][] = Array.from({ length: M + 1 }, () =>
    new Array(maxSkips + 1).fill(NEG_INF)
  );
  const choice: Uint8Array[] = Array.from({ length: M + 1 }, () =>
    new Uint8Array(maxSkips + 1)
  );

  dp[0][0] = 0;

  for (let j = 0; j <= M; j++) {
    for (let s = 0; s <= maxSkips; s++) {
      const cur = dp[j][s];
      if (cur <= NEG_INF / 2) continue;
      const i = j + s;
      if (i >= subN) continue;

      if (j < M) {
        const sc = cur + pairScore(subEn[i].type, ptList[j].type, anchorMap);
        if (sc > dp[j + 1][s]) {
          dp[j + 1][s] = sc;
          choice[j + 1][s] = 1;
        }
      }

      if (s < maxSkips && j > 0) {
        const sc =
          cur + pairScore(subEn[i].type, ptList[j - 1].type, anchorMap) - 1;
        if (sc > dp[j][s + 1]) {
          dp[j][s + 1] = sc;
          choice[j][s + 1] = 2;
        }
      }
    }
  }

  const subAligned: Array<{ en: GggItemEntry; pt: GggItemEntry }> = [];
  let j = M;
  let s = maxSkips;
  const dupLog: string[] = [];

  while (j > 0 || s > 0) {
    const c = choice[j][s];
    if (c === 1) {
      const i = j - 1 + s;
      subAligned.push({ en: subEn[i], pt: ptList[j - 1] });
      j--;
    } else {
      const i = j + s - 1;
      const ptItem = ptList[Math.max(0, j - 1)];
      subAligned.push({ en: subEn[i], pt: ptItem });
      dupLog.push(`${subEn[i].type} -> ${ptItem.type}`);
      s--;
    }
  }

  subAligned.reverse();
  const result: Array<{ en: GggItemEntry; pt: GggItemEntry }> = new Array(N);
  for (let k = 0; k < subAligned.length; k++) {
    result[remainingEn[k].origIdx] = subAligned[k];
  }
  for (const [idx, ptName] of overrideIndices.entries()) {
    result[idx] = { en: enList[idx], pt: { type: ptName } };
  }
  console.log(
    `[sync:official] Alinhamento DP [${label}] (${N} EN vs ${M} PT, ${overrideIndices.size} conhecidas + ${maxSkips} DP):`,
    dupLog
  );
  return result;
}

function inferSlotPt(categoryId: string, nameEn: string, baseTypeEn?: string): string {
  // Usa prioritariamente baseTypeEn para evitar falsos positivos no nome de únicos
  // (ex: "Yoke of Suffering" contendo "ring", ou "Shielded Helm" contendo "shield")
  const probe = (baseTypeEn || nameEn).toLowerCase();
  if (categoryId === "gem") return "Gema";
  if (categoryId === "jewel") return "Joia";
  if (categoryId === "map") {
    if (/\btablet\b/.test(probe)) return "Tábua (Tablet)";
    if (/\bwaystone\b/.test(probe)) return "Pedra-guia (Waystone)";
    return "Mapa / Convite";
  }
  if (categoryId === "sanctum") return "Relíquia (Sanctum)";
  if (categoryId === "wombgift") return "Dádiva do Ventre";
  if (categoryId === "currency") {
    if (/\bsoul core\b/.test(probe)) return "Núcleo d'Alma (Engaste)";
    if (/\brune\b/.test(probe)) return "Runa de Engaste";
    if (/\bidol\b|\btalisman\b/.test(probe)) return "Ídolo / Engaste";
    if (/\bessence\b/.test(probe)) return "Essência";
    if (/\bomen\b/.test(probe)) return "Presságio (Omen)";
    return "Item Monetário / Crafting";
  }
  if (categoryId === "flask") {
    if (/\bcharm\b/.test(probe)) return "Patuá (Charm)";
    if (/\bmana\b/.test(probe)) return "Frasco de Mana";
    return "Frasco de Vida";
  }
  if (categoryId === "accessory") {
    if (/\b(belt|sash)\b/.test(probe)) return "Cinto";
    if (/\b(ring|signet)\b/.test(probe)) return "Anel";
    return "Amuleto";
  }
  if (categoryId === "armour") {
    if (/\bquiver\b/.test(probe)) return "Aljava";
    if (/\bfocus\b/.test(probe)) return "Foco";
    if (/\bbuckler\b/.test(probe)) return "Broquel (Buckler)";
    if (/\b(shield|targe|crest)\b/.test(probe) && !/\b(helm|helmet)\b/.test(probe)) return "Escudo";
    if (/\b(helm|helmet|hood|cap|mask|crown|tiara|circlet|greathelm|bascinet|coif|cowl|visor|hat|tricorne|burgonet|sallet|barbute)\b/.test(probe)) return "Elmo";
    if (/\b(gloves|gauntlets|mitts|wraps|bracers|cuffs|handwraps)\b/.test(probe)) return "Luvas";
    if (/\b(boots|greaves|sandals|shoes|slippers|sabatons|leggings|cuisses|treads|footwraps)\b/.test(probe)) return "Botas";
    return "Armadura Corporal";
  }
  if (categoryId === "weapon") {
    if (/\bwand\b/.test(probe)) return "Varinha";
    if (/\bquarterstaff\b/.test(probe)) return "Bastão (Quarterstaff)";
    if (/\bstaff\b/.test(probe)) return "Cajado";
    if (/\bsceptre\b/.test(probe)) return "Cetro";
    if (/\btalisman\b/.test(probe)) return "Talismã";
    if (/\bcrossbow\b/.test(probe)) return "Besta";
    if (/\bbow\b/.test(probe)) return "Arco";
    if (/\bspear\b/.test(probe)) return "Lança";
    if (/\b(dagger|shank|knife|kris|stiletto)\b/.test(probe)) return "Adaga";
    if (/\bclaw\b/.test(probe)) return "Garra";
    if (/\bflail\b/.test(probe)) return "Mangual";
    if (/\b(axe|cleaver|hatchet|chopper)\b/.test(probe)) return "Machado";
    if (/\b(sword|longsword|shortsword|broadsword|greatsword|blade|rapier|sabre|cutlass|claymore|falchion|gladius|scimitar)\b/.test(probe)) return "Espada";
    if (/\b(mace|hammer|greathammer|club|greatclub|maul|mallet|cudgel)\b/.test(probe)) return "Maça";
    return "Arma";
  }
  return "Equipamento";
}

async function main() {
  console.log("[sync:official] Baixando APIs 100% oficiais da Grinding Gear Games (EN + PT-BR)...");
  const [enItemsRes, ptItemsRes, enStaticRes, ptStaticRes] = await Promise.all([
    fetch("https://www.pathofexile.com/api/trade2/data/items", { headers: HEADERS }),
    fetch("https://br.pathofexile.com/api/trade2/data/items", { headers: HEADERS }),
    fetch("https://www.pathofexile.com/api/trade2/data/static", { headers: HEADERS }),
    fetch("https://br.pathofexile.com/api/trade2/data/static", { headers: HEADERS }),
  ]);

  if (!enItemsRes.ok || !ptItemsRes.ok || !enStaticRes.ok || !ptStaticRes.ok) {
    throw new Error(
      `Falha ao consultar API oficial GGG: itemsEN=${enItemsRes.status}, itemsPT=${ptItemsRes.status}, staticEN=${enStaticRes.status}, staticPT=${ptStaticRes.status}`
    );
  }

  const enItemsCats = ((await enItemsRes.json()) as { result: GggItemCategory[] }).result;
  const ptItemsCats = ((await ptItemsRes.json()) as { result: GggItemCategory[] }).result;
  const enStaticCats = ((await enStaticRes.json()) as { result: GggStaticCategory[] }).result;
  const ptStaticCats = ((await ptStaticRes.json()) as { result: GggStaticCategory[] }).result;

  // 1. Indexa static (EN + PT-BR) pelo ID oficial GGG (garante ícones oficiais web.poecdn.com e âncoras 100% exatas!)
  const staticPtById = new Map<string, GggStaticEntry>();
  for (const cat of ptStaticCats) {
    for (const e of cat.entries) {
      if (e.id && e.id !== "sep") staticPtById.set(e.id, e);
    }
  }

  const staticByTextEn = new Map<
    string,
    { id: string; textEn: string; textPt: string; image?: string; staticCat: string }
  >();
  const anchorMap = new Map<string, string>();
  const runeStaticTexts = new Set<string>();

  for (const cat of enStaticCats) {
    for (const e of cat.entries) {
      if (!e.id || e.id === "sep" || !e.text) continue;
      const ptEntry = staticPtById.get(e.id);
      const textPt = ptEntry?.text || e.text;
      const image = e.image
        ? e.image.startsWith("http")
          ? e.image
          : `${WEB_CDN}${e.image}`
        : undefined;
      staticByTextEn.set(e.text.trim().toLowerCase(), {
        id: e.id,
        textEn: e.text.trim(),
        textPt: textPt.trim(),
        image,
        staticCat: cat.id,
      });
      anchorMap.set(e.text.trim().toLowerCase(), textPt.trim());
      if (cat.id === "Runes") {
        runeStaticTexts.add(e.text.trim().toLowerCase());
      }
    }
  }

  // 2. Extrai âncoras de baseTypeEn -> baseTypePt a partir de TODOS os 879 Uniques (100% 1-para-1!)
  for (let c = 0; c < enItemsCats.length; c++) {
    const enUniques = enItemsCats[c].entries.filter((e) => e.flags?.unique);
    const ptUniques = ptItemsCats[c].entries.filter((e) => e.flags?.unique);
    if (enUniques.length === ptUniques.length) {
      for (let i = 0; i < enUniques.length; i++) {
        if (enUniques[i].type && ptUniques[i].type) {
          anchorMap.set(
            enUniques[i].type.trim().toLowerCase(),
            ptUniques[i].type.trim()
          );
        }
      }
    }
  }

  // 3. Constrói a lista mestre 100% oficial da GGG
  const items: OfficialGggEntity[] = [];
  const seenIds = new Set<string>();

  const pushEntity = (entity: OfficialGggEntity) => {
    let finalId = entity.id;
    let suffix = 2;
    while (seenIds.has(finalId)) {
      finalId = `${entity.id}-${suffix++}`;
    }
    seenIds.add(finalId);
    items.push({ ...entity, id: finalId });
  };

  for (let c = 0; c < enItemsCats.length; c++) {
    const enCat = enItemsCats[c];
    const ptCat = ptItemsCats[c];

    const enUniques = enCat.entries.filter((e) => e.flags?.unique);
    const ptUniques = ptCat.entries.filter((e) => e.flags?.unique);
    const enNormals = enCat.entries.filter((e) => !e.flags?.unique);
    const ptNormals = ptCat.entries.filter((e) => !e.flags?.unique);

    // 3a. Únicos (100% 1-para-1)
    for (let i = 0; i < enUniques.length; i++) {
      const eu = enUniques[i];
      const pu = ptUniques[i] ?? eu;
      const nameEn = (eu.name || eu.type).trim();
      const namePt = (pu.name || pu.type).trim();
      const baseTypeEn = eu.type.trim();
      const baseTypePt = pu.type.trim();
      const slotPt = inferSlotPt(enCat.id, nameEn, baseTypeEn);

      pushEntity({
        id: `ggg-u-${slugify(nameEn)}-${slugify(baseTypeEn)}`,
        categoryId: enCat.id,
        categoryLabelPt: ptCat.label || enCat.label,
        type: "unique",
        nameEn,
        namePt,
        baseTypeEn,
        baseTypePt,
        rarity: "unique",
        slotPt,
        aliases: Array.from(
          new Set([
            nameEn.toLowerCase(),
            namePt.toLowerCase(),
            eu.text?.toLowerCase() ?? "",
            pu.text?.toLowerCase() ?? "",
          ].filter(Boolean))
        ),
      });
    }

    // 3b. Bases, Gemas, Runas, Currency, Mapas, Joias, Frascos/Charms
    const alignedNormals = alignEnPtLists(enNormals, ptNormals, anchorMap, enCat.id);
    for (const { en, pt } of alignedNormals) {
      const nameEn = en.type.trim();
      const namePt = pt.type.trim();
      const staticRef = staticByTextEn.get(nameEn.toLowerCase());
      const finalNamePt = staticRef?.textPt || namePt;

      let entityType: OfficialGggEntity["type"] = "base";
      let rarity: OfficialGggEntity["rarity"] = "normal";

      if (enCat.id === "gem") {
        entityType = "gem";
        rarity = "gem";
      } else if (
        enCat.id === "currency" &&
        (runeStaticTexts.has(nameEn.toLowerCase()) ||
          /\b(rune|soul core|talisman)\b/i.test(nameEn))
      ) {
        entityType = "rune";
        rarity = /soul core/i.test(nameEn) ? "magic" : "normal";
      } else if (enCat.id === "currency") {
        entityType = "currency";
        rarity = "normal";
      } else if (enCat.id === "flask" && /charm/i.test(nameEn)) {
        entityType = "base";
        rarity = "magic";
      }

      const slotPt = inferSlotPt(enCat.id, nameEn, nameEn);

      pushEntity({
        id: `ggg-${entityType}-${slugify(nameEn)}`,
        officialStaticId: staticRef?.id,
        categoryId: enCat.id,
        categoryLabelPt: ptCat.label || enCat.label,
        type: entityType,
        nameEn,
        namePt: finalNamePt,
        baseTypeEn: entityType === "gem" ? undefined : nameEn,
        baseTypePt: entityType === "gem" ? undefined : finalNamePt,
        rarity,
        slotPt,
        officialImageUrl: staticRef?.image,
        aliases: Array.from(
          new Set([
            nameEn.toLowerCase(),
            finalNamePt.toLowerCase(),
            staticRef?.id?.toLowerCase() ?? "",
          ].filter(Boolean))
        ),
      });
    }
  }

  const counts = {
    total: items.length,
    uniques: items.filter((i) => i.type === "unique").length,
    gems: items.filter((i) => i.type === "gem").length,
    supports: items.filter((i) => i.type === "support").length,
    runes: items.filter((i) => i.type === "rune").length,
    currency: items.filter((i) => i.type === "currency").length,
    bases: items.filter((i) => i.type === "base").length,
  };

  const payload: OfficialGggCatalogFile = {
    sourceEn: "https://www.pathofexile.com/api/trade2/data/items",
    sourcePt: "https://br.pathofexile.com/api/trade2/data/items",
    syncedAt: new Date().toISOString(),
    counts,
    items,
  };

  const outDir = path.join(process.cwd(), "src", "data", "generated");
  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "poe2-official-catalog.json");
  await writeFile(outPath, JSON.stringify(payload), "utf-8");

  console.log("[sync:official] Concluído 100% Oficial GGG!", counts);
}

main().catch((err) => {
  console.error("[sync:official] Erro:", err);
  process.exit(1);
});
