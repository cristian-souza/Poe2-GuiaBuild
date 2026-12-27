/**
 * 19 Bônus Permanentes de Campanha (Atos 1–6 / Dádivas) posicionados ao redor
 * do aro central oficial da árvore passiva do Path of Exile 2 (Patch 1.0).
 * Ícones oficiais salvos localmente em public/data/tree-assets/bonus/.
 */

export interface CentralRimBonusNode {
  id: string;
  actLabelPt: string;
  namePt: string;
  nameEn: string;
  iconFile: string;
  angleDeg: number;
  statsPt: string[];
  statsEn: string[];
}

export const CENTRAL_RIM_RADIUS = 1585;

export const CENTRAL_RIM_BONUSES: CentralRimBonusNode[] = [
  // Ato 1 (arco superior direito)
  {
    id: "rim-34570",
    actLabelPt: "Bônus de Campanha • Ato 1",
    namePt: "Cabeça do Lobo Invernal",
    nameEn: "Head of the Winter Wolf",
    iconFile: "A1WolfHead.webp",
    angleDeg: -74,
    statsPt: ["+10% de Resistência a Gelo"],
    statsEn: ["+10% to Cold Resistance"],
  },
  {
    id: "rim-46213",
    actLabelPt: "Bônus de Campanha • Ato 1",
    namePt: "Crânio Flor-de-Gema",
    nameEn: "Gembloom Skull",
    iconFile: "A1Skull.webp",
    angleDeg: -60,
    statsPt: ["+30 de Espírito"],
    statsEn: ["+30 to Spirit"],
  },
  {
    id: "rim-17386",
    actLabelPt: "Bônus de Campanha • Ato 1",
    namePt: "Essência de Candlemass",
    nameEn: "Candlemass' Essence",
    iconFile: "A1Candlemass.webp",
    angleDeg: -46,
    statsPt: ["+20 de Vida Máxima"],
    statsEn: ["+20 to maximum Life"],
  },

  // Ato 2 (arco direito)
  {
    id: "rim-22820",
    actLabelPt: "Bônus de Campanha • Ato 2",
    namePt: "Relíquias do Clã",
    nameEn: "Clan Relics",
    iconFile: "A2Altar.webp",
    angleDeg: -10,
    statsPt: [
      "Escolha permanente do Altar: +30% de aumento nas Cargas de Frasco ganhas ou +15% de Regeneração de Mana",
    ],
    statsEn: ["Permanent Altar Choice: Flask Charges Gained or Mana Regeneration"],
  },
  {
    id: "rim-49308",
    actLabelPt: "Bônus de Campanha • Ato 2",
    namePt: "Irmãs de Garukhan",
    nameEn: "Sisters of Garukhan",
    iconFile: "A2Shrine.webp",
    angleDeg: 10,
    statsPt: ["+10% de Resistência a Raio"],
    statsEn: ["+10% to Lightning Resistance"],
  },

  // Ato 3 (arco inferior direito)
  {
    id: "rim-52660",
    actLabelPt: "Bônus de Campanha • Ato 3",
    namePt: "Poção de Veneno",
    nameEn: "Venom Draught",
    iconFile: "A3Potion.webp",
    angleDeg: 46,
    statsPt: [
      "Escolha permanente: +25% Limiar de Atordoamento, +30% Limiar de Aflições Elementais ou +25% Taxa de Regeneração de Mana",
    ],
    statsEn: [
      "Permanent Choice: 25% Stun Threshold, 30% Elemental Ailment Threshold, or 25% Mana Regeneration Rate",
    ],
  },
  {
    id: "rim-49123",
    actLabelPt: "Bônus de Campanha • Ato 3",
    namePt: "Núcleo da Chama",
    nameEn: "The Flame Core",
    iconFile: "A3FlameCore.webp",
    angleDeg: 60,
    statsPt: ["+10% de Resistência a Fogo"],
    statsEn: ["+10% to Fire Resistance"],
  },
  {
    id: "rim-14354",
    actLabelPt: "Bônus de Campanha • Ato 3",
    namePt: "Crânio Podre-de-Gema",
    nameEn: "Gemrot Skull",
    iconFile: "A3Skull.webp",
    angleDeg: 74,
    statsPt: ["+30 de Espírito"],
    statsEn: ["+30 to Spirit"],
  },

  // Ato 4 (arco inferior esquerdo — 6 ícones)
  {
    id: "rim-64768",
    actLabelPt: "Bônus de Campanha • Ato 4",
    namePt: "Deusa da Justiça",
    nameEn: "Goddess of Justice",
    iconFile: "A4Goddess.webp",
    angleDeg: 101,
    statsPt: ["Escolha permanente do Ato 4 (Defesa ou Dano)"],
    statsEn: ["Permanent Act 4 Choice"],
  },
  {
    id: "rim-61963",
    actLabelPt: "Bônus de Campanha • Ato 4",
    namePt: "Lição Karui",
    nameEn: "Karui Lesson",
    iconFile: "A4SharkFin.webp",
    angleDeg: 109,
    statsPt: ["Escolha permanente Karui (Atributos ou Velocidade)"],
    statsEn: ["Permanent Karui Choice"],
  },
  {
    id: "rim-9654",
    actLabelPt: "Bônus de Campanha • Ato 4",
    namePt: "Olho de Hinekora",
    nameEn: "Eye of Hinekora",
    iconFile: "A4Hinekora.webp",
    angleDeg: 117,
    statsPt: ["5% de aumento na Mana Máxima"],
    statsEn: ["5% increased maximum Mana"],
  },
  {
    id: "rim-61559",
    actLabelPt: "Bônus de Campanha • Ato 4",
    namePt: "Tatuagem de Tasalio",
    nameEn: "Tattoo of Tasalio",
    iconFile: "A4TattooInt.webp",
    angleDeg: 125,
    statsPt: ["Escolha permanente: +5 de Inteligência ou +5% de Resistência a Gelo"],
    statsEn: ["Permanent Choice: +5 Intelligence or +5% Cold Resistance"],
  },
  {
    id: "rim-30762",
    actLabelPt: "Bônus de Campanha • Ato 4",
    namePt: "Tatuagem de Tawhoa",
    nameEn: "Tattoo of Tawhoa",
    iconFile: "A4TattooDex.webp",
    angleDeg: 133,
    statsPt: ["Escolha permanente: +5 de Destreza ou +5% de Resistência a Raio"],
    statsEn: ["Permanent Choice: +5 Dexterity or +5% Lightning Resistance"],
  },
  {
    id: "rim-7855",
    actLabelPt: "Bônus de Campanha • Ato 4",
    namePt: "Tatuagem de Ngamahu",
    nameEn: "Tattoo of Ngamahu",
    iconFile: "A4TattooStr.webp",
    angleDeg: 141,
    statsPt: ["Escolha permanente: +5 de Força ou +5% de Resistência a Fogo"],
    statsEn: ["Permanent Choice: +5 Strength or +5% Fire Resistance"],
  },

  // Ato 5 (arco esquerdo)
  {
    id: "rim-48343",
    actLabelPt: "Bônus de Campanha • Ato 5",
    namePt: "Frasco Misterioso",
    nameEn: "Mysterious Vial",
    iconFile: "A5Vial.webp",
    angleDeg: 170,
    statsPt: ["5% de aumento na Vida Máxima"],
    statsEn: ["5% increased maximum Life"],
  },
  {
    id: "rim-55625",
    actLabelPt: "Bônus de Campanha • Ato 5",
    namePt: "Crânio Crosta-de-Gema",
    nameEn: "Gemcrust Skull",
    iconFile: "A5Skull.webp",
    angleDeg: -170,
    statsPt: ["+40 de Espírito"],
    statsEn: ["+40 to Spirit"],
  },

  // Ato 6 / Dádivas (arco superior esquerdo — 3 emblemas)
  {
    id: "rim-57906",
    actLabelPt: "Dádiva Permanente • Ato 6",
    namePt: "Dádiva de Medved",
    nameEn: "Medved's Boon",
    iconFile: "Unknown.webp",
    angleDeg: -134,
    statsPt: ["5% de aumento na Vida Máxima", "5% de aumento na Mana Máxima"],
    statsEn: ["5% increased maximum Life", "5% increased maximum Mana"],
  },
  {
    id: "rim-44745",
    actLabelPt: "Dádiva Permanente • Ato 6",
    namePt: "Dádiva de Vorana",
    nameEn: "Vorana's Boon",
    iconFile: "Unknown.webp",
    angleDeg: -120,
    statsPt: ["+5% para todas as Resistências Elementais"],
    statsEn: ["+5% to all Elemental Resistances"],
  },
  {
    id: "rim-7753",
    actLabelPt: "Dádiva Permanente • Ato 6",
    namePt: "Dádiva de Uhtred",
    nameEn: "Uhtred's Boon",
    iconFile: "Unknown.webp",
    angleDeg: -106,
    statsPt: ["+10 de Espírito"],
    statsEn: ["+10 to Spirit"],
  },
];
