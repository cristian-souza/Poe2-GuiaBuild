export interface ClassAvatarOption {
  id: string;
  labelPt: string;
  labelEn: string;
  src: string;
  accentColor: string;
}

export interface AscendancyAvatarOption {
  id: string;
  classId: string;
  classLabelPt: string;
  labelPt: string;
  labelEn: string;
  src: string;
}

export const CLASS_AVATAR_OPTIONS: readonly ClassAvatarOption[] = [
  {
    id: "warrior",
    labelPt: "Guerreiro",
    labelEn: "Warrior",
    src: "/avatars/classes/warrior.webp",
    accentColor: "#F97316",
  },
  {
    id: "witch",
    labelPt: "Bruxa",
    labelEn: "Witch",
    src: "/avatars/classes/witch.webp",
    accentColor: "#A855F7",
  },
  {
    id: "sorceress",
    labelPt: "Feiticeira",
    labelEn: "Sorceress",
    src: "/avatars/classes/sorceress.webp",
    accentColor: "#60A5FA",
  },
  {
    id: "ranger",
    labelPt: "Patrulheira",
    labelEn: "Ranger",
    src: "/avatars/classes/ranger.webp",
    accentColor: "#4ADE80",
  },
  {
    id: "huntress",
    labelPt: "Caçadora",
    labelEn: "Huntress",
    src: "/avatars/classes/huntress.webp",
    accentColor: "#10B981",
  },
  {
    id: "mercenary",
    labelPt: "Mercenário",
    labelEn: "Mercenary",
    src: "/avatars/classes/mercenary.webp",
    accentColor: "#FACC15",
  },
  {
    id: "monk",
    labelPt: "Monge",
    labelEn: "Monk",
    src: "/avatars/classes/monk.webp",
    accentColor: "#38BDF8",
  },
  {
    id: "druid",
    labelPt: "Druida",
    labelEn: "Druid",
    src: "/avatars/classes/druid.webp",
    accentColor: "#84CC16",
  },
  {
    id: "duelist",
    labelPt: "Duelista",
    labelEn: "Duelist",
    src: "/avatars/classes/duelist.webp",
    accentColor: "#FB7185",
  },
  {
    id: "shadow",
    labelPt: "Sombra",
    labelEn: "Shadow",
    src: "/avatars/classes/shadow.webp",
    accentColor: "#C084FC",
  },
] as const;

