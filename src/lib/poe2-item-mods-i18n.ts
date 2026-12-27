// Módulo dedicado à tradução exata de modificadores de equipamentos, únicos, runas, frascos e patuás.
// Não usa substituição palavra-por-palavra para evitar frases misturadas ("Portunglês").

const DAMAGE_TYPE_PT: Record<string, string> = {
  physical: "Físico",
  fire: "de Fogo",
  cold: "de Gelo",
  lightning: "de Raio",
  chaos: "de Caos",
  elemental: "Elemental",
};

const RESIST_NAME_PT: Record<string, string> = {
  fire: "Fogo",
  cold: "Gelo",
  lightning: "Raio",
  chaos: "Caos",
};

const ATTR_NAME_PT: Record<string, string> = {
  strength: "Força",
  dexterity: "Destreza",
  intelligence: "Inteligência",
};

const AILMENT_IMMUNITY_PT: Record<string, string> = {
  chilled: "Resfriado",
  frozen: "Congelado",
  ignited: "Incendiado",
  shocked: "Eletrocutado",
  poisoned: "Envenenado",
  bleeding: "Sangrando",
  stunned: "Atordoado",
  blinded: "Cego",
  slowed: "Desacelerado",
  cursed: "Amaldiçoado",
  pinned: "Imobilizado",
  electrified: "Eletrificado",
  maimed: "Mutilado",
  hindered: "Retardado",
};

const SKILL_SCHOOL_PT: Record<string, string> = {
  minion: "de Lacaio",
  spell: "de Feitiço",
  attack: "de Ataque",
  melee: "Corpo a Corpo",
  projectile: "de Projétil",
  fire: "de Fogo",
  cold: "de Gelo",
  lightning: "de Raio",
  chaos: "de Caos",
  physical: "Físicas",
  elemental: "Elementais",
  curse: "de Maldição",
  aura: "de Aura",
  occult: "Ocultas",
  shapeshift: "de Metamorfose",
  plant: "de Planta",
  grenade: "de Granada",
  storm: "de Tempestade",
};

const RUNE_NAME_PT: Record<string, string> = {
  "lesser desert rune": "Runa Menor do Deserto",
  "desert rune": "Runa do Deserto",
  "greater desert rune": "Runa Maior do Deserto",
  "lesser glacial rune": "Runa Menor Glacial",
  "glacial rune": "Runa Glacial",
  "greater glacial rune": "Runa Maior Glacial",
  "lesser storm rune": "Runa Menor da Tempestade",
  "storm rune": "Runa da Tempestade",
  "greater storm rune": "Runa Maior da Tempestade",
  "lesser iron rune": "Runa Menor de Ferro",
  "iron rune": "Runa de Ferro",
  "greater iron rune": "Runa Maior de Ferro",
  "lesser body rune": "Runa Menor Corporal",
  "body rune": "Runa Corporal",
  "greater body rune": "Runa Maior Corporal",
  "lesser mind rune": "Runa Menor Mental",
  "mind rune": "Runa Mental",
  "greater mind rune": "Runa Maior Mental",
  "lesser rebirth rune": "Runa Menor do Renascimento",
  "rebirth rune": "Runa do Renascimento",
  "greater rebirth rune": "Runa Maior do Renascimento",
  "lesser inspiration rune": "Runa Menor da Inspiração",
  "inspiration rune": "Runa da Inspiração",
  "greater inspiration rune": "Runa Maior da Inspiração",
  "lesser stone rune": "Runa Menor de Pedra",
  "stone rune": "Runa de Pedra",
  "greater stone rune": "Runa Maior de Pedra",
  "lesser vision rune": "Runa Menor da Visão",
  "vision rune": "Runa da Visão",
  "greater vision rune": "Runa Maior da Visão",
  "lesser robust rune": "Runa Menor Robusta",
  "robust rune": "Runa Robusta",
  "greater robust rune": "Runa Maior Robusta",
  "lesser adept rune": "Runa Menor Adepta",
  "adept rune": "Runa Adepta",
  "greater adept rune": "Runa Maior Adepta",
  "lesser resolve rune": "Runa Menor da Determinação",
  "resolve rune": "Runa da Determinação",
  "greater resolve rune": "Runa Maior da Determinação",
};

const INNATE_GRANTED_SKILL_PT: Record<string, string> = {
  "skeletal warrior minion": "Lacaio Guerreiro Esqueleto",
  "skeletal warrior": "Guerreiro Esqueleto",
  "summon infernal hound": "Invocar Cão Infernal",
  "raise zombie": "Erguer Zumbi",
  "bone blast": "Explosão Óssea",
  "freezing shards": "Estilhaços Congelantes",
  firebolt: "Seta de Fogo",
  "power siphon": "Sifão de Poder",
  "chaos bolt": "Seta do Caos",
  disciplined: "Disciplina",
  malice: "Malícia",
  "purity of fire": "Pureza de Fogo",
  "purity of ice": "Pureza de Gelo",
  "purity of lightning": "Pureza de Raio",
  "raise shield": "Erguer Escudo",
  parry: "Aparar",
  "spear throw": "Arremesso de Lança",
  "cast on charm use": "Conjurar ao Usar Patuá",
  "storm caster": "Conjurador de Tempestade",
  "decompose": "Decompor",
  "living bomb": "Bomba Viva",
  "sigil of power": "Selo de Poder",
  "blink": "Teletransporte",
  "reap": "Ceifar",
  "fireball": "Bola de Fogo",
  "spark": "Centelha",
};

