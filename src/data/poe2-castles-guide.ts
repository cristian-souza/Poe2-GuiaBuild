export interface StoryCastleInfo {
  id: string;
  namePt: string;
  nameEn: string;
  warlordPt: string;
  warlordEn: string;
  iconPath: string;
  signetRewardPt: string;
  signetRewardEn: string;
  mechanicsPt: string;
  tipsPt: string;
  accentClass: string;
}

export interface AtlasMapEntry {
  id: string;
  namePt: string;
  nameEn: string;
  category: "Farm / Layout" | "Cidadela" | "Castelo da Liga" | "Especial / Pinnacle";
  layoutTier: "S" | "A" | "Pinnacle";
  biomePt: string;
  minWaystone: string;
  bossOrObjectivePt: string;
  bossIconPath?: string;
  rewardsPt: string;
  layoutNotesPt: string;
}

export const STORY_CASTLES: readonly StoryCastleInfo[] = [
  {
    id: "rathmire",
    namePt: "Castelo de Rathmire",
    nameEn: "Rathmire Castle",
    warlordPt: "Eldra, Senhora da Guerra de Rathmire",
    warlordEn: "Eldra, Warlord of Rathmire",
    iconPath: "/data/tree-assets/bonus/A1Skull.webp",
    signetRewardPt: "Primeiro Sinete de Sevira",
    signetRewardEn: "Sevira's First Signet",
    mechanicsPt:
      "Cerco inicial no arco 'A Promessa do Senhor de Sangue'. Limpe as forças externas, rompa os portões e derrote Eldra dentro da fortaleza para obter a Chave do Cofre.",
    tipsPt:
      "Posicione unidades com escudo à frente contra arqueiros inimigos antes de avançar para o pátio interno.",
    accentClass: "border-amber-400/35 bg-amber-500/10 text-amber-200",
  },
  {
    id: "lazarin",
    namePt: "Castelo de Lazarin",
    nameEn: "Lazarin Castle",
    warlordPt: "Rithva, Senhora da Guerra de Lazarin",
    warlordEn: "Rithva, Warlord of Lazarin",
    iconPath: "/data/tree-assets/bonus/A3FlameCore.webp",
    signetRewardPt: "Segundo Sinete de Sevira",
    signetRewardEn: "Sevira's Second Signet",
    mechanicsPt:
      "Segunda fortaleza da campanha de cerco. Pode ser completada em qualquer ordem junto aos outros castelos para liberar a rota do Lago Congelado (Frozen Lake).",
    tipsPt:
      "Aumente o Poder do Exército completando mapas adjacentes de Tier mais alto antes de iniciar o cerco.",
    accentClass: "border-sky-400/35 bg-sky-500/10 text-sky-200",
  },
  {
    id: "morukoa",
    namePt: "Castelo de Morukoa",
    nameEn: "Morukoa Castle",
    warlordPt: "Laukoto, Senhor da Guerra de Morukoa",
    warlordEn: "Laukoto, Warlord of Morukoa",
    iconPath: "/data/tree-assets/bonus/A5Skull.webp",
    signetRewardPt: "Terceiro Sinete de Sevira",
    signetRewardEn: "Sevira's Third Signet",
    mechanicsPt:
      "Terceira fortaleza principal do Atlas de facções. Ao vencer Laukoto e resgatar os comandantes Althea, Vandros e Castrian no Lago Congelado, você completa os 3 Sinetes.",
    tipsPt:
      "Após concluir o ciclo, use cristais 'Beckon Warlord' (dropados em mapas T15+ com espadas cruzadas) para reativar os castelos e farmar novos Sinetes.",
    accentClass: "border-rose-400/35 bg-rose-500/10 text-rose-200",
  },
];

