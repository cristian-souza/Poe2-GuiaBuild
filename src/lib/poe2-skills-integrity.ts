import type { ParsedSkillGroupItem } from "@/lib/poe2-build-export";

export const MAX_SKILL_GROUPS_POE2 = 9;
export const MAX_SUPPORTS_PER_SKILL_POE2 = 5;

export function countSocketableSkillGroups(
  groups: ParsedSkillGroupItem[]
): number {
  return groups.filter(
    (group) =>
      !isInnateGrantedSkill(group.activeId || "") &&
      !isInnateGrantedSkill(group.activeNameEn || "")
  ).length;
}

function getSkillGroupIdentityKey(group: ParsedSkillGroupItem): string {
  const identity = normalizeGemLookupKey(
    group.activeNameEn || group.activeNamePt || group.activeId
  );
  const interval = Array.isArray(group.levelInterval)
    ? `${group.levelInterval[0]}-${group.levelInterval[1]}`
    : (group.levelInterval ?? group.levelRange ?? "");
  return `${identity}::${interval}`;
}

export interface GemCatalogEntry {
  id: string;
  type: "gem" | "support";
  namePt: string;
  nameEn: string;
  attribute?: "STR" | "DEX" | "INT" | "SPIRIT";
  tags: string[];
  propertiesPt: string[];
  explicitsPt: string[];
  spiritCost?: number;
  iconPath?: string;
  patchCode: string;
  patchStatus?: "new" | "changed";
  patchChangeNotePt?: string;
}

export type SkillIntegritySeverity = "error" | "warning";

export type SkillIntegrityCode =
  | "MAX_SKILLS_EXCEEDED"
  | "MAX_SUPPORTS_EXCEEDED"
  | "DUPLICATE_SUPPORT_IN_GROUP"
  | "DUPLICATE_ACTIVE_SKILL"
  | "SUPPORT_IN_ACTIVE_SLOT"
  | "ACTIVE_IN_SUPPORT_SLOT"
  | "TAG_MISMATCH"
  | "UNKNOWN_CATALOG_GEM"
  | "HIGH_SPIRIT_RESERVATION";

export interface SkillIntegrityIssue {
  id: string;
  code: SkillIntegrityCode;
  severity: SkillIntegritySeverity;
  groupId?: string;
  supportIndex?: number;
  titlePt: string;
  detailPt: string;
}

export interface SkillIntegrityReport {
  isValid: boolean;
  errorCount: number;
  warningCount: number;
  totalGroups: number;
  totalSupports: number;
  uniqueSupportsCount: number;
  estimatedSpiritCost: number;
  issues: SkillIntegrityIssue[];
  /** Mapa: chave normalizada do suporte -> lista de habilidades onde está em uso (permitido no PoE 2 desde Patch 0.3+) */
  usedSupportsMap: Record<string, Array<{ groupId: string; groupNamePt: string }>>;
  /** Mapa: chave normalizada da gema ativa -> contagem */
  usedActivesCount: Record<string, number>;
}

/**
 * Aliases oficiais de renomeações / IDs antigos do PoE 2 (0.1/0.2 -> 0.3/1.0/1.0.1)
 * cobrindo todas as classes (Bruxa, Feiticeira, Patrulheira, Caçadora, Mercenário, Guerreiro, Monge, Druida).
 */