// Padrão numérico que aceita tanto valores fixos ("50", "+20", "1.5") quanto faixas de únicos ("(10-20)", "+(50-100)", "-(15-10)")
const VAL = "(?:\\(\\d+(?:\\.\\d+)?\\s*[-–]\\s*\\d+(?:\\.\\d+)?\\)|\\d+(?:\\.\\d+)?)";
const SIGNED_VAL = `[+-]?${VAL}`;

const RE = {
  grantsSkillLvl: new RegExp(`^Grants Skill:\\s*Level\\s+(${VAL})\\s+(.+)$`, "i"),
  grantsSkill: /^Grants Skill:\s*(.+)$/i,
  usedWhenTakeDmg: /^Used when you take (Fire|Cold|Lightning|Chaos|Physical) damage from a Hit$/i,
  recoverWhenUsed: new RegExp(`^Recover (${VAL}) (Life|Mana) when Used$`, "i"),
  charmDuration: new RegExp(`^(${VAL})% (increased|reduced) Charm Effect Duration$`, "i"),
  charmCharges: new RegExp(`^(${VAL})% (increased|reduced) Charm Charges (gained|used)$`, "i"),
  hasCharmSlots: new RegExp(`^Has ([+-]?${VAL}) Charm Slots?$`, "i"),
  flaskCharges: new RegExp(`^(${VAL})% (increased|reduced) Flask Charges (gained|used)$`, "i"),
  flaskGainsPerSec: new RegExp(`^Gains (${VAL}) Charges per Second$`, "i"),
  flaskRecRate: new RegExp(`^(${VAL})% (increased|reduced) Recovery rate$`, "i"),
  flaskAmtRec: new RegExp(`^(${VAL})% (increased|reduced) Amount Recovered$`, "i"),
  flaskChargesPerUse: new RegExp(`^(${VAL})% (increased|reduced) Charges per use$`, "i"),
  flaskChargesGen: new RegExp(`^(${VAL})% (increased|reduced) Charges gained$`, "i"),
  flaskChargesMax: new RegExp(`^(${VAL})% (increased|reduced) Charges$`, "i"),
  flaskInstant: new RegExp(`^(${VAL})% of Recovery applied Instantly$`, "i"),
  flaskLifeManaRec: new RegExp(`^(${VAL})% (increased|reduced) Life and Mana Recovery from Flasks$`, "i"),
  alliesAddedDmg: new RegExp(
    `^Allies in your Presence deal (${VAL})\\s+to\\s+(${VAL})\\s+added\\s+(Attack\\s+|Spell\\s+)?(Physical|Fire|Cold|Lightning|Chaos)\\s+Damage$`,
    "i"
  ),
  alliesCritBonus: new RegExp(`^Allies in your Presence have (${VAL})% (increased|reduced) Critical Damage Bonus$`, "i"),
  alliesCritChance: new RegExp(`^Allies in your Presence have (${VAL})% (increased|reduced) Critical Hit Chance$`, "i"),
  presenceAoe: new RegExp(`^(${VAL})% (increased|reduced) Presence Area of Effect$`, "i"),
  gainExtraDmg: new RegExp(`^Gain (${VAL})% of Damage as Extra (Physical|Fire|Cold|Lightning|Chaos) Damage$`, "i"),
  convertedDmg: new RegExp(`^(${VAL})% of (Physical|Fire|Cold|Lightning|Chaos) Damage Converted to (Physical|Fire|Cold|Lightning|Chaos) Damage$`, "i"),
  prefixSuffixMod: /^([+-]?\d+) (Prefix|Suffix) Modifiers? allowed$/i,
  requiresLevel: /^Requires Level (\d+)(?:,\s*(.+))?$/i,
  alliesRegen: new RegExp(`^Allies in your Presence Regenerate (${VAL}) (Life|Mana) per second$`, "i"),
  alliesDmg: new RegExp(`^Allies in your Presence deal (${VAL})% (increased|reduced) Damage$`, "i"),
  minionsDmg: new RegExp(`^Minions deal (${VAL})% (increased|reduced) Damage$`, "i"),
  minionsLife: new RegExp(`^Minions have (${VAL})% (increased|reduced) maximum Life$`, "i"),
  minionsRevive: new RegExp(`^Minions Revive (${VAL})% (faster|slower)$`, "i"),
  skillLevelAllSchool: new RegExp(`^\\+(${VAL}) to Level of all ([A-Za-z]+) Skills$`, "i"),
  skillLevelAll: new RegExp(`^\\+(${VAL}) to Level of all Skills$`, "i"),
  spiritFlat: new RegExp(`^(${SIGNED_VAL}) to (?:maximum )?Spirit$`, "i"),
  spiritPct: new RegExp(`^(${VAL})% (increased|reduced) Spirit$`, "i"),
  attrSingle: new RegExp(`^(${SIGNED_VAL}) to (Strength|Dexterity|Intelligence)$`, "i"),
  attrDual: new RegExp(`^(${SIGNED_VAL}) to (Strength|Dexterity|Intelligence) and (Strength|Dexterity|Intelligence)$`, "i"),
  attrAll: new RegExp(`^(${SIGNED_VAL}) to all Attributes$`, "i"),
  attrReq: new RegExp(`^(${VAL})% (increased|reduced) Attribute Requirements$`, "i"),
  singleAttrReq: new RegExp(`^(${VAL}) (Strength|Dexterity|Intelligence) Requirement$`, "i"),
  lifeFlat: new RegExp(`^(${SIGNED_VAL}) to maximum Life$`, "i"),
  manaFlat: new RegExp(`^(${SIGNED_VAL}) to maximum Mana$`, "i"),
  esFlat: new RegExp(`^(${SIGNED_VAL}) to maximum Energy Shield$`, "i"),
  armourFlat: new RegExp(`^(${SIGNED_VAL}) to Armour$`, "i"),
  evasionFlat: new RegExp(`^(${SIGNED_VAL}) to Evasion Rating$`, "i"),
  armourEvasionFlat: new RegExp(`^(${SIGNED_VAL}) to Armour and Evasion Rating$`, "i"),
  accuracyFlat: new RegExp(`^(${SIGNED_VAL}) to Accuracy Rating$`, "i"),
  stunThresholdFlat: new RegExp(`^(${SIGNED_VAL}) to Stun Threshold$`, "i"),
  resSingle: new RegExp(`^(${SIGNED_VAL})% to (Fire|Cold|Lightning|Chaos) Resistance$`, "i"),
  resDual: new RegExp(`^(${SIGNED_VAL})% to (Fire|Cold|Lightning|Chaos) and (Fire|Cold|Lightning|Chaos) Resistances?$`, "i"),
  resAllElem: new RegExp(`^(${SIGNED_VAL})% to all Elemental Resistances$`, "i"),
  resMaxSingle: new RegExp(`^(${SIGNED_VAL})% to Maximum (Fire|Cold|Lightning|Chaos) Resistance$`, "i"),
  resMaxAllElem: new RegExp(`^(${SIGNED_VAL})% to all Maximum Elemental Resistances$`, "i"),
  lifeRegenFlat: new RegExp(`^(${VAL}) Life Regeneration per second$`, "i"),
  lifeRegenPct: new RegExp(`^Regenerate (${VAL})% of maximum Life per second$`, "i"),
  loseLifePct: new RegExp(`^Lose (${VAL})% of maximum Life per second$`, "i"),
  manaRegenPct: new RegExp(`^(${VAL})% (increased|reduced) Mana Regeneration Rate$`, "i"),
  moveSpeed: new RegExp(`^(${VAL})% (increased|reduced) Movement Speed$`, "i"),
  attackSpeed: new RegExp(`^(${VAL})% (increased|reduced) Attack Speed$`, "i"),
  castSpeed: new RegExp(`^(${VAL})% (increased|reduced) Cast Speed$`, "i"),
  reloadSpeed: new RegExp(`^(${VAL})% (increased|reduced) Crossbow Reload speed$`, "i"),
  armourPct: new RegExp(`^(${VAL})% (increased|reduced) Armour$`, "i"),
  evasionPct: new RegExp(`^(${VAL})% (increased|reduced) Evasion Rating$`, "i"),
  esPct: new RegExp(`^(${VAL})% (increased|reduced) (?:maximum )?Energy Shield$`, "i"),
  esRecharge: new RegExp(`^(${VAL})% (increased|reduced) Energy Shield Recharge Rate$`, "i"),
  armourEvasionPct: new RegExp(`^(${VAL})% (increased|reduced) Armour and Evasion$`, "i"),
  armourEsPct: new RegExp(`^(${VAL})% (increased|reduced) Armour and Energy Shield$`, "i"),
  evasionEsPct: new RegExp(`^(${VAL})% (increased|reduced) Evasion and Energy Shield$`, "i"),
  allDefPct: new RegExp(`^(${VAL})% (increased|reduced) Armour, Evasion and Energy Shield$`, "i"),
  blockChancePct: new RegExp(`^(${VAL})% (increased|reduced) Block chance$`, "i"),
  rarityFound: new RegExp(`^(${VAL})% (increased|reduced) Rarity of Items found$`, "i"),
  lightRadius: new RegExp(`^(${VAL})% (increased|reduced) Light Radius$`, "i"),
  critChanceFlat: new RegExp(`^(${SIGNED_VAL})% to Critical Hit Chance$`, "i"),
  critChancePct: new RegExp(`^(${VAL})% (increased|reduced) Critical Hit Chance$`, "i"),
  critBonusFlat: new RegExp(`^(${SIGNED_VAL})% to Critical Damage Bonus$`, "i"),
  critBonusPct: new RegExp(`^(${VAL})% (increased|reduced) Critical Damage Bonus$`, "i"),
  spellDmgPct: new RegExp(`^(${VAL})% (increased|reduced|more|less) Spell Damage$`, "i"),
  spellElemDmgPct: new RegExp(
    `^(${VAL})% (increased|reduced|more|less) Spell (Physical|Fire|Cold|Lightning|Chaos) Damage$`,
    "i"
  ),
  typedDmgPct: new RegExp(
    `^(${VAL})% (increased|reduced|more|less) (Physical|Fire|Cold|Lightning|Chaos|Elemental|Attack|Melee|Projectile|Area) Damage$`,
    "i"
  ),
  addsDmg: new RegExp(
    `^Adds (${VAL})\\s+to\\s+(${VAL})\\s+(Physical|Fire|Cold|Lightning|Chaos)\\s+damage(?:\\s+to\\s+(Attacks|Spells))?$`,
    "i"
  ),
  thornsDmg: new RegExp(`^(${VAL})\\s+to\\s+(${VAL})\\s+Physical Thorns damage$`, "i"),
  leechPhys: new RegExp(
    `^Leech(?:es)? (${VAL})% of Physical (?:Attack )?Damage as (Life|Mana)$`,
    "i"
  ),
  armourAppliesElem: new RegExp(
    `^(${SIGNED_VAL})% of Armour also applies to (Elemental|Chaos|Fire|Cold|Lightning) Damage$`,
    "i"
  ),
  gainOnKill: new RegExp(`^Gain (${VAL}) (Life|Mana) per enemy killed$`, "i"),
  meleeRange: new RegExp(`^(${VAL})% (increased|reduced) Melee Strike Range with this weapon$`, "i"),
  buildupPct: new RegExp(`^(${VAL})% (increased|reduced) (Freeze|Stun|Electrocute|Ignite|Shock|Bleed|Poison) Buildup$`, "i"),
  cannotBe: /^Cannot be (Chilled|Frozen|Ignited|Shocked|Poisoned|Bleeding|Stunned|Blinded|Slowed|Cursed|Pinned|Electrified|Maimed|Hindered)$/i,
  grantsExtraSkillSlot: /^Grants (\d+) additional Skill Slots?$/i,
  youAreCursedWith: /^You are Cursed with (.+)$/i,
  levelReq: /^LevelReq:\s*(.+)$/i,
  physTakenAttack: new RegExp(`^(${SIGNED_VAL}) Physical Damage taken from Attack Hits$`, "i"),
  lifePct: new RegExp(`^(${VAL})% (increased|reduced) maximum Life$`, "i"),
  manaPct: new RegExp(`^(${VAL})% (increased|reduced) maximum Mana$`, "i"),
  areaOfEffect: new RegExp(`^(${VAL})% (increased|reduced) Area of Effect$`, "i"),
  skillEffectDuration: new RegExp(`^(${VAL})% (increased|reduced) Skill Effect Duration$`, "i"),
  projSpeed: new RegExp(`^(${VAL})% (increased|reduced) Projectile Speed$`, "i"),
};