export const ASCENDANCY_AVATAR_OPTIONS: readonly AscendancyAvatarOption[] = [
  // Guerreiro
  {
    id: "titan",
    classId: "warrior",
    classLabelPt: "Guerreiro",
    labelPt: "Titã",
    labelEn: "Titan",
    src: "/avatars/ascendancies/titan.webp",
  },
  {
    id: "warbringer",
    classId: "warrior",
    classLabelPt: "Guerreiro",
    labelPt: "Arauto da Guerra",
    labelEn: "Warbringer",
    src: "/avatars/ascendancies/warbringer.webp",
  },
  {
    id: "smith-of-kitava",
    classId: "warrior",
    classLabelPt: "Guerreiro",
    labelPt: "Ferreiro de Kitava",
    labelEn: "Smith of Kitava",
    src: "/avatars/ascendancies/smith-of-kitava.webp",
  },
  // Bruxa
  {
    id: "infernalist",
    classId: "witch",
    classLabelPt: "Bruxa",
    labelPt: "Infernalista",
    labelEn: "Infernalist",
    src: "/avatars/ascendancies/infernalist.webp",
  },
  {
    id: "blood-mage",
    classId: "witch",
    classLabelPt: "Bruxa",
    labelPt: "Maga de Sangue",
    labelEn: "Blood Mage",
    src: "/avatars/ascendancies/blood-mage.webp",
  },
  {
    id: "lich",
    classId: "witch",
    classLabelPt: "Bruxa",
    labelPt: "Lich",
    labelEn: "Lich",
    src: "/avatars/ascendancies/lich.webp",
  },
  {
    id: "abyssal-lich",
    classId: "witch",
    classLabelPt: "Bruxa",
    labelPt: "Lich Abissal",
    labelEn: "Abyssal Lich",
    src: "/avatars/ascendancies/abyssal-lich.webp",
  },
  // Feiticeira
  {
    id: "stormweaver",
    classId: "sorceress",
    classLabelPt: "Feiticeira",
    labelPt: "Tecelã da Tempestade",
    labelEn: "Stormweaver",
    src: "/avatars/ascendancies/stormweaver.webp",
  },
  {
    id: "chronomancer",
    classId: "sorceress",
    classLabelPt: "Feiticeira",
    labelPt: "Cronomante",
    labelEn: "Chronomancer",
    src: "/avatars/ascendancies/chronomancer.webp",
  },
  {
    id: "disciple-of-varashta",
    classId: "sorceress",
    classLabelPt: "Feiticeira",
    labelPt: "Discípula de Varashta",
    labelEn: "Disciple of Varashta",
    src: "/avatars/ascendancies/disciple-of-varashta.webp",
  },
  // Patrulheira
  {
    id: "deadeye",
    classId: "ranger",
    classLabelPt: "Patrulheira",
    labelPt: "Olho Certeiro",
    labelEn: "Deadeye",
    src: "/avatars/ascendancies/deadeye.webp",
  },
  {
    id: "pathfinder",
    classId: "ranger",
    classLabelPt: "Patrulheira",
    labelPt: "Desbravadora",
    labelEn: "Pathfinder",
    src: "/avatars/ascendancies/pathfinder.webp",
  },
  // Caçadora
  {
    id: "amazon",
    classId: "huntress",
    classLabelPt: "Caçadora",
    labelPt: "Amazona",
    labelEn: "Amazon",
    src: "/avatars/ascendancies/amazon.webp",
  },
  {
    id: "ritualist",
    classId: "huntress",
    classLabelPt: "Caçadora",
    labelPt: "Ritualista",
    labelEn: "Ritualist",
    src: "/avatars/ascendancies/ritualist.webp",
  },
  {
    id: "spirit-walker",
    classId: "huntress",
    classLabelPt: "Caçadora",
    labelPt: "Andarilha Espiritual",
    labelEn: "Spirit Walker",
    src: "/avatars/ascendancies/spirit-walker.webp",
  },
  // Mercenário
  {
    id: "witchhunter",
    classId: "mercenary",
    classLabelPt: "Mercenário",
    labelPt: "Caçador de Bruxas",
    labelEn: "Witchhunter",
    src: "/avatars/ascendancies/witchhunter.webp",
  },
  {
    id: "gemling-legionnaire",
    classId: "mercenary",
    classLabelPt: "Mercenário",
    labelPt: "Legionário de Gemas",
    labelEn: "Gemling Legionnaire",
    src: "/avatars/ascendancies/gemling-legionnaire.webp",
  },
  {
    id: "tactician",
    classId: "mercenary",
    classLabelPt: "Mercenário",
    labelPt: "Estrategista",
    labelEn: "Tactician",
    src: "/avatars/ascendancies/tactician.webp",
  },
  // Monge
  {
    id: "invoker",
    classId: "monk",
    classLabelPt: "Monge",
    labelPt: "Invocador",
    labelEn: "Invoker",
    src: "/avatars/ascendancies/invoker.webp",
  },
  {
    id: "acolyte-of-chayula",
    classId: "monk",
    classLabelPt: "Monge",
    labelPt: "Acólito de Chayula",
    labelEn: "Acolyte of Chayula",
    src: "/avatars/ascendancies/acolyte-of-chayula.webp",
  },
  {
    id: "martial-artist",
    classId: "monk",
    classLabelPt: "Monge",
    labelPt: "Artista Marcial",
    labelEn: "Martial Artist",
    src: "/avatars/ascendancies/martial-artist.webp",
  },
  // Druida
  {
    id: "oracle",
    classId: "druid",
    classLabelPt: "Druida",
    labelPt: "Oráculo",
    labelEn: "Oracle",
    src: "/avatars/ascendancies/oracle.webp",
  },
  {
    id: "shaman",
    classId: "druid",
    classLabelPt: "Druida",
    labelPt: "Xamã",
    labelEn: "Shaman",
    src: "/avatars/ascendancies/shaman.webp",
  },
  // Duelista
  {
    id: "master-at-arms",
    classId: "duelist",
    classLabelPt: "Duelista",
    labelPt: "Mestre das Armas",
    labelEn: "Master at Arms",
    src: "/avatars/ascendancies/master-at-arms.webp",
  },
  {
    id: "knight",
    classId: "duelist",
    classLabelPt: "Duelista",
    labelPt: "Cavaleiro",
    labelEn: "Knight",
    src: "/avatars/ascendancies/knight.webp",
  },
  // Sombra
  {
    id: "assassin",
    classId: "shadow",
    classLabelPt: "Sombra",
    labelPt: "Assassino",
    labelEn: "Assassin",
    src: "/avatars/ascendancies/assassin.webp",
  },
  {
    id: "infiltrator",
    classId: "shadow",
    classLabelPt: "Sombra",
    labelPt: "Infiltrador",
    labelEn: "Infiltrator",
    src: "/avatars/ascendancies/infiltrator.webp",
  },
] as const;

export const ALLOWED_PRESET_AVATAR_SRCS = new Set([
  ...CLASS_AVATAR_OPTIONS.map((a) => a.src),
  ...ASCENDANCY_AVATAR_OPTIONS.map((a) => a.src),
]);

export const DATA_IMAGE_REGEX =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

export const MAX_AVATAR_DATA_URL_LENGTH = 350_000;

export function isValidProfileImageValue(value: string): boolean {
  if (ALLOWED_PRESET_AVATAR_SRCS.has(value)) return true;
  if (
    value.length <= MAX_AVATAR_DATA_URL_LENGTH &&
    DATA_IMAGE_REGEX.test(value)
  ) {
    return true;
  }
  return false;
}
