import { inflateSync } from "node:zlib";
import type { GearSlotRecommendation } from "@/data/sample-builds";
import {
  loadMergedPoe2Catalog,
  resolveOfficialItemNamePt,
} from "@/lib/pob-catalog-loader";
import {
  normalizeImportedGearSlot,
  parseOfficialPoe2BuildJson,
  type Poe2BuildFileSchema,
  type Poe2BuildPassiveEntry,
  type Poe2BuildSkillEntry,
} from "@/lib/poe2-build-export";
import {
  translateItemModToPt,
  translateRuneSummaryToPt,
} from "@/lib/poe2-item-mods-i18n";
import { isInternalNonGemSkill } from "@/lib/poe2-skills-integrity";

const POB_SLOT_TO_CANONICAL: Record<string, { slotId: string; labelPt: string }> = {
  "weapon 1": { slotId: "weapon", labelPt: "Arma Principal (Set I)" },
  "weapon 2": { slotId: "offhand", labelPt: "Mão Secundária (Set I)" },
  "weapon 1 swap": { slotId: "weapon2", labelPt: "Arma Principal (Set II)" },
  "weapon 2 swap": { slotId: "offhand2", labelPt: "Mão Secundária (Set II)" },
  talisman: { slotId: "talisman", labelPt: "Talismã" },
  helmet: { slotId: "helmet", labelPt: "Elmo" },
  "body armour": { slotId: "body", labelPt: "Armadura Corporal" },
  amulet: { slotId: "amulet", labelPt: "Amuleto" },
  "ring 1": { slotId: "ring1", labelPt: "Anel Esquerdo" },
  "ring 2": { slotId: "ring2", labelPt: "Anel Direito" },
  gloves: { slotId: "gloves", labelPt: "Luvas" },
  belt: { slotId: "belt", labelPt: "Cinto" },
  boots: { slotId: "boots", labelPt: "Botas" },
  "flask 1": { slotId: "lifeFlask", labelPt: "Frasco de Vida" },
  "flask 2": { slotId: "manaFlask", labelPt: "Frasco de Mana" },
  "charm 1": { slotId: "charm1", labelPt: "Patuá (Charm 1)" },
  "charm 2": { slotId: "charm2", labelPt: "Patuá (Charm 2)" },
  "charm 3": { slotId: "charm3", labelPt: "Patuá (Charm 3)" },
};

const POB_ITEM_META_RE =
  /^(Unique ID:|Item Level:|LevelReq:|Quality:|Sockets:|Armour:|Evasion:|Energy Shield:|Block Chance:|Spirit:|Charm Slots:|Physical Damage:|Elemental Damage:|Critical Strike Chance:|Attacks per Second:|Weapon Range:|ArmourBasePercentile:|EvasionBasePercentile:|EnergyShieldBasePercentile:|Prefix:|Suffix:|Crafted:|Corrupted|Mirrored|Requires |Limited to:|Radius:|Variant:|Selected Variant|League:)/i;

const FETCH_HEADERS = {
  "User-Agent": "Path of Building/0.9.0 Poe2GuiaBuild/1.0",
  Accept: "text/plain, application/json, application/xml, */*",
};

export interface PobImportSiteRule {
  id: string;
  label: string;
  patterns: RegExp[];
  buildDownloadUrls: (id: string) => string[];
  buildSourceUrl: (id: string) => string;
}

/**
 * Sites oficiais suportados pelo Path of Building 2 (BuildSiteTools.lua) + variações comuns de URLs e protocolo pob://
 */