// Detecta se um resultado de fallback ainda contém palavras em inglês misturadas ("Portunglês").
// Não inclui cognatos válidos em PT-BR (ex.: "chance", "mana", "aura", "local").
const LEFTOVER_ENGLISH_RE =
  /\b(the|and|or|of|to|in|on|at|by|for|from|with|into|that|this|these|those|which|who|where|when|while|if|unless|until|instead|against|cannot|can|are|is|be|been|being|have|has|had|do|does|did|not|all|any|each|every|per|more|less|other|only|also|then|than|after|before|during|within|without|between|through|under|over|above|below|ignore|monster|monsters|ground|boosted|load|number|bolts|ammunition|reload|expend|clip|cursed|resistances|resistance|adds|regenerate|trigger|lose|gained|used|instantly|allies|enemies|enemy|skills|skill|hits|hit|damage|increased|reduced|maximum|minimum|light|radius|charm|flask|flasks|slots|slot|attacks|spells|recently|limit|level|projectiles|projectile|bleeding|chilled|frozen|ignited|shocked|poisoned|stunned|undead|duration|recovery|charges|speed|armour|evasion|strength|dexterity|intelligence|attributes|weapon|weapons|shield|totem|totems|minion|minions|curse|curses|presence|leech|recoup|block|dodge|roll|life|spirit|fire|cold|lightning|chaos|physical|elemental|critical|strike|socketed|corrupted|equipped|unarmed|low|full|your|you)\b/i;

