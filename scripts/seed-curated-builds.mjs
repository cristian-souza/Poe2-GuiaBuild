import postgres from "postgres";

for (const envFile of [".env.local", ".env"]) {
  try {
    process.loadEnvFile?.(envFile);
  } catch {
    // arquivo opcional
  }
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL não configurada.");
  process.exit(1);
}

const sql = postgres(connectionString, {
  prepare: false,
  ssl: connectionString.includes("supabase.co") ? "require" : undefined,
});

/**
 * Créditos de referência para as 10 builds já existentes no banco
 */
const EXISTING_CREDITS_BY_SLUG = {
  "deadrabbit-doom-toads-bloodmage": {
    creatorName: "Deadrabb1t",
    platform: "Mobalytics",
    sourceUrl: "https://mobalytics.gg/poe-2/builds",
    creatorUrl: "https://mobalytics.gg/poe-2/builds",
    isTemporaryCurated: true,
  },
  "plant-oracle-druid-leveling-endgame": {
    creatorName: "Raxxanterax",
    platform: "Maxroll",
    sourceUrl: "https://maxroll.gg/poe2/build-guides",
    creatorUrl: "https://maxroll.gg/poe2",
    isTemporaryCurated: true,
  },
  "stormweaver-spark-archmage": {
    creatorName: "animeprincess",
    platform: "YouTube",
    sourceUrl: "https://www.youtube.com/@animeprincesss",
    creatorUrl: "https://www.youtube.com/@animeprincesss",
    isTemporaryCurated: true,
  },
  "amazona-lanca-relampago-cacadora-starter": {
    creatorName: "Fubgun",
    platform: "Mobalytics",
    sourceUrl: "https://mobalytics.gg/poe-2/builds",
    creatorUrl: "https://mobalytics.gg/poe-2/profile/fubgun",
    isTemporaryCurated: true,
  },
  "ciclone-mestre-das-armas-duelista-starter": {
    creatorName: "Maxroll Team",
    platform: "Maxroll",
    sourceUrl: "https://maxroll.gg/poe2/build-guides",
    creatorUrl: "https://maxroll.gg/poe2",
    isTemporaryCurated: true,
  },
  "dreno-essencia-contagio-infernalista-starter": {
    creatorName: "Mobalytics Community",
    platform: "Mobalytics",
    sourceUrl: "https://mobalytics.gg/poe-2/builds",
    creatorUrl: "https://mobalytics.gg/poe-2",
    isTemporaryCurated: true,
  },
  "shadow-daggers-boss-killer": {
    creatorName: "Mobalytics Community",
    platform: "Mobalytics",
    sourceUrl: "https://mobalytics.gg/poe-2/builds",
    creatorUrl: "https://mobalytics.gg/poe-2",
    isTemporaryCurated: true,
  },
  "monk-invoker-tempest-flurry": {
    creatorName: "Jungroan",
    platform: "Mobalytics",
    sourceUrl: "https://mobalytics.gg/poe-2/builds",
    creatorUrl: "https://www.youtube.com/@jungroan",
    isTemporaryCurated: true,
  },
  "druida-xama-forma-urso-furia-elemental": {
    creatorName: "Ruetoo",
    platform: "Mobalytics",
    sourceUrl: "https://mobalytics.gg/poe-2/builds",
    creatorUrl: "https://www.twitch.tv/ruetoo",
    isTemporaryCurated: true,
  },
  "titan-stampede-slam-starter": {
    creatorName: "Carnarius",
    platform: "Maxroll",
    sourceUrl: "https://maxroll.gg/poe2/build-guides",
    creatorUrl: "https://maxroll.gg/poe2",
    isTemporaryCurated: true,
  },
};

/**
 * 8 novas builds reais do Patch 1.0.1 (Conquerors of Wraeclast)
 * cobrindo Patrulheira, Mercenário, Sombra, Monge e Guerreiro.
 */
