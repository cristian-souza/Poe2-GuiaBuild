"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Castle,
  Clock,
  Crosshair,
  Crown,
  Flame,
  Hourglass,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Swords,
  Table2,
  TrendingDown,
  Trophy,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  EndgameCastleNode,
  EndgameCastlesSnapshot,
} from "@/lib/poe2-api";
import {
  computeCastlePowerForecast,
  computeFactionWarSummaries,
  computeTopConquerors,
  formatDurationPt,
  getTimeHeldMs,
} from "@/lib/poe2-castles-analytics";

const LEAGUE_OPTIONS = [
  { id: "Conquerors of Wraeclast", label: "Softcore (1.0.1)" },
  { id: "HC Conquerors of Wraeclast", label: "Hardcore" },
  { id: "SSF Conquerors of Wraeclast", label: "SSF" },
] as const;

// Paleta oficial das facções no jogo (Maraketh=Dourado, Ezomyte=Carmesim, Karui=Verde Esmeralda)
const FACTION_COLORS: Record<
  string,
  { hex: string; territory: string; badge: string; labelPt: string }
> = {
  Maraketh: {
    hex: "#f2bf43",
    territory: "rgba(242, 191, 67, 0.22)",
    badge: "border-[#f2bf43]/45 bg-[#f2bf43]/15 text-[#f2bf43]",
    labelPt: "Maraketh",
  },
  Ezomyte: {
    hex: "#e03e48",
    territory: "rgba(224, 62, 72, 0.22)",
    badge: "border-[#e03e48]/45 bg-[#e03e48]/15 text-[#fca5a5]",
    labelPt: "Ezomita",
  },
  Karui: {
    hex: "#22c55e",
    territory: "rgba(34, 197, 94, 0.22)",
    badge: "border-[#22c55e]/45 bg-[#22c55e]/15 text-[#86efac]",
    labelPt: "Karui",
  },
  Vaal: {
    hex: "#c084fc",
    territory: "rgba(192, 132, 252, 0.2)",
    badge: "border-[#c084fc]/45 bg-[#c084fc]/15 text-[#e9d5ff]",
    labelPt: "Vaal",
  },
  Kalguur: {
    hex: "#38bdf8",
    territory: "rgba(56, 189, 248, 0.2)",
    badge: "border-[#38bdf8]/45 bg-[#38bdf8]/15 text-[#7dd3fc]",
    labelPt: "Kalguur",
  },
};

function getFactionStyle(faction: string) {
  return (
    FACTION_COLORS[faction] ?? {
      hex: "#94a3b8",
      territory: "rgba(148, 163, 184, 0.16)",
      badge: "border-white/15 bg-white/10 text-[#ceced6]",
      labelPt: faction,
    }
  );
}

function formatAccountShort(account?: string | null): string {
  if (!account) return "Sem dono";
  return account.split("#")[0] || "Sem dono";
}

function formatAccountFull(account?: string | null): string {
  return account || "Sem dono";
}

function formatCapturedDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function drawCastleNodeWithPowerRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  strength: number,
  indexNum: number,
  isVisible: boolean,
  isHighlighted: boolean,
  isNeighborHighlight: boolean,
  isFrontlineHighlighted: boolean
) {
  ctx.save();
  ctx.globalAlpha = isVisible ? 1 : 0.14;

  const r = size * (isHighlighted ? 1.24 : isNeighborHighlight ? 1.1 : 1);

  // Anel externo de Poder (0% a 100%, estilo exalted.gg)
  const ringR = r + 3.6;
  ctx.beginPath();
  ctx.arc(x, y, ringR, 0, Math.PI * 2);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.stroke();

  const clampedStrength = Math.max(0, Math.min(1, strength));
  if (clampedStrength > 0.01) {
    ctx.beginPath();
    ctx.arc(
      x,
      y,
      ringR,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * clampedStrength
    );
    ctx.lineWidth = isHighlighted ? 3 : 2.4;
    ctx.strokeStyle =
      clampedStrength < 0.45 ? "#fb923c" : isHighlighted ? "#ffffff" : color;
    ctx.stroke();
  }

  // Anel tracejado para Frontline quando ativo
  if (isFrontlineHighlighted && isVisible) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, ringR + 3.5, 0, Math.PI * 2);
    ctx.setLineDash([3, 2.5]);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "#fb923c";
    ctx.stroke();
    ctx.restore();
  }

  // Medalhão base escuro
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#10131f";
  ctx.fill();
  ctx.lineWidth = isHighlighted ? 2.2 : 1.2;
  ctx.strokeStyle = isHighlighted ? "#fde047" : `${color}cc`;
  ctx.stroke();

  // Silhueta de castelo com ameias
  const w = r * 1.04;
  const h = r * 0.9;
  const left = x - w / 2;
  const bottom = y + h * 0.48;
  const topWall = y - h * 0.12;
  const topCrest = y - h * 0.46;
  const merlonW = w / 5;

  ctx.fillStyle = isVisible ? color : "#64748b";
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(left, topCrest);
  ctx.lineTo(left + merlonW, topCrest);
  ctx.lineTo(left + merlonW, topWall);
  ctx.lineTo(left + merlonW * 2, topWall);
  ctx.lineTo(left + merlonW * 2, topCrest);
  ctx.lineTo(left + merlonW * 3, topCrest);
  ctx.lineTo(left + merlonW * 3, topWall);
  ctx.lineTo(left + merlonW * 4, topWall);
  ctx.lineTo(left + merlonW * 4, topCrest);
  ctx.lineTo(left + w, topCrest);
  ctx.lineTo(left + w, bottom);
  ctx.closePath();
  ctx.fill();

  // Portão
  ctx.fillStyle = "#0b0e17";
  ctx.beginPath();
  ctx.arc(x, bottom - h * 0.14, w * 0.17, Math.PI, 0);
  ctx.lineTo(x + w * 0.17, bottom);
  ctx.lineTo(x - w * 0.17, bottom);
  ctx.closePath();
  ctx.fill();

  // Número discreto do castelo ao lado (0–99)
  if (isVisible) {
    ctx.font = "700 9px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = isHighlighted ? "#fde047" : "rgba(226, 226, 234, 0.78)";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(String(indexNum), x + ringR + 3, y - ringR * 0.55);
  }

  ctx.restore();
}

/**
 * Minimapa SVG de vizinhança imediata do castelo selecionado (estilo exalted.gg)
 */