function mapDamageTypePt(raw: string): string {
  return DAMAGE_TYPE_PT[raw.trim().toLowerCase()] ?? raw;
}

function mapSkillSchoolPt(raw: string): string {
  return SKILL_SCHOOL_PT[raw.trim().toLowerCase()] ?? raw;
}

function mapIncRed(word: string): string {
  const w = word.toLowerCase();
  if (w === "increased") return "aumentado";
  if (w === "reduced") return "reduzido";
  if (w === "more") return "a mais";
  if (w === "less") return "a menos";
  return word;
}

function mapIncRedFem(word: string): string {
  const w = word.toLowerCase();
  if (w === "increased") return "aumentada";
  if (w === "reduced") return "reduzida";
  if (w === "more") return "a mais";
  if (w === "less") return "a menos";
  return word;
}

function mapIncRedPlural(word: string): string {
  const w = word.toLowerCase();
  if (w === "increased") return "aumentadas";
  if (w === "reduced") return "reduzidas";
  return mapIncRed(word);
}

/**
 * Traduz linhas de modificadores de equipamentos, únicos, frascos, patuás (charms), cetros e runas
 * do inglês (PoB2 / poe.ninja) para PT-BR oficial do Path of Exile 2 (br.pathofexile.com).
 * Mantém intactas linhas que já estejam em português e NUNCA devolve frases misturadas ("Portunglês").
 */
