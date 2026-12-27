/**
 * Sincroniza a Passive Skill Tree oficial completa do Path of Exile 2
 * + spritesheets oficiais (ícones de passivas, molduras e artes centrais das classes)
 * diretamente do repositório oficial da Grinding Gear Games:
 * https://github.com/grindinggear/poe2-skilltree-export
 *
 * Uso: npm run sync:tree
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

interface RawAscendancy {
  id: string;
  name: string;
  image?: string;
  offsetX?: number;
  offsetY?: number;
  flavourText?: string;
  overridePairs?: Record<string, number> | unknown[];
}

interface RawClass {
  name: string;
  base_str?: number;
  base_dex?: number;
  base_int?: number;
  image?: string;
  ascendancies?: RawAscendancy[];
  overridePairs?: Record<string, number> | unknown[];
}

interface RawGroup {
  x: number;
  y: number;
  orbits?: number[];
  nodes?: string[];
  isProxy?: boolean;
}

interface RawConnection {
  to?: string | number;
  id?: string | number;
  orbit?: number;
  orbitX?: number;
  orbitY?: number;
}

interface RawNode {
  id?: string;
  skill?: number;
  name?: string;
  icon?: string;
  stats?: string[];
  x?: number;
  y?: number;
  group?: number;
  g?: number;
  orbit?: number;
  o?: number;
  orbitIndex?: number;
  oidx?: number;
  out?: string[];
  in?: string[];
  connections?: RawConnection[];
  isKeystone?: boolean;
  isNotable?: boolean;
  isBlighted?: boolean;
  isJewelSocket?: boolean;
  isMastery?: boolean;
  isProxy?: boolean;
  isAscendancyStart?: boolean;
  activeEffectImage?: string;
  recipe?: string[];
  ascendancyId?: string;
  ascendancyName?: string;
  classStartIndex?: number;
  grantedStrength?: number;
  grantedDexterity?: number;
  grantedIntelligence?: number;
}

interface RawSkillOverride {
  id?: string;
  skill?: number;
  name?: string;
  icon?: string;
  stats?: string[];
  flavourText?: string[];
  isNotable?: boolean;
  isKeystone?: boolean;
  ascendancyId?: string;
}

interface RawTreeData {
  tree?: string;
  min_x?: number;
  max_x?: number;
  min_y?: number;
  max_y?: number;
  classes?: RawClass[];
  constants?: {
    skillsPerOrbit?: number[];
    orbitRadii?: number[];
  };
  groups: Record<string, RawGroup>;
  nodes: Record<string, RawNode>;
  skillOverrides?: Record<string, RawSkillOverride>;
}

export interface CompactSkillOverride {
  gameId?: string;
  name: string;
  icon?: string;
  stats: string[];
  flavourText?: string;
  isNotable?: boolean;
  isKeystone?: boolean;
}

export interface CompactTreeNode {
  id: string;
  gameId?: string;
  name: string;
  type: "start" | "small" | "notable" | "keystone" | "jewel" | "ascendancy";
  x: number;
  y: number;
  group?: number;
  orbit?: number;
  groupX?: number;
  groupY?: number;
  icon?: string;
  attr?: "STR" | "DEX" | "INT";
  ascendancyId?: string;
  ascendancy?: string;
  isNotable?: boolean;
  isBlighted?: boolean;
  isAscendancyStart?: boolean;
  recipe?: string[];
  stats: string[];
  out: string[];
  arcs?: [string, number, number][];
}

export interface CompactMasteryEffect {
  id: string;
  x: number;
  y: number;
  group: number;
  effectImage: string;
  notableIds: string[];
  nodeIds: string[];
}

export interface CompactAscendancyInfo {
  id: string;
  baseAscendancyId?: string;
  slug: string;
  name: string;
  classKey: string;
  spriteFrame: string;
  originX: number;
  originY: number;
  centerX: number;
  centerY: number;
  nodeCount: number;
  overridePairs?: Record<string, string>;
}

export interface CompactClassInfo {
  key: string;
  name: string;
  baseStr: number;
  baseDex: number;
  baseInt: number;
  spriteFile: string;
  baseFrame: string;
  overridePairs?: Record<string, string>;
  ascendancies: CompactAscendancyInfo[];
}

export interface CompactPassiveTreeFile {
  source: string;
  syncedAt: string;
  nodeCount: number;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  classes: CompactClassInfo[];
  skillOverrides: Record<string, CompactSkillOverride>;
  masteryEffects: CompactMasteryEffect[];
  nodes: CompactTreeNode[];
}

const RAW_BASE =
  "https://raw.githubusercontent.com/grindinggear/poe2-skilltree-export/main";

const TREE_URLS = [
  `${RAW_BASE}/data.json`,
  "https://raw.githubusercontent.com/grindinggear/poe2-skilltree-export/master/data.json",
];

const CORE_ASSETS = [
  "skills.json",
  "skills.webp",
  "skills-disabled.json",
  "skills-disabled.webp",
  "frame.json",
  "frame.webp",
  "background.json",
  "background.webp",
  "group-background.json",
  "group-background.webp",
  "mastery-effect-active.json",
  "mastery-effect-active.webp",
  "mastery-effect-disabled.json",
  "mastery-effect-disabled.webp",
];

const CLASS_BG_SLUGS = [
  "witch",
  "sorceress",
  "warrior",
  "ranger",
  "huntress",
  "mercenary",
  "monk",
  "druid",
  "duelist",
  "shadow",
];

function slugify(value?: string | null): string {
  return (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function cleanStatMarkup(stat: string): string {
  return stat
    .replace(/\[([^|\]]+)\|([^\]]+)\]/g, "$2")
    .replace(/\[([^\]]+)\]/g, "$1")
    .replace(/<[^>]+>\{([^}]+)\}/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function inferAttribute(node: RawNode): "STR" | "DEX" | "INT" | undefined {
  if ((node.grantedStrength ?? 0) > 0) return "STR";
  if ((node.grantedDexterity ?? 0) > 0) return "DEX";
  if ((node.grantedIntelligence ?? 0) > 0) return "INT";
  const text = `${node.name ?? ""} ${(node.stats ?? []).join(" ")}`.toLowerCase();
  if (text.includes("strength") || text.includes("armour") || text.includes("slam"))
    return "STR";
  if (text.includes("dexterity") || text.includes("evasion") || text.includes("bow"))
    return "DEX";
  if (
    text.includes("intelligence") ||
    text.includes("energy shield") ||
    text.includes("spell")
  )
    return "INT";
  return undefined;
}

async function fetchTreeJson(): Promise<{ url: string; data: RawTreeData }> {
  for (const url of TREE_URLS) {
    console.log(`[sync:tree] Baixando árvore oficial: ${url}`);
    const res = await fetch(url, {
      headers: { "User-Agent": "Poe2-GuiaBuild-Sync/2.0" },
    });
    if (res.ok) {
      const data = (await res.json()) as RawTreeData;
      return { url, data };
    }
    console.warn(`[sync:tree] Falhou (${res.status}) em ${url}`);
  }
  throw new Error(
    "Não foi possível baixar data.json de grindinggear/poe2-skilltree-export."
  );
}

async function downloadAsset(filename: string, destDir: string): Promise<boolean> {
  const url = `${RAW_BASE}/assets/${filename}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Poe2-GuiaBuild-Sync/2.0" },
    });
    if (!res.ok) {
      console.warn(`[sync:tree] Asset ${filename} retornou HTTP ${res.status}`);
      return false;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(path.join(destDir, filename), buf);
    return true;
  } catch (err) {
    console.warn(`[sync:tree] Falha ao baixar asset ${filename}:`, err);
    return false;
  }
}

async function main() {
  const { url, data } = await fetchTreeJson();

  // Mapeia ascendancyId -> { name, classKey }
  const ascLookup = new Map<
    string,
    { name: string; slug: string; classKey: string; spriteFrame: string }
  >();

  for (const cls of data.classes ?? []) {
    const classKey = slugify(cls.name);
    const pascal = cls.name.replace(/\s+/g, "");
    (cls.ascendancies ?? []).forEach((asc, idx) => {
      if (!asc?.id || !asc?.name) return;
      ascLookup.set(asc.id, {
        name: asc.name,
        slug: slugify(asc.name),
        classKey,
        spriteFrame: `class${pascal}:Class${idx + 1}`,
      });
    });
  }

  const compactNodes: CompactTreeNode[] = [];
  const rawMasteryEffects: {
    id: string;
    x: number;
    y: number;
    group: number;
    effectImage: string;
  }[] = [];
  const validIds = new Set<string>();
  const ascCoordSums = new Map<string, { sumX: number; sumY: number; count: number }>();
  const ascOrigins = new Map<string, { x: number; y: number }>();

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [id, raw] of Object.entries(data.nodes ?? {})) {
    if (id === "root" || raw.isProxy) continue;

    const groupId = raw.group ?? raw.g;
    const group = groupId !== undefined ? data.groups[String(groupId)] : undefined;

    // Captura os 435 efeitos gráficos de fundo dos clusters (MasteryBackgroundGraphic)
    if (raw.isMastery) {
      if (raw.activeEffectImage && groupId !== undefined) {
        const mx = typeof raw.x === "number" ? raw.x : group?.x;
        const my = typeof raw.y === "number" ? raw.y : group?.y;
        if (typeof mx === "number" && typeof my === "number") {
          rawMasteryEffects.push({
            id,
            x: Math.round(mx),
            y: Math.round(my),
            group: groupId,
            effectImage: raw.activeEffectImage,
          });
        }
      }
      continue;
    }

    // Usa coordenadas oficiais x/y diretas do PoE 2 (sem distorção de órbitas do PoE 1)
    let x = raw.x;
    let y = raw.y;
    if (typeof x !== "number" || typeof y !== "number") {
      if (!group || group.isProxy) continue;
      x = group.x;
      y = group.y;
    }

    const rx = Math.round(x);
    const ry = Math.round(y);

    if (rx < minX) minX = rx;
    if (rx > maxX) maxX = rx;
    if (ry < minY) minY = ry;
    if (ry > maxY) maxY = ry;

    const ascId = raw.ascendancyId;
    const ascMeta = ascId ? ascLookup.get(ascId) : undefined;
    const ascendancyName = ascMeta?.name ?? raw.ascendancyName;

    let type: CompactTreeNode["type"] = "small";
    if (raw.classStartIndex !== undefined) type = "start";
    else if (raw.isKeystone) type = "keystone";
    else if (raw.isJewelSocket) type = "jewel";
    else if (ascId || ascendancyName) type = "ascendancy";
    else if (raw.isNotable) type = "notable";

    if (ascId) {
      const acc = ascCoordSums.get(ascId) ?? { sumX: 0, sumY: 0, count: 0 };
      acc.sumX += rx;
      acc.sumY += ry;
      acc.count += 1;
      ascCoordSums.set(ascId, acc);
      if (raw.isAscendancyStart && group) {
        ascOrigins.set(ascId, {
          x: Math.round(group.x),
          y: Math.round(group.y),
        });
      }
    }

    const arcs: [string, number, number][] = [];
    for (const c of raw.connections ?? []) {
      const target = c.to ?? c.id;
      if (
        target !== undefined &&
        typeof c.orbitX === "number" &&
        typeof c.orbitY === "number"
      ) {
        arcs.push([String(target), Math.round(c.orbitX), Math.round(c.orbitY)]);
      }
    }

    validIds.add(id);
    compactNodes.push({
      id,
      gameId: raw.id || undefined,
      name: cleanStatMarkup(raw.name ?? `Node ${id}`),
      type,
      x: rx,
      y: ry,
      group: groupId,
      orbit: raw.orbit ?? raw.o,
      groupX: group ? Math.round(group.x) : undefined,
      groupY: group ? Math.round(group.y) : undefined,
      icon: raw.icon,
      attr: inferAttribute(raw),
      ascendancyId: ascId,
      ascendancy: ascendancyName,
      isNotable: raw.isNotable ? true : undefined,
      isBlighted: raw.isBlighted ? true : undefined,
      isAscendancyStart: raw.isAscendancyStart ? true : undefined,
      recipe: raw.recipe && raw.recipe.length > 0 ? raw.recipe : undefined,
      stats: (raw.stats ?? []).map(cleanStatMarkup).filter(Boolean),
      out: (raw.out ?? []).map(String),
      arcs: arcs.length > 0 ? arcs : undefined,
    });
  }

  // Filtrar conexões apenas para nós válidos e remover nós órfãos desconectados (sem ligações)
  for (const n of compactNodes) {
    n.out = n.out.filter((target) => validIds.has(target));
    if (n.arcs) {
      n.arcs = n.arcs.filter(([target]) => validIds.has(target));
      if (n.arcs.length === 0) n.arcs = undefined;
    }
  }

  const incomingCount = new Map<string, number>();
  for (const n of compactNodes) {
    for (const target of n.out) {
      incomingCount.set(target, (incomingCount.get(target) ?? 0) + 1);
    }
  }

  const connectedNodes = compactNodes.filter(
    (n) =>
      n.type === "start" ||
      n.type === "jewel" ||
      n.isBlighted ||
      n.isAscendancyStart ||
      n.out.length > 0 ||
      (incomingCount.get(n.id) ?? 0) > 0
  );

  // Vincula cada efeito gráfico de fundo aos notáveis do seu cluster (mesmo grupo + vizinhos 1-hop + fallback espacial <= 520)
  const mainConnected = connectedNodes.filter((n) => !n.ascendancyId);
  const mainById = new Map(mainConnected.map((n) => [n.id, n]));
  const mainAdj = new Map<string, Set<string>>(
    mainConnected.map((n) => [n.id, new Set()])
  );
  for (const n of mainConnected) {
    for (const t of n.out) {
      if (mainAdj.has(t)) {
        mainAdj.get(n.id)!.add(t);
        mainAdj.get(t)!.add(n.id);
      }
    }
  }
  const allMainNotables = mainConnected.filter(
    (n) => n.type === "notable" || n.isNotable
  );
  const nodesByGroup = new Map<number, CompactTreeNode[]>();
  for (const n of mainConnected) {
    if (n.group === undefined) continue;
    const arr = nodesByGroup.get(n.group) ?? [];
    arr.push(n);
    nodesByGroup.set(n.group, arr);
  }

  const masteryEffects: CompactMasteryEffect[] = rawMasteryEffects.map((m) => {
    const groupNodes = nodesByGroup.get(m.group) ?? [];
    const notableSet = new Set<string>(
      groupNodes
        .filter((n) => n.type === "notable" || n.isNotable)
        .map((n) => n.id)
    );
    for (const gn of groupNodes) {
      for (const nb of mainAdj.get(gn.id) ?? []) {
        const n = mainById.get(nb);
        if (n && (n.type === "notable" || n.isNotable)) {
          notableSet.add(n.id);
        }
      }
    }
    if (notableSet.size === 0) {
      for (const n of allMainNotables) {
        if (Math.hypot(n.x - m.x, n.y - m.y) <= 520) {
          notableSet.add(n.id);
        }
      }
    }
    return {
      ...m,
      notableIds: [...notableSet],
      nodeIds: groupNodes.map((n) => n.id),
    };
  });

  // Helper para normalizar overridePairs (no JSON da GGG pode vir como objeto ou array vazio [])
  const normalizeOverrides = (
    raw?: Record<string, number> | unknown[]
  ): Record<string, string> | undefined => {
    if (!raw || Array.isArray(raw)) return undefined;
    const entries = Object.entries(raw);
    if (entries.length === 0) return undefined;
    const out: Record<string, string> = {};
    for (const [nodeId, overrideId] of entries) {
      out[String(nodeId)] = String(overrideId);
    }
    return out;
  };

  // Montar dicionário compacto de skillOverrides (usados pelas 10 classes e variantes como Abyssal Lich)
  const skillOverrides: Record<string, CompactSkillOverride> = {};
  for (const [oid, rawOv] of Object.entries(data.skillOverrides ?? {})) {
    if (!rawOv) continue;
    skillOverrides[oid] = {
      gameId: rawOv.id || undefined,
      name: cleanStatMarkup(rawOv.name ?? `Override ${oid}`),
      icon: rawOv.icon,
      stats: (rawOv.stats ?? []).map(cleanStatMarkup).filter(Boolean),
      flavourText:
        rawOv.flavourText && rawOv.flavourText.length > 0
          ? cleanStatMarkup(rawOv.flavourText.join(" "))
          : undefined,
      isNotable: rawOv.isNotable ? true : undefined,
      isKeystone: rawOv.isKeystone ? true : undefined,
    };
  }

  // Montar metadados de classes e ascendências com origem exata, atributos base e overridePairs
  const classes: CompactClassInfo[] = (data.classes ?? [])
    .filter((c) => CLASS_BG_SLUGS.includes(slugify(c.name)))
    .map((cls) => {
      const key = slugify(cls.name);
      const pascal = cls.name.replace(/\s+/g, "");
      const ascendancies: CompactAscendancyInfo[] = (cls.ascendancies ?? [])
        .map((asc, idx): CompactAscendancyInfo | null => {
          if (!asc?.id || !asc?.name) return null;
          // Variantes como Witch3b (Abyssal Lich) herdam o grafo de Witch3 (Lich) com overridePairs
          const baseAscId =
            !ascCoordSums.has(asc.id) && /[a-z]$/i.test(asc.id)
              ? asc.id.replace(/[a-z]$/i, "")
              : undefined;
          const lookupId = baseAscId ?? asc.id;
          const ascNodesForCalc = connectedNodes.filter(
            (n) => n.ascendancyId === lookupId
          );
          const ascStartNode = ascNodesForCalc.find((n) => n.isAscendancyStart);
          const sum = ascCoordSums.get(lookupId);
          const centerX = sum && sum.count > 0 ? Math.round(sum.sumX / sum.count) : 0;
          const centerY = sum && sum.count > 0 ? Math.round(sum.sumY / sum.count) : 0;
          // Fórmula oficial exata da GGG (pathofexile2.com):
          // centro do medalhão = posição do nó inicial da Ascendência + (offsetX, offsetY)
          const origin = ascStartNode
            ? {
                x: Math.round(ascStartNode.x + (asc.offsetX ?? 0)),
                y: Math.round(ascStartNode.y + (asc.offsetY ?? 0)),
              }
            : ascOrigins.get(lookupId) ?? { x: centerX, y: centerY };
          return {
            id: asc.id,
            baseAscendancyId: baseAscId,
            slug: slugify(asc.name),
            name: asc.name,
            classKey: key,
            spriteFrame: `class${pascal}:Class${idx + 1}`,
            originX: origin.x,
            originY: origin.y,
            centerX,
            centerY,
            nodeCount: sum?.count ?? 0,
            overridePairs: normalizeOverrides(asc.overridePairs),
          };
        })
        .filter((a): a is CompactAscendancyInfo => a !== null);

      return {
        key,
        name: cls.name,
        baseStr: cls.base_str ?? 7,
        baseDex: cls.base_dex ?? 7,
        baseInt: cls.base_int ?? 7,
        spriteFile: `background-${key}`,
        baseFrame: `class${pascal}:Class0`,
        overridePairs: normalizeOverrides(cls.overridePairs),
        ascendancies,
      };
    });

  const output: CompactPassiveTreeFile = {
    source: url,
    syncedAt: new Date().toISOString(),
    nodeCount: connectedNodes.length,
    bounds: {
      minX: Number.isFinite(minX) ? minX : -15000,
      maxX: Number.isFinite(maxX) ? maxX : 15000,
      minY: Number.isFinite(minY) ? minY : -15000,
      maxY: Number.isFinite(maxY) ? maxY : 15000,
    },
    classes,
    skillOverrides,
    masteryEffects,
    nodes: connectedNodes,
  };

  const outDir = path.join(process.cwd(), "public", "data");
  const assetsDir = path.join(outDir, "tree-assets");
  await mkdir(assetsDir, { recursive: true });

  const outPath = path.join(outDir, "poe2-passive-tree.json");
  await writeFile(outPath, JSON.stringify(output), "utf-8");

  console.log(
    `[sync:tree] Árvore salva: ${output.nodeCount} nós, ${classes.length} classes em ${outPath}`
  );

  // Baixar spritesheets oficiais (ícones + frames + artes centrais de classe)
  const assetList = [
    ...CORE_ASSETS,
    ...CLASS_BG_SLUGS.flatMap((slug) => [
      `background-${slug}.json`,
      `background-${slug}.webp`,
    ]),
  ];

  console.log(`[sync:tree] Baixando ${assetList.length} spritesheets oficiais da GGG...`);
  let okCount = 0;
  for (const filename of assetList) {
    const ok = await downloadAsset(filename, assetsDir);
    if (ok) okCount++;
  }

  console.log(
    `[sync:tree] Concluído! ${okCount}/${assetList.length} assets salvos em ${assetsDir}`
  );
}

main().catch((err) => {
  console.error("[sync:tree] Erro:", err);
  process.exit(1);
});
