/**
 * Mapeamento de imagens oficiais de Path of Exile 2 (CDN PoE2DB / GGG)
 * com 2.000+ ícones individuais oficiais (Únicos, Gemas, Suportes, Runas,
 * Núcleos d'Alma, Charms, Frascos e Bases) + cadeia de fallback garantida.
 */

const CDN = "https://cdn.poe2db.tw/image";

let officialIconMap: Record<string, string> = {};
let officialIconMapLoaded = false;
let officialIconMapPromise: Promise<void> | null = null;
const iconMapListeners = new Set<() => void>();

export function isOfficialIconMapLoaded(): boolean {
  return officialIconMapLoaded;
}

export function subscribeOfficialIconMap(listener: () => void): () => void {
  iconMapListeners.add(listener);
  return () => {
    iconMapListeners.delete(listener);
  };
}

export function ensureOfficialIconMapLoaded(): void {
  if (officialIconMapLoaded || officialIconMapPromise) return;
  if (typeof window === "undefined") return;

  officialIconMapPromise = fetch("/data/poe2-icon-map.json", {
    cache: "force-cache",
  })
    .then((res) => (res.ok ? (res.json() as Promise<Record<string, string>>) : null))
    .then((data) => {
      if (data && typeof data === "object") {
        officialIconMap = data;
        officialIconMapLoaded = true;
        iconMapListeners.forEach((fn) => fn());
      }
    })
    .catch(() => {
      // Fallback garantido via KNOWN_UNIQUE_ICONS e SLOT_FALLBACK_ICONS
    })
    .finally(() => {
      officialIconMapPromise = null;
    });
}