function CastleNeighborhoodMinimap({
  castle,
  neighbors,
  onSelectCastle,
}: {
  castle: EndgameCastleNode;
  neighbors: EndgameCastleNode[];
  onSelectCastle: (c: EndgameCastleNode) => void;
}) {
  const cx = 110;
  const cy = 70;
  const orbitR = 46;
  const centerStyle = getFactionStyle(castle.faction);

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0d101b] p-2">
      <span className="absolute top-1.5 right-2 font-mono text-[9px] font-bold tracking-widest text-[#7f8aa3]">
        NORTE ↑
      </span>
      <svg viewBox="0 0 220 140" className="h-32 w-full">
        {neighbors.map((n, idx) => {
          const angle = (idx / Math.max(1, neighbors.length)) * Math.PI * 2 - Math.PI / 2;
          const nx = cx + Math.cos(angle) * orbitR;
          const ny = cy + Math.sin(angle) * orbitR;
          const isEnemy = n.faction !== castle.faction;
          const nStyle = getFactionStyle(n.faction);
          return (
            <g
              key={n.index}
              className="cursor-pointer"
              onClick={() => onSelectCastle(n)}
            >
              <line
                x1={cx}
                y1={cy}
                x2={nx}
                y2={ny}
                stroke={isEnemy ? "#fb923c" : `${centerStyle.hex}88`}
                strokeWidth={isEnemy ? 1.8 : 1.2}
                strokeDasharray="3 3"
              />
              <circle
                cx={nx}
                cy={ny}
                r={11}
                fill="#10131f"
                stroke={nStyle.hex}
                strokeWidth={1.8}
              />
              <text
                x={nx}
                y={ny + 3}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="8.5"
                fontFamily="monospace"
                fontWeight="700"
              >
                #{n.index}
              </text>
            </g>
          );
        })}

        {/* Castelo Central */}
        <circle
          cx={cx}
          cy={cy}
          r={16}
          fill="#15192a"
          stroke={centerStyle.hex}
          strokeWidth={2.5}
        />
        <text
          x={cx}
          y={cy + 3.5}
          textAnchor="middle"
          fill="#fde047"
          fontSize="10"
          fontFamily="monospace"
          fontWeight="800"
        >
          #{castle.index}
        </text>
      </svg>
    </div>
  );
}

