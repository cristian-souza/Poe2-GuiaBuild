"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  Sparkles,
  Crosshair,
  Maximize2,
  Minimize2,
  Languages,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Copy,
  Check,
  Expand,
  Crown,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Download,
  Save,
  Lock,
  SlidersHorizontal,
  X,
  BarChart3,
  Plus,
  Minus,
} from "lucide-react";
import Link from "next/link";
import {
  translateAscendancyNamePt,
  translateClassNamePt,
  translateDistilledEmotionPt,
  translateNodeTypePt,
  translatePassiveNodeNamePt,
  translatePassiveStatPt,
} from "@/lib/poe2-tree-i18n";
import {
  CENTRAL_RIM_BONUSES,
  CENTRAL_RIM_RADIUS,
} from "@/data/poe2-rim-bonuses";
import {
  computeDeltaPreview,
  computeTreeStatsSummary,
  extractAttributeDeltaFromEnStats,
  type NodeStatSource,
} from "@/lib/poe2-stats-aggregator";
import {
  downloadPoe2BuildFile,
  normalizeOfficialPassiveGameId,
  serializeGamePoe2BuildFile,
  serializePoe2BuildFile,
  type BuildExportParams,
  type Poe2BuildActStageData,
  type Poe2BuildMode,
  type Poe2BuildSkillEntry,
  type Poe2ProgressionStatus,
} from "@/lib/poe2-build-export";
import type { GearSlotRecommendation } from "@/data/sample-builds";
import type { ActStageId } from "@/data/poe2-acts-guide";
import type { PassiveTreeLiveSnapshot } from "@/lib/poe2-build-overview-stats";

interface CompactTreeNode {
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

interface CompactMasteryEffect {
  id: string;
  x: number;
  y: number;
  group: number;
  effectImage: string;
  notableIds: string[];
  nodeIds: string[];
}

interface CompactAscendancyInfo {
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

interface CompactClassInfo {
  key: string;
  name: string;
  baseStr?: number;
  baseDex?: number;
  baseInt?: number;
  spriteFile: string;
  baseFrame: string;
  overridePairs?: Record<string, string>;
  ascendancies: CompactAscendancyInfo[];
}

interface CompactSkillOverride {
  gameId?: string;
  name: string;
  icon?: string;
  stats: string[];
  flavourText?: string;
  isNotable?: boolean;
  isKeystone?: boolean;
}

interface CompactPassiveTreeFile {
  source: string;
  syncedAt: string;
  nodeCount: number;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  classes?: CompactClassInfo[];
  skillOverrides?: Record<string, CompactSkillOverride>;
  masteryEffects?: CompactMasteryEffect[];
  nodes: CompactTreeNode[];
}

interface OfficialPtBrTreeDict {
  nodeNames: Record<string, string>;
  nodeStats: Record<string, string[]>;
  overrideNames: Record<string, string>;
  overrideStats: Record<string, string[]>;
}

interface SpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SpriteSheetJson {
  frames: Record<string, { frame: SpriteRect }>;
}

interface LoadedSpriteSheet {
  image: HTMLImageElement;
  frames: Record<string, { frame: SpriteRect }>;
}

interface EnrichedTreeNode extends CompactTreeNode {
  namePt: string;
  ascendancyPt?: string;
  statsPt: string[];
  arcMap: Map<string, { cx: number; cy: number }>;
}

export interface PassiveTreeViewerProps {
  allocatedNodeIds: string[];
  ascendancyOrderPt: string[];
  classId?: string;
  ascendancyId?: string;
  classNamePt?: string;
  ascendancyNamePt?: string;
  readOnly?: boolean;
  defaultEditMode?: boolean;
  allowClassSwitch?: boolean;
  isAuthenticated?: boolean;
  initialSavedBuildId?: string;
  initialBuildName?: string;
  initialAttributeChoices?: Record<string, "STR" | "DEX" | "INT">;
  initialRimBonuses?: string[];
  extraExportData?: {
    skills?: Poe2BuildSkillEntry[];
    inventorySlots: GearSlotRecommendation[];
    activeAct: ActStageId;
    actStages: Partial<Record<ActStageId, Poe2BuildActStageData>>;
    buildMode?: Poe2BuildMode;
    progressionStatus?: Poe2ProgressionStatus;
  };
  onClassChange?: (classId: string) => void;
  onBuildNameChange?: (name: string) => void;
  onRequestSaveToProfile?: () => void;
  actionRef?: React.MutableRefObject<{
    saveToProfile: (override?: {
      name?: string;
      buildMode?: Poe2BuildMode;
      progressionStatus?: Poe2ProgressionStatus;
      conflictAction?: "update" | "keep_both";
    }) => Promise<{
      ok: boolean;
      conflict?: {
        message: string;
        conflicts: Array<{
          existingId: string;
          existingName: string;
          existingFileName: string;
        }>;
      };
    }>;
    downloadBuild: () => void;
    getTreeSnapshot?: () => {
      allocatedNodeIds: string[];
      attributeChoices: Record<string, "STR" | "DEX" | "INT">;
    };
  } | null>;
  onSaveStateChange?: (state: {
    saving: boolean;
    savedBuildId?: string;
    message: { type: "success" | "error"; text: string } | null;
  }) => void;
  onTreeStatsChange?: (snapshot: PassiveTreeLiveSnapshot) => void;
}

const NODE_RADIUS: Record<CompactTreeNode["type"], number> = {
  start: 62,
  keystone: 74,
  notable: 52,
  jewel: 54,
  small: 30,
  ascendancy: 39,
};

const ATTR_COLORS: Record<string, string> = {
  STR: "#c24135",
  DEX: "#2e8b57",
  INT: "#3b6fc4",
};

const CLASS_START_NODE_NAMES: Record<string, string> = {
  witch: "WITCH",
  sorceress: "WITCH",
  warrior: "MARAUDER",
  ranger: "RANGER",
  huntress: "RANGER",
  mercenary: "DUELIST",
  duelist: "DUELIST",
  monk: "SIX",
  shadow: "SIX",
  druid: "TEMPLAR",
};

const CLASS_PRIMARY_ATTR: Record<string, "STR" | "DEX" | "INT"> = {
  witch: "INT",
  sorceress: "INT",
  warrior: "STR",
  ranger: "DEX",
  huntress: "DEX",
  mercenary: "STR",
  duelist: "DEX",
  monk: "INT",
  shadow: "DEX",
  druid: "INT",
};

function isAttributeChoiceNode(node: { name: string; stats: string[] }): boolean {
  return (
    node.name === "Attribute" ||
    node.stats.some((s) => /to any attribute/i.test(s))
  );
}

const LEGACY_ID_TO_EN_NAME: Record<string, string> = {
  "key-ci": "Chaos Inoculation",
  "key-eldritch": "Mind Over Matter",
  "key-acrobatics": "Acrobatics",
  "key-giants-blood": "Giant's Blood",
  "key-resolute": "Resolute Technique",
  "not-pure-energy": "Pure Energy",
  "not-lightning-rod": "Stormcharged",
};

async function loadSpriteSheet(
  basePath: string
): Promise<LoadedSpriteSheet | null> {
  try {
    const res = await fetch(`${basePath}.json`);
    if (!res.ok) return null;
    const json = (await res.json()) as SpriteSheetJson;
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("sprite load error"));
      img.src = `${basePath}.webp`;
    });
    return { image: img, frames: json.frames ?? {} };
  } catch {
    return null;
  }
}

function traceConnection(
  ctx: CanvasRenderingContext2D,
  a: EnrichedTreeNode,
  b: EnrichedTreeNode
) {
  const arcCenter =
    a.arcMap.get(b.id) ??
    b.arcMap.get(a.id) ??
    (a.group !== undefined &&
    a.group === b.group &&
    a.orbit !== undefined &&
    a.orbit > 0 &&
    a.orbit === b.orbit &&
    a.groupX !== undefined &&
    a.groupY !== undefined
      ? { cx: a.groupX, cy: a.groupY }
      : undefined);

  if (arcCenter) {
    const { cx, cy } = arcCenter;
    const rA = Math.hypot(a.x - cx, a.y - cy);
    const rB = Math.hypot(b.x - cx, b.y - cy);
    if (rA > 20 && Math.abs(rA - rB) < Math.max(48, rA * 0.12)) {
      const startAngle = Math.atan2(a.y - cy, a.x - cx);
      const endAngle = Math.atan2(b.y - cy, b.x - cx);
      let diff = endAngle - startAngle;
      while (diff <= -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      const anticlockwise = diff < 0;
      ctx.moveTo(a.x, a.y);
      ctx.arc(cx, cy, (rA + rB) / 2, startAngle, endAngle, anticlockwise);
      return;
    }
  }

  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
}

/**
 * BFS multi-origem: encontra o menor caminho de qualquer nó já alocado
 * (do mesmo domínio: árvore principal ou ascendência) até o nó alvo.
 */
function findShortestPathToTarget(
  targetId: string,
  allocated: Set<string>,
  adjacency: Map<string, Set<string>>,
  nodeMap: Map<string, EnrichedTreeNode>
): string[] {
  if (allocated.has(targetId)) return [];
  const targetNode = nodeMap.get(targetId);
  if (!targetNode) return [];
  const targetIsAsc = Boolean(targetNode.ascendancyId);

  const queue: string[] = [];
  const parent = new Map<string, string | null>();

  for (const id of allocated) {
    const n = nodeMap.get(id);
    if (!n) continue;
    if (Boolean(n.ascendancyId) !== targetIsAsc) continue;
    queue.push(id);
    parent.set(id, null);
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++]!;
    if (cur === targetId) {
      const path: string[] = [];
      let p: string | null | undefined = cur;
      while (p && !allocated.has(p)) {
        path.push(p);
        p = parent.get(p);
      }
      return path.reverse();
    }
    const neighbors = adjacency.get(cur);
    if (!neighbors) continue;
    for (const nxt of neighbors) {
      if (parent.has(nxt)) continue;
      const nxtNode = nodeMap.get(nxt);
      if (!nxtNode) continue;
      if (Boolean(nxtNode.ascendancyId) !== targetIsAsc) continue;
      // Não atravessa nós start de outras classes
      if (nxtNode.type === "start" && !allocated.has(nxt)) continue;
      parent.set(nxt, cur);
      queue.push(nxt);
    }
  }
  return [];
}

/**
 * Remove nós desconectados após desalocar um nó, mantendo apenas o que
 * continua alcançável a partir do início da Classe ou da Ascendência.
 */
function pruneDisconnected(
  candidate: Set<string>,
  roots: string[],
  adjacency: Map<string, Set<string>>
): Set<string> {
  const keep = new Set<string>();
  const queue: string[] = [];
  for (const r of roots) {
    if (candidate.has(r)) {
      keep.add(r);
      queue.push(r);
    }
  }
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++]!;
    const neighbors = adjacency.get(cur);
    if (!neighbors) continue;
    for (const nxt of neighbors) {
      if (candidate.has(nxt) && !keep.has(nxt)) {
        keep.add(nxt);
        queue.push(nxt);
      }
    }
  }
  return keep;
}