const NEW_CURATED_BUILDS = [
  {
    slug: "fubgun-lightning-arrow-deadeye",
    titlePt: "Flecha Relâmpago (Lightning Arrow) — Patrulheira Olho Certeiro",
    titleEn: "[1.0] Lightning Arrow Deadeye — Fubgun",
    summaryPt:
      "Referência absoluta em velocidade de clear no Patch 1.0.1. Combina Flecha Relâmpago com Bastão Relâmpago (Lightning Rod) e Arauto do Trovão para explodir telas inteiras em mapas T16 e derreter chefes com sobreposição de projéteis.",
    authorName: "Fubgun",
    isVerified: true,
    patchCode: "1.0.1",
    classId: "ranger",
    ascendancyId: "deadeye",
    mainSkillPt: "Flecha Relâmpago",
    mainSkillEn: "Lightning Arrow",
    buildType: "starter",
    budgetTier: "barato",
    tierRank: "S",
    difficulty: "Iniciante",
    tags: ["League Starter", "Mapping", "Velocidade", "Crítico", "Patch 1.0"],
    votesCount: 2390,
    updatedAt: "2026-12-23",
    sourceCredit: {
      creatorName: "Fubgun",
      platform: "Mobalytics",
      sourceUrl: "https://mobalytics.gg/poe-2/builds",
      creatorUrl: "https://mobalytics.gg/poe-2/profile/fubgun",
      isTemporaryCurated: true,
    },
    variants: [
      {
        namePt: "League Starter — Campanha & Mapas Iniciais",
        stageLabel: "League Starter",
        sortOrder: 0,
        spiritTotal: 100,
        ascendancyOrderPt: [
          "Vento Favorável (Gathering Winds)",
          "Munição Infinita (Endless Munitions)",
          "Tiro Certeiro (Point Blank)",
          "Vento Protetor (Wind Ward)",
        ],
        skillSetups: [
          {
            id: "la-main",
            rolePt: "Habilidade Principal (Clear de Mapas)",
            activeGem: {
              namePt: "Flecha Relâmpago",
              nameEn: "Lightning Arrow",
              attribute: "DEX",
              isSupport: false,
            },
            supports: [
              { namePt: "Disparo Múltiplo", nameEn: "Scattershot", attribute: "DEX", isSupport: true },
              { namePt: "Tempo Marcial", nameEn: "Martial Tempo", attribute: "DEX", isSupport: true },
              { namePt: "Infusão de Raio", nameEn: "Lightning Infusion", attribute: "INT", isSupport: true },
              { namePt: "Ataques Elementais", nameEn: "Primal Armament", attribute: "STR", isSupport: true },
            ],
          },
          {
            id: "la-boss",
            rolePt: "Alvo Único / Chefes",
            activeGem: {
              namePt: "Bastão Relâmpago",
              nameEn: "Lightning Rod",
              attribute: "DEX",
              isSupport: false,
            },
            supports: [
              { namePt: "Efeito Concentrado", nameEn: "Concentrated Effect", attribute: "INT", isSupport: true },
              { namePt: "Condução", nameEn: "Conduction", attribute: "INT", isSupport: true },
            ],
          },
          {
            id: "la-spirit",
            rolePt: "Espírito / Auras",
            activeGem: {
              namePt: "Arauto do Trovão",
              nameEn: "Herald of Thunder",
              attribute: "SPIRIT",
              isSupport: false,
              spiritCost: 30,
            },
            supports: [
              { namePt: "Innervação", nameEn: "Innervate", attribute: "INT", isSupport: true },
            ],
          },
        ],
        gearSlots: [
          {
            slotId: "weapon",
            slotLabelPt: "Arma (Arco)",
            itemNamePt: "Arco Duplo de Raio (Dualstring Bow)",
            itemNameEn: "Dualstring Bow",
            baseTypeEn: "Dualstring Bow",
            rarity: "rare",
            priorityStatsPt: ["+1 Projétil Adicional", "Alto Dano Físico e de Raio", "Velocidade de Ataque"],
            explicitsPt: [
              "Adiciona Dano de Raio plano aos Ataques",
              "% de Dano Físico aumentado",
              "+% Velocidade de Ataque",
            ],
          },
          {
            slotId: "quiver",
            slotLabelPt: "Aljava",
            itemNamePt: "Aljava Penetrante",
            itemNameEn: "Primed Quiver",
            baseTypeEn: "Primed Quiver",
            rarity: "rare",
            priorityStatsPt: ["Dano com Habilidades de Arco", "Velocidade de Projétil", "+Nível de Skills de Projétil"],
            explicitsPt: [
              "+2 ao Nível de Habilidades de Projétil",
              "Dano de Raio plano em Ataques",
              "Destreza e Chance de Crítico",
            ],
          },
        ],
        notesMarkdownPt:
          "### Como Jogar\n1. Use **Flecha Relâmpago** para limpar grupos inteiros instantaneamente.\n2. Em raros e chefes, plante 3–4 cargas de **Bastão Relâmpago** no chão e dispare **Flecha Relâmpago** por cima para detonar múltiplos arcos em cadeia.\n3. Priorize um **Dualstring Bow** logo que entrar em mapas.",
      },
      {
        namePt: "Endgame T16 — Crítico & Alta Velocidade",
        stageLabel: "Endgame T16",
        sortOrder: 1,
        spiritTotal: 130,
        ascendancyOrderPt: [
          "Vento Favorável (Gathering Winds)",
          "Munição Infinita (Endless Munitions)",
          "Tiro Certeiro (Point Blank)",
          "Vento Protetor (Wind Ward)",
        ],
        skillSetups: [
          {
            id: "la-end-main",
            rolePt: "Clear & Explosão",
            activeGem: {
              namePt: "Flecha Relâmpago",
              nameEn: "Lightning Arrow",
              attribute: "DEX",
              isSupport: false,
            },
            supports: [
              { namePt: "Tempo Marcial", nameEn: "Martial Tempo", attribute: "DEX", isSupport: true },
              { namePt: "Infusão de Raio", nameEn: "Lightning Infusion", attribute: "INT", isSupport: true },
              { namePt: "Ataques Elementais", nameEn: "Primal Armament", attribute: "STR", isSupport: true },
              { namePt: "Dano Crítico", nameEn: "Supercritical", attribute: "INT", isSupport: true },
            ],
          },
        ],
        gearSlots: [
          {
            slotId: "belt",
            slotLabelPt: "Cinto",
            itemNamePt: "Caçador de Cabeças (Headhunter)",
            itemNameEn: "Headhunter",
            baseTypeEn: "Heavy Belt",
            rarity: "unique",
            priorityStatsPt: ["Roubo de modificadores de monstros raros", "Vida Máxima e Força"],
            explicitsPt: ["Ao matar um monstro Raro, ganha seus modificadores por 60 segundos."],
          },
        ],
        notesMarkdownPt:
          "No Endgame T16, combine Evasão alta + **Wind Dancer** e **Ghost Dance** com Escudo de Energia no elmo/peitoral para aguentar mapas juiced com extrema velocidade.",
      },
    ],
  },
  {
    slug: "path-of-evening-poison-pathfinder",
    titlePt: "Flecha Venenosa (Poisonburst) — Patrulheira Desbravadora",
    titleEn: "[1.0] Poison Pathfinder League Starter — Path of Evening",
    summaryPt:
      "League Starter extremamente seguro e econômico para Patch 1.0.1. Espalha pilhas de veneno em área com Contágio/Proliferação da Desbravadora, excelente sustain de frascos e ótima escalabilidade até chefes Pinnacle.",
    authorName: "Path of Evening",
    isVerified: true,
    patchCode: "1.0.1",
    classId: "ranger",
    ascendancyId: "pathfinder",
    mainSkillPt: "Flecha de Explosão Venenosa",
    mainSkillEn: "Poisonburst Arrow",
    buildType: "starter",
    budgetTier: "ssf-zero",
    tierRank: "S",
    difficulty: "Iniciante",
    tags: ["League Starter", "SSF", "Mapping", "Bossing", "Veneno"],
    votesCount: 1620,
    updatedAt: "2026-12-23",
    sourceCredit: {
      creatorName: "Path of Evening",
      platform: "Mobalytics",
      sourceUrl: "https://mobalytics.gg/poe-2/builds",
      creatorUrl: "https://www.youtube.com/@PathofEvening",
      isTemporaryCurated: true,
    },
    variants: [
      {
        namePt: "League Starter & SSF — Progressão Completa",
        stageLabel: "League Starter / SSF",
        sortOrder: 0,
        spiritTotal: 100,
        ascendancyOrderPt: [
          "Toxinas Contagiosas (Contagious Contamination)",
          "Alquimia Persistente (Enduring Elixirs)",
          "Venenos Sobrecarregados (Overwhelming Toxicity)",
          "Passo Ágil (Running Assault)",
        ],
        skillSetups: [
          {
            id: "pf-main",
            rolePt: "Habilidade Principal (Veneno em Área)",
            activeGem: {
              namePt: "Flecha de Explosão Venenosa",
              nameEn: "Poisonburst Arrow",
              attribute: "DEX",
              isSupport: false,
            },
            supports: [
              { namePt: "Comorbidade", nameEn: "Comorbidity", attribute: "DEX", isSupport: true },
              { namePt: "Veneno Mortal", nameEn: "Deadly Poison", attribute: "DEX", isSupport: true },
              { namePt: "Tempo Marcial", nameEn: "Martial Tempo", attribute: "DEX", isSupport: true },
              { namePt: "Disparo Múltiplo", nameEn: "Scattershot", attribute: "DEX", isSupport: true },
            ],
          },
          {
            id: "pf-boss",
            rolePt: "Amplificação em Chefes",
            activeGem: {
              namePt: "Flecha de Gás",
              nameEn: "Gas Arrow",
              attribute: "DEX",
              isSupport: false,
            },
            supports: [
              { namePt: "Corrosão", nameEn: "Corrosion", attribute: "DEX", isSupport: true },
            ],
          },
        ],
        gearSlots: [
          {
            slotId: "weapon",
            slotLabelPt: "Arma (Arco)",
            itemNamePt: "Arco Físico/Caos de Alto DPS",
            itemNameEn: "Expert Dualstring Bow",
            baseTypeEn: "Dualstring Bow",
            rarity: "rare",
            priorityStatsPt: ["Alto Dano Físico", "Dano de Caos plano", "Velocidade de Ataque"],
            explicitsPt: ["Dano Físico aumentado", "Adiciona Dano de Caos", "+% Velocidade de Ataque"],
          },
        ],
        notesMarkdownPt:
          "### Pontos Fortes\n- Excelente em **SSF** porque não exige itens únicos caros.\n- A proliferação de veneno limpa packs inteiros enquanto você se move continuamente.\n- Frasco de Vida contínuo da Desbravadora oferece recuperação absurda.",
      },
    ],
  },
  {
    slug: "p4wnyhof-grenade-tactician",
    titlePt: "Granadas Táticas (Explosive Grenade) — Mercenário Estrategista",
    titleEn: "[1.0] Grenade Tactician — p4wnyhof",
    summaryPt:
      "Build explosiva de controle de campo do Mercenário Estrategista no Patch 1.0.1. Empilha imobilização (Pin), Granadas Explosivas e de Gás com recarga acelerada para travar monstros e aniquilar chefes com segurança.",
    authorName: "p4wnyhof",
    isVerified: true,
    patchCode: "1.0.1",
    classId: "mercenary",
    ascendancyId: "tactician",
    mainSkillPt: "Granada Explosiva",
    mainSkillEn: "Explosive Grenade",
    buildType: "endgame",
    budgetTier: "medio",
    tierRank: "S",
    difficulty: "Moderada",
    tags: ["Endgame", "Bossing", "Mapping", "Controle de Grupo", "Patch 1.0"],
    votesCount: 1875,
    updatedAt: "2026-12-23",
    sourceCredit: {
      creatorName: "p4wnyhof",
      platform: "Mobalytics",
      sourceUrl: "https://mobalytics.gg/poe-2/builds",
      creatorUrl: "https://www.youtube.com/@p4wnyhof",
      isTemporaryCurated: true,
    },
    variants: [
      {
        namePt: "Endgame T15–T16 — Pin & Explosão em Cadeia",
        stageLabel: "Endgame T16",
        sortOrder: 0,
        spiritTotal: 120,
        ascendancyOrderPt: [
          "Fogo de Supressão (Suppressing Fire)",
          "Fogo de Cobertura (Right Where We Want Them)",
          "Bandeiras Táticas (Whoever Pays Best)",
          "Logística de Guerra (A Solid Plan)",
        ],
        skillSetups: [
          {
            id: "tac-main",
            rolePt: "Habilidade Principal (Explosão)",
            activeGem: {
              namePt: "Granada Explosiva",
              nameEn: "Explosive Grenade",
              attribute: "STR",
              isSupport: false,
            },
            supports: [
              { namePt: "Disparo Múltiplo", nameEn: "Scattershot", attribute: "DEX", isSupport: true },
              { namePt: "Infusão de Fogo", nameEn: "Fire Infusion", attribute: "STR", isSupport: true },
              { namePt: "Pavio Curto", nameEn: "Fast Forward", attribute: "DEX", isSupport: true },
              { namePt: "Ataques Elementais", nameEn: "Primal Armament", attribute: "STR", isSupport: true },
            ],
          },
          {
            id: "tac-gas",
            rolePt: "Combo de Detonação",
            activeGem: {
              namePt: "Granada de Gás",
              nameEn: "Gas Grenade",
              attribute: "DEX",
              isSupport: false,
            },
            supports: [
              { namePt: "Corrosão", nameEn: "Corrosion", attribute: "DEX", isSupport: true },
              { namePt: "Área Ampliada", nameEn: "Magnified Effect", attribute: "INT", isSupport: true },
            ],
          },
        ],
        gearSlots: [
          {
            slotId: "weapon",
            slotLabelPt: "Arma (Besta)",
            itemNamePt: "Besta Bombardeira (+1 Granada)",
            itemNameEn: "Bombard Crossbow",
            baseTypeEn: "Bombard Crossbow",
            rarity: "rare",
            priorityStatsPt: ["Dispara 1 Granada Adicional", "Alto Dano Físico/Fogo", "+Nível de Skills de Projétil"],
            explicitsPt: ["Implícito: Dispara 1 Granada adicional", "% de Dano Físico aumentado", "+4 Nível de Habilidades de Projétil"],
          },
        ],
        notesMarkdownPt:
          "### Rotação\nLance **Granada de Gás** para quebrar armadura e aplicar Pin nos inimigos, e detone imediatamente com **Granada Explosiva** para dano massivo em área.",
      },
    ],
  },
  {
    slug: "josiahyeet-permafrost-witchhunter",
    titlePt: "Besta Permafrost & Fragmentação — Mercenário Caçador de Bruxas",
    titleEn: "[1.0] Permafrost League Starter Witchhunter — josiahyeet",
    summaryPt:
      "League Starter fluido de Mercenário focado em congelar hordas com Virotes de Permafrost e estilhaçar tudo com Virotes de Fragmentação + Dizimação e Explosão de Cadáveres do Caçador de Bruxas.",
    authorName: "josiahyeet",
    isVerified: true,
    patchCode: "1.0.1",
    classId: "mercenary",
    ascendancyId: "witchhunter",
    mainSkillPt: "Virotes de Permafrost",
    mainSkillEn: "Permafrost Bolts",
    buildType: "starter",
    budgetTier: "barato",
    tierRank: "A",
    difficulty: "Iniciante",
    tags: ["League Starter", "Mapping", "Congelamento", "Hardcore"],
    votesCount: 1140,
    updatedAt: "2026-12-22",
    sourceCredit: {
      creatorName: "josiahyeet",
      platform: "Mobalytics",
      sourceUrl: "https://mobalytics.gg/poe-2/builds",
      creatorUrl: "https://mobalytics.gg/poe-2/builds",
      isTemporaryCurated: true,
    },
    variants: [
      {
        namePt: "League Starter — Congelar & Estilhaçar",
        stageLabel: "League Starter",
        sortOrder: 0,
        spiritTotal: 100,
        ascendancyOrderPt: [
          "Golpe Dizimador (Decimating Strike)",
          "Fervor Fanático (Zealous Inquisition)",
          "Guarda Arcana (Sorcery Ward)",
          "Julgamento (Judge, Jury and Executioner)",
        ],
        skillSetups: [
          {
            id: "wh-main",
            rolePt: "Congelamento em Cone",
            activeGem: {
              namePt: "Virotes de Permafrost",
              nameEn: "Permafrost Bolts",
              attribute: "STR",
              isSupport: false,
            },
            supports: [
              { namePt: "Infusão de Gelo", nameEn: "Cold Infusion", attribute: "INT", isSupport: true },
              { namePt: "Glaciação", nameEn: "Glaciation", attribute: "INT", isSupport: true },
              { namePt: "Recarga Rápida", nameEn: "Double Barrel", attribute: "DEX", isSupport: true },
            ],
          },
          {
            id: "wh-shatter",
            rolePt: "Detonação de Alvos Congelados",
            activeGem: {
              namePt: "Virotes de Fragmentação",
              nameEn: "Fragmentation Rounds",
              attribute: "STR",
              isSupport: false,
            },
            supports: [
              { namePt: "Brutalidade", nameEn: "Brutality", attribute: "STR", isSupport: true },
            ],
          },
        ],
        gearSlots: [
          {
            slotId: "weapon",
            slotLabelPt: "Arma (Besta)",
            itemNamePt: "Besta Pesada de Alto Dano Físico",
            itemNameEn: "Dyad Crossbow",
            baseTypeEn: "Dyad Crossbow",
            rarity: "rare",
            priorityStatsPt: ["Alto Dano Físico", "Dano de Gelo plano", "Velocidade de Recarga"],
            explicitsPt: ["% de Dano Físico aumentado", "Dano de Gelo plano", "Velocidade de Ataque"],
          },
        ],
        notesMarkdownPt:
          "Build muito segura graças ao congelamento constante e à **Guarda Arcana** do Caçador de Bruxas, absorvendo dano elemental de chefes.",
      },
    ],
  },
  {
    slug: "nizargg-ignite-blackflame-gemling",
    titlePt: "Besta Chama Negra (Ignite Blackflame) — Legionário de Gemas",
    titleEn: "[1.0] Gemling Ignite Blackflame Crossbow — NizarGG",
    summaryPt:
      "Build ultrarrápida de Leveling e Endgame do Mercenário Legionário de Gemas que converte Incendiar em dano de Caos com Chama Negra, aproveitando qualidade e slots extras de gemas para escalonamento explosivo.",
    authorName: "NizarGG",
    isVerified: true,
    patchCode: "1.0.1",
    classId: "mercenary",
    ascendancyId: "gemling-legionnaire",
    mainSkillPt: "Tiro Explosivo",
    mainSkillEn: "Explosive Shot",
    buildType: "speed-leveling",
    budgetTier: "medio",
    tierRank: "S",
    difficulty: "Moderada",
    tags: ["Leveling", "Mapping", "Velocidade", "Endgame", "Patch 1.0"],
    votesCount: 1560,
    updatedAt: "2026-12-23",
    sourceCredit: {
      creatorName: "NizarGG",
      platform: "Mobalytics",
      sourceUrl: "https://mobalytics.gg/poe-2/builds",
      creatorUrl: "https://www.youtube.com/@NizarGG",
      isTemporaryCurated: true,
    },
    variants: [
      {
        namePt: "Speed Leveling ao Endgame — Chama Negra",
        stageLabel: "Leveling → Endgame",
        sortOrder: 0,
        spiritTotal: 100,
        ascendancyOrderPt: [
          "Eficiência Integrada (Integrated Efficiency)",
          "Qualidade Aprimorada (Gem Studded)",
          "Potência Adaptativa (Adaptive Capability)",
          "Eficácia Crystalline (Enhanced Effectiveness)",
        ],
        skillSetups: [
          {
            id: "gem-main",
            rolePt: "Habilidade Principal (Clear & Ignite)",
            activeGem: {
              namePt: "Tiro Explosivo",
              nameEn: "Explosive Shot",
              attribute: "STR",
              isSupport: false,
            },
            supports: [
              { namePt: "Infusão de Fogo", nameEn: "Fire Infusion", attribute: "STR", isSupport: true },
              { namePt: "Queima Intensa", nameEn: "Searing Flame", attribute: "STR", isSupport: true },
              { namePt: "Tempo Marcial", nameEn: "Martial Tempo", attribute: "DEX", isSupport: true },
            ],
          },
        ],
        gearSlots: [
          {
            slotId: "ring1",
            slotLabelPt: "Anel 1",
            itemNamePt: "Chama Negra (Blackflame)",
            itemNameEn: "Blackflame",
            baseTypeEn: "Amethyst Ring",
            rarity: "unique",
            priorityStatsPt: ["Inimigos incendiados sofrem Dano de Caos em vez de Fogo"],
            explicitsPt: ["Inimigos incendiados por você sofrem Dano de Caos em vez de Fogo", "Resistência ao Caos"],
          },
        ],
        notesMarkdownPt:
          "Use o anel único **Blackflame** combinado com maldição **Despair** e **Wither** para multiplicar o dano do Incendiar contra chefes.",
      },
    ],
  },
  {
    slug: "goratha-shrapnel-dart-trap-infiltrator",
    titlePt: "Armadilhas de Estilhaços & Dardos (Shrapnel Trap) — Sombra Infiltrador",
    titleEn: "[1.0] Shrapnel & Dart Trap Infiltrator — Goratha",
    summaryPt:
      "Um dos maiores destaques de Hardcore e League Start do Patch 1.0 no Maxroll. Usa Armadilha de Estilhaços + Neurotoxina do Infiltrador para desacelerar inimigos ao extremo e derreter chefes com segurança absurda.",
    authorName: "Goratha",
    isVerified: true,
    patchCode: "1.0.1",
    classId: "shadow",
    ascendancyId: "infiltrator",
    mainSkillPt: "Armadilha de Estilhaços",
    mainSkillEn: "Shrapnel Trap",
    buildType: "starter",
    budgetTier: "barato",
    tierRank: "S",
    difficulty: "Moderada",
    tags: ["League Starter", "Hardcore", "Bossing", "SSF", "Patch 1.0"],
    votesCount: 2150,
    updatedAt: "2026-12-23",
    sourceCredit: {
      creatorName: "Goratha",
      platform: "Maxroll",
      sourceUrl: "https://maxroll.gg/poe2/build-guides",
      creatorUrl: "https://www.twitch.tv/goratha",
      isTemporaryCurated: true,
    },
    variants: [
      {
        namePt: "Hardcore / League Starter — Neurotoxina & Armadilhas",
        stageLabel: "League Starter / HC",
        sortOrder: 0,
        spiritTotal: 100,
        ascendancyOrderPt: [
          "Oficina de Maligaro (Target: Maligaro's Workshop)",
          "Mestre das Armadilhas (Trap Mastery)",
          "Sombra Evasiva (Elusive Veil)",
          "Detonação em Cadeia (Chain Reaction)",
        ],
        skillSetups: [
          {
            id: "inf-main",
            rolePt: "Habilidade Principal (Armadilhas)",
            activeGem: {
              namePt: "Armadilha de Estilhaços",
              nameEn: "Shrapnel Trap",
              attribute: "DEX",
              isSupport: false,
            },
            supports: [
              { namePt: "Armadilhas Múltiplas", nameEn: "Cluster Traps", attribute: "DEX", isSupport: true },
              { namePt: "Veneno Mortal", nameEn: "Deadly Poison", attribute: "DEX", isSupport: true },
              { namePt: "Efeito Concentrado", nameEn: "Concentrated Effect", attribute: "INT", isSupport: true },
            ],
          },
        ],
        gearSlots: [
          {
            slotId: "body",
            slotLabelPt: "Armadura",
            itemNamePt: "Peitoral Evasão / Escudo de Energia",
            itemNameEn: "Expert Waxed Jacket",
            baseTypeEn: "Waxed Jacket",
            rarity: "rare",
            priorityStatsPt: ["Alta Evasão + Escudo de Energia", "Vida Máxima", "Resistências Elementais"],
            explicitsPt: ["+Vida Máxima", "Evasão e Escudo de Energia aumentados", "Resistências Elementais"],
          },
        ],
        notesMarkdownPt:
          "### Por que é Tier S em HC?\nArmadilhas permitem causar dano sem ficar parado e sem sofrer dano refletido, enquanto a **Neurotoxina** reduz drasticamente a velocidade de ataque e movimento dos chefes.",
      },
    ],
  },
  {
    slug: "lolcohol-whirling-assault-martial-artist",
    titlePt: "Assalto Giratório (Spin-to-Win) — Monge Artista Marcial",
    titleEn: "[1.0] Whirling Assault Martial Artist — Lolcohol",
    summaryPt:
      "Build endgame frenética de bastão para o Monge Artista Marcial. Gira pelos mapas gerando pontos de combo instantâneos e converte tudo em Cargas de Poder para explodir telas com Trovão Cadente (Falling Thunder).",
    authorName: "Lolcohol",
    isVerified: true,
    patchCode: "1.0.1",
    classId: "monk",
    ascendancyId: "martial-artist",
    mainSkillPt: "Assalto Giratório",
    mainSkillEn: "Whirling Assault",
    buildType: "endgame",
    budgetTier: "medio",
    tierRank: "S",
    difficulty: "Moderada",
    tags: ["Endgame", "Mapping", "Crítico", "1 Botão", "Patch 1.0"],
    votesCount: 1710,
    updatedAt: "2026-12-23",
    sourceCredit: {
      creatorName: "Lolcohol",
      platform: "Mobalytics",
      sourceUrl: "https://mobalytics.gg/poe-2/builds",
      creatorUrl: "https://www.youtube.com/@Lolcohol",
      isTemporaryCurated: true,
    },
    variants: [
      {
        namePt: "Endgame T16 — Combo & Cargas de Poder",
        stageLabel: "Endgame T16",
        sortOrder: 0,
        spiritTotal: 120,
        ascendancyOrderPt: [
          "Fluxo de Combo (Combo Flow)",
          "Maestria do Bastão (Quarterstaff Mastery)",
          "Foco Interior (Inner Focus)",
          "Golpe Transcendente (Transcendent Strike)",
        ],
        skillSetups: [
          {
            id: "ma-main",
            rolePt: "Clear Giratório",
            activeGem: {
              namePt: "Assalto Giratório",
              nameEn: "Whirling Assault",
              attribute: "DEX",
              isSupport: false,
            },
            supports: [
              { namePt: "Tempo Marcial", nameEn: "Martial Tempo", attribute: "DEX", isSupport: true },
              { namePt: "Ataques Elementais", nameEn: "Primal Armament", attribute: "STR", isSupport: true },
              { namePt: "Área Ampliada", nameEn: "Magnified Effect", attribute: "INT", isSupport: true },
            ],
          },
          {
            id: "ma-burst",
            rolePt: "Explosão de Chefes",
            activeGem: {
              namePt: "Trovão Cadente",
              nameEn: "Falling Thunder",
              attribute: "DEX",
              isSupport: false,
            },
            supports: [
              { namePt: "Infusão de Raio", nameEn: "Lightning Infusion", attribute: "INT", isSupport: true },
            ],
          },
        ],
        gearSlots: [
          {
            slotId: "weapon",
            slotLabelPt: "Arma (Bastão)",
            itemNamePt: "Bastão Crítico de Alto DPS Físico/Raio",
            itemNameEn: "Expert Gothic Quarterstaff",
            baseTypeEn: "Gothic Quarterstaff",
            rarity: "rare",
            priorityStatsPt: ["Chance de Crítico local alta", "Dano Físico + Raio", "Velocidade de Ataque"],
            explicitsPt: ["% de Dano Físico aumentado", "+% Chance de Acerto Crítico", "Velocidade de Ataque"],
          },
        ],
        notesMarkdownPt:
          "Mantenha **Assalto Giratório** pressionado para varrer o mapa e libere **Trovão Cadente** com Cargas de Poder máximas em monstros raros e chefes.",
      },
    ],
  },
  {
    slug: "maxroll-shield-wall-smith-of-kitava",
    titlePt: "Muralha de Escudo (Shield Wall) — Guerreiro Ferreiro de Kitava",
    titleEn: "[1.0] Shield Wall Smith of Kitava — Maxroll",
    summaryPt:
      "Tanque inquebrável do Guerreiro Ferreiro de Kitava com resistências máximas fáceis de atingir via Forja Viva, detonando Muralhas de Escudo em área com altíssimo dano físico e segurança total para iniciantes e Hardcore.",
    authorName: "Maxroll Team",
    isVerified: true,
    patchCode: "1.0.1",
    classId: "warrior",
    ascendancyId: "smith-of-kitava",
    mainSkillPt: "Muralha de Escudo",
    mainSkillEn: "Shield Wall",
    buildType: "starter",
    budgetTier: "ssf-zero",
    tierRank: "A",
    difficulty: "Iniciante",
    tags: ["League Starter", "Hardcore", "SSF", "Tank", "Bossing"],
    votesCount: 1290,
    updatedAt: "2026-12-22",
    sourceCredit: {
      creatorName: "Maxroll Team",
      platform: "Maxroll",
      sourceUrl: "https://maxroll.gg/poe2/build-guides",
      creatorUrl: "https://maxroll.gg/poe2",
      isTemporaryCurated: true,
    },
    variants: [
      {
        namePt: "League Starter / HC — Resistências Forjadas",
        stageLabel: "League Starter / HC",
        sortOrder: 0,
        spiritTotal: 100,
        ascendancyOrderPt: [
          "Obra-Prima do Ferreiro (Smith's Masterwork)",
          "Forjado no Fogo (Forged in Flame)",
          "Têmpera de Kitava (Kitava's Tempering)",
          "Armadura Viva (Living Weapon)",
        ],
        skillSetups: [
          {
            id: "sok-main",
            rolePt: "Habilidade Principal",
            activeGem: {
              namePt: "Muralha de Escudo",
              nameEn: "Shield Wall",
              attribute: "STR",
              isSupport: false,
            },
            supports: [
              { namePt: "Brutalidade", nameEn: "Brutality", attribute: "STR", isSupport: true },
              { namePt: "Impacto Pesado", nameEn: "Heft", attribute: "STR", isSupport: true },
              { namePt: "Área Ampliada", nameEn: "Magnified Effect", attribute: "INT", isSupport: true },
            ],
          },
        ],
        gearSlots: [
          {
            slotId: "offhand",
            slotLabelPt: "Escudo",
            itemNamePt: "Escudo Torre de Armadura Máxima",
            itemNameEn: "Expert Stone Tower Shield",
            baseTypeEn: "Stone Tower Shield",
            rarity: "rare",
            priorityStatsPt: ["Armadura total acima de 1.500", "Chance de Bloqueio", "Vida Máxima"],
            explicitsPt: ["Armadura aumentada", "+Armadura plana", "+Vida Máxima"],
          },
        ],
        notesMarkdownPt:
          "O dano da **Muralha de Escudo** escala diretamente com a Armadura do seu Escudo — invista em um Tower Shield com a maior Armadura possível.",
      },
    ],
  },
];