export const POB_IMPORT_SITES: PobImportSiteRule[] = [
  {
    id: "PoeNinja",
    label: "poe.ninja",
    patterns: [
      /^https?:\/\/(?:www\.)?poe2?\.ninja\/(?:[a-z-]+\/)?(?:poe2\/)?pob\/(?:raw\/)?([a-zA-Z0-9_-]+)(?:[/?#].*)?$/i,
      /^pob:\/\/PoeNinja\/([a-zA-Z0-9_-]+)\/?$/i,
    ],
    buildDownloadUrls: (id) => [
      `https://poe.ninja/poe2/pob/raw/${id}`,
      `https://poe.ninja/pob/raw/${id}`,
    ],
    buildSourceUrl: (id) => `https://poe.ninja/poe2/pob/${id}`,
  },
  {
    id: "Maxroll",
    label: "Maxroll",
    patterns: [
      /^https?:\/\/(?:www\.)?maxroll\.gg\/poe2\/(?:api\/)?pob\/([a-zA-Z0-9_-]+)(?:[/?#].*)?$/i,
      /^pob:\/\/Maxroll\/([a-zA-Z0-9_-]+)\/?$/i,
    ],
    buildDownloadUrls: (id) => [`https://maxroll.gg/poe2/api/pob/${id}`],
    buildSourceUrl: (id) => `https://maxroll.gg/poe2/pob/${id}`,
  },
  {
    id: "POBBin",
    label: "pobb.in",
    patterns: [
      /^https?:\/\/(?:www\.)?pobb\.in\/(?:pob\/)?([a-zA-Z0-9_-]+)(?:\/raw)?(?:[/?#].*)?$/i,
      /^pob:\/\/POBBin\/([a-zA-Z0-9_-]+)\/?$/i,
    ],
    buildDownloadUrls: (id) => [
      `https://pobb.in/pob/${id}`,
      `https://pobb.in/${id}/raw`,
    ],
    buildSourceUrl: (id) => `https://pobb.in/${id}`,
  },
  {
    id: "PoBCodes",
    label: "pob.codes",
    patterns: [
      /^https?:\/\/(?:www\.)?pob\.codes\/b\/([a-zA-Z0-9_-]+)(?:[/?#].*)?$/i,
      /^https?:\/\/api\.pob\.codes\/([a-zA-Z0-9_-]+)\/raw(?:[/?#].*)?$/i,
      /^pob:\/\/PoBCodes\/([a-zA-Z0-9_-]+)\/?$/i,
    ],
    buildDownloadUrls: (id) => [`https://api.pob.codes/${id}/raw`],
    buildSourceUrl: (id) => `https://pob.codes/b/${id}`,
  },
  {
    id: "PoE2DB",
    label: "poe2db.tw",
    patterns: [
      /^https?:\/\/(?:www\.)?poe2db\.tw\/pob\/([a-zA-Z0-9_-]+)(?:\/raw)?(?:[/?#].*)?$/i,
      /^pob:\/\/PoE2DB\/([a-zA-Z0-9_-]+)\/?$/i,
    ],
    buildDownloadUrls: (id) => [`https://poe2db.tw/pob/${id}/raw`],
    buildSourceUrl: (id) => `https://poe2db.tw/pob/${id}`,
  },
  {
    id: "pastebin",
    label: "Pastebin",
    patterns: [
      /^https?:\/\/(?:www\.)?pastebin\.com\/(?:raw\/)?([a-zA-Z0-9]+)(?:[/?#].*)?$/i,
      /^pob:\/\/pastebin\/([a-zA-Z0-9]+)\/?$/i,
    ],
    buildDownloadUrls: (id) => [`https://pastebin.com/raw/${id}`],
    buildSourceUrl: (id) => `https://pastebin.com/${id}`,
  },
  {
    id: "pastebinProxy",
    label: "PastebinP",
    patterns: [
      /^https?:\/\/(?:www\.)?pastebinp\.com\/(?:raw\/)?([a-zA-Z0-9]+)(?:[/?#].*)?$/i,
      /^pob:\/\/pastebinProxy\/([a-zA-Z0-9]+)\/?$/i,
    ],
    buildDownloadUrls: (id) => [`https://pastebinp.com/raw/${id}`],
    buildSourceUrl: (id) => `https://pastebinp.com/${id}`,
  },
  {
    id: "rentry",
    label: "Rentry",
    patterns: [
      /^https?:\/\/(?:www\.)?rentry\.(?:co|org)\/(?:paste\/)?([a-zA-Z0-9_-]+)(?:\/raw)?(?:[/?#].*)?$/i,
      /^pob:\/\/rentry\/([a-zA-Z0-9_-]+)\/?$/i,
    ],
    buildDownloadUrls: (id) => [
      `https://rentry.co/paste/${id}/raw`,
      `https://rentry.co/${id}/raw`,
    ],
    buildSourceUrl: (id) => `https://rentry.co/${id}`,
  },
];

const DIRECT_RAW_HOSTS = new Set([
  "raw.githubusercontent.com",
  "gist.githubusercontent.com",
]);

const ALLOWED_FETCH_HOSTS = new Set([
  ...DIRECT_RAW_HOSTS,
  "poe.ninja",
  "www.poe.ninja",
  "poe2.ninja",
  "www.poe2.ninja",
  "maxroll.gg",
  "www.maxroll.gg",
  "pobb.in",
  "www.pobb.in",
  "pob.codes",
  "api.pob.codes",
  "poe2db.tw",
  "www.poe2db.tw",
  "pastebin.com",
  "www.pastebin.com",
  "pastebinp.com",
  "www.pastebinp.com",
  "rentry.co",
  "www.rentry.co",
  "rentry.org",
  "www.rentry.org",
]);

const MAX_REMOTE_PAYLOAD_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_INFLATE_OUTPUT_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_REDIRECT_HOPS = 3;

function isAllowedRemoteUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== "https:") return false;
    if (parsed.port && parsed.port !== "443") return false;
    return ALLOWED_FETCH_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

async function readResponseTextLimited(
  res: Response,
  maxBytes: number
): Promise<string> {
  const contentLengthHeader = res.headers.get("content-length");
  if (contentLengthHeader) {
    const declared = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new Error("Resposta remota excede o limite de tamanho permitido.");
    }
  }
  if (!res.body) {
    const text = await res.text();
    if (Buffer.byteLength(text, "utf-8") > maxBytes) {
      throw new Error("Resposta remota excede o limite de tamanho permitido.");
    }
    return text;
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          throw new Error("Resposta remota excede o limite de tamanho permitido.");
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks).toString("utf-8");
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

let cachedBaseNamesSorted: string[] | null = null;

/**
 * Lista todos os nomes oficiais de Bases do PoE 2 ordenados do mais longo para o mais curto,
 * para extrair o `baseTypeEn` exato de itens Mágicos (ex: "Coercive Rattling Sceptre of the Taskmaster" -> "Rattling Sceptre").
 */
function getSortedBaseNames(): string[] {
  if (cachedBaseNamesSorted) return cachedBaseNamesSorted;
  const catalog = loadMergedPoe2Catalog();
  const names = new Set<string>();
  for (const item of catalog.items) {
    if (item.type === "base" && item.nameEn.length >= 3) {
      names.add(item.nameEn.trim());
    }
  }
  cachedBaseNamesSorted = Array.from(names).sort((a, b) => b.length - a.length);
  return cachedBaseNamesSorted;
}

function inferBaseTypeFromMagicName(magicName: string): string {
  const lower = magicName.toLowerCase();
  const baseNames = getSortedBaseNames();
  for (const base of baseNames) {
    const escaped = base.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, "i").test(lower)) {
      return base;
    }
  }
  return magicName;
}

function parseSinglePobItemBlock(
  rawBlock: string,
  slotId: string,
  slotLabelPt: string
): GearSlotRecommendation | null {
  const lines = decodeXmlEntities(rawBlock)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return null;

  let rarity: GearSlotRecommendation["rarity"] = "rare";
  let idx = 0;

  if (/^Rarity:\s*/i.test(lines[0])) {
    const r = lines[0].replace(/^Rarity:\s*/i, "").trim().toLowerCase();
    if (r === "unique" || r === "rare" || r === "magic" || r === "normal") {
      rarity = r;
    }
    idx = 1;
  }

  const line1 = lines[idx] ?? "";
  const line2 = lines[idx + 1] ?? "";
  let itemNameEn = line1;
  let baseTypeEn = line1;
  let bodyStart = idx + 1;

  // Em itens RARE e UNIQUE do PoB, linha 1 é o nome do item e linha 2 é o tipo base
  if (
    (rarity === "rare" || rarity === "unique") &&
    line2 &&
    !POB_ITEM_META_RE.test(line2) &&
    !/^Implicits:\s*\d+/i.test(line2)
  ) {
    itemNameEn = line1;
    baseTypeEn = line2;
    bodyStart = idx + 2;
  } else if (rarity === "magic") {
    itemNameEn = line1;
    baseTypeEn = inferBaseTypeFromMagicName(line1);
    bodyStart = idx + 1;
  } else {
    itemNameEn = line1;
    baseTypeEn = line1;
    bodyStart = idx + 1;
  }

  let remainingImplicits = 0;
  const implicitsPt: string[] = [];
  const explicitsPt: string[] = [];
  const propertiesLines: string[] = [];
  const runeLines: string[] = [];

  for (let i = bodyStart; i < lines.length; i++) {
    const rawLine = lines[i];
    const impMatch = /^Implicits:\s*(\d+)/i.exec(rawLine);
    if (impMatch) {
      remainingImplicits = Number(impMatch[1]) || 0;
      continue;
    }

    // Preserva propriedades defensivas/espírito úteis
    if (/^(Armour|Evasion|Energy Shield|Spirit|Charm Slots|Block Chance):\s*\d+/i.test(rawLine)) {
      propertiesLines.push(rawLine);
      continue;
    }

    if (POB_ITEM_META_RE.test(rawLine)) continue;
    // Ignora tags XML internas do PoB como <ModRange range="0.5" id="1"/>
    if (/^<[^>]+>$/.test(rawLine)) continue;

    // Runas / Soul Cores engastadas no PoB vêm com tag {rune}
    const isRuneMod = /\{rune\}/i.test(rawLine);
    const clean = rawLine
      .replace(/<[^>]+>/g, "")
      .replace(/\{[^}]+\}/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (!clean) continue;

    if (isRuneMod) {
      runeLines.push(clean);
      continue;
    }

    if (remainingImplicits > 0) {
      implicitsPt.push(clean);
      remainingImplicits--;
    } else {
      explicitsPt.push(clean);
    }
  }

  const finalExplicits = (
    explicitsPt.length > 0 ? explicitsPt : propertiesLines
  ).map(translateItemModToPt);
  const translatedImplicits = implicitsPt.map(translateItemModToPt);
  const translatedRune =
    runeLines.length > 0
      ? translateRuneSummaryToPt(runeLines.join(" • "))
      : undefined;

  const translated = resolveOfficialItemNamePt({
    nameEn: itemNameEn,
    baseTypeEn,
    rarity,
  });

  return {
    slotId,
    slotLabelPt,
    itemNamePt: translated.namePt || itemNameEn,
    itemNameEn,
    baseTypeEn: translated.baseTypeEn || baseTypeEn,
    rarity,
    ...(translatedRune ? { runePt: translatedRune } : {}),
    priorityStatsPt: [],
    ...(translatedImplicits.length > 0
      ? { implicitsPt: translatedImplicits }
      : {}),
    explicitsPt: finalExplicits,
  };
}

function decodePob2ToXml(pobCodeOrXml: string): string {
  const trimmed = pobCodeOrXml.trim();
  if (trimmed.startsWith("<")) {
    return trimmed;
  }
  const normalizedB64 = trimmed
    .replace(/\s+/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  try {
    return inflateSync(Buffer.from(normalizedB64, "base64url"), {
      maxOutputLength: MAX_INFLATE_OUTPUT_BYTES,
    }).toString("utf-8");
  } catch {
    throw new Error(
      "Código PoB2 inválido, corrompido ou grande demais. Verifique se copiou o código completo ou o link correto."
    );
  }
}

/**
 * Decodifica um código PoB2 (Base64 padrão ou Base64url + zlib) ou XML bruto e extrai
 * todos os equipamentos do ItemSet ativo mapeados para os slots do GearPlannerEditor.
 */
export function parsePob2CodeToGearSlots(pobCodeOrXml: string): {
  gearSlots: GearSlotRecommendation[];
  activeSetTitle?: string;
} {
  const xml = decodePob2ToXml(pobCodeOrXml);

  const itemsSection = /<Items([^>]*)>([\s\S]*?)<\/Items>/.exec(xml);
  if (!itemsSection) {
    throw new Error("O código PoB2 não contém uma seção <Items> válida.");
  }

  const itemsAttrs = itemsSection[1];
  const itemsBody = itemsSection[2];
  const activeSetId =
    /activeItemSet="(\d+)"/.exec(itemsAttrs)?.[1] ?? "1";

  // Mapeia todos os <Item id="...">
  const itemsById = new Map<string, string>();
  for (const m of itemsBody.matchAll(/<Item\s+id="(\d+)"[^>]*>([\s\S]*?)<\/Item>/g)) {
    itemsById.set(m[1], m[2]);
  }

  // Encontra o <ItemSet> ativo (ou o primeiro disponível)
  const itemSets = [
    ...itemsBody.matchAll(/<ItemSet([^>]*)>([\s\S]*?)<\/ItemSet>/g),
  ];
  const targetSet =
    itemSets.find((s) => new RegExp(`id="${activeSetId}"`).test(s[1])) ??
    itemSets[0];

  const activeSetTitle = targetSet
    ? /title="([^"]+)"/.exec(targetSet[1])?.[1]
    : undefined;

  const slotSource = targetSet ? targetSet[2] : itemsBody;
  const gearSlots: GearSlotRecommendation[] = [];
  const seenSlots = new Set<string>();

  for (const sm of slotSource.matchAll(/<Slot\b([^>]*?)\/?\s*>/g)) {
    const attrs = sm[1];
    const nameMatch = /\bname="([^"]+)"/i.exec(attrs);
    const idMatch = /\bitemId="(\d+)"/i.exec(attrs);
    if (!nameMatch || !idMatch) continue;

    const slotName = nameMatch[1].trim().toLowerCase();
    const itemId = idMatch[1];
    if (itemId === "0") continue;

    const mapped = POB_SLOT_TO_CANONICAL[slotName];
    if (!mapped || seenSlots.has(mapped.slotId)) continue;

    const rawItem = itemsById.get(itemId);
    if (!rawItem) continue;

    const parsed = parseSinglePobItemBlock(
      rawItem,
      mapped.slotId,
      mapped.labelPt
    );
    if (parsed) {
      seenSlots.add(mapped.slotId);
      gearSlots.push(parsed);
    }
  }

  return { gearSlots, activeSetTitle };
}

function tryParseGearFromJsonPayload(
  rawText: string
): { gearSlots: GearSlotRecommendation[]; pobCode?: string } | null {
  const trimmed = rawText.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return null;

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      // Algumas APIs (ex.: Maxroll / wrappers) podem devolver { pobCode: "..." } ou { code: "..." }
      const nestedCode =
        typeof obj.pobCode === "string"
          ? obj.pobCode
          : typeof obj.code === "string"
            ? obj.code
            : typeof obj.pob === "string"
              ? obj.pob
              : null;
      if (nestedCode && nestedCode.trim().length >= 10) {
        return { gearSlots: [], pobCode: nestedCode.trim() };
      }

      // JSON no formato .build oficial ou exportação do GuiaBuild
      try {
        const buildParsed = parseOfficialPoe2BuildJson(trimmed);
        if (buildParsed.normalizedInventorySlots.length > 0) {
          return { gearSlots: buildParsed.normalizedInventorySlots };
        }
      } catch {
        // segue para tentativa genérica abaixo
      }
    }

    if (Array.isArray(parsed)) {
      const slots = parsed
        .map((entry) => normalizeImportedGearSlot(entry))
        .filter((s): s is GearSlotRecommendation => s !== null);
      if (slots.length > 0) return { gearSlots: slots };
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchFirstSuccessfulRawPayload(
  urls: string[],
  siteLabel: string
): Promise<string> {
  let lastStatus = 0;
  for (const initialUrl of urls) {
    try {
      let currentUrl = initialUrl;
      let res: Response | null = null;

      for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
        if (!isAllowedRemoteUrl(currentUrl)) {
          res = null;
          lastStatus = 403;
          break;
        }
        const attempt = await fetch(currentUrl, {
          headers: FETCH_HEADERS,
          redirect: "manual",
          signal: AbortSignal.timeout(12_000),
        });
        if (
          attempt.status >= 300 &&
          attempt.status < 400 &&
          attempt.headers.get("location")
        ) {
          const nextUrl = new URL(
            attempt.headers.get("location")!,
            currentUrl
          ).toString();
          currentUrl = nextUrl;
          continue;
        }
        res = attempt;
        break;
      }

      if (!res || !res.ok) {
        if (res) lastStatus = res.status;
        continue;
      }
      const text = (
        await readResponseTextLimited(res, MAX_REMOTE_PAYLOAD_BYTES)
      ).trim();
      if (!text || /^<!doctype html|^<html/i.test(text)) {
        lastStatus = 422;
        continue;
      }
      return text;
    } catch {
      lastStatus = 502;
    }
  }
  throw new Error(
    `Não foi possível baixar o código PoB2 de ${siteLabel}${
      lastStatus ? ` (HTTP ${lastStatus})` : ""
    }. Verifique se o link é público e está correto.`
  );
}

function getUnsupportedGuideHint(urlStr: string): string | null {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase();
    const p = parsed.pathname.toLowerCase();

    if (host.includes("mobalytics.gg")) {
      return "Links de página do Mobalytics não expõem API pública de equipamentos. No Mobalytics, exporte o arquivo .build ou copie o código PoB2 da build e cole aqui.";
    }
    if (host.includes("maxroll.gg") && !p.includes("/pob/")) {
      return "Para importar do Maxroll, use o link do widget PoB (ex.: https://maxroll.gg/poe2/pob/...) ou copie o código PoB2 diretamente no botão Export do guia.";
    }
    if (host.includes("poe2planner") || host.includes("poeplanner.com")) {
      return "Links de página do PoEPlanner não expõem equipamentos em formato raw. Exporte o código PoB2 ou o arquivo .build no planner e cole aqui.";
    }
    if (host.includes("poe.ninja") && !p.includes("/pob/")) {
      return "Para importar do poe.ninja, clique no botão 'Copy PoB link' / 'Export PoB' no personagem (formato https://poe.ninja/poe2/pob/...) ou cole o código PoB2.";
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Aceita URLs dos principais sites de PoB2 (poe.ninja, Maxroll, pobb.in, pob.codes, poe2db.tw,
 * Pastebin, Rentry, GitHub Gist/Raw, protocolo pob://), código PoB2 direto (Base64/XML) ou JSON .build.
 */
export async function importGearSlotsFromPoeNinjaOrPob(input: string): Promise<{
  gearSlots: GearSlotRecommendation[];
  sourceUrl?: string;
  sourceLabel: string;
  activeSetTitle?: string;
}> {
  const trimmed = input.trim();

  // 1. Verifica se é JSON (.build ou array de itens) colado diretamente
  const directJson = tryParseGearFromJsonPayload(trimmed);
  if (directJson) {
    if (directJson.pobCode) {
      const { gearSlots, activeSetTitle } = parsePob2CodeToGearSlots(
        directJson.pobCode
      );
      return { gearSlots, activeSetTitle, sourceLabel: "Código PoB2" };
    }
    return { gearSlots: directJson.gearSlots, sourceLabel: "JSON .build" };
  }

  // 2. Verifica correspondência com os sites oficiais de PoB2 (incluindo protocolo pob://)
  for (const site of POB_IMPORT_SITES) {
    for (const pattern of site.patterns) {
      const match = pattern.exec(trimmed);
      if (match?.[1]) {
        const buildId = match[1].trim();
        const rawPayload = await fetchFirstSuccessfulRawPayload(
          site.buildDownloadUrls(buildId),
          site.label
        );

        const maybeJson = tryParseGearFromJsonPayload(rawPayload);
        if (maybeJson) {
          if (maybeJson.pobCode) {
            const { gearSlots, activeSetTitle } = parsePob2CodeToGearSlots(
              maybeJson.pobCode
            );
            return {
              gearSlots,
              activeSetTitle,
              sourceUrl: site.buildSourceUrl(buildId),
              sourceLabel: site.label,
            };
          }
          return {
            gearSlots: maybeJson.gearSlots,
            sourceUrl: site.buildSourceUrl(buildId),
            sourceLabel: site.label,
          };
        }

        const { gearSlots, activeSetTitle } =
          parsePob2CodeToGearSlots(rawPayload);
        return {
          gearSlots,
          activeSetTitle,
          sourceUrl: site.buildSourceUrl(buildId),
          sourceLabel: site.label,
        };
      }
    }
  }

  // 3. Se parece uma URL, verifica se é raw confiável (GitHub Raw/Gist) ou orienta sobre sites sem raw público
  if (/^https?:\/\//i.test(trimmed)) {
    const hint = getUnsupportedGuideHint(trimmed);
    if (hint) {
      throw new Error(hint);
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(trimmed);
    } catch {
      throw new Error("URL inválida. Verifique o link informado.");
    }

    if (
      parsedUrl.protocol === "https:" &&
      (!parsedUrl.port || parsedUrl.port === "443") &&
      DIRECT_RAW_HOSTS.has(parsedUrl.hostname.toLowerCase())
    ) {
      const rawPayload = await fetchFirstSuccessfulRawPayload(
        [trimmed],
        parsedUrl.hostname
      );
      const maybeJson = tryParseGearFromJsonPayload(rawPayload);
      if (maybeJson) {
        if (maybeJson.pobCode) {
          const { gearSlots, activeSetTitle } = parsePob2CodeToGearSlots(
            maybeJson.pobCode
          );
          return {
            gearSlots,
            activeSetTitle,
            sourceUrl: trimmed,
            sourceLabel: parsedUrl.hostname,
          };
        }
        return {
          gearSlots: maybeJson.gearSlots,
          sourceUrl: trimmed,
          sourceLabel: parsedUrl.hostname,
        };
      }
      const { gearSlots, activeSetTitle } =
        parsePob2CodeToGearSlots(rawPayload);
      return {
        gearSlots,
        activeSetTitle,
        sourceUrl: trimmed,
        sourceLabel: parsedUrl.hostname,
      };
    }

    throw new Error(
      "Site não suportado diretamente por URL. Use links de poe.ninja, pobb.in, maxroll.gg/poe2/pob, pob.codes, poe2db.tw, Pastebin, Rentry, GitHub Raw ou cole o código PoB2."
    );
  }

  // 4. Caso padrão: código PoB2 bruto (Base64 / XML)
  const { gearSlots, activeSetTitle } = parsePob2CodeToGearSlots(trimmed);
  return { gearSlots, activeSetTitle, sourceLabel: "Código PoB2" };
}

function getXmlAttr(attrs: string, name: string): string {
  const m = new RegExp(`\\b${name}="([^"]*)"`, "i").exec(attrs);
  return m ? decodeXmlEntities(m[1]).trim() : "";
}

function parsePob2XmlToFullBuild(
  pobCodeOrXml: string,
  meta: {
    customName?: string;
    sourceLabel: string;
    sourceUrl?: string;
  }
): {
  buildJson: Poe2BuildFileSchema;
  activeSetTitle?: string;
  level?: number;
} {
  const xml = decodePob2ToXml(pobCodeOrXml);

  // 1. <Build ...> (Classe, Ascendência, Nível)
  const buildMatch = /<Build\b([^>]*)>/i.exec(xml);
  const buildAttrs = buildMatch?.[1] ?? "";
  const rawClassName = getXmlAttr(buildAttrs, "className");
  const rawAscName = getXmlAttr(buildAttrs, "ascendClassName");
  const ascendancyName =
    rawAscName && rawAscName.toLowerCase() !== "none" ? rawAscName : "";
  const levelNum = Number(getXmlAttr(buildAttrs, "level")) || undefined;

  // 2. <Tree ...> -> <Spec ...> ativo (Passivas + Escolhas de Atributos STR/DEX/INT)
  const passives: Poe2BuildPassiveEntry[] = [];
  const treeMatch = /<Tree\b([^>]*)>([\s\S]*?)<\/Tree>/i.exec(xml);
  if (treeMatch) {
    const activeSpecIdx = Math.max(
      1,
      Number(getXmlAttr(treeMatch[1], "activeSpec")) || 1
    );
    const specs = [
      ...treeMatch[2].matchAll(/<Spec\b([^>]*)>([\s\S]*?)<\/Spec>/gi),
    ];
    const targetSpec = specs[activeSpecIdx - 1] ?? specs[0];
    if (targetSpec) {
      const specAttrs = targetSpec[1];
      const specBody = targetSpec[2];
      const nodesStr = getXmlAttr(specAttrs, "nodes");

      const attrByNodeId = new Map<string, "STR" | "DEX" | "INT">();
      const attrOverrideMatch = /<AttributeOverride\b([^>]*)\/?\s*>/i.exec(
        specBody
      );
      if (attrOverrideMatch) {
        const oa = attrOverrideMatch[1];
        for (const id of getXmlAttr(oa, "strNodes").split(",")) {
          if (id.trim()) attrByNodeId.set(id.trim(), "STR");
        }
        for (const id of getXmlAttr(oa, "dexNodes").split(",")) {
          if (id.trim()) attrByNodeId.set(id.trim(), "DEX");
        }
        for (const id of getXmlAttr(oa, "intNodes").split(",")) {
          if (id.trim()) attrByNodeId.set(id.trim(), "INT");
        }
      }

      const seenNodes = new Set<string>();
      for (const rawId of nodesStr.split(",")) {
        const nodeId = rawId.trim();
        if (!nodeId || seenNodes.has(nodeId)) continue;
        seenNodes.add(nodeId);
        const attr = attrByNodeId.get(nodeId);
        const attrNote =
          attr === "STR"
            ? "+5 Strength"
            : attr === "DEX"
              ? "+5 Dexterity"
              : attr === "INT"
                ? "+5 Intelligence"
                : undefined;
        passives.push(
          attrNote ? { id: nodeId, additional_text: attrNote } : { id: nodeId }
        );
      }
    }
  }

  // 3. <Skills ...> -> <SkillSet ...> ativo (Habilidades Ativas + Gemas de Suporte)
  const skills: Poe2BuildSkillEntry[] = [];
  const skillsMatch = /<Skills\b([^>]*)>([\s\S]*?)<\/Skills>/i.exec(xml);
  if (skillsMatch) {
    const activeSkillSetId =
      getXmlAttr(skillsMatch[1], "activeSkillSet") || "1";
    const skillSets = [
      ...skillsMatch[2].matchAll(/<SkillSet\b([^>]*)>([\s\S]*?)<\/SkillSet>/gi),
    ];
    const targetSkillSet =
      skillSets.find(
        (s) => getXmlAttr(s[1], "id") === activeSkillSetId
      ) ?? skillSets[0];
    const skillSource = targetSkillSet ? targetSkillSet[2] : skillsMatch[2];

    for (const sk of skillSource.matchAll(
      /<Skill\b([^>]*)>([\s\S]*?)<\/Skill>/gi
    )) {
      const skAttrs = sk[1];
      if (getXmlAttr(skAttrs, "enabled").toLowerCase() === "false") continue;

      const activeGems: string[] = [];
      const supportGems: Array<{ id: string }> = [];

      for (const gm of sk[2].matchAll(/<Gem\b([^>]*)\/?\s*>/gi)) {
        const gmAttrs = gm[1];
        if (getXmlAttr(gmAttrs, "enabled").toLowerCase() === "false") continue;
        const gemId = getXmlAttr(gmAttrs, "gemId");
        const nameSpec = getXmlAttr(gmAttrs, "nameSpec");
        const skillId = getXmlAttr(gmAttrs, "skillId");
        const resolvedId = gemId || nameSpec || skillId;
        if (!resolvedId || isInternalNonGemSkill(resolvedId)) continue;

        const isSupport =
          /SupportGem/i.test(gemId) ||
          /^Support/i.test(skillId) ||
          /\bSupport\b/i.test(nameSpec);

        if (isSupport) {
          supportGems.push({ id: resolvedId });
        } else {
          activeGems.push(resolvedId);
        }
      }

      if (activeGems.length > 0) {
        const primary = activeGems[0];
        skills.push(
          supportGems.length > 0
            ? { id: primary, support_skills: supportGems }
            : { id: primary }
        );
        // Caso o grupo tenha mais de uma skill ativa no mesmo socket group
        for (let i = 1; i < activeGems.length; i++) {
          skills.push({ id: activeGems[i] });
        }
      }
    }
  }

  // 4. <Items ...> (Equipamentos do ItemSet ativo)
  let gearSlots: GearSlotRecommendation[] = [];
  let activeSetTitle: string | undefined;
  if (/<Items\b/i.test(xml)) {
    const parsedItems = parsePob2CodeToGearSlots(xml);
    gearSlots = parsedItems.gearSlots;
    activeSetTitle = parsedItems.activeSetTitle;
  }

  if (
    passives.length === 0 &&
    skills.length === 0 &&
    gearSlots.length === 0
  ) {
    throw new Error(
      `Nenhuma passiva, gema ou equipamento válido foi encontrado no PoB2 (${meta.sourceLabel}).`
    );
  }

  const labelRole = ascendancyName || rawClassName || "Build PoE 2";
  const levelSuffix = levelNum ? ` (Nv. ${levelNum})` : "";
  const resolvedName =
    meta.customName?.trim() || `${labelRole}${levelSuffix} — ${meta.sourceLabel}`;

  const buildJson: Poe2BuildFileSchema = {
    name: resolvedName,
    author: meta.sourceLabel,
    ...(meta.sourceUrl ? { link: meta.sourceUrl } : {}),
    ...(rawClassName ? { class: rawClassName } : {}),
    ...(ascendancyName ? { ascendancy: ascendancyName } : {}),
    passives,
    skills,
    inventory_slots: gearSlots,
    active_act: "act1",
    build_mode: "single",
    progression_status: "completed",
  };

  return { buildJson, activeSetTitle, level: levelNum };
}

/**
 * Importa uma build COMPLETA (Árvore Passiva + Atributos + Gemas/Habilidades + Equipamentos)
 * a partir de qualquer link suportado (poe.ninja, Maxroll, pobb.in, pob.codes, poe2db.tw,
 * Pastebin, Rentry, GitHub Raw, pob://), código PoB2 bruto/XML ou JSON .build.
 */
export async function importFullBuildFromPobOrUrl(
  input: string,
  customName?: string
): Promise<{
  buildJson: Poe2BuildFileSchema;
  sourceUrl?: string;
  sourceLabel: string;
  activeSetTitle?: string;
  level?: number;
}> {
  const trimmed = input.trim();

  // 1. JSON .build direto ou JSON wrapper { code / pobCode }
  const directJson = tryParseGearFromJsonPayload(trimmed);
  if (directJson) {
    if (directJson.pobCode) {
      const full = parsePob2XmlToFullBuild(directJson.pobCode, {
        customName,
        sourceLabel: "Código PoB2",
      });
      return { ...full, sourceLabel: "Código PoB2" };
    }
    const parsedBuild = parseOfficialPoe2BuildJson(trimmed, customName);
    return {
      buildJson: parsedBuild.rawBuildJson,
      sourceLabel: "JSON .build",
    };
  }

  // 2. Sites oficiais de PoB2 (inclui pob://)
  for (const site of POB_IMPORT_SITES) {
    for (const pattern of site.patterns) {
      const match = pattern.exec(trimmed);
      if (match?.[1]) {
        const buildId = match[1].trim();
        const sourceUrl = site.buildSourceUrl(buildId);
        const rawPayload = await fetchFirstSuccessfulRawPayload(
          site.buildDownloadUrls(buildId),
          site.label
        );

        const maybeJson = tryParseGearFromJsonPayload(rawPayload);
        if (maybeJson) {
          if (maybeJson.pobCode) {
            const full = parsePob2XmlToFullBuild(maybeJson.pobCode, {
              customName,
              sourceLabel: site.label,
              sourceUrl,
            });
            return { ...full, sourceUrl, sourceLabel: site.label };
          }
          const parsedBuild = parseOfficialPoe2BuildJson(rawPayload, customName);
          return {
            buildJson: parsedBuild.rawBuildJson,
            sourceUrl,
            sourceLabel: site.label,
          };
        }

        const full = parsePob2XmlToFullBuild(rawPayload, {
          customName,
          sourceLabel: site.label,
          sourceUrl,
        });
        return { ...full, sourceUrl, sourceLabel: site.label };
      }
    }
  }

  // 3. URL raw direta (GitHub Raw / Gist) ou orientação para páginas de guia
  if (/^https?:\/\//i.test(trimmed)) {
    const hint = getUnsupportedGuideHint(trimmed);
    if (hint) {
      throw new Error(hint);
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(trimmed);
    } catch {
      throw new Error("URL inválida. Verifique o link informado.");
    }

    if (
      parsedUrl.protocol === "https:" &&
      (!parsedUrl.port || parsedUrl.port === "443") &&
      DIRECT_RAW_HOSTS.has(parsedUrl.hostname.toLowerCase())
    ) {
      const rawPayload = await fetchFirstSuccessfulRawPayload(
        [trimmed],
        parsedUrl.hostname
      );
      const maybeJson = tryParseGearFromJsonPayload(rawPayload);
      if (maybeJson) {
        if (maybeJson.pobCode) {
          const full = parsePob2XmlToFullBuild(maybeJson.pobCode, {
            customName,
            sourceLabel: parsedUrl.hostname,
            sourceUrl: trimmed,
          });
          return { ...full, sourceUrl: trimmed, sourceLabel: parsedUrl.hostname };
        }
        const parsedBuild = parseOfficialPoe2BuildJson(rawPayload, customName);
        return {
          buildJson: parsedBuild.rawBuildJson,
          sourceUrl: trimmed,
          sourceLabel: parsedUrl.hostname,
        };
      }
      const full = parsePob2XmlToFullBuild(rawPayload, {
        customName,
        sourceLabel: parsedUrl.hostname,
        sourceUrl: trimmed,
      });
      return { ...full, sourceUrl: trimmed, sourceLabel: parsedUrl.hostname };
    }

    throw new Error(
      "Site não suportado diretamente por URL. Use links de poe.ninja, pobb.in, maxroll.gg/poe2/pob, pob.codes, poe2db.tw, Pastebin, Rentry, GitHub Raw ou cole o código PoB2 / JSON."
    );
  }

  // 4. Código PoB2 bruto ou XML
  const full = parsePob2XmlToFullBuild(trimmed, {
    customName,
    sourceLabel: "Código PoB2",
  });
  return { ...full, sourceLabel: "Código PoB2" };
}
