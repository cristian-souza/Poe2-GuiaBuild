import type { GearSlotRecommendation } from "@/data/sample-builds";

export type ActStageId =
  | "act1"
  | "act2"
  | "act3"
  | "act4"
  | "act5"
  | "act6"
  | "endgame";

export interface ActStageMeta {
  id: ActStageId;
  shortLabel: string;
  labelPt: string;
  townPt: string;
  levelRange: string;
  keyMilestonePt: string;
}

export const POE2_ACT_STAGES: ActStageMeta[] = [
  {
    id: "act1",
    shortLabel: "Ato 1",
    labelPt: "Ato 1 — Acampamento Clearfell (Ogham)",
    townPt: "Clearfell Encampment",
    levelRange: "Lv 1–16",
    keyMilestonePt:
      "Priorize Resistência a Gelo (chefe final Conde Geonor), Patuá de Safira e +1/+2 níveis na arma.",
  },
  {
    id: "act2",
    shortLabel: "Ato 2",
    labelPt: "Ato 2 — Caravana Ardura (Vastiri)",
    townPt: "Ardura Caravan",
    levelRange: "Lv 17–32",
    keyMilestonePt:
      "1ª Ascendência (Trial of the Sekhemas), Botas com 15%–20% Velocidade de Movimento e Resistência a Raio/Fogo.",
  },
  {
    id: "act3",
    shortLabel: "Ato 3",
    labelPt: "Ato 3 — Acampamento Zigurate (Vaal)",
    townPt: "Ziggurat Encampment",
    levelRange: "Lv 33–45",
    keyMilestonePt:
      "2ª Ascendência (Trial of Chaos), primeiros Núcleos d'Alma (Soul Cores) e Resistência a Caos/Fogo.",
  },
  {
    id: "act4",
    shortLabel: "Ato 4",
    labelPt: "Ato 4 — Kingsmarch (Ilhas Karui)",
    townPt: "Kingsmarch",
    levelRange: "Lv 46–55",
    keyMilestonePt:
      "Tatuagens permanentes de atributos, atualização de arma Tier médio e 50%+ de Resistências Elementais.",
  },
  {
    id: "act5",
    shortLabel: "Ato 5",
    labelPt: "Ato 5 — O Refúgio (Porto de Oriath)",
    townPt: "The Hideaway / Oriath",
    levelRange: "Lv 56–62",
    keyMilestonePt:
      "Penalidade de resistências mais severa — garanta Armadura/ES alto no peitoral e +Espírito no Amuleto.",
  },
  {
    id: "act6",
    shortLabel: "Ato 6",
    labelPt: "Ato 6 — Tudo o que Resta (A Besta)",
    townPt: "All That Remains",
    levelRange: "Lv 63–68",
    keyMilestonePt:
      "Prepare-se para Mapas: 75% Resistências Elementais, Botas 25%–30% Velocidade, Frascos Supremos e 2+ Charms.",
  },
  {
    id: "endgame",
    shortLabel: "Endgame",
    labelPt: "Endgame — Atlas dos Mundos (Mapas T1–T16)",
    townPt: "Refúgio / Atlas",
    levelRange: "Lv 68–100",
    keyMilestonePt:
      "Itens Únicos build-defining, Breach Rings, +4/+5 níveis na arma, 35% MS nas botas e cap de Resistência a Caos.",
  },
];

export interface ActClassRecommendation {
  focusPt: string;
  weaponHintPt: string;
  armourHintPt: string;
  runeHintPt: string;
  charmHintPt: string;
  starterSlots: GearSlotRecommendation[];
}

type Archetype = "caster" | "melee_str" | "ranged_dex" | "hybrid_monk" | "druid";

function getClassArchetype(classId: string): Archetype {
  const id = classId.toLowerCase();
  if (id === "witch" || id === "sorceress") return "caster";
  if (id === "warrior" || id === "duelist") return "melee_str";
  if (id === "ranger" || id === "huntress" || id === "mercenary") return "ranged_dex";
  if (id === "monk" || id === "shadow") return "hybrid_monk";
  return "druid";
}

