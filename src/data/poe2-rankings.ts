export interface LadderPlayerEntry {
  rank: number;
  accountName: string;
  characterName: string;
  classId: string;
  ascendancyId: string;
  ascendancyPt: string;
  ascendancyEn: string;
  level: number;
  league: "softcore" | "hardcore";
  badgePt?: string;
  relatedBuildSlug?: string;
}

export interface AscendancyMetaEntry {
  rank: number;
  classId: string;
  ascendancyId: string;
  ascendancyPt: string;
  ascendancyEn: string;
  tier: "S" | "A" | "B";
  top1000SharePct: number;
  highlightPt: string;
  signatureSkillsPt: string;
}

export const LADDER_SNAPSHOT_DATE = "2026-12-23";
export const LADDER_LEAGUE_NAME = "Conquerors of Wraeclast (1.0.1)";

export const SOFTCORE_LADDER_PLAYERS: readonly LadderPlayerEntry[] = [
  {
    rank: 1,
    accountName: "heygyus#0416",
    characterName: "ResurrectEndlessFlame",
    classId: "monk",
    ascendancyId: "acolyte-of-chayula",
    ascendancyPt: "Acólito de Chayula",
    ascendancyEn: "Acolyte of Chayula",
    level: 100,
    league: "softcore",
    badgePt: "1º Nv. 100 • Mártir do Primeiro Édito",
  },
  {
    rank: 2,
    accountName: "dota2enjoyer#1809",
    characterName: "KingPinUwU_Youtube",
    classId: "shadow",
    ascendancyId: "infiltrator",
    ascendancyPt: "Infiltrador",
    ascendancyEn: "Infiltrator",
    level: 100,
    league: "softcore",
    relatedBuildSlug: "goratha-shrapnel-dart-trap-infiltrator",
  },
  {
    rank: 3,
    accountName: "TheWizardOfOsu#4980",
    characterName: "TheWizardxSeadubs",
    classId: "warrior",
    ascendancyId: "smith-of-kitava",
    ascendancyPt: "Ferreiro de Kitava",
    ascendancyEn: "Smith of Kitava",
    level: 100,
    league: "softcore",
    relatedBuildSlug: "maxroll-shield-wall-smith-of-kitava",
  },
  {
    rank: 4,
    accountName: "XiaoGe#1377",
    characterName: "TwXiaoJi_YT",
    classId: "druid",
    ascendancyId: "shaman",
    ascendancyPt: "Xamã",
    ascendancyEn: "Shaman",
    level: 100,
    league: "softcore",
    relatedBuildSlug: "druida-xama-forma-urso-furia-elemental",
  },
  {
    rank: 5,
    accountName: "AWkyle#6837",
    characterName: "AWkyle_D",
    classId: "duelist",
    ascendancyId: "knight",
    ascendancyPt: "Cavaleiro",
    ascendancyEn: "Knight",
    level: 100,
    league: "softcore",
  },
  {
    rank: 6,
    accountName: "perceptionofreality#7468",
    characterName: "BABYROSHAN_COM",
    classId: "druid",
    ascendancyId: "oracle",
    ascendancyPt: "Oráculo",
    ascendancyEn: "Oracle",
    level: 100,
    league: "softcore",
    relatedBuildSlug: "plant-oracle-druid-leveling-endgame",
  },
  {
    rank: 7,
    accountName: "Olsen1#5361",
    characterName: "LetsGetDoryaniTonight",
    classId: "sorceress",
    ascendancyId: "stormweaver",
    ascendancyPt: "Tecelã da Tempestade",
    ascendancyEn: "Stormweaver",
    level: 100,
    league: "softcore",
    relatedBuildSlug: "stormweaver-spark-archmage",
  },
  {
    rank: 8,
    accountName: "dunk15us#2295",
    characterName: "Lippe_CoW",
    classId: "witch",
    ascendancyId: "infernalist",
    ascendancyPt: "Infernalista",
    ascendancyEn: "Infernalist",
    level: 100,
    league: "softcore",
    relatedBuildSlug: "dreno-essencia-contagio-infernalista-starter",
  },
  {
    rank: 9,
    accountName: "chuckzjj#2689",
    characterName: "嘉哥的三角是只小阿比",
    classId: "witch",
    ascendancyId: "lich",
    ascendancyPt: "Lich",
    ascendancyEn: "Lich",
    level: 100,
    league: "softcore",
  },
  {
    rank: 10,
    accountName: "BansheesVeil#4479",
    characterName: "sotsunakuCoW",
    classId: "duelist",
    ascendancyId: "master-at-arms",
    ascendancyPt: "Mestre das Armas",
    ascendancyEn: "Master at Arms",
    level: 100,
    league: "softcore",
    relatedBuildSlug: "ciclone-mestre-das-armas-duelista-starter",
  },
];