function resolveOfficialIcon(name?: string): string | null {
  if (!name) return null;
  const key = name.trim().toLowerCase();
  const rel =
    officialIconMap[key] ??
    officialIconMap[key.replace(/['’]/g, "")] ??
    officialIconMap[key.replace(/[^a-z0-9]/g, "")];
  if (!rel) return null;
  return rel.startsWith("http") ? rel : `${CDN}/${rel}`;
}

const CLASS_PORTRAITS: Record<string, string> = {
  warrior: `${CDN}/poe2/warrior.webp`,
  witch: `${CDN}/poe2/witch.webp`,
  sorceress: `${CDN}/poe2/sorceress.webp`,
  monk: `${CDN}/poe2/monk.webp`,
  ranger: `${CDN}/poe2/ranger.webp`,
  mercenary: `${CDN}/poe2/mercenary.webp`,
  huntress: `${CDN}/poe2/ranger.webp`,
  druid: `${CDN}/poe2/warrior.webp`,
  duelist: `${CDN}/poe2/mercenary.webp`,
  shadow: `${CDN}/poe2/monk.webp`,
};

const ASCENDANCY_PORTRAITS: Record<string, string> = {
  titan: `${CDN}/poe2/titan.webp`,
  warbringer: `${CDN}/poe2/warbringer.webp`,
  "smith-of-kitava": `${CDN}/poe2/titan.webp`,
  infernalist: `${CDN}/poe2/infernalist.webp`,
  "blood-mage": `${CDN}/poe2/blood-mage.webp`,
  lich: `${CDN}/poe2/infernalist.webp`,
  "abyssal-lich": `${CDN}/poe2/blood-mage.webp`,
  stormweaver: `${CDN}/poe2/stormweaver.webp`,
  chronomancer: `${CDN}/poe2/chronomancer.webp`,
  "disciple-of-varashta": `${CDN}/poe2/stormweaver.webp`,
  invoker: `${CDN}/poe2/invoker.webp`,
  "acolyte-of-chayula": `${CDN}/poe2/acolyte-of-chayula.webp`,
  "martial-artist": `${CDN}/poe2/invoker.webp`,
  deadeye: `${CDN}/poe2/deadeye.webp`,
  pathfinder: `${CDN}/poe2/pathfinder.webp`,
  amazon: `${CDN}/poe2/deadeye.webp`,
  ritualist: `${CDN}/poe2/pathfinder.webp`,
  "spirit-walker": `${CDN}/poe2/deadeye.webp`,
  witchhunter: `${CDN}/poe2/witchhunter.webp`,
  "gemling-legionnaire": `${CDN}/poe2/gemling-legionnaire.webp`,
  tactician: `${CDN}/poe2/witchhunter.webp`,
  shaman: `${CDN}/poe2/warbringer.webp`,
  oracle: `${CDN}/poe2/chronomancer.webp`,
  "master-at-arms": `${CDN}/poe2/titan.webp`,
  knight: `${CDN}/poe2/warbringer.webp`,
  infiltrator: `${CDN}/poe2/acolyte-of-chayula.webp`,
  assassin: `${CDN}/poe2/deadeye.webp`,
};

const CURRENCY_ICONS: Record<string, string> = {
  divine: `${CDN}/Art/2DItems/Currency/CurrencyModValues.webp`,
  exalted: `${CDN}/Art/2DItems/Currency/CurrencyAddModToRare.webp`,
  chaos: `${CDN}/Art/2DItems/Currency/CurrencyRerollRare.webp`,
  "greater-jeweller": `${CDN}/Art/2DItems/Currency/CurrencyRerollSocketNumbers02.webp`,
  "perfect-jeweller": `${CDN}/Art/2DItems/Currency/CurrencyRerollSocketNumbers03.webp`,
  mirror: `${CDN}/Art/2DItems/Currency/CurrencyDuplicate.webp`,
};

const KNOWN_UNIQUE_ICONS: Record<string, string> = {
  headhunter: `${CDN}/Art/2DItems/Belts/Uniques/Headhunter.webp`,
  ghostwrithe: `${CDN}/Art/2DItems/Armours/BodyArmours/Uniques/Ghostwrithe.webp`,
  ingenuity: `${CDN}/Art/2DItems/Belts/Uniques/Widowmaker.webp`,
  blackflame: `${CDN}/Art/2DItems/Rings/Uniques/Blackflame.webp`,
  "hand of wisdom and action": `${CDN}/Art/2DItems/Armours/Gloves/Uniques/HandOfWisdomAndAction.webp`,
  windscream: `${CDN}/Art/2DItems/Armours/Boots/Uniques/Windscream.webp`,
  fireflower: `${CDN}/Art/2DItems/Amulets/Uniques/Fireflower.webp`,
  sunsplinter: `${CDN}/Art/2DItems/Offhand/Shields/Uniques/Sunsplinter.webp`,
  "doedre's undoing": `${CDN}/Art/2DItems/Gems/New/NewSupport/Lineage/LineageDoedre.webp`,
  "dream fragments": `${CDN}/Art/2DItems/Rings/Uniques/DreamFragments.webp`,
  "atziri's disdain": `${CDN}/Art/2DItems/Armours/Helmets/Uniques/AtzirisDisdain.webp`,
  "cloak of defiance": `${CDN}/Art/2DItems/Armours/BodyArmours/Uniques/CloakOfDefiance.webp`,
  "olroth's resolve": `${CDN}/Art/2DItems/Flasks/Uniques/OlrothsResolve.webp`,
  "melting maelstrom": `${CDN}/Art/2DItems/Flasks/Uniques/MeltingMaelstrom.webp`,
  "lavianga's spirits": `${CDN}/Art/2DItems/Flasks/Uniques/LaviangasSpirit.webp`,
  "seed of cataclysm": `${CDN}/Art/2DItems/Rings/Uniques/SeedOfCataclysm.webp`,
  nightscale: `${CDN}/Art/2DItems/Armours/Gloves/Uniques/Nightscale.webp`,
  "gifts from above": `${CDN}/Art/2DItems/Rings/Uniques/GiftsFromAbove.webp`,
  // Novos itens Patch 1.0.1
  goldshaper: `${CDN}/Art/2DItems/Weapons/OneHandWeapons/OneHandMaces/Uniques/Goldshaper.webp`,
  gatecrasher: `${CDN}/Art/2DItems/Weapons/TwoHandWeapons/Crossbows/Uniques/ImpactCrossbow.webp`,
  "zalatl's ire": `${CDN}/Art/2DItems/Offhand/Talismans/Uniques/VaalWolfTalisman.webp`,
  "spiteful floret": `${CDN}/Art/2DItems/Offhand/Talismans/Uniques/CrimsonChrysalis.webp`,
  "hysseg's claw": `${CDN}/Art/2DItems/Offhand/Talismans/Uniques/HandOfTheClan.webp`,
  "fury of the king": `${CDN}/Art/2DItems/Offhand/Talismans/Uniques/VesselOfWrath.webp`,
  "toxic residue": `${CDN}/Art/2DItems/Gems/New/NewSupport/ToxicResidueSupportGem.webp`,
  "scattered fragments": `${CDN}/Art/2DItems/Gems/New/NewSupport/ScatteredFragmentsSupportGem.webp`,
  "enriched crimson amulet": `${CDN}/Art/2DItems/Amulets/RogueExileAmulet1.webp`,
  "enriched bloodstone amulet": `${CDN}/Art/2DItems/Amulets/RogueExileAmulet2.webp`,
  "bat idol": `${CDN}/Art/2DItems/Currency/TormentedSpiritSocketables/IdolofBat.webp`,
  "essence of the sanguar": `${CDN}/Art/2DItems/Currency/Essence/SanguarEssence.webp`,
  "bloodbound essence": `${CDN}/Art/2DItems/Currency/Essence/BloodboundEssence.webp`,
};

const CHARM_ICONS: Record<string, string> = {
  stone: `${CDN}/Art/2DItems/Charms/Basetypes/StoneCharm.webp`,
  silver: `${CDN}/Art/2DItems/Charms/Basetypes/SilverCharm.webp`,
  golden: `${CDN}/Art/2DItems/Charms/Basetypes/GoldenCharm.webp`,
  amethyst: `${CDN}/Art/2DItems/Charms/Basetypes/AmethystCharm.webp`,
  staunching: `${CDN}/Art/2DItems/Charms/Basetypes/StaunchingCharm.webp`,
  thawing: `${CDN}/Art/2DItems/Charms/Basetypes/SilverCharm.webp`,
  sapphire: `${CDN}/Art/2DItems/Charms/Basetypes/SilverCharm.webp`,
};

const SLOT_FALLBACK_ICONS: Record<string, string> = {
  belt: `${CDN}/Art/2DItems/Belts/Belt1.webp`,
  cinto: `${CDN}/Art/2DItems/Belts/Belt1.webp`,
  ring: `${CDN}/Art/2DItems/Rings/Ring1.webp`,
  anel: `${CDN}/Art/2DItems/Rings/Ring1.webp`,
  amulet: `${CDN}/Art/2DItems/Amulets/Amulet1.webp`,
  amuleto: `${CDN}/Art/2DItems/Amulets/Amulet1.webp`,
  body: `${CDN}/Art/2DItems/Armours/BodyArmours/BodyStr1A.webp`,
  armadura: `${CDN}/Art/2DItems/Armours/BodyArmours/BodyStr1A.webp`,
  gloves: `${CDN}/Art/2DItems/Armours/Gloves/GlovesStr1.webp`,
  luvas: `${CDN}/Art/2DItems/Armours/Gloves/GlovesStr1.webp`,
  boots: `${CDN}/Art/2DItems/Armours/Boots/BootsStr1.webp`,
  botas: `${CDN}/Art/2DItems/Armours/Boots/BootsStr1.webp`,
  helmet: `${CDN}/Art/2DItems/Armours/Helmets/HelmetStr1.webp`,
  elmo: `${CDN}/Art/2DItems/Armours/Helmets/HelmetStr1.webp`,
  shield: `${CDN}/Art/2DItems/Offhand/Shields/Buckler01.webp`,
  shieldLegacy: `${CDN}/Art/2DItems/Armours/Shields/ShieldStr1.webp`,
  focus: `${CDN}/Art/2DItems/Offhand/Foci/Basetypes/Focus08.webp`,
  focusAlt: `${CDN}/Art/2DItems/Offhand/Foci/Basetypes/Focus01.webp`,
  quiver: `${CDN}/Art/2DItems/Quivers/Quiver1.webp`,
  weapon: `${CDN}/Art/2DItems/Weapons/TwoHandWeapons/TwoHandSwords/TwoHandSword1.webp`,
  arma: `${CDN}/Art/2DItems/Weapons/TwoHandWeapons/TwoHandSwords/TwoHandSword1.webp`,
  wand: `${CDN}/Art/2DItems/Weapons/OneHandWeapons/Wands/Basetypes/Wand06.webp`,
  wandLegacy: `${CDN}/Art/2DItems/Weapons/OneHandWeapons/Wands/Wand1.webp`,
  varinha: `${CDN}/Art/2DItems/Weapons/OneHandWeapons/Wands/Basetypes/Wand06.webp`,
  staff: `${CDN}/Art/2DItems/Weapons/TwoHandWeapons/Staves/Staff1.webp`,
  bastão: `${CDN}/Art/2DItems/Weapons/TwoHandWeapons/Staves/Staff1.webp`,
  mace: `${CDN}/Art/2DItems/Weapons/TwoHandWeapons/TwoHandMaces/TwoHandMace1.webp`,
  maça: `${CDN}/Art/2DItems/Weapons/TwoHandWeapons/TwoHandMaces/TwoHandMace1.webp`,
  dagger: `${CDN}/Art/2DItems/Weapons/OneHandWeapons/Daggers/Dagger1.webp`,
  spear: `${CDN}/Art/2DItems/Weapons/OneHandWeapons/OneHandSpears/1HSpear03.webp`,
  lifeFlask: `${CDN}/Art/2DItems/Flasks/Basetypes/FlaskLife09.webp`,
  manaFlask: `${CDN}/Art/2DItems/Flasks/Basetypes/FlaskMana05.webp`,
  charm: `${CDN}/Art/2DItems/Charms/Basetypes/StoneCharm.webp`,
  rune: `${CDN}/Art/2DItems/Currency/Runes/EnhanceRune.webp`,
  soulCore: `${CDN}/Art/2DItems/Currency/SoulCores/GreaterSoulCoreSpeed.webp`,
  gem_str: `${CDN}/Art/2DArt/SkillIcons/BruteLeapSlam.webp`,
  gem_dex: `${CDN}/Art/2DArt/SkillIcons/RangerLightningArrow.webp`,
  gem_int: `${CDN}/Art/2DArt/SkillIcons/SorceressSpark.webp`,
  gem_spirit: `${CDN}/Art/2DArt/SkillIcons/Support/IncreasedAreaOfEffectSupport.webp`,
  support_str: `${CDN}/Art/2DArt/SkillIcons/Support/FasterAttack.webp`,
  support_dex: `${CDN}/Art/2DArt/SkillIcons/Support/FasterAttack.webp`,
  support_int: `${CDN}/Art/2DArt/SkillIcons/Support/FasterCastSupport.webp`,
};

const LOCAL_CLASS_PORTRAITS = new Set([
  "warrior",
  "witch",
  "sorceress",
  "ranger",
  "huntress",
  "mercenary",
  "monk",
  "druid",
  "duelist",
  "shadow",
]);

const LOCAL_ASCENDANCY_PORTRAITS = new Set([
  "titan",
  "warbringer",
  "smith-of-kitava",
  "infernalist",
  "blood-mage",
  "lich",
  "abyssal-lich",
  "stormweaver",
  "chronomancer",
  "disciple-of-varashta",
  "invoker",
  "acolyte-of-chayula",
  "martial-artist",
  "deadeye",
  "pathfinder",
  "amazon",
  "ritualist",
  "spirit-walker",
  "witchhunter",
  "gemling-legionnaire",
  "tactician",
  "shaman",
  "oracle",
  "master-at-arms",
  "knight",
  "infiltrator",
  "assassin",
]);

export function getClassPortraitUrls(classId: string): string[] {
  const slug = classId.toLowerCase();
  const urls: string[] = [];
  if (LOCAL_CLASS_PORTRAITS.has(slug)) {
    urls.push(`/avatars/classes/${slug}.webp`);
  }
  const mapped = CLASS_PORTRAITS[slug];
  if (mapped && !urls.includes(mapped)) {
    urls.push(mapped);
  }
  const direct = `${CDN}/poe2/${slug}.webp`;
  if (!urls.includes(direct)) {
    urls.push(direct);
  }
  return urls;
}

export function getAscendancyPortraitUrls(
  ascendancyId: string,
  classId?: string
): string[] {
  const urls: string[] = [];
  const slug = ascendancyId.toLowerCase();
  if (LOCAL_ASCENDANCY_PORTRAITS.has(slug)) {
    urls.push(`/avatars/ascendancies/${slug}.webp`);
  }
  if (ASCENDANCY_PORTRAITS[slug] && !urls.includes(ASCENDANCY_PORTRAITS[slug])) {
    urls.push(ASCENDANCY_PORTRAITS[slug]);
  }
  const direct = `${CDN}/poe2/${slug}.webp`;
  if (!urls.includes(direct)) {
    urls.push(direct);
  }
  if (classId) {
    for (const u of getClassPortraitUrls(classId)) {
      if (!urls.includes(u)) urls.push(u);
    }
  }
  return urls;
}

export function getCurrencyIconUrls(currencyId: string): string[] {
  const icon = CURRENCY_ICONS[currencyId];
  return icon
    ? [icon, CURRENCY_ICONS.divine]
    : [CURRENCY_ICONS.divine];
}

export function getItemIconUrls(params: {
  nameEn: string;
  baseTypeEn?: string;
  slot?: string;
  rarity?: string;
  attribute?: string;
  iconPath?: string;
  officialImageUrl?: string;
}): string[] {
  const urls: string[] = [];
  const pushUnique = (u?: string | null) => {
    if (u && !urls.includes(u)) urls.push(u);
  };

  const key = params.nameEn.trim().toLowerCase();

  // 0. Ícone oficial direto da CDN da Grinding Gear Games (web.poecdn.com) quando disponível
  if (params.officialImageUrl) {
    pushUnique(params.officialImageUrl);
  }

  // 1. Ícone individual oficial exato (Únicos, Gemas, Suportes, Runas, Soul Cores, Charms, Frascos, Bases)
  pushUnique(resolveOfficialIcon(params.nameEn));
  if (params.iconPath) {
    pushUnique(
      params.iconPath.startsWith("http")
        ? params.iconPath
        : `${CDN}/${params.iconPath}`
    );
  }
  if (KNOWN_UNIQUE_ICONS[key]) {
    pushUnique(KNOWN_UNIQUE_ICONS[key]);
  }

  // 2. Para Gemas/Suportes com sufixo romano (ex: "Adhesive Grenades I"), tenta também o nome base sem numeral romano
  if (params.rarity === "gem") {
    const withoutRoman = params.nameEn.replace(/\s+(I|II|III|IV|V)$/i, "").trim();
    if (withoutRoman !== params.nameEn) {
      pushUnique(resolveOfficialIcon(withoutRoman));
    }
    const attr = (params.attribute ?? "INT").toLowerCase();
    const isSupport = (params.slot ?? "").toLowerCase().includes("suporte");
    if (isSupport) {
      pushUnique(
        SLOT_FALLBACK_ICONS[`support_${attr}`] ?? SLOT_FALLBACK_ICONS.support_int
      );
    }
    pushUnique(SLOT_FALLBACK_ICONS[`gem_${attr}`] ?? SLOT_FALLBACK_ICONS.gem_int);
    return urls;
  }

  // 3. Ícone oficial do Tipo Base (ex: "Siphoning Wand", "Vile Robe", "Solar Amulet", "Stone Charm")
  const cleanBase = params.baseTypeEn?.replace(/\s*\([^)]+\)$/, "").trim();
  pushUnique(resolveOfficialIcon(params.baseTypeEn));
  if (cleanBase && cleanBase !== params.baseTypeEn) {
    pushUnique(resolveOfficialIcon(cleanBase));
  }

  // Inferência por slot / baseType
  const probe = `${params.slot ?? ""} ${params.baseTypeEn ?? ""} ${params.nameEn}`.toLowerCase();
  if (probe.includes("soul core") || probe.includes("núcleo d'alma")) {
    urls.push(SLOT_FALLBACK_ICONS.soulCore, SLOT_FALLBACK_ICONS.rune);
  } else if (probe.includes("rune") || probe.includes("runa")) {
    urls.push(SLOT_FALLBACK_ICONS.rune);
  } else if (probe.includes("charm") || probe.includes("talismã")) {
    if (probe.includes("golden") || probe.includes("dourad")) {
      urls.push(CHARM_ICONS.golden);
    } else if (probe.includes("amethyst") || probe.includes("ametista")) {
      urls.push(CHARM_ICONS.amethyst);
    } else if (probe.includes("staunching") || probe.includes("sangramento")) {
      urls.push(CHARM_ICONS.staunching);
    } else if (probe.includes("silver") || probe.includes("thawing") || probe.includes("degelo") || probe.includes("sapphire")) {
      urls.push(CHARM_ICONS.silver);
    } else {
      urls.push(CHARM_ICONS.stone);
    }
    urls.push(SLOT_FALLBACK_ICONS.charm);
  } else if (
    probe.includes("mana flask") ||
    probe.includes("frasco de mana") ||
    probe.includes("manaflask")
  ) {
    urls.push(SLOT_FALLBACK_ICONS.manaFlask);
  } else if (
    probe.includes("life flask") ||
    probe.includes("frasco de vida") ||
    probe.includes("lifeflask") ||
    probe.includes("flask")
  ) {
    urls.push(SLOT_FALLBACK_ICONS.lifeFlask);
  } else if (probe.includes("belt") || probe.includes("cinto")) {
    urls.push(SLOT_FALLBACK_ICONS.belt);
  } else if (probe.includes("ring") || probe.includes("anel")) {
    urls.push(SLOT_FALLBACK_ICONS.ring);
  } else if (probe.includes("amulet") || probe.includes("amuleto")) {
    urls.push(SLOT_FALLBACK_ICONS.amulet);
  } else if (
    probe.includes("glove") ||
    probe.includes("luva") ||
    probe.includes("mitt") ||
    probe.includes("wrap")
  ) {
    urls.push(SLOT_FALLBACK_ICONS.gloves);
  } else if (
    probe.includes("boot") ||
    probe.includes("bota") ||
    probe.includes("sandal") ||
    probe.includes("slipper")
  ) {
    urls.push(SLOT_FALLBACK_ICONS.boots);
  } else if (
    probe.includes("helm") ||
    probe.includes("elmo") ||
    probe.includes("circlet") ||
    probe.includes("tiara") ||
    probe.includes("crown")
  ) {
    urls.push(SLOT_FALLBACK_ICONS.helmet);
  } else if (
    probe.includes("body") ||
    probe.includes("chest") ||
    probe.includes("robe") ||
    probe.includes("armadura") ||
    probe.includes("wyrmscale") ||
    probe.includes("regalia") ||
    probe.includes("raiment")
  ) {
    urls.push(SLOT_FALLBACK_ICONS.body);
  } else if (probe.includes("focus") || probe.includes("foco")) {
    urls.push(SLOT_FALLBACK_ICONS.focus, SLOT_FALLBACK_ICONS.focusAlt, SLOT_FALLBACK_ICONS.shield);
  } else if (
    probe.includes("shield") ||
    probe.includes("escudo") ||
    probe.includes("buckler") ||
    probe.includes("offhand")
  ) {
    urls.push(SLOT_FALLBACK_ICONS.shield, SLOT_FALLBACK_ICONS.shieldLegacy);
  } else if (probe.includes("quiver") || probe.includes("aljava")) {
    urls.push(SLOT_FALLBACK_ICONS.quiver);
  } else if (probe.includes("wand") || probe.includes("varinha")) {
    urls.push(SLOT_FALLBACK_ICONS.wand, SLOT_FALLBACK_ICONS.wandLegacy);
  } else if (
    probe.includes("staff") ||
    probe.includes("bastão") ||
    probe.includes("quarterstaff")
  ) {
    urls.push(SLOT_FALLBACK_ICONS.staff);
  } else if (
    probe.includes("mace") ||
    probe.includes("hammer") ||
    probe.includes("maça")
  ) {
    urls.push(SLOT_FALLBACK_ICONS.mace);
  } else if (probe.includes("dagger") || probe.includes("adaga")) {
    urls.push(SLOT_FALLBACK_ICONS.dagger, SLOT_FALLBACK_ICONS.weapon);
  } else if (probe.includes("spear") || probe.includes("lança")) {
    urls.push(SLOT_FALLBACK_ICONS.spear, SLOT_FALLBACK_ICONS.weapon);
  } else {
    urls.push(SLOT_FALLBACK_ICONS.weapon);
  }

  return urls;
}