export const SEVIRA_BOSS_INFO = {
  namePt: "Sevira, Soberana de Silas",
  nameEn: "Sevira, Sovereign of Silas",
  iconPath: "/images/bosses/sevira.webp",
  arenaPt: "Santuário Sanguar (The Sanguar Sanctuary)",
  areaLevel: 80,
  entryRequirementPt:
    "Insira os 3 Sinetes de Sevira (Rathmire, Lazarin e Morukoa) nos Guardiões Sanguíneos.",
  criticalWarningPt:
    "Sevira causa DANO FÍSICO PURO — resistências elementais não reduzem o dano dela. Priorize Armadura, Mitigação Física, Bloqueio e Vida/ES altos.",
  phases: [
    {
      phase: "Fase 1 — Topo do Santuário (100% → 15% Vida)",
      descPt:
        "Enxames de morcegos vindo dos dois lados, cortes com teleporte, combos corpo a corpo rápidos e a Mordida de Crânio Gigante (telegraph claro para Dodge Roll).",
    },
    {
      phase: "Fase 2 — Mar Sanguíneo (15% → 0%)",
      descPt:
        "A arena inunda com sangue. Evite poças de Sangue Corrompido, reposicione-se conforme o terreno seguro muda e desvie dos Feixes Giratórios (Whirling Beams).",
    },
  ],
  notableRewardsPt: [
    "Joia Única: Pale Sovereign's Demand (com atributos de Afinidade re-roláveis)",
    "Essence of the Sanguar & Bloodbound Essence (craft direcionado)",
    "Desbloqueia o loop global de Guerra de Facções e escalonamento de loot no Atlas",
  ],
} as const;