export const GEM_NAME_ALIASES: Record<string, string> = {
  demolisher: "armour demolisher",
  "support gem demolisher": "armour demolisher",
  "arcane tempo": "rapid casting",
  "martial tempo": "rapid attacks",
  "magnified effect": "magnified area",
  persistence: "prolonged duration",
  concentration: "concentrated area",
  "concentrated effect": "concentrated area",
  scattershot: "multishot",
  "primal armament": "elemental armament",
  lacerate: "bleed",
  overpower: "stun",
  glaciation: "freeze",
  ignition: "ignite",
  conduction: "shock",
  envenom: "poison",
  "fire infusion": "fire attunement",
  "cold infusion": "cold attunement",
  "lightning infusion": "lightning attunement",
  "chaos infusion": "chaos attunement",
  "cast on freeze": "cast on elemental ailment",
  "cast on shock": "cast on elemental ailment",
  "cast on ignite": "cast on elemental ailment",
  "galvanic shards": "galvanic rounds",
  "shockburst rounds": "shockburst shards",
  comorbidity: "escalating poison",
  inspiration: "efficiency",
  acceleration: "projectile acceleration",
  "critical damage": "supercritical",
  "inevitable critical": "inexorable critical",
  blind: "blinding potency",
  // IDs internos de metamorfose do Druida (.build GGG/Mobalytics -> nome oficial PoE 2 1.0.1)
  "wolf pounce": "pounce",
  "wolf shred": "shred",
  "wolf cross slash": "cross slash",
  "wolf lunar assault": "lunar assault",
  "wolf lunar blessing": "lunar blessing",
  "wolf arctic howl": "arctic howl",
  "bear maul": "maul",
  "bear rampage": "rampage",
  "bear furious slam": "furious slam",
  "bear ferocious roar": "ferocious roar",
  "bear walking calamity": "walking calamity",
  "bear fury of the mountain": "fury of the mountain",
  "wyvern rend": "rend",
  "wyvern wing blast": "wing blast",
  "wyvern oil barrage": "oil barrage",
  "wyvern flame breath": "flame breath",
  "wyvern devour": "devour",
  "wyvern rolling magma": "rolling magma",
};

export function isWeaponGrantedSkill(raw: string): boolean {
  return (
    /\bweapon\s*skill\b/i.test(raw) ||
    /WeaponSkill$/i.test(raw.trim()) ||
    /\bskeletal\s+warrior\b/i.test(raw)
  );
}

export function isAscendancyGrantedSkill(raw: string): boolean {
  return (
    /\bascendancy\b/i.test(raw) ||
    /\b(summon\s+infernal\s+hound|invocar\s+c[ãa]o\s+infernal|loyal\s+hellhound|demon\s+form|manifest\s+weapon|unbound\s+avatar|life\s+remnants|vest[íi]gios\s+de\s+vida|time\s+freeze|time\s+snap|encase\s+in\s+jade|sorcery\s+ward|ritual\s+sacrifice|elemental\s+expression|meditate|into\s+the\s+breach|supporting\s+fire)\b/i.test(
      raw
    )
  );
}

export function isInternalNonGemSkill(raw: string): boolean {
  const trimmed = raw.trim();
  return /^(ThornsPlayer|Melee|DefaultAttack|UniqueTrigger|PlayerMelee)$/i.test(
    trimmed
  );
}

export function isInnateGrantedSkill(raw: string): boolean {
  return isWeaponGrantedSkill(raw) || isAscendancyGrantedSkill(raw);
}