export const HARDCORE_LADDER_PLAYERS: readonly LadderPlayerEntry[] = [
  {
    rank: 1,
    accountName: "Zeref-TR#9091",
    characterName: "ZEREFFFFFFFFFF",
    classId: "huntress",
    ascendancyId: "ritualist",
    ascendancyPt: "Ritualista",
    ascendancyEn: "Ritualist",
    level: 100,
    league: "hardcore",
    badgePt: "1º HC Nv. 100 • Mártir do Primeiro Édito",
  },
  {
    rank: 2,
    accountName: "HappyMathew#3096",
    characterName: "MalarzCurseNaWschod",
    classId: "witch",
    ascendancyId: "lich",
    ascendancyPt: "Lich",
    ascendancyEn: "Lich",
    level: 100,
    league: "hardcore",
  },
  {
    rank: 3,
    accountName: "Kaizoku#1947",
    characterName: "Kai_Conq",
    classId: "warrior",
    ascendancyId: "smith-of-kitava",
    ascendancyPt: "Ferreiro de Kitava",
    ascendancyEn: "Smith of Kitava",
    level: 100,
    league: "hardcore",
    relatedBuildSlug: "maxroll-shield-wall-smith-of-kitava",
  },
  {
    rank: 4,
    accountName: "Twitch_HOJIN#0473",
    characterName: "롤전프로호진",
    classId: "monk",
    ascendancyId: "invoker",
    ascendancyPt: "Invocador",
    ascendancyEn: "Invoker",
    level: 100,
    league: "hardcore",
    relatedBuildSlug: "monk-invoker-tempest-flurry",
  },
];

export const ASCENDANCY_META_TOP1000: readonly AscendancyMetaEntry[] = [
  {
    rank: 1,
    classId: "huntress",
    ascendancyId: "ritualist",
    ascendancyPt: "Ritualista",
    ascendancyEn: "Ritualist",
    tier: "S",
    top1000SharePct: 19.2,
    highlightPt: "Líder absoluta em experiência no Top 1.000 graças ao anel extra e escalonamento seguro.",
    signatureSkillsPt: "Rake • Spearfield • Lança Relâmpago",
  },
  {
    rank: 2,
    classId: "mercenary",
    ascendancyId: "tactician",
    ascendancyPt: "Estrategista",
    ascendancyEn: "Tactician",
    tier: "S",
    top1000SharePct: 14.5,
    highlightPt: "Forte presença no Top 100 com controle de campo (Pin), granadas e buffs defensivos.",
    signatureSkillsPt: "Granada Explosiva • Glacial Lance • Bandeiras",
  },
  {
    rank: 3,
    classId: "monk",
    ascendancyId: "acolyte-of-chayula",
    ascendancyPt: "Acólito de Chayula",
    ascendancyEn: "Acolyte of Chayula",
    tier: "S",
    top1000SharePct: 12.1,
    highlightPt: "Venceu a corrida do 1º Nv. 100 Softcore com escalonamento híbrido de Caos e alta consistência.",
    signatureSkillsPt: "Dano Físico → Caos • Escudo de Energia",
  },
  {
    rank: 4,
    classId: "shadow",
    ascendancyId: "infiltrator",
    ascendancyPt: "Infiltrador",
    ascendancyEn: "Infiltrator",
    tier: "S",
    top1000SharePct: 11.4,
    highlightPt: "Dominante tanto em Softcore quanto em Hardcore com Armadilhas de Neurotoxina e Adagas.",
    signatureSkillsPt: "Shrapnel Trap • Blade of Night • Gas Arrow",
  },
  {
    rank: 5,
    classId: "duelist",
    ascendancyId: "master-at-arms",
    ascendancyPt: "Mestre das Armas",
    ascendancyEn: "Master at Arms",
    tier: "S",
    top1000SharePct: 10.2,
    highlightPt: "Ascendência mais popular no volume geral de personagens 1.0 pela versatilidade melee.",
    signatureSkillsPt: "Ciclone • Eviscerate • Corte Carregado",
  },
  {
    rank: 6,
    classId: "witch",
    ascendancyId: "infernalist",
    ascendancyPt: "Infernalista",
    ascendancyEn: "Infernalist",
    tier: "A",
    top1000SharePct: 8.1,
    highlightPt: "Escolha principal para conjuradores e invocadores com ótimo sustain e dano contínuo.",
    signatureSkillsPt: "Dreno de Essência • Cometa • Lacaios",
  },
  {
    rank: 7,
    classId: "ranger",
    ascendancyId: "deadeye",
    ascendancyPt: "Olho Certeiro",
    ascendancyEn: "Deadeye",
    tier: "A",
    top1000SharePct: 7.3,
    highlightPt: "Rei da velocidade de clear em mapas abertos com projéteis extras e Vento Favorável.",
    signatureSkillsPt: "Flecha Relâmpago • Ice Shot • Bastão Relâmpago",
  },
  {
    rank: 8,
    classId: "warrior",
    ascendancyId: "smith-of-kitava",
    ascendancyPt: "Ferreiro de Kitava",
    ascendancyEn: "Smith of Kitava",
    tier: "A",
    top1000SharePct: 6.4,
    highlightPt: "Destaque no Top 3 tanto em Softcore quanto Hardcore pelas resistências forjadas.",
    signatureSkillsPt: "Muralha de Escudo • Slams • Armadura Máxima",
  },
];