export const ATLAS_REAL_MAPS: readonly AtlasMapEntry[] = [
  {
    id: "sandspit",
    namePt: "Língua de Areia",
    nameEn: "Sandspit",
    category: "Farm / Layout",
    layoutTier: "S",
    biomePt: "Costa / Praia Linear",
    minWaystone: "T1 – T16",
    bossOrObjectivePt: "Chefe costeiro no final da rota linear",
    rewardsPt: "Clear ultrarrápido • Excelente para Breach, Delirium e Ritual",
    layoutNotesPt:
      "Considerado um dos melhores layouts do jogo: corredor aberto sem portas nem retorno (zero backtracking).",
  },
  {
    id: "savannah",
    namePt: "Savana",
    nameEn: "Savannah",
    category: "Farm / Layout",
    layoutTier: "S",
    biomePt: "Planície Aberta",
    minWaystone: "T1 – T16",
    bossOrObjectivePt: "Alta densidade de monstros em terreno aberto",
    rewardsPt: "Ótimo retorno de moedas, Suprimentos e experiência por hora",
    layoutNotesPt:
      "Espaço amplo sem obstáculos estreitos; favorece builds de projéteis, raio e área ampla.",
  },
  {
    id: "steppe",
    namePt: "Estepe",
    nameEn: "Steppe",
    category: "Farm / Layout",
    layoutTier: "S",
    biomePt: "Dunas / Campo Aberto",
    minWaystone: "T1 – T16",
    bossOrObjectivePt: "Chefe de arena aberta + eventos de Atlas",
    rewardsPt: "Excelente para farm de Waystones T15–T16 e mecânicas de área",
    layoutNotesPt:
      "Layout estilo 'Dunes' muito limpo e previsível, evitando travamentos de lacaios ou projéteis.",
  },
  {
    id: "blooming-field",
    namePt: "Campo Florido",
    nameEn: "Blooming Field",
    category: "Farm / Layout",
    layoutTier: "A",
    biomePt: "Floresta / Pradaria",
    minWaystone: "T1 – T16",
    bossOrObjectivePt: "Chefe de área + packs densos",
    rewardsPt: "Boa densidade natural para Tablets de Breach e Expedition",
    layoutNotesPt:
      "Boa visibilidade e loop previsível com poucos desvios.",
  },
  {
    id: "precursor-tower",
    namePt: "Torre dos Precursores",
    nameEn: "Precursor Tower",
    category: "Especial / Pinnacle",
    layoutTier: "A",
    biomePt: "Fortaleza Precursora",
    minWaystone: "T1 – T16",
    bossOrObjectivePt: "Ativar o farol no topo da torre",
    rewardsPt: "Remove névoa do Atlas e permite aplicar Tablets nos mapas vizinhos",
    layoutNotesPt:
      "Prioridade estratégica para revelar Cidadelas, Castelos e multiplicar loot da região com Tablets.",
  },
  {
    id: "anomaly-maps",
    namePt: "Mapas de Anomalia",
    nameEn: "Anomaly Maps",
    category: "Especial / Pinnacle",
    layoutTier: "Pinnacle",
    biomePt: "Nó Velado do Atlas",
    minWaystone: "T15 – T16",
    bossOrObjectivePt: "Regra restrita (falha imediata em 1 morte)",
    rewardsPt: "Drop exclusivo de Gemas de Suporte Lineage (Lineage Supports)",
    layoutNotesPt:
      "Alto risco e altíssima recompensa; vá com resistências 75% e defesa sólida.",
  },
  {
    id: "iron-citadel",
    namePt: "Cidadela de Ferro",
    nameEn: "Iron Citadel",
    category: "Cidadela",
    layoutTier: "Pinnacle",
    biomePt: "Fortaleza de Ogham",
    minWaystone: "T15+",
    bossOrObjectivePt: "Chefe: Conde Geonor (Count Geonor)",
    bossIconPath: "/images/bosses/geonor.webp",
    rewardsPt: "Fragmento de Crise de Ferro (Iron Crisis Fragment) para o Árbitro das Cinzas",
    layoutNotesPt:
      "Layout estrutural mais fechado; leve Waystone T15+ com alta chance de drop de Waystone para multiplicar fragmentos.",
  },
  {
    id: "copper-citadel",
    namePt: "Cidadela de Cobre",
    nameEn: "Copper Citadel",
    category: "Cidadela",
    layoutTier: "Pinnacle",
    biomePt: "Deserto de Vastiri",
    minWaystone: "T15+",
    bossOrObjectivePt: "Chefe: Jamanra, a Abominação",
    bossIconPath: "/images/bosses/jamanra.webp",
    rewardsPt: "Fragmento de Crise Desgastado (Weathered Crisis Fragment) para o Árbitro das Cinzas",
    layoutNotesPt:
      "Foque em Resistência a Raio (75%+) e mobilidade contra tempestades de areia na arena do chefe.",
  },
  {
    id: "stone-citadel",
    namePt: "Cidadela de Pedra",
    nameEn: "Stone Citadel",
    category: "Cidadela",
    layoutTier: "Pinnacle",
    biomePt: "Ruínas Vaal",
    minWaystone: "T15+",
    bossOrObjectivePt: "Chefe: Doryani, Taumaturgo Real",
    bossIconPath: "/images/bosses/doryani.webp",
    rewardsPt: "Fragmento de Crise Ancestral (Ancient Crisis Fragment) para o Árbitro das Cinzas",
    layoutNotesPt:
      "Terceira peça obrigatória para abrir a luta Pinnacle contra o Árbitro das Cinzas (Arbiter of Ash).",
  },
  {
    id: "sanguar-sanctuary",
    namePt: "Santuário Sanguar",
    nameEn: "The Sanguar Sanctuary",
    category: "Castelo da Liga",
    layoutTier: "Pinnacle",
    biomePt: "Fortaleza Sanguínea (Nv. 80)",
    minWaystone: "3 Sinetes de Sevira",
    bossOrObjectivePt: "Chefe da Liga: Sevira, Soberana de Silas",
    bossIconPath: "/images/bosses/sevira.webp",
    rewardsPt: "Pale Sovereign's Demand, Essências Sanguar e progressão de Guerra de Facções",
    layoutNotesPt:
      "Luta de dano Físico puro em 2 fases — leve mitigação física e remoção de Sangue Corrompido.",
  },
  {
    id: "burning-monolith-arbiter",
    namePt: "Monólito Ardente (Árbitro das Cinzas)",
    nameEn: "The Burning Monolith — Arbiter of Ash",
    category: "Especial / Pinnacle",
    layoutTier: "Pinnacle",
    biomePt: "Coração do Atlas",
    minWaystone: "3 Crisis Fragments",
    bossOrObjectivePt: "Chefe Pinnacle Final: Árbitro das Cinzas (Arbiter of Ash)",
    bossIconPath: "/images/bosses/arbiter.webp",
    rewardsPt: "Únicos Pinnacle do Atlas e pontos finais da Árvore de Chefes",
    layoutNotesPt:
      "Exige os 3 Fragmentos de Crise (Cidadela de Ferro, Cobre e Pedra). Mecânicas de hit-kill em ondas de fogo exigem mobilidade.",
  },
];