function buildCommonJewelryAndFlasks(
  actId: ActStageId,
  actLabel: string,
  arch: Archetype
): GearSlotRecommendation[] {
  const isEarly = actId === "act1" || actId === "act2";
  const isMid = actId === "act3" || actId === "act4";
  const isEnd = actId === "endgame";

  const lifeFlaskBase = isEarly
    ? "Lesser Life Flask"
    : isMid
      ? "Greater Life Flask"
      : "Ultimate Life Flask";
  const manaFlaskBase = isEarly
    ? "Lesser Mana Flask"
    : isMid
      ? "Greater Mana Flask"
      : "Ultimate Mana Flask";

  const amuletBase =
    arch === "caster" || arch === "druid"
      ? isEarly
        ? "Azure Amulet"
        : "Solar Amulet"
      : arch === "melee_str"
        ? "Amber Amulet"
        : "Jade Amulet";

  const beltBase = isEarly
    ? "Rawhide Belt"
    : isEnd
      ? "Utility Belt"
      : arch === "melee_str"
        ? "Heavy Belt"
        : "Fine Belt";

  const ring1Base =
    arch === "melee_str" || arch === "ranged_dex"
      ? "Iron Ring"
      : "Sapphire Ring";
  const ring2Base = isEnd ? "Breach Ring" : "Ruby Ring";

  const charmBase =
    actId === "act1"
      ? { pt: "Patuá de Safira (Anti-Gelo)", en: "Sapphire Charm" }
      : actId === "act2"
        ? { pt: "Patuá de Pedra (Anti-Stun)", en: "Stone Charm" }
        : actId === "act3"
          ? { pt: "Patuá de Ametista (Anti-Caos)", en: "Amethyst Charm" }
          : { pt: "Patuá do Descongelamento (Anti-Freeze)", en: "Thawing Charm" };

  const lifeVal = isEarly ? "+35" : isMid ? "+65" : "+95";
  const resVal = isEarly ? "+18%" : isMid ? "+28%" : "+35%";

  return [
    {
      slotId: "amulet",
      slotLabelPt: "Amuleto",
      itemNamePt: `Amuleto de Espírito & Vida (${actLabel})`,
      itemNameEn: amuletBase,
      baseTypeEn: amuletBase,
      rarity: "rare",
      implicitsPt:
        amuletBase === "Solar Amulet"
          ? ["+(10–15) de Espírito"]
          : amuletBase === "Azure Amulet"
            ? ["(20–30)% de aumento na Taxa de Regeneração de Mana"]
            : ["+(10–15) de Atributo Base"],
      priorityStatsPt: ["+Espírito", "+Nível de Habilidades", "Vida / Mana Máxima"],
      explicitsPt: [
        `${isEarly ? "+15" : isMid ? "+30" : "+45"} de Espírito`,
        `${lifeVal} de Vida Máxima`,
        `${resVal} de Resistência Elemental`,
      ],
    },
    {
      slotId: "ring1",
      slotLabelPt: "Anel Esquerdo",
      itemNamePt: `Anel de Resistência & Recurso (${actLabel})`,
      itemNameEn: ring1Base,
      baseTypeEn: ring1Base,
      rarity: "rare",
      implicitsPt:
        ring1Base === "Sapphire Ring"
          ? ["+(20–30)% de Resistência a Gelo"]
          : ["Adiciona Dano Físico a Ataques"],
      priorityStatsPt: ["Resistência a Gelo", "Vida / Mana Máxima", "Velocidade"],
      explicitsPt: [
        `${lifeVal} de Vida Máxima`,
        `${isEarly ? "+35" : isMid ? "+75" : "+130"} de Mana Máxima`,
        `${resVal} de Resistência a Raio`,
      ],
    },
    {
      slotId: "ring2",
      slotLabelPt: "Anel Direito",
      itemNamePt: `Anel de Fogo & Atributos (${actLabel})`,
      itemNameEn: ring2Base,
      baseTypeEn: ring2Base,
      rarity: "rare",
      implicitsPt:
        ring2Base === "Breach Ring"
          ? ["Qualidade máxima aumentada para 50%"]
          : ["+(20–30)% de Resistência a Fogo"],
      priorityStatsPt: ["Resistência a Fogo", "Atributos", "Regeneração"],
      explicitsPt: [
        `${lifeVal} de Vida Máxima`,
        `${resVal} de Resistência a Gelo`,
        `+${isEarly ? "12" : isMid ? "22" : "30"} de Inteligência / Destreza`,
      ],
    },
    {
      slotId: "belt",
      slotLabelPt: "Cinto",
      itemNamePt: `Cinto de Vida & Charms (${actLabel})`,
      itemNameEn: beltBase,
      baseTypeEn: beltBase,
      rarity: "rare",
      priorityStatsPt: ["+Espaços de Charm", "Vida Máxima", "Resistências"],
      explicitsPt: [
        `Possui ${isEarly ? "1" : "2"} Espaço(s) de Amuleto (Charm)`,
        `${isEarly ? "+40" : isMid ? "+75" : "+110"} de Vida Máxima`,
        `${resVal} de Resistência a Fogo`,
      ],
    },
    {
      slotId: "lifeFlask",
      slotLabelPt: "Frasco de Vida",
      itemNamePt: `Frasco de Vida (${actLabel})`,
      itemNameEn: lifeFlaskBase,
      baseTypeEn: lifeFlaskBase,
      rarity: "magic",
      priorityStatsPt: ["Recuperação Instantânea", "Ganho de Cargas"],
      explicitsPt: [
        `Recupera ${isEarly ? "220" : isMid ? "540" : "920"} de Vida`,
        "50% da Recuperação aplicada Instantaneamente",
      ],
    },
    {
      slotId: "manaFlask",
      slotLabelPt: "Frasco de Mana",
      itemNamePt: `Frasco de Mana (${actLabel})`,
      itemNameEn: manaFlaskBase,
      baseTypeEn: manaFlaskBase,
      rarity: "magic",
      priorityStatsPt: ["Quantidade Recuperada", "Redução de Cargas"],
      explicitsPt: [
        `Recupera ${isEarly ? "95" : isMid ? "190" : "310"} de Mana`,
        "25% de aumento na Quantidade Recuperada",
      ],
    },
    {
      slotId: "charm1",
      slotLabelPt: "Amuleto (Charm 1)",
      itemNamePt: charmBase.pt,
      itemNameEn: charmBase.en,
      baseTypeEn: charmBase.en,
      rarity: "magic",
      priorityStatsPt: ["Proteção automática de campanha"],
      explicitsPt: [`Ativação automática defensiva recomendada para ${actLabel}`],
    },
  ];
}

