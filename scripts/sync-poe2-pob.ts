/**
 * Sincroniza Itens Únicos, Gemas Ativas, Suportes, Runas/Soul Cores e Itens Base do Path of Exile 2
 * diretamente do repositório comunitário PathOfBuilding-PoE2:
 * https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2
 *
 * Usa `Gems.lua` como fonte de verdade para Gemas/Suportes (eliminando sub-skills internas),
 * resolve variantes atuais (`Variant: Current`) para Uniques, e extrai atributos completos
 * de Bases (Dano, Crítico, APS, Armadura, Evasão, ES, Bloqueio, Requisitos, Implicits).
 *
 * Uso: npm run sync:pob
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

interface GitHubContentEntry {
  name: string;
  type: "file" | "dir";
  download_url: string | null;
}

export interface SyncedPobEntity {
  id: string;
  type: "unique" | "gem" | "support" | "rune" | "base";
  nameEn: string;
  baseTypeEn?: string;
  category: string;
  rarity: "normal" | "magic" | "unique" | "gem";
  attribute?: "STR" | "DEX" | "INT" | "SPIRIT";
  tags?: string[];
  properties?: string[];
  requirements?: string;
  implicits?: string[];
  explicits: string[];
  spiritCost?: number;
  iconPath?: string;
}

export interface SyncedPobCatalogFile {
  source: string;
  syncedAt: string;
  counts: {
    uniques: number;
    gems: number;
    supports: number;
    runes: number;
    bases: number;
  };
  items: SyncedPobEntity[];
}

const REPO = "PathOfBuildingCommunity/PathOfBuilding-PoE2";
const RAW_BASE = `https://raw.githubusercontent.com/${REPO}/dev/src/Data`;
const GH_HEADERS: Record<string, string> = {
  "User-Agent": "Poe2-GuiaBuild-Sync/2.0",
  Accept: "application/vnd.github+json",
};

if (process.env.GITHUB_TOKEN) {
  GH_HEADERS.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

async function listDir(subpath: string): Promise<GitHubContentEntry[]> {
  const url = `https://api.github.com/repos/${REPO}/contents/${subpath}`;
  const res = await fetch(url, { headers: GH_HEADERS });
  if (!res.ok) {
    throw new Error(`GitHub API retornou ${res.status} para ${subpath}`);
  }
  const data = (await res.json()) as GitHubContentEntry[];
  return data.filter((f) => f.type === "file" && f.name.endsWith(".lua"));
}

async function fetchText(url: string, retries = 4): Promise<string> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, {
      headers: { "User-Agent": "Poe2-GuiaBuild-Sync/2.0" },
    });
    if (res.ok) return res.text();
    if (res.status === 429 || res.status >= 500) {
      const waitMs = 1200 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    throw new Error(`Falha ao baixar ${url} (${res.status})`);
  }
  throw new Error(`Falha ao baixar ${url} após ${retries} tentativas (429)`);
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function stripPobTags(line: string): string {
  return line
    .replace(/\{[^}]+\}/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function matchesVariant(line: string, targetVariant: number): boolean {
  const m = /\{variant:([0-9,]+)\}/.exec(line);
  if (!m) return true;
  const nums = m[1].split(",").map((s) => Number(s.trim()));
  return nums.includes(targetVariant);
}

function matchesVersion(line: string, maxVersion: number): boolean {
  const m = /\{version:([0-9,]+)\}/.exec(line);
  if (!m) return true;
  const nums = m[1].split(",").map((s) => Number(s.trim()));
  return nums.includes(maxVersion);
}

// ============================================================
// 1. UNIQUES (resolve Variant: Current, separa Implicits, Reqs e Explicits)
// ============================================================
function parseUniquesLua(content: string, filename: string): SyncedPobEntity[] {
  const category = filename.replace(/\.lua$/i, "");
  const results: SyncedPobEntity[] = [];
  const blockRegex = /\[\[([\s\S]*?)\]\]/g;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(content)) !== null) {
    const rawLines = match[1]
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (rawLines.length < 2) continue;

    const nameEn = stripPobTags(rawLines[0]);
    if (!nameEn || nameEn.startsWith("Variant:")) continue;

    // Descobre quantas variantes existem e qual é a atual (última)
    const variantLines = rawLines.filter((l) => l.startsWith("Variant:"));
    const targetVariant = variantLines.length > 0 ? variantLines.length : 1;

    // Descobre maior versão se houver {version:...}
    let maxVersion = 1;
    for (const l of rawLines) {
      const vm = /\{version:([0-9,]+)\}/.exec(l);
      if (vm) {
        for (const n of vm[1].split(",").map(Number)) {
          if (n > maxVersion) maxVersion = n;
        }
      }
    }

    // Filtra linhas pela variante atual e versão atual
    const activeLines = rawLines
      .slice(1)
      .filter(
        (l) =>
          matchesVariant(l, targetVariant) && matchesVersion(l, maxVersion)
      );

    // Encontra baseTypeEn (primeira linha que não é metadado)
    let baseTypeEn = "";
    let bodyStartIdx = 0;
    for (let i = 0; i < activeLines.length; i++) {
      const clean = stripPobTags(activeLines[i]);
      if (
        !clean ||
        /^(Variant:|Version:|Selected Variant|Has Alt Variant|Source:|League:|Implicits:|Requires |Item Level:|Sockets:|Quality:|Radius:)/i.test(
          clean
        )
      ) {
        continue;
      }
      baseTypeEn = clean;
      bodyStartIdx = i + 1;
      break;
    }

    let implicitCount = 0;
    let remainingImplicits = 0;
    const implicits: string[] = [];
    const explicits: string[] = [];
    const reqParts: string[] = [];
    let socketsInfo: string | null = null;

    for (let i = bodyStartIdx; i < activeLines.length; i++) {
      const raw = activeLines[i];
      const clean = stripPobTags(raw);
      if (!clean) continue;

      if (
        /^(Variant:|Version:|Selected Variant|Has Alt Variant|Source:|League:|Item Level:|Quality:|Radius:)/i.test(
          clean
        )
      ) {
        continue;
      }

      const impHeader = /^Implicits:\s*(\d+)/i.exec(clean);
      if (impHeader) {
        implicitCount = Number(impHeader[1]) || 0;
        remainingImplicits = implicitCount;
        continue;
      }

      if (/^Requires /i.test(clean)) {
        reqParts.push(clean);
        continue;
      }

      const sockMatch = /^Sockets:\s*(.+)$/i.exec(clean);
      if (sockMatch) {
        const tokens = sockMatch[1].trim().split(/\s+/).filter(Boolean);
        if (tokens.length > 0 && tokens.every((t) => t === "J")) {
          socketsInfo = `Has ${tokens.length} Jewel Sockets`;
        }
        continue;
      }

      if (remainingImplicits > 0) {
        implicits.push(clean);
        remainingImplicits--;
      } else {
        explicits.push(clean);
      }
    }

    if (socketsInfo && !explicits.some((e) => /jewel socket/i.test(e))) {
      explicits.unshift(socketsInfo);
    }

    results.push({
      id: `pob-u-${slugify(nameEn)}`,
      type: "unique",
      nameEn,
      baseTypeEn: baseTypeEn || category,
      category,
      rarity: "unique",
      requirements: reqParts.length > 0 ? reqParts.join(", ") : undefined,
      implicits: implicits.length > 0 ? implicits : undefined,
      explicits,
    });
  }
  return results;
}

// ============================================================
// 2. SKILLS + GEMS.LUA (fonte de verdade para Gemas Ativas e Suportes)
// ============================================================
interface ParsedSkillDetail {
  id: string;
  name?: string;
  description?: string;
  support: boolean;
  castTime?: number;
  cooldown?: number;
  spiritCost?: number;
  manaCost?: number;
  manaMultiplier?: number;
  baseMultiplier?: number;
  critChance?: number;
  weaponTypes?: string[];
  iconPath?: string;
}

function unescapeLuaString(s: string): string {
  return s
    .replace(/\\n/g, "\n")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\")
    .trim();
}

function parseSkillsMap(content: string, map: Map<string, ParsedSkillDetail>) {
  const skillRegex =
    /skills\["([^"]+)"\]\s*=\s*\{([\s\S]*?)(?=\nskills\["|\nreturn\s|$)/g;
  let match: RegExpExecArray | null;

  while ((match = skillRegex.exec(content)) !== null) {
    const id = match[1];
    const block = match[2];

    const nameMatch = /\bname\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(block);
    const descMatch = /\bdescription\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(block);
    const support = /\bsupport\s*=\s*true/.test(block);
    const castMatch = /\bcastTime\s*=\s*([0-9.]+)/.exec(block);
    const cdMatch = /\bcooldown\s*=\s*([0-9.]+)/.exec(block);
    const spiritMatch =
      /\bspiritReservationFlat\s*=\s*(\d+)/.exec(block) ??
      /\bspiritReservation\s*=\s*(\d+)/.exec(block);
    const manaMultMatch = /\bmanaMultiplier\s*=\s*(-?\d+)/.exec(block);
    const critMatch = /\bcritChance\s*=\s*([0-9.]+)/.exec(block);
    const baseMultMatch = /\bbaseMultiplier\s*=\s*([0-9.]+)/.exec(block);
    const iconMatch = /\bicon\s*=\s*"([^"]+)"/.exec(block);
    const iconPath = iconMatch?.[1]
      ? iconMatch[1].replace(/\.dds$/i, ".webp")
      : undefined;

    // Tenta pegar custo de mana do nível 1
    const lvl1Match = /\[1\]\s*=\s*\{([^\n]+)\}/.exec(block);
    let manaCost: number | undefined;
    if (lvl1Match) {
      const mCost = /Mana\s*=\s*(\d+)/.exec(lvl1Match[1]);
      if (mCost) manaCost = Number(mCost[1]);
    }

    map.set(id, {
      id,
      name: nameMatch ? unescapeLuaString(nameMatch[1]) : undefined,
      description: descMatch ? unescapeLuaString(descMatch[1]) : undefined,
      support,
      castTime: castMatch ? Number(castMatch[1]) : undefined,
      cooldown: cdMatch ? Number(cdMatch[1]) : undefined,
      spiritCost: spiritMatch ? Number(spiritMatch[1]) : undefined,
      manaCost,
      manaMultiplier: manaMultMatch ? Number(manaMultMatch[1]) : undefined,
      baseMultiplier: baseMultMatch ? Number(baseMultMatch[1]) : undefined,
      critChance: critMatch ? Number(critMatch[1]) : undefined,
      iconPath,
    });
  }
}

function parseGemsLua(
  gemsContent: string,
  skillsMap: Map<string, ParsedSkillDetail>
): SyncedPobEntity[] {
  const results: SyncedPobEntity[] = [];
  const entryRegex =
    /\["([^"]+)"\]\s*=\s*\{([\s\S]*?)(?=\n\t\["|\n\})/g;
  let match: RegExpExecArray | null;

  while ((match = entryRegex.exec(gemsContent)) !== null) {
    const gameKey = match[1];
    const block = match[2];

    const nameMatch = /\bname\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(block);
    if (!nameMatch) continue;
    const nameEn = unescapeLuaString(nameMatch[1]);

    if (
      !nameEn ||
      nameEn.startsWith("[DNT]") ||
      nameEn.includes("<<") ||
      nameEn.includes("{") ||
      nameEn.startsWith("Default") ||
      /hidden\s*=\s*true/.test(block)
    ) {
      continue;
    }

    const grantedMatch = /\bgrantedEffectId\s*=\s*"([^"]+)"/.exec(block);
    const grantedId = grantedMatch?.[1];
    const detail = grantedId ? skillsMap.get(grantedId) : undefined;

    const isSupport =
      gameKey.includes("SupportGem") ||
      /\bsupport\s*=\s*true/.test(block) ||
      Boolean(detail?.support);

    const gemTypeMatch = /\bgemType\s*=\s*"([^"]+)"/.exec(block);
    const tagStringMatch = /\btagString\s*=\s*"([^"]+)"/.exec(block);
    const weaponReqMatch = /\bweaponRequirements\s*=\s*"([^"]+)"/.exec(block);
    const tierMatch = /\bTier\s*=\s*(\d+)/.exec(block);
    const reqStr = Number(/\breqStr\s*=\s*(\d+)/.exec(block)?.[1] ?? 0);
    const reqDex = Number(/\breqDex\s*=\s*(\d+)/.exec(block)?.[1] ?? 0);
    const reqInt = Number(/\breqInt\s*=\s*(\d+)/.exec(block)?.[1] ?? 0);

    const isSpirit =
      Boolean(detail?.spiritCost && detail.spiritCost > 0) ||
      /\bpersistent\s*=\s*true/.test(block) ||
      /\bbuff\s*=\s*true/.test(block) ||
      (gemTypeMatch?.[1] === "Buff");

    let attr: "STR" | "DEX" | "INT" | "SPIRIT" | undefined;
    if (isSpirit && !isSupport) {
      attr = "SPIRIT";
    } else if (reqStr >= reqDex && reqStr >= reqInt && reqStr > 0) {
      attr = "STR";
    } else if (reqDex >= reqStr && reqDex >= reqInt && reqDex > 0) {
      attr = "DEX";
    } else if (reqInt > 0) {
      attr = "INT";
    } else if (/\bstrength\s*=\s*true/.test(block)) {
      attr = "STR";
    } else if (/\bdexterity\s*=\s*true/.test(block)) {
      attr = "DEX";
    } else if (/\bintelligence\s*=\s*true/.test(block)) {
      attr = "INT";
    }

    const tags: string[] = [];
    if (gemTypeMatch?.[1]) tags.push(gemTypeMatch[1]);
    if (tagStringMatch?.[1]) {
      for (const t of tagStringMatch[1].split(",").map((s) => s.trim())) {
        if (t && !tags.includes(t)) tags.push(t);
      }
    }

    const properties: string[] = [];
    if (tierMatch?.[1]) {
      properties.push(`Tier ${tierMatch[1]}`);
    }
    if (detail?.spiritCost && detail.spiritCost > 0) {
      properties.push(`Reserva de Espírito: ${detail.spiritCost}`);
    }
    if (detail?.manaCost && detail.manaCost > 0) {
      properties.push(`Custo de Mana (Nv 1): ${detail.manaCost}`);
    }
    if (isSupport && detail?.manaMultiplier && detail.manaMultiplier !== 0) {
      const mult = 100 + detail.manaMultiplier;
      properties.push(`Multiplicador de Custo: ${mult}%`);
    }
    if (detail?.castTime && detail.castTime > 0 && !isSupport) {
      properties.push(`Tempo de Uso: ${detail.castTime.toFixed(2)}s`);
    }
    if (detail?.cooldown && detail.cooldown > 0) {
      properties.push(`Recarga (Cooldown): ${detail.cooldown}s`);
    }
    if (detail?.critChance && detail.critChance > 0 && !isSupport) {
      properties.push(`Chance de Crítico Base: ${detail.critChance}%`);
    }
    if (detail?.baseMultiplier && detail.baseMultiplier > 0 && !isSupport) {
      properties.push(
        `Dano de Ataque (Nv 1): ${Math.round(detail.baseMultiplier * 100)}%`
      );
    }

    const requirements = weaponReqMatch?.[1]
      ? `Requer: ${weaponReqMatch[1]}`
      : undefined;

    const explicits: string[] = [];
    if (detail?.description) {
      for (const line of detail.description.split(/\r?\n/)) {
        const clean = line.trim();
        if (clean) explicits.push(clean);
      }
    }

    if (explicits.length === 0 && tags.length > 0) {
      explicits.push(
        `${isSupport ? "Gema de Suporte" : "Gema Ativa"} (${tags.join(", ")})`
      );
    }

    results.push({
      id: `pob-${isSupport ? "sup" : "gem"}-${slugify(nameEn)}`,
      type: isSupport ? "support" : "gem",
      nameEn,
      category: isSupport
        ? "Support Gem"
        : isSpirit
          ? "Spirit Gem"
          : "Skill Gem",
      rarity: "gem",
      attribute: attr,
      tags: tags.length > 0 ? tags : undefined,
      properties: properties.length > 0 ? properties : undefined,
      requirements,
      explicits,
      spiritCost: detail?.spiritCost,
      iconPath: detail?.iconPath,
    });
  }

  return results;
}

// ============================================================
// 3. BASES (lê name = "..." e extrai TODOS os stats reais)
// ============================================================
function parseBasesLua(content: string, filename: string): SyncedPobEntity[] {
  const fallbackCategory = filename.replace(/\.lua$/i, "");
  const results: SyncedPobEntity[] = [];
  const baseRegex =
    /itemBases\["([^"]+)"\]\s*=\s*\{([\s\S]*?)(?=\nitemBases\["|\nreturn\s|$)/g;
  let match: RegExpExecArray | null;

  while ((match = baseRegex.exec(content)) !== null) {
    const key = match[1].trim();
    const block = match[2];

    if (/\bhidden\s*=\s*true/.test(block)) continue;

    // Em PoB2, a chave é "Metadata/Items/..." e o nome legível está em `name = "..."`
    const nameField = /\bname\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(block);
    const nameEn = nameField
      ? unescapeLuaString(nameField[1])
      : !key.includes("/")
        ? key
        : "";

    if (
      !nameEn ||
      nameEn.includes("/") ||
      nameEn.startsWith("[DNT]") ||
      nameEn.includes("{")
    ) {
      continue;
    }

    const typeMatch = /\btype\s*=\s*"([^"]+)"/.exec(block);
    const subTypeMatch = /\bsubType\s*=\s*"([^"]+)"/.exec(block);
    const implicitMatch = /\bimplicit\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(block);
    const itemType = typeMatch?.[1] ?? fallbackCategory;

    const implicits = implicitMatch
      ? unescapeLuaString(implicitMatch[1])
          .split(/\r?\n/)
          .map((l) => stripPobTags(l))
          .filter(Boolean)
      : [];

    const properties: string[] = [];

    // Weapon stats
    const weaponBlock = /\bweapon\s*=\s*\{([^}]+)\}/.exec(block)?.[1];
    if (weaponBlock) {
      const pMin = /PhysicalMin\s*=\s*([0-9.]+)/.exec(weaponBlock)?.[1];
      const pMax = /PhysicalMax\s*=\s*([0-9.]+)/.exec(weaponBlock)?.[1];
      if (pMin && pMax) properties.push(`Dano Físico: ${pMin}–${pMax}`);

      const fMin = /FireMin\s*=\s*([0-9.]+)/.exec(weaponBlock)?.[1];
      const fMax = /FireMax\s*=\s*([0-9.]+)/.exec(weaponBlock)?.[1];
      if (fMin && fMax) properties.push(`Dano de Fogo: ${fMin}–${fMax}`);

      const cMin = /ColdMin\s*=\s*([0-9.]+)/.exec(weaponBlock)?.[1];
      const cMax = /ColdMax\s*=\s*([0-9.]+)/.exec(weaponBlock)?.[1];
      if (cMin && cMax) properties.push(`Dano de Gelo: ${cMin}–${cMax}`);

      const lMin = /LightningMin\s*=\s*([0-9.]+)/.exec(weaponBlock)?.[1];
      const lMax = /LightningMax\s*=\s*([0-9.]+)/.exec(weaponBlock)?.[1];
      if (lMin && lMax) properties.push(`Dano de Raio: ${lMin}–${lMax}`);

      const crit = /CritChanceBase\s*=\s*([0-9.]+)/.exec(weaponBlock)?.[1];
      if (crit) properties.push(`Chance de Crítico: ${crit}%`);

      const aps = /AttackRateBase\s*=\s*([0-9.]+)/.exec(weaponBlock)?.[1];
      if (aps) properties.push(`Ataques por Segundo: ${aps}`);
    }

    // Armour stats
    const armourBlock = /\barmour\s*=\s*\{([^}]+)\}/.exec(block)?.[1];
    if (armourBlock) {
      const arm =
        /Armour\s*=\s*(\d+)/.exec(armourBlock)?.[1] ??
        /ArmourBaseMin\s*=\s*(\d+)/.exec(armourBlock)?.[1];
      const eva =
        /Evasion\s*=\s*(\d+)/.exec(armourBlock)?.[1] ??
        /EvasionBaseMin\s*=\s*(\d+)/.exec(armourBlock)?.[1];
      const es =
        /EnergyShield\s*=\s*(\d+)/.exec(armourBlock)?.[1] ??
        /EnergyShieldBaseMin\s*=\s*(\d+)/.exec(armourBlock)?.[1];
      const blk = /BlockChance\s*=\s*(\d+)/.exec(armourBlock)?.[1];
      if (blk) properties.push(`Chance de Bloqueio: ${blk}%`);
      if (arm && Number(arm) > 0) properties.push(`Armadura: ${arm}`);
      if (eva && Number(eva) > 0) properties.push(`Evasão: ${eva}`);
      if (es && Number(es) > 0) properties.push(`Escudo de Energia: ${es}`);
    }

    // Flask stats
    const flaskBlock = /\bflask\s*=\s*\{([^}]+)\}/.exec(block)?.[1];
    if (flaskBlock) {
      const life = /life\s*=\s*(\d+)/.exec(flaskBlock)?.[1];
      const mana = /mana\s*=\s*(\d+)/.exec(flaskBlock)?.[1];
      const dur = /duration\s*=\s*([0-9.]+)/.exec(flaskBlock)?.[1];
      const used = /chargesUsed\s*=\s*(\d+)/.exec(flaskBlock)?.[1];
      const max = /chargesMax\s*=\s*(\d+)/.exec(flaskBlock)?.[1];
      if (life) properties.push(`Recupera ${life} de Vida em ${dur ?? "?"}s`);
      if (mana) properties.push(`Recupera ${mana} de Mana em ${dur ?? "?"}s`);
      if (used && max) properties.push(`Cargas: ${used} de ${max} por uso`);
    }

    // Charm stats
    const charmBlock = /\bcharm\s*=\s*\{([^}]+)\}/.exec(block)?.[1];
    if (charmBlock) {
      const dur = /duration\s*=\s*([0-9.]+)/.exec(charmBlock)?.[1];
      const used = /chargesUsed\s*=\s*(\d+)/.exec(charmBlock)?.[1];
      const max = /chargesMax\s*=\s*(\d+)/.exec(charmBlock)?.[1];
      if (dur) properties.push(`Duração: ${dur}s`);
      if (used && max) properties.push(`Cargas: ${used} de ${max} por uso`);
    }

    // Requirements
    const reqBlock = /\breq\s*=\s*\{([^}]+)\}/.exec(block)?.[1];
    const reqParts: string[] = [];
    if (reqBlock) {
      const lvl = /level\s*=\s*(\d+)/.exec(reqBlock)?.[1];
      const str = /str\s*=\s*(\d+)/.exec(reqBlock)?.[1];
      const dex = /dex\s*=\s*(\d+)/.exec(reqBlock)?.[1];
      const int = /int\s*=\s*(\d+)/.exec(reqBlock)?.[1];
      if (lvl) reqParts.push(`Nível ${lvl}`);
      if (str) reqParts.push(`${str} For`);
      if (dex) reqParts.push(`${dex} Des`);
      if (int) reqParts.push(`${int} Int`);
    }

    const explicits: string[] = [];
    if (properties.length === 0 && implicits.length === 0) {
      explicits.push(
        `Base oficial de ${subTypeMatch?.[1] ?? itemType} (pronta para Crafting / Orbs)`
      );
    }

    results.push({
      id: `pob-base-${slugify(nameEn)}`,
      type: "base",
      nameEn,
      baseTypeEn: subTypeMatch?.[1] ? `${itemType} (${subTypeMatch[1]})` : itemType,
      category: itemType,
      rarity: "normal",
      properties: properties.length > 0 ? properties : undefined,
      requirements: reqParts.length > 0 ? `Requer ${reqParts.join(", ")}` : undefined,
      implicits: implicits.length > 0 ? implicits : undefined,
      explicits,
    });
  }
  return results;
}

// ============================================================
// 4. RUNES & SOUL CORES (ModRunes.lua)
// ============================================================
function parseModRunesLua(content: string): SyncedPobEntity[] {
  const results: SyncedPobEntity[] = [];
  const topRegex =
    /\t\["([^"]+)"\]\s*=\s*\{([\s\S]*?)(?=\n\t\["|\n\}\s*$)/g;
  let m: RegExpExecArray | null;

  const SLOT_PT: Record<string, string> = {
    weapon: "Arma",
    armour: "Armadura",
    caster: "Varinha / Cajado",
    helmet: "Elmo",
    body: "Armadura Corporal",
    gloves: "Luvas",
    boots: "Botas",
    shield: "Escudo",
    focus: "Foco",
    bow: "Arco",
    wand: "Varinha",
    staff: "Cajado",
    sceptre: "Cetro",
    quiver: "Aljava",
    ring: "Anel",
    amulet: "Amuleto",
    belt: "Cinto",
  };

  while ((m = topRegex.exec(content)) !== null) {
    const nameEn = m[1].trim();
    const body = m[2];
    if (!nameEn || nameEn.includes("/")) continue;

    const isSoulCore = /type\s*=\s*"SoulCore"/i.test(body) || /soul core/i.test(nameEn);
    const levelReq = /\blevelReq\s*=\s*(\d+)/.exec(body)?.[1];

    const slotRegex = /\["([a-z0-9_ ]+)"\]\s*=\s*\{([\s\S]*?)\n\t\t\},/gi;
    let sm: RegExpExecArray | null;
    const explicits: string[] = [];

    while ((sm = slotRegex.exec(body)) !== null) {
      const slotKey = sm[1].toLowerCase();
      const slotBody = sm[2];
      // Pega linhas de mod entre aspas diretamente no bloco do slot (não dentro de tradeHashes)
      const beforeHashes = slotBody.split("statOrder")[0] ?? slotBody;
      const modMatches = [...beforeHashes.matchAll(/^\s*"([^"]+)"\s*,?\s*$/gm)];
      const label = SLOT_PT[slotKey] ?? sm[1];
      for (const mm of modMatches) {
        const text = mm[1].trim();
        if (text && !text.startsWith("SoulCore") && !text.startsWith("Rune")) {
          explicits.push(`${label}: ${text}`);
        }
      }
    }

    if (explicits.length === 0) continue;

    results.push({
      id: `pob-rune-${slugify(nameEn)}`,
      type: "rune",
      nameEn,
      baseTypeEn: isSoulCore ? "Soul Core" : "Rune",
      category: isSoulCore ? "Núcleo d'Alma (Engaste)" : "Runa de Engaste",
      rarity: isSoulCore ? "magic" : "normal",
      requirements: levelReq ? `Requer Nível ${levelReq}` : undefined,
      explicits,
    });
  }

  return results;
}

async function main() {
  console.log("[sync:pob] Listando diretórios de PathOfBuilding-PoE2...");
  const [uniqueFiles, skillFiles, baseFiles] = await Promise.all([
    listDir("src/Data/Uniques"),
    listDir("src/Data/Skills"),
    listDir("src/Data/Bases"),
  ]);

  const allItems: SyncedPobEntity[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (list: SyncedPobEntity[]) => {
    for (const item of list) {
      if (seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      allItems.push(item);
    }
  };

  console.log(`[sync:pob] Baixando ${uniqueFiles.length} arquivos de Uniques...`);
  for (let i = 0; i < uniqueFiles.length; i += 2) {
    const batch = uniqueFiles.slice(i, i + 2);
    const texts = await Promise.all(
      batch.map(async (f) => ({
        name: f.name,
        text: f.download_url ? await fetchText(f.download_url) : "",
      }))
    );
    for (const { name, text } of texts) {
      if (text) pushUnique(parseUniquesLua(text, name));
    }
  }

  console.log("[sync:pob] Baixando Gems.lua e arquivos de Skills/Suportes...");
  const skillsMap = new Map<string, ParsedSkillDetail>();
  const targetSkills = skillFiles.filter((f) =>
    /^(act_|sup_)(str|dex|int)\.lua$|^other\.lua$|^minion\.lua$/i.test(f.name)
  );
  const [gemsLua, ...skillTexts] = await Promise.all([
    fetchText(`${RAW_BASE}/Gems.lua`),
    ...targetSkills.map((f) =>
      f.download_url ? fetchText(f.download_url) : Promise.resolve("")
    ),
  ]);
  for (const text of skillTexts) {
    if (text) parseSkillsMap(text, skillsMap);
  }
  pushUnique(parseGemsLua(gemsLua, skillsMap));

  console.log("[sync:pob] Baixando ModRunes.lua (Runas & Soul Cores)...");
  try {
    const runesLua = await fetchText(`${RAW_BASE}/ModRunes.lua`);
    pushUnique(parseModRunesLua(runesLua));
  } catch (err) {
    console.warn("[sync:pob] Aviso ModRunes.lua:", (err as Error).message);
  }

  console.log(`[sync:pob] Baixando ${baseFiles.length} arquivos de Bases...`);
  for (let i = 0; i < baseFiles.length; i += 2) {
    const batch = baseFiles.slice(i, i + 2);
    const texts = await Promise.all(
      batch.map(async (f) => ({
        name: f.name,
        text: f.download_url ? await fetchText(f.download_url) : "",
      }))
    );
    for (const { name, text } of texts) {
      if (text) pushUnique(parseBasesLua(text, name));
    }
  }

  const counts = {
    uniques: allItems.filter((i) => i.type === "unique").length,
    gems: allItems.filter((i) => i.type === "gem").length,
    supports: allItems.filter((i) => i.type === "support").length,
    runes: allItems.filter((i) => i.type === "rune").length,
    bases: allItems.filter((i) => i.type === "base").length,
  };

  const payload: SyncedPobCatalogFile = {
    source: `https://github.com/${REPO}`,
    syncedAt: new Date().toISOString(),
    counts,
    items: allItems,
  };

  const outDir = path.join(process.cwd(), "src", "data", "generated");
  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "poe2-pob-catalog.json");
  await writeFile(outPath, JSON.stringify(payload), "utf-8");

  // Também gera o mapa oficial name/pobKey -> gameId (`Metadata/Items/Gem(s)/...`)
  // para exportação estrita `.build` compatível com o cliente do PoE 2.
  const gemMetaMap: Record<string, string> = {};
  const gemBlockRe = /\["([^"]+)"\]\s*=\s*\{([\s\S]*?)(?=\n\t\["|\n\})/g;
  let gm: RegExpExecArray | null;
  while ((gm = gemBlockRe.exec(gemsLua)) !== null) {
    const pobKey = gm[1].trim();
    const block = gm[2];
    const gidMatch = /\bgameId\s*=\s*"([^"]+)"/.exec(block);
    const gameId = gidMatch ? gidMatch[1].trim() : "";
    if (!/^Metadata\/Items\/Gems?\//i.test(gameId)) continue;
    const nm = /\bname\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(block);
    if (!nm) continue;
    const name = unescapeLuaString(nm[1]).trim();
    if (!name || name.startsWith("[DNT]") || name.includes("<<")) continue;
    const k = name.toLowerCase();
    if (!gemMetaMap[k]) gemMetaMap[k] = gameId;
    const kNoOne = k.replace(/\s+i$/i, "").trim();
    if (kNoOne !== k && !gemMetaMap[kNoOne]) gemMetaMap[kNoOne] = gameId;
    if (pobKey && pobKey.toLowerCase() !== gameId.toLowerCase()) {
      const pk = pobKey.toLowerCase();
      if (!gemMetaMap[pk]) gemMetaMap[pk] = gameId;
    }
  }
  await writeFile(
    path.join(outDir, "poe2-gem-metadata-map.json"),
    JSON.stringify(gemMetaMap, null, 2) + "\n",
    "utf-8"
  );

  console.log(
    `[sync:pob] Sucesso! Uniques: ${counts.uniques} | Gemas: ${counts.gems} | Suportes: ${counts.supports} | Runas: ${counts.runes} | Bases: ${counts.bases}`
  );
}

main().catch((err) => {
  console.error("[sync:pob] Erro:", err);
  process.exit(1);
});