export interface ActCampaignMapInfo {
  id: string;
  actNumber: string;
  titlePt: string;
  regionPt: string;
  townPt: string;
  levelRange: string;
  finalBossPt: string;
  bossIconPath: string;
  keyZonesPt: string[];
  permanentRewards: {
    labelPt: string;
    iconPath: string;
  }[];
  tipPt: string;
}

export const CAMPAIGN_ACTS_MAPS: readonly ActCampaignMapInfo[] = [
  {
    id: "act1",
    actNumber: "Ato 1",
    titlePt: "Ogham & Acampamento Clearfell",
    regionPt: "Florestas Sombrias de Ogham",
    townPt: "Clearfell Encampment",
    levelRange: "Nv. 1–16",
    finalBossPt: "Conde Geonor, o Lobo Putrefato",
    bossIconPath: "/images/bosses/geonor.webp",
    keyZonesPt: [
      "Clearfell",
      "The Mud Burrow",
      "Grelwood",
      "Freythorn (Rei nas Névoas)",
      "Ogham Village",
      "Ogham Manor",
    ],
    permanentRewards: [
      { labelPt: "+20 Vida Máxima (Candlemass)", iconPath: "/data/tree-assets/bonus/A1Candlemass.webp" },
      { labelPt: "+30 Espírito (Rei nas Névoas)", iconPath: "/data/tree-assets/bonus/A1Skull.webp" },
      { labelPt: "+10% Resistência a Gelo (Beira)", iconPath: "/data/tree-assets/bonus/A1WolfHead.webp" },
    ],
    tipPt:
      "Leve Resistência a Gelo (Safira) para o Conde Geonor e não pule Freythorn para garantir seus primeiros +30 de Espírito.",
  },
  {
    id: "act2",
    actNumber: "Ato 2",
    titlePt: "Deserto de Vastiri & Caravana Ardura",
    regionPt: "Dunas & Desfiladeiros de Vastiri",
    townPt: "Ardura Caravan",
    levelRange: "Nv. 17–32",
    finalBossPt: "Jamanra, a Abominação",
    bossIconPath: "/images/bosses/jamanra.webp",
    keyZonesPt: [
      "Vastiri Outskirts",
      "Traitor's Passage (1ª Ascendência)",
      "Halani Gates",
      "Keth & The Lost City",
      "Valley of the Titans",
      "Dreadnought Vanguard",
    ],
    permanentRewards: [
      { labelPt: "Relíquia do Vale dos Titãs (Charm / Mana)", iconPath: "/data/tree-assets/bonus/A2Altar.webp" },
      { labelPt: "+10% Resistência a Raio (Irmãs de Garukhan)", iconPath: "/data/tree-assets/bonus/A2Shrine.webp" },
    ],
    tipPt:
      "Desbloqueie sua 1ª Ascendência na Provação dos Sekhemas e priorize Resistência a Raio para enfrentar Jamanra no Dreadnought.",
  },
  {
    id: "act3",
    actNumber: "Ato 3",
    titlePt: "Selva Vaal & Utzaal",
    regionPt: "Ruínas & Ziggurat Vaal",
    townPt: "Ziggurat Encampment",
    levelRange: "Nv. 33–45",
    finalBossPt: "Doryani, Taumaturgo Real",
    bossIconPath: "/images/bosses/doryani.webp",
    keyZonesPt: [
      "Sandswept Marsh",
      "Jungle Ruins",
      "The Venom Crypts",
      "Temple of Chaos (2ª Ascendência)",
      "The Molten Vault",
      "Utzaal & Aggorat",
    ],
    permanentRewards: [
      { labelPt: "+10% Resistência a Fogo (Blackjaw)", iconPath: "/data/tree-assets/bonus/A3FlameCore.webp" },
      { labelPt: "Poção Permanente (Venom Crypts)", iconPath: "/data/tree-assets/bonus/A3Potion.webp" },
      { labelPt: "+30 Espírito (Ignagduk)", iconPath: "/data/tree-assets/bonus/A3Skull.webp" },
    ],
    tipPt:
      "Complete The Venom Crypts para escolher seu bônus permanente (Stun / Mana Regen / Elemental) e faça a 2ª Ascendência no Templo do Caos.",
  },
  {
    id: "act4",
    actNumber: "Ato 4",
    titlePt: "Arquipélago de Ngamakanui (Ilhas Karui)",
    regionPt: "Ilhas Vulcânicas & Kingsmarch",
    townPt: "Kingsmarch",
    levelRange: "Nv. 46–55",
    finalBossPt: "Guardiões Ancestrais Karui",
    bossIconPath: "/data/tree-assets/bonus/A4Goddess.webp",
    keyZonesPt: [
      "Kingsmarch Harbor",
      "Whakapanu Island",
      "Shrieking Bay",
      "Halls of the Dead",
      "Trial of the Ancestors",
    ],
    permanentRewards: [
      { labelPt: "Bênção da Deusa (Resistências/Defesa)", iconPath: "/data/tree-assets/bonus/A4Goddess.webp" },
      { labelPt: "Tatuagem de Hinekora (+Atributos)", iconPath: "/data/tree-assets/bonus/A4Hinekora.webp" },
      { labelPt: "Troféu Marítimo (Pontos Passivos)", iconPath: "/data/tree-assets/bonus/A4SharkFin.webp" },
    ],
    tipPt:
      "Aproveite as tatuagens permanentes de atributos (FOR/DES/INT) para fechar os requisitos das suas gemas de nível alto.",
  },
  {
    id: "act5-6",
    actNumber: "Atos 5–6",
    titlePt: "Oriath, Interlúdios & A Besta → Ziggurat (Endgame)",
    regionPt: "Porto de Oriath & Caminho para o Atlas",
    townPt: "The Hideaway / Ziggurat",
    levelRange: "Nv. 56–68",
    finalBossPt: "A Besta & Desbloqueio do Dispositivo de Mapas",
    bossIconPath: "/images/bosses/arbiter.webp",
    keyZonesPt: [
      "Oriath Docks",
      "The Hideaway",
      "Interlúdios de Campanha",
      "The Last Bastion (Castelos)",
      "Ziggurat Refuge (Map Device)",
    ],
    permanentRewards: [
      { labelPt: "Pontos Passivos Finais da Campanha", iconPath: "/data/tree-assets/bonus/A5Skull.webp" },
      { labelPt: "Frasco Permanente & Cap de Resistências", iconPath: "/data/tree-assets/bonus/A5Vial.webp" },
    ],
    tipPt:
      "Antes de ativar o primeiro Waystone T1 no Ziggurat, garanta 75% em Fogo/Gelo/Raio e reivindique The Last Bastion para iniciar a guerra dos Castelos.",
  },
];

export const RELIABLE_ATLAS_SOURCES = [
  {
    name: "API Pública GGG — Endgame Castles",
    desc: "Feed oficial ao vivo de domínio de facções, comandantes e força relativa dos castelos.",
    url: "https://pathofexile2.com/br/community/post/24312",
  },
  {
    name: "Maxroll — Guia de Atlas & Endgame PoE 2",
    desc: "Progressão de Waystones T1–T16, Tablets, Cidadelas e Árvore do Atlas 1.0.",
    url: "https://maxroll.gg/poe2/getting-started",
  },
  {
    name: "Mobalytics — Guias de Mapas & Mecânicas",
    desc: "Referências de layouts de mapas, Precursor Artifacts e estratégias de farm.",
    url: "https://mobalytics.gg/poe-2/guides",
  },
  {
    name: "PoE2DB Brasil (Patch 1.0.1)",
    desc: "Catálogo técnico em português de mapas, chefes, fragmentos e itens únicos.",
    url: "https://poe2db.tw/pt/Version_1.0.1",
  },
] as const;