export function getActClassRecommendation(
  actId: ActStageId,
  classId: string
): ActClassRecommendation {
  const arch = getClassArchetype(classId);
  const actLabel =
    POE2_ACT_STAGES.find((a) => a.id === actId)?.shortLabel ?? "Ato 1";
  const isEarly = actId === "act1" || actId === "act2";
  const isMid = actId === "act3" || actId === "act4";
  const isEnd = actId === "endgame";

  const gemLvl = isEarly ? "+1 a +2" : isMid ? "+2 a +3" : isEnd ? "+4 a +5" : "+3 a +4";
  const msVal = isEarly ? "15%" : isMid ? "20%–25%" : isEnd ? "35%" : "30%";
  const common = buildCommonJewelryAndFlasks(actId, actLabel, arch);
  const charmHintPt = `${common.find((c) => c.slotId === "charm1")?.itemNamePt ?? "Sapphire Charm"}`;

  if (arch === "caster") {
    const helmBase = isEarly ? "Twig Circlet" : "Kamasan Tiara";
    const bodyBase = isEarly ? "Altar Robe" : "Vile Robe";
    const bootsBase = isEarly ? "Straw Sandals" : "Silk Slippers";
    return {
      focusPt: "Níveis de Feitiço, Velocidade de Conjuração, Mana Máxima e Escudo de Energia",
      weaponHintPt: `Varinha ou Cajado com ${gemLvl} Níveis de Feitiço + % Dano de Feitiços`,
      armourHintPt: "Bases de Escudo de Energia (Robe/Tiara) + Espírito no Peitoral/Amuleto",
      runeHintPt: isEarly
        ? "Runa Mental (+20 Mana) / Runa Glacial (Res Gelo)"
        : "Runa de Ferro (+20% ES) / Núcleo d'Alma de Zalatl ou Quipolatl",
      charmHintPt,
      starterSlots: [
        {
          slotId: "weapon",
          slotLabelPt: "Arma Principal (Set I)",
          itemNamePt: `Varinha de Feitiços (${actLabel})`,
          itemNameEn: "Siphoning Wand",
          baseTypeEn: "Siphoning Wand",
          rarity: "rare",
          runePt: isEarly ? "Runa da Inspiração (+Regen Mana)" : "Núcleo d'Alma de Quipolatl (+5% Velocidade)",
          priorityStatsPt: [`${gemLvl} Níveis de Feitiço`, "Dano de Feitiços", "Velocidade de Conjuração"],
          explicitsPt: [
            `${gemLvl} ao nível de todas as Gemas de Feitiço`,
            `${isEarly ? "35%" : isMid ? "60%" : "90%"} de aumento no Dano de Feitiços`,
            `${isEarly ? "12%" : isMid ? "20%" : "28%"} de aumento na Velocidade de Conjuração`,
          ],
        },
        {
          slotId: "offhand",
          slotLabelPt: "Mão Secundária (Set I)",
          itemNamePt: isEnd ? "Foco Raro +2 Feitiços & ES" : `Foco Arcano (${actLabel})`,
          itemNameEn: "Plumed Focus",
          baseTypeEn: "Plumed Focus",
          rarity: "rare",
          priorityStatsPt: ["+Níveis de Feitiço", "Escudo de Energia", "Resistências"],
          explicitsPt: [
            `${isEarly ? "+1" : "+2"} ao nível de todas as Gemas de Feitiço`,
            `${isEarly ? "+60" : isMid ? "+160" : "+320"} de Escudo de Energia`,
            "+24% de Resistência Elemental",
          ],
        },
        {
          slotId: "helmet",
          slotLabelPt: "Elmo",
          itemNamePt: `Tiara de Escudo de Energia (${actLabel})`,
          itemNameEn: helmBase,
          baseTypeEn: helmBase,
          rarity: "rare",
          runePt: "Runa de Ferro (+20% ES)",
          priorityStatsPt: ["Escudo de Energia", "Mana Máxima", "Resistências"],
          explicitsPt: [
            `${isEarly ? "+55" : isMid ? "+160" : "+340"} de Escudo de Energia`,
            `${isEarly ? "+40" : "+110"} de Mana Máxima`,
            "+24% de Resistência a Gelo",
          ],
        },
        {
          slotId: "body",
          slotLabelPt: "Armadura Corporal",
          itemNamePt: `Manto de Escudo de Energia & Espírito (${actLabel})`,
          itemNameEn: bodyBase,
          baseTypeEn: bodyBase,
          rarity: "rare",
          runePt: "2x Runa de Ferro (+20% ES cada)",
          priorityStatsPt: ["Escudo de Energia", "+Espírito", "Resistências"],
          explicitsPt: [
            `${isEarly ? "+95" : isMid ? "+320" : "+720"} de Escudo de Energia`,
            `${isEarly ? "+25" : "+50"} de Espírito`,
            "+28% de Resistência a Fogo",
          ],
        },
        {
          slotId: "gloves",
          slotLabelPt: "Luvas",
          itemNamePt: `Luvas de Mana & ES (${actLabel})`,
          itemNameEn: "Sirenscale Gloves",
          baseTypeEn: "Sirenscale Gloves",
          rarity: "rare",
          priorityStatsPt: ["Escudo de Energia", "Mana Máxima", "Inteligência"],
          explicitsPt: [
            `${isEarly ? "+45" : "+140"} de Escudo de Energia`,
            `${isEarly ? "+35" : "+95"} de Mana Máxima`,
            `+${isEarly ? "12" : "24"} de Inteligência`,
          ],
        },
        {
          slotId: "boots",
          slotLabelPt: "Botas",
          itemNamePt: `Botas ${msVal} Velocidade & ES`,
          itemNameEn: bootsBase,
          baseTypeEn: bootsBase,
          rarity: "rare",
          priorityStatsPt: [`${msVal} Velocidade de Movimento`, "Escudo de Energia", "Resistências"],
          explicitsPt: [
            `${msVal} de aumento na Velocidade de Movimento`,
            `${isEarly ? "+45" : isMid ? "+110" : "+180"} de Escudo de Energia`,
            "+25% de Resistência a Gelo",
          ],
        },
        ...common,
      ],
    };
  }

  if (arch === "melee_str") {
    const helmBase = isEarly ? "Rusted Greathelm" : "Soldier Greathelm";
    const bodyBase = isEarly ? "Iron Cuirass" : "Full Plate";
    const glovesBase = isEarly ? "Riveted Mitts" : "Titan Mitts";
    const weaponBase = "Cultist Greathammer";
    return {
      focusPt: "Dano Físico Alto na Arma, Vida Máxima, Armadura e Resistências Elementais",
      weaponHintPt: "Atualize a Maça/Espada a cada Ato buscando % Dano Físico + Dano Físico Flat",
      armourHintPt: "Armadura pesada (STR) com Vida Máxima alta e Resistências Fogo/Gelo/Raio",
      runeHintPt: "2x Runa de Ferro (+20% Dano Físico na Arma / +20% Armadura no Peitoral)",
      charmHintPt,
      starterSlots: [
        {
          slotId: "weapon",
          slotLabelPt: "Arma Principal (Set I)",
          itemNamePt: `Maça Pesada Física (${actLabel})`,
          itemNameEn: weaponBase,
          baseTypeEn: weaponBase,
          rarity: "rare",
          runePt: "2x Runa de Ferro (+20% Dano Físico local)",
          priorityStatsPt: ["% Dano Físico", "Dano Físico Adicional", "Velocidade de Ataque"],
          explicitsPt: [
            `${isEarly ? "+70%" : isMid ? "+115%" : "+150%"} de Dano Físico`,
            `Adiciona ${isEarly ? "8 a 16" : isMid ? "18 a 34" : "26 a 52"} de Dano Físico`,
            `${gemLvl} ao nível de Habilidades Corpo a Corpo`,
          ],
        },
        {
          slotId: "helmet",
          slotLabelPt: "Elmo",
          itemNamePt: `Elmo Pesado de Vida (${actLabel})`,
          itemNameEn: helmBase,
          baseTypeEn: helmBase,
          rarity: "rare",
          priorityStatsPt: ["Vida Máxima", "Armadura", "Resistências"],
          explicitsPt: [
            `${isEarly ? "+45" : "+95"} de Vida Máxima`,
            "+26% de Resistência a Gelo",
            `+${isEarly ? "14" : "28"} de Força`,
          ],
        },
        {
          slotId: "body",
          slotLabelPt: "Armadura Corporal",
          itemNamePt: `Couraça Pesada de Vida & Resistências (${actLabel})`,
          itemNameEn: bodyBase,
          baseTypeEn: bodyBase,
          rarity: "rare",
          runePt: "2x Runa do Deserto / Glacial (+Resistências)",
          priorityStatsPt: ["Vida Máxima", "Armadura", "Resistências Elementais"],
          explicitsPt: [
            `${isEarly ? "+55" : isMid ? "+95" : "+140"} de Vida Máxima`,
            "+32% de Resistência a Fogo",
            "+30% de Resistência a Raio",
          ],
        },
        {
          slotId: "gloves",
          slotLabelPt: "Luvas",
          itemNamePt: `Manoplas de Velocidade de Ataque (${actLabel})`,
          itemNameEn: glovesBase,
          baseTypeEn: glovesBase,
          rarity: "rare",
          priorityStatsPt: ["Velocidade de Ataque", "Dano Físico Flat", "Vida Máxima"],
          explicitsPt: [
            `+${isEarly ? "10%" : "16%"} de Velocidade de Ataque`,
            `${isEarly ? "+40" : "+75"} de Vida Máxima`,
            "+24% de Resistência a Raio",
          ],
        },
        {
          slotId: "boots",
          slotLabelPt: "Botas",
          itemNamePt: `Grevas ${msVal} Velocidade & Vida`,
          itemNameEn: "Iron Greaves",
          baseTypeEn: "Iron Greaves",
          rarity: "rare",
          priorityStatsPt: [`${msVal} Velocidade de Movimento`, "Vida Máxima", "Resistências"],
          explicitsPt: [
            `${msVal} de aumento na Velocidade de Movimento`,
            `${isEarly ? "+40" : "+80"} de Vida Máxima`,
            "+26% de Resistência a Gelo",
          ],
        },
        ...common,
      ],
    };
  }

  if (arch === "ranged_dex") {
    const baseWeapon =
      classId === "mercenary"
        ? "Dyad Crossbow"
        : classId === "huntress"
          ? "Seaglass Spear"
          : "Dualstring Bow";
    return {
      focusPt: "Dano Elemental/Físico Flat na Arma, Velocidade de Ataque, Precisão e Evasão",
      weaponHintPt: `Priorize ${baseWeapon} com Dano Flat (Raio/Físico) + Velocidade de Ataque`,
      armourHintPt: "Bases de Evasão (DEX) com Vida Máxima, Destreza e Resistências",
      runeHintPt: "Runa da Tempestade (+Dano Raio) / Runa da Visão (+Precisão)",
      charmHintPt,
      starterSlots: [
        {
          slotId: "weapon",
          slotLabelPt: "Arma Principal (Set I)",
          itemNamePt: `Arma de Projéteis (${actLabel})`,
          itemNameEn: baseWeapon,
          baseTypeEn: baseWeapon,
          rarity: "rare",
          runePt: "Runa da Tempestade (+Dano de Raio)",
          priorityStatsPt: ["Dano Elemental/Físico Flat", "Velocidade de Ataque", "Chance de Crítico"],
          explicitsPt: [
            `Adiciona ${isEarly ? "6 a 42" : isMid ? "18 a 95" : "28 a 155"} de Dano de Raio`,
            `${isEarly ? "+12%" : "+20%"} de Velocidade de Ataque`,
            `${isEarly ? "+140" : "+340"} de Precisão (Accuracy Rating)`,
          ],
        },
        {
          slotId: "helmet",
          slotLabelPt: "Elmo",
          itemNamePt: `Elmo de Evasão & Vida (${actLabel})`,
          itemNameEn: "Illuminated Crown",
          baseTypeEn: "Illuminated Crown",
          rarity: "rare",
          priorityStatsPt: ["Vida Máxima", "Evasão", "Resistências"],
          explicitsPt: [
            `${isEarly ? "+45" : "+85"} de Vida Máxima`,
            "+28% de Resistência a Gelo",
            `+${isEarly ? "14" : "26"} de Destreza`,
          ],
        },
        {
          slotId: "body",
          slotLabelPt: "Armadura Corporal",
          itemNamePt: `Armadura de Evasão & Vida (${actLabel})`,
          itemNameEn: "Explorer Armour",
          baseTypeEn: "Explorer Armour",
          rarity: "rare",
          runePt: "2x Runa de Ferro (+20% Evasão)",
          priorityStatsPt: ["Evasão Alta", "Vida Máxima", "Resistências"],
          explicitsPt: [
            `${isEarly ? "+55" : "+110"} de Vida Máxima`,
            "+30% de Resistência a Fogo",
            "+28% de Resistência a Raio",
          ],
        },
        {
          slotId: "gloves",
          slotLabelPt: "Luvas",
          itemNamePt: `Braçadeiras de Ataque (${actLabel})`,
          itemNameEn: "Suede Bracers",
          baseTypeEn: "Suede Bracers",
          rarity: "rare",
          priorityStatsPt: ["Velocidade de Ataque", "Dano Flat", "Vida Máxima"],
          explicitsPt: [
            `+${isEarly ? "10%" : "16%"} de Velocidade de Ataque`,
            `${isEarly ? "+40" : "+75"} de Vida Máxima`,
            "+24% de Resistência a Gelo",
          ],
        },
        {
          slotId: "boots",
          slotLabelPt: "Botas",
          itemNamePt: `Botas ${msVal} Velocidade & Evasão`,
          itemNameEn: "Rawhide Boots",
          baseTypeEn: "Rawhide Boots",
          rarity: "rare",
          priorityStatsPt: [`${msVal} Velocidade de Movimento`, "Vida Máxima", "Resistências"],
          explicitsPt: [
            `${msVal} de aumento na Velocidade de Movimento`,
            `${isEarly ? "+45" : "+85"} de Vida Máxima`,
            "+28% de Resistência a Gelo",
          ],
        },
        ...common,
      ],
    };
  }

  if (arch === "hybrid_monk") {
    const baseWeapon = "Gothic Quarterstaff";
    return {
      focusPt: "Chance de Crítico Base, Dano Físico/Elemental, Evasão + Escudo de Energia",
      weaponHintPt: `${baseWeapon} com alto DPS + Chance de Crítico e Velocidade de Ataque`,
      armourHintPt: "Bases híbridas de Evasão + Escudo de Energia (DEX/INT)",
      runeHintPt: "Runa de Ferro (+20% Dano) / Núcleo d'Alma de Ticaba (+Dano Crítico)",
      charmHintPt,
      starterSlots: [
        {
          slotId: "weapon",
          slotLabelPt: "Arma Principal (Set I)",
          itemNamePt: `Bastão Crítico (${actLabel})`,
          itemNameEn: baseWeapon,
          baseTypeEn: baseWeapon,
          rarity: "rare",
          runePt: "2x Runa de Ferro (+20% Dano Físico)",
          priorityStatsPt: ["Dano Físico/Raio", "Chance de Crítico", "Velocidade de Ataque"],
          explicitsPt: [
            `${isEarly ? "+75%" : "+130%"} de Dano Físico`,
            `+${isEarly ? "1.8%" : "3.4%"} de Chance Base de Crítico`,
            `+${isEarly ? "12%" : "20%"} de Velocidade de Ataque`,
          ],
        },
        {
          slotId: "helmet",
          slotLabelPt: "Elmo",
          itemNamePt: `Elmo Híbrido EV/ES (${actLabel})`,
          itemNameEn: "Gold Circlet",
          baseTypeEn: "Gold Circlet",
          rarity: "rare",
          priorityStatsPt: ["Vida Máxima", "Escudo de Energia", "Resistências"],
          explicitsPt: [
            `${isEarly ? "+45" : "+85"} de Vida Máxima`,
            `${isEarly ? "+50" : "+140"} de Escudo de Energia`,
            "+25% de Resistência a Gelo",
          ],
        },
        {
          slotId: "body",
          slotLabelPt: "Armadura Corporal",
          itemNamePt: `Veste Híbrida EV/ES & Espírito (${actLabel})`,
          itemNameEn: "Explorer Armour",
          baseTypeEn: "Explorer Armour",
          rarity: "rare",
          runePt: "2x Runa de Ferro (+20% Defesas)",
          priorityStatsPt: ["Evasão + ES", "+Espírito", "Vida Máxima"],
          explicitsPt: [
            `${isEarly ? "+55" : "+105"} de Vida Máxima`,
            `${isEarly ? "+25" : "+45"} de Espírito`,
            "+30% de Resistência a Fogo",
          ],
        },
        {
          slotId: "gloves",
          slotLabelPt: "Luvas",
          itemNamePt: `Faixas de Crítico & Ataque (${actLabel})`,
          itemNameEn: "Spiral Wraps",
          baseTypeEn: "Spiral Wraps",
          rarity: "rare",
          priorityStatsPt: ["Velocidade de Ataque", "Chance de Crítico", "Vida Máxima"],
          explicitsPt: [
            `+${isEarly ? "10%" : "16%"} de Velocidade de Ataque`,
            `${isEarly ? "+40" : "+75"} de Vida Máxima`,
            "+24% de Resistência a Raio",
          ],
        },
        {
          slotId: "boots",
          slotLabelPt: "Botas",
          itemNamePt: `Botas ${msVal} Velocidade & EV/ES`,
          itemNameEn: "Silk Slippers",
          baseTypeEn: "Silk Slippers",
          rarity: "rare",
          priorityStatsPt: [`${msVal} Velocidade de Movimento`, "Vida / ES", "Resistências"],
          explicitsPt: [
            `${msVal} de aumento na Velocidade de Movimento`,
            "+70 de Vida Máxima",
            "+28% de Resistência a Raio",
          ],
        },
        ...common,
      ],
    };
  }

  // Druid (Plant Oracle / Shaman — inclui Talismã oficial no slot lateral!)
  const talismanBase = isEarly
    ? "Changeling Talisman"
    : isMid
      ? "Primal Talisman"
      : "Voltfang Talisman";
  const helmBase = isEarly ? "Twig Circlet" : "Kamasan Tiara";
  const bodyBase = isEarly ? "Pilgrim Vestments" : "Vile Robe";
  const bootsBase = isEarly ? "Straw Sandals" : "Silk Slippers";

  return {
    focusPt: "+Níveis de Feitiços Físicos/Elementais, Talismã de Metamorfose, Vida/ES e Regeneração de Mana",
    weaponHintPt: `Cajado (Chiming Staff) com ${gemLvl} Níveis de Feitiço + Talismã (${talismanBase})`,
    armourHintPt: "Armadura + Escudo de Energia (STR/INT) com Vida, Espírito e Resistências",
    runeHintPt: "Runa da Visão (+Crítico de Feitiços) / Runa de Ferro (+20% Defesas)",
    charmHintPt,
    starterSlots: [
      {
        slotId: "talisman",
        slotLabelPt: "Talismã (Metamorfose)",
        itemNamePt: `Talismã de Metamorfose (${actLabel})`,
        itemNameEn: talismanBase,
        baseTypeEn: talismanBase,
        rarity: "rare",
        priorityStatsPt: ["Dano Base Bestial", "Velocidade de Ataque", "Chance de Crítico"],
        explicitsPt: [
          "Permite alternar instantaneamente para forma bestial (Urso / Lobo / Serpe)",
          `${isEarly ? "+45%" : isMid ? "+85%" : "+125%"} de Dano Físico / Elemental`,
          `+${isEarly ? "10%" : "18%"} de Velocidade de Ataque`,
        ],
      },
      {
        slotId: "weapon",
        slotLabelPt: "Arma Principal (Set I)",
        itemNamePt: `Cajado Natural (${actLabel})`,
        itemNameEn: "Chiming Staff",
        baseTypeEn: "Chiming Staff",
        rarity: "rare",
        runePt: "Runa da Visão (+Chance de Crítico de Feitiços)",
        priorityStatsPt: [`${gemLvl} Níveis de Feitiços Físicos`, "% Dano de Feitiços", "Velocidade de Conjuração"],
        explicitsPt: [
          `${gemLvl} ao nível de todas as Gemas de Feitiço Físico`,
          `${isEarly ? "40%" : isMid ? "65%" : "95%"} de aumento no Dano de Feitiços`,
          `${isEarly ? "14%" : "24%"} de aumento na Velocidade de Conjuração`,
        ],
      },
      {
        slotId: "helmet",
        slotLabelPt: "Elmo",
        itemNamePt: `Tiara Natural de Vida & ES (${actLabel})`,
        itemNameEn: helmBase,
        baseTypeEn: helmBase,
        rarity: "rare",
        runePt: "Runa de Ferro (+20% Defesas)",
        priorityStatsPt: ["Vida Máxima", "Escudo de Energia", "Resistências"],
        explicitsPt: [
          `${isEarly ? "+45" : "+90"} de Vida Máxima`,
          `${isEarly ? "+55" : "+170"} de Escudo de Energia`,
          "+26% de Resistência a Gelo",
        ],
      },
      {
        slotId: "body",
        slotLabelPt: "Armadura Corporal",
        itemNamePt: `Veste Híbrida Vida, ES & Espírito (${actLabel})`,
        itemNameEn: bodyBase,
        baseTypeEn: bodyBase,
        rarity: "rare",
        runePt: "2x Runa de Ferro (+20% Defesas)",
        priorityStatsPt: ["Vida Máxima", "Escudo de Energia", "+Espírito"],
        explicitsPt: [
          `${isEarly ? "+50" : isMid ? "+95" : "+130"} de Vida Máxima`,
          `${isEarly ? "+25" : "+45"} de Espírito`,
          "+28% de Resistência a Fogo",
        ],
      },
      {
        slotId: "gloves",
        slotLabelPt: "Luvas",
        itemNamePt: `Luvas de Mana & Resistências (${actLabel})`,
        itemNameEn: "Sirenscale Gloves",
        baseTypeEn: "Sirenscale Gloves",
        rarity: "rare",
        priorityStatsPt: ["Vida Máxima", "Escudo de Energia", "Resistências"],
        explicitsPt: [
          `${isEarly ? "+40" : "+80"} de Vida Máxima`,
          `${isEarly ? "+45" : "+120"} de Escudo de Energia`,
          "+24% de Resistência a Raio",
        ],
      },
      {
        slotId: "boots",
        slotLabelPt: "Botas",
        itemNamePt: `Botas ${msVal} Velocidade & Vida`,
        itemNameEn: bootsBase,
        baseTypeEn: bootsBase,
        rarity: "rare",
        priorityStatsPt: [`${msVal} Velocidade de Movimento`, "Vida Máxima", "Resistências"],
        explicitsPt: [
          `${msVal} de aumento na Velocidade de Movimento`,
          `${isEarly ? "+45" : "+80"} de Vida Máxima`,
          "+25% de Resistência a Gelo",
        ],
      },
      ...common,
    ],
  };
}