async function run() {
  const [owner] = await sql`
    SELECT id, name, username
    FROM users
    WHERE lower(username) = 'cristian'
    ORDER BY created_at ASC
    LIMIT 1
  `;

  if (!owner) {
    console.error("Usuário @cristian não encontrado na tabela users.");
    process.exit(1);
  }
  console.log(`Vinculando curadoria ao usuário: ${owner.name} (@${owner.username}, ${owner.id})`);

  // 1. Atualiza as 10 builds já existentes com author_id = owner.id e sourceCredit nas variantes
  for (const [slug, credit] of Object.entries(EXISTING_CREDITS_BY_SLUG)) {
    const [existing] = await sql`
      SELECT id, slug, title_pt, class_id, ascendancy_id, author_name, summary_pt
      FROM builds
      WHERE slug = ${slug}
      LIMIT 1
    `;
    if (!existing) continue;

    await sql`
      UPDATE builds
      SET author_id = ${owner.id},
          author_name = ${credit.creatorName}
      WHERE id = ${existing.id}
    `;

    const variants = await sql`
      SELECT id, passive_tree_data
      FROM build_variants
      WHERE build_id = ${existing.id}
      ORDER BY sort_order ASC
    `;

    if (variants[0]) {
      const currentTree =
        variants[0].passive_tree_data &&
        typeof variants[0].passive_tree_data === "object"
          ? variants[0].passive_tree_data
          : {};
      const nextTree = {
        ...currentTree,
        sourceCredit: credit,
      };
      await sql`
        UPDATE build_variants
        SET passive_tree_data = ${sql.json(nextTree)}
        WHERE id = ${variants[0].id}
      `;
    }
  }

  // 2. Upsert das 8 novas builds reais
  for (const b of NEW_CURATED_BUILDS) {
    const [upserted] = await sql`
      INSERT INTO builds (
        slug, title_pt, title_en, summary_pt, author_id, author_name,
        is_verified, patch_code, class_id, ascendancy_id,
        main_skill_pt, main_skill_en, build_type, budget_tier,
        tier_rank, difficulty, tags, votes_count, status, updated_at
      )
      VALUES (
        ${b.slug}, ${b.titlePt}, ${b.titleEn}, ${b.summaryPt}, ${owner.id}, ${b.authorName},
        ${b.isVerified}, ${b.patchCode}, ${b.classId}, ${b.ascendancyId},
        ${b.mainSkillPt}, ${b.mainSkillEn}, ${b.buildType}, ${b.budgetTier},
        ${b.tierRank}, ${b.difficulty}, ${b.tags}, ${b.votesCount}, 'published', ${new Date(b.updatedAt)}
      )
      ON CONFLICT (slug) DO UPDATE SET
        title_pt = EXCLUDED.title_pt,
        title_en = EXCLUDED.title_en,
        summary_pt = EXCLUDED.summary_pt,
        author_id = EXCLUDED.author_id,
        author_name = EXCLUDED.author_name,
        is_verified = EXCLUDED.is_verified,
        patch_code = EXCLUDED.patch_code,
        class_id = EXCLUDED.class_id,
        ascendancy_id = EXCLUDED.ascendancy_id,
        main_skill_pt = EXCLUDED.main_skill_pt,
        main_skill_en = EXCLUDED.main_skill_en,
        build_type = EXCLUDED.build_type,
        budget_tier = EXCLUDED.budget_tier,
        tier_rank = EXCLUDED.tier_rank,
        difficulty = EXCLUDED.difficulty,
        tags = EXCLUDED.tags,
        votes_count = EXCLUDED.votes_count,
        status = 'published',
        updated_at = EXCLUDED.updated_at
      RETURNING id, slug
    `;

    await sql`DELETE FROM build_variants WHERE build_id = ${upserted.id}`;

    for (const v of b.variants) {
      const passiveTreeData = {
        allocatedNodeIds: [],
        weaponSet2NodeIds: [],
        ascendancyOrderPt: v.ascendancyOrderPt,
        spiritTotal: v.spiritTotal,
        ...(v.sortOrder === 0 ? { sourceCredit: b.sourceCredit } : {}),
      };
      await sql`
        INSERT INTO build_variants (
          build_id, name_pt, stage_label, sort_order,
          skill_setups, gear_slots, passive_tree_data, notes_markdown_pt
        )
        VALUES (
          ${upserted.id}, ${v.namePt}, ${v.stageLabel}, ${v.sortOrder},
          ${sql.json(v.skillSetups)}, ${sql.json(v.gearSlots)},
          ${sql.json(passiveTreeData)}, ${v.notesMarkdownPt}
        )
      `;
    }
  }

  // 3. Vincula TODAS as builds publicadas de author_id = owner.id em user_saved_builds
  // (para gerenciamento e remoção futura com 1 clique no /perfil)
  const ownerBuilds = await sql`
    SELECT b.id, b.slug, b.title_pt, b.summary_pt, b.author_name, b.class_id, b.ascendancy_id, b.updated_at,
           (
             SELECT bv.passive_tree_data
             FROM build_variants bv
             WHERE bv.build_id = b.id
             ORDER BY bv.sort_order ASC
             LIMIT 1
           ) AS first_tree
    FROM builds b
    WHERE b.author_id = ${owner.id} AND b.status = 'published'
    ORDER BY b.votes_count DESC
  `;

  const existingSaved = await sql`
    SELECT id, raw_build_json
    FROM user_saved_builds
    WHERE user_id = ${owner.id}
  `;

  const savedByPublishedId = new Map();
  const savedByPublishedSlug = new Map();
  for (const s of existingSaved) {
    const raw = s.raw_build_json && typeof s.raw_build_json === "object" ? s.raw_build_json : {};
    if (raw.publishedBuildId) savedByPublishedId.set(raw.publishedBuildId, s.id);
    if (raw.publishedSlug) savedByPublishedSlug.set(raw.publishedSlug, s.id);
  }

  let linkedCount = 0;
  for (const b of ownerBuilds) {
    const tree = b.first_tree && typeof b.first_tree === "object" ? b.first_tree : {};
    const credit = tree.sourceCredit ?? {
      creatorName: b.author_name,
      platform: "Comunidade",
      isTemporaryCurated: true,
    };
    const allocated = Array.isArray(tree.allocatedNodeIds) ? tree.allocatedNodeIds : [];
    const fileName = `${b.slug}.build`;
    const rawBuildJson = {
      name: b.title_pt,
      author: b.author_name,
      description: b.summary_pt,
      passives: allocated,
      skills: [],
      inventory_slots: [],
      publishedBuildId: b.id,
      publishedSlug: b.slug,
      sourceCredit: credit,
    };

    const existingId =
      savedByPublishedId.get(b.id) ?? savedByPublishedSlug.get(b.slug);

    if (existingId) {
      await sql`
        UPDATE user_saved_builds
        SET name = ${b.title_pt},
            file_name = ${fileName},
            class_id = ${b.class_id},
            ascendancy_id = ${b.ascendancy_id},
            raw_build_json = ${sql.json(rawBuildJson)},
            updated_at = ${b.updated_at}
        WHERE id = ${existingId}
      `;
    } else {
      await sql`
        INSERT INTO user_saved_builds (
          user_id, name, file_name, class_id, ascendancy_id,
          allocated_node_ids, attribute_choices, rim_bonuses,
          raw_build_json, source, updated_at
        )
        VALUES (
          ${owner.id}, ${b.title_pt}, ${fileName}, ${b.class_id}, ${b.ascendancy_id},
          ${sql.json(allocated)}, ${sql.json({})}, ${sql.json([])},
          ${sql.json(rawBuildJson)}, 'imported', ${b.updated_at}
        )
      `;
    }
    linkedCount++;
  }

  const classSummary = await sql`
    SELECT class_id, count(*)::int AS total
    FROM builds
    WHERE status = 'published'
    GROUP BY class_id
    ORDER BY class_id
  `;

  console.log(`Concluído! Total de builds vinculadas a @${owner.username}: ${linkedCount}`);
  console.log("Cobertura por classe:", classSummary);
  await sql.end();
}

run().catch((err) => {
  console.error("Erro no seed de curadoria:", err);
  process.exit(1);
});