export function normalizeGemLookupKey(raw: string): string {
  const cleaned = raw
    .replace(/^Metadata\/Items\/Gems?\//i, "")
    .replace(/^(SkillGem|SupportGem|SpiritGem|MetaGem)/i, "")
    .replace(/^Ascendancy(?=[A-Z])/i, "")
    .replace(/(WeaponSkill|Player)$/i, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\bweapon\s+skill\b/g, "")
    .replace(/\bascendancy\b/g, "")
    .replace(/\bsupport\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bone$/i, "i")
    .replace(/\btwo$/i, "ii")
    .replace(/\bthree$/i, "iii")
    .replace(/\bfour$/i, "iv")
    .replace(/\bfive$/i, "v")
    .trim();

  if (GEM_NAME_ALIASES[cleaned]) {
    return GEM_NAME_ALIASES[cleaned];
  }

  // Preserva o tier romano ao aplicar aliases (ex.: "primal armament ii" -> "elemental armament ii")
  const tierMatch = /^(.*)\s+(i|ii|iii|iv|v)$/i.exec(cleaned);
  if (tierMatch) {
    const base = tierMatch[1].trim();
    const tier = tierMatch[2].toLowerCase();
    const aliasedBase = GEM_NAME_ALIASES[base];
    if (aliasedBase) {
      return `${aliasedBase} ${tier}`;
    }
  }

  return cleaned;
}

/**
 * Consolida habilidades ativas duplicadas: se a mesma habilidade aparece novamente
 * (ex.: no mesmo .build ou ao importar um Ato seguinte), verifica se há suportes novos
 * ou faixa de nível atualizada e atualiza a habilidade existente sem criar duplicatas.
 */
export function mergeAndDeduplicateSkillGroups(
  baseGroups: ParsedSkillGroupItem[],
  incomingGroups: ParsedSkillGroupItem[] = []
): {
  merged: ParsedSkillGroupItem[];
  updatedSkillsCount: number;
  addedSupportsCount: number;
} {
  const byKey = new Map<string, ParsedSkillGroupItem>();
  const order: string[] = [];
  let updatedSkillsCount = 0;
  let addedSupportsCount = 0;

  const ingest = (list: ParsedSkillGroupItem[], isIncoming: boolean) => {
    for (const group of list) {
      const key = getSkillGroupIdentityKey(group);

      const existing = byKey.get(key);
      if (!existing) {
        // Deduplica suportes internos do próprio grupo
        const seenSup = new Set<string>();
        const uniqueSupports = group.supports.filter((s) => {
          const sk = stripRomanTierSuffix(
            normalizeGemLookupKey(s.nameEn || s.namePt || s.id)
          );
          if (!sk || seenSup.has(sk)) return false;
          seenSup.add(sk);
          return true;
        });
        byKey.set(key, {
          ...group,
          supports: uniqueSupports,
        });
        order.push(key);
        continue;
      }

      // Mesma habilidade já existe: verifica se há suportes novos ou levelRange atualizado
      const existingSupKeys = new Set(
        existing.supports.map((s) =>
          stripRomanTierSuffix(
            normalizeGemLookupKey(s.nameEn || s.namePt || s.id)
          )
        )
      );
      const mergedSupports = [...existing.supports];
      let changed = false;

      for (const sup of group.supports) {
        const sk = stripRomanTierSuffix(
          normalizeGemLookupKey(sup.nameEn || sup.namePt || sup.id)
        );
        if (!sk) continue;
        if (!existingSupKeys.has(sk)) {
          mergedSupports.push(sup);
          existingSupKeys.add(sk);
          addedSupportsCount++;
          changed = true;
        } else if (isIncoming) {
          // Se o suporte já existia mas veio com tier atualizado (ex: Ignite I -> Ignite II), atualiza
          const idx = mergedSupports.findIndex(
            (s) =>
              stripRomanTierSuffix(
                normalizeGemLookupKey(s.nameEn || s.namePt || s.id)
              ) === sk
          );
          if (idx >= 0) {
            const currentSupport = mergedSupports[idx];
            const nextSupport = {
              ...currentSupport,
              ...sup,
              levelInterval:
                sup.levelInterval ?? currentSupport.levelInterval,
              additionalText:
                sup.additionalText ?? currentSupport.additionalText,
            };
            if (
              nextSupport.nameEn !== currentSupport.nameEn ||
              nextSupport.levelInterval !== currentSupport.levelInterval ||
              nextSupport.additionalText !== currentSupport.additionalText
            ) {
              mergedSupports[idx] = nextSupport;
              changed = true;
            }
          }
        }
      }

      const nextLevelRange = group.levelRange || existing.levelRange;
      if (nextLevelRange !== existing.levelRange) changed = true;
      const nextAdditionalText =
        group.additionalText ?? existing.additionalText;
      if (nextAdditionalText !== existing.additionalText) changed = true;

      if (changed) {
        updatedSkillsCount++;
        byKey.set(key, {
          ...existing,
          levelRange: nextLevelRange,
          levelInterval: group.levelInterval ?? existing.levelInterval,
          additionalText: nextAdditionalText,
          supports: mergedSupports,
        });
      }
    }
  };

  ingest(baseGroups, false);
  if (incomingGroups.length > 0) {
    ingest(incomingGroups, true);
  }

  return {
    merged: order.map((k) => byKey.get(k)!),
    updatedSkillsCount,
    addedSupportsCount,
  };
}

/**
 * Remove sufixo de tier romano (I, II, III, IV, V) para compatibilizar nomes
 * genéricos vindos de arquivos .build (ex: "Brutality") com "Brutality I / II".
 */
export function stripRomanTierSuffix(normalizedKey: string): string {
  return normalizedKey.replace(/\s+(i|ii|iii|iv|v)$/i, "").trim();
}

export function lookupGemInCatalog(
  catalogLookup: Map<string, GemCatalogEntry> | undefined,
  rawName: string
): GemCatalogEntry | undefined {
  if (!catalogLookup || catalogLookup.size === 0) return undefined;
  const key = normalizeGemLookupKey(rawName);
  if (!key) return undefined;
  const direct = catalogLookup.get(key);
  if (direct) return direct;
  const baseKey = stripRomanTierSuffix(key);
  if (baseKey && baseKey !== key) {
    const byBase = catalogLookup.get(baseKey);
    if (byBase) return byBase;
  }
  // Tenta com tier " i" (ex: "brutality" -> "brutality i")
  return catalogLookup.get(`${baseKey || key} i`);
}

/**
 * Valida a integridade completa das Gemas Ativas e de Suporte segundo as regras
 * oficiais do Path of Exile 2 (Patch 1.0.1) e contra o catálogo fornecido.
 */
export function validateSkillGroupsIntegrity(
  groups: ParsedSkillGroupItem[],
  catalogLookup?: Map<string, GemCatalogEntry>,
  options?: {
    availableSpirit?: number;
  }
): SkillIntegrityReport {
  const issues: SkillIntegrityIssue[] = [];
  const usedSupportsMap: Record<
    string,
    Array<{ groupId: string; groupNamePt: string }>
  > = {};
  const usedActivesCount: Record<string, number> = {};

  let totalSupports = 0;
  let estimatedSpiritCost = 0;
  const seenActiveByLevelKey = new Set<string>();
  const spiritCountedActives = new Set<string>();

  // 1. Limite máximo de 9 gemas ativas no PoE 2 (habilidades inatas de Arma e Ascendência não ocupam os 9 slots de gema)
  const gemSlotGroupsCount = countSocketableSkillGroups(groups);

  if (gemSlotGroupsCount > MAX_SKILL_GROUPS_POE2) {
    issues.push({
      id: "err-max-skills",
      code: "MAX_SKILLS_EXCEEDED",
      severity: "error",
      titlePt: `Limite de ${MAX_SKILL_GROUPS_POE2} gemas ativas excedido`,
      detailPt: `Sua build possui ${gemSlotGroupsCount} gemas ativas (excluindo habilidades inatas de Arma/Ascendência). No Path of Exile 2 o limite padrão do painel de gemas é ${MAX_SKILL_GROUPS_POE2}.`,
    });
  }

  for (const group of groups) {
    const rawActive = group.activeNameEn || group.activeNamePt || group.activeId;
    const activeKey = getSkillGroupIdentityKey(group);
    const innateGranted =
      isInnateGrantedSkill(group.activeId || "") ||
      isInnateGrantedSkill(group.activeNameEn || "");

    if (activeKey) {
      usedActivesCount[activeKey] = (usedActivesCount[activeKey] ?? 0) + 1;
      // Permite a mesma habilidade em faixas de nível (level_interval) distintas sem falso alerta de duplicata
      const levelScopedKey = `${activeKey}::${(group.levelRange ?? "").trim().toLowerCase()}`;
      if (seenActiveByLevelKey.has(levelScopedKey) && !innateGranted) {
        issues.push({
          id: `warn-dup-active-${group.id}`,
          code: "DUPLICATE_ACTIVE_SKILL",
          severity: "warning",
          groupId: group.id,
          titlePt: `Habilidade ativa duplicada: ${group.activeNamePt}`,
          detailPt: `"${group.activeNamePt}" aparece mais de uma vez na build. Verifique se isso é intencional.`,
        });
      }
      seenActiveByLevelKey.add(levelScopedKey);
    }

    const activeCatalog = lookupGemInCatalog(catalogLookup, rawActive);
    if (catalogLookup && catalogLookup.size > 0) {
      if (!activeCatalog && !innateGranted) {
        issues.push({
          id: `warn-unknown-active-${group.id}`,
          code: "UNKNOWN_CATALOG_GEM",
          severity: "warning",
          groupId: group.id,
          titlePt: `Gema não encontrada no catálogo: ${group.activeNamePt}`,
          detailPt: `"${group.activeNameEn}" não foi localizada no catálogo oficial PoE 2 1.0.1. Confira a grafia ou selecione pelo catálogo.`,
        });
      } else if (activeCatalog) {
        if (activeCatalog.type === "support") {
          issues.push({
            id: `err-sup-in-active-${group.id}`,
            code: "SUPPORT_IN_ACTIVE_SLOT",
            severity: "error",
            groupId: group.id,
            titlePt: `"${group.activeNamePt}" é uma Gema de Suporte`,
            detailPt: `Gemas de Suporte não podem ficar no espaço principal de Habilidade Ativa.`,
          });
        }
        // Habilidades inatas de Arma/Ascendência (ex: Skeletal Warrior do Cetro, Infernal Hound) não reservam Espírito;
        // e a mesma gema em múltiplos estágios de nível não soma Espírito duas vezes.
        if (
          !innateGranted &&
          activeCatalog.spiritCost &&
          activeCatalog.spiritCost > 0 &&
          activeKey &&
          !spiritCountedActives.has(activeKey)
        ) {
          estimatedSpiritCost += activeCatalog.spiritCost;
          spiritCountedActives.add(activeKey);
        }
      }
    }

    // 2. Limite máximo de 5 suportes por habilidade ativa (6-link oficial PoE 2)
    if (group.supports.length > MAX_SUPPORTS_PER_SKILL_POE2) {
      issues.push({
        id: `err-max-sup-${group.id}`,
        code: "MAX_SUPPORTS_EXCEEDED",
        severity: "error",
        groupId: group.id,
        titlePt: `Limite de ${MAX_SUPPORTS_PER_SKILL_POE2} suportes excedido em ${group.activeNamePt}`,
        detailPt: `Esta habilidade possui ${group.supports.length} suportes. No Path of Exile 2 cada habilidade comporta no máximo ${MAX_SUPPORTS_PER_SKILL_POE2} engastes de suporte.`,
      });
    }

    const groupLocalSupports = new Set<string>();

    group.supports.forEach((sup, sIdx) => {
      totalSupports++;
      const supKey = normalizeGemLookupKey(sup.nameEn || sup.namePt || sup.id);
      if (!supKey) return;

      // 3. Regra oficial PoE 2 (Patch 0.3 / 1.0 / 1.0.1):
      // A restrição global de 1 cópia por personagem foi REMOVIDA no Patch 0.3.
      // Continua proibido apenas repetir a MESMA gema de suporte na MESMA habilidade!
      const baseSupKey = stripRomanTierSuffix(supKey);
      if (groupLocalSupports.has(baseSupKey)) {
        issues.push({
          id: `err-dup-local-${group.id}-${sIdx}`,
          code: "DUPLICATE_SUPPORT_IN_GROUP",
          severity: "error",
          groupId: group.id,
          supportIndex: sIdx,
          titlePt: `Suporte repetido na mesma habilidade: ${sup.namePt}`,
          detailPt: `"${sup.namePt}" está engastado duas vezes em "${group.activeNamePt}". Uma habilidade não pode receber o mesmo suporte duplicado.`,
        });
      }
      groupLocalSupports.add(baseSupKey);

      if (!usedSupportsMap[baseSupKey]) {
        usedSupportsMap[baseSupKey] = [];
      }
      usedSupportsMap[baseSupKey].push({
        groupId: group.id,
        groupNamePt: group.activeNamePt,
      });

      // 4. Validação contra o catálogo oficial (suportando Tiers Romanos I/II/III e aliases)
      if (catalogLookup && catalogLookup.size > 0) {
        const supCatalog = lookupGemInCatalog(
          catalogLookup,
          sup.nameEn || sup.namePt || sup.id
        );
        if (!supCatalog) {
          issues.push({
            id: `warn-unknown-sup-${group.id}-${sIdx}`,
            code: "UNKNOWN_CATALOG_GEM",
            severity: "warning",
            groupId: group.id,
            supportIndex: sIdx,
            titlePt: `Suporte não encontrado no catálogo: ${sup.namePt}`,
            detailPt: `"${sup.nameEn}" em "${group.activeNamePt}" não consta no catálogo PoE 2 1.0.1.`,
          });
        } else {
          if (supCatalog.type === "gem") {
            issues.push({
              id: `err-active-in-sup-${group.id}-${sIdx}`,
              code: "ACTIVE_IN_SUPPORT_SLOT",
              severity: "error",
              groupId: group.id,
              supportIndex: sIdx,
              titlePt: `"${sup.namePt}" é uma Gema Ativa`,
              detailPt: `Você colocou uma Gema Ativa no espaço de suporte de "${group.activeNamePt}".`,
            });
          }

          // 5. Checagem básica de compatibilidade de tags (Spell vs Melee/Attack, Minion)
          if (activeCatalog && activeCatalog.tags.length > 0 && supCatalog.tags.length > 0) {
            const actTags = new Set(activeCatalog.tags.map((t) => t.toLowerCase()));
            const supTags = new Set(supCatalog.tags.map((t) => t.toLowerCase()));

            const activeIsPureSpell =
              actTags.has("spell") && !actTags.has("attack") && !actTags.has("melee");
            const supRequiresMelee =
              supTags.has("melee") && !supTags.has("spell") && !supTags.has("projectile");

            if (activeIsPureSpell && supRequiresMelee) {
              issues.push({
                id: `warn-tag-mismatch-${group.id}-${sIdx}`,
                code: "TAG_MISMATCH",
                severity: "warning",
                groupId: group.id,
                supportIndex: sIdx,
                titlePt: `Possível incompatibilidade de tags: ${sup.namePt}`,
                detailPt: `"${sup.namePt}" é focado em ataques corpo a corpo (Melee), mas "${group.activeNamePt}" é um Feitiço (Spell).`,
              });
            }
          }
        }
      }
    });
  }

  // 6. Alerta de Reserva de Espírito sincronizado com o Espírito REAL disponível (Campanha + Equipamentos + Árvore)
  const spiritCap =
    typeof options?.availableSpirit === "number" && options.availableSpirit > 0
      ? options.availableSpirit
      : 100;
  if (estimatedSpiritCost > spiritCap) {
    const deficit = estimatedSpiritCost - spiritCap;
    issues.push({
      id: "warn-spirit-high",
      code: "HIGH_SPIRIT_RESERVATION",
      severity: "warning",
      titlePt: `Espírito insuficiente (${estimatedSpiritCost}/${spiritCap} • faltam ${deficit})`,
      detailPt: `Suas gemas persistentes reservam ${estimatedSpiritCost} de Espírito, mas sua build atual fornece ${spiritCap} (Campanha + Equipamentos + Árvore). Equipe um Cetro, Armadura Corporal ou Amuleto com Espírito ou reduza reservas.`,
    });
  }

  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;

  return {
    isValid: errorCount === 0,
    errorCount,
    warningCount,
    totalGroups: groups.length,
    totalSupports,
    uniqueSupportsCount: Object.keys(usedSupportsMap).length,
    estimatedSpiritCost,
    issues,
    usedSupportsMap,
    usedActivesCount,
  };
}
