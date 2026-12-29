/**
 * Exportador oficial no formato `.build` (JSON) do In-Game Build Planner do Path of Exile 2.
 *
 * Especificação oficial Grinding Gear Games (File Formats > Build Planner - PoE2 only):
 * - Extensão: `*.build`
 * - Pasta local (Windows): Documents\My Games\Path of Exile 2\BuildPlanner\
 * - Pasta local (SteamOS/Linux): ~/.local/share/Steam/steamapps/compatdata/2315204395/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/BuildPlanner/
 * - Upload oficial (PC e Consoles): https://pathofexile2.com/my-account/builds/upload
 */

import type { GearSlotRecommendation } from "@/data/sample-builds";
import type { ActStageId } from "@/data/poe2-acts-guide";
import overrideToBaseGameIdMap from "@/data/generated/poe2-override-to-base-gameid.json";
import nodeIdToGameIdMap from "@/data/generated/poe2-nodeid-to-gameid.json";
import gemMetadataMapJson from "@/data/generated/poe2-gem-metadata-map.json";
import {
  isInnateGrantedSkill,
  MAX_SKILL_GROUPS_POE2,
  MAX_SUPPORTS_PER_SKILL_POE2,
} from "@/lib/poe2-skills-integrity";
import { createZipArchive } from "@/lib/zip-builder";

const OVERRIDE_TO_BASE_PASSIVE_ID = overrideToBaseGameIdMap as Record<
  string,
  string
>;

const NODE_ID_TO_BASE_GAME_ID = nodeIdToGameIdMap as Record<string, string>;
const OFFICIAL_PASSIVE_GAME_IDS = new Set(
  [
    ...Object.values(NODE_ID_TO_BASE_GAME_ID),
    ...Object.values(OVERRIDE_TO_BASE_PASSIVE_ID),
  ].map((id) => id.toLowerCase())
);

const OFFICIAL_GEM_METADATA_MAP = gemMetadataMapJson as Record<string, string>;
const OFFICIAL_GEM_METADATA_IDS = new Set(
  Object.values(OFFICIAL_GEM_METADATA_MAP).map((id) => id.toLowerCase())
);

/**
 * Converte IDs numéricos da árvore (ex.: "10192") ou IDs de `skillOverrides`
 * (ex.: `witch_start2`, `spell_and_minion_damage1`) para o `gameId` do nó base
 * da árvore (ex.: `sorcerer_start2`, `spells18`), que é o identificador exigido
 * pelo In-Game Build Planner do Path of Exile 2.
 */
export function normalizeOfficialPassiveGameId(rawId: string): string {
  const trimmed = rawId.trim();
  if (!trimmed) return "";
  const fromNumeric = NODE_ID_TO_BASE_GAME_ID[trimmed] ?? trimmed;
  return OVERRIDE_TO_BASE_PASSIVE_ID[fromNumeric] ?? fromNumeric;
}

export interface Poe2BuildPassiveObject {
  id: string;
  level_interval?: [number, number] | number;
  weapon_set?: number;
  additional_text?: string;
}

export type Poe2BuildPassiveEntry = string | Poe2BuildPassiveObject;

export interface Poe2BuildActStageData {
  gearSlots: GearSlotRecommendation[];
  allocatedNodeIds?: string[];
  attributeChoices?: Record<string, "STR" | "DEX" | "INT">;
  skills?: Poe2BuildSkillEntry[];
  notesPt?: string;
}

export interface Poe2BuildSkillSupportEntry {
  id: string;
  level_interval?: [number, number] | number;
  additional_text?: string;
}

export interface Poe2BuildSkillObject {
  id: string;
  level_interval?: [number, number] | number;
  additional_text?: string;
  support_skills?: Poe2BuildSkillSupportEntry[];
}

export type Poe2BuildSkillEntry = string | Poe2BuildSkillObject;

export interface ParsedSkillGroupItem {
  id: string;
  activeId: string;
  activeNameEn: string;
  activeNamePt: string;
  levelRange?: string;
  levelInterval?: [number, number] | number;
  additionalText?: string;
  supports: Array<{
    id: string;
    nameEn: string;
    namePt: string;
    levelInterval?: [number, number] | number;
    additionalText?: string;
  }>;
}

export type Poe2BuildMode = "single" | "progression";
export type Poe2ProgressionStatus = "in_progress" | "completed";

export interface OfficialGameBuildPassive {
  id: string;
  level_interval?: [number, number] | number;
  weapon_set?: number;
  additional_text?: string;
}

export interface OfficialGameBuildSkillSupport {
  id: string;
  level_interval?: [number, number] | number;
  additional_text?: string;
}

export interface OfficialGameBuildSkill {
  id: string;
  level_interval?: [number, number] | number;
  additional_text?: string;
  support_skills?: OfficialGameBuildSkillSupport[];
}

export interface OfficialGameBuildInventorySlot {
  inventory_id: string;
  slot_x: number;
  slot_y: number;
  level_interval?: [number, number] | number;
  unique_name?: string;
  additional_text?: string;
}

/**
 * Schema estrito `object Build` (Version 1) aceito pelo cliente do Path of Exile 2.
 * Não contém campos internos do site (`class`, `active_act`, `act_stages`, `build_mode`, etc.).
 */
export interface OfficialGameBuildFileSchema {
  name: string;
  author?: string;
  link?: string;
  description?: string;
  ascendancy?: string;
  passives: OfficialGameBuildPassive[];
  skills?: OfficialGameBuildSkill[];
  inventory_slots?: OfficialGameBuildInventorySlot[];
}