export function CastlesMapClient({
  initialData,
}: {
  initialData: EndgameCastlesSnapshot;
}) {
  const [snapshot, setSnapshot] = useState(initialData);
  const [league, setLeague] = useState<string>(initialData.league);
  const [selectedFaction, setSelectedFaction] = useState<string>("");
  const [onlyFrontline, setOnlyFrontline] = useState(false);
  const [showTableDrawer, setShowTableDrawer] = useState(false);
  const [sortMode, setSortMode] = useState<
    "commanders" | "recent" | "strength" | "weakest"
  >("commanders");
  const [search, setSearch] = useState("");
  const [hovered, setHovered] = useState<EndgameCastleNode | null>(null);
  const [selectedCastle, setSelectedCastle] =
    useState<EndgameCastleNode | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [refreshing, setRefreshing] = useState(false);
  const [viewportTick, setViewportTick] = useState(0);
  const [bgLoaded, setBgLoaded] = useState(false);

  // Câmera unificada (1:1 entre imagem de fundo e ícones)
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  const offsetRef = useRef(offset);
  zoomRef.current = zoom;
  offsetRef.current = offset;
  const [isDragging, setIsDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origOx: 0,
    origOy: 0,
  });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const pinchRef = useRef<{
    dist: number;
    zoom: number;
    ox: number;
    oy: number;
    midX: number;
    midY: number;
  } | null>(null);
  const wasPinchingRef = useRef(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = "/images/maps/wraeclast-war-map.webp";
    img.onload = () => {
      bgImgRef.current = img;
      setBgLoaded(true);
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFullscreen]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setViewportTick((v) => v + 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, [isFullscreen]);

  const castleByIndex = useMemo(() => {
    const map = new Map<number, EndgameCastleNode>();
    for (const c of snapshot.castles) map.set(c.index, c);
    return map;
  }, [snapshot.castles]);

  const frontlineSet = useMemo(() => {
    const set = new Set<number>();
    for (const c of snapshot.castles) {
      for (const adjIdx of c.adjacent_castle_indices ?? []) {
        const neighbor = castleByIndex.get(adjIdx);
        if (neighbor && neighbor.faction !== c.faction) {
          set.add(c.index);
          break;
        }
      }
    }
    return set;
  }, [snapshot.castles, castleByIndex]);

  const factionSummaries = useMemo(
    () => computeFactionWarSummaries(snapshot.castles, frontlineSet),
    [snapshot.castles, frontlineSet]
  );

  // 5 Rankings Rápidos (estilo exalted.gg — Top 3 clicáveis de cada categoria)
  const quickRankings = useMemo(() => {
    const list = snapshot.castles;
    const weakest = [...list]
      .sort((a, b) => a.relative_strength - b.relative_strength)
      .slice(0, 3);
    const recent = [...list]
      .sort((a, b) => (b.captured ?? "").localeCompare(a.captured ?? ""))
      .slice(0, 3);
    const longestHeld = [...list]
      .filter((c) => Boolean(c.captured))
      .sort((a, b) => (a.captured ?? "").localeCompare(b.captured ?? ""))
      .slice(0, 3);
    const mostProtected = [...list]
      .sort((a, b) => b.commanders - a.commanders)
      .slice(0, 3);
    const topConquerors = computeTopConquerors(list).slice(0, 3);

    return { weakest, recent, longestHeld, mostProtected, topConquerors };
  }, [snapshot.castles]);

  const protectionRankByIndex = useMemo(() => {
    const sorted = [...snapshot.castles].sort(
      (a, b) => b.commanders - a.commanders
    );
    const map = new Map<number, number>();
    sorted.forEach((c, i) => map.set(c.index, i + 1));
    return map;
  }, [snapshot.castles]);

  const filteredCastles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.castles.filter((c) => {
      if (selectedFaction && c.faction !== selectedFaction) return false;
      if (onlyFrontline && !frontlineSet.has(c.index)) return false;
      if (q) {
        const hay = `${c.account ?? ""} ${c.faction} #${c.index}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [snapshot.castles, selectedFaction, onlyFrontline, frontlineSet, search]);

  const sortedFilteredList = useMemo(() => {
    const copy = [...filteredCastles];
    if (sortMode === "recent") {
      copy.sort((a, b) => (b.captured ?? "").localeCompare(a.captured ?? ""));
    } else if (sortMode === "strength") {
      copy.sort((a, b) => b.relative_strength - a.relative_strength);
    } else if (sortMode === "weakest") {
      copy.sort((a, b) => a.relative_strength - b.relative_strength);
    } else {
      copy.sort((a, b) => b.commanders - a.commanders);
    }
    return copy;
  }, [filteredCastles, sortMode]);

  const bounds = useMemo(() => {
    if (snapshot.castles.length === 0) {
      return { minX: -15, maxX: 15, minY: -15, maxY: 15 };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const c of snapshot.castles) {
      if (c.block_x < minX) minX = c.block_x;
      if (c.block_x > maxX) maxX = c.block_x;
      if (c.block_y < minY) minY = c.block_y;
      if (c.block_y > maxY) maxY = c.block_y;
    }
    return { minX, maxX, minY, maxY };
  }, [snapshot.castles]);

  const projectBase = useCallback(
    (bx: number, by: number, width: number, height: number) => {
      const pad = 62;
      const spanX = Math.max(1, bounds.maxX - bounds.minX);
      const spanY = Math.max(1, bounds.maxY - bounds.minY);
      return {
        bx: pad + ((bx - bounds.minX) / spanX) * (width - pad * 2),
        by: pad + ((by - bounds.minY) / spanY) * (height - pad * 2),
      };
    },
    [bounds]
  );

  const project = useCallback(
    (bx: number, by: number, width: number, height: number) => {
      const base = projectBase(bx, by, width, height);
      const cx = width / 2;
      const cy = height / 2;
      return {
        x: cx + (base.bx - cx) * zoom + offset.x,
        y: cy + (base.by - cy) * zoom + offset.y,
      };
    },
    [projectBase, zoom, offset]
  );

  const resetView = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const focusCastle = useCallback(
    (castle: EndgameCastleNode) => {
      setSelectedCastle(castle);
      setShowTableDrawer(false);
      const el = containerRef.current;
      if (!el) return;
      const width = el.clientWidth;
      const height = el.clientHeight;
      const targetZoom = Math.max(zoom, 1.75);
      const base = projectBase(castle.block_x, castle.block_y, width, height);
      const cx = width / 2;
      const cy = height / 2;
      setZoom(targetZoom);
      setOffset({
        x: -(base.bx - cx) * targetZoom,
        y: -(base.by - cy) * targetZoom,
      });
    },
    [projectBase, zoom]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const cx = rect.width / 2;
      const cy = rect.height / 2;

      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setZoom((prevZoom) => {
        const nextZoom = Math.max(0.75, Math.min(3.5, prevZoom * factor));
        const ratio = nextZoom / prevZoom;
        setOffset((prev) => ({
          x: mx - cx - (mx - cx - prev.x) * ratio,
          y: my - cy - (my - cy - prev.y) * ratio,
        }));
        return nextZoom;
      });
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, []);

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

    ctx.fillStyle = "#0b0e17";
    ctx.fillRect(0, 0, width, height);

    // 1. Fundo cartográfico na EXATA mesma matriz 1:1 de câmera (fixo em relação aos castelos)
    const bgImg = bgImgRef.current;
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
      const boxRatio = width / height;
      let baseW = width;
      let baseH = height;
      if (boxRatio > imgRatio) {
        baseH = width / imgRatio;
      } else {
        baseW = height * imgRatio;
      }
      const baseX = (width - baseW) / 2;
      const baseY = (height - baseH) / 2;
      const cx = width / 2;
      const cy = height / 2;

      ctx.save();
      ctx.translate(cx + offset.x, cy + offset.y);
      ctx.scale(zoom, zoom);
      ctx.translate(-cx, -cy);
      ctx.globalAlpha = 0.78;
      ctx.drawImage(bgImg, baseX, baseY, baseW, baseH);
      ctx.restore();
    }

    const visibleSet = new Set(filteredCastles.map((c) => c.index));
    const focusNode = hovered ?? selectedCastle;
    const focusNeighbors = new Set<number>(
      focusNode?.adjacent_castle_indices ?? []
    );

    // 2. Territórios orgânicos (manchas/halos de domínio das facções estilo exalted.gg)
    for (const c of snapshot.castles) {
      if (!visibleSet.has(c.index)) continue;
      const { x, y } = project(c.block_x, c.block_y, width, height);
      if (x < -90 || x > width + 90 || y < -90 || y > height + 90) continue;
      const style = getFactionStyle(c.faction);
      const blobR = 46 * Math.min(2.2, Math.max(0.75, zoom));
      const grad = ctx.createRadialGradient(x, y, blobR * 0.15, x, y, blobR);
      grad.addColorStop(0, style.territory);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, blobR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Rotas tracejadas entre castelos vizinhos
    for (const c of snapshot.castles) {
      const p1 = project(c.block_x, c.block_y, width, height);
      const isCVisible = visibleSet.has(c.index);
      for (const adjIdx of c.adjacent_castle_indices ?? []) {
        if (adjIdx <= c.index) continue;
        const target = castleByIndex.get(adjIdx);
        if (!target) continue;
        const p2 = project(target.block_x, target.block_y, width, height);
        const bothVisible = isCVisible && visibleSet.has(target.index);
        const isFocusEdge =
          focusNode &&
          (focusNode.index === c.index || focusNode.index === target.index);
        const isEnemyBorder = c.faction !== target.faction;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);

        if (isFocusEdge) {
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = isEnemyBorder
            ? "rgba(251, 146, 60, 0.95)"
            : "rgba(253, 224, 71, 0.92)";
        } else if (bothVisible) {
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = isEnemyBorder ? 1.5 : 1.1;
          ctx.strokeStyle = isEnemyBorder
            ? "rgba(251, 146, 60, 0.45)"
            : "rgba(255, 255, 255, 0.22)";
        } else {
          ctx.lineWidth = 0.6;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Castelos com Anel Radial de Poder (0–100%)
    for (const c of snapshot.castles) {
      const { x, y } = project(c.block_x, c.block_y, width, height);
      if (x < -48 || x > width + 48 || y < -48 || y > height + 48) continue;

      const isVisible = visibleSet.has(c.index);
      const isHighlighted =
        hovered?.index === c.index || selectedCastle?.index === c.index;
      const isNeighbor = Boolean(focusNode && focusNeighbors.has(c.index));
      const isFrontlineHighlighted = onlyFrontline && frontlineSet.has(c.index);
      const style = getFactionStyle(c.faction);
      const baseSize =
        Math.min(13.5, Math.max(8, 8 + Math.log10(c.commanders + 1) * 2.8)) *
        Math.min(1.4, Math.max(0.85, Math.sqrt(zoom)));

      drawCastleNodeWithPowerRing(
        ctx,
        x,
        y,
        baseSize,
        style.hex,
        c.relative_strength,
        c.index,
        isVisible,
        isHighlighted,
        isNeighbor,
        isFrontlineHighlighted
      );

      if (isVisible && (zoom >= 1.45 || isHighlighted)) {
        ctx.save();
        ctx.font = isHighlighted
          ? "700 11px ui-sans-serif, system-ui, sans-serif"
          : "600 10px ui-sans-serif, system-ui, sans-serif";
        const label = `#${c.index} ${formatAccountShort(c.account).slice(0, 12)}`;
        const metrics = ctx.measureText(label);
        const padX = 5;
        const bx = x - metrics.width / 2 - padX;
        const by = y + baseSize + 8;
        ctx.fillStyle = "rgba(11, 14, 23, 0.92)";
        ctx.fillRect(bx, by, metrics.width + padX * 2, 16);
        ctx.strokeStyle = isHighlighted ? "#f2bf43" : "rgba(255,255,255,0.14)";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, metrics.width + padX * 2, 16);
        ctx.fillStyle = isHighlighted ? "#fde047" : "#e2e2ea";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, x, by + 8.5);
        ctx.restore();
      }
    }
  }, [
    snapshot.castles,
    filteredCastles,
    castleByIndex,
    frontlineSet,
    onlyFrontline,
    project,
    hovered,
    selectedCastle,
    viewportTick,
    zoom,
    offset,
    bgLoaded,
  ]);

  const findCastleAt = (
    mx: number,
    my: number,
    width: number,
    height: number,
    isTouch = false
  ) => {
    let found: EndgameCastleNode | null = null;
    let bestDist = isTouch
      ? Math.max(26, 22 * Math.min(1.3, Math.sqrt(zoomRef.current)))
      : 19 * Math.min(1.3, Math.sqrt(zoomRef.current));
    for (const c of snapshot.castles) {
      const { x, y } = project(c.block_x, c.block_y, width, height);
      const d = Math.hypot(mx - x, my - y);
      if (d <= bestDist) {
        bestDist = d;
        found = c;
      }
    }
    return found;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignora
    }
    activePointersRef.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
    });

    if (activePointersRef.current.size === 1) {
      wasPinchingRef.current = false;
      pinchRef.current = null;
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        origOx: offsetRef.current.x,
        origOy: offsetRef.current.y,
      };
      setIsDragging(true);
    } else if (activePointersRef.current.size === 2) {
      const pts = [...activePointersRef.current.values()];
      const rect = e.currentTarget.getBoundingClientRect();
      const dist = Math.max(
        1,
        Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y)
      );
      pinchRef.current = {
        dist,
        zoom: zoomRef.current,
        ox: offsetRef.current.x,
        oy: offsetRef.current.y,
        midX: (pts[0]!.x + pts[1]!.x) / 2 - rect.left,
        midY: (pts[0]!.y + pts[1]!.y) / 2 - rect.top,
      };
      dragRef.current.moved = true;
      wasPinchingRef.current = true;
      setHovered(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      });
    }

    if (activePointersRef.current.size >= 2 && pinchRef.current) {
      const pts = [...activePointersRef.current.values()];
      const curDist = Math.max(
        1,
        Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y)
      );
      const curMidX = (pts[0]!.x + pts[1]!.x) / 2 - rect.left;
      const curMidY = (pts[0]!.y + pts[1]!.y) / 2 - rect.top;
      const p = pinchRef.current;
      const nextZoom = Math.min(3.5, Math.max(0.65, p.zoom * (curDist / p.dist)));
      const ratio = nextZoom / p.zoom;
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      setZoom(nextZoom);
      setOffset({
        x: curMidX - cx - (p.midX - cx - p.ox) * ratio,
        y: curMidY - cy - (p.midY - cy - p.oy) * ratio,
      });
      return;
    }

    if (activePointersRef.current.size === 1 && dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const threshold = e.pointerType === "touch" ? 8 : 4;
      if (Math.hypot(dx, dy) > threshold) dragRef.current.moved = true;
      setOffset({
        x: dragRef.current.origOx + dx,
        y: dragRef.current.origOy + dy,
      });
      return;
    }

    if (e.pointerType !== "mouse") return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const found = findCastleAt(mx, my, rect.width, rect.height, false);
    setHovered(found);
    if (found) setTooltipPos({ x: mx, y: my });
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

    if (activePointersRef.current.size === 1) {
      const [rem] = activePointersRef.current.values();
      pinchRef.current = null;
      if (rem) {
        dragRef.current = {
          active: true,
          moved: true,
          startX: rem.x,
          startY: rem.y,
          origOx: offsetRef.current.x,
          origOy: offsetRef.current.y,
        };
      }
      return;
    }

    const wasClick =
      !cancelled && !dragRef.current.moved && !wasPinchingRef.current;
    dragRef.current.active = false;
    pinchRef.current = null;
    wasPinchingRef.current = false;
    setIsDragging(false);

    if (!wasClick) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const isTouch = e.pointerType !== "mouse";
    const found = findCastleAt(
      e.clientX - rect.left,
      e.clientY - rect.top,
      rect.width,
      rect.height,
      isTouch
    );
    setSelectedCastle(found);
  };

  const fetchLeagueData = async (targetLeague: string) => {
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/poe2/castles?league=${encodeURIComponent(targetLeague)}`
      );
      if (res.ok) {
        const data = (await res.json()) as EndgameCastlesSnapshot;
        setSnapshot(data);
        setLeague(targetLeague);
        setSelectedCastle(null);
        setSelectedFaction("");
        resetView();
      }
    } finally {
      setRefreshing(false);
    }
  };

  const selectedNeighbors = useMemo(() => {
    if (!selectedCastle) return [];
    return (selectedCastle.adjacent_castle_indices ?? [])
      .map((id) => castleByIndex.get(id))
      .filter((c): c is EndgameCastleNode => Boolean(c));
  }, [selectedCastle, castleByIndex]);

  const selectedForecast = useMemo(() => {
    if (!selectedCastle) return null;
    return computeCastlePowerForecast(selectedCastle, castleByIndex);
  }, [selectedCastle, castleByIndex]);

  const totalCommandersAll = useMemo(
    () => factionSummaries.reduce((acc, f) => acc + f.totalCommanders, 0),
    [factionSummaries]
  );
  const totalCaptured24hAll = useMemo(
    () => factionSummaries.reduce((acc, f) => acc + f.capturedLast24h, 0),
    [factionSummaries]
  );

  const leadingFaction = factionSummaries[0];
  const mostWornFaction = useMemo(() => {
    if (factionSummaries.length === 0) return null;
    return [...factionSummaries].sort(
      (a, b) => a.avgStrengthPct - b.avgStrengthPct
    )[0];
  }, [factionSummaries]);

  const mapBoxClass = isFullscreen
    ? "fixed inset-2 z-50 flex flex-col overflow-hidden rounded-2xl border border-[#f2bf43]/40 bg-[#0b0e17] shadow-2xl sm:inset-4"
    : "relative flex flex-col overflow-hidden rounded-2xl border border-[#f2bf43]/25 bg-[#0b0e17] shadow-2xl";

  return (
    <div className="space-y-6">
      {/* Barra de Liga + Controles Rápidos */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#1d1d2d] p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="px-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
            Liga:
          </span>
          {LEAGUE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={refreshing}
              onClick={() => fetchLeagueData(opt.id)}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                league === opt.id
                  ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                  : "border-white/10 bg-[#151523] text-[#ceced6] hover:border-white/25 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyFrontline((prev) => !prev)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              onlyFrontline
                ? "border-orange-400 bg-orange-500/20 text-orange-200"
                : "border-white/10 bg-[#151523] text-[#ceced6] hover:border-orange-400/50 hover:text-orange-200"
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            Fronteiras ({frontlineSet.size})
          </button>

          <button
            type="button"
            onClick={() => setShowTableDrawer((prev) => !prev)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              showTableDrawer
                ? "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                : "border-white/10 bg-[#151523] text-[#ceced6] hover:border-[#f2bf43]/50 hover:text-white"
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Influência de Facção ({snapshot.totalCastles})
          </button>
        </div>
      </div>

      {/* MAPA HERO FULL-WIDTH (estilo exalted.gg) com HUD + Drawer Lateral */}
      <div className={mapBoxClass}>
        {/* Barra superior do mapa */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#1b1b2b] px-4 py-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
            <Castle className="h-4 w-4 text-[#f2bf43]" />
            Mapa de Guerra de Wraeclast ({filteredCastles.length} /{" "}
            {snapshot.totalCastles})
            <span className="ml-1 rounded bg-[#12121f] px-1.5 py-0.5 font-mono text-[10px] text-[#f2bf43]">
              {Math.round(zoom * 100)}%
            </span>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {/* Busca rápida integrada no topo do mapa */}
            <div className="relative w-44 sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Procurar castelo ou dono..."
                className="w-full rounded-md border border-white/15 bg-[#12121f] py-1 pr-2.5 pl-8 text-xs text-white placeholder-[#94a3b8] focus:border-[#f2bf43] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(3.5, +(z * 1.2).toFixed(2)))
                }
                className="cursor-pointer rounded-md border border-white/15 bg-[#232333] p-1.5 text-[#ceced6] hover:border-[#f2bf43] hover:text-[#f2bf43]"
                title="Aproximar"
                aria-label="Aumentar zoom"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(0.75, +(z / 1.2).toFixed(2)))
                }
                className="cursor-pointer rounded-md border border-white/15 bg-[#232333] p-1.5 text-[#ceced6] hover:border-[#f2bf43] hover:text-[#f2bf43]"
                title="Afastar"
                aria-label="Reduzir zoom"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetView}
                className="cursor-pointer rounded-md border border-white/15 bg-[#232333] p-1.5 text-[#ceced6] hover:border-[#f2bf43] hover:text-[#f2bf43]"
                title="Centralizar"
                aria-label="Centralizar mapa"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen((f) => !f)}
                className="cursor-pointer rounded-md border border-white/15 bg-[#232333] p-1.5 text-[#ceced6] hover:border-[#f2bf43] hover:text-[#f2bf43]"
                title={isFullscreen ? "Sair da tela cheia (Esc)" : "Tela cheia"}
                aria-label="Alternar tela cheia"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => fetchLeagueData(league)}
                disabled={refreshing}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-[#232333] px-2.5 py-1 text-xs font-medium text-[#ceced6] hover:border-[#f2bf43] hover:text-[#f2bf43]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
                <span className="hidden sm:inline">Live</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filtro compacto de Facções no Mobile (< md) */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-[#101320] px-2.5 py-2 md:hidden">
          <button
            type="button"
            onClick={() => setSelectedFaction("")}
            className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
              !selectedFaction
                ? "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                : "border-white/10 bg-[#181c2e] text-[#a9a9b8]"
            }`}
          >
            Todas
          </button>
          {factionSummaries.map((f) => {
            const style = getFactionStyle(f.faction);
            const active = selectedFaction === f.faction;
            return (
              <button
                key={f.faction}
                type="button"
                onClick={() => setSelectedFaction(active ? "" : f.faction)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? style.badge
                    : "border-white/10 bg-[#181c2e] text-[#ceced6]"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: style.hex }}
                />
                {style.labelPt} ({f.castlesCount})
              </button>
            );
          })}
        </div>

        {/* Canvas + HUDs flutuantes */}
        <div
          ref={containerRef}
          className={`relative ${isFullscreen ? "flex-1" : "h-[56dvh] min-h-[360px] lg:h-[540px]"} w-full touch-none overscroll-contain`}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => handlePointerUpOrCancel(e, false)}
            onPointerCancel={(e) => handlePointerUpOrCancel(e, true)}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse" && !dragRef.current.active) {
                setHovered(null);
              }
            }}
            className={`block touch-none select-none ${
              isDragging
                ? "cursor-grabbing"
                : hovered
                  ? "cursor-pointer"
                  : "cursor-grab"
            }`}
          />

          {/* HUD Superior Esquerdo — Placar de Facções (estilo exalted.gg) */}
          <div className="pointer-events-auto absolute top-3 left-3 z-10 hidden w-56 space-y-1.5 rounded-xl border border-white/15 bg-[#101320]/90 p-2.5 text-xs shadow-xl backdrop-blur-md md:block">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
              <span>Facções</span>
              {selectedFaction && (
                <button
                  type="button"
                  onClick={() => setSelectedFaction("")}
                  className="cursor-pointer text-[#f2bf43] hover:underline"
                >
                  Todas
                </button>
              )}
            </div>
            {factionSummaries.map((f) => {
              const style = getFactionStyle(f.faction);
              const active = selectedFaction === f.faction;
              return (
                <button
                  key={f.faction}
                  type="button"
                  onClick={() =>
                    setSelectedFaction(active ? "" : f.faction)
                  }
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition ${
                    active
                      ? "border-[#f2bf43] bg-[#24283d]"
                      : "border-white/5 bg-[#171a2b]/90 hover:border-white/20"
                  }`}
                >
                  <div>
                    <p
                      className="font-display text-xs font-bold"
                      style={{ color: style.hex }}
                    >
                      {style.labelPt}
                    </p>
                    <p className="text-[10px] text-[#94a3b8]">
                      {f.uniqueOwners} donos • +{f.rarityBonusPct}% Raridade
                    </p>
                  </div>
                  <span className="font-display text-base font-black text-white">
                    {f.castlesCount}
                  </span>
                </button>
              );
            })}
          </div>

          {/* HUD Superior Direito — Legenda do Anel de Poder */}
          {!selectedCastle && (
            <div className="pointer-events-none absolute top-3 right-3 z-10 hidden rounded-xl border border-white/15 bg-[#101320]/85 px-3 py-2 text-[10px] text-[#ceced6] shadow-xl backdrop-blur-md sm:block">
              <p className="mb-1.5 font-bold uppercase tracking-wider text-[#94a3b8]">
                Anel de Poder
              </p>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="h-3 w-3 rounded-full border-2 border-[#f2bf43]" />
                  100%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-3 w-3 rounded-full border-2 border-[#f2bf43] border-b-white/15 border-l-white/15" />
                  50%
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-3 w-3 rounded-full border-2 border-orange-400/80 border-dashed" />
                  &lt;45%
                </span>
              </div>
            </div>
          )}

          {/* Drawer Lateral Direito — Detalhes Completos do Castelo (estilo exalted.gg) */}
          {selectedCastle && selectedForecast && (
            <aside className="absolute top-3 right-3 bottom-3 z-20 flex w-[calc(100%-1.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-[#f2bf43]/40 bg-[#121524]/95 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#1a1d30] px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-display text-sm font-extrabold text-[#f2bf43]">
                      Fortaleza #{selectedCastle.index}
                    </h3>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${getFactionStyle(selectedCastle.faction).badge}`}
                    >
                      {getFactionStyle(selectedCastle.faction).labelPt}
                    </span>
                  </div>
                  <p className="truncate font-mono text-[11px] text-white">
                    {formatAccountFull(selectedCastle.account)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCastle(null)}
                  className="cursor-pointer rounded-lg p-1 text-[#a9a9b8] hover:bg-white/10 hover:text-white"
                  aria-label="Fechar detalhes do castelo"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
                {/* Minimapa de Vizinhança */}
                <CastleNeighborhoodMinimap
                  castle={selectedCastle}
                  neighbors={selectedNeighbors}
                  onSelectCastle={focusCastle}
                />

                {/* Posse & Proteção */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-white/10 bg-[#181b2c] p-2.5">
                    <span className="block text-[10px] text-[#94a3b8]">
                      Mantido há
                    </span>
                    <p className="mt-0.5 font-display text-sm font-bold text-white">
                      {formatDurationPt(getTimeHeldMs(selectedCastle.captured))}
                    </p>
                    <span className="text-[10px] text-[#8c8c9e]">
                      {formatCapturedDate(selectedCastle.captured)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#181b2c] p-2.5">
                    <span className="block text-[10px] text-[#94a3b8]">
                      Comandantes
                    </span>
                    <p className="mt-0.5 font-display text-sm font-bold text-[#f2bf43]">
                      ×{selectedCastle.commanders.toLocaleString("pt-BR")}
                    </p>
                    <span className="text-[10px] text-[#8c8c9e]">
                      Top #{protectionRankByIndex.get(selectedCastle.index) ?? "—"} de{" "}
                      {snapshot.totalCastles}
                    </span>
                  </div>
                </div>

                {/* Card de Poder + Calculadora de Decaimento por Hora */}
                <div className="space-y-2 rounded-xl border border-white/10 bg-[#181b2c] p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">Poder Atual</span>
                    <span className="font-mono text-sm font-extrabold text-[#f2bf43]">
                      {Math.round(selectedCastle.relative_strength * 100)}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#0e101c]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.round(selectedCastle.relative_strength * 100)}%`,
                        backgroundColor:
                          selectedCastle.relative_strength < 0.45
                            ? "#fb923c"
                            : getFactionStyle(selectedCastle.faction).hex,
                      }}
                    />
                  </div>

                  <div className="space-y-1 border-t border-white/5 pt-2 text-[11px] text-[#ceced6]">
                    <p className="flex items-center justify-between">
                      <span>
                        {selectedForecast.enemyNeighborsCount} vizinho(s) inimigo(s)
                      </span>
                      <span className="font-mono text-rose-300">
                        {selectedForecast.decayPerHourPct.toFixed(1)}%/h
                      </span>
                    </p>
                    <p className="flex items-center justify-between">
                      <span>Regeneração própria</span>
                      <span className="font-mono text-emerald-300">
                        +{selectedForecast.selfRegenPerHourPct.toFixed(1)}%/h
                      </span>
                    </p>
                    {selectedForecast.commanderBonusPerHourPct > 0 && (
                      <p className="flex items-center justify-between">
                        <span>Vantagem de comandantes</span>
                        <span className="font-mono text-emerald-300">
                          +{selectedForecast.commanderBonusPerHourPct.toFixed(2)}%/h
                        </span>
                      </p>
                    )}
                    <div className="mt-1.5 rounded-lg bg-[#101320] px-2.5 py-1.5 font-semibold">
                      {selectedForecast.hoursToZero ? (
                        <span className="inline-flex items-center gap-1.5 text-orange-300">
                          <TrendingDown className="h-3.5 w-3.5" />
                          0% de poder em ~{selectedForecast.hoursToZero}h (
                          {selectedForecast.netPerHourPct}%/h)
                        </span>
                      ) : selectedForecast.hoursToFull ? (
                        <span className="text-emerald-300">
                          Recuperando para 100% em ~{selectedForecast.hoursToFull}h (
                          +{selectedForecast.netPerHourPct}%/h)
                        </span>
                      ) : (
                        <span className="text-emerald-300">
                          Estável em 100% (+{selectedForecast.netPerHourPct}%/h)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Vizinhos Clicáveis */}
                <div>
                  <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                    Vizinhos Conectados ({selectedNeighbors.length})
                  </span>
                  <div className="space-y-1">
                    {selectedNeighbors.map((n) => {
                      const isEnemy = n.faction !== selectedCastle.faction;
                      const nStyle = getFactionStyle(n.faction);
                      return (
                        <button
                          key={n.index}
                          type="button"
                          onClick={() => focusCastle(n)}
                          className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-white/5 bg-[#181b2c] px-2.5 py-1.5 text-left transition hover:border-[#f2bf43]/40"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: nStyle.hex }}
                            />
                            <span className="font-mono font-bold text-white">
                              #{n.index}
                            </span>
                            <span className="text-[11px] text-[#a9a9b8]">
                              {nStyle.labelPt}
                            </span>
                            {isEnemy && (
                              <span className="rounded bg-orange-500/20 px-1 py-0.2 text-[9px] font-bold text-orange-300">
                                Inimigo
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[10px] text-[#ceced6]">
                            {Math.round(n.relative_strength * 100)}% • ×{n.commanders}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#1a1d30] px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => focusCastle(selectedCastle)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#f2bf43] px-3 py-1.5 text-xs font-bold text-[#12121f] hover:bg-[#f5cb62]"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  Centralizar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCastle(null);
                    resetView();
                  }}
                  className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-[#ceced6] hover:bg-white/10 hover:text-white"
                >
                  Fechar
                </button>
              </div>
            </aside>
          )}

          {/* Tooltip flutuante no hover */}
          {hovered && !isDragging && hovered.index !== selectedCastle?.index && (
            <div
              className="pointer-events-none absolute z-30 w-64 rounded-xl border border-[#f2bf43]/55 bg-[#121422]/95 p-3 text-xs shadow-2xl backdrop-blur"
              style={{
                left: Math.max(
                  12,
                  Math.min(
                    tooltipPos.x + 16,
                    (containerRef.current?.clientWidth ?? 420) - 270
                  )
                ),
                top: Math.max(16, Math.min(tooltipPos.y + 16, 420)),
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="inline-flex items-center gap-1 font-display text-[#f2bf43]">
                  <Castle className="h-3.5 w-3.5" />
                  Fortaleza #{hovered.index}
                </strong>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${getFactionStyle(hovered.faction).badge}`}
                >
                  {getFactionStyle(hovered.faction).labelPt}
                </span>
              </div>
              <p className="mt-1 truncate font-mono text-[11px] text-white">
                {formatAccountFull(hovered.account)}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg bg-[#1b1b2b] p-2 text-[11px] text-[#ceced6]">
                <span>Poder: {Math.round(hovered.relative_strength * 100)}%</span>
                <span>Comandantes: ×{hovered.commanders}</span>
              </div>
              <p className="mt-1.5 text-[10px] text-[#94a3b8]">
                Mantido há {formatDurationPt(getTimeHeldMs(hovered.captured))} •
                Clique para detalhes
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#141422]/95 px-4 py-2 text-[11px] text-[#a9a9b8]">
          <span className="inline-flex items-center gap-1.5">
            <Crown className="h-3.5 w-3.5 text-[#fde047]" />
            Zoom 1:1 fixo • Scroll para aproximar • Arraste para explorar • Clique em um castelo para ver decaimento de poder
          </span>
        </div>
      </div>

      {/* FAIXA DE 5 RANKINGS RÁPIDOS (estilo exalted.gg — Top 3 clicáveis) */}
      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {/* 1. Mais Fracos */}
        <div className="rounded-xl border border-white/10 bg-[#1d1d2d] p-3.5">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-300">
            <TrendingDown className="h-3.5 w-3.5" />
            Mais Fracos
          </h3>
          <div className="space-y-1.5">
            {quickRankings.weakest.map((c) => (
              <button
                key={c.index}
                type="button"
                onClick={() => focusCastle(c)}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-white/5 bg-[#151523] px-2.5 py-2 text-left text-xs transition hover:border-[#f2bf43]/40"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-white">
                    #{c.index}{" "}
                    <span className="font-normal text-[#a9a9b8]">
                      {formatAccountShort(c.account)}
                    </span>
                  </p>
                  <p className="text-[10px] text-[#94a3b8]">
                    {getFactionStyle(c.faction).labelPt} • ×{c.commanders}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-extrabold text-orange-300">
                  {Math.round(c.relative_strength * 100)}%
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Capturas Mais Recentes */}
        <div className="rounded-xl border border-white/10 bg-[#1d1d2d] p-3.5">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
            <Clock className="h-3.5 w-3.5" />
            Capturas Recentes
          </h3>
          <div className="space-y-1.5">
            {quickRankings.recent.map((c) => (
              <button
                key={c.index}
                type="button"
                onClick={() => focusCastle(c)}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-white/5 bg-[#151523] px-2.5 py-2 text-left text-xs transition hover:border-[#f2bf43]/40"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-white">
                    #{c.index}{" "}
                    <span className="font-normal text-[#a9a9b8]">
                      {formatAccountShort(c.account)}
                    </span>
                  </p>
                  <p className="text-[10px] text-[#94a3b8]">
                    {getFactionStyle(c.faction).labelPt}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold text-sky-300">
                  {formatDurationPt(getTimeHeldMs(c.captured))}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Maiores Conquistadores */}
        <div className="rounded-xl border border-white/10 bg-[#1d1d2d] p-3.5">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f2bf43]">
            <Trophy className="h-3.5 w-3.5" />
            Maiores Conquistadores
          </h3>
          <div className="space-y-1.5">
            {quickRankings.topConquerors.map((q) => (
              <button
                key={q.account}
                type="button"
                onClick={() => focusCastle(q.topCastle)}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-white/5 bg-[#151523] px-2.5 py-2 text-left text-xs transition hover:border-[#f2bf43]/40"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-white">
                    {formatAccountShort(q.account)}
                  </p>
                  <p className="text-[10px] text-[#94a3b8]">
                    {getFactionStyle(q.faction).labelPt}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-extrabold text-[#f2bf43]">
                  {q.castlesCount} cast.
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 4. Mantidos por Mais Tempo */}
        <div className="rounded-xl border border-white/10 bg-[#1d1d2d] p-3.5">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <Hourglass className="h-3.5 w-3.5" />
            Mais Antigos
          </h3>
          <div className="space-y-1.5">
            {quickRankings.longestHeld.map((c) => (
              <button
                key={c.index}
                type="button"
                onClick={() => focusCastle(c)}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-white/5 bg-[#151523] px-2.5 py-2 text-left text-xs transition hover:border-[#f2bf43]/40"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-white">
                    #{c.index}{" "}
                    <span className="font-normal text-[#a9a9b8]">
                      {formatAccountShort(c.account)}
                    </span>
                  </p>
                  <p className="text-[10px] text-[#94a3b8]">
                    {getFactionStyle(c.faction).labelPt}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-bold text-emerald-300">
                  {formatDurationPt(getTimeHeldMs(c.captured))}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 5. Mais Protegidos */}
        <div className="rounded-xl border border-white/10 bg-[#1d1d2d] p-3.5">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-300">
            <Shield className="h-3.5 w-3.5" />
            Mais Protegidos
          </h3>
          <div className="space-y-1.5">
            {quickRankings.mostProtected.map((c) => (
              <button
                key={c.index}
                type="button"
                onClick={() => focusCastle(c)}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-white/5 bg-[#151523] px-2.5 py-2 text-left text-xs transition hover:border-[#f2bf43]/40"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-white">
                    #{c.index}{" "}
                    <span className="font-normal text-[#a9a9b8]">
                      {formatAccountShort(c.account)}
                    </span>
                  </p>
                  <p className="text-[10px] text-[#94a3b8]">
                    {getFactionStyle(c.faction).labelPt}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-extrabold text-purple-300">
                  ×{c.commanders}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* RESUMO DINÂMICO + 4 BARRAS HORIZONTAIS COMPARATIVAS (estilo exalted.gg) */}
      {leadingFaction && (
        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#1d1d2d] p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
                <Activity className="h-5 w-5 text-[#f2bf43]" />
                Os {getFactionStyle(leadingFaction.faction).labelPt} lideram com{" "}
                {leadingFaction.castlesCount} dos {snapshot.totalCastles} castelos
              </h2>
              {mostWornFaction && (
                <p className="mt-0.5 text-xs text-[#a9a9b8]">
                  Os{" "}
                  <strong className="text-white">
                    {getFactionStyle(mostWornFaction.faction).labelPt}
                  </strong>{" "}
                  estão mais desgastados: {mostWornFaction.castlesCount} castelos
                  com {mostWornFaction.avgStrengthPct}% de poder médio.
                </p>
              )}
            </div>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#f2bf43]/30 bg-[#f2bf43]/10 px-2.5 py-1 text-[11px] font-semibold text-[#f2bf43]">
              <Sparkles className="h-3.5 w-3.5" />
              +1% Raridade de Itens por castelo da sua facção
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Barra 1: Castelos Mantidos */}
            <div className="space-y-1.5 rounded-xl border border-white/5 bg-[#151523] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">Castelos Mantidos</span>
                <span className="font-mono text-[#94a3b8]">
                  {snapshot.totalCastles} no mapa
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#0c0e18]">
                {factionSummaries.map((f) => (
                  <div
                    key={f.faction}
                    style={{
                      width: `${snapshot.totalCastles ? (f.castlesCount / snapshot.totalCastles) * 100 : 0}%`,
                      backgroundColor: getFactionStyle(f.faction).hex,
                    }}
                    title={`${getFactionStyle(f.faction).labelPt}: ${f.castlesCount}`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-3 text-[11px]">
                {factionSummaries.map((f) => (
                  <span
                    key={f.faction}
                    className="font-semibold"
                    style={{ color: getFactionStyle(f.faction).hex }}
                  >
                    {getFactionStyle(f.faction).labelPt}: {f.castlesCount}
                  </span>
                ))}
              </div>
            </div>

            {/* Barra 2: Comandantes Protegendo */}
            <div className="space-y-1.5 rounded-xl border border-white/5 bg-[#151523] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">Comandantes Alocados</span>
                <span className="font-mono text-[#94a3b8]">
                  {totalCommandersAll.toLocaleString("pt-BR")} total
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#0c0e18]">
                {factionSummaries.map((f) => (
                  <div
                    key={f.faction}
                    style={{
                      width: `${totalCommandersAll ? (f.totalCommanders / totalCommandersAll) * 100 : 0}%`,
                      backgroundColor: getFactionStyle(f.faction).hex,
                    }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-3 text-[11px]">
                {factionSummaries.map((f) => (
                  <span
                    key={f.faction}
                    className="font-semibold"
                    style={{ color: getFactionStyle(f.faction).hex }}
                  >
                    {getFactionStyle(f.faction).labelPt}:{" "}
                    {f.totalCommanders.toLocaleString("pt-BR")}
                  </span>
                ))}
              </div>
            </div>

            {/* Barra 3: Capturados nas Últimas 24h */}
            <div className="space-y-1.5 rounded-xl border border-white/5 bg-[#151523] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">
                  Conquistados nas Últimas 24h
                </span>
                <span className="font-mono text-[#94a3b8]">
                  {totalCaptured24hAll} capturas
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#0c0e18]">
                {factionSummaries.map((f) => (
                  <div
                    key={f.faction}
                    style={{
                      width: `${totalCaptured24hAll ? (f.capturedLast24h / totalCaptured24hAll) * 100 : 0}%`,
                      backgroundColor: getFactionStyle(f.faction).hex,
                    }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-3 text-[11px]">
                {factionSummaries.map((f) => (
                  <span
                    key={f.faction}
                    className="font-semibold"
                    style={{ color: getFactionStyle(f.faction).hex }}
                  >
                    {getFactionStyle(f.faction).labelPt}: {f.capturedLast24h}
                  </span>
                ))}
              </div>
            </div>

            {/* Barra 4: Poder Médio por Facção */}
            <div className="space-y-1.5 rounded-xl border border-white/5 bg-[#151523] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">
                  Poder Médio das Fortalezas
                </span>
                <span className="font-mono text-[#94a3b8]">0% – 100%</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-0.5">
                {factionSummaries.slice(0, 3).map((f) => (
                  <div
                    key={f.faction}
                    className="rounded-lg bg-[#1d1d2f] px-2.5 py-1.5 text-center"
                  >
                    <span
                      className="block text-[10px] font-bold"
                      style={{ color: getFactionStyle(f.faction).hex }}
                    >
                      {getFactionStyle(f.faction).labelPt}
                    </span>
                    <span className="font-display text-sm font-black text-white">
                      {f.avgStrengthPct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TABELA COMPLETA DE INFLUÊNCIA DE FACÇÃO (ordenável e pesquisável) */}
      {showTableDrawer && (
        <section className="overflow-hidden rounded-2xl border border-[#f2bf43]/30 bg-[#1d1d2d] shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#151523] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-sm font-extrabold text-[#f2bf43]">
                Painel de Influência de Facção ({sortedFilteredList.length} castelos)
              </h3>
              <div className="flex items-center gap-1 text-[11px]">
                {(
                  [
                    { id: "commanders", label: "Mais Protegidos" },
                    { id: "weakest", label: "Mais Fracos" },
                    { id: "recent", label: "Recentes" },
                    { id: "strength", label: "Maior Poder" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortMode(s.id)}
                    className={`cursor-pointer rounded px-2 py-0.5 font-semibold transition ${
                      sortMode === s.id
                        ? "bg-[#f2bf43] text-[#12121f]"
                        : "bg-[#232333] text-[#ceced6] hover:text-white"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowTableDrawer(false)}
              className="cursor-pointer rounded-md p-1 text-[#a9a9b8] hover:bg-white/10 hover:text-white"
              aria-label="Fechar tabela"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[420px] overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-white/10 bg-[#171726] text-[11px] uppercase tracking-wider text-[#94a3b8]">
                <tr>
                  <th className="px-4 py-2.5">Castelo</th>
                  <th className="px-4 py-2.5">Facção</th>
                  <th className="px-4 py-2.5">Dono</th>
                  <th className="px-4 py-2.5">Duração</th>
                  <th className="px-4 py-2.5">Poder</th>
                  <th className="px-4 py-2.5">Protegido</th>
                  <th className="px-4 py-2.5 text-right">Mapa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {sortedFilteredList.map((c) => {
                  const style = getFactionStyle(c.faction);
                  return (
                    <tr
                      key={c.index}
                      className="transition hover:bg-[#26263b]/60"
                    >
                      <td className="px-4 py-2.5 font-mono font-bold text-white">
                        #{c.index}
                        {frontlineSet.has(c.index) && (
                          <Flame className="ml-1 inline h-3 w-3 text-orange-400" />
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-bold ${style.badge}`}
                        >
                          {style.labelPt}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#e2e2ea]">
                        {formatAccountFull(c.account)}
                      </td>
                      <td className="px-4 py-2.5 text-[#a9a9b8]">
                        {formatDurationPt(getTimeHeldMs(c.captured))}
                      </td>
                      <td className="px-4 py-2.5 font-mono font-bold text-[#f2bf43]">
                        {Math.round(c.relative_strength * 100)}%
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#ceced6]">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3 text-[#f2bf43]" />×
                          {c.commanders}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => focusCastle(c)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-2 py-0.5 text-[11px] font-bold text-[#f2bf43] hover:bg-[#f2bf43] hover:text-[#12121f]"
                        >
                          <Crosshair className="h-3 w-3" />
                          Ver
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