export function PassiveTreeViewer({
  allocatedNodeIds,
  ascendancyOrderPt,
  classId = "witch",
  ascendancyId = "blood-mage",
  classNamePt,
  ascendancyNamePt,
  readOnly = false,
  defaultEditMode = false,
  allowClassSwitch = false,
  isAuthenticated = false,
  initialSavedBuildId,
  initialBuildName = "",
  initialAttributeChoices,
  initialRimBonuses,
  extraExportData,
  onClassChange,
  onBuildNameChange,
  onRequestSaveToProfile,
  actionRef,
  onSaveStateChange,
  onTreeStatsChange,
}: PassiveTreeViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [treeData, setTreeData] = useState<CompactPassiveTreeFile | null>(null);
  const [ptbrDict, setPtbrDict] = useState<OfficialPtBrTreeDict | null>(null);
  const [loading, setLoading] = useState(true);
  const [spritesReadyTick, setSpritesReadyTick] = useState(0);

  const skillsActiveRef = useRef<LoadedSpriteSheet | null>(null);
  const skillsDisabledRef = useRef<LoadedSpriteSheet | null>(null);
  const frameSheetRef = useRef<LoadedSpriteSheet | null>(null);
  const groupBgRef = useRef<LoadedSpriteSheet | null>(null);
  const masteryActiveRef = useRef<LoadedSpriteSheet | null>(null);
  const masteryDisabledRef = useRef<LoadedSpriteSheet | null>(null);
  const classBgRef = useRef<LoadedSpriteSheet | null>(null);
  const clusterAnimRef = useRef<Map<string, number>>(new Map());
  const notableLinePulseRef = useRef<number>(0);
  const [animTick, setAnimTick] = useState(0);
  const rimIconsRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [selectedRimBonuses, setSelectedRimBonuses] = useState<Set<string>>(
    () => new Set(initialRimBonuses ?? [])
  );

  // Estado interativo de Classe / Ascendência / Edição / Tela Cheia
  const [selectedClassKey, setSelectedClassKey] = useState(classId.toLowerCase());
  const [selectedAscSlug, setSelectedAscSlug] = useState(
    defaultEditMode && !initialSavedBuildId ? "" : ascendancyId.toLowerCase()
  );
  const [showAscendancyOverlay, setShowAscendancyOverlay] = useState(
    initialSavedBuildId ? Boolean(ascendancyId) : !defaultEditMode
  );
  const [isEditMode, setIsEditMode] = useState(readOnly ? false : defaultEditMode);
  const [customAllocated, setCustomAllocated] = useState<Set<string> | null>(null);
  const [attributeChoices, setAttributeChoices] = useState<
    Record<string, "STR" | "DEX" | "INT">
  >(() => initialAttributeChoices ?? {});
  const [savedBuildId, setSavedBuildId] = useState<string | undefined>(
    initialSavedBuildId
  );
  const [buildFileName, setBuildFileName] = useState<string>(initialBuildName);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaveMsg, setProfileSaveMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [defaultAttrChoice, setDefaultAttrChoice] = useState<"STR" | "DEX" | "INT">(
    CLASS_PRIMARY_ATTR[classId.toLowerCase()] ?? "INT"
  );
  const [attrPickerNode, setAttrPickerNode] = useState<{
    node: EnrichedTreeNode;
    x: number;
    y: number;
  } | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [lastAddedToast, setLastAddedToast] = useState<{
    id: number;
    nodeName: string;
    pointsAdded: number;
    attrs: { str: number; dex: number; int: number };
    highlights: string[];
  } | null>(null);

  const [zoom, setZoom] = useState(0.145);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  const offsetRef = useRef(offset);
  zoomRef.current = zoom;
  offsetRef.current = offset;

  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0, moved: false });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const pinchStateRef = useRef<{
    dist: number;
    zoom: number;
    offsetX: number;
    offsetY: number;
    midX: number;
    midY: number;
  } | null>(null);
  const wasPinchingRef = useRef(false);
  const initialZoomAppliedRef = useRef(false);

  const [hoveredNode, setHoveredNode] = useState<EnrichedTreeNode | null>(null);
  const [selectedTouchNode, setSelectedTouchNode] =
    useState<EnrichedTreeNode | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);
  const [mobileStatsOpen, setMobileStatsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showOriginalEn, setShowOriginalEn] = useState(false);
  const [showAllocatedRoute, setShowAllocatedRoute] = useState(true);
  const [statsTab, setStatsTab] = useState<
    "all" | "gains" | "losses" | "offense" | "defense" | "utility"
  >("all");
  const [viewportTick, setViewportTick] = useState(0);

  // Sincroniza quando a variante/build muda
  useEffect(() => {
    setSelectedClassKey(classId.toLowerCase());
    onClassChange?.(classId.toLowerCase());
    setSelectedAscSlug(
      defaultEditMode && !initialSavedBuildId ? "" : ascendancyId.toLowerCase()
    );
    setShowAscendancyOverlay(
      initialSavedBuildId ? Boolean(ascendancyId) : !defaultEditMode
    );
    setDefaultAttrChoice(CLASS_PRIMARY_ATTR[classId.toLowerCase()] ?? "INT");
    setAttributeChoices(initialAttributeChoices ?? {});
    setSelectedRimBonuses(new Set(initialRimBonuses ?? []));
    setSavedBuildId(initialSavedBuildId);
    setBuildFileName(initialBuildName);
    setAttrPickerNode(null);
    setSelectedTouchNode(null);
    setSelectedTouchRimBonus(null);
    setCustomAllocated(null);
  }, [
    classId,
    ascendancyId,
    allocatedNodeIds,
    defaultEditMode,
    initialSavedBuildId,
    initialBuildName,
    initialAttributeChoices,
    initialRimBonuses,
  ]);

  // Trava scroll da página principal em tela cheia + tecla ESC para sair
  useEffect(() => {
    if (!isExpanded) {
      setMobileStatsOpen(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);
    setViewportTick((v) => v + 1);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isExpanded]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      setViewportTick((v) => v + 1);
      if (!initialZoomAppliedRef.current && el.clientWidth > 0) {
        initialZoomAppliedRef.current = true;
        if (el.clientWidth < 640) {
          const mobileZoom = Math.min(
            0.12,
            Math.max(0.075, el.clientWidth / 4200)
          );
          setZoom(mobileZoom);
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Listener nativo non-passive para wheel no Canvas: dá zoom no cursor e NUNCA rola a página principal
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const oldZoom = zoomRef.current;
      const oldOffset = offsetRef.current;
      const factor = e.deltaY < 0 ? 1.16 : 0.86;
      const nextZoom = Math.min(0.48, Math.max(0.024, oldZoom * factor));
      if (nextZoom === oldZoom) return;

      // Mantém o ponto sob o cursor fixo durante o zoom
      const wx = (cx - rect.width / 2 - oldOffset.x) / oldZoom;
      const wy = (cy - rect.height / 2 - oldOffset.y) / oldZoom;
      const nextOffset = {
        x: cx - rect.width / 2 - wx * nextZoom,
        y: cy - rect.height / 2 - wy * nextZoom,
      };
      setZoom(nextZoom);
      setOffset(nextOffset);
    };

    canvas.addEventListener("wheel", onNativeWheel, { passive: false });
    return () => {
      canvas.removeEventListener("wheel", onNativeWheel);
    };
  }, []);

  // Carrega a árvore oficial completa da GGG + dicionário oficial PT-BR da GGG em paralelo
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([
      fetch("/data/poe2-passive-tree.json").then((res) =>
        res.ok ? (res.json() as Promise<CompactPassiveTreeFile>) : null
      ),
      fetch("/data/poe2-passive-tree-ptbr.json")
        .then((res) =>
          res.ok ? (res.json() as Promise<OfficialPtBrTreeDict>) : null
        )
        .catch(() => null),
    ])
      .then(([data, ptbr]) => {
        if (!cancelled) {
          if (data) setTreeData(data);
          if (ptbr) setPtbrDict(ptbr);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Carrega spritesheets locais de public/data/tree-assets/
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      skillsActiveRef.current
        ? Promise.resolve(skillsActiveRef.current)
        : loadSpriteSheet("/data/tree-assets/skills"),
      skillsDisabledRef.current
        ? Promise.resolve(skillsDisabledRef.current)
        : loadSpriteSheet("/data/tree-assets/skills-disabled"),
      frameSheetRef.current
        ? Promise.resolve(frameSheetRef.current)
        : loadSpriteSheet("/data/tree-assets/frame"),
      groupBgRef.current
        ? Promise.resolve(groupBgRef.current)
        : loadSpriteSheet("/data/tree-assets/group-background"),
      masteryActiveRef.current
        ? Promise.resolve(masteryActiveRef.current)
        : loadSpriteSheet("/data/tree-assets/mastery-effect-active"),
      masteryDisabledRef.current
        ? Promise.resolve(masteryDisabledRef.current)
        : loadSpriteSheet("/data/tree-assets/mastery-effect-disabled"),
      loadSpriteSheet(`/data/tree-assets/background-${selectedClassKey}`),
    ]).then(([active, disabled, frame, groupBg, masteryActive, masteryDisabled, classBg]) => {
      if (cancelled) return;
      if (active) skillsActiveRef.current = active;
      if (disabled) skillsDisabledRef.current = disabled;
      if (frame) frameSheetRef.current = frame;
      if (groupBg) groupBgRef.current = groupBg;
      if (masteryActive) masteryActiveRef.current = masteryActive;
      if (masteryDisabled) masteryDisabledRef.current = masteryDisabled;
      classBgRef.current = classBg;
      setSpritesReadyTick((t) => t + 1);
    });

    return () => {
      cancelled = true;
    };
  }, [selectedClassKey]);

  // Carrega os 17 ícones locais dos bônus de campanha ao redor do aro central
  useEffect(() => {
    let cancelled = false;
    const uniqueFiles = [...new Set(CENTRAL_RIM_BONUSES.map((b) => b.iconFile))];
    let loaded = 0;

    for (const file of uniqueFiles) {
      if (rimIconsRef.current.has(file)) {
        loaded++;
        continue;
      }
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        rimIconsRef.current.set(file, img);
        loaded++;
        if (loaded === uniqueFiles.length) {
          setSpritesReadyTick((t) => t + 1);
        }
      };
      img.src = `/data/tree-assets/bonus/${file}`;
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const activeClassInfo = useMemo(() => {
    return treeData?.classes?.find((c) => c.key === selectedClassKey);
  }, [treeData, selectedClassKey]);

  const activeAscInfo = useMemo(() => {
    if (!activeClassInfo || !selectedAscSlug) return undefined;
    return activeClassInfo.ascendancies.find((a) => a.slug === selectedAscSlug);
  }, [activeClassInfo, selectedAscSlug]);

  const displayClassPt =
    selectedClassKey === classId.toLowerCase() && classNamePt
      ? classNamePt
      : translateClassNamePt(selectedClassKey);

  const activeAscDisplayPt =
    selectedAscSlug === ascendancyId.toLowerCase() && ascendancyNamePt
      ? ascendancyNamePt
      : activeAscInfo
        ? translateAscendancyNamePt(activeAscInfo.name)
        : undefined;

  // Posições calculadas dos 19 bônus permanentes ao redor do aro central
  const rimBonusNodes = useMemo(() => {
    return CENTRAL_RIM_BONUSES.map((b) => {
      const rad = (b.angleDeg * Math.PI) / 180;
      return {
        ...b,
        x: Math.round(CENTRAL_RIM_RADIUS * Math.cos(rad)),
        y: Math.round(CENTRAL_RIM_RADIUS * Math.sin(rad)),
      };
    });
  }, []);

  const [hoveredRimBonus, setHoveredRimBonus] = useState<
    (typeof rimBonusNodes)[number] | null
  >(null);
  const [selectedTouchRimBonus, setSelectedTouchRimBonus] = useState<
    (typeof rimBonusNodes)[number] | null
  >(null);

  // Nós ativos: árvore principal + (opcionalmente) nós da Ascendência transladados para o centro (0, 0)
  // Aplica automaticamente os skillOverrides oficiais da Classe base e da Ascendência (ex: Witch vs Sorceress, Abyssal Lich)
  // e garante encaixe exato dentro do medalhão central para todas as 27 Ascendências (incluindo Oracle, Shaman, Master at Arms, etc.)
  const enrichedNodes = useMemo<EnrichedTreeNode[]>(() => {
    if (!treeData) return [];

    const activeAscGraphId =
      activeAscInfo?.baseAscendancyId ?? activeAscInfo?.id;
    const overridesDict = treeData.skillOverrides ?? {};
    const classOverrides = activeClassInfo?.overridePairs ?? {};
    const ascOverrides = activeAscInfo?.overridePairs ?? {};

    // Translação oficial 1:1 da GGG (pathofexile2.com):
    // originX/originY já é exatamente ascStartNode + (offsetX, offsetY) -> startR = 1332 em todas as 27 Ascendências
    const ox = activeAscInfo?.originX ?? 0;
    const oy = activeAscInfo?.originY ?? 0;

    const list: EnrichedTreeNode[] = [];
    for (const n of treeData.nodes) {
      const isAscNode = Boolean(n.ascendancyId);
      if (isAscNode) {
        if (!showAscendancyOverlay || n.ascendancyId !== activeAscGraphId) {
          continue;
        }
      }

      // Resolve override específico da Classe Base ou da Ascendência (ex: Witch, Huntress, Monk, Abyssal Lich)
      const overrideKey = isAscNode
        ? ascOverrides[n.id]
        : classOverrides[n.id];
      const overrideData = overrideKey ? overridesDict[overrideKey] : undefined;

      const resolvedName = overrideData?.name ?? n.name;
      const resolvedIcon = overrideData?.icon ?? n.icon;
      const resolvedStats = overrideData?.stats ?? n.stats;
      const resolvedAscName =
        isAscNode && activeAscInfo ? activeAscInfo.name : n.ascendancy;

      const dx = isAscNode ? -ox : 0;
      const dy = isAscNode ? -oy : 0;

      const arcMap = new Map<string, { cx: number; cy: number }>();
      for (const [targetId, cx, cy] of n.arcs ?? []) {
        arcMap.set(targetId, { cx: cx + dx, cy: cy + dy });
      }

      const officialNamePt =
        (overrideKey ? ptbrDict?.overrideNames[overrideKey] : undefined) ??
        ptbrDict?.nodeNames[n.id];
      const officialStatsPt =
        (overrideKey ? ptbrDict?.overrideStats[overrideKey] : undefined) ??
        ptbrDict?.nodeStats[n.id];

      list.push({
        ...n,
        // Mantém sempre o gameId do nó base da árvore (ex.: sorcerer_start2),
        // pois o cliente do PoE 2 não reconhece gameIds de skillOverrides no .build.
        gameId: n.gameId,
        name: resolvedName,
        icon: resolvedIcon,
        stats: resolvedStats,
        ascendancy: resolvedAscName,
        isNotable: overrideData?.isNotable ?? n.isNotable,
        x: n.x + dx,
        y: n.y + dy,
        groupX: n.groupX !== undefined ? n.groupX + dx : undefined,
        groupY: n.groupY !== undefined ? n.groupY + dy : undefined,
        namePt: officialNamePt ?? translatePassiveNodeNamePt(resolvedName),
        ascendancyPt: resolvedAscName
          ? translateAscendancyNamePt(resolvedAscName)
          : undefined,
        statsPt: officialStatsPt ?? resolvedStats.map(translatePassiveStatPt),
        arcMap,
      });
    }

    return list;
  }, [treeData, ptbrDict, activeClassInfo, activeAscInfo, showAscendancyOverlay]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, EnrichedTreeNode>();
    for (const n of enrichedNodes) map.set(n.id, n);
    return map;
  }, [enrichedNodes]);

  // Adjacência bidirecional + arestas deduplicadas
  const { adjacency, uniqueEdges } = useMemo(() => {
    const adj = new Map<string, Set<string>>();
    const seen = new Set<string>();
    const edges: [EnrichedTreeNode, EnrichedTreeNode][] = [];

    for (const n of enrichedNodes) adj.set(n.id, new Set());

    for (const node of enrichedNodes) {
      for (const targetId of node.out) {
        const target = nodeMap.get(targetId);
        if (!target) continue;
        // Separa grafo da árvore principal do grafo da ascendência
        if (Boolean(node.ascendancyId) !== Boolean(target.ascendancyId)) {
          continue;
        }
        adj.get(node.id)!.add(target.id);
        adj.get(target.id)!.add(node.id);

        const key =
          node.id < target.id
            ? `${node.id}:${target.id}`
            : `${target.id}:${node.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        edges.push([node, target]);
      }
    }
    return { adjacency: adj, uniqueEdges: edges };
  }, [enrichedNodes, nodeMap]);

  // Identifica os 12 nós iniciais (2 encaixados em cada trevo de classe) para renderizá-los no tamanho exato do encaixe
  const startingSkillIds = useMemo(() => {
    const ids = new Set<string>();
    for (const n of enrichedNodes) {
      if (n.type !== "start") continue;
      for (const tid of adjacency.get(n.id) ?? []) {
        const target = nodeMap.get(tid);
        if (target && !target.ascendancyId) ids.add(tid);
      }
    }
    return ids;
  }, [enrichedNodes, adjacency, nodeMap]);

  // Raízes obrigatórias (start da classe selecionada + start da ascendência ativa)
  const rootNodeIds = useMemo(() => {
    const roots: string[] = [];
    const startName = CLASS_START_NODE_NAMES[selectedClassKey]?.toLowerCase();
    const activeAscGraphId =
      activeAscInfo?.baseAscendancyId ?? activeAscInfo?.id;
    for (const n of enrichedNodes) {
      if (n.type === "start" && startName && n.name.toLowerCase() === startName) {
        roots.push(n.id);
      }
      if (n.isAscendancyStart && n.ascendancyId === activeAscGraphId) {
        roots.push(n.id);
      }
    }
    return roots;
  }, [enrichedNodes, selectedClassKey, activeAscInfo]);

  const baseAllocatedSet = useMemo(() => {
    const set = new Set<string>(rootNodeIds);
    if (!enrichedNodes.length) return set;

    const byNameLower = new Map<string, string>();
    const byGameId = new Map<string, string>();
    for (const n of enrichedNodes) {
      if (n.gameId) byGameId.set(n.gameId, n.id);
      if (n.type === "keystone" || n.type === "notable" || n.type === "start") {
        byNameLower.set(n.name.toLowerCase(), n.id);
      }
    }

    for (const rawId of allocatedNodeIds) {
      if (nodeMap.has(rawId)) {
        set.add(rawId);
      } else {
        const normalizedGameId = normalizeOfficialPassiveGameId(rawId);
        const matchedByGame = byGameId.get(normalizedGameId) ?? byGameId.get(rawId);
        if (matchedByGame) {
          set.add(matchedByGame);
        } else if (LEGACY_ID_TO_EN_NAME[rawId]) {
          const mapped = byNameLower.get(LEGACY_ID_TO_EN_NAME[rawId].toLowerCase());
          if (mapped) set.add(mapped);
        }
      }
    }
    return set;
  }, [allocatedNodeIds, enrichedNodes, nodeMap, rootNodeIds]);

  const allocatedSet = customAllocated ?? baseAllocatedSet;

  // Nós imediatamente alcançáveis (próximos passos possíveis a partir da rota alocada)
  const canAllocateSet = useMemo(() => {
    const nextSet = new Set<string>();
    for (const id of allocatedSet) {
      const neighbors = adjacency.get(id);
      if (!neighbors) continue;
      for (const nxt of neighbors) {
        if (allocatedSet.has(nxt)) continue;
        const n = nodeMap.get(nxt);
        if (!n || n.type === "start") continue;
        nextSet.add(nxt);
      }
    }
    return nextSet;
  }, [allocatedSet, adjacency, nodeMap]);

  const activeInspectNode = hoveredNode ?? selectedTouchNode;

  // Preview dinâmico da menor rota ao passar o mouse (desktop) ou selecionar um nó (mobile)
  const previewPath = useMemo(() => {
    if (!isEditMode || !activeInspectNode) return [];
    if (allocatedSet.has(activeInspectNode.id)) return [];
    if (activeInspectNode.type === "start") return [];
    return findShortestPathToTarget(
      activeInspectNode.id,
      allocatedSet,
      adjacency,
      nodeMap
    );
  }, [isEditMode, activeInspectNode, allocatedSet, adjacency, nodeMap]);

  const previewSet = useMemo(() => new Set(previewPath), [previewPath]);

  const searchMatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return new Set<string>();
    return new Set(
      enrichedNodes
        .filter((n) =>
          `${n.namePt} ${n.name} ${n.ascendancyPt ?? ""} ${n.ascendancy ?? ""} ${n.statsPt.join(" ")} ${n.stats.join(" ")}`
            .toLowerCase()
            .includes(q)
        )
        .map((n) => n.id)
    );
  }, [searchTerm, enrichedNodes]);

  const summary = useMemo(() => {
    let mainPoints = 0;
    let ascPoints = 0;
    const keystones: EnrichedTreeNode[] = [];
    const notables: EnrichedTreeNode[] = [];
    const ascNodes: EnrichedTreeNode[] = [];
    const sources: NodeStatSource[] = [];

    for (const id of allocatedSet) {
      const node = nodeMap.get(id);
      if (!node) continue;
      if (node.type !== "start" && !node.isAscendancyStart) {
        if (node.ascendancyId) ascPoints += 1;
        else mainPoints += 1;

        const isAttr = isAttributeChoiceNode(node);
        sources.push({
          id: node.id,
          isAttributeChoice: isAttr,
          chosenAttr: isAttr
            ? (attributeChoices[node.id] ?? defaultAttrChoice)
            : undefined,
          statsEn: node.stats,
          statsPt: node.statsPt,
        });
      }
      if (node.type === "keystone") keystones.push(node);
      else if (node.type === "ascendancy" && node.isNotable) ascNodes.push(node);
      else if (node.type === "notable") notables.push(node);
    }

    // Inclui os bônus permanentes de campanha marcados no aro central
    const activeRimList = CENTRAL_RIM_BONUSES.filter((b) =>
      selectedRimBonuses.has(b.id)
    );
    for (const b of activeRimList) {
      sources.push({
        id: `rim:${b.id}`,
        statsEn: b.statsEn,
        statsPt: b.statsPt,
      });
    }

    const statsSummary = computeTreeStatsSummary(
      sources,
      {
        baseStr: activeClassInfo?.baseStr ?? 7,
        baseDex: activeClassInfo?.baseDex ?? 7,
        baseInt: activeClassInfo?.baseInt ?? 7,
      },
      showOriginalEn
    );

    return {
      str: statsSummary.attributes.totalStr,
      dex: statsSummary.attributes.totalDex,
      int: statsSummary.attributes.totalInt,
      attributes: statsSummary.attributes,
      statsSummary,
      mainPoints,
      ascPoints,
      rimCount: activeRimList.length,
      activeRimList,
      keystones,
      notables,
      ascNodes,
    };
  }, [
    allocatedSet,
    nodeMap,
    activeClassInfo,
    attributeChoices,
    defaultAttrChoice,
    selectedRimBonuses,
    showOriginalEn,
  ]);

  // Prévia ao vivo de Ganho e Perda ao passar o mouse (desktop) ou selecionar um nó (mobile) no Modo Edição
  const hoverDelta = useMemo(() => {
    if (!isEditMode || !activeInspectNode || activeInspectNode.type === "start") {
      return null;
    }

    if (allocatedSet.has(activeInspectNode.id)) {
      if (rootNodeIds.includes(activeInspectNode.id)) return null;
      const next = new Set(allocatedSet);
      next.delete(activeInspectNode.id);
      const pruned = pruneDisconnected(next, rootNodeIds, adjacency);
      const removedSources: NodeStatSource[] = [];
      for (const id of allocatedSet) {
        if (pruned.has(id)) continue;
        const n = nodeMap.get(id);
        if (!n || n.type === "start" || n.isAscendancyStart) continue;
        const isAttr = isAttributeChoiceNode(n);
        removedSources.push({
          id: n.id,
          isAttributeChoice: isAttr,
          chosenAttr: isAttr
            ? (attributeChoices[n.id] ?? defaultAttrChoice)
            : undefined,
          statsEn: n.stats,
          statsPt: n.statsPt,
        });
      }
      if (!removedSources.length) return null;
      return computeDeltaPreview(removedSources, "refund", showOriginalEn);
    }

    const idsToAdd =
      activeInspectNode.isBlighted || activeInspectNode.type === "jewel"
        ? [activeInspectNode.id]
        : previewPath;
    if (!idsToAdd.length) return null;

    const addSources: NodeStatSource[] = [];
    for (const id of idsToAdd) {
      const n = nodeMap.get(id);
      if (!n || n.type === "start" || n.isAscendancyStart) continue;
      const isAttr = isAttributeChoiceNode(n);
      addSources.push({
        id: n.id,
        isAttributeChoice: isAttr,
        chosenAttr: isAttr
          ? (attributeChoices[n.id] ?? defaultAttrChoice)
          : undefined,
        statsEn: n.stats,
        statsPt: n.statsPt,
      });
    }
    if (!addSources.length) return null;
    return computeDeltaPreview(addSources, "allocate", showOriginalEn);
  }, [
    isEditMode,
    activeInspectNode,
    allocatedSet,
    rootNodeIds,
    adjacency,
    nodeMap,
    attributeChoices,
    defaultAttrChoice,
    previewPath,
    showOriginalEn,
  ]);

  const focusOnWorld = useCallback(
    (wx: number, wy: number, targetZoom: number) => {
      setZoom(targetZoom);
      setOffset({ x: -wx * targetZoom, y: -wy * targetZoom });
    },
    []
  );

  const focusCenter = useCallback(() => {
    const cw = containerRef.current?.clientWidth ?? 1024;
    const targetZoom =
      cw < 640 ? Math.min(0.12, Math.max(0.075, cw / 4200)) : 0.145;
    focusOnWorld(0, 0, targetZoom);
  }, [focusOnWorld]);

  const focusOverview = useCallback(() => {
    const cw = containerRef.current?.clientWidth ?? 1024;
    const targetZoom =
      cw < 640 ? Math.min(0.036, Math.max(0.024, cw / 14500)) : 0.042;
    focusOnWorld(0, -1400, targetZoom);
  }, [focusOnWorld]);

  const handleToggleNode = useCallback(
    (node: EnrichedTreeNode, screenPos?: { x: number; y: number }) => {
      if (!isEditMode) return;
      if (rootNodeIds.includes(node.id) || node.type === "start") return;

      const isAttrNode = isAttributeChoiceNode(node);
      const next = new Set(allocatedSet);

      if (next.has(node.id)) {
        // Se for um nó de Atributo (+5) já alocado, abre o seletor para trocar FOR/DES/INT ou remover
        if (isAttrNode && screenPos) {
          setAttrPickerNode({ node, x: screenPos.x, y: screenPos.y });
          return;
        }
        // Desaloca o nó e poda nós desconectados da raiz
        next.delete(node.id);
        const pruned = pruneDisconnected(next, rootNodeIds, adjacency);
        setAttrPickerNode(null);
        setCustomAllocated(pruned);
      } else {
        // Nós flutuantes (Anoint / Blighted ou Joias livres) podem ser marcados diretamente sem rota ligada
        if (node.isBlighted || node.type === "jewel") {
          next.add(node.id);
          setAttrPickerNode(null);
          setCustomAllocated(next);
          return;
        }
        // Aloca o menor caminho até o nó clicado
        const path = findShortestPathToTarget(
          node.id,
          allocatedSet,
          adjacency,
          nodeMap
        );
        if (path.length > 0) {
          let addedNotable = false;
          let addStr = 0;
          let addDex = 0;
          let addInt = 0;
          const addedStats: string[] = [];
          const newChoices: Record<string, "STR" | "DEX" | "INT"> = {};

          for (const pid of path) {
            next.add(pid);
            const pn = nodeMap.get(pid);
            if (!pn) continue;
            if (pn.type === "notable" || pn.type === "keystone" || pn.isNotable) {
              addedNotable = true;
            }
            const pnIsAttr = isAttributeChoiceNode(pn);
            if (pnIsAttr) {
              const resolvedAttr = attributeChoices[pid] ?? defaultAttrChoice;
              if (!attributeChoices[pid]) {
                newChoices[pid] = defaultAttrChoice;
              }
              if (resolvedAttr === "STR") addStr += 5;
              if (resolvedAttr === "DEX") addDex += 5;
              if (resolvedAttr === "INT") addInt += 5;
            } else {
              const delta = extractAttributeDeltaFromEnStats(pn.stats);
              addStr += delta.str;
              addDex += delta.dex;
              addInt += delta.int;
            }
            for (const st of pn.statsPt) {
              if (addedStats.length < 4 && !addedStats.includes(st)) {
                addedStats.push(st);
              }
            }
          }
          if (Object.keys(newChoices).length > 0) {
            setAttributeChoices((prev) => ({ ...prev, ...newChoices }));
          }
          if (addedNotable) {
            notableLinePulseRef.current = performance.now();
          }
          setLastAddedToast({
            id: Date.now(),
            nodeName: showOriginalEn ? node.name : node.namePt,
            pointsAdded: path.length,
            attrs: { str: addStr, dex: addDex, int: addInt },
            highlights: addedStats,
          });
          setCustomAllocated(next);
          // Se o nó clicado for um nó de Atributo (+5), abre o seletor rápido de FOR / DES / INT
          if (isAttrNode && screenPos) {
            setAttrPickerNode({ node, x: screenPos.x, y: screenPos.y });
          } else {
            setAttrPickerNode(null);
          }
        }
      }
    },
    [
      isEditMode,
      rootNodeIds,
      allocatedSet,
      adjacency,
      nodeMap,
      showOriginalEn,
      attributeChoices,
      defaultAttrChoice,
    ]
  );

  const handleSelectNodeAttribute = (
    nodeId: string,
    attr: "STR" | "DEX" | "INT"
  ) => {
    setAttributeChoices((prev) => ({ ...prev, [nodeId]: attr }));
    setAttrPickerNode(null);
    const labelPt =
      attr === "STR"
        ? "+5 Força (STR)"
        : attr === "DEX"
          ? "+5 Destreza (DEX)"
          : "+5 Inteligência (INT)";
    setLastAddedToast({
      id: Date.now(),
      nodeName: labelPt,
      pointsAdded: 1,
      attrs: {
        str: attr === "STR" ? 5 : 0,
        dex: attr === "DEX" ? 5 : 0,
        int: attr === "INT" ? 5 : 0,
      },
      highlights: [labelPt],
    });
  };

  const handleRefundFromPicker = (nodeId: string) => {
    const next = new Set(allocatedSet);
    next.delete(nodeId);
    const pruned = pruneDisconnected(next, rootNodeIds, adjacency);
    setAttrPickerNode(null);
    setCustomAllocated(pruned);
  };

  // Oculta o aviso flutuante de atributo/habilidade adicionada após 3.5s
  useEffect(() => {
    if (!lastAddedToast) return;
    const t = setTimeout(() => setLastAddedToast(null), 3500);
    return () => clearTimeout(t);
  }, [lastAddedToast]);

  const handleClearPoints = () => {
    setIsEditMode(true);
    setShowAllocatedRoute(true);
    setCustomAllocated(new Set(rootNodeIds));
  };

  const getBuildExportParams = (override?: {
    name?: string;
    buildMode?: Poe2BuildMode;
    progressionStatus?: Poe2ProgressionStatus;
  }): BuildExportParams => {
    const classNameEn = activeClassInfo?.name ?? selectedClassKey;
    const ascNameEn = showAscendancyOverlay ? activeAscInfo?.name : undefined;
    const defaultTitle = ascNameEn
      ? `${displayClassPt} — ${activeAscDisplayPt}`
      : displayClassPt;
    const explicitName = (override?.name ?? buildFileName).trim();
    const buildTitle = explicitName || defaultTitle;

    const byGameIdMap = new Map<string, EnrichedTreeNode>();
    for (const n of enrichedNodes) {
      if (n.gameId) byGameIdMap.set(n.gameId, n);
    }

    const mapNodeIdsToExport = (
      ids: string[],
      attrMap?: Record<string, "STR" | "DEX" | "INT">
    ) =>
      ids
        .filter((id) => !rootNodeIds.includes(id))
        .map((id) => {
          const direct = nodeMap.get(id);
          if (direct) return { rawKey: id, node: direct };
          const norm = normalizeOfficialPassiveGameId(id);
          const byGame = byGameIdMap.get(norm) ?? byGameIdMap.get(id);
          return byGame ? { rawKey: id, node: byGame } : null;
        })
        .filter(
          (entry): entry is { rawKey: string; node: EnrichedTreeNode } =>
            Boolean(entry) &&
            entry!.node.type !== "start" &&
            !entry!.node.isAscendancyStart
        )
        .map(({ rawKey, node: n }) => {
          const isAttr = isAttributeChoiceNode(n);
          return {
            id: n.id,
            gameId: n.gameId,
            name: n.name,
            isAttributeChoice: isAttr,
            chosenAttr: isAttr
              ? (attrMap?.[rawKey] ??
                attrMap?.[n.id] ??
                (n.gameId ? attrMap?.[n.gameId] : undefined) ??
                attributeChoices[n.id] ??
                defaultAttrChoice)
              : undefined,
          };
        });

    const liveAllocatedIds = [...allocatedSet].filter(
      (id) => !rootNodeIds.includes(id)
    );
    const nodes = mapNodeIdsToExport(liveAllocatedIds, attributeChoices);

    // Garante que o ato ativo em `actStages` sempre reflita o estado AO VIVO da árvore
    // (evitando snapshot desatualizado após cliques na árvore antes de salvar/baixar).
    const activeActKey = extraExportData?.activeAct;
    const syncedActStages = extraExportData?.actStages
      ? { ...extraExportData.actStages }
      : undefined;
    if (activeActKey && syncedActStages) {
      const existingStage = syncedActStages[activeActKey] ?? { gearSlots: [] };
      syncedActStages[activeActKey] = {
        ...existingStage,
        allocatedNodeIds: liveAllocatedIds,
        ...(Object.keys(attributeChoices).length > 0
          ? { attributeChoices: { ...attributeChoices } }
          : {}),
      };
    }

    return {
      buildName: buildTitle,
      customFileName: explicitName || undefined,
      classNameEn,
      ascendancyNameEn: ascNameEn,
      author: "PoE2 GuiaBuild",
      link: typeof window !== "undefined" ? window.location.href : undefined,
      description: `Pontos: ${summary.mainPoints}/122 | Asc: ${summary.ascPoints}/8 | FOR ${summary.attributes.totalStr} / DES ${summary.attributes.totalDex} / INT ${summary.attributes.totalInt}`,
      nodes,
      skills: extraExportData?.skills,
      inventorySlots: extraExportData?.inventorySlots,
      activeAct: activeActKey,
      actStages: syncedActStages,
      buildMode: override?.buildMode ?? extraExportData?.buildMode,
      progressionStatus:
        override?.progressionStatus ?? extraExportData?.progressionStatus,
      resolveStageNodes: mapNodeIdsToExport,
    };
  };

  const handleDownloadBuildFile = () => {
    try {
      const params = getBuildExportParams();
      const { filename, passiveCount, isZip, actCount } =
        downloadPoe2BuildFile(params);
      setProfileSaveMsg(null);
      setLastAddedToast({
        id: Date.now(),
        nodeName: isZip
          ? `ZIP salvo: ${filename} (${actCount} ${actCount === 1 ? "ato" : "atos"})`
          : `Arquivo salvo: ${filename}`,
        pointsAdded: passiveCount,
        attrs: { str: 0, dex: 0, int: 0 },
        highlights: [
          isZip
            ? "Extraia os arquivos .build de cada ato para: Documentos\\My Games\\Path of Exile 2\\BuildPlanner\\"
            : "Copie para: Documentos\\My Games\\Path of Exile 2\\BuildPlanner\\",
        ],
      });
    } catch (error) {
      setProfileSaveMsg({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível exportar a build.",
      });
    }
  };

  useEffect(() => {
    onSaveStateChange?.({
      saving: savingProfile,
      savedBuildId,
      message: profileSaveMsg,
    });
  }, [savingProfile, savedBuildId, profileSaveMsg, onSaveStateChange]);

  useEffect(() => {
    if (!onTreeStatsChange) return;
    const ascSlug = showAscendancyOverlay
      ? (activeAscInfo?.slug ?? selectedAscSlug)
      : selectedAscSlug;
    onTreeStatsChange({
      classId: selectedClassKey,
      ascendancyId: ascSlug,
      ascendancyNamePt: ascSlug
        ? translateAscendancyNamePt(activeAscInfo?.name ?? ascSlug)
        : "",
      mainPoints: summary.mainPoints,
      ascPoints: summary.ascPoints,
      rimCount: summary.rimCount,
      keystones: summary.keystones.map((n) =>
        translatePassiveNodeNamePt(n.name)
      ),
      notables: summary.notables.map((n) =>
        translatePassiveNodeNamePt(n.name)
      ),
      str: summary.str,
      dex: summary.dex,
      int: summary.int,
      statsSummary: summary.statsSummary,
    });
  }, [
    onTreeStatsChange,
    selectedClassKey,
    selectedAscSlug,
    showAscendancyOverlay,
    activeAscInfo,
    summary,
    ptbrDict,
  ]);

  const handleSaveToProfile = async (override?: {
    name?: string;
    buildMode?: Poe2BuildMode;
    progressionStatus?: Poe2ProgressionStatus;
    conflictAction?: "update" | "keep_both";
  }): Promise<{
    ok: boolean;
    conflict?: {
      message: string;
      conflicts: Array<{
        existingId: string;
        existingName: string;
        existingFileName: string;
      }>;
    };
  }> => {
    if (!isAuthenticated) {
      setProfileSaveMsg({
        type: "error",
        text: "Faça login para salvar builds no seu perfil.",
      });
      return { ok: false };
    }

    const cleanName = (override?.name ?? buildFileName).trim();
    if (cleanName.length < 2) {
      setProfileSaveMsg({
        type: "error",
        text: "Informe um nome para a build (mínimo de 2 caracteres) antes de salvar no perfil.",
      });
      return { ok: false };
    }

    if (override?.name && override.name !== buildFileName) {
      setBuildFileName(cleanName);
      onBuildNameChange?.(cleanName);
    }

    setSavingProfile(true);
    setProfileSaveMsg(null);
    try {
      const params = getBuildExportParams({
        ...override,
        name: cleanName,
      });
      const { filename, content } = serializePoe2BuildFile(params);
      const rawBuildJson = JSON.parse(content);
      const allocatedIds = [...allocatedSet].filter(
        (id) => !rootNodeIds.includes(id)
      );

      const endpoint = savedBuildId
        ? `/api/profile/builds/${savedBuildId}`
        : "/api/profile/builds";
      const method = savedBuildId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          fileName: filename,
          classId: selectedClassKey,
          ascendancyId: showAscendancyOverlay
            ? (activeAscInfo?.slug ?? selectedAscSlug)
            : "",
          allocatedNodeIds: allocatedIds,
          attributeChoices,
          rimBonuses: [...selectedRimBonuses],
          rawBuildJson,
          ...(override?.conflictAction
            ? { conflictAction: override.conflictAction }
            : {}),
        }),
      });
      const data = await res.json();

      if (res.status === 409 && data.conflict) {
        return {
          ok: false,
          conflict: {
            message:
              data.error ??
              `Já existe uma build chamada "${cleanName}" no seu perfil. Deseja atualizar?`,
            conflicts: Array.isArray(data.conflicts) ? data.conflicts : [],
          },
        };
      }

      if (!res.ok) {
        setProfileSaveMsg({
          type: "error",
          text: data.error ?? "Não foi possível salvar no perfil.",
        });
        return { ok: false };
      }

      if (data.build?.id) {
        setSavedBuildId(data.build.id);
      }
      const savedFinalName =
        typeof data.build?.name === "string" ? data.build.name : cleanName;
      if (savedFinalName !== buildFileName) {
        setBuildFileName(savedFinalName);
        onBuildNameChange?.(savedFinalName);
      }
      const modeLabel =
        params.buildMode === "progression"
          ? params.progressionStatus === "completed"
            ? " (Sequência até Endgame concluída)"
            : " (Sequência em andamento — você pode continuar editando até o Endgame)"
          : "";
      setProfileSaveMsg({
        type: "success",
        text:
          savedBuildId || data.updatedExisting
            ? `Build "${savedFinalName}" atualizada no seu perfil!${modeLabel}`
            : `Build "${savedFinalName}" salva no seu perfil!${modeLabel}`,
      });
      return { ok: true };
    } catch {
      setProfileSaveMsg({
        type: "error",
        text: "Erro de comunicação ao salvar no perfil.",
      });
      return { ok: false };
    } finally {
      setSavingProfile(false);
    }
  };

  if (actionRef) {
    actionRef.current = {
      saveToProfile: handleSaveToProfile,
      downloadBuild: handleDownloadBuildFile,
      getTreeSnapshot: () => ({
        allocatedNodeIds: [...allocatedSet].filter(
          (id) => !rootNodeIds.includes(id)
        ),
        attributeChoices: { ...attributeChoices },
      }),
    };
  }

  const handleCopyBuildIds = async () => {
    if (!isAuthenticated) {
      setProfileSaveMsg({
        type: "error",
        text: "Faça login para copiar o conteúdo .build.",
      });
      return;
    }
    try {
      const { content } = serializeGamePoe2BuildFile(getBuildExportParams());
      await navigator.clipboard.writeText(content);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch (error) {
      setProfileSaveMsg({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível copiar o arquivo .build.",
      });
    }
  };

  // Resolve passivas pequenas e notáveis de cada um dos 435 clusters (435/435 têm ambos):
  // Regra exata: só acende a animação do cluster se 1+ passiva pequena DO PRÓPRIO cluster E 1+ notável estiverem marcados
  const resolvedMasteryEffects = useMemo(() => {
    const raw = treeData?.masteryEffects ?? [];
    if (!raw.length || !enrichedNodes.length) return [];

    const mainSmalls = enrichedNodes.filter(
      (n) => !n.ascendancyId && n.type === "small"
    );
    const mainNotables = enrichedNodes.filter(
      (n) => !n.ascendancyId && (n.type === "notable" || n.isNotable)
    );

    return raw.map((m) => {
      const smallSet = new Set<string>(
        m.nodeIds.filter((id) => nodeMap.get(id)?.type === "small")
      );
      if (smallSet.size === 0) {
        for (const n of mainSmalls) {
          if (Math.hypot(n.x - m.x, n.y - m.y) <= 420) {
            smallSet.add(n.id);
          }
        }
      }

      const notableSet = new Set<string>(m.notableIds);
      for (const sid of smallSet) {
        for (const nb of adjacency.get(sid) ?? []) {
          const n = nodeMap.get(nb);
          if (n && !n.ascendancyId && (n.type === "notable" || n.isNotable)) {
            notableSet.add(n.id);
          }
        }
      }
      if (notableSet.size === 0) {
        for (const n of mainNotables) {
          if (Math.hypot(n.x - m.x, n.y - m.y) <= 520) {
            notableSet.add(n.id);
          }
        }
      }
      return {
        ...m,
        resolvedSmallIds: [...smallSet],
        resolvedNotableIds: [...notableSet],
      };
    });
  }, [treeData, enrichedNodes, adjacency, nodeMap]);

  // Só ativa a animação do cluster quando >= 1 passiva pequena do cluster E >= 1 notável do cluster estão alocados
  const completedClusterIds = useMemo(() => {
    const done = new Set<string>();
    const activeAlloc = showAllocatedRoute ? allocatedSet : new Set<string>();
    for (const m of resolvedMasteryEffects) {
      const hasNotable =
        m.resolvedNotableIds.length > 0 &&
        m.resolvedNotableIds.some((id) => activeAlloc.has(id));
      const hasSmall =
        m.resolvedSmallIds.length === 0 ||
        m.resolvedSmallIds.some((id) => activeAlloc.has(id));
      if (hasNotable && hasSmall) {
        done.add(m.id);
      }
    }
    return done;
  }, [resolvedMasteryEffects, allocatedSet, showAllocatedRoute]);

  // Loop suave de animação para fade-in + pulsação dos clusters e fluxo luminoso nas linhas ao adicionar Notáveis
  useEffect(() => {
    const hasPulse = performance.now() - notableLinePulseRef.current < 2200;
    if (
      completedClusterIds.size === 0 &&
      clusterAnimRef.current.size === 0 &&
      !hasPulse
    ) {
      return;
    }
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const map = clusterAnimRef.current;

      for (const id of completedClusterIds) {
        const cur = map.get(id) ?? 0;
        if (cur < 1) map.set(id, Math.min(1, cur + dt * 2.8));
      }
      for (const [id, val] of [...map.entries()]) {
        if (!completedClusterIds.has(id)) {
          const next = val - dt * 3.5;
          if (next <= 0) map.delete(id);
          else map.set(id, next);
        }
      }

      setAnimTick((t) => (t + 1) % 100000);
      const stillPulsing = now - notableLinePulseRef.current < 2200;
      if (completedClusterIds.size > 0 || map.size > 0 || stillPulsing) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [completedClusterIds, allocatedSet]);

  const minZoom = 0.024;
  const maxZoom = 0.48;

  // Renderização 60fps no Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const width = container.clientWidth;
    const height = container.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = "#0b0e14";
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2 + offset.x, height / 2 + offset.y);
    ctx.scale(zoom, zoom);

    const pad = 650;
    const viewMinX = (-width / 2 - offset.x) / zoom - pad;
    const viewMaxX = (width / 2 - offset.x) / zoom + pad;
    const viewMinY = (-height / 2 - offset.y) / zoom - pad;
    const viewMaxY = (height / 2 - offset.y) / zoom + pad;

    // 1. MEDALHÃO CENTRAL EM (0, 0) NA ESCALA OFICIAL 1:1 DA GGG (ringRadius 2000 -> encaixes do trevo em r≈1696)
    const centerRadius = 1465;
    const bgSheet = classBgRef.current;
    const groupBgSheet = groupBgRef.current;
    const centerFrameName =
      showAscendancyOverlay && activeAscInfo?.spriteFrame
        ? activeAscInfo.spriteFrame
        : activeClassInfo?.baseFrame;
    const centerFrameRect =
      bgSheet && centerFrameName
        ? bgSheet.frames[centerFrameName]?.frame
        : undefined;

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, centerRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#0d0f17";
    ctx.fill();

    if (bgSheet && centerFrameRect) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, centerRadius - 12, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(
        bgSheet.image,
        centerFrameRect.x,
        centerFrameRect.y,
        centerFrameRect.w,
        centerFrameRect.h,
        -centerRadius,
        -centerRadius,
        centerRadius * 2,
        centerRadius * 2
      );
      const vig = ctx.createRadialGradient(
        0,
        0,
        centerRadius * 0.52,
        0,
        0,
        centerRadius
      );
      vig.addColorStop(0, "rgba(11, 14, 20, 0.03)");
      vig.addColorStop(1, "rgba(11, 14, 20, 0.48)");
      ctx.fillStyle = vig;
      ctx.fillRect(-centerRadius, -centerRadius, centerRadius * 2, centerRadius * 2);
      ctx.restore();
    }

    // Bola de luz dourada ATRÁS do aro (ilumina o recorte vazado do trevo da classe ativa com perfeição)
    const activeStartNode = enrichedNodes.find(
      (n) => n.type === "start" && rootNodeIds.includes(n.id)
    );
    if (activeStartNode) {
      const theta = Math.atan2(activeStartNode.y, activeStartNode.x);
      const lx = Math.cos(theta) * 1585;
      const ly = Math.sin(theta) * 1585;
      ctx.save();
      const backGlow = ctx.createRadialGradient(lx, ly, 8, lx, ly, 115);
      backGlow.addColorStop(0, "#ffffff");
      backGlow.addColorStop(0.28, "#fff1a8");
      backGlow.addColorStop(0.62, "#f2bf43");
      backGlow.addColorStop(0.85, "rgba(217, 152, 38, 0.45)");
      backGlow.addColorStop(1, "rgba(217, 152, 38, 0)");
      ctx.fillStyle = backGlow;
      ctx.beginPath();
      ctx.arc(lx, ly, 115, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Aro ornamental oficial GGG (startNode:MainCircle sem o '+' fixo no topo, na escala real 1:1 = 2000)
    const mainCircleRect =
      groupBgSheet?.frames["startNode:MainCircle"]?.frame ??
      groupBgSheet?.frames["startNode:MainCircleActive"]?.frame;

    if (groupBgSheet && mainCircleRect) {
      const ringRadius = 2000;
      ctx.drawImage(
        groupBgSheet.image,
        mainCircleRect.x,
        mainCircleRect.y,
        mainCircleRect.w,
        mainCircleRect.h,
        -ringRadius,
        -ringRadius,
        ringRadius * 2,
        ringRadius * 2
      );
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, centerRadius, 0, Math.PI * 2);
      ctx.lineWidth = 28;
      ctx.strokeStyle = "rgba(148, 132, 98, 0.65)";
      ctx.stroke();
    }

    // 1B. OS 19 EMBLEMAS DE BÔNUS DE CAMPANHA AO REDOR DO ARO CENTRAL (alinhados em r = 1485)
    const rimRadiusNode = 62;
    for (const bonus of rimBonusNodes) {
      const isBonusActive = selectedRimBonuses.has(bonus.id);
      const isBonusHovered =
        hoveredRimBonus?.id === bonus.id ||
        selectedTouchRimBonus?.id === bonus.id;

      ctx.save();
      if (isBonusHovered || isBonusActive) {
        ctx.beginPath();
        ctx.arc(bonus.x, bonus.y, rimRadiusNode * 1.28, 0, Math.PI * 2);
        ctx.fillStyle = isBonusActive
          ? "rgba(242, 191, 67, 0.34)"
          : "rgba(242, 191, 67, 0.22)";
        ctx.fill();
      }

      // Fundo circular escuro + ícone oficial do bônus
      ctx.beginPath();
      ctx.arc(bonus.x, bonus.y, rimRadiusNode, 0, Math.PI * 2);
      ctx.fillStyle = "#141210";
      ctx.fill();

      const img = rimIconsRef.current.get(bonus.iconFile);
      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(bonus.x, bonus.y, rimRadiusNode * 0.88, 0, Math.PI * 2);
        ctx.clip();
        ctx.globalAlpha = isBonusActive || isBonusHovered ? 1 : 0.88;
        ctx.drawImage(
          img,
          bonus.x - rimRadiusNode * 0.9,
          bonus.y - rimRadiusNode * 0.9,
          rimRadiusNode * 1.8,
          rimRadiusNode * 1.8
        );
        ctx.restore();
      }

      // Moldura metálica dupla estilo PoE 2
      ctx.beginPath();
      ctx.arc(bonus.x, bonus.y, rimRadiusNode, 0, Math.PI * 2);
      ctx.lineWidth = isBonusActive ? 12 : 9;
      ctx.strokeStyle = isBonusActive ? "#f7e3a1" : "#5e5749";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bonus.x, bonus.y, rimRadiusNode + 10, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = isBonusActive
        ? "rgba(242, 191, 67, 0.7)"
        : "rgba(38, 35, 30, 0.9)";
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    const activeAllocated = showAllocatedRoute ? allocatedSet : new Set<string>();
    const combinedPreview = new Set<string>([...activeAllocated, ...previewSet]);

    // 1C. IMAGENS DE FUNDO DOS 435 CLUSTERS (mastery-effect-disabled + mastery-effect-active animado quando completo)
    const mDisabled = masteryDisabledRef.current;
    const mActive = masteryActiveRef.current;
    const pulse = 0.88 + 0.12 * Math.sin(performance.now() * 0.003);

    if ((mDisabled || mActive) && treeData?.masteryEffects) {
      for (const m of treeData.masteryEffects) {
        if (
          m.x < viewMinX ||
          m.x > viewMaxX ||
          m.y < viewMinY ||
          m.y > viewMaxY
        ) {
          continue;
        }
        const progress = clusterAnimRef.current.get(m.id) ?? (completedClusterIds.has(m.id) ? 1 : 0);

        // Arte base sutil (inativa) do cluster
        if (mDisabled && progress < 1) {
          const rect = mDisabled.frames[`masteryEffectInactive:${m.effectImage}`]?.frame;
          if (rect) {
            const w = rect.w * 2;
            const h = rect.h * 2;
            ctx.save();
            ctx.globalAlpha = 0.52 * (1 - progress * 0.5);
            ctx.drawImage(
              mDisabled.image,
              rect.x,
              rect.y,
              rect.w,
              rect.h,
              m.x - w / 2,
              m.y - h / 2,
              w,
              h
            );
            ctx.restore();
          }
        }

        // Arte iluminada com animação de destaque quando todos os notáveis do cluster são preenchidos
        if (mActive && progress > 0) {
          const rect = mActive.frames[`masteryEffectActive:${m.effectImage}`]?.frame;
          if (rect) {
            const ease = 1 - Math.pow(1 - progress, 3);
            const scaleBoost = 0.92 + 0.08 * ease;
            const w = rect.w * 2 * scaleBoost;
            const h = rect.h * 2 * scaleBoost;
            ctx.save();
            ctx.globalCompositeOperation = "screen";
            ctx.globalAlpha = Math.min(1, ease * pulse);
            ctx.drawImage(
              mActive.image,
              rect.x,
              rect.y,
              rect.w,
              rect.h,
              m.x - w / 2,
              m.y - h / 2,
              w,
              h
            );
            ctx.restore();
          }
        }
      }
    }

    // 2. CONEXÕES NÃO ALOCADAS
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = "rgba(140, 134, 118, 0.28)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";

    for (const [a, b] of uniqueEdges) {
      if (a.type === "start" || b.type === "start") continue;
      if (
        (a.x < viewMinX && b.x < viewMinX) ||
        (a.x > viewMaxX && b.x > viewMaxX) ||
        (a.y < viewMinY && b.y < viewMinY) ||
        (a.y > viewMaxY && b.y > viewMaxY)
      ) {
        continue;
      }
      if (activeAllocated.has(a.id) && activeAllocated.has(b.id)) continue;
      traceConnection(ctx, a, b);
    }
    ctx.stroke();
    ctx.restore();

    // 3. CONEXÕES DAS PRÓXIMAS HABILIDADES POSSÍVEIS (NO MODO EDITOR)
    if (isEditMode && showAllocatedRoute && canAllocateSet.size > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = "rgba(242, 191, 67, 0.42)";
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      for (const [a, b] of uniqueEdges) {
        if (a.type === "start" || b.type === "start") continue;
        const isNextEdge =
          (activeAllocated.has(a.id) && canAllocateSet.has(b.id)) ||
          (activeAllocated.has(b.id) && canAllocateSet.has(a.id));
        if (!isNextEdge) continue;
        traceConnection(ctx, a, b);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 4. PREVIEW DE ROTA POSSÍVEL AO PASSAR O MOUSE (CIANO BRILHANTE)
    if (isEditMode && previewSet.size > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 20;
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(56, 189, 248, 0.85)";
      ctx.shadowBlur = 14;
      for (const [a, b] of uniqueEdges) {
        if (a.type === "start" || b.type === "start") continue;
        const inPreview =
          combinedPreview.has(a.id) &&
          combinedPreview.has(b.id) &&
          (previewSet.has(a.id) || previewSet.has(b.id));
        if (!inPreview) continue;
        traceConnection(ctx, a, b);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 5. CONEXÕES ALOCADAS (DOURADO LUMINOSO + FLUXO ANIMADO QUANDO UM NOTÁVEL É ADICIONADO)
    if (activeAllocated.size > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = "#f7e3a1";
      ctx.lineWidth = 22;
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(242, 191, 67, 0.85)";
      ctx.shadowBlur = 14;
      for (const [a, b] of uniqueEdges) {
        if (a.type === "start" || b.type === "start") continue;
        if (!activeAllocated.has(a.id) || !activeAllocated.has(b.id)) continue;
        traceConnection(ctx, a, b);
      }
      ctx.stroke();

      // Onda luminosa animada percorrendo as linhas quando há Notável alocado (intensificada ao adicionar novo Notável)
      if (completedClusterIds.size > 0 || performance.now() - notableLinePulseRef.current < 2200) {
        const now = performance.now();
        const burstElapsed = now - notableLinePulseRef.current;
        const burst = burstElapsed < 2200 ? 1 - burstElapsed / 2200 : 0;
        ctx.beginPath();
        ctx.strokeStyle =
          burst > 0
            ? `rgba(255, 254, 235, ${0.55 + 0.45 * burst})`
            : "rgba(255, 248, 210, 0.52)";
        ctx.lineWidth = burst > 0 ? 14 + burst * 10 : 12;
        ctx.shadowColor = "rgba(255, 240, 170, 0.95)";
        ctx.shadowBlur = burst > 0 ? 22 : 10;
        ctx.setLineDash([140, 220]);
        ctx.lineDashOffset = -(now * (burst > 0 ? 0.55 : 0.22));
        for (const [a, b] of uniqueEdges) {
          if (a.type === "start" || b.type === "start") continue;
          if (!activeAllocated.has(a.id) || !activeAllocated.has(b.id)) continue;
          traceConnection(ctx, a, b);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // 6. NÓS COM ÍCONES COLORIDOS OFICIAIS + MOLDURAS CAN-ALLOCATE / ALLOCATED
    const activeSkills = skillsActiveRef.current;
    const disabledSkills = skillsDisabledRef.current;
    const frameSheet = frameSheetRef.current;

    for (const node of enrichedNodes) {
      if (
        node.x < viewMinX ||
        node.x > viewMaxX ||
        node.y < viewMinY ||
        node.y > viewMaxY
      ) {
        continue;
      }

      const isAscNotable = node.type === "ascendancy" && node.isNotable;
      const isAscStart = Boolean(node.isAscendancyStart);
      const isStartingSkill = startingSkillIds.has(node.id);
      const r = isAscStart
        ? 34
        : isAscNotable
          ? 64
          : isStartingSkill
            ? 44
            : node.type === "ascendancy"
              ? 39
              : NODE_RADIUS[node.type];
      const isAllocated = activeAllocated.has(node.id);
      const isCanAllocate =
        isEditMode && showAllocatedRoute && canAllocateSet.has(node.id);
      const isPreview = isEditMode && previewSet.has(node.id);
      const isMatched = searchMatches.has(node.id);
      const isHovered =
        hoveredNode?.id === node.id || selectedTouchNode?.id === node.id;

      // Halo para busca, hover, preview ou próxima habilidade alcançável (nunca desenha bola no start/trevo)
      if (node.type !== "start" && (isMatched || isPreview || isHovered || isCanAllocate)) {
        ctx.beginPath();
        ctx.arc(
          node.x,
          node.y,
          r * (isMatched ? 2.0 : isPreview ? 1.75 : isHovered ? 1.55 : 1.42),
          0,
          Math.PI * 2
        );
        ctx.fillStyle = isMatched
          ? "rgba(252, 124, 0, 0.55)"
          : isPreview
            ? "rgba(56, 189, 248, 0.42)"
            : isHovered
              ? "rgba(242, 191, 67, 0.35)"
              : "rgba(242, 191, 67, 0.24)";
        ctx.fill();
      }

      // Nó inicial da Ascendência
      if (isAscStart) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(node.x, node.y - r);
        ctx.lineTo(node.x + r, node.y);
        ctx.lineTo(node.x, node.y + r);
        ctx.lineTo(node.x - r, node.y);
        ctx.closePath();
        ctx.fillStyle = isAllocated ? "#f7e3a1" : "#3a352c";
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = isAllocated ? "#fff7d6" : "#8c7d5c";
        ctx.stroke();
        ctx.restore();
        continue;
      }

      // Nós iniciais das 6 posições de classe na borda do medalhão:
      // nos 5 inativos deixamos o trevo ornamental do aro aparecer limpo;
      // no ativo, somamos uma bola de luz suave (screen) no centro do trevo (r = 1585)
      if (node.type === "start") {
        const isCurrentClassStart = rootNodeIds.includes(node.id);
        if (!isCurrentClassStart) continue;
        const theta = Math.atan2(node.y, node.x);
        const cx = Math.cos(theta) * 1585;
        const cy = Math.sin(theta) * 1585;

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const orbGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 88);
        orbGrad.addColorStop(0, "rgba(255, 255, 240, 0.95)");
        orbGrad.addColorStop(0.32, "rgba(255, 232, 145, 0.72)");
        orbGrad.addColorStop(0.68, "rgba(242, 191, 67, 0.28)");
        orbGrad.addColorStop(1, "rgba(242, 191, 67, 0)");
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 88, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      // Nós de Atributo (+5) alocados exibem a cor e o '+' do atributo escolhido (STR vermelho, DEX verde, INT azul)
      const chosenNodeAttr =
        isAllocated && isAttributeChoiceNode(node)
          ? (attributeChoices[node.id] ?? defaultAttrChoice)
          : undefined;

      if (chosenNodeAttr) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(node.x, node.y, r * 0.92, 0, Math.PI * 2);
        ctx.fillStyle =
          chosenNodeAttr === "STR"
            ? "#7f1d1d"
            : chosenNodeAttr === "DEX"
              ? "#14532d"
              : "#1e3a8a";
        ctx.fill();

        const arm = r * 0.52;
        const thick = r * 0.19;
        ctx.fillStyle =
          chosenNodeAttr === "STR"
            ? "#fca5a5"
            : chosenNodeAttr === "DEX"
              ? "#86efac"
              : "#93c5fd";
        ctx.shadowColor =
          chosenNodeAttr === "STR"
            ? "rgba(239, 68, 68, 0.9)"
            : chosenNodeAttr === "DEX"
              ? "rgba(34, 197, 94, 0.9)"
              : "rgba(59, 130, 246, 0.9)";
        ctx.shadowBlur = 10;
        ctx.fillRect(node.x - thick, node.y - arm, thick * 2, arm * 2);
        ctx.fillRect(node.x - arm, node.y - thick, arm * 2, thick * 2);
        ctx.restore();
      } else {
        // Ícone oficial colorido (skills.webp)
        let drewIcon = false;
        const colorSheet = activeSkills ?? disabledSkills;
        if (node.icon && colorSheet) {
          const prefixCandidates =
            node.type === "keystone"
              ? ["keystoneActive", "notableActive", "normalActive"]
              : node.type === "notable" || isAscNotable
                ? ["notableActive", "normalActive"]
                : ["normalActive", "notableActive"];

          let rect: SpriteRect | undefined;
          for (const prefix of prefixCandidates) {
            rect = colorSheet.frames[`${prefix}:${node.icon}`]?.frame;
            if (rect) break;
          }

          if (rect) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(node.x, node.y, r * 0.92, 0, Math.PI * 2);
            ctx.fillStyle = "#0b0e14";
            ctx.fill();
            ctx.clip();
            ctx.globalAlpha = isAllocated || isPreview || isCanAllocate ? 1 : 0.76;
            ctx.drawImage(
              colorSheet.image,
              rect.x,
              rect.y,
              rect.w,
              rect.h,
              node.x - r,
              node.y - r,
              r * 2,
              r * 2
            );
            ctx.restore();
            drewIcon = true;
          }
        }

        if (!drewIcon) {
          ctx.beginPath();
          if (node.type === "jewel") {
            ctx.arc(node.x, node.y, r * 0.85, 0, Math.PI * 2);
          } else {
            ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
          }
          ctx.fillStyle = isAllocated ? "#b4832c" : "#11141e";
          ctx.fill();
        }
      }

      // Moldura oficial GGG (Allocated / CanAllocate / Unallocated)
      let drewFrame = false;
      if (
        frameSheet &&
        (zoom >= 0.036 || isAllocated || isCanAllocate || isPreview || node.type !== "small")
      ) {
        let frameKey: string | undefined;
        if (node.type === "keystone") {
          frameKey = isAllocated
            ? "frame:KeystoneFrameAllocated"
            : isCanAllocate || isPreview
              ? "frame:KeystoneFrameCanAllocate"
              : "frame:KeystoneFrameUnallocated";
        } else if (node.type === "ascendancy") {
          frameKey = isAscNotable
            ? isAllocated
              ? "frame:AscendancyFrameNotableAllocated"
              : isCanAllocate || isPreview
                ? "frame:AscendancyFrameNotableCanAllocate"
                : "frame:AscendancyFrameNotableUnallocated"
            : isAllocated
              ? "frame:AscendancyFrameNormalAllocated"
              : isCanAllocate || isPreview
                ? "frame:AscendancyFrameNormalCanAllocate"
                : "frame:AscendancyFrameNormalUnallocated";
        } else if (node.isBlighted && node.type === "notable") {
          frameKey = isAllocated
            ? "frame:BlightedNotableFrameAllocated"
            : isCanAllocate || isPreview
              ? "frame:BlightedNotableFrameCanAllocate"
              : "frame:BlightedNotableFrameUnallocated";
        } else if (node.type === "notable") {
          frameKey = isAllocated
            ? "frame:NotableFrameAllocated"
            : isCanAllocate || isPreview
              ? "frame:NotableFrameCanAllocate"
              : "frame:NotableFrameUnallocated";
        } else if (node.type === "jewel") {
          frameKey = isAllocated
            ? "frame:JewelFrameAllocated"
            : isCanAllocate || isPreview
              ? "frame:JewelFrameCanAllocate"
              : "frame:JewelFrameUnallocated";
        } else {
          frameKey = isAllocated
            ? "frame:PSSkillFrameActive"
            : isCanAllocate || isPreview
              ? "frame:PSSkillFrameHighlighted"
              : "frame:PSSkillFrame";
        }

        const fRect = frameKey ? frameSheet.frames[frameKey]?.frame : undefined;
        if (fRect) {
          const fr = r * 1.32;
          ctx.drawImage(
            frameSheet.image,
            fRect.x,
            fRect.y,
            fRect.w,
            fRect.h,
            node.x - fr,
            node.y - fr,
            fr * 2,
            fr * 2
          );
          drewFrame = true;
        }
      }

      if (!drewFrame) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.lineWidth = isAllocated ? 10 : isCanAllocate ? 8 : 5;
        ctx.strokeStyle = isAllocated
          ? "#f7e3a1"
          : isPreview
            ? "#38bdf8"
            : isCanAllocate
              ? "#f2bf43"
              : node.type === "keystone"
                ? "#d97706"
                : node.type === "notable" || isAscNotable
                  ? "#9c834c"
                  : node.attr
                    ? ATTR_COLORS[node.attr]
                    : "#4a4d5e";
        ctx.stroke();
      }
    }

    ctx.restore();
  }, [
    zoom,
    offset,
    allocatedSet,
    showAllocatedRoute,
    showAscendancyOverlay,
    isEditMode,
    canAllocateSet,
    previewSet,
    enrichedNodes,
    startingSkillIds,
    uniqueEdges,
    rootNodeIds,
    hoveredNode,
    selectedTouchNode,
    hoveredRimBonus,
    selectedTouchRimBonus,
    selectedRimBonuses,
    rimBonusNodes,
    searchMatches,
    viewportTick,
    spritesReadyTick,
    animTick,
    completedClusterIds,
    attributeChoices,
    defaultAttrChoice,
    treeData,
    activeClassInfo,
    activeAscInfo,
  ]);

  const getWorldCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { wx: 0, wy: 0, cx: 0, cy: 0 };
    const rect = canvas.getBoundingClientRect();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;
    const wx = (cx - rect.width / 2 - offsetRef.current.x) / zoomRef.current;
    const wy = (cy - rect.height / 2 - offsetRef.current.y) / zoomRef.current;
    return { wx, wy, cx, cy };
  };

  const findNodeAt = (
    wx: number,
    wy: number,
    isTouch = false
  ): EnrichedTreeNode | null => {
    const minTouchWorldRadius = isTouch ? 26 / zoomRef.current : 0;
    let bestNode: EnrichedTreeNode | null = null;
    let bestDist = Infinity;

    for (const node of enrichedNodes) {
      if (node.type === "start") continue;
      const baseR =
        (node.type === "ascendancy" && node.isNotable
          ? 64
          : startingSkillIds.has(node.id)
            ? 44
            : NODE_RADIUS[node.type]) + 24;
      const r = Math.max(baseR, minTouchWorldRadius);
      if (Math.abs(wx - node.x) > r || Math.abs(wy - node.y) > r) continue;
      const dist = Math.hypot(wx - node.x, wy - node.y);
      if (dist <= r && dist < bestDist) {
        bestDist = dist;
        bestNode = node;
      }
    }
    return bestNode;
  };

  const findRimBonusAt = (
    wx: number,
    wy: number,
    isTouch = false
  ): (typeof rimBonusNodes)[number] | null => {
    const r = isTouch ? Math.max(84, 26 / zoomRef.current) : 84;
    let best: (typeof rimBonusNodes)[number] | null = null;
    let bestDist = Infinity;
    for (const b of rimBonusNodes) {
      const dist = Math.hypot(wx - b.x, wy - b.y);
      if (dist <= r && dist < bestDist) {
        bestDist = dist;
        best = b;
      }
    }
    return best;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignora se o navegador não suportar captura para este ponteiro
    }

    activePointersRef.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
    });

    if (activePointersRef.current.size === 1) {
      setIsDragging(true);
      wasPinchingRef.current = false;
      pinchStateRef.current = null;
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        ox: offsetRef.current.x,
        oy: offsetRef.current.y,
        moved: false,
      };
    } else if (activePointersRef.current.size === 2) {
      const pts = [...activePointersRef.current.values()];
      const rect = e.currentTarget.getBoundingClientRect();
      const dist = Math.max(
        1,
        Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y)
      );
      const midX = (pts[0]!.x + pts[1]!.x) / 2 - rect.left;
      const midY = (pts[0]!.y + pts[1]!.y) / 2 - rect.top;
      pinchStateRef.current = {
        dist,
        zoom: zoomRef.current,
        offsetX: offsetRef.current.x,
        offsetY: offsetRef.current.y,
        midX,
        midY,
      };
      dragStartRef.current.moved = true;
      wasPinchingRef.current = true;
      setHoveredNode(null);
      setHoveredRimBonus(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      });
    }

    // Pinch-to-zoom com 2 dedos ancorado no ponto médio
    if (activePointersRef.current.size >= 2 && pinchStateRef.current) {
      const pts = [...activePointersRef.current.values()];
      const rect = e.currentTarget.getBoundingClientRect();
      const curDist = Math.max(
        1,
        Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y)
      );
      const curMidX = (pts[0]!.x + pts[1]!.x) / 2 - rect.left;
      const curMidY = (pts[0]!.y + pts[1]!.y) / 2 - rect.top;

      const pinch = pinchStateRef.current;
      const nextZoom = Math.min(
        maxZoom,
        Math.max(minZoom, pinch.zoom * (curDist / pinch.dist))
      );

      const wx = (pinch.midX - rect.width / 2 - pinch.offsetX) / pinch.zoom;
      const wy = (pinch.midY - rect.height / 2 - pinch.offsetY) / pinch.zoom;
      setZoom(nextZoom);
      setOffset({
        x: curMidX - rect.width / 2 - wx * nextZoom,
        y: curMidY - rect.height / 2 - wy * nextZoom,
      });
      return;
    }

    // Pan com 1 ponteiro (mouse ou dedo)
    if (activePointersRef.current.size === 1 && isDragging) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      const moveThreshold = e.pointerType === "touch" ? 8 : 4;
      if (Math.hypot(dx, dy) > moveThreshold) {
        dragStartRef.current.moved = true;
      }
      setOffset({
        x: dragStartRef.current.ox + dx,
        y: dragStartRef.current.oy + dy,
      });
      return;
    }

    // Hover exclusivo para mouse no desktop
    if (e.pointerType !== "mouse") return;

    const { wx, wy, cx, cy } = getWorldCoords(e.clientX, e.clientY);
    const found = findNodeAt(wx, wy, false);
    setHoveredNode(found);
    if (found) {
      setHoveredRimBonus(null);
      setTooltipPos({ x: cx, y: cy });
      return;
    }

    const foundRim = findRimBonusAt(wx, wy, false);
    setHoveredRimBonus(foundRim);
    if (foundRim) {
      setTooltipPos({ x: cx, y: cy });
    }
  };

  const handlePointerUpOrCancel = (
    e: React.PointerEvent<HTMLCanvasElement>,
    cancelled = false
  ) => {
    activePointersRef.current.delete(e.pointerId);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignora
    }

    // Se soltou 1 dos 2 dedos durante o pinch, retoma o pan suave com o dedo restante
    if (activePointersRef.current.size === 1) {
      const [remaining] = activePointersRef.current.values();
      pinchStateRef.current = null;
      if (remaining) {
        dragStartRef.current = {
          x: remaining.x,
          y: remaining.y,
          ox: offsetRef.current.x,
          oy: offsetRef.current.y,
          moved: true,
        };
      }
      return;
    }

    const wasClick =
      !cancelled && !dragStartRef.current.moved && !wasPinchingRef.current;
    pinchStateRef.current = null;
    wasPinchingRef.current = false;
    setIsDragging(false);

    if (!wasClick) return;

    const isTouch = e.pointerType !== "mouse";
    const { wx, wy, cx, cy } = getWorldCoords(e.clientX, e.clientY);
    const clicked = findNodeAt(wx, wy, isTouch);

    if (isTouch) {
      setHoveredNode(null);
      setHoveredRimBonus(null);
      setAttrPickerNode(null);
      setMobileControlsOpen(false);

      if (clicked) {
        // 2º toque no mesmo nó já inspecionado confirma ação (exceto nó de atributo já alocado, que oferece +5 FOR/DES/INT no sheet)
        if (
          selectedTouchNode?.id === clicked.id &&
          isEditMode &&
          !(allocatedSet.has(clicked.id) && isAttributeChoiceNode(clicked))
        ) {
          handleToggleNode(clicked);
          setSelectedTouchNode(null);
          return;
        }
        setSelectedTouchNode(clicked);
        setSelectedTouchRimBonus(null);
        return;
      }

      const clickedRim = findRimBonusAt(wx, wy, true);
      if (clickedRim) {
        setSelectedTouchRimBonus(clickedRim);
        setSelectedTouchNode(null);
        return;
      }

      setSelectedTouchNode(null);
      setSelectedTouchRimBonus(null);
      return;
    }

    // Comportamento Desktop (mouse) preservado integralmente
    if (clicked && isEditMode) {
      handleToggleNode(clicked, { x: cx, y: cy });
      return;
    }
    setAttrPickerNode(null);
    const clickedRim = findRimBonusAt(wx, wy, false);
    if (clickedRim) {
      setSelectedRimBonuses((prev) => {
        const next = new Set(prev);
        if (next.has(clickedRim.id)) next.delete(clickedRim.id);
        else next.add(clickedRim.id);
        return next;
      });
    }
  };

  const firstMatchNode = useMemo(() => {
    if (!searchMatches.size) return undefined;
    const firstId = searchMatches.values().next().value;
    return firstId ? nodeMap.get(firstId) : undefined;
  }, [searchMatches, nodeMap]);

  // Calcula posição inteligente do popup para o cursor NUNCA ficar em cima dele
  const getSmartTooltipStyle = (pos: { x: number; y: number }) => {
    const cw = containerRef.current?.clientWidth ?? 640;
    const ch = containerRef.current?.clientHeight ?? 600;
    const tipW = 320;
    const tipH = 220;
    const gap = 24;

    const fitsRight = pos.x + gap + tipW <= cw - 12;
    const left = fitsRight
      ? pos.x + gap
      : Math.max(12, pos.x - tipW - gap);

    const fitsBelow = pos.y + gap + tipH <= ch - 12;
    const top = fitsBelow
      ? Math.max(12, pos.y + 14)
      : Math.max(12, pos.y - tipH - 14);

    return { left, top };
  };

  // Destaca números e percentuais nos efeitos da habilidade dentro do popup
  const renderHighlightedStat = (text: string) => {
    const parts = text.split(/([+-]?\d+(?:\.\d+)?%?)/g);
    return parts.map((part, idx) =>
      /^[+-]?\d+(?:\.\d+)?%?$/.test(part) ? (
        <span key={idx} className="font-mono font-bold text-[#fde047]">
          {part}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      )
    );
  };

  const wrapperClass = isExpanded
    ? "fixed inset-0 z-50 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-0 bg-[#0b0e14] p-0 lg:p-2.5"
    : "grid gap-3 lg:grid-cols-[1fr_370px]";

  const canvasHeightClass = isExpanded
    ? "h-[100dvh] lg:h-[calc(100vh-20px)] w-full"
    : "h-[62dvh] min-h-[420px] sm:h-[68dvh] lg:h-[calc(100vh-150px)] lg:min-h-[700px] w-full";

  const activeStatsList =
    statsTab === "gains"
      ? summary.statsSummary.gains
      : statsTab === "losses"
        ? summary.statsSummary.losses
        : statsTab === "offense"
          ? summary.statsSummary.byCategory.offense
          : statsTab === "defense"
            ? summary.statsSummary.byCategory.defense
            : statsTab === "utility"
              ? summary.statsSummary.byCategory.utility
              : summary.statsSummary.allStats;

  return (
    <div className={wrapperClass}>
      <div className="relative overflow-hidden rounded-xl border border-white/15 bg-[#0b0e14]">
        {/* Barra compacta exclusiva Mobile (< lg): evita empilhar 5 linhas sobre o canvas */}
        <div className="pointer-events-none absolute left-2 right-36 top-2 z-20 flex items-center gap-1.5 lg:hidden">
          {readOnly ? (
            <span className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#141826]/95 px-2 py-1.5 text-[11px] font-semibold text-[#ceced6] shadow backdrop-blur">
              <Lock className="h-3.5 w-3.5 text-[#f2bf43]" />
              Leitura
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                const next = !isEditMode;
                setIsEditMode(next);
                if (next) {
                  setShowAllocatedRoute(true);
                  setShowAscendancyOverlay(false);
                  setSelectedAscSlug("");
                }
              }}
              className={`pointer-events-auto inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold shadow backdrop-blur transition ${
                isEditMode
                  ? "border-[#38bdf8] bg-[#38bdf8] text-[#090d16]"
                  : "border-[#f2bf43]/50 bg-[#141826]/95 text-[#f2bf43]"
              }`}
            >
              <Pencil className="h-3.5 w-3.5" />
              {isEditMode ? "Editando" : "Editar"}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileControlsOpen((v) => !v)}
            className={`pointer-events-auto inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold shadow backdrop-blur transition ${
              mobileControlsOpen || searchTerm.trim()
                ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                : "border-white/15 bg-[#141826]/95 text-[#e2e2ea]"
            }`}
            aria-expanded={mobileControlsOpen}
            aria-label="Abrir filtros, classe e busca da árvore"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Opções
          </button>
        </div>

        {/* Popover de Opções Mobile (Classe, Ascendência, Busca, Centro/Geral/Rota/Idioma) */}
        {mobileControlsOpen && (
          <div className="absolute inset-x-2 top-13 z-30 space-y-2 rounded-xl border border-white/15 bg-[#141826]/98 p-3 shadow-2xl backdrop-blur lg:hidden">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
                Controles da Árvore
              </span>
              <button
                type="button"
                onClick={() => setMobileControlsOpen(false)}
                className="rounded-lg p-1 text-[#a9a9b8] hover:bg-white/10 hover:text-white"
                aria-label="Fechar opções"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(allowClassSwitch || isEditMode) && treeData?.classes && (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                <select
                  aria-label="Selecionar Classe"
                  value={selectedClassKey}
                  onChange={(e) => {
                    const nextClass = e.target.value;
                    setSelectedClassKey(nextClass);
                    setSelectedAscSlug("");
                    setShowAscendancyOverlay(false);
                    setCustomAllocated(null);
                  }}
                  className="w-full rounded-lg border border-white/15 bg-[#0f1320] px-2.5 py-2 text-xs font-semibold text-white focus:border-[#f2bf43] focus:outline-none"
                >
                  {treeData.classes.map((c) => (
                    <option key={c.key} value={c.key}>
                      {translateClassNamePt(c.key)} ({c.name})
                    </option>
                  ))}
                </select>

                {activeClassInfo && activeClassInfo.ascendancies.length > 0 && (
                  <select
                    aria-label="Selecionar Ascendência"
                    value={
                      showAscendancyOverlay ? (activeAscInfo?.slug ?? "") : ""
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedAscSlug(val);
                      setShowAscendancyOverlay(Boolean(val));
                    }}
                    className="w-full rounded-lg border border-[#e03e48]/45 bg-[#24131c] px-2.5 py-2 text-xs font-semibold text-[#fecdd3] focus:border-[#e03e48] focus:outline-none"
                  >
                    <option value="">Classe Base (Sem Ascendência)</option>
                    {activeClassInfo.ascendancies.map((a) => (
                      <option key={a.id} value={a.slug}>
                        {translateAscendancyNamePt(a.name)} ({a.name})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#a9a9b8]" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && firstMatchNode) {
                      focusOnWorld(firstMatchNode.x, firstMatchNode.y, 0.16);
                      setSelectedTouchNode(firstMatchNode);
                      setMobileControlsOpen(false);
                    }
                  }}
                  placeholder="Buscar passiva (PT/EN)..."
                  className="w-full rounded-lg border border-white/15 bg-[#0f1320] py-2 pl-8 pr-2.5 text-xs text-white placeholder-[#a9a9b8] focus:border-[#f2bf43] focus:outline-none"
                />
              </div>
              {firstMatchNode && (
                <button
                  type="button"
                  onClick={() => {
                    focusOnWorld(firstMatchNode.x, firstMatchNode.y, 0.16);
                    setSelectedTouchNode(firstMatchNode);
                    setMobileControlsOpen(false);
                  }}
                  className="shrink-0 rounded-lg bg-[#f2bf43] px-3 py-2 text-xs font-bold text-[#12121f]"
                >
                  Ir ({searchMatches.size})
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (showAscendancyOverlay) {
                    setShowAscendancyOverlay(false);
                    setSelectedAscSlug("");
                  } else {
                    const firstAsc =
                      activeClassInfo?.ascendancies[0]?.slug ?? "";
                    if (firstAsc) {
                      setSelectedAscSlug(firstAsc);
                      setShowAscendancyOverlay(true);
                    }
                  }
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-semibold ${
                  showAscendancyOverlay
                    ? "border-[#e03e48]/55 bg-[#24131c] text-[#fda4af]"
                    : "border-white/15 bg-[#0f1320] text-[#ceced6]"
                }`}
              >
                <Crown className="h-3.5 w-3.5" />
                {showAscendancyOverlay ? "Ascendência" : "Base"}
              </button>

              <button
                type="button"
                onClick={() => {
                  focusOverview();
                  setMobileControlsOpen(false);
                }}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#0f1320] px-2 py-2 text-[11px] font-semibold text-[#ceced6]"
              >
                <Expand className="h-3.5 w-3.5" />
                Geral
              </button>

              <button
                type="button"
                onClick={() => setShowAllocatedRoute((v) => !v)}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#0f1320] px-2 py-2 text-[11px] font-semibold text-[#ceced6]"
              >
                {showAllocatedRoute ? (
                  <>
                    <Eye className="h-3.5 w-3.5 text-[#f2bf43]" />
                    Rota
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    Limpa
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  focusCenter();
                  setMobileControlsOpen(false);
                }}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#0f1320] px-2 py-2 text-[11px] font-semibold text-[#ceced6]"
              >
                <Crosshair className="h-3.5 w-3.5" />
                Centro
              </button>

              <button
                type="button"
                onClick={() => setShowOriginalEn((v) => !v)}
                className={`col-span-2 inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-semibold ${
                  showOriginalEn
                    ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                    : "border-white/15 bg-[#0f1320] text-[#ceced6]"
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                {showOriginalEn ? "Idioma: EN" : "Idioma: PT-BR / EN"}
              </button>
            </div>
          </div>
        )}

        {/* Barra de controles Desktop (lg+) dentro da janela da árvore */}
        <div className="pointer-events-none absolute left-2.5 right-36 top-2.5 z-10 hidden flex-wrap items-center gap-1.5 lg:flex">
          {readOnly ? (
            <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#141826]/90 px-2.5 py-1.5 text-[11px] font-semibold text-[#ceced6] shadow backdrop-blur">
              <Lock className="h-3.5 w-3.5 text-[#f2bf43]" />
              Somente visualização
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                const next = !isEditMode;
                setIsEditMode(next);
                if (next) {
                  setShowAllocatedRoute(true);
                  setShowAscendancyOverlay(false);
                  setSelectedAscSlug("");
                }
              }}
              className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold shadow backdrop-blur transition ${
                isEditMode
                  ? "border-[#38bdf8] bg-[#38bdf8] text-[#090d16]"
                  : "border-[#f2bf43]/50 bg-[#141826]/90 text-[#f2bf43] hover:bg-[#f2bf43] hover:text-[#12121f]"
              }`}
            >
              <Pencil className="h-3.5 w-3.5" />
              {isEditMode ? "Editando Build" : "Criar / Editar"}
            </button>
          )}

          {(allowClassSwitch || isEditMode) && treeData?.classes && (
            <>
              <select
                aria-label="Selecionar Classe"
                value={selectedClassKey}
                onChange={(e) => {
                  const nextClass = e.target.value;
                  setSelectedClassKey(nextClass);
                  setSelectedAscSlug("");
                  setShowAscendancyOverlay(false);
                  setCustomAllocated(null);
                }}
                className="pointer-events-auto rounded-lg border border-white/15 bg-[#141826]/90 px-2 py-1.5 text-[11px] font-semibold text-white shadow backdrop-blur focus:border-[#f2bf43] focus:outline-none"
              >
                {treeData.classes.map((c) => (
                  <option key={c.key} value={c.key}>
                    {translateClassNamePt(c.key)} ({c.name})
                  </option>
                ))}
              </select>

              {activeClassInfo && activeClassInfo.ascendancies.length > 0 && (
                <select
                  aria-label="Selecionar Ascendência"
                  value={showAscendancyOverlay ? (activeAscInfo?.slug ?? "") : ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedAscSlug(val);
                    setShowAscendancyOverlay(Boolean(val));
                  }}
                  className="pointer-events-auto rounded-lg border border-[#e03e48]/45 bg-[#24131c]/90 px-2 py-1.5 text-[11px] font-semibold text-[#fecdd3] shadow backdrop-blur focus:border-[#e03e48] focus:outline-none"
                >
                  <option value="">Classe Base (Sem Ascendência)</option>
                  {activeClassInfo.ascendancies.map((a) => (
                    <option key={a.id} value={a.slug}>
                      {translateAscendancyNamePt(a.name)} ({a.name})
                    </option>
                  ))}
                </select>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => {
              if (showAscendancyOverlay) {
                setShowAscendancyOverlay(false);
                setSelectedAscSlug("");
              } else {
                const firstAsc = activeClassInfo?.ascendancies[0]?.slug ?? "";
                if (firstAsc) {
                  setSelectedAscSlug(firstAsc);
                  setShowAscendancyOverlay(true);
                }
              }
            }}
            className={`pointer-events-auto inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold backdrop-blur transition ${
              showAscendancyOverlay
                ? "border-[#e03e48]/55 bg-[#24131c]/90 text-[#fda4af]"
                : "border-white/15 bg-[#141826]/90 text-[#ceced6] hover:text-white"
            }`}
            title="Alternar entre Classe Base e Ascendência"
          >
            <Crown className="h-3.5 w-3.5" />
            {showAscendancyOverlay ? "Ascendência" : "Base"}
          </button>

          <button
            type="button"
            onClick={focusCenter}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#141826]/90 px-2 py-1.5 text-[11px] font-semibold text-[#ceced6] backdrop-blur transition hover:border-[#f2bf43]/40 hover:text-[#f2bf43]"
            title="Focar no centro da árvore"
          >
            <Crosshair className="h-3.5 w-3.5" />
            Centro
          </button>

          <button
            type="button"
            onClick={focusOverview}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#141826]/90 px-2 py-1.5 text-[11px] font-semibold text-[#ceced6] backdrop-blur transition hover:text-white"
            title="Visão geral completa da árvore"
          >
            <Expand className="h-3.5 w-3.5" />
            Geral
          </button>

          <button
            type="button"
            onClick={() => setShowAllocatedRoute((v) => !v)}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#141826]/90 px-2 py-1.5 text-[11px] font-semibold text-[#ceced6] backdrop-blur transition hover:text-white"
            title="Alternar exibição da rota alocada"
          >
            {showAllocatedRoute ? (
              <>
                <Eye className="h-3.5 w-3.5 text-[#f2bf43]" />
                Rota
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Limpa
              </>
            )}
          </button>

          <div className="pointer-events-auto relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#a9a9b8]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && firstMatchNode) {
                  focusOnWorld(firstMatchNode.x, firstMatchNode.y, 0.2);
                }
              }}
              placeholder="Buscar passiva (PT/EN)..."
              className="w-40 rounded-lg border border-white/15 bg-[#141826]/90 py-1.5 pl-7 pr-2.5 text-[11px] text-white placeholder-[#a9a9b8] backdrop-blur focus:border-[#f2bf43] focus:outline-none sm:w-48"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowOriginalEn((v) => !v)}
            className={`pointer-events-auto inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold backdrop-blur transition ${
              showOriginalEn
                ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                : "border-white/15 bg-[#141826]/90 text-[#ceced6] hover:text-white"
            }`}
            title="Alternar idioma da árvore entre PT-BR e EN"
          >
            <Languages className="h-3.5 w-3.5" />
            {showOriginalEn ? "EN" : "PT/EN"}
          </button>
        </div>

        {/* Controles flutuantes no canto superior direito do Canvas (zoom + tela cheia) */}
        <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1 rounded-lg border border-white/15 bg-[#141826]/90 p-1 backdrop-blur">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(maxZoom, z * 1.25))}
            className="rounded p-1.5 text-[#ceced6] hover:bg-[#363647] hover:text-white"
            aria-label="Aumentar zoom"
            title="Aumentar zoom"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(minZoom, z * 0.8))}
            className="rounded p-1.5 text-[#ceced6] hover:bg-[#363647] hover:text-white"
            aria-label="Diminuir zoom"
            title="Diminuir zoom"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={focusCenter}
            className="rounded p-1.5 text-[#ceced6] hover:bg-[#363647] hover:text-[#f2bf43]"
            aria-label="Centralizar árvore"
            title="Centralizar árvore"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            title={
              isExpanded
                ? "Sair da tela cheia (Esc)"
                : "Expandir árvore para o tamanho da janela"
            }
            className={`rounded p-1.5 transition ${
              isExpanded
                ? "bg-[#f2bf43] text-[#12121f]"
                : "text-[#ceced6] hover:bg-[#363647] hover:text-[#f2bf43]"
            }`}
            aria-label={isExpanded ? "Recolher tela cheia" : "Expandir tela cheia"}
          >
            {isExpanded ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>

        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0b0e14]/85 text-xs font-semibold text-[#f2bf43]">
            Carregando Árvore Passiva Oficial GGG...
          </div>
        )}

        <div
          ref={containerRef}
          className={`${canvasHeightClass} touch-none overscroll-contain`}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => handlePointerUpOrCancel(e, false)}
            onPointerCancel={(e) => handlePointerUpOrCancel(e, true)}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse" && !isDragging) {
                setHoveredNode(null);
                setHoveredRimBonus(null);
              }
            }}
            className={`block touch-none select-none ${
              isDragging
                ? "cursor-grabbing"
                : hoveredNode || hoveredRimBonus
                  ? "cursor-pointer"
                  : "cursor-grab"
            }`}
          />
        </div>

        {/* Notificação flutuante mostrando o atributo/efeito adicionado ao alocar pontos */}
        {lastAddedToast && (
          <div className="pointer-events-none absolute bottom-11 left-3 z-20 max-w-xs rounded-xl border border-[#f2bf43]/50 bg-[#121624]/95 px-3 py-2 shadow-xl backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-bold text-[#f2bf43]">
                +{lastAddedToast.pointsAdded}{" "}
                {lastAddedToast.pointsAdded === 1 ? "ponto" : "pontos"} •{" "}
                {lastAddedToast.nodeName}
              </span>
            </div>
            {(lastAddedToast.attrs.str > 0 ||
              lastAddedToast.attrs.dex > 0 ||
              lastAddedToast.attrs.int > 0) && (
              <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[10px] font-bold">
                {lastAddedToast.attrs.str > 0 && (
                  <span className="rounded bg-[#ef4444]/20 px-1.5 py-0.5 text-[#fca5a5]">
                    +{lastAddedToast.attrs.str} FOR (STR)
                  </span>
                )}
                {lastAddedToast.attrs.dex > 0 && (
                  <span className="rounded bg-[#22c55e]/20 px-1.5 py-0.5 text-[#86efac]">
                    +{lastAddedToast.attrs.dex} DES (DEX)
                  </span>
                )}
                {lastAddedToast.attrs.int > 0 && (
                  <span className="rounded bg-[#3b82f6]/20 px-1.5 py-0.5 text-[#93c5fd]">
                    +{lastAddedToast.attrs.int} INT
                  </span>
                )}
              </div>
            )}
            {lastAddedToast.highlights.length > 0 && (
              <ul className="mt-1.5 space-y-0.5 text-[10px] text-[#bfdbfe]">
                {lastAddedToast.highlights.slice(0, 2).map((h, i) => (
                  <li key={i}>• {renderHighlightedStat(h)}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Seletor rápido de Atributo (+5 FOR / +5 DES / +5 INT) ao clicar em um nó de Atributo */}
        {attrPickerNode && (
          <div
            className="absolute z-30 w-56 rounded-xl border border-[#f2bf43]/70 bg-[#121624]/98 p-3 shadow-2xl backdrop-blur"
            style={getSmartTooltipStyle({
              x: attrPickerNode.x,
              y: attrPickerNode.y,
            })}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-2 font-display text-xs font-bold text-[#f2bf43]">
              {showOriginalEn
                ? "Choose Attribute (+5)"
                : "Escolha o Atributo (+5)"}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  {
                    key: "STR",
                    label: "FOR",
                    cls: "border-[#ef4444]/50 bg-[#ef4444]/20 text-[#fca5a5] hover:bg-[#ef4444] hover:text-white",
                  },
                  {
                    key: "DEX",
                    label: "DES",
                    cls: "border-[#22c55e]/50 bg-[#22c55e]/20 text-[#86efac] hover:bg-[#22c55e] hover:text-[#08120c]",
                  },
                  {
                    key: "INT",
                    label: "INT",
                    cls: "border-[#3b82f6]/50 bg-[#3b82f6]/20 text-[#93c5fd] hover:bg-[#3b82f6] hover:text-white",
                  },
                ] as const
              ).map((opt) => {
                const active =
                  (attributeChoices[attrPickerNode.node.id] ??
                    defaultAttrChoice) === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() =>
                      handleSelectNodeAttribute(attrPickerNode.node.id, opt.key)
                    }
                    className={`rounded-lg border py-2 font-mono text-xs font-extrabold transition ${opt.cls} ${
                      active ? "ring-2 ring-[#f2bf43]" : ""
                    }`}
                  >
                    +5 {opt.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
              <button
                type="button"
                onClick={() => handleRefundFromPicker(attrPickerNode.node.id)}
                className="text-[11px] font-semibold text-[#fca5a5] hover:underline"
              >
                {showOriginalEn ? "Refund node" : "Remover ponto"}
              </button>
              <button
                type="button"
                onClick={() => setAttrPickerNode(null)}
                className="text-[11px] text-[#94a3b8] hover:text-white"
              >
                {showOriginalEn ? "Close" : "Fechar"}
              </button>
            </div>
          </div>
        )}

        {/* Tooltip da árvore (posicionamento inteligente: nunca fica sob o cursor) */}
        {hoveredNode && !attrPickerNode && (() => {
          const isAllocatedAttr =
            allocatedSet.has(hoveredNode.id) && isAttributeChoiceNode(hoveredNode);
          const resolvedHoveredAttr = isAllocatedAttr
            ? (attributeChoices[hoveredNode.id] ?? defaultAttrChoice)
            : hoveredNode.attr;

          const attrTitlePt =
            resolvedHoveredAttr === "STR"
              ? "Força (Strength)"
              : resolvedHoveredAttr === "DEX"
                ? "Destreza (Dexterity)"
                : "Inteligência (Intelligence)";
          const attrTitleEn =
            resolvedHoveredAttr === "STR"
              ? "Strength"
              : resolvedHoveredAttr === "DEX"
                ? "Dexterity"
                : "Intelligence";
          const attrStatPt =
            resolvedHoveredAttr === "STR"
              ? "+5 de Força"
              : resolvedHoveredAttr === "DEX"
                ? "+5 de Destreza"
                : "+5 de Inteligência";
          const attrStatEn =
            resolvedHoveredAttr === "STR"
              ? "+5 to Strength"
              : resolvedHoveredAttr === "DEX"
                ? "+5 to Dexterity"
                : "+5 to Intelligence";

          const displayTitle = isAllocatedAttr
            ? showOriginalEn
              ? attrTitleEn
              : attrTitlePt
            : showOriginalEn
              ? hoveredNode.name
              : hoveredNode.namePt !== hoveredNode.name
                ? `${hoveredNode.namePt} (${hoveredNode.name})`
                : hoveredNode.namePt;

          const displayStats = isAllocatedAttr
            ? [showOriginalEn ? attrStatEn : attrStatPt]
            : showOriginalEn
              ? hoveredNode.stats
              : hoveredNode.statsPt;

          return (
          <div
            className="pointer-events-none absolute z-20 w-80 rounded-xl border border-[#f2bf43]/60 bg-[#10131e]/95 p-3.5 shadow-2xl backdrop-blur"
            style={getSmartTooltipStyle(tooltipPos)}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold text-[#f2bf43]">
                  {displayTitle}
                </p>
                {hoveredNode.ascendancy && (
                  <p className="font-mono text-[10px] text-[#a9a9b8]">
                    {showOriginalEn
                      ? hoveredNode.ascendancy
                      : hoveredNode.ascendancyPt && hoveredNode.ascendancyPt !== hoveredNode.ascendancy
                        ? `${hoveredNode.ascendancyPt} (${hoveredNode.ascendancy})`
                        : hoveredNode.ascendancy}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#ceced6]">
                  {showOriginalEn
                    ? hoveredNode.type
                    : translateNodeTypePt(hoveredNode.type)}
                </span>
                {resolvedHoveredAttr && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      resolvedHoveredAttr === "STR"
                        ? "bg-[#ef4444]/20 text-[#fca5a5]"
                        : resolvedHoveredAttr === "DEX"
                          ? "bg-[#22c55e]/20 text-[#86efac]"
                          : "bg-[#3b82f6]/20 text-[#93c5fd]"
                    }`}
                  >
                    {resolvedHoveredAttr === "STR"
                      ? "FOR (STR)"
                      : resolvedHoveredAttr === "DEX"
                        ? "DES (DEX)"
                        : "INT"}
                  </span>
                )}
              </div>
            </div>

            {displayStats.length > 0 && (
              <div className="mt-2.5 rounded-lg border border-white/10 bg-[#171b2b]/80 p-2.5">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                  {showOriginalEn ? "Effects & Attributes" : "Efeitos & Atributos"}
                </p>
                <ul className="space-y-1 text-[11px] leading-snug text-[#dbeafe]">
                  {displayStats
                    .slice(0, 6)
                    .map((s, i) => (
                      <li key={i}>• {renderHighlightedStat(s)}</li>
                    ))}
                </ul>
              </div>
            )}

            {hoveredNode.isBlighted && hoveredNode.recipe && hoveredNode.recipe.length > 0 && (
              <div className="mt-2 border-t border-white/10 pt-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#f2bf43]">
                  {showOriginalEn ? "Amulet Anoint Recipe" : "Unção de Amuleto"}
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {hoveredNode.recipe.map((r, idx) => (
                    <span
                      key={`${r}-${idx}`}
                      className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-[#e2e8f0]"
                    >
                      {showOriginalEn
                        ? r.replace(/([a-z])([A-Z])/g, "$1 $2")
                        : translateDistilledEmotionPt(r)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {isEditMode && hoveredNode.type !== "start" && (
              <div className="mt-2.5 border-t border-white/10 pt-2 text-[11px] font-semibold">
                {allocatedSet.has(hoveredNode.id) ? (
                  <span className="text-[#fca5a5]">
                    {isAttributeChoiceNode(hoveredNode)
                      ? showOriginalEn
                        ? "Click to change attribute (+5 STR/DEX/INT) or refund"
                        : "Clique para trocar o atributo (+5 FOR/DES/INT) ou remover"
                      : showOriginalEn
                        ? "Click to refund this node (and disconnected branches)"
                        : "Clique para remover este nó (e ramos desconectados)"}
                  </span>
                ) : hoveredNode.isBlighted ? (
                  <span className="text-[#f2bf43]">
                    {showOriginalEn
                      ? "Click to toggle this Amulet Anoint"
                      : "Clique para marcar esta Unção de Amuleto"}
                  </span>
                ) : previewPath.length > 0 ? (
                  <span className="text-[#38bdf8]">
                    {showOriginalEn
                      ? `Click to allocate path (+${previewPath.length} ${previewPath.length === 1 ? "point" : "points"})`
                      : `Clique para alocar rota (+${previewPath.length} ${previewPath.length === 1 ? "ponto" : "pontos"})`}
                  </span>
                ) : hoveredNode.type === "jewel" ? (
                  <span className="text-[#f2bf43]">
                    {showOriginalEn
                      ? "Click to toggle this Jewel Socket"
                      : "Clique para marcar este engaste de joia"}
                  </span>
                ) : (
                  <span className="text-[#94a3b8]">
                    {showOriginalEn
                      ? "Not directly connected to current tree"
                      : "Sem conexão direta com o domínio atual"}
                  </span>
                )}
              </div>
            )}
          </div>
          );
        })()}

        {/* Tooltip dos 19 Bônus Permanentes do Aro Central */}
        {!hoveredNode && hoveredRimBonus && (
          <div
            className="pointer-events-none absolute z-20 w-80 rounded-xl border border-[#f2bf43]/60 bg-[#10131e]/95 p-3.5 shadow-2xl backdrop-blur"
            style={getSmartTooltipStyle(tooltipPos)}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold text-[#f2bf43]">
                  {showOriginalEn
                    ? hoveredRimBonus.nameEn
                    : `${hoveredRimBonus.namePt} (${hoveredRimBonus.nameEn})`}
                </p>
              </div>
              <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#ceced6]">
                {hoveredRimBonus.actLabelPt.split("•")[1]?.trim() ?? "Bônus"}
              </span>
            </div>
            <ul className="mt-2.5 space-y-1 text-[11px] leading-snug text-[#bfdbfe]">
              {(showOriginalEn
                ? hoveredRimBonus.statsEn
                : hoveredRimBonus.statsPt
              ).map((s, i) => (
                <li key={i}>• {s}</li>
              ))}
            </ul>
            <p className="mt-2 border-t border-white/10 pt-1.5 text-[10px] font-semibold text-[#f2bf43]">
              {selectedRimBonuses.has(hoveredRimBonus.id)
                ? showOriginalEn
                  ? "Active • Click to unmark"
                  : "Ativo na build • Clique para desmarcar"
                : showOriginalEn
                  ? "Click to toggle this permanent bonus"
                  : "Clique para marcar este bônus permanente"}
            </p>
          </div>
        )}

        {/* Bottom Sheet Inspetor Touch (Mobile/Tablet): mostra efeitos, rota e ação de alocar/remover sem depender de hover */}
        {selectedTouchNode && (() => {
          const isAlloc = allocatedSet.has(selectedTouchNode.id);
          const isAttrChoice = isAttributeChoiceNode(selectedTouchNode);
          const isRoot = rootNodeIds.includes(selectedTouchNode.id);
          const resolvedTouchAttr =
            isAlloc && isAttrChoice
              ? (attributeChoices[selectedTouchNode.id] ?? defaultAttrChoice)
              : selectedTouchNode.attr;

          const touchTitle =
            isAlloc && isAttrChoice
              ? showOriginalEn
                ? resolvedTouchAttr === "STR"
                  ? "Strength"
                  : resolvedTouchAttr === "DEX"
                    ? "Dexterity"
                    : "Intelligence"
                : resolvedTouchAttr === "STR"
                  ? "Força (Strength)"
                  : resolvedTouchAttr === "DEX"
                    ? "Destreza (Dexterity)"
                    : "Inteligência (Intelligence)"
              : showOriginalEn
                ? selectedTouchNode.name
                : selectedTouchNode.namePt !== selectedTouchNode.name
                  ? `${selectedTouchNode.namePt} (${selectedTouchNode.name})`
                  : selectedTouchNode.namePt;

          const touchStats =
            isAlloc && isAttrChoice
              ? [
                  showOriginalEn
                    ? `+5 to ${resolvedTouchAttr === "STR" ? "Strength" : resolvedTouchAttr === "DEX" ? "Dexterity" : "Intelligence"}`
                    : `+5 de ${resolvedTouchAttr === "STR" ? "Força" : resolvedTouchAttr === "DEX" ? "Destreza" : "Inteligência"}`,
                ]
              : showOriginalEn
                ? selectedTouchNode.stats
                : selectedTouchNode.statsPt;

          const canDirectlyToggle =
            isEditMode &&
            !isRoot &&
            selectedTouchNode.type !== "start" &&
            (isAlloc ||
              selectedTouchNode.isBlighted ||
              selectedTouchNode.type === "jewel" ||
              previewPath.length > 0);

          return (
            <div
              className="absolute inset-x-2 bottom-2 z-30 max-h-[52%] overflow-y-auto rounded-xl border border-[#f2bf43]/70 bg-[#10131e]/98 p-3 shadow-2xl backdrop-blur"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-display text-sm font-bold text-[#f2bf43]">
                      {touchTitle}
                    </p>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#ceced6]">
                      {showOriginalEn
                        ? selectedTouchNode.type
                        : translateNodeTypePt(selectedTouchNode.type)}
                    </span>
                    {resolvedTouchAttr && (
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          resolvedTouchAttr === "STR"
                            ? "bg-[#ef4444]/20 text-[#fca5a5]"
                            : resolvedTouchAttr === "DEX"
                              ? "bg-[#22c55e]/20 text-[#86efac]"
                              : "bg-[#3b82f6]/20 text-[#93c5fd]"
                        }`}
                      >
                        {resolvedTouchAttr === "STR"
                          ? "FOR"
                          : resolvedTouchAttr === "DEX"
                            ? "DES"
                            : "INT"}
                      </span>
                    )}
                  </div>
                  {selectedTouchNode.ascendancy && (
                    <p className="font-mono text-[10px] text-[#a9a9b8]">
                      {showOriginalEn
                        ? selectedTouchNode.ascendancy
                        : (selectedTouchNode.ascendancyPt ??
                          selectedTouchNode.ascendancy)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTouchNode(null)}
                  className="shrink-0 rounded-lg p-1.5 text-[#a9a9b8] hover:bg-white/10 hover:text-white"
                  aria-label="Fechar inspetor do nó"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {touchStats.length > 0 && (
                <ul className="mt-2 space-y-1 rounded-lg border border-white/10 bg-[#171b2b]/85 p-2 text-[11px] leading-snug text-[#dbeafe]">
                  {touchStats.slice(0, 6).map((s, i) => (
                    <li key={i}>• {renderHighlightedStat(s)}</li>
                  ))}
                </ul>
              )}

              {selectedTouchNode.isBlighted &&
                selectedTouchNode.recipe &&
                selectedTouchNode.recipe.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    <span className="text-[10px] font-semibold uppercase text-[#f2bf43]">
                      {showOriginalEn ? "Anoint:" : "Unção:"}
                    </span>
                    {selectedTouchNode.recipe.map((r, idx) => (
                      <span
                        key={`${r}-${idx}`}
                        className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-[#e2e8f0]"
                      >
                        {showOriginalEn
                          ? r.replace(/([a-z])([A-Z])/g, "$1 $2")
                          : translateDistilledEmotionPt(r)}
                      </span>
                    ))}
                  </div>
                )}

              {hoverDelta && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                  {hoverDelta.strDelta !== 0 && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-bold ${
                        hoverDelta.strDelta > 0
                          ? "bg-[#22c55e]/20 text-[#86efac]"
                          : "bg-[#ef4444]/20 text-[#fca5a5]"
                      }`}
                    >
                      {hoverDelta.strDelta > 0 ? "+" : ""}
                      {hoverDelta.strDelta} FOR
                    </span>
                  )}
                  {hoverDelta.dexDelta !== 0 && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-bold ${
                        hoverDelta.dexDelta > 0
                          ? "bg-[#22c55e]/20 text-[#86efac]"
                          : "bg-[#ef4444]/20 text-[#fca5a5]"
                      }`}
                    >
                      {hoverDelta.dexDelta > 0 ? "+" : ""}
                      {hoverDelta.dexDelta} DES
                    </span>
                  )}
                  {hoverDelta.intDelta !== 0 && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-bold ${
                        hoverDelta.intDelta > 0
                          ? "bg-[#22c55e]/20 text-[#86efac]"
                          : "bg-[#ef4444]/20 text-[#fca5a5]"
                      }`}
                    >
                      {hoverDelta.intDelta > 0 ? "+" : ""}
                      {hoverDelta.intDelta} INT
                    </span>
                  )}
                  {hoverDelta.losses.length > 0 && (
                    <span className="rounded bg-[#ef4444]/20 px-1.5 py-0.5 font-bold text-[#fca5a5]">
                      {hoverDelta.losses.length}{" "}
                      {hoverDelta.losses.length === 1 ? "perda" : "perdas"}
                    </span>
                  )}
                </div>
              )}

              {isEditMode && isAlloc && isAttrChoice && !isRoot ? (
                <div className="mt-2.5 space-y-2 border-t border-white/10 pt-2.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          key: "STR",
                          label: "+5 FOR",
                          cls: "border-[#ef4444]/50 bg-[#ef4444]/20 text-[#fca5a5]",
                        },
                        {
                          key: "DEX",
                          label: "+5 DES",
                          cls: "border-[#22c55e]/50 bg-[#22c55e]/20 text-[#86efac]",
                        },
                        {
                          key: "INT",
                          label: "+5 INT",
                          cls: "border-[#3b82f6]/50 bg-[#3b82f6]/20 text-[#93c5fd]",
                        },
                      ] as const
                    ).map((opt) => {
                      const active =
                        (attributeChoices[selectedTouchNode.id] ??
                          defaultAttrChoice) === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            handleSelectNodeAttribute(
                              selectedTouchNode.id,
                              opt.key
                            );
                          }}
                          className={`rounded-lg border py-2 font-mono text-xs font-extrabold ${opt.cls} ${
                            active ? "ring-2 ring-[#f2bf43]" : ""
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleRefundFromPicker(selectedTouchNode.id);
                      setSelectedTouchNode(null);
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#ef4444]/50 bg-[#ef4444]/20 py-2 text-xs font-bold text-[#fecaca]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                    {showOriginalEn ? "Refund node" : "Remover ponto"}
                  </button>
                </div>
              ) : (
                isEditMode &&
                !isRoot &&
                selectedTouchNode.type !== "start" && (
                  <div className="mt-2.5 flex items-center gap-2 border-t border-white/10 pt-2.5">
                    {canDirectlyToggle ? (
                      <button
                        type="button"
                        onClick={() => {
                          handleToggleNode(selectedTouchNode);
                          if (!isAlloc && isAttrChoice) {
                            // Mantém o sheet aberto para o usuário trocar FOR/DES/INT se quiser
                            return;
                          }
                          setSelectedTouchNode(null);
                        }}
                        className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold shadow ${
                          isAlloc
                            ? "border border-[#ef4444]/55 bg-[#ef4444]/25 text-[#fecaca]"
                            : "bg-[#38bdf8] text-[#090d16]"
                        }`}
                      >
                        {isAlloc ? (
                          <>
                            <Minus className="h-4 w-4" />
                            {showOriginalEn
                              ? "Refund node"
                              : "Remover nó"}
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4" />
                            {selectedTouchNode.isBlighted
                              ? showOriginalEn
                                ? "Mark Anoint"
                                : "Marcar Unção"
                              : selectedTouchNode.type === "jewel"
                                ? showOriginalEn
                                  ? "Mark Jewel Socket"
                                  : "Marcar Engaste"
                                : showOriginalEn
                                  ? `Allocate (+${previewPath.length} ${previewPath.length === 1 ? "pt" : "pts"})`
                                  : `Alocar rota (+${previewPath.length} ${previewPath.length === 1 ? "pt" : "pts"})`}
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="flex-1 text-center text-[11px] text-[#94a3b8]">
                        {showOriginalEn
                          ? "Not directly connected to current tree"
                          : "Sem conexão direta com o domínio atual"}
                      </span>
                    )}
                  </div>
                )
              )}
            </div>
          );
        })()}

        {/* Bottom Sheet Inspetor Touch para Bônus Permanentes do Aro Central */}
        {!selectedTouchNode && selectedTouchRimBonus && (
          <div
            className="absolute inset-x-2 bottom-2 z-30 rounded-xl border border-[#f2bf43]/70 bg-[#10131e]/98 p-3 shadow-2xl backdrop-blur"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold text-[#f2bf43]">
                  {showOriginalEn
                    ? selectedTouchRimBonus.nameEn
                    : `${selectedTouchRimBonus.namePt} (${selectedTouchRimBonus.nameEn})`}
                </p>
                <p className="text-[10px] text-[#a9a9b8]">
                  {selectedTouchRimBonus.actLabelPt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTouchRimBonus(null)}
                className="rounded-lg p-1.5 text-[#a9a9b8] hover:bg-white/10 hover:text-white"
                aria-label="Fechar bônus"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="mt-2 space-y-1 text-[11px] leading-snug text-[#bfdbfe]">
              {(showOriginalEn
                ? selectedTouchRimBonus.statsEn
                : selectedTouchRimBonus.statsPt
              ).map((s, i) => (
                <li key={i}>• {s}</li>
              ))}
            </ul>
            {!readOnly && (
              <button
                type="button"
                onClick={() => {
                  const id = selectedTouchRimBonus.id;
                  setSelectedRimBonuses((prev) => {
                    const next = new Set(prev);
                    if (next.has(id)) next.delete(id);
                    else next.add(id);
                    return next;
                  });
                }}
                className={`mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
                  selectedRimBonuses.has(selectedTouchRimBonus.id)
                    ? "border border-[#ef4444]/50 bg-[#ef4444]/20 text-[#fecaca]"
                    : "bg-[#f2bf43] text-[#12121f]"
                }`}
              >
                {selectedRimBonuses.has(selectedTouchRimBonus.id)
                  ? showOriginalEn
                    ? "Unmark Bonus"
                    : "Desmarcar Bônus"
                  : showOriginalEn
                    ? "Activate Bonus"
                    : "Ativar Bônus Permanente"}
              </button>
            )}
          </div>
        )}

        {/* Botão flutuante para abrir Painel de Pontos & Stats em Tela Cheia no Mobile */}
        {isExpanded && !selectedTouchNode && !selectedTouchRimBonus && (
          <button
            type="button"
            onClick={() => setMobileStatsOpen(true)}
            className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-[#f2bf43]/60 bg-[#141826]/95 px-3.5 py-2 text-xs font-bold text-[#f2bf43] shadow-xl backdrop-blur lg:hidden"
          >
            <BarChart3 className="h-4 w-4" />
            <span>
              {summary.mainPoints}/122 • Stats
            </span>
          </button>
        )}

        {!selectedTouchNode && !selectedTouchRimBonus && (
          <div className="pointer-events-none absolute bottom-3 left-3 max-w-[calc(100%-9.5rem)] truncate rounded-md border border-white/10 bg-[#10131e]/90 px-2.5 py-1 text-[10px] text-[#a9a9b8] sm:max-w-none sm:text-[11px]">
            <span className="lg:hidden">
              {showOriginalEn ? activeClassInfo?.name ?? selectedClassKey : displayClassPt}
              {" • "}
              {showOriginalEn
                ? "Drag • Pinch to zoom • Tap node"
                : "Arraste • Pinça zoom • Toque no nó"}
            </span>
            <span className="hidden lg:inline">
              {showOriginalEn ? activeClassInfo?.name ?? selectedClassKey : displayClassPt}
              {activeAscInfo
                ? ` • ${showOriginalEn ? activeAscInfo.name : activeAscDisplayPt}`
                : ""}{" "}
              •{" "}
              {showOriginalEn
                ? "Scroll to zoom on cursor • Drag to pan"
                : "Scroll dá zoom no cursor sem rolar a página"}
              {isEditMode
                ? showOriginalEn
                  ? " • Click any node to allocate shortest path"
                  : " • Clique em qualquer nó para traçar a menor rota"
                : ""}
              {isExpanded ? (showOriginalEn ? " • ESC to exit" : " • ESC para sair") : ""}
            </span>
          </div>
        )}
      </div>

      {/* Painel Lateral Completo: Pontos, Atributos Derivados, Ganhos/Perdas e Efeitos */}
      <aside
        className={`space-y-2.5 pr-1 ${
          isExpanded
            ? mobileStatsOpen
              ? "fixed inset-x-0 bottom-0 z-40 max-h-[82dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-[#f2bf43]/40 bg-[#121422] p-3 shadow-2xl lg:static lg:z-auto lg:h-[calc(100vh-20px)] lg:max-h-none lg:rounded-none lg:border-t-0 lg:bg-transparent lg:p-0 lg:pl-2.5 lg:shadow-none"
              : "hidden lg:block lg:h-[calc(100vh-20px)] lg:overflow-y-auto lg:overscroll-contain lg:pl-2.5"
            : "lg:max-h-[calc(100vh-150px)] lg:min-h-[700px] lg:overflow-y-auto lg:overscroll-contain"
        }`}
      >
        {isExpanded && mobileStatsOpen && (
          <div className="sticky top-0 z-10 -mx-3 -mt-3 mb-2 flex items-center justify-between border-b border-white/10 bg-[#121422]/95 px-3 py-2.5 backdrop-blur lg:hidden">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
              {showOriginalEn ? "Tree Summary & Stats" : "Resumo da Árvore & Atributos"}
            </span>
            <button
              type="button"
              onClick={() => setMobileStatsOpen(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#1b1b2b] px-2.5 py-1 text-xs font-semibold text-white"
            >
              <X className="h-3.5 w-3.5" />
              Fechar
            </button>
          </div>
        )}
        {/* Card 1: Pontos Atribuídos, Ações Rápidas e Atributos Derivados (PoE 2) */}
        <div className="rounded-xl border border-white/10 bg-[#232333] p-3">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-white">
              {showOriginalEn ? "Allocated Points" : "Pontos Atribuídos"}
            </h4>
            <div className="flex flex-wrap items-center gap-1 font-mono text-[10px]">
              <span className="rounded border border-[#f2bf43]/30 bg-[#1b1b2b] px-1.5 py-0.5 font-bold text-[#f2bf43]">
                {summary.mainPoints}/122
              </span>
              <span className="rounded border border-[#e03e48]/35 bg-[#2a151c] px-1.5 py-0.5 font-bold text-[#fda4af]">
                Asc {summary.ascPoints}/8
              </span>
              {summary.rimCount > 0 && (
                <span className="rounded border border-[#38bdf8]/35 bg-[#122638] px-1.5 py-0.5 font-bold text-[#7dd3fc]">
                  Campanha {summary.rimCount}
                </span>
              )}
            </div>
          </div>

          {/* Ações compactas do Modo Editor */}
          {isEditMode && (
            <div className="mb-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-1.5 rounded-lg border border-white/10 bg-[#171726] px-2 py-1.5">
                <span className="text-[10px] font-semibold text-[#a9a9b8]">
                  {showOriginalEn ? "Default +5:" : "Padrão +5:"}
                </span>
                <div className="flex gap-1">
                  {(
                    [
                      {
                        key: "STR",
                        label: "FOR",
                        activeCls: "bg-[#ef4444] text-white border-[#ef4444]",
                      },
                      {
                        key: "DEX",
                        label: "DES",
                        activeCls: "bg-[#22c55e] text-[#08120c] border-[#22c55e]",
                      },
                      {
                        key: "INT",
                        label: "INT",
                        activeCls: "bg-[#3b82f6] text-white border-[#3b82f6]",
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setDefaultAttrChoice(opt.key)}
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                        defaultAttrChoice === opt.key
                          ? opt.activeCls
                          : "border-white/10 bg-[#1f1f30] text-[#ceced6] hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campo de nomeação do arquivo / build */}
              <div>
                <label
                  htmlFor="poe2-build-filename"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#a9a9b8]"
                >
                  {showOriginalEn
                    ? "Build / File Name (.build)"
                    : "Nome da Build / Arquivo (.build)"}
                </label>
                <input
                  id="poe2-build-filename"
                  type="text"
                  value={buildFileName}
                  onChange={(e) => {
                    setBuildFileName(e.target.value);
                    onBuildNameChange?.(e.target.value);
                  }}
                  placeholder={
                    showOriginalEn
                      ? "Ex.: blood-mage-endgame"
                      : "Ex.: maga-de-sangue-fim-de-jogo"
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#171726] px-2.5 py-1.5 text-[11px] text-white placeholder-[#64748b] focus:border-[#f2bf43] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleDownloadBuildFile}
                  title={
                    extraExportData?.buildMode === "progression"
                      ? "Baixar .zip com um arquivo .build completo por ato (Árvore, Gemas e Equipamentos)"
                      : "Baixar arquivo .build oficial para o Planejador dentro do Path of Exile 2"
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#f2bf43]/50 bg-[#f2bf43]/20 px-2 py-1.5 text-[11px] font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
                >
                  <Download className="h-3.5 w-3.5" />
                  {extraExportData?.buildMode === "progression"
                    ? showOriginalEn
                      ? "Download .zip"
                      : "Baixar .zip"
                    : showOriginalEn
                      ? "Download .build"
                      : "Baixar .build"}
                </button>

                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() =>
                      onRequestSaveToProfile
                        ? onRequestSaveToProfile()
                        : void handleSaveToProfile()
                    }
                    disabled={savingProfile}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#38bdf8]/50 bg-[#38bdf8]/20 px-2 py-1.5 text-[11px] font-bold text-[#7dd3fc] transition hover:bg-[#38bdf8] hover:text-[#090d16] disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingProfile
                      ? "Salvando..."
                      : savedBuildId
                        ? "Atualizar Perfil"
                        : "Salvar no Perfil"}
                  </button>
                ) : (
                  <Link
                    href="/entrar?callbackUrl=/build-planner"
                    title="Faça login para salvar builds na sua conta"
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#171726] px-2 py-1.5 text-[10px] font-semibold text-[#a9a9b8] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
                  >
                    <Lock className="h-3 w-3" />
                    Entrar p/ Salvar
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={handleClearPoints}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-white/10 bg-[#1b1b2b] px-2 py-1 text-[10px] font-semibold text-[#fca5a5] transition hover:border-[#e03e48]/60 hover:bg-[#2a151c]"
                >
                  <Trash2 className="h-3 w-3" />
                  Limpar
                </button>
                <button
                  type="button"
                  onClick={() => setCustomAllocated(null)}
                  disabled={!customAllocated}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-white/10 bg-[#1b1b2b] px-2 py-1 text-[10px] font-semibold text-[#ceced6] transition hover:text-white disabled:opacity-40"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar
                </button>
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleCopyBuildIds}
                    title="Copiar o conteúdo JSON do arquivo .build"
                    className="inline-flex items-center justify-center gap-1 rounded-md border border-white/10 bg-[#1b1b2b] px-2 py-1 text-[10px] font-semibold text-[#ceced6] transition hover:border-[#f2bf43]/40 hover:text-[#f2bf43]"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3 w-3 text-[#4ade80]" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copiar .build
                      </>
                    )}
                  </button>
                ) : (
                  <Link
                    href="/entrar?callbackUrl=/build-planner"
                    title="Somente usuários logados podem copiar o conteúdo .build"
                    className="inline-flex items-center justify-center gap-1 rounded-md border border-white/10 bg-[#171726] px-2 py-1 text-[10px] font-semibold text-[#94a3b8] transition hover:border-[#f2bf43]/40 hover:text-[#f2bf43]"
                  >
                    <Lock className="h-3 w-3" />
                    Copiar
                  </Link>
                )}
              </div>

              {profileSaveMsg && (
                <p
                  className={`rounded-md border px-2 py-1 text-[10px] ${
                    profileSaveMsg.type === "success"
                      ? "border-[#22c55e]/40 bg-[#14261c] text-[#bbf7d0]"
                      : "border-[#ef4444]/40 bg-[#2a151c] text-[#fecaca]"
                  }`}
                >
                  {profileSaveMsg.text}{" "}
                  {profileSaveMsg.type === "success" && (
                    <Link href="/perfil" className="font-bold underline">
                      Ver no Perfil
                    </Link>
                  )}
                </p>
              )}

              <p className="text-[9px] leading-tight text-[#94a3b8]">
                {showOriginalEn
                  ? "In-game folder: Documents\\My Games\\Path of Exile 2\\BuildPlanner\\"
                  : "Pasta do jogo: Documentos\\My Games\\Path of Exile 2\\BuildPlanner\\"}
              </p>
            </div>
          )}

          {/* Atributos + Efeitos Derivados Oficiais do PoE 2 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
                {showOriginalEn
                  ? "Attributes & Derived Effects"
                  : "Atributos & Efeitos Derivados"}
              </p>
              <span className="font-mono text-[9px] text-[#94a3b8]">
                PoE 2 (1:2 / 1:5 / 1:2)
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center">
              {/* FOR (STR) */}
              <div className="rounded-lg border border-[#ef4444]/30 bg-[#ef4444]/10 px-1.5 py-2">
                <span className="block text-[9px] font-semibold text-[#fca5a5]">
                  FOR (STR)
                </span>
                <span className="font-mono text-base font-extrabold text-white">
                  {summary.attributes.totalStr}
                </span>
                <span className="block font-mono text-[9px] text-[#cbd5e1]">
                  base {summary.attributes.baseStr}
                  {summary.attributes.addedStr !== 0 && (
                    <span
                      className={
                        summary.attributes.addedStr > 0
                          ? " text-[#86efac]"
                          : " text-[#fca5a5]"
                      }
                    >
                      {" "}
                      {summary.attributes.addedStr > 0 ? "+" : ""}
                      {summary.attributes.addedStr}
                    </span>
                  )}
                </span>
                <div className="mt-1 border-t border-[#ef4444]/20 pt-1 text-[9px] leading-tight text-[#fecaca]">
                  <span className="font-mono font-bold">
                    +{summary.attributes.lifeFromStr}
                  </span>{" "}
                  {showOriginalEn ? "Max Life" : "Vida Máx."}
                  {summary.attributes.addedLifeFromStr !== 0 && (
                    <span
                      className={`block font-mono text-[8px] ${
                        summary.attributes.addedLifeFromStr > 0
                          ? "text-[#86efac]"
                          : "text-[#fca5a5]"
                      }`}
                    >
                      ({summary.attributes.addedLifeFromStr > 0 ? "+" : ""}
                      {summary.attributes.addedLifeFromStr} árvore)
                    </span>
                  )}
                </div>
              </div>

              {/* DES (DEX) */}
              <div className="rounded-lg border border-[#22c55e]/30 bg-[#22c55e]/10 px-1.5 py-2">
                <span className="block text-[9px] font-semibold text-[#86efac]">
                  DES (DEX)
                </span>
                <span className="font-mono text-base font-extrabold text-white">
                  {summary.attributes.totalDex}
                </span>
                <span className="block font-mono text-[9px] text-[#cbd5e1]">
                  base {summary.attributes.baseDex}
                  {summary.attributes.addedDex !== 0 && (
                    <span
                      className={
                        summary.attributes.addedDex > 0
                          ? " text-[#86efac]"
                          : " text-[#fca5a5]"
                      }
                    >
                      {" "}
                      {summary.attributes.addedDex > 0 ? "+" : ""}
                      {summary.attributes.addedDex}
                    </span>
                  )}
                </span>
                <div className="mt-1 border-t border-[#22c55e]/20 pt-1 text-[9px] leading-tight text-[#bbf7d0]">
                  <span className="font-mono font-bold">
                    +{summary.attributes.accuracyFromDex}
                  </span>{" "}
                  {showOriginalEn ? "Accuracy" : "Precisão"}
                  {summary.attributes.addedAccuracyFromDex !== 0 && (
                    <span
                      className={`block font-mono text-[8px] ${
                        summary.attributes.addedAccuracyFromDex > 0
                          ? "text-[#86efac]"
                          : "text-[#fca5a5]"
                      }`}
                    >
                      ({summary.attributes.addedAccuracyFromDex > 0 ? "+" : ""}
                      {summary.attributes.addedAccuracyFromDex} árvore)
                    </span>
                  )}
                </div>
              </div>

              {/* INT */}
              <div className="rounded-lg border border-[#3b82f6]/30 bg-[#3b82f6]/10 px-1.5 py-2">
                <span className="block text-[9px] font-semibold text-[#93c5fd]">
                  INT
                </span>
                <span className="font-mono text-base font-extrabold text-white">
                  {summary.attributes.totalInt}
                </span>
                <span className="block font-mono text-[9px] text-[#cbd5e1]">
                  base {summary.attributes.baseInt}
                  {summary.attributes.addedInt !== 0 && (
                    <span
                      className={
                        summary.attributes.addedInt > 0
                          ? " text-[#86efac]"
                          : " text-[#fca5a5]"
                      }
                    >
                      {" "}
                      {summary.attributes.addedInt > 0 ? "+" : ""}
                      {summary.attributes.addedInt}
                    </span>
                  )}
                </span>
                <div className="mt-1 border-t border-[#3b82f6]/20 pt-1 text-[9px] leading-tight text-[#bfdbfe]">
                  <span className="font-mono font-bold">
                    +{summary.attributes.manaFromInt}
                  </span>{" "}
                  {showOriginalEn ? "Max Mana" : "Mana Máx."}
                  {summary.attributes.addedManaFromInt !== 0 && (
                    <span
                      className={`block font-mono text-[8px] ${
                        summary.attributes.addedManaFromInt > 0
                          ? "text-[#86efac]"
                          : "text-[#fca5a5]"
                      }`}
                    >
                      ({summary.attributes.addedManaFromInt > 0 ? "+" : ""}
                      {summary.attributes.addedManaFromInt} árvore)
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Prévia ao Vivo de Ganho e Perda ao passar o mouse em um nó */}
        {hoverDelta && (
          <div
            className={`rounded-xl border p-3 ${
              hoverDelta.mode === "allocate"
                ? "border-[#38bdf8]/50 bg-[#0f1d2e]"
                : "border-[#ef4444]/50 bg-[#261219]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-white">
                {hoverDelta.mode === "allocate" ? (
                  <>
                    <TrendingUp className="h-3.5 w-3.5 text-[#38bdf8]" />
                    {showOriginalEn
                      ? "Allocation Preview"
                      : "Prévia ao Alocar"}
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-3.5 w-3.5 text-[#fca5a5]" />
                    {showOriginalEn ? "Refund Preview" : "Prévia ao Remover"}
                  </>
                )}
              </p>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  hoverDelta.pointDelta > 0
                    ? "bg-[#38bdf8]/20 text-[#7dd3fc]"
                    : "bg-[#ef4444]/20 text-[#fca5a5]"
                }`}
              >
                {hoverDelta.pointDelta > 0 ? "+" : ""}
                {hoverDelta.pointDelta}{" "}
                {Math.abs(hoverDelta.pointDelta) === 1 ? "pt" : "pts"}
              </span>
            </div>

            {(hoverDelta.strDelta !== 0 ||
              hoverDelta.dexDelta !== 0 ||
              hoverDelta.intDelta !== 0) && (
              <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[10px]">
                {hoverDelta.strDelta !== 0 && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-bold ${
                      hoverDelta.strDelta > 0
                        ? "bg-[#22c55e]/20 text-[#86efac]"
                        : "bg-[#ef4444]/20 text-[#fca5a5]"
                    }`}
                  >
                    {hoverDelta.strDelta > 0 ? "+" : ""}
                    {hoverDelta.strDelta} FOR ({hoverDelta.lifeDelta > 0 ? "+" : ""}
                    {hoverDelta.lifeDelta} Vida)
                  </span>
                )}
                {hoverDelta.dexDelta !== 0 && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-bold ${
                      hoverDelta.dexDelta > 0
                        ? "bg-[#22c55e]/20 text-[#86efac]"
                        : "bg-[#ef4444]/20 text-[#fca5a5]"
                    }`}
                  >
                    {hoverDelta.dexDelta > 0 ? "+" : ""}
                    {hoverDelta.dexDelta} DES (
                    {hoverDelta.accuracyDelta > 0 ? "+" : ""}
                    {hoverDelta.accuracyDelta} Prec.)
                  </span>
                )}
                {hoverDelta.intDelta !== 0 && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-bold ${
                      hoverDelta.intDelta > 0
                        ? "bg-[#22c55e]/20 text-[#86efac]"
                        : "bg-[#ef4444]/20 text-[#fca5a5]"
                    }`}
                  >
                    {hoverDelta.intDelta > 0 ? "+" : ""}
                    {hoverDelta.intDelta} INT ({hoverDelta.manaDelta > 0 ? "+" : ""}
                    {hoverDelta.manaDelta} Mana)
                  </span>
                )}
              </div>
            )}

            {hoverDelta.gains.length > 0 && (
              <div className="mt-2">
                <p className="text-[9px] font-bold uppercase tracking-wider text-[#86efac]">
                  {showOriginalEn ? "Gains" : "Ganhos"}
                </p>
                <ul className="mt-0.5 space-y-0.5 text-[10px] text-[#dcfce7]">
                  {hoverDelta.gains.slice(0, 5).map((g) => (
                    <li key={g.key} className="flex items-start gap-1">
                      <span className="font-mono font-bold text-[#4ade80]">+</span>
                      <span>{g.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {hoverDelta.losses.length > 0 && (
              <div className="mt-1.5">
                <p className="text-[9px] font-bold uppercase tracking-wider text-[#fca5a5]">
                  {showOriginalEn ? "Losses / Downsides" : "Perdas / Penalidades"}
                </p>
                <ul className="mt-0.5 space-y-0.5 text-[10px] text-[#fee2e2]">
                  {hoverDelta.losses.slice(0, 5).map((l) => (
                    <li key={l.key} className="flex items-start gap-1">
                      <span className="font-mono font-bold text-[#f87171]">-</span>
                      <span>{l.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Card 3: Efeitos Agregados das Habilidades (Ganhos & Perdas por Categoria) */}
        <div className="rounded-xl border border-white/10 bg-[#232333] p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-white">
              {showOriginalEn
                ? "Passive Effects (Gains & Losses)"
                : "Efeitos das Habilidades"}
            </h4>
            <div className="flex items-center gap-1 font-mono text-[10px]">
              <span
                className="rounded bg-[#22c55e]/15 px-1.5 py-0.5 font-bold text-[#86efac]"
                title="Total de efeitos positivos ativos"
              >
                +{summary.statsSummary.gains.length}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-bold ${
                  summary.statsSummary.losses.length > 0
                    ? "bg-[#ef4444]/20 text-[#fca5a5]"
                    : "bg-white/5 text-[#64748b]"
                }`}
                title="Total de perdas ou penalidades ativas"
              >
                -{summary.statsSummary.losses.length}
              </span>
            </div>
          </div>

          {/* Abas de filtro */}
          <div className="mb-2 flex flex-wrap gap-1">
            {(
              [
                {
                  id: "all",
                  label: showOriginalEn ? "All" : "Todos",
                  count: summary.statsSummary.allStats.length,
                },
                {
                  id: "gains",
                  label: showOriginalEn ? "Gains" : "Ganhos",
                  count: summary.statsSummary.gains.length,
                },
                {
                  id: "losses",
                  label: showOriginalEn ? "Losses" : "Perdas",
                  count: summary.statsSummary.losses.length,
                },
                {
                  id: "offense",
                  label: showOriginalEn ? "Offense" : "Ofensivo",
                  count: summary.statsSummary.byCategory.offense.length,
                },
                {
                  id: "defense",
                  label: showOriginalEn ? "Defense" : "Defesa",
                  count: summary.statsSummary.byCategory.defense.length,
                },
                {
                  id: "utility",
                  label: showOriginalEn ? "Utility" : "Utilidade",
                  count: summary.statsSummary.byCategory.utility.length,
                },
              ] as const
            ).map((tab) => {
              const active = statsTab === tab.id;
              const isLossTab = tab.id === "losses" && tab.count > 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatsTab(tab.id)}
                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition ${
                    active
                      ? isLossTab
                        ? "border-[#ef4444] bg-[#ef4444]/25 text-[#fecaca]"
                        : "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                      : isLossTab
                        ? "border-[#ef4444]/35 bg-[#2a151c] text-[#fca5a5] hover:border-[#ef4444]"
                        : "border-white/10 bg-[#171726] text-[#a9a9b8] hover:text-white"
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          {/* Lista agregada de efeitos */}
          {activeStatsList.length === 0 ? (
            <p className="rounded-lg border border-white/5 bg-[#171726] px-2.5 py-3 text-center text-[11px] text-[#94a3b8]">
              {statsTab === "losses"
                ? showOriginalEn
                  ? "No active downsides or penalties in this build."
                  : "Nenhuma perda ou penalidade ativa nesta build."
                : showOriginalEn
                  ? "Click nodes on the tree to see aggregated effects, gains and losses."
                  : "Clique nos nós da árvore para ver os efeitos somados, ganhos e perdas."}
            </p>
          ) : (
            <ul className="max-h-64 space-y-1 overflow-y-auto pr-1 text-[11px] leading-snug">
              {activeStatsList.map((stat) => {
                const isLoss = stat.polarity === "loss";
                const isGain = stat.polarity === "gain";
                return (
                  <li
                    key={stat.key}
                    className={`flex items-start justify-between gap-2 rounded-md border px-2 py-1 ${
                      isLoss
                        ? "border-[#ef4444]/35 bg-[#2a151c]/80 text-[#fecaca]"
                        : isGain
                          ? "border-[#22c55e]/20 bg-[#15201c]/70 text-[#dbeafe]"
                          : "border-[#f2bf43]/25 bg-[#1c1b29] text-[#fef08a]"
                    }`}
                  >
                    <span className="flex items-start gap-1.5">
                      {isLoss ? (
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-[#f87171]" />
                      ) : isGain ? (
                        <TrendingUp className="mt-0.5 h-3 w-3 shrink-0 text-[#4ade80]" />
                      ) : (
                        <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#f2bf43]" />
                      )}
                      <span>{renderHighlightedStat(stat.text)}</span>
                    </span>
                    {stat.count > 1 && (
                      <span className="shrink-0 rounded bg-white/10 px-1 py-0.5 font-mono text-[9px] text-[#cbd5e1]">
                        {stat.count}×
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Card 4: Keystones, Notáveis de Ascendência, Notáveis Principais e Campanha */}
        {(summary.keystones.length > 0 ||
          summary.ascNodes.length > 0 ||
          summary.notables.length > 0 ||
          summary.activeRimList.length > 0) && (
          <div className="space-y-3 rounded-xl border border-white/10 bg-[#232333] p-3">
            {summary.keystones.length > 0 && (
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#fc7c00]">
                  {showOriginalEn
                    ? "Active Keystones"
                    : "Keystones Ativas (clique para focar)"}
                </p>
                <ul className="space-y-1">
                  {summary.keystones.map((k) => (
                    <li key={k.id}>
                      <button
                        type="button"
                        onClick={() => focusOnWorld(k.x, k.y, 0.2)}
                        className="w-full rounded-md border border-[#fc7c00]/30 bg-[#1b1b2b] px-2 py-1 text-left text-[11px] transition hover:border-[#fc7c00]"
                      >
                        <span className="font-semibold text-white">
                          {showOriginalEn
                            ? k.name
                            : k.namePt !== k.name
                              ? `${k.namePt} (${k.name})`
                              : k.namePt}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {summary.ascNodes.length > 0 && (
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#fda4af]">
                  {showOriginalEn
                    ? "Ascendancy Notables"
                    : "Notáveis de Ascendência"}
                </p>
                <div className="flex flex-wrap gap-1">
                  {summary.ascNodes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => focusOnWorld(n.x, n.y, 0.2)}
                      className="rounded-md border border-[#e03e48]/40 bg-[#2a151c] px-2 py-0.5 text-left text-[10px] text-[#fecdd3] transition hover:border-[#e03e48]"
                    >
                      <span className="font-semibold">
                        {showOriginalEn
                          ? n.name
                          : n.namePt !== n.name
                            ? `${n.namePt} (${n.name})`
                            : n.namePt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {summary.notables.length > 0 && (
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#f2bf43]">
                  {showOriginalEn ? "Main Notables" : "Notáveis Principais"}
                </p>
                <div className="flex flex-wrap gap-1">
                  {summary.notables.slice(0, 24).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => focusOnWorld(n.x, n.y, 0.2)}
                      className="rounded-md border border-[#f2bf43]/30 bg-[#1b1b2b] px-1.5 py-0.5 text-[10px] text-[#ceced6] transition hover:border-[#f2bf43] hover:text-white"
                    >
                      {showOriginalEn
                        ? n.name
                        : n.namePt !== n.name
                          ? `${n.namePt} (${n.name})`
                          : n.namePt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {summary.activeRimList.length > 0 && (
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#7dd3fc]">
                  {showOriginalEn
                    ? "Permanent Campaign Bonuses"
                    : "Bônus Permanentes de Campanha"}
                </p>
                <div className="flex flex-wrap gap-1">
                  {summary.activeRimList.map((b) => (
                    <span
                      key={b.id}
                      className="rounded-md border border-[#38bdf8]/35 bg-[#122638] px-1.5 py-0.5 text-[10px] text-[#bae6fd]"
                    >
                      {showOriginalEn ? b.nameEn : b.namePt}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {ascendancyOrderPt.length > 0 && (
          <div className="rounded-xl border border-white/10 bg-[#232333] p-3">
            <h4 className="mb-2 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-white">
              <Sparkles className="h-3.5 w-3.5 text-[#f2bf43]" />
              Ordem de Ascendência
            </h4>
            <ol className="space-y-1.5 text-[11px] text-[#ceced6]">
              {ascendancyOrderPt.map((step) => (
                <li
                  key={step}
                  className="rounded-lg border border-white/5 bg-[#1b1b2b] px-2.5 py-1.5"
                >
                  {step}
                </li>
              ))}
            </ol>
          </div>
        )}
      </aside>
    </div>
  );
}