export class BuildExportValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Não foi possível exportar a build: ${issues.join("; ")}`);
    this.name = "BuildExportValidationError";
    this.issues = issues;
  }
}

export interface Poe2BuildFileSchema {
  name: string;
  author?: string;
  link?: string;
  description?: string;
  class?: string;
  ascendancy?: string;
  passives: Poe2BuildPassiveEntry[];
  skills: Poe2BuildSkillEntry[];
  inventory_slots: GearSlotRecommendation[];
  active_act?: ActStageId;
  act_stages?: Partial<Record<ActStageId, Poe2BuildActStageData>>;
  build_mode?: Poe2BuildMode;
  progression_status?: Poe2ProgressionStatus;
}

export interface BuildExportNodeInput {
  id: string;
  gameId?: string;
  name: string;
  isAttributeChoice?: boolean;
  chosenAttr?: "STR" | "DEX" | "INT";
}

export interface BuildExportParams {
  buildName: string;
  customFileName?: string;
  classNameEn: string;
  ascendancyNameEn?: string;
  author?: string;
  link?: string;
  description?: string;
  nodes: BuildExportNodeInput[];
  skills?: Poe2BuildSkillEntry[];
  inventorySlots?: GearSlotRecommendation[];
  activeAct?: ActStageId;
  actStages?: Partial<Record<ActStageId, Poe2BuildActStageData>>;
  buildMode?: Poe2BuildMode;
  progressionStatus?: Poe2ProgressionStatus;
  /** Resolve os nós de um ato específico (ex.: usando o mapa da árvore no planejador) */
  resolveStageNodes?: (
    allocatedNodeIds: string[],
    attributeChoices?: Record<string, "STR" | "DEX" | "INT">
  ) => BuildExportNodeInput[];
}

export function slugifyBuildFilename(value: string): string {
  return (
    value
      .replace(/\.build$/i, "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "minha-build-poe2"
  );
}

/**
 * Monta o objeto JSON oficial `.build` compatível com o cliente do Path of Exile 2.
 */
export function buildOfficialPoe2BuildObject(
  params: BuildExportParams
): Poe2BuildFileSchema {
  const passives: Poe2BuildPassiveEntry[] = [];
  const seen = new Set<string>();

  for (const node of params.nodes) {
    const officialId = node.gameId?.trim() || node.id?.trim();
    if (!officialId || seen.has(officialId)) continue;
    seen.add(officialId);

    if (node.isAttributeChoice && node.chosenAttr) {
      const attrNote =
        node.chosenAttr === "STR"
          ? "+5 Strength (+5 Força)"
          : node.chosenAttr === "DEX"
            ? "+5 Dexterity (+5 Destreza)"
            : "+5 Intelligence (+5 Inteligência)";
      passives.push({
        id: officialId,
        additional_text: attrNote,
      });
    } else {
      passives.push(officialId);
    }
  }

  const output: Poe2BuildFileSchema = {
    name: params.buildName.trim() || "Minha Build PoE 2",
    author: params.author ?? "PoE2 GuiaBuild",
    ...(params.link ? { link: params.link } : {}),
    ...(params.description ? { description: params.description } : {}),
    ...(params.classNameEn ? { class: params.classNameEn } : {}),
    ...(params.ascendancyNameEn ? { ascendancy: params.ascendancyNameEn } : {}),
    passives,
    skills: params.skills ?? [],
    inventory_slots: params.inventorySlots ?? [],
    ...(params.activeAct ? { active_act: params.activeAct } : {}),
    ...(params.actStages ? { act_stages: params.actStages } : {}),
    ...(params.buildMode ? { build_mode: params.buildMode } : {}),
    ...(params.progressionStatus
      ? { progression_status: params.progressionStatus }
      : {}),
  };

  return output;
}

export interface BuildProgressionSummary {
  mode: Poe2BuildMode;
  status: Poe2ProgressionStatus;
  filledStagesCount: number;
  totalStages: number;
  hasEndgame: boolean;
  activeAct: ActStageId;
  filledStageIds: ActStageId[];
}

const ALL_STAGE_IDS: ActStageId[] = [
  "act1",
  "act2",
  "act3",
  "act4",
  "act5",
  "act6",
  "endgame",
];

const ACT_FILE_SLUGS: Record<ActStageId, string> = {
  act1: "ato-1",
  act2: "ato-2",
  act3: "ato-3",
  act4: "ato-4",
  act5: "ato-5",
  act6: "ato-6",
  endgame: "endgame",
};

const ACT_DISPLAY_LABELS: Record<ActStageId, string> = {
  act1: "Ato 1",
  act2: "Ato 2",
  act3: "Ato 3",
  act4: "Ato 4",
  act5: "Ato 5",
  act6: "Ato 6",
  endgame: "Endgame",
};

function hasStageContent(stage?: Poe2BuildActStageData | null): boolean {
  if (!stage) return false;
  return (
    (Array.isArray(stage.gearSlots) && stage.gearSlots.length > 0) ||
    (Array.isArray(stage.allocatedNodeIds) &&
      stage.allocatedNodeIds.length > 0) ||
    (Array.isArray(stage.skills) && stage.skills.length > 0)
  );
}

function buildPassivesFromIds(
  allocatedNodeIds: string[],
  attributeChoices?: Record<string, "STR" | "DEX" | "INT">
): Poe2BuildPassiveEntry[] {
  const passives: Poe2BuildPassiveEntry[] = [];
  const seen = new Set<string>();
  for (const rawId of allocatedNodeIds) {
    const id = String(rawId ?? "").trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const chosenAttr = attributeChoices?.[id];
    if (chosenAttr) {
      const attrNote =
        chosenAttr === "STR"
          ? "+5 Strength (+5 Força)"
          : chosenAttr === "DEX"
            ? "+5 Dexterity (+5 Destreza)"
            : "+5 Intelligence (+5 Inteligência)";
      passives.push({ id, additional_text: attrNote });
    } else {
      passives.push(id);
    }
  }
  return passives;
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Extrai metadados de modo (Build Única vs Sequência até Endgame) e progresso de um rawBuildJson.
 */
export function getBuildProgressionSummary(
  raw: unknown
): BuildProgressionSummary {
  const obj =
    raw && typeof raw === "object"
      ? (raw as Partial<Poe2BuildFileSchema>)
      : null;

  const filledStageIds: ActStageId[] = [];
  if (obj?.act_stages && typeof obj.act_stages === "object") {
    for (const id of ALL_STAGE_IDS) {
      const stage = obj.act_stages[id];
      if (stage && Array.isArray(stage.gearSlots) && stage.gearSlots.length > 0) {
        filledStageIds.push(id);
      }
    }
  }

  const activeAct: ActStageId =
    obj?.active_act && ALL_STAGE_IDS.includes(obj.active_act)
      ? obj.active_act
      : filledStageIds[filledStageIds.length - 1] ?? "act1";

  const mode: Poe2BuildMode =
    obj?.build_mode === "progression" || obj?.build_mode === "single"
      ? obj.build_mode
      : filledStageIds.length > 1
        ? "progression"
        : "single";

  const hasEndgame = filledStageIds.includes("endgame");
  const status: Poe2ProgressionStatus =
    obj?.progression_status === "completed" || hasEndgame
      ? "completed"
      : "in_progress";

  return {
    mode,
    status,
    filledStagesCount: filledStageIds.length,
    totalStages: ALL_STAGE_IDS.length,
    hasEndgame,
    activeAct,
    filledStageIds,
  };
}

const OFFICIAL_ASCENDANCY_ID_MAP: Record<string, string> = {
  // Witch
  witch1: "Witch1",
  infernalist: "Witch1",
  infernalista: "Witch1",
  witch2: "Witch2",
  "blood mage": "Witch2",
  "blood-mage": "Witch2",
  bloodmage: "Witch2",
  "maga de sangue": "Witch2",
  witch3: "Witch3",
  lich: "Witch3",
  witch3b: "Witch3b",
  "abyssal lich": "Witch3b",
  "abyssal-lich": "Witch3b",
  "lich abissal": "Witch3b",
  // Ranger
  ranger1: "Ranger1",
  deadeye: "Ranger1",
  "olho de aguia": "Ranger1",
  ranger3: "Ranger3",
  pathfinder: "Ranger3",
  desbravadora: "Ranger3",
  // Duelist
  duelist1: "Duelist1",
  "master at arms": "Duelist1",
  "master-at-arms": "Duelist1",
  "mestre de armas": "Duelist1",
  duelist2: "Duelist2",
  knight: "Duelist2",
  cavaleiro: "Duelist2",
  // Shadow
  shadow1: "Shadow1",
  assassin: "Shadow1",
  assassino: "Shadow1",
  shadow2: "Shadow2",
  infiltrator: "Shadow2",
  infiltrador: "Shadow2",
  // Warrior
  warrior1: "Warrior1",
  titan: "Warrior1",
  tita: "Warrior1",
  warrior2: "Warrior2",
  warbringer: "Warrior2",
  "arauto da guerra": "Warrior2",
  warrior3: "Warrior3",
  "smith of kitava": "Warrior3",
  "smith-of-kitava": "Warrior3",
  "ferreiro de kitava": "Warrior3",
  // Sorceress
  sorceress1: "Sorceress1",
  stormweaver: "Sorceress1",
  "tecela de tempestades": "Sorceress1",
  sorceress2: "Sorceress2",
  chronomancer: "Sorceress2",
  cronomante: "Sorceress2",
  sorceress3: "Sorceress3",
  "disciple of varashta": "Sorceress3",
  "disciple-of-varashta": "Sorceress3",
  "discipula de varashta": "Sorceress3",
  // Huntress
  huntress1: "Huntress1",
  amazon: "Huntress1",
  amazona: "Huntress1",
  huntress2: "Huntress2",
  "spirit walker": "Huntress2",
  "spirit-walker": "Huntress2",
  "andarilha espiritual": "Huntress2",
  huntress3: "Huntress3",
  ritualist: "Huntress3",
  ritualista: "Huntress3",
  // Mercenary
  mercenary1: "Mercenary1",
  tactician: "Mercenary1",
  tatico: "Mercenary1",
  mercenary2: "Mercenary2",
  witchhunter: "Mercenary2",
  "witch hunter": "Mercenary2",
  "cacador de bruxas": "Mercenary2",
  mercenary3: "Mercenary3",
  "gemling legionnaire": "Mercenary3",
  "gemling-legionnaire": "Mercenary3",
  "legionario gemifero": "Mercenary3",
  // Monk
  monk1: "Monk1",
  "martial artist": "Monk1",
  "martial-artist": "Monk1",
  "artista marcial": "Monk1",
  monk2: "Monk2",
  invoker: "Monk2",
  invocador: "Monk2",
  monk3: "Monk3",
  "acolyte of chayula": "Monk3",
  "acolyte-of-chayula": "Monk3",
  "acolito de chayula": "Monk3",
  chayula: "Monk3",
  // Druid
  druid1: "Druid1",
  oracle: "Druid1",
  oraculo: "Druid1",
  druid2: "Druid2",
  shaman: "Druid2",
  xama: "Druid2",
};

const CANONICAL_SLOT_TO_GGG_INVENTORY: Record<
  string,
  { inventory_id: string; slot_x: number; slot_y: number }
> = {
  weapon: { inventory_id: "Weapon1", slot_x: 0, slot_y: 0 },
  offhand: { inventory_id: "Offhand1", slot_x: 0, slot_y: 0 },
  weapon2: { inventory_id: "Weapon2", slot_x: 0, slot_y: 0 },
  offhand2: { inventory_id: "Offhand2", slot_x: 0, slot_y: 0 },
  helmet: { inventory_id: "Helm1", slot_x: 0, slot_y: 0 },
  body: { inventory_id: "BodyArmour1", slot_x: 0, slot_y: 0 },
  amulet: { inventory_id: "Amulet1", slot_x: 0, slot_y: 0 },
  ring1: { inventory_id: "Ring1", slot_x: 0, slot_y: 0 },
  ring2: { inventory_id: "Ring2", slot_x: 0, slot_y: 0 },
  ring3: { inventory_id: "Ring3", slot_x: 0, slot_y: 0 },
  gloves: { inventory_id: "Gloves1", slot_x: 0, slot_y: 0 },
  belt: { inventory_id: "Belt1", slot_x: 0, slot_y: 0 },
  boots: { inventory_id: "Boots1", slot_x: 0, slot_y: 0 },
  lifeFlask: { inventory_id: "Flask1", slot_x: 0, slot_y: 0 },
  manaFlask: { inventory_id: "Flask1", slot_x: 1, slot_y: 0 },
  charm1: { inventory_id: "Charm1", slot_x: 0, slot_y: 0 },
  charm2: { inventory_id: "Charm1", slot_x: 1, slot_y: 0 },
  charm3: { inventory_id: "Charm1", slot_x: 2, slot_y: 0 },
  talisman: { inventory_id: "Weapon2", slot_x: 0, slot_y: 0 },
};

/**
 * Aliases extras para nomes históricos/alternativos que podem aparecer em builds legadas.
 * O catálogo principal vem de `poe2-gem-metadata-map.json` (1.250 gameIds oficiais da GGG).
 */
const LEGACY_GEM_NAME_ALIASES: Record<string, string> = {
  "wolf pounce": "Metadata/Items/Gems/SkillGemWolfPounce",
  "summon infernal hound": "Metadata/Items/Gem/SkillGemAscendancySummonInfernalHound",
  "armour demolisher": "Metadata/Items/Gems/SupportGemDemolisher",
  "arcane tempo": "Metadata/Items/Gems/SupportGemArcaneTempo",
  "magnified effect": "Metadata/Items/Gems/SupportGemMagnifiedEffect",
  "magnified effect ii": "Metadata/Items/Gems/SupportGemMagnifiedEffectTwo",
  inspiration: "Metadata/Items/Gems/SupportGemInspiration",
  persistence: "Metadata/Items/Gems/SupportGemPersistence",
  "persistence ii": "Metadata/Items/Gems/SupportGemPersistenceTwo",
  "fire infusion": "Metadata/Items/Gems/SupportGemFireInfusion",
  "martial tempo": "Metadata/Items/Gems/SupportGemMartialTempo",
  "primal armament": "Metadata/Items/Gems/SupportGemPrimalArmament",
  "primal armament ii": "Metadata/Items/Gems/SupportGemPrimalArmamentTwo",
};

/**
 * Converte nome/slug/ID de ascendência para o identificador interno oficial da GGG
 * (ex.: "Infernalist" -> "Witch1", "Oracle" -> "Druid1").
 */
export function resolveOfficialAscendancyId(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const key = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  if (!key) return undefined;
  return OFFICIAL_ASCENDANCY_ID_MAP[key];
}

/**
 * Resolve um ID de gema/suporte para o caminho oficial `Metadata/Items/...` da GGG (`BaseItemTypes`).
 * Usa o catálogo completo de 1.250 gemas extraído do `Gems.lua` (campo `gameId` oficial).
 * Retorna `null` se o ID não for reconhecido com segurança (evitando erro `???` no cliente do jogo).
 */
export function resolveOfficialGemMetadataId(rawId?: string | null): string | null {
  if (!rawId || typeof rawId !== "string") return null;
  const trimmed = rawId.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase().replace(/\s{2,}/g, " ");

  // Canonical game IDs must win over PoB keys that happen to have the same text.
  if (/^Metadata\/Items\/Gems?\//i.test(trimmed)) {
    if (OFFICIAL_GEM_METADATA_IDS.has(lower)) return trimmed;
    return OFFICIAL_GEM_METADATA_MAP[lower] ?? null;
  }

  // 1. Lookup direto no mapa oficial (cobre nomes EN, tiers I-V e chaves sintéticas do PoB)
  if (OFFICIAL_GEM_METADATA_MAP[lower]) {
    return OFFICIAL_GEM_METADATA_MAP[lower];
  }
  if (LEGACY_GEM_NAME_ALIASES[lower]) {
    return LEGACY_GEM_NAME_ALIASES[lower];
  }

  // 2. Remove sufixo de tier " I" (ex: "Brutality I" -> "brutality")
  const withoutTierOne = lower.replace(/\s+i$/i, "").trim();
  if (OFFICIAL_GEM_METADATA_MAP[withoutTierOne]) {
    return OFFICIAL_GEM_METADATA_MAP[withoutTierOne];
  }
  if (LEGACY_GEM_NAME_ALIASES[withoutTierOne]) {
    return LEGACY_GEM_NAME_ALIASES[withoutTierOne];
  }

  // 3. Fallback para tiers maiores (II/III/IV/V) caso só exista o base no mapa
  const withoutAnyTier = lower.replace(/\s+(i|ii|iii|iv|v)$/i, "").trim();
  if (OFFICIAL_GEM_METADATA_MAP[withoutAnyTier]) {
    return OFFICIAL_GEM_METADATA_MAP[withoutAnyTier];
  }
  if (LEGACY_GEM_NAME_ALIASES[withoutAnyTier]) {
    return LEGACY_GEM_NAME_ALIASES[withoutAnyTier];
  }

  return null;
}

function cleanBuildDisplayName(name: string): string {
  return (
    name
      .replace(/\s*[—–-]\s*[—–-]\s*/g, " — ")
      .replace(/\s{2,}/g, " ")
      .trim() || "Minha Build PoE 2"
  );
}

function sanitizePublicBuildLink(link?: string): string | undefined {
  if (!link || typeof link !== "string") return undefined;
  const trimmed = link.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(trimmed)) {
    return undefined;
  }
  return /^https?:\/\//i.test(trimmed) ? trimmed : undefined;
}

function toOfficialGameInventorySlot(
  raw: unknown
): OfficialGameBuildInventorySlot | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;

  // Já está no formato oficial GGG `BuildInventorySlot`
  if (typeof rec.inventory_id === "string" && rec.inventory_id.trim()) {
    const out: OfficialGameBuildInventorySlot = {
      inventory_id: rec.inventory_id.trim(),
      slot_x:
        typeof rec.slot_x === "number" && Number.isFinite(rec.slot_x)
          ? Math.max(0, Math.floor(rec.slot_x))
          : 0,
      slot_y:
        typeof rec.slot_y === "number" && Number.isFinite(rec.slot_y)
          ? Math.max(0, Math.floor(rec.slot_y))
          : 0,
    };
    if (
      (Array.isArray(rec.level_interval) &&
        rec.level_interval.length >= 2 &&
        typeof rec.level_interval[0] === "number" &&
        typeof rec.level_interval[1] === "number") ||
      typeof rec.level_interval === "number"
    ) {
      out.level_interval = Array.isArray(rec.level_interval)
        ? [rec.level_interval[0], rec.level_interval[1]]
        : rec.level_interval;
    }
    if (typeof rec.unique_name === "string" && rec.unique_name.trim()) {
      out.unique_name = rec.unique_name.trim();
    }
    if (typeof rec.additional_text === "string" && rec.additional_text.trim()) {
      out.additional_text = rec.additional_text.trim();
    }
    return out;
  }

  // Converte formato interno `GearSlotRecommendation` -> `BuildInventorySlot` oficial
  const slotId = typeof rec.slotId === "string" ? rec.slotId.trim() : "";
  const mapping = CANONICAL_SLOT_TO_GGG_INVENTORY[slotId];
  if (!mapping) return null;

  const baseTypeEn =
    typeof rec.baseTypeEn === "string" ? rec.baseTypeEn.trim() : "";
  const itemNameEn =
    typeof rec.itemNameEn === "string" ? rec.itemNameEn.trim() : "";
  const itemNamePt =
    typeof rec.itemNamePt === "string" ? rec.itemNamePt.trim() : "";
  const rarity =
    typeof rec.rarity === "string" ? rec.rarity.toLowerCase().trim() : "";

  const header =
    baseTypeEn && itemNameEn && baseTypeEn.toLowerCase() !== itemNameEn.toLowerCase()
      ? `${itemNameEn} (${baseTypeEn})`
      : baseTypeEn || itemNameEn || itemNamePt;

  const lines: string[] = [];
  if (header) lines.push(header);

  const priorityStats = Array.isArray(rec.priorityStatsPt)
    ? rec.priorityStatsPt.map((s) => String(s).trim()).filter(Boolean)
    : [];
  const implicits = Array.isArray(rec.implicitsPt)
    ? rec.implicitsPt.map((s) => String(s).trim()).filter(Boolean)
    : [];
  const explicits = Array.isArray(rec.explicitsPt)
    ? rec.explicitsPt.map((s) => String(s).trim()).filter(Boolean)
    : [];

  const allStats = [...priorityStats, ...implicits, ...explicits];
  for (let i = 0; i < allStats.length; i++) {
    lines.push(`${i + 1}. ${allStats[i]}`);
  }

  const hasDistinctUniqueName =
    rarity === "unique" &&
    Boolean(itemNameEn) &&
    itemNameEn.toLowerCase() !== baseTypeEn.toLowerCase();

  const out: OfficialGameBuildInventorySlot = {
    inventory_id: mapping.inventory_id,
    slot_x: mapping.slot_x,
    slot_y: mapping.slot_y,
    ...(hasDistinctUniqueName ? { unique_name: itemNameEn } : {}),
    ...(lines.length > 0 ? { additional_text: lines.join("\n") } : {}),
  };

  return out;
}

/**
 * Converte o schema interno (`Poe2BuildFileSchema`) para o schema estrito
 * `object Build` (Version 1) exigido pelo In-Game Build Planner do Path of Exile 2.
 */
export function toGameCompatiblePoe2BuildObject(
  raw: Poe2BuildFileSchema
): OfficialGameBuildFileSchema {
  const issues: string[] = [];

  // 1. Passivas: sempre como objetos `{ id, level_interval?, weapon_set?, additional_text? }`
  //    convertendo eventuais IDs de skillOverrides (ex: witch_start2 -> sorcerer_start2) para o nó base da árvore.
  const passives: OfficialGameBuildPassive[] = [];
  const seenPassives = new Set<string>();
  for (const entry of Array.isArray(raw.passives) ? raw.passives : []) {
    let passiveObj: OfficialGameBuildPassive | null = null;
    if (typeof entry === "string") {
      const id = normalizeOfficialPassiveGameId(entry);
      if (id) passiveObj = { id };
    } else if (entry && typeof entry === "object") {
      const id =
        typeof entry.id === "string"
          ? normalizeOfficialPassiveGameId(entry.id)
          : "";
      if (id) {
        passiveObj = { id };
        if (
          (Array.isArray(entry.level_interval) &&
            entry.level_interval.length >= 2) ||
          typeof entry.level_interval === "number"
        ) {
          passiveObj.level_interval = entry.level_interval;
        }
        if (
          typeof entry.weapon_set === "number" &&
          Number.isInteger(entry.weapon_set) &&
          entry.weapon_set >= 0 &&
          entry.weapon_set <= 2
        ) {
          passiveObj.weapon_set = entry.weapon_set;
        }
        if (
          typeof entry.additional_text === "string" &&
          entry.additional_text.trim()
        ) {
          passiveObj.additional_text = entry.additional_text.trim();
        }
      }
    }
    if (!passiveObj) {
      if (entry) issues.push("há uma passiva sem identificador exportável");
      continue;
    }
    if (!OFFICIAL_PASSIVE_GAME_IDS.has(passiveObj.id.toLowerCase())) {
      issues.push(`a passiva "${passiveObj.id}" não existe na árvore oficial`);
      continue;
    }
    if (seenPassives.has(passiveObj.id)) continue;
    seenPassives.add(passiveObj.id);
    passives.push(passiveObj);
  }

  // 2. Skills: apenas IDs oficiais `Metadata/Items/...`
  const skills: OfficialGameBuildSkill[] = [];
  const rawSkills = Array.isArray(raw.skills) ? raw.skills : [];
  const socketableSkillsCount = rawSkills.filter((entry) => {
    const id = typeof entry === "string" ? entry : entry?.id || "";
    return !isInnateGrantedSkill(id) &&
      !isInnateGrantedSkill(parseMetadataGemId(id).nameEn);
  }).length;
  if (socketableSkillsCount > MAX_SKILL_GROUPS_POE2) {
    issues.push(
      `a build possui ${socketableSkillsCount} habilidades que ocupam espaço de gema; o limite é ${MAX_SKILL_GROUPS_POE2}`
    );
  }

  for (const entry of rawSkills) {
    const rawId =
      typeof entry === "string"
        ? entry
        : entry && typeof entry === "object"
          ? entry.id
          : "";
    if (!rawId) {
      issues.push("há uma habilidade ativa sem identificador");
      continue;
    }
    const resolvedId = resolveOfficialGemMetadataId(rawId);
    if (!resolvedId) {
      issues.push(`a habilidade ativa "${rawId}" não foi reconhecida`);
      continue;
    }
    if (/\/SupportGem/i.test(resolvedId)) {
      issues.push(`"${rawId}" é uma Gema de Suporte, não uma habilidade ativa`);
      continue;
    }

    const skillObj: OfficialGameBuildSkill = { id: resolvedId };
    if (entry && typeof entry === "object") {
      if (
        (Array.isArray(entry.level_interval) &&
          entry.level_interval.length >= 2) ||
        typeof entry.level_interval === "number"
      ) {
        skillObj.level_interval = entry.level_interval;
      }
      if (
        typeof entry.additional_text === "string" &&
        entry.additional_text.trim()
      ) {
        skillObj.additional_text = entry.additional_text.trim();
      }
      if (Array.isArray(entry.support_skills) && entry.support_skills.length > 0) {
        if (entry.support_skills.length > MAX_SUPPORTS_PER_SKILL_POE2) {
          issues.push(
            `"${parseMetadataGemId(rawId).nameEn}" possui ${entry.support_skills.length} suportes; o limite é ${MAX_SUPPORTS_PER_SKILL_POE2}`
          );
        }
        const mappedSupports: OfficialGameBuildSkillSupport[] = [];
        const seenSupportTypes = new Set<string>();
        for (const sup of entry.support_skills) {
          const supRawId =
            typeof sup === "string"
              ? sup
              : sup && typeof sup === "object"
                ? sup.id
                : "";
          const resolvedSupId = resolveOfficialGemMetadataId(supRawId);
          if (!resolvedSupId) {
            issues.push(
              `o suporte "${supRawId || "(sem identificador)"}" de "${parseMetadataGemId(rawId).nameEn}" não foi reconhecido`
            );
            continue;
          }
          if (!/\/SupportGem/i.test(resolvedSupId)) {
            issues.push(
              `"${supRawId}" não é um identificador de Gema de Suporte`
            );
            continue;
          }
          const supportType = parseMetadataGemId(supRawId).nameEn
            .toLowerCase()
            .replace(/\s+(i|ii|iii|iv|v)$/i, "")
            .trim();
          if (seenSupportTypes.has(supportType)) {
            issues.push(
              `"${parseMetadataGemId(rawId).nameEn}" possui o suporte "${supportType}" duplicado`
            );
            continue;
          }
          seenSupportTypes.add(supportType);
          const supObj: OfficialGameBuildSkillSupport = { id: resolvedSupId };
          if (sup && typeof sup === "object") {
            if (
              (Array.isArray(sup.level_interval) &&
                sup.level_interval.length >= 2) ||
              typeof sup.level_interval === "number"
            ) {
              supObj.level_interval = sup.level_interval;
            }
            if (
              typeof sup.additional_text === "string" &&
              sup.additional_text.trim()
            ) {
              supObj.additional_text = sup.additional_text.trim();
            }
          }
          mappedSupports.push(supObj);
        }
        if (mappedSupports.length > 0) {
          skillObj.support_skills = mappedSupports;
        }
      }
    }
    skills.push(skillObj);
  }

  // 3. Inventory slots: estritamente `BuildInventorySlot` com `inventory_id`, `slot_x`, `slot_y`
  const inventorySlots: OfficialGameBuildInventorySlot[] = [];
  const seenSlotPos = new Set<string>();
  for (const slot of Array.isArray(raw.inventory_slots)
    ? raw.inventory_slots
    : []) {
    const converted = toOfficialGameInventorySlot(slot);
    if (!converted) {
      issues.push(
        `o equipamento no espaço "${slot.slotId || "desconhecido"}" não possui mapeamento para o formato oficial`
      );
      continue;
    }
    const posKey = `${converted.inventory_id}:${converted.slot_x}:${converted.slot_y}`;
    if (seenSlotPos.has(posKey)) {
      issues.push(`há mais de um equipamento no mesmo espaço (${posKey})`);
      continue;
    }
    seenSlotPos.add(posKey);
    inventorySlots.push(converted);
  }

  const officialAscendancy = resolveOfficialAscendancyId(raw.ascendancy);
  if (raw.ascendancy?.trim() && !officialAscendancy) {
    issues.push(`a ascendência "${raw.ascendancy}" não foi reconhecida`);
  }
  const publicLink = sanitizePublicBuildLink(raw.link);

  if (issues.length > 0) {
    throw new BuildExportValidationError(issues);
  }

  const output: OfficialGameBuildFileSchema = {
    name: cleanBuildDisplayName(raw.name || "Minha Build PoE 2"),
    ...(raw.author?.trim() ? { author: raw.author.trim() } : {}),
    ...(publicLink ? { link: publicLink } : {}),
    ...(raw.description?.trim() ? { description: raw.description.trim() } : {}),
    ...(officialAscendancy ? { ascendancy: officialAscendancy } : {}),
    passives,
    ...(skills.length > 0 ? { skills } : {}),
    ...(inventorySlots.length > 0 ? { inventory_slots: inventorySlots } : {}),
  };

  return output;
}

/**
 * Serializa o plano de build em JSON interno completo (usado para persistência no banco/site).
 */
export function serializePoe2BuildFile(params: BuildExportParams): {
  filename: string;
  content: string;
  passiveCount: number;
} {
  const obj = buildOfficialPoe2BuildObject(params);
  const baseName =
    params.customFileName?.trim() ||
    params.buildName?.trim() ||
    (params.ascendancyNameEn
      ? `${params.classNameEn}-${params.ascendancyNameEn}`
      : params.classNameEn);
  const filename = `${slugifyBuildFilename(baseName)}.build`;
  return {
    filename,
    content: JSON.stringify(obj, null, 2),
    passiveCount: obj.passives.length,
  };
}

/**
 * Serializa o plano de build no formato estrito `.build` aceito pelo cliente do Path of Exile 2.
 */
export function serializeGamePoe2BuildFile(params: BuildExportParams): {
  filename: string;
  content: string;
  passiveCount: number;
} {
  const rawObj = buildOfficialPoe2BuildObject(params);
  const gameObj = toGameCompatiblePoe2BuildObject(rawObj);
  const baseName =
    params.customFileName?.trim() ||
    params.buildName?.trim() ||
    (params.ascendancyNameEn
      ? `${params.classNameEn}-${params.ascendancyNameEn}`
      : params.classNameEn);
  const filename = `${slugifyBuildFilename(baseName)}.build`;
  return {
    filename,
    content: JSON.stringify(gameObj, null, 2),
    passiveCount: gameObj.passives.length,
  };
}

/**
 * Dispara o download do arquivo `.build` no navegador do usuário.
 * - Build simples (`single`): baixa 1 arquivo `<nome-da-build>.build`.
 * - Build em sequência (`progression`): baixa um `.zip` (`<nome-da-build>.zip`)
 *   contendo 1 arquivo `.build` completo por ato (árvore de passivas + gemas/habilidades + equipamentos),
 *   nomeado como `<nome-da-build>-<ato>.build`.
 */
export interface ActExportFileEntry {
  actId: ActStageId;
  actLabel: string;
  filename: string;
  content: string;
  passiveCount: number;
  skillCount: number;
  gearCount: number;
}

export function buildActStageExportFiles(
  params: BuildExportParams
): ActExportFileEntry[] {
  const baseName =
    params.customFileName?.trim() ||
    params.buildName?.trim() ||
    (params.ascendancyNameEn
      ? `${params.classNameEn}-${params.ascendancyNameEn}`
      : params.classNameEn);
  const baseSlug = slugifyBuildFilename(baseName);
  const displayBuildName = params.buildName.trim() || "Minha Build PoE 2";

  const filledActs = ALL_STAGE_IDS.filter((id) =>
    hasStageContent(params.actStages?.[id])
  );
  const targetActs: ActStageId[] =
    filledActs.length > 0 ? filledActs : [params.activeAct ?? "act1"];

  const entries: ActExportFileEntry[] = [];

  for (const actId of targetActs) {
    const stage = params.actStages?.[actId];
    const actSlug = ACT_FILE_SLUGS[actId];
    const actLabel = ACT_DISPLAY_LABELS[actId];

    // Resolve nós da árvore específicos deste ato.
    // Só usa `params.nodes` como fallback para o ato ativo (ou build de 1 único ato),
    // evitando vazar a árvore completa de um ato avançado para atos anteriores sem passivas.
    let stageNodesInput: BuildExportNodeInput[];
    if (
      stage?.allocatedNodeIds &&
      stage.allocatedNodeIds.length > 0 &&
      params.resolveStageNodes
    ) {
      stageNodesInput = params.resolveStageNodes(
        stage.allocatedNodeIds,
        stage.attributeChoices
      );
    } else if (stage?.allocatedNodeIds && stage.allocatedNodeIds.length > 0) {
      stageNodesInput = stage.allocatedNodeIds.map((id) => {
        const chosenAttr = stage.attributeChoices?.[id];
        return {
          id,
          name: id,
          isAttributeChoice: Boolean(chosenAttr),
          chosenAttr,
        };
      });
    } else if (actId === (params.activeAct ?? "act1") || targetActs.length === 1) {
      stageNodesInput = params.nodes;
    } else {
      stageNodesInput = [];
    }

    const stageSkills =
      stage?.skills && stage.skills.length > 0
        ? stage.skills
        : actId === (params.activeAct ?? "act1") || targetActs.length === 1
          ? (params.skills ?? [])
          : [];
    const stageGear =
      stage?.gearSlots && stage.gearSlots.length > 0
        ? stage.gearSlots
        : actId === params.activeAct
          ? (params.inventorySlots ?? [])
          : [];

    const actObj = buildOfficialPoe2BuildObject({
      buildName: `${displayBuildName} — ${actLabel}`,
      classNameEn: params.classNameEn,
      ascendancyNameEn: params.ascendancyNameEn,
      author: params.author,
      link: params.link,
      description: [
        params.description,
        stage?.notesPt?.trim() ? `Notas (${actLabel}): ${stage.notesPt.trim()}` : "",
      ]
        .filter(Boolean)
        .join(" | "),
      nodes: stageNodesInput,
      skills: stageSkills,
      inventorySlots: stageGear,
      activeAct: actId,
      buildMode: "single",
    });

    const gameActObj = toGameCompatiblePoe2BuildObject(actObj);

    entries.push({
      actId,
      actLabel,
      filename: `${baseSlug}-${actSlug}.build`,
      content: JSON.stringify(gameActObj, null, 2),
      passiveCount: gameActObj.passives.length,
      skillCount: gameActObj.skills?.length ?? 0,
      gearCount: gameActObj.inventory_slots?.length ?? 0,
    });
  }

  return entries;
}

export function buildActStageExportFilesFromRaw(
  raw: Poe2BuildFileSchema,
  fallbackFileName?: string
): ActExportFileEntry[] {
  const baseName =
    fallbackFileName?.replace(/\.build$/i, "").trim() ||
    raw.name?.trim() ||
    "minha-build-poe2";
  const baseSlug = slugifyBuildFilename(baseName);
  const displayBuildName = raw.name?.trim() || "Minha Build PoE 2";

  const filledActs = ALL_STAGE_IDS.filter((id) =>
    hasStageContent(raw.act_stages?.[id])
  );
  const targetActs: ActStageId[] =
    filledActs.length > 0 ? filledActs : [raw.active_act ?? "act1"];

  const entries: ActExportFileEntry[] = [];

  for (const actId of targetActs) {
    const stage = raw.act_stages?.[actId];
    const actSlug = ACT_FILE_SLUGS[actId];
    const actLabel = ACT_DISPLAY_LABELS[actId];

    const isActiveOrSingle =
      actId === (raw.active_act ?? targetActs[targetActs.length - 1]) ||
      targetActs.length === 1;

    const passives: Poe2BuildPassiveEntry[] =
      stage?.allocatedNodeIds && stage.allocatedNodeIds.length > 0
        ? buildPassivesFromIds(stage.allocatedNodeIds, stage.attributeChoices)
        : isActiveOrSingle && Array.isArray(raw.passives)
          ? raw.passives
          : [];

    const skills: Poe2BuildSkillEntry[] =
      stage?.skills && stage.skills.length > 0
        ? stage.skills
        : isActiveOrSingle && Array.isArray(raw.skills)
          ? raw.skills
          : [];

    const inventorySlots: GearSlotRecommendation[] =
      stage?.gearSlots && stage.gearSlots.length > 0
        ? stage.gearSlots
        : actId === raw.active_act && Array.isArray(raw.inventory_slots)
          ? raw.inventory_slots
          : [];

    const actObj: Poe2BuildFileSchema = {
      name: `${displayBuildName} — ${actLabel}`,
      author: raw.author ?? "PoE2 GuiaBuild",
      ...(raw.link ? { link: raw.link } : {}),
      ...(raw.description || stage?.notesPt?.trim()
        ? {
            description: [
              raw.description,
              stage?.notesPt?.trim()
                ? `Notas (${actLabel}): ${stage.notesPt.trim()}`
                : "",
            ]
              .filter(Boolean)
              .join(" | "),
          }
        : {}),
      ...(raw.class ? { class: raw.class } : {}),
      ...(raw.ascendancy ? { ascendancy: raw.ascendancy } : {}),
      passives,
      skills,
      inventory_slots: inventorySlots,
      active_act: actId,
      build_mode: "single",
    };

    const gameActObj = toGameCompatiblePoe2BuildObject(actObj);

    entries.push({
      actId,
      actLabel,
      filename: `${baseSlug}-${actSlug}.build`,
      content: JSON.stringify(gameActObj, null, 2),
      passiveCount: gameActObj.passives.length,
      skillCount: gameActObj.skills?.length ?? 0,
      gearCount: gameActObj.inventory_slots?.length ?? 0,
    });
  }

  return entries;
}

export function downloadPoe2BuildFile(params: BuildExportParams): {
  filename: string;
  passiveCount: number;
  isZip: boolean;
  actCount: number;
} {
  if (params.buildMode === "progression") {
    const actFiles = buildActStageExportFiles(params);
    const baseName =
      params.customFileName?.trim() ||
      params.buildName?.trim() ||
      (params.ascendancyNameEn
        ? `${params.classNameEn}-${params.ascendancyNameEn}`
        : params.classNameEn);
    const zipFilename = `${slugifyBuildFilename(baseName)}.zip`;
    const zipBytes = createZipArchive(
      actFiles.map((f) => ({ name: f.filename, data: f.content }))
    );
    const blob = new Blob([zipBytes.buffer as ArrayBuffer], {
      type: "application/zip",
    });
    triggerBrowserDownload(blob, zipFilename);
    const totalPassives = actFiles.reduce(
      (max, f) => Math.max(max, f.passiveCount),
      0
    );
    return {
      filename: zipFilename,
      passiveCount: totalPassives,
      isZip: true,
      actCount: actFiles.length,
    };
  }

  const { filename, content, passiveCount } = serializeGamePoe2BuildFile(params);
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  triggerBrowserDownload(blob, filename);
  return { filename, passiveCount, isZip: false, actCount: 1 };
}

/**
 * Baixa uma build salva no perfil:
 * - Se for sequência (`progression`), gera `.zip` com 1 `.build` completo por ato.
 * - Se for build simples (`single`), baixa o arquivo `.build` diretamente.
 */
export function downloadSavedPoe2Build(params: {
  name: string;
  fileName: string;
  allocatedNodeIds: string[];
  rawBuildJson?: Poe2BuildFileSchema | null;
}): { filename: string; isZip: boolean; actCount: number } {
  const payload: Poe2BuildFileSchema =
    params.rawBuildJson ?? {
      name: params.name,
      author: "PoE2 GuiaBuild",
      passives: params.allocatedNodeIds,
      skills: [],
      inventory_slots: [],
    };

  const summary = getBuildProgressionSummary(payload);
  if (summary.mode === "progression") {
    const actFiles = buildActStageExportFilesFromRaw(
      payload,
      params.name || params.fileName
    );
    const zipFilename = `${slugifyBuildFilename(params.name || params.fileName)}.zip`;
    const zipBytes = createZipArchive(
      actFiles.map((f) => ({ name: f.filename, data: f.content }))
    );
    const blob = new Blob([zipBytes.buffer as ArrayBuffer], {
      type: "application/zip",
    });
    triggerBrowserDownload(blob, zipFilename);
    return { filename: zipFilename, isZip: true, actCount: actFiles.length };
  }

  const filename = params.fileName.endsWith(".build")
    ? params.fileName
    : `${params.fileName}.build`;
  const gamePayload = toGameCompatiblePoe2BuildObject(payload);
  const blob = new Blob([JSON.stringify(gamePayload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  triggerBrowserDownload(blob, filename);
  return { filename, isZip: false, actCount: 1 };
}

const GEM_NAMES_PT: Record<string, string> = {
  entangle: "Emaranhar",
  "thrashing vines": "Vinhas Açoitantes",
  thunderstorm: "Tempestade de Raios",
  contagion: "Contágio",
  "frost bomb": "Bomba Gélida",
  volcano: "Vulcão",
  "ravenous swarm": "Enxame Voraz",
  bonestorm: "Tormenta Óssea",
  "essence drain": "Dreno de Essência",
  "elemental weakness": "Fraqueza Elemental",
  archmage: "Arquimago",
  "mana remnants": "Remanescentes de Mana",
  blink: "Teletransporte",
  spark: "Centelha",
  cyclone: "Ciclone",
  bloodthirst: "Sede de Sangue",
  "cast on critical": "Conjurar ao Causar Golpe Crítico",
  "herald of ice": "Arauto do Gelo",
  "herald of ash": "Arauto das Cinzas",
  "herald of thunder": "Arauto Trovejante",
  "raging spirits": "Espíritos Furiosos",
  unearth: "Desenterrar",
  pounce: "Bote",
  "skeletal sniper": "Franco-atirador Descarnado",
  "skeletal arsonist": "Incendiário Descarnado",
  "skeletal frost mage": "Mago da Geada Descarnado",
  "skeletal warrior": "Guerreiro Descarnado",
  "pain offering": "Oferenda Dolorosa",
  brutality: "Brutalidade",
  unleash: "Desencadear",
  "swift affliction": "Aflição Veloz",
  burgeon: "Florescimento",
  "controlled destruction": "Destruição Controlada",
  demolisher: "Demolir Armadura",
  "armour demolisher": "Demolir Armadura",
  "spell echo": "Eco de Magia",
  "arcane tempo": "Conjuração Rápida",
  "rapid casting": "Conjuração Rápida",
  "rapid attacks": "Ataques Rápidos",
  "magnified effect": "Área Amplificada",
  "magnified area": "Área Amplificada",
  "martial tempo": "Ataques Rápidos",
  "meat shield": "Bucha de Canhão",
  "minion instability": "Instabilidade de Lacaio",
  "fire attunement": "Sintonia com o Fogo",
  "prolonged duration": "Duração Prolongada",
  "primal armament": "Armamento Elemental",
  "elemental armament": "Armamento Elemental",
  ignite: "Incêndio",
  zenith: "Zênite",
  multishot: "Tiro Múltiplo",
  "feeding frenzy": "Frenesi Voraz",
  loyalty: "Lealdade",
  "last gasp": "Último Suspiro",
  efficiency: "Eficiência",
  "heightened curse": "Maldição Intensificada",
  "doedre's undoing": "Ruína de Doedre",
  "imminent doom": "Destruição Iminente",
  "toxic residue": "Resíduo Tóxico",
  "scattered fragments": "Fragmentos Espalhados",
};

/**
 * Converte IDs oficiais GGG/Mobalytics (ex: "Metadata/Items/Gem/SkillGemEntangle"
 * ou "Metadata/Items/Gems/SupportGemSwiftAffliction") em nome legível EN e PT-BR.
 */
export function parseMetadataGemId(rawId: string): {
  nameEn: string;
  namePt: string;
} {
  const normalizedMetadataId = rawId
    .trim()
    .toLowerCase()
    .replace("/gem/", "/gems/");
  const metadataNameOverrides: Record<string, string> = {
    "metadata/items/gems/skillgemskeletalwarrior": "Skeletal Sniper",
    "metadata/items/gems/skillgemskeletalwarriorweaponskill":
      "Skeletal Warrior",
    "metadata/items/gems/supportgembloodrage": "Bloodthirst",
  };
  const metadataNameOverride = metadataNameOverrides[normalizedMetadataId];
  const cleaned = rawId
    .replace(/^Metadata\/Items\/Gems?\//i, "")
    .replace(/^(SkillGem|SupportGem|SpiritGem|MetaGem)/i, "")
    .replace(/^Ascendancy(?=[A-Z])/i, "")
    .replace(/(WeaponSkill|Player)$/i, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\bOne$/i, "I")
    .replace(/\bTwo$/i, "II")
    .replace(/\bThree$/i, "III")
    .replace(/\bFour$/i, "IV")
    .replace(/\bFive$/i, "V")
    .replace(/\s{2,}/g, " ")
    .trim();

  const nameEn = (metadataNameOverride ?? cleaned) || rawId;
  const INNATE_PT: Record<string, string> = {
    "skeletal warrior": "Guerreiro Descarnado",
    "summon infernal hound": "Invocar Cão Infernal",
    "loyal hellhound": "Cão Infernal Leal",
    "demon form": "Forma Demoníaca",
    "manifest weapon": "Manifestar Arma",
    "unbound avatar": "Avatar Desatado",
  };

  const lower = nameEn.toLowerCase();
  const tierMatch = /^(.*)\s+(I|II|III|IV|V)$/.exec(nameEn);
  const baseLower = tierMatch ? tierMatch[1].trim().toLowerCase() : lower;
  const tierSuffix = tierMatch ? ` ${tierMatch[2]}` : "";

  const namePt =
    INNATE_PT[lower] ??
    GEM_NAMES_PT[lower] ??
    (GEM_NAMES_PT[baseLower] ? `${GEM_NAMES_PT[baseLower]}${tierSuffix}` : undefined) ??
    nameEn;
  return { nameEn, namePt };
}

function readBuildLevelInterval(
  value: unknown
): [number, number] | number | undefined {
  if (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    Number.isFinite(value[0]) &&
    typeof value[1] === "number" &&
    Number.isFinite(value[1])
  ) {
    return [value[0], value[1]];
  }
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return undefined;
}

function getSkillIdentityKey(
  rawId: string,
  levelInterval?: [number, number] | number
): string {
  const resolvedId = resolveOfficialGemMetadataId(rawId);
  const identity =
    resolvedId?.toLowerCase() ??
    rawId
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const intervalKey = Array.isArray(levelInterval)
    ? `${levelInterval[0]}-${levelInterval[1]}`
    : (levelInterval ?? "");
  return `${identity}::${intervalKey}`;
}

export function parseBuildSkillsList(
  rawSkills: unknown
): ParsedSkillGroupItem[] {
  if (!Array.isArray(rawSkills)) return [];
  const groups: ParsedSkillGroupItem[] = [];

  for (let idx = 0; idx < rawSkills.length; idx++) {
    const entry = rawSkills[idx];
    if (typeof entry === "string" && entry.trim()) {
      const { nameEn, namePt } = parseMetadataGemId(entry.trim());
      groups.push({
        id: `sk-${idx}-${nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        activeId: entry.trim(),
        activeNameEn: nameEn,
        activeNamePt: namePt,
        supports: [],
      });
      continue;
    }

    if (entry && typeof entry === "object") {
      const rec = entry as Record<string, unknown>;
      const rawId = typeof rec.id === "string" ? rec.id.trim() : "";
      if (!rawId) continue;
      const { nameEn, namePt } = parseMetadataGemId(rawId);
      const levelInterval = readBuildLevelInterval(rec.level_interval);
      let levelRange: string | undefined;
      if (Array.isArray(levelInterval)) {
        levelRange = `Lv ${levelInterval[0]}–${levelInterval[1]}`;
      } else if (typeof levelInterval === "number") {
        levelRange = `Lv ${levelInterval}+`;
      }

      const rawSupports = Array.isArray(rec.support_skills)
        ? rec.support_skills
        : [];
      const supports = rawSupports
        .map((s) => {
          const sid =
            typeof s === "string"
              ? s.trim()
              : s && typeof s === "object" && typeof (s as Record<string, unknown>).id === "string"
                ? String((s as Record<string, unknown>).id).trim()
                : "";
          if (!sid) return null;
          const parsedSup = parseMetadataGemId(sid);
          const supportRecord =
            s && typeof s === "object"
              ? (s as Record<string, unknown>)
              : undefined;
          const supportLevelInterval = readBuildLevelInterval(
            supportRecord?.level_interval
          );
          return {
            id: sid,
            nameEn: parsedSup.nameEn,
            namePt: parsedSup.namePt,
            ...(supportLevelInterval !== undefined
              ? { levelInterval: supportLevelInterval }
              : {}),
            ...(typeof supportRecord?.additional_text === "string"
              ? { additionalText: supportRecord.additional_text }
              : {}),
          };
        })
        .filter((s): s is NonNullable<typeof s> => s !== null);

      groups.push({
        id: `sk-${idx}-${nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        activeId: rawId,
        activeNameEn: nameEn,
        activeNamePt: namePt,
        levelRange,
        ...(levelInterval !== undefined ? { levelInterval } : {}),
        ...(typeof rec.additional_text === "string"
          ? { additionalText: rec.additional_text }
          : {}),
        supports,
      });
    }
  }

  // Consolida habilidades repetidas no mesmo arquivo .build/.json:
  // se a mesma habilidade aparece mais de uma vez, verifica suportes novos e atualiza em vez de duplicar!
  const consolidated = new Map<string, ParsedSkillGroupItem>();
  const order: string[] = [];

  for (const g of groups) {
    const key = getSkillIdentityKey(g.activeId, g.levelInterval);

    const prev = consolidated.get(key);
    if (!prev) {
      consolidated.set(key, { ...g, supports: [...g.supports] });
      order.push(key);
      continue;
    }

    const seenSup = new Set(
      prev.supports.map((s) =>
        s.nameEn
          .toLowerCase()
          .replace(/\s+(i|ii|iii|iv|v)$/i, "")
          .replace(/[^a-z0-9]+/g, " ")
          .trim()
      )
    );
    const mergedSups = [...prev.supports];
    for (const sup of g.supports) {
      const sk = sup.nameEn
        .toLowerCase()
        .replace(/\s+(i|ii|iii|iv|v)$/i, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
      if (!sk) continue;
      if (!seenSup.has(sk)) {
        mergedSups.push(sup);
        seenSup.add(sk);
      } else {
        // Atualiza se o suporte veio com tier/nome mais novo
        const idx = mergedSups.findIndex(
          (s) =>
            s.nameEn
              .toLowerCase()
              .replace(/\s+(i|ii|iii|iv|v)$/i, "")
              .replace(/[^a-z0-9]+/g, " ")
              .trim() === sk
        );
        if (idx >= 0) {
          mergedSups[idx] = {
            ...mergedSups[idx],
            ...sup,
            levelInterval:
              sup.levelInterval ?? mergedSups[idx].levelInterval,
            additionalText:
              sup.additionalText ?? mergedSups[idx].additionalText,
          };
        }
      }
    }

    consolidated.set(key, {
      ...prev,
      levelRange: g.levelRange || prev.levelRange,
      levelInterval: g.levelInterval ?? prev.levelInterval,
      additionalText: g.additionalText ?? prev.additionalText,
      supports: mergedSups,
    });
  }

  return order.map((k) => consolidated.get(k)!);
}

export function serializeParsedSkillGroups(
  groups: ParsedSkillGroupItem[]
): Poe2BuildSkillEntry[] {
  return groups.map((group) => ({
    id: group.activeId || group.activeNameEn,
    ...(group.levelInterval !== undefined
      ? { level_interval: group.levelInterval }
      : {}),
    ...(group.additionalText ? { additional_text: group.additionalText } : {}),
    ...(group.supports.length > 0
      ? {
          support_skills: group.supports.map((support) => ({
            id: support.id || support.nameEn,
            ...(support.levelInterval !== undefined
              ? { level_interval: support.levelInterval }
              : {}),
            ...(support.additionalText
              ? { additional_text: support.additionalText }
              : {}),
          })),
        }
      : {}),
  }));
}

export interface ParsedPoe2BuildResult {
  name: string;
  fileName: string;
  classNameRaw: string;
  ascendancyNameRaw: string;
  passiveEntries: Array<{
    gameId: string;
    chosenAttr?: "STR" | "DEX" | "INT";
  }>;
  normalizedInventorySlots: GearSlotRecommendation[];
  normalizedActStages: Partial<Record<ActStageId, Poe2BuildActStageData>>;
  activeAct: ActStageId;
  rawBuildJson: Poe2BuildFileSchema;
}

const CANONICAL_SLOT_ALIASES: Record<string, string> = {
  weapon: "weapon",
  weapon1: "weapon",
  mainhand: "weapon",
  "main hand": "weapon",
  "weapon 1": "weapon",
  offhand: "offhand",
  offhand1: "offhand",
  "off hand": "offhand",
  "offhand 1": "offhand",
  shield: "offhand",
  weapon2: "weapon2",
  "weapon 2": "weapon2",
  mainhand2: "weapon2",
  offhand2: "offhand2",
  "offhand 2": "offhand2",
  helm: "helmet",
  helm1: "helmet",
  helmet: "helmet",
  helmet1: "helmet",
  head: "helmet",
  body: "body",
  body1: "body",
  bodyarmour: "body",
  bodyarmour1: "body",
  "body armour": "body",
  chest: "body",
  amulet: "amulet",
  amulet1: "amulet",
  ring: "ring1",
  ring1: "ring1",
  "ring 1": "ring1",
  leftring: "ring1",
  "left ring": "ring1",
  ring2: "ring2",
  "ring 2": "ring2",
  rightring: "ring2",
  "right ring": "ring2",
  ring3: "ring3",
  "ring 3": "ring3",
  gloves: "gloves",
  gloves1: "gloves",
  belt: "belt",
  belt1: "belt",
  boots: "boots",
  boots1: "boots",
  lifeflask: "lifeFlask",
  "life flask": "lifeFlask",
  life_flask: "lifeFlask",
  manaflask: "manaFlask",
  "mana flask": "manaFlask",
  mana_flask: "manaFlask",
  flask2: "manaFlask",
  charm2: "charm2",
  "charm 2": "charm2",
  charm3: "charm3",
  "charm 3": "charm3",
  talisman: "talisman",
  talisman1: "talisman",
  "talismã": "talisman",
  shapeshift: "talisman",
};

const SLOT_LABELS_DEFAULT_PT: Record<string, string> = {
  talisman: "Talismã (Metamorfose)",
  weapon: "Arma Principal (Set I)",
  offhand: "Mão Secundária (Set I)",
  weapon2: "Arma Principal (Set II)",
  offhand2: "Mão Secundária (Set II)",
  helmet: "Elmo",
  body: "Armadura Corporal",
  amulet: "Amuleto",
  ring1: "Anel Esquerdo",
  ring2: "Anel Direito",
  gloves: "Luvas",
  belt: "Cinto",
  boots: "Botas",
  lifeFlask: "Frasco de Vida",
  manaFlask: "Frasco de Mana",
  charm1: "Amuleto (Charm 1)",
  charm2: "Amuleto (Charm 2)",
  charm3: "Amuleto (Charm 3)",
};

const SLOT_DEFAULT_BASE_EN: Record<string, string> = {
  weapon: "Rattling Sceptre",
  offhand: "Buckler",
  weapon2: "Chiming Staff",
  offhand2: "Focus",
  helmet: "Iron Helmet",
  body: "Body Armour",
  amulet: "Amber Amulet",
  ring1: "Sapphire Ring",
  ring2: "Sapphire Ring",
  gloves: "Gloves",
  belt: "Rawhide Belt",
  boots: "Boots",
  lifeFlask: "Ultimate Life Flask",
  manaFlask: "Ultimate Mana Flask",
  charm1: "Stone Charm",
  charm2: "Thawing Charm",
  charm3: "Golden Charm",
  talisman: "Talisman",
};

/**
 * Remove markup oficial GGG do campo `additional_text`
 * (ex: `<rgb(162, 207, 251)>{<b>{<m>{Siphoning Wand (Int Base)}}}`, `<b>{Texto}`, `<s>{...}`)
 * desaninhando todos os níveis e preservando o texto legível em linhas limpas.
 */
function stripGggMarkup(raw: string): string {
  let text = raw.replace(/\r\n/g, "\n");
  for (let i = 0; i < 8; i++) {
    const next = text.replace(/<[^>\n]+>\{([^{}]*)\}/g, "$1");
    if (next === text) break;
    text = next;
  }
  return text
    .replace(/<\/?[a-z][^>\n]*>/gi, "")
    .replace(/[{}]/g, "")
    .trim();
}

export function normalizeCanonicalSlotId(
  raw: unknown,
  slotX?: unknown,
  hintText?: string
): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toLowerCase().replace(/[_-]+/g, " ");
  const compact = cleaned.replace(/\s+/g, "");
  const hasX = typeof slotX === "number" && Number.isFinite(slotX);
  const x = hasX ? slotX : 0;

  // IDs compostos da tabela `Inventories` oficial GGG (PoE 2 BuildInventorySlot):
  // Flask / Flask1 + slot_x (0 = Vida, 1 = Mana)
  if (
    compact === "flask" ||
    compact === "flask1" ||
    compact === "flasks" ||
    compact === "beltflasks"
  ) {
    if (hasX) {
      return x === 1 ? "manaFlask" : "lifeFlask";
    }
    if (hintText && /\bmana\s+flask\b/i.test(hintText)) return "manaFlask";
    return "lifeFlask";
  }

  // Trinket / Trinket1 (PoE 2 Patch 1.0 usa slot_x 2, 3, 4 ou 0, 1, 2 para os 3 Charms)
  if (
    compact === "trinket" ||
    compact === "trinket1" ||
    compact === "trinkets"
  ) {
    if (x === 2) return "charm1";
    if (x === 3) return "charm2";
    if (x >= 4) return "charm3";
    if (x === 1) return "charm2";
    return "charm1";
  }

  // Charm / Charm1 / BeltCharms + slot_x (0..2 = Charm 1..3)
  if (
    compact === "charm" ||
    compact === "charm1" ||
    compact === "charms" ||
    compact === "beltcharm" ||
    compact === "beltcharms" ||
    compact === "utilityflask"
  ) {
    if (x === 1) return "charm2";
    if (x >= 2) return "charm3";
    return "charm1";
  }

  // Fallback genérico: remove sufixo numérico "1" de slots individuais (ex: Helm1 -> helm)
  const withoutTrailingOne = compact.endsWith("1") ? compact.slice(0, -1) : compact;

  return (
    CANONICAL_SLOT_ALIASES[cleaned] ??
    CANONICAL_SLOT_ALIASES[compact] ??
    CANONICAL_SLOT_ALIASES[withoutTrailingOne] ??
    null
  );
}

/**
 * Normaliza qualquer slot de equipamento vindo de um arquivo `.build`
 * (formato PoE2 GuiaBuild, formato oficial GGG `BuildInventorySlot` com `inventory_id`,
 * `slot_x`, `unique_name`, `additional_text`, e formato comunitário PoB/Mobalytics).
 */
export function normalizeImportedGearSlot(
  raw: unknown,
  fallbackSlotKey?: string
): GearSlotRecommendation | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;
  const nested =
    rec.item && typeof rec.item === "object"
      ? (rec.item as Record<string, unknown>)
      : rec;

  const slotX =
    typeof rec.slot_x === "number"
      ? rec.slot_x
      : typeof rec.slotX === "number"
        ? rec.slotX
        : typeof rec.x === "number"
          ? rec.x
          : undefined;

  const additionalTextRaw =
    typeof nested.additional_text === "string" && nested.additional_text.trim()
      ? nested.additional_text.trim()
      : typeof rec.additional_text === "string" && rec.additional_text.trim()
        ? rec.additional_text.trim()
        : typeof nested.notes === "string" && nested.notes.trim()
          ? nested.notes.trim()
          : "";

  const slotId = normalizeCanonicalSlotId(
    rec.slotId ??
      rec.slot_id ??
      rec.inventory_id ??
      rec.inventoryId ??
      rec.slot ??
      rec.slot_name ??
      rec.type ??
      fallbackSlotKey,
    slotX,
    additionalTextRaw
  );
  if (!slotId) return null;

  const uniqueName =
    typeof nested.unique_name === "string" && nested.unique_name.trim()
      ? nested.unique_name.trim()
      : typeof rec.unique_name === "string" && rec.unique_name.trim()
        ? rec.unique_name.trim()
        : "";

  const additionalLines = additionalTextRaw
    ? stripGggMarkup(additionalTextRaw)
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !/^[-_=—]{3,}$/.test(l))
    : [];

  const rawNamePt =
    typeof nested.itemNamePt === "string" && nested.itemNamePt.trim()
      ? nested.itemNamePt.trim()
      : "";
  const rawNameEn =
    uniqueName ||
    (typeof nested.itemNameEn === "string" && nested.itemNameEn.trim()
      ? nested.itemNameEn.trim()
      : typeof nested.name === "string" && nested.name.trim()
        ? nested.name.trim()
        : typeof nested.typeLine === "string" && nested.typeLine.trim()
          ? nested.typeLine.trim()
          : "");
  const rawBaseEn =
    typeof nested.baseTypeEn === "string" && nested.baseTypeEn.trim()
      ? nested.baseTypeEn.trim()
      : typeof nested.baseType === "string" && nested.baseType.trim()
        ? nested.baseType.trim()
        : typeof nested.base_type === "string" && nested.base_type.trim()
          ? nested.base_type.trim()
          : typeof nested.typeLine === "string" && nested.typeLine.trim()
            ? nested.typeLine.trim()
            : rawNameEn;

  // Se veio apenas `additional_text` (formato oficial GGG BuildInventorySlot para item raro/mágico):
  const firstNoteLine = additionalLines[0] ?? "";
  const isFirstLineHeader =
    /^(stat\s*priority|prioridade\s+de\s+atributos?)$/i.test(firstNoteLine);
  const inferredTitleFromNotes =
    !rawNamePt && !rawNameEn && firstNoteLine && !isFirstLineHeader
      ? firstNoteLine.length <= 64 && !/^[+-]?\d/.test(firstNoteLine)
        ? firstNoteLine
        : `${SLOT_LABELS_DEFAULT_PT[slotId] ?? slotId} (Recomendado)`
      : "";

  const itemNamePt = rawNamePt || rawNameEn || rawBaseEn || inferredTitleFromNotes;
  const itemNameEn = rawNameEn || rawBaseEn || inferredTitleFromNotes || rawNamePt;

  if (!itemNamePt && !itemNameEn) return null;

  const cleanBaseTypeEn = (rawBaseEn || itemNameEn)
    .replace(/\s*\([^)]*base[^)]*\)\s*$/i, "")
    .trim();

  const isFlaskOrCharm =
    slotId === "lifeFlask" ||
    slotId === "manaFlask" ||
    slotId.startsWith("charm");

  const rawRarity = uniqueName
    ? "unique"
    : typeof nested.rarity === "string"
      ? nested.rarity.toLowerCase()
      : isFlaskOrCharm
        ? "magic"
        : "rare";

  const rarity: GearSlotRecommendation["rarity"] =
    rawRarity === "unique" ||
    rawRarity === "rare" ||
    rawRarity === "magic" ||
    rawRarity === "normal" ||
    rawRarity === "gem"
      ? rawRarity
      : "rare";

  const toStringArray = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.map((x) => String(x).trim()).filter(Boolean)
      : [];

  const implicitsPt = toStringArray(
    nested.implicitsPt ?? nested.implicitMods ?? nested.implicits
  );
  const rawExplicits = toStringArray(
    nested.explicitsPt ?? nested.explicitMods ?? nested.explicits ?? nested.mods
  );

  // Remove cabeçalho "Stat Priority" das linhas de notas para manter mods limpos
  const noteDetailLines =
    additionalLines.length > 0
      ? (additionalLines[0] === inferredTitleFromNotes
          ? additionalLines.slice(1)
          : additionalLines
        ).filter(
          (l) => !/^(stat\s*priority|prioridade\s+de\s+atributos?)$/i.test(l)
        )
      : [];

  const explicitsPt =
    rawExplicits.length > 0 ? rawExplicits : noteDetailLines;

  const priorityStatsPt = toStringArray(
    nested.priorityStatsPt ?? nested.priorityStats
  );

  const runePt =
    typeof nested.runePt === "string" && nested.runePt.trim()
      ? nested.runePt.trim()
      : Array.isArray(nested.runes) && nested.runes.length > 0
        ? nested.runes.map(String).join(", ")
        : undefined;

  return {
    slotId,
    slotLabelPt:
      (typeof rec.slotLabelPt === "string" && rec.slotLabelPt.trim()) ||
      SLOT_LABELS_DEFAULT_PT[slotId] ||
      slotId,
    itemNamePt,
    itemNameEn,
    baseTypeEn: cleanBaseTypeEn || itemNameEn,
    rarity,
    ...(runePt ? { runePt } : {}),
    priorityStatsPt,
    ...(implicitsPt.length > 0 ? { implicitsPt } : {}),
    explicitsPt,
    ...(typeof nested.flavorPt === "string" && nested.flavorPt.trim()
      ? { flavorPt: nested.flavorPt.trim() }
      : {}),
  };
}

function inferChosenAttrFromNote(note?: string): "STR" | "DEX" | "INT" | undefined {
  if (!note) return undefined;
  const lower = note.trim().toLowerCase();
  if (lower === "str" || /\b(strength|for[çc]a|\+5\s*for|\+5\s*str)\b/.test(lower)) return "STR";
  if (lower === "dex" || /\b(dexterity|destreza|\+5\s*des|\+5\s*dex)\b/.test(lower)) return "DEX";
  if (lower === "int" || /\b(intelligence|intelig[êe]ncia|\+5\s*int)\b/.test(lower)) return "INT";
  return undefined;
}

/**
 * Valida e interpreta o conteúdo JSON de um arquivo `.build` oficial do Path of Exile 2.
 */
export function parseOfficialPoe2BuildJson(
  rawText: string,
  fallbackName?: string
): ParsedPoe2BuildResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("Arquivo inválido: o conteúdo não é um JSON .build válido.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Formato inválido: o arquivo .build/.json deve conter um objeto ou lista JSON válida.");
  }

  // Aceita também array JSON direto de equipamentos (ex: exportado do Editor de Equipamentos)
  const obj: Record<string, unknown> = Array.isArray(parsed)
    ? { inventory_slots: parsed, passives: [] }
    : (parsed as Record<string, unknown>);

  const hasPassives = Array.isArray(obj.passives);
  const hasSkills = Array.isArray(obj.skills) || Array.isArray(obj.groups);
  const hasGear = Boolean(
    obj.inventory_slots ||
      obj.gearSlots ||
      obj.equipment ||
      obj.items ||
      obj.act_stages
  );

  if (!hasPassives && !hasSkills && !hasGear) {
    throw new Error(
      "Formato inválido: o arquivo .build/.json precisa conter ao menos passivas ('passives'), habilidades ('skills') ou equipamentos ('inventory_slots' / 'gearSlots')."
    );
  }

  const rawPassives = Array.isArray(obj.passives) ? obj.passives : [];
  const rawSkillsInput = Array.isArray(obj.skills)
    ? obj.skills
    : Array.isArray(obj.groups)
      ? obj.groups
      : [];

  const name =
    (typeof obj.name === "string" && obj.name.trim()) ||
    fallbackName?.replace(/\.build$/i, "").trim() ||
    "Build Importada";

  const classNameRaw =
    typeof obj.class === "string"
      ? obj.class.trim()
      : typeof obj.classId === "string"
        ? obj.classId.trim()
        : "";

  const ascendancyNameRaw =
    typeof obj.ascendancy === "string" ? obj.ascendancy.trim() : "";

  const passiveEntries: Array<{ gameId: string; chosenAttr?: "STR" | "DEX" | "INT" }> = [];
  const seen = new Set<string>();

  for (const entry of rawPassives) {
    let gameId = "";
    let note: string | undefined;
    if (typeof entry === "string" || typeof entry === "number") {
      gameId = String(entry).trim();
    } else if (entry && typeof entry === "object") {
      const rec = entry as Record<string, unknown>;
      if (typeof rec.id === "string" || typeof rec.id === "number") {
        gameId = String(rec.id).trim();
      }
      if (typeof rec.additional_text === "string") note = rec.additional_text;
    }
    if (!gameId || seen.has(gameId)) continue;
    seen.add(gameId);
    passiveEntries.push({
      gameId,
      chosenAttr: inferChosenAttrFromNote(note),
    });
  }

  // Normaliza inventory_slots e act_stages (suporta formato GuiaBuild e formato oficial GGG)
  const validActs: ActStageId[] = [
    "act1",
    "act2",
    "act3",
    "act4",
    "act5",
    "act6",
    "endgame",
  ];
  const activeAct: ActStageId =
    typeof obj.active_act === "string" &&
    validActs.includes(obj.active_act as ActStageId)
      ? (obj.active_act as ActStageId)
      : detectActStageFromBuildMeta(
            fallbackName ?? "",
            name,
            obj as Partial<Poe2BuildFileSchema>
          ).stageId ?? "act1";

  const rawInvSource =
    obj.inventory_slots ?? obj.gearSlots ?? obj.equipment ?? obj.items;
  const rawInvNormalized: GearSlotRecommendation[] = Array.isArray(rawInvSource)
    ? rawInvSource
        .map((s) => normalizeImportedGearSlot(s))
        .filter((s): s is GearSlotRecommendation => s !== null)
    : rawInvSource && typeof rawInvSource === "object"
      ? Object.entries(rawInvSource as Record<string, unknown>)
          .map(([k, v]) => normalizeImportedGearSlot(v, k))
          .filter((s): s is GearSlotRecommendation => s !== null)
      : [];

  // Deduplica por slotId mantendo a entrada mais completa/recente
  const dedupBySlot = new Map<string, GearSlotRecommendation>();
  for (const slot of rawInvNormalized) {
    dedupBySlot.set(slot.slotId, slot);
  }
  const normalizedInventorySlots = Array.from(dedupBySlot.values());

  const normalizedActStages: Partial<Record<ActStageId, Poe2BuildActStageData>> =
    {};

  if (obj.act_stages && typeof obj.act_stages === "object") {
    for (const [actKey, stageVal] of Object.entries(
      obj.act_stages as Record<string, unknown>
    )) {
      if (!validActs.includes(actKey as ActStageId)) continue;
      if (!stageVal || typeof stageVal !== "object") continue;
      const stageRec = stageVal as Record<string, unknown>;
      const rawList = Array.isArray(stageRec.gearSlots)
        ? stageRec.gearSlots
        : Array.isArray(stageRec.inventory_slots)
          ? stageRec.inventory_slots
          : [];
      const gearSlots = rawList
        .map((s) => normalizeImportedGearSlot(s))
        .filter((s): s is GearSlotRecommendation => s !== null);
      const stageNodes = Array.isArray(stageRec.allocatedNodeIds)
        ? stageRec.allocatedNodeIds.filter((n): n is string => typeof n === "string" && n.trim().length > 0)
        : undefined;
      const stageAttrs =
        stageRec.attributeChoices && typeof stageRec.attributeChoices === "object"
          ? (stageRec.attributeChoices as Record<string, "STR" | "DEX" | "INT">)
          : undefined;
      const stageSkills = Array.isArray(stageRec.skills)
        ? (stageRec.skills as Poe2BuildSkillEntry[])
        : undefined;
      const stageNotes =
        typeof stageRec.notesPt === "string" ? stageRec.notesPt : undefined;

      if (
        gearSlots.length > 0 ||
        (stageNodes && stageNodes.length > 0) ||
        (stageSkills && stageSkills.length > 0)
      ) {
        normalizedActStages[actKey as ActStageId] = {
          gearSlots,
          ...(stageNodes && stageNodes.length > 0 ? { allocatedNodeIds: stageNodes } : {}),
          ...(stageAttrs && Object.keys(stageAttrs).length > 0 ? { attributeChoices: stageAttrs } : {}),
          ...(stageSkills && stageSkills.length > 0 ? { skills: stageSkills } : {}),
          ...(stageNotes ? { notesPt: stageNotes } : {}),
        };
      }
    }
  }

  if (
    Object.keys(normalizedActStages).length === 0 &&
    normalizedInventorySlots.length > 0
  ) {
    normalizedActStages[activeAct] = { gearSlots: normalizedInventorySlots };
  }

  const finalInventorySlots =
    normalizedInventorySlots.length > 0
      ? normalizedInventorySlots
      : (normalizedActStages[activeAct]?.gearSlots ?? []);

  return {
    name,
    fileName: `${slugifyBuildFilename(fallbackName || name)}.build`,
    classNameRaw,
    ascendancyNameRaw,
    passiveEntries,
    normalizedInventorySlots: finalInventorySlots,
    normalizedActStages,
    activeAct,
    rawBuildJson: {
      name,
      author: typeof obj.author === "string" ? obj.author : "Importado (.build)",
      ...(typeof obj.link === "string" ? { link: obj.link } : {}),
      ...(typeof obj.description === "string" ? { description: obj.description } : {}),
      ...(classNameRaw ? { class: classNameRaw } : {}),
      ...(ascendancyNameRaw ? { ascendancy: ascendancyNameRaw } : {}),
      passives: rawPassives as Poe2BuildPassiveEntry[],
      skills: rawSkillsInput as Poe2BuildSkillEntry[],
      inventory_slots: finalInventorySlots,
      active_act: activeAct,
      ...(Object.keys(normalizedActStages).length > 0
        ? { act_stages: normalizedActStages }
        : {}),
      ...(obj.build_mode === "single" || obj.build_mode === "progression"
        ? { build_mode: obj.build_mode }
        : {}),
      ...(obj.progression_status === "in_progress" ||
      obj.progression_status === "completed"
        ? { progression_status: obj.progression_status }
        : {}),
    },
  };
}

const STAGE_ORDER: ActStageId[] = [
  "act1",
  "act2",
  "act3",
  "act4",
  "act5",
  "act6",
  "endgame",
];

const STAGE_LABEL_PT: Record<ActStageId, string> = {
  act1: "Ato 1",
  act2: "Ato 2",
  act3: "Ato 3",
  act4: "Ato 4",
  act5: "Ato 5",
  act6: "Ato 6",
  endgame: "Endgame",
};

export const VALID_POE2_CLASS_IDS = [
  "witch",
  "sorceress",
  "ranger",
  "huntress",
  "mercenary",
  "warrior",
  "monk",
  "druid",
  "duelist",
  "shadow",
] as const;

export type Poe2ClassId = (typeof VALID_POE2_CLASS_IDS)[number];

const ASCENDANCY_TO_CLASS: Record<string, { classId: Poe2ClassId; ascSlug: string }> = {
  // Druid
  druid1: { classId: "druid", ascSlug: "oracle" },
  druid2: { classId: "druid", ascSlug: "shaman" },
  oracle: { classId: "druid", ascSlug: "oracle" },
  oraculo: { classId: "druid", ascSlug: "oracle" },
  shaman: { classId: "druid", ascSlug: "shaman" },
  xama: { classId: "druid", ascSlug: "shaman" },
  // Witch
  witch1: { classId: "witch", ascSlug: "infernalist" },
  witch2: { classId: "witch", ascSlug: "blood-mage" },
  witch3: { classId: "witch", ascSlug: "lich" },
  witch3b: { classId: "witch", ascSlug: "abyssal-lich" },
  "blood mage": { classId: "witch", ascSlug: "blood-mage" },
  "blood-mage": { classId: "witch", ascSlug: "blood-mage" },
  bloodmage: { classId: "witch", ascSlug: "blood-mage" },
  "maga de sangue": { classId: "witch", ascSlug: "blood-mage" },
  infernalist: { classId: "witch", ascSlug: "infernalist" },
  infernalista: { classId: "witch", ascSlug: "infernalist" },
  "abyssal lich": { classId: "witch", ascSlug: "abyssal-lich" },
  "abyssal-lich": { classId: "witch", ascSlug: "abyssal-lich" },
  "lich abissal": { classId: "witch", ascSlug: "abyssal-lich" },
  lich: { classId: "witch", ascSlug: "lich" },
  // Sorceress
  sorceress1: { classId: "sorceress", ascSlug: "stormweaver" },
  sorceress2: { classId: "sorceress", ascSlug: "chronomancer" },
  sorceress3: { classId: "sorceress", ascSlug: "disciple-of-varashta" },
  stormweaver: { classId: "sorceress", ascSlug: "stormweaver" },
  "tecela de tempestades": { classId: "sorceress", ascSlug: "stormweaver" },
  chronomancer: { classId: "sorceress", ascSlug: "chronomancer" },
  cronomante: { classId: "sorceress", ascSlug: "chronomancer" },
  "disciple of varashta": { classId: "sorceress", ascSlug: "disciple-of-varashta" },
  "disciple-of-varashta": { classId: "sorceress", ascSlug: "disciple-of-varashta" },
  "discipula de varashta": { classId: "sorceress", ascSlug: "disciple-of-varashta" },
  // Ranger
  ranger1: { classId: "ranger", ascSlug: "deadeye" },
  ranger3: { classId: "ranger", ascSlug: "pathfinder" },
  deadeye: { classId: "ranger", ascSlug: "deadeye" },
  "olho de aguia": { classId: "ranger", ascSlug: "deadeye" },
  pathfinder: { classId: "ranger", ascSlug: "pathfinder" },
  desbravadora: { classId: "ranger", ascSlug: "pathfinder" },
  // Huntress
  huntress1: { classId: "huntress", ascSlug: "amazon" },
  huntress2: { classId: "huntress", ascSlug: "spirit-walker" },
  huntress3: { classId: "huntress", ascSlug: "ritualist" },
  amazon: { classId: "huntress", ascSlug: "amazon" },
  amazona: { classId: "huntress", ascSlug: "amazon" },
  "spirit walker": { classId: "huntress", ascSlug: "spirit-walker" },
  "spirit-walker": { classId: "huntress", ascSlug: "spirit-walker" },
  "andarilha espiritual": { classId: "huntress", ascSlug: "spirit-walker" },
  ritualist: { classId: "huntress", ascSlug: "ritualist" },
  ritualista: { classId: "huntress", ascSlug: "ritualist" },
  // Mercenary
  mercenary1: { classId: "mercenary", ascSlug: "tactician" },
  mercenary2: { classId: "mercenary", ascSlug: "witchhunter" },
  mercenary3: { classId: "mercenary", ascSlug: "gemling-legionnaire" },
  witchhunter: { classId: "mercenary", ascSlug: "witchhunter" },
  "witch hunter": { classId: "mercenary", ascSlug: "witchhunter" },
  "cacador de bruxas": { classId: "mercenary", ascSlug: "witchhunter" },
  "gemling legionnaire": { classId: "mercenary", ascSlug: "gemling-legionnaire" },
  "gemling-legionnaire": { classId: "mercenary", ascSlug: "gemling-legionnaire" },
  "legionario gemifero": { classId: "mercenary", ascSlug: "gemling-legionnaire" },
  tactician: { classId: "mercenary", ascSlug: "tactician" },
  tatico: { classId: "mercenary", ascSlug: "tactician" },
  // Warrior
  warrior1: { classId: "warrior", ascSlug: "titan" },
  warrior2: { classId: "warrior", ascSlug: "warbringer" },
  warrior3: { classId: "warrior", ascSlug: "smith-of-kitava" },
  titan: { classId: "warrior", ascSlug: "titan" },
  tita: { classId: "warrior", ascSlug: "titan" },
  warbringer: { classId: "warrior", ascSlug: "warbringer" },
  "arauto da guerra": { classId: "warrior", ascSlug: "warbringer" },
  "smith of kitava": { classId: "warrior", ascSlug: "smith-of-kitava" },
  "smith-of-kitava": { classId: "warrior", ascSlug: "smith-of-kitava" },
  "ferreiro de kitava": { classId: "warrior", ascSlug: "smith-of-kitava" },
  // Monk
  monk1: { classId: "monk", ascSlug: "martial-artist" },
  monk2: { classId: "monk", ascSlug: "invoker" },
  monk3: { classId: "monk", ascSlug: "acolyte-of-chayula" },
  "martial artist": { classId: "monk", ascSlug: "martial-artist" },
  "martial-artist": { classId: "monk", ascSlug: "martial-artist" },
  "artista marcial": { classId: "monk", ascSlug: "martial-artist" },
  invoker: { classId: "monk", ascSlug: "invoker" },
  invocador: { classId: "monk", ascSlug: "invoker" },
  "acolyte of chayula": { classId: "monk", ascSlug: "acolyte-of-chayula" },
  "acolyte-of-chayula": { classId: "monk", ascSlug: "acolyte-of-chayula" },
  "acolito de chayula": { classId: "monk", ascSlug: "acolyte-of-chayula" },
  chayula: { classId: "monk", ascSlug: "acolyte-of-chayula" },
  // Duelist
  duelist1: { classId: "duelist", ascSlug: "master-at-arms" },
  duelist2: { classId: "duelist", ascSlug: "knight" },
  "master at arms": { classId: "duelist", ascSlug: "master-at-arms" },
  "master-at-arms": { classId: "duelist", ascSlug: "master-at-arms" },
  "mestre de armas": { classId: "duelist", ascSlug: "master-at-arms" },
  knight: { classId: "duelist", ascSlug: "knight" },
  cavaleiro: { classId: "duelist", ascSlug: "knight" },
  // Shadow
  shadow1: { classId: "shadow", ascSlug: "assassin" },
  shadow2: { classId: "shadow", ascSlug: "infiltrator" },
  assassin: { classId: "shadow", ascSlug: "assassin" },
  assassino: { classId: "shadow", ascSlug: "assassin" },
  infiltrator: { classId: "shadow", ascSlug: "infiltrator" },
  infiltrador: { classId: "shadow", ascSlug: "infiltrator" },
};

const SORTED_ASCENDANCY_KEYS = Object.keys(ASCENDANCY_TO_CLASS).sort(
  (a, b) => b.length - a.length
);

const CLASS_ALIASES: Array<{ id: Poe2ClassId; pattern: RegExp }> = [
  { id: "druid", pattern: /\b(druid|druida)\b/i },
  { id: "sorceress", pattern: /\b(sorceress|feiticeira)\b/i },
  { id: "witch", pattern: /\b(witch|bruxa)\b/i },
  { id: "huntress", pattern: /\b(huntress|ca[çc]adora)\b/i },
  { id: "ranger", pattern: /\b(ranger|patrulheira)\b/i },
  { id: "mercenary", pattern: /\b(mercenary|mercen[áa]rio)\b/i },
  { id: "warrior", pattern: /\b(warrior|guerreiro)\b/i },
  { id: "monk", pattern: /\b(monk|monge)\b/i },
  { id: "duelist", pattern: /\b(duelist|duelista)\b/i },
  { id: "shadow", pattern: /\b(shadow|sombra)\b/i },
];

function stripAccentsLower(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function isValidPoe2ClassId(value: string): value is Poe2ClassId {
  return (VALID_POE2_CLASS_IDS as readonly string[]).includes(
    value.trim().toLowerCase()
  );
}

/**
 * Detecta automaticamente a classe base (e ascendência, se presente) a partir dos
 * campos oficiais do `.build` (`class`, `ascendancy`) e também do nome do arquivo/build.
 */
export function detectClassAndAscendancyFromBuild(params: {
  classNameRaw?: string;
  ascendancyNameRaw?: string;
  buildName?: string;
  fileName?: string;
}): { classId: Poe2ClassId | ""; ascendancySlug: string } {
  // 1. Campo `ascendancy` explícito no JSON (mais específico)
  if (params.ascendancyNameRaw) {
    const key = stripAccentsLower(params.ascendancyNameRaw);
    const matched = ASCENDANCY_TO_CLASS[key];
    if (matched) {
      return { classId: matched.classId, ascendancySlug: matched.ascSlug };
    }
  }

  // 2. Campo `class` explícito no JSON
  if (params.classNameRaw) {
    const key = stripAccentsLower(params.classNameRaw);
    if (isValidPoe2ClassId(key)) {
      return { classId: key, ascendancySlug: "" };
    }
    for (const entry of CLASS_ALIASES) {
      if (entry.pattern.test(params.classNameRaw)) {
        return { classId: entry.id, ascendancySlug: "" };
      }
    }
  }

  // 3. Fallback pelo nome da build ou nome do arquivo (ex.: "Raxx's 1.0 Plant Oracle Druid")
  const combinedText = `${params.buildName ?? ""} ${params.fileName ?? ""}`;
  const combinedNorm = stripAccentsLower(combinedText);

  let detectedAsc: { classId: Poe2ClassId; ascSlug: string } | null = null;
  for (const ascKey of SORTED_ASCENDANCY_KEYS) {
    const escaped = ascKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(combinedNorm)) {
      detectedAsc = ASCENDANCY_TO_CLASS[ascKey];
      break;
    }
  }
  if (detectedAsc) {
    return { classId: detectedAsc.classId, ascendancySlug: detectedAsc.ascSlug };
  }

  for (const entry of CLASS_ALIASES) {
    if (entry.pattern.test(combinedText)) {
      return { classId: entry.id, ascendancySlug: "" };
    }
  }

  return { classId: "", ascendancySlug: "" };
}

/**
 * Remove sufixos de ato/etapa/extensão para extrair o nome-raiz da build e comparar famílias.
 */
export function stripStageFromBuildName(raw: string): string {
  return raw
    .replace(/\.(build|json)$/i, "")
    .replace(
      /\b(cruel\s*)?(act|ato)\s*[1-6]\b|\b(end\s*game|endgame|fim\s*de\s*jogo|maps|atlas|pinnacle|t15|late\s*game|mid\s*game|early\s*game|leveling|starter|campaign|campanha|final)\b/gi,
      ""
    )
    .replace(/\b(lv|lvl|level|nivel|nível)\s*\d+(\s*[-–]\s*\d+)?\b/gi, "")
    .replace(/[-_–|()[\]]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Detecta a etapa (Ato 1–6 ou Endgame) a partir do nome do arquivo, título da build ou active_act.
 */
export function detectActStageFromBuildMeta(
  fileName: string,
  buildName: string,
  rawObj?: Partial<Poe2BuildFileSchema>
): {
  stageId: ActStageId | null;
  confidence: "high" | "medium" | "none";
  reasonPt: string;
} {
  const combined = `${fileName} ${buildName}`.toLowerCase();

  if (
    /\b(end\s*game|endgame|fim\s*de\s*jogo|maps?|atlas|pinnacle|t1[4-8]|late\s*game|final|chaos\s*inoculation|uber|min[-\s]?max)\b/i.test(
      combined
    ) ||
    /(?:^|[\s_+(-])ci(?:$|[\s_.)\-])/i.test(combined)
  ) {
    return {
      stageId: "endgame",
      confidence: "high",
      reasonPt: "Identificado como Endgame pelo nome",
    };
  }
  if (/\b(acts?|atos?)\s*5\s*(?:&|e|a|-|\/)\s*6\b/i.test(combined)) {
    return {
      stageId: "act5",
      confidence: "high",
      reasonPt: "Identificado como Atos 5 & 6",
    };
  }
  if (/\b(cruel\s*(act|ato)\s*3|(act|ato)\s*6)\b/i.test(combined)) {
    return { stageId: "act6", confidence: "high", reasonPt: "Identificado como Ato 6" };
  }
  if (/\b(cruel\s*(act|ato)\s*2|(act|ato)\s*5)\b/i.test(combined)) {
    return { stageId: "act5", confidence: "high", reasonPt: "Identificado como Ato 5" };
  }
  if (/\b(cruel\s*(act|ato)\s*1|(act|ato)\s*4|\bcruel\b)\b/i.test(combined)) {
    return { stageId: "act4", confidence: "high", reasonPt: "Identificado como Ato 4" };
  }
  if (/\b((act|ato)\s*3|mid\s*game)\b/i.test(combined)) {
    return { stageId: "act3", confidence: "high", reasonPt: "Identificado como Ato 3" };
  }
  if (/\b(act|ato)\s*2\b/i.test(combined)) {
    return { stageId: "act2", confidence: "high", reasonPt: "Identificado como Ato 2" };
  }
  if (
    /\b((act|ato)\s*1|starter|early\s*game|in[íi]cio|campaign|campanha|leveling)\b/i.test(
      combined
    )
  ) {
    return { stageId: "act1", confidence: "high", reasonPt: "Identificado como Ato 1 / Campanha" };
  }

  // Fallback pelo campo active_act no JSON (se não for o padrão act1 vazio)
  if (
    rawObj?.active_act &&
    STAGE_ORDER.includes(rawObj.active_act) &&
    (rawObj.active_act !== "act1" || rawObj.build_mode === "progression")
  ) {
    return {
      stageId: rawObj.active_act,
      confidence: "medium",
      reasonPt: `Etapa informada no arquivo (${STAGE_LABEL_PT[rawObj.active_act]})`,
    };
  }

  return { stageId: null, confidence: "none", reasonPt: "Etapa não especificada no nome" };
}

export interface AnalyzedImportBuildItem {
  index: number;
  fileName: string;
  rawText: string;
  parsedName: string;
  baseRootName: string;
  classNameRaw?: string;
  ascendancyNameRaw?: string;
  detectedClassId: Poe2ClassId | "";
  detectedAscendancySlug: string;
  passivesCount: number;
  skillsCount: number;
  equipmentCount: number;
  detectedStageId: ActStageId | null;
  assignedStageId: ActStageId;
  stageConfidence: "high" | "medium" | "none";
  stageReasonPt: string;
  internalActsCount: number;
  internalBuildMode?: Poe2BuildMode;
  error?: string;
}

export interface ImportedBuildBatchAnalysis {
  items: AnalyzedImportBuildItem[];
  validCount: number;
  errorCount: number;
  detectedMode: Poe2BuildMode;
  reasonPt: string;
  suggestedSequenceName: string;
  suggestedClassId: Poe2ClassId | "";
}

function normalizeRootKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function shareSimilarRoot(roots: string[]): boolean {
  const nonEmpty = roots.map(normalizeRootKey).filter((r) => r.length >= 3);
  if (nonEmpty.length < 2) return false;
  const firstTokens = new Set(nonEmpty[0].split(" ").filter((t) => t.length >= 3));
  if (firstTokens.size === 0) return false;

  let matching = 1;
  for (let i = 1; i < nonEmpty.length; i++) {
    const tokens = nonEmpty[i].split(" ").filter((t) => t.length >= 3);
    const overlap = tokens.filter((t) => firstTokens.has(t)).length;
    if (overlap >= 1 && overlap / Math.min(firstTokens.size, tokens.length || 1) >= 0.5) {
      matching++;
    }
  }
  return matching === nonEmpty.length;
}

/**
 * Analisa 1 ou vários arquivos `.build` e identifica automaticamente se pertencem
 * à mesma sequência (Atos 1–6 → Endgame) ou se são builds únicas independentes.
 */
export function analyzeImportedBuildBatch(
  files: Array<{ fileName: string; rawText: string }>
): ImportedBuildBatchAnalysis {
  const items: AnalyzedImportBuildItem[] = files.map((file, index) => {
    try {
      const parsed = parseOfficialPoe2BuildJson(file.rawText, file.fileName);
      const stageInfo = detectActStageFromBuildMeta(
        file.fileName,
        parsed.name,
        parsed.rawBuildJson
      );
      const baseRoot =
        stripStageFromBuildName(parsed.name) ||
        stripStageFromBuildName(file.fileName) ||
        parsed.name;
      const detectedClass = detectClassAndAscendancyFromBuild({
        classNameRaw: parsed.classNameRaw,
        ascendancyNameRaw: parsed.ascendancyNameRaw,
        buildName: parsed.name,
        fileName: file.fileName,
      });

      return {
        index,
        fileName: file.fileName,
        rawText: file.rawText,
        parsedName: parsed.name,
        baseRootName: baseRoot,
        classNameRaw: parsed.classNameRaw,
        ascendancyNameRaw: parsed.ascendancyNameRaw,
        detectedClassId: detectedClass.classId,
        detectedAscendancySlug: detectedClass.ascendancySlug,
        passivesCount: parsed.passiveEntries.length,
        skillsCount: Array.isArray(parsed.rawBuildJson.skills)
          ? parsed.rawBuildJson.skills.length
          : 0,
        equipmentCount: parsed.normalizedInventorySlots.length,
        detectedStageId: stageInfo.stageId,
        assignedStageId: stageInfo.stageId ?? "act1",
        stageConfidence: stageInfo.confidence,
        stageReasonPt: stageInfo.reasonPt,
        internalActsCount: Object.keys(parsed.normalizedActStages).length,
        internalBuildMode: parsed.rawBuildJson.build_mode,
      };
    } catch (err) {
      return {
        index,
        fileName: file.fileName,
        rawText: file.rawText,
        parsedName: file.fileName.replace(/\.(build|json)$/i, ""),
        baseRootName: file.fileName.replace(/\.(build|json)$/i, ""),
        detectedClassId: "",
        detectedAscendancySlug: "",
        passivesCount: 0,
        skillsCount: 0,
        equipmentCount: 0,
        detectedStageId: null,
        assignedStageId: "act1",
        stageConfidence: "none",
        stageReasonPt: "Arquivo inválido",
        internalActsCount: 0,
        error: err instanceof Error ? err.message : "JSON inválido",
      };
    }
  });

  const validItems = items.filter((i) => !i.error);
  const errorCount = items.length - validItems.length;

  const detectedClassesInValid = validItems
    .map((i) => i.detectedClassId)
    .filter((c): c is Poe2ClassId => Boolean(c));
  const uniqueDetectedClasses = new Set(detectedClassesInValid);
  const suggestedClassId: Poe2ClassId | "" =
    uniqueDetectedClasses.size === 1
      ? detectedClassesInValid[0]
      : detectedClassesInValid[0] ?? "";

  // Caso 1: apenas 1 arquivo válido
  if (validItems.length <= 1) {
    const single = validItems[0];
    const isInternalProgression = Boolean(
      single &&
        (single.internalBuildMode === "progression" ||
          single.internalActsCount >= 2)
    );
    return {
      items,
      validCount: validItems.length,
      errorCount,
      detectedMode: isInternalProgression ? "progression" : "single",
      reasonPt: isInternalProgression
        ? `Arquivo único com ${single.internalActsCount} etapas internas — identificado como Sequência até o Endgame.`
        : "Arquivo único — identificado como Build Única.",
      suggestedSequenceName: single?.baseRootName || single?.parsedName || "",
      suggestedClassId,
    };
  }

  // Caso 2: múltiplos arquivos válidos
  const distinctClasses = new Set(
    validItems
      .map((i) => i.detectedClassId || i.classNameRaw?.trim().toLowerCase())
      .filter((v): v is string => Boolean(v))
  );
  const distinctAscs = new Set(
    validItems
      .map((i) => i.ascendancyNameRaw?.trim().toLowerCase())
      .filter((v): v is string => Boolean(v))
  );

  const compatibleClass = distinctClasses.size <= 1 && distinctAscs.size <= 1;
  const similarRoot = shareSimilarRoot(validItems.map((i) => i.baseRootName));

  const explicitStages = validItems
    .map((i) => i.detectedStageId)
    .filter((s): s is ActStageId => s !== null);
  const distinctExplicitStages = new Set(explicitStages);

  // Verifica se há progressão crescente clara de pontos passivos (ex.: 15, 42, 85, 118)
  const passiveCounts = validItems.map((i) => i.passivesCount);
  const distinctPassiveCounts = new Set(passiveCounts);
  const hasPassiveProgression =
    distinctPassiveCounts.size >= 2 &&
    Math.max(...passiveCounts) - Math.min(...passiveCounts) >= 8;

  // Resolve colisões de etapa (ex.: "Maps" 139 passivas + "CI" 156 passivas ambos em endgame)
  // mantendo o arquivo com mais passivas na etapa mais avançada e distribuindo os anteriores em etapas livres.
  const byStage = new Map<ActStageId, AnalyzedImportBuildItem[]>();
  for (const item of validItems) {
    if (!item.detectedStageId) continue;
    const list = byStage.get(item.detectedStageId) ?? [];
    list.push(item);
    byStage.set(item.detectedStageId, list);
  }

  const usedStages = new Set<ActStageId>();
  for (const [st, list] of byStage.entries()) {
    if (list.length === 1) {
      list[0].assignedStageId = st;
      usedStages.add(st);
      continue;
    }
    // Ordena do mais avançado (mais passivas) para o menos avançado
    const sortedDesc = [...list].sort((a, b) => b.passivesCount - a.passivesCount);
    sortedDesc[0].assignedStageId = st;
    usedStages.add(st);
    const stIdx = STAGE_ORDER.indexOf(st);
    for (let k = 1; k < sortedDesc.length; k++) {
      let chosen: ActStageId | null = null;
      // Procura etapa livre imediatamente anterior
      for (let j = stIdx - 1; j >= 0; j--) {
        if (!usedStages.has(STAGE_ORDER[j])) {
          chosen = STAGE_ORDER[j];
          break;
        }
      }
      if (!chosen) {
        chosen = STAGE_ORDER.find((cand) => !usedStages.has(cand)) ?? st;
      }
      sortedDesc[k].assignedStageId = chosen;
      usedStages.add(chosen);
    }
  }

  // Atribui etapas ordenadas automaticamente para quem não tinha etapa explícita
  const sortedWithoutStage = [...validItems]
    .filter((i) => i.detectedStageId === null)
    .sort((a, b) => a.passivesCount - b.passivesCount);

  for (const item of sortedWithoutStage) {
    const nextFree =
      STAGE_ORDER.find((st) => !usedStages.has(st)) ?? "endgame";
    item.assignedStageId = nextFree;
    usedStages.add(nextFree);
  }

  // Reordena os itens válidos pela ordem das etapas (Ato 1 → Endgame) quando faz sentido
  const isSameSequence =
    (compatibleClass || similarRoot) &&
    (distinctExplicitStages.size >= 2 ||
      (similarRoot && hasPassiveProgression));

  const sortedItems = isSameSequence
    ? [
        ...validItems.sort(
          (a, b) =>
            STAGE_ORDER.indexOf(a.assignedStageId) -
            STAGE_ORDER.indexOf(b.assignedStageId)
        ),
        ...items.filter((i) => Boolean(i.error)),
      ]
    : items;

  const suggestedSequenceName =
    validItems.find((i) => i.baseRootName.length >= 2)?.baseRootName ||
    validItems[0]?.parsedName ||
    "Minha Sequência PoE 2";

  if (isSameSequence) {
    const stagesSummary = sortedItems
      .filter((i) => !i.error)
      .map((i) => STAGE_LABEL_PT[i.assignedStageId])
      .join(" → ");
    return {
      items: sortedItems,
      validCount: validItems.length,
      errorCount,
      detectedMode: "progression",
      reasonPt: `Mesma sequência detectada (${validItems.length} arquivos compatíveis): ${stagesSummary}. Você pode mesclá-los em uma única build progressiva até o Endgame.`,
      suggestedSequenceName,
      suggestedClassId,
    };
  }

  const mismatchHint =
    distinctClasses.size > 1 || distinctAscs.size > 1
      ? "classes/ascendências diferentes"
      : "nomes/estruturas independentes sem relação de atos";

  return {
    items: sortedItems,
    validCount: validItems.length,
    errorCount,
    detectedMode: "single",
    reasonPt: `Builds únicas detectadas (${validItems.length} arquivos com ${mismatchHint}). Recomendado importar cada arquivo como uma build separada.`,
    suggestedSequenceName,
    suggestedClassId: uniqueDetectedClasses.size === 1 ? suggestedClassId : "",
  };
}

/**
 * Mescla múltiplos arquivos `.build` em uma única build de Sequência (Atos 1–6 → Endgame).
 */
export function mergeBuildFilesIntoProgression(
  entries: Array<{ rawText: string; fileName: string; stageId: ActStageId }>,
  sequenceName: string
): Poe2BuildFileSchema {
  if (entries.length === 0) {
    throw new Error("Nenhum arquivo .build informado para mesclagem.");
  }

  const ordered = [...entries].sort(
    (a, b) => STAGE_ORDER.indexOf(a.stageId) - STAGE_ORDER.indexOf(b.stageId)
  );

  const actStages: Partial<Record<ActStageId, Poe2BuildActStageData>> = {};
  let latestParsed = parseOfficialPoe2BuildJson(
    ordered[0].rawText,
    ordered[0].fileName
  );
  let latestStage: ActStageId = ordered[0].stageId;
  let classNameRaw: string | undefined;
  let ascendancyNameRaw: string | undefined;
  const mergedSkillsMap = new Map<string, Poe2BuildSkillEntry>();

  for (const entry of ordered) {
    const parsed = parseOfficialPoe2BuildJson(entry.rawText, entry.fileName);
    latestParsed = parsed;
    latestStage = entry.stageId;

    if (parsed.classNameRaw) classNameRaw = parsed.classNameRaw;
    if (parsed.ascendancyNameRaw) ascendancyNameRaw = parsed.ascendancyNameRaw;

    const passiveIds = parsed.passiveEntries.map((p) => p.gameId);
    const stageAttrChoices: Record<string, "STR" | "DEX" | "INT"> = {};
    for (const p of parsed.passiveEntries) {
      if (p.chosenAttr) stageAttrChoices[p.gameId] = p.chosenAttr;
    }
    const stageSkills = Array.isArray(parsed.rawBuildJson.skills)
      ? parsed.rawBuildJson.skills
      : [];

    // Se o arquivo individual já tinha act_stages internos, preserva todos
    if (Object.keys(parsed.normalizedActStages).length > 1) {
      for (const [k, st] of Object.entries(parsed.normalizedActStages)) {
        if (st && hasStageContent(st)) {
          actStages[k as ActStageId] = st;
        }
      }
    } else {
      const stagePayload: Poe2BuildActStageData = {
        gearSlots: parsed.normalizedInventorySlots,
        allocatedNodeIds: passiveIds,
        ...(Object.keys(stageAttrChoices).length > 0
          ? { attributeChoices: stageAttrChoices }
          : {}),
        ...(stageSkills.length > 0 ? { skills: stageSkills } : {}),
        notesPt: `Importado de ${entry.fileName}`,
      };
      actStages[entry.stageId] = stagePayload;

      // Se o arquivo representa explicitamente "Acts 5 & 6" (ou "Atos 5 e 6") e não há
      // outro arquivo dedicado ao Ato 6, preenche também act6 com os mesmos dados.
      const isActs5And6 = /\b(acts?|atos?)\s*5\s*(?:&|e|a|-|\/)\s*6\b/i.test(
        `${entry.fileName} ${parsed.name}`
      );
      const hasExplicitAct6 = ordered.some(
        (o) => o !== entry && o.stageId === "act6"
      );
      if (isActs5And6 && entry.stageId === "act5" && !hasExplicitAct6) {
        actStages.act6 = { ...stagePayload };
        latestStage = "act6";
      }
    }

    if (Array.isArray(parsed.rawBuildJson.skills)) {
      for (const sk of parsed.rawBuildJson.skills) {
        const key = typeof sk === "string" ? sk : sk.id;
        if (key) mergedSkillsMap.set(key, sk);
      }
    }
  }

  const hasEndgame = Boolean(actStages.endgame);
  const activeGear =
    actStages[latestStage]?.gearSlots ?? latestParsed.normalizedInventorySlots;

  return {
    name: sequenceName.trim(),
    author: latestParsed.rawBuildJson.author ?? "Importado (.build)",
    ...(classNameRaw ? { class: classNameRaw } : {}),
    ...(ascendancyNameRaw ? { ascendancy: ascendancyNameRaw } : {}),
    passives: latestParsed.rawBuildJson.passives,
    skills: Array.from(mergedSkillsMap.values()),
    inventory_slots: activeGear,
    active_act: latestStage,
    act_stages: actStages,
    build_mode: "progression",
    progression_status: hasEndgame ? "completed" : "in_progress",
  };
}