export function translateItemModToPt(rawLine: string): string {
  const line = rawLine.trim();
  if (!line) return line;

  // Se já está em português limpo, não retraduz
  if (/[áàâãéêíóôõúç]/i.test(line) && !LEFTOVER_ENGLISH_RE.test(line)) {
    return line;
  }

  // Prefixos compostos como "Bonded: +20 to maximum Life" ou "Rune: Lesser Desert Rune"
  const bondedMatch = /^Bonded:\s*(.+)$/i.exec(line);
  if (bondedMatch) {
    return `Vinculado: ${translateItemModToPt(bondedMatch[1])}`;
  }

  const runePrefixMatch = /^Rune:\s*(.+)$/i.exec(line);
  if (runePrefixMatch) {
    const rawRune = runePrefixMatch[1].trim();
    const mapped = RUNE_NAME_PT[rawRune.toLowerCase()];
    return `Runa: ${mapped ?? rawRune}`;
  }

  // Prefixos de slot em Runas e Núcleos d'Alma (ex.: "Arma: Adds 9 to 15 Cold Damage", "Varinha / Cajado: ...")
  const slotPrefixMatch =
    /^(Arma Marcial|Arma|Armadura Corporal|Armadura|Varinha\s*\/\s*Cajado|Varinha|Cajado|Escudo|Foco|Elmo|Luvas|Botas|Cinto|Anel|Amuleto|Aljava|Cetro|Arco|Besta|Lança|Adaga|Maça|Espada|Machado|Talismã):\s*(.+)$/i.exec(
      line
    );
  if (slotPrefixMatch) {
    return `${slotPrefixMatch[1]}: ${translateItemModToPt(slotPrefixMatch[2])}`;
  }

  // Requisitos ("Requires Level 42")
  const reqLvlMatch = RE.requiresLevel.exec(line);
  if (reqLvlMatch) {
    const extra = reqLvlMatch[2] ? `, ${reqLvlMatch[2]}` : "";
    return `Requer Nível ${reqLvlMatch[1]}${extra}`;
  }

  // Propriedades diretas de cabeçalho do PoB2
  let m: RegExpExecArray | null;
  if ((m = /^Spirit:\s*(.+)$/i.exec(line))) return `Espírito: ${m[1]}`;
  if ((m = /^Armour:\s*(.+)$/i.exec(line))) return `Armadura: ${m[1]}`;
  if ((m = /^Evasion(?:\s+Rating)?:\s*(.+)$/i.exec(line))) return `Evasão: ${m[1]}`;
  if ((m = /^Energy Shield:\s*(.+)$/i.exec(line))) return `Escudo de Energia: ${m[1]}`;
  if ((m = /^Block Chance:\s*(.+)$/i.exec(line))) return `Chance de Bloqueio: ${m[1]}`;
  if ((m = /^Charm Slots:\s*(.+)$/i.exec(line))) return `Espaços de Patuá: ${m[1]}`;
  if ((m = RE.levelReq.exec(line))) return `Nível Necessário: ${m[1]}`;

  // Habilidades concedidas por Cetros / Varinhas / Cajados / Escudos / Únicos
  if ((m = RE.grantsSkillLvl.exec(line))) {
    const lvl = m[1];
    const sk = m[2].trim();
    const skPt = INNATE_GRANTED_SKILL_PT[sk.toLowerCase()] ?? sk;
    return `Concede Habilidade: ${skPt} (Nível ${lvl})`;
  }
  if ((m = RE.grantsSkill.exec(line))) {
    const sk = m[1].trim();
    const skPt = INNATE_GRANTED_SKILL_PT[sk.toLowerCase()] ?? sk;
    return `Concede Habilidade: ${skPt}`;
  }
  if ((m = RE.grantsExtraSkillSlot.exec(line))) {
    const n = Number(m[1]);
    return `Concede ${n} ${n === 1 ? "Espaço de Habilidade adicional" : "Espaços de Habilidade adicionais"}`;
  }

  // Patuás (Charms)
  if (/^Used when you start Bleeding$/i.test(line)) return "Usado quando você começa a Sangrar";
  if (/^Used when you become Frozen$/i.test(line)) return "Usado quando você fica Congelado";
  if (/^Used when you become Ignited$/i.test(line)) return "Usado quando você é Incendiado";
  if (/^Used when you become Shocked$/i.test(line)) return "Usado quando você é Eletrocutado";
  if (/^Used when you become Poisoned$/i.test(line)) return "Usado quando você é Envenenado";
  if (/^Used when you become Stunned$/i.test(line)) return "Usado quando você é Atordoado";
  if ((m = RE.usedWhenTakeDmg.exec(line))) {
    return `Usado quando você recebe dano ${mapDamageTypePt(m[1])} de um Golpe`;
  }
  if ((m = RE.recoverWhenUsed.exec(line))) {
    const res = m[2].toLowerCase() === "life" ? "Vida" : "Mana";
    return `Recupera ${m[1]} de ${res} quando Usado`;
  }
  if ((m = RE.charmDuration.exec(line))) {
    return `Duração do Efeito de Patuá ${mapIncRedFem(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.charmCharges.exec(line))) {
    const kind = m[3].toLowerCase() === "gained" ? "ganhas" : "usadas";
    return `Cargas de Patuá ${kind} ${mapIncRedPlural(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.hasCharmSlots.exec(line))) {
    const val = m[1];
    const isSingular = val === "1";
    return `Possui ${val} ${isSingular ? "Espaço de Patuá" : "Espaços de Patuá"}`;
  }

  // Frascos (Flasks)
  if ((m = RE.flaskCharges.exec(line))) {
    const kind = m[3].toLowerCase() === "gained" ? "ganhas" : "usadas";
    return `Cargas de Frasco ${kind} ${mapIncRedPlural(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.flaskGainsPerSec.exec(line))) return `Ganha ${m[1]} Cargas por Segundo`;
  if ((m = RE.flaskRecRate.exec(line))) return `Taxa de Recuperação ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.flaskAmtRec.exec(line))) return `Quantidade Recuperada ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.flaskChargesPerUse.exec(line))) return `Cargas por uso ${mapIncRedPlural(m[2])} em ${m[1]}%`;
  if ((m = RE.flaskChargesGen.exec(line))) return `Cargas ganhas ${mapIncRedPlural(m[2])} em ${m[1]}%`;
  if ((m = RE.flaskChargesMax.exec(line))) return `Cargas ${mapIncRedPlural(m[2])} em ${m[1]}%`;
  if ((m = RE.flaskInstant.exec(line))) return `${m[1]}% da Recuperação aplicada Instantaneamente`;
  if ((m = RE.flaskLifeManaRec.exec(line))) {
    return `Recuperação de Vida e Mana de Frascos ${mapIncRedFem(m[2])} em ${m[1]}%`;
  }

  // Presença / Aliados / Lacaios
  if ((m = RE.alliesAddedDmg.exec(line))) {
    const kind = m[3]
      ? m[3].trim().toLowerCase() === "attack"
        ? " de Ataque"
        : " de Feitiço"
      : "";
    return `Aliados na sua Presença causam ${m[1]} a ${m[2]} de Dano ${mapDamageTypePt(m[4])}${kind} adicionado`;
  }
  if ((m = RE.alliesCritBonus.exec(line))) {
    return `Aliados na sua Presença têm Bônus de Dano Crítico ${mapIncRed(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.alliesCritChance.exec(line))) {
    return `Aliados na sua Presença têm Chance de Acerto Crítico ${mapIncRedFem(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.presenceAoe.exec(line))) {
    return `Área de Efeito de Presença ${mapIncRedFem(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.gainExtraDmg.exec(line))) {
    return `Ganha ${m[1]}% do Dano como Dano ${mapDamageTypePt(m[2])} Extra`;
  }
  if ((m = RE.convertedDmg.exec(line))) {
    return `${m[1]}% do Dano ${mapDamageTypePt(m[2])} convertido em Dano ${mapDamageTypePt(m[3])}`;
  }
  if ((m = RE.prefixSuffixMod.exec(line))) {
    const kind = m[2].toLowerCase() === "prefix" ? "Prefixo" : "Sufixo";
    return `${m[1]} Modificador de ${kind} permitido`;
  }
  if ((m = RE.alliesRegen.exec(line))) {
    const res = m[2].toLowerCase() === "life" ? "Vida" : "Mana";
    return `Aliados na sua Presença Regeneram ${m[1]} de ${res} por segundo`;
  }
  if ((m = RE.alliesDmg.exec(line))) {
    return `Aliados na sua Presença causam ${m[1]}% de Dano ${mapIncRed(m[2])}`;
  }
  if ((m = RE.minionsDmg.exec(line))) {
    return `Lacaios causam ${m[1]}% de Dano ${mapIncRed(m[2])}`;
  }
  if ((m = RE.minionsLife.exec(line))) {
    return `Lacaios têm Vida Máxima ${mapIncRedFem(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.minionsRevive.exec(line))) {
    const dir = m[2].toLowerCase() === "faster" ? "mais rápido" : "mais devagar";
    return `Lacaios Revivem ${m[1]}% ${dir}`;
  }

  // Nível de habilidades
  if ((m = RE.skillLevelAllSchool.exec(line))) {
    return `+${m[1]} ao Nível de todas as Habilidades ${mapSkillSchoolPt(m[2])}`;
  }
  if ((m = RE.skillLevelAll.exec(line))) {
    return `+${m[1]} ao Nível de todas as Habilidades`;
  }

  // Espírito
  if ((m = RE.spiritFlat.exec(line))) return `${m[1]} ao Espírito`;
  if ((m = RE.spiritPct.exec(line))) return `Espírito ${mapIncRed(m[2])} em ${m[1]}%`;

  // Atributos, Vida, Mana, Defesas, Resistências
  if ((m = RE.attrSingle.exec(line))) {
    const attr = ATTR_NAME_PT[m[2].toLowerCase()];
    return `${m[1]} à ${attr}`;
  }
  if ((m = RE.attrDual.exec(line))) {
    const a1 = ATTR_NAME_PT[m[2].toLowerCase()];
    const a2 = ATTR_NAME_PT[m[3].toLowerCase()];
    return `${m[1]} à ${a1} e ${a2}`;
  }
  if ((m = RE.attrAll.exec(line))) return `${m[1]} a todos os Atributos`;
  if ((m = RE.attrReq.exec(line))) {
    return `Requisitos de Atributos ${m[2].toLowerCase() === "increased" ? "aumentados" : "reduzidos"} em ${m[1]}%`;
  }
  if ((m = RE.singleAttrReq.exec(line))) {
    return `Requisito de ${ATTR_NAME_PT[m[2].toLowerCase()]}: ${m[1]}`;
  }
  if ((m = RE.lifeFlat.exec(line))) return `${m[1]} à Vida Máxima`;
  if ((m = RE.lifePct.exec(line))) return `Vida Máxima ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.manaFlat.exec(line))) return `${m[1]} à Mana Máxima`;
  if ((m = RE.manaPct.exec(line))) return `Mana Máxima ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.esFlat.exec(line))) return `${m[1]} ao Escudo de Energia Máximo`;
  if ((m = RE.armourFlat.exec(line))) return `${m[1]} à Armadura`;
  if ((m = RE.evasionFlat.exec(line))) return `${m[1]} à Taxa de Evasão`;
  if ((m = RE.armourEvasionFlat.exec(line))) return `${m[1]} à Armadura e Taxa de Evasão`;
  if ((m = RE.accuracyFlat.exec(line))) return `${m[1]} à Taxa de Precisão`;
  if ((m = RE.stunThresholdFlat.exec(line))) return `${m[1]} ao Limiar de Atordoamento`;

  if ((m = RE.resSingle.exec(line))) {
    return `${m[1]}% à Resistência a ${RESIST_NAME_PT[m[2].toLowerCase()]}`;
  }
  if ((m = RE.resDual.exec(line))) {
    const r1 = RESIST_NAME_PT[m[2].toLowerCase()];
    const r2 = RESIST_NAME_PT[m[3].toLowerCase()];
    return `${m[1]}% às Resistências a ${r1} e ${r2}`;
  }
  if ((m = RE.resAllElem.exec(line))) {
    return `${m[1]}% a todas as Resistências Elementais`;
  }
  if ((m = RE.resMaxSingle.exec(line))) {
    return `${m[1]}% à Resistência Máxima a ${RESIST_NAME_PT[m[2].toLowerCase()]}`;
  }
  if ((m = RE.resMaxAllElem.exec(line))) {
    return `${m[1]}% a todas as Resistências Elementais Máximas`;
  }

  // Regeneração, Velocidade, Defesas %, Raridade, Luz, Crítico, Dano
  if ((m = RE.lifeRegenFlat.exec(line))) return `Regenera ${m[1]} de Vida por segundo`;
  if ((m = RE.lifeRegenPct.exec(line))) return `Regenera ${m[1]}% da Vida Máxima por segundo`;
  if ((m = RE.loseLifePct.exec(line))) return `Perde ${m[1]}% da Vida Máxima por segundo`;
  if ((m = RE.manaRegenPct.exec(line))) return `Taxa de Regeneração de Mana ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.moveSpeed.exec(line))) return `Velocidade de Movimento ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.attackSpeed.exec(line))) return `Velocidade de Ataque ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.castSpeed.exec(line))) return `Velocidade de Conjuração ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.reloadSpeed.exec(line))) return `Velocidade de Recarga de Besta ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.armourPct.exec(line))) return `Armadura ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.evasionPct.exec(line))) return `Taxa de Evasão ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.esPct.exec(line))) return `Escudo de Energia ${mapIncRed(m[2])} em ${m[1]}%`;
  if ((m = RE.esRecharge.exec(line))) return `Taxa de Recarga de Escudo de Energia ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.armourEvasionPct.exec(line))) return `Armadura e Evasão ${mapIncRedPlural(m[2])} em ${m[1]}%`;
  if ((m = RE.armourEsPct.exec(line))) {
    return `Armadura e Escudo de Energia ${m[2].toLowerCase() === "increased" ? "aumentados" : "reduzidos"} em ${m[1]}%`;
  }
  if ((m = RE.evasionEsPct.exec(line))) {
    return `Evasão e Escudo de Energia ${m[2].toLowerCase() === "increased" ? "aumentados" : "reduzidos"} em ${m[1]}%`;
  }
  if ((m = RE.allDefPct.exec(line))) {
    return `Armadura, Evasão e Escudo de Energia ${m[2].toLowerCase() === "increased" ? "aumentados" : "reduzidos"} em ${m[1]}%`;
  }
  if ((m = RE.blockChancePct.exec(line))) return `Chance de Bloqueio ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.rarityFound.exec(line))) return `Raridade de Itens encontrados ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.lightRadius.exec(line))) return `Raio de Luz ${mapIncRed(m[2])} em ${m[1]}%`;
  if ((m = RE.critChanceFlat.exec(line))) return `${m[1]}% à Chance de Acerto Crítico`;
  if ((m = RE.critChancePct.exec(line))) return `Chance de Acerto Crítico ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.critBonusFlat.exec(line))) return `${m[1]}% ao Bônus de Dano Crítico`;
  if ((m = RE.critBonusPct.exec(line))) return `Bônus de Dano Crítico ${mapIncRed(m[2])} em ${m[1]}%`;
  if ((m = RE.spellDmgPct.exec(line))) return `Dano de Feitiço ${mapIncRed(m[2])} em ${m[1]}%`;
  if ((m = RE.spellElemDmgPct.exec(line))) {
    return `Dano ${mapDamageTypePt(m[3])} de Feitiço ${mapIncRed(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.typedDmgPct.exec(line))) {
    const kindMap: Record<string, string> = {
      physical: "Físico",
      fire: "de Fogo",
      cold: "de Gelo",
      lightning: "de Raio",
      chaos: "de Caos",
      elemental: "Elemental",
      attack: "de Ataque",
      melee: "Corpo a Corpo",
      projectile: "de Projétil",
      area: "em Área",
    };
    return `Dano ${kindMap[m[3].toLowerCase()] ?? m[3]} ${mapIncRed(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.addsDmg.exec(line))) {
    const scope = m[4]
      ? m[4].toLowerCase() === "attacks"
        ? " aos Ataques"
        : " aos Feitiços"
      : "";
    return `Adiciona ${m[1]} a ${m[2]} de Dano ${mapDamageTypePt(m[3])}${scope}`;
  }
  if ((m = RE.thornsDmg.exec(line))) {
    return `${m[1]} a ${m[2]} de Dano Físico de Espinhos`;
  }
  if ((m = RE.leechPhys.exec(line))) {
    const res = m[2].toLowerCase() === "life" ? "Vida" : "Mana";
    return `Drena ${m[1]}% do Dano Físico como ${res}`;
  }
  if ((m = RE.armourAppliesElem.exec(line))) {
    return `${m[1]}% da Armadura também se aplica a Dano ${mapDamageTypePt(m[2])}`;
  }
  if ((m = RE.gainOnKill.exec(line))) {
    const res = m[2].toLowerCase() === "life" ? "Vida" : "Mana";
    return `Ganha ${m[1]} de ${res} por inimigo abatido`;
  }
  if ((m = RE.meleeRange.exec(line))) {
    return `Alcance de Golpe Corpo a Corpo com esta arma ${mapIncRed(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.buildupPct.exec(line))) {
    const bMap: Record<string, string> = {
      freeze: "Congelamento",
      stun: "Atordoamento",
      electrocute: "Eletrocussão",
      ignite: "Queimadura",
      shock: "Eletrocussão",
      bleed: "Sangramento",
      poison: "Envenenamento",
    };
    return `Acúmulo de ${bMap[m[3].toLowerCase()] ?? m[3]} ${mapIncRed(m[2])} em ${m[1]}%`;
  }
  if ((m = RE.cannotBe.exec(line))) {
    return `Não pode ser ${AILMENT_IMMUNITY_PT[m[1].toLowerCase()] ?? m[1]}`;
  }
  if ((m = RE.youAreCursedWith.exec(line))) {
    return `Você é Amaldiçoado com ${m[1].trim()}`;
  }
  if ((m = RE.physTakenAttack.exec(line))) {
    return `${m[1]} de Dano Físico recebido de Golpes de Ataque`;
  }
  if ((m = RE.areaOfEffect.exec(line))) return `Área de Efeito ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.skillEffectDuration.exec(line))) return `Duração de Efeito de Habilidade ${mapIncRedFem(m[2])} em ${m[1]}%`;
  if ((m = RE.projSpeed.exec(line))) return `Velocidade de Projétil ${mapIncRedFem(m[2])} em ${m[1]}%`;

  // Sem regra exata em PT-BR: preserva a frase original limpa em inglês (nunca gera "Portunglês").
  return line;
}

/**
 * Traduz um resumo de engaste/runa (que pode conter múltiplos efeitos separados por " • ").
 */
export function translateRuneSummaryToPt(rawRune: string): string {
  const trimmed = rawRune.trim();
  if (!trimmed) return trimmed;
  return trimmed
    .split(/\s*•\s*/)
    .map((part) => translateItemModToPt(part))
    .join(" • ");
}
