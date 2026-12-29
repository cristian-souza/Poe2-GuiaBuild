"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CopyPlus,
  Download,
  FileJson,
  Flame,
  GitBranch,
  Layers,
  LayoutGrid,
  MapPin,
  Pencil,
  Save,
  Shield,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  SkillsPlannerPanel,
  skillGroupsToBuildEntries,
} from "./skills-planner-panel";

const PassiveTreeViewer = dynamic(
  () => import("./passive-tree-viewer").then((m) => m.PassiveTreeViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[520px] items-center justify-center rounded-xl border border-white/10 bg-[#171726] p-8 text-sm text-[#a9a9b8]">
        Carregando árvore passiva oficial GGG...
      </div>
    ),
  }
);

const GearPlannerEditor = dynamic(
  () => import("./gear-planner-editor").then((m) => m.GearPlannerEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[420px] items-center justify-center rounded-xl border border-white/10 bg-[#171726] p-8 text-sm text-[#a9a9b8]">
        Carregando editor de equipamentos...
      </div>
    ),
  }
);

const BuildOverviewPanel = dynamic(
  () => import("./build-overview-panel").then((m) => m.BuildOverviewPanel),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[360px] items-center justify-center rounded-xl border border-white/10 bg-[#171726] p-8 text-sm text-[#a9a9b8]">
        Carregando visão geral da build...
      </div>
    ),
  }
);
import {
  computeGlobalBuildOverviewStats,
  type PassiveTreeLiveSnapshot,
} from "@/lib/poe2-build-overview-stats";
import type {
  GemCatalogEntry,
  SkillIntegrityReport,
} from "@/lib/poe2-skills-integrity";
import { countSocketableSkillGroups } from "@/lib/poe2-skills-integrity";
import type { GearSlotRecommendation } from "@/data/sample-builds";
import {
  POE2_ACT_STAGES,
  type ActStageId,
} from "@/data/poe2-acts-guide";
import {
  analyzeImportedBuildBatch,
  detectActStageFromBuildMeta,
  detectClassAndAscendancyFromBuild,
  getBuildProgressionSummary,
  isValidPoe2ClassId,
  mergeBuildFilesIntoProgression,
  normalizeImportedGearSlot,
  parseBuildSkillsList,
  parseOfficialPoe2BuildJson,
  stripStageFromBuildName,
  type AnalyzedImportBuildItem,
  type ParsedSkillGroupItem,
  type Poe2BuildActStageData,
  type Poe2BuildFileSchema,
  type Poe2BuildMode,
  type Poe2ProgressionStatus,
} from "@/lib/poe2-build-export";

const STAGE_SUFFIX_PT: Record<ActStageId, string> = {
  act1: "",
  act2: "Ato 2",
  act3: "Ato 3",
  act4: "Ato 4",
  act5: "Ato 5",
  act6: "Ato 6",
  endgame: "Endgame",
};

function formatBuildNameForActStage(
  rawBaseName: string,
  stageId: ActStageId
): string {
  const cleanRoot =
    stripStageFromBuildName(rawBaseName) || rawBaseName.trim() || "Minha Build PoE 2";
  const suffix = STAGE_SUFFIX_PT[stageId];
  return suffix ? `${cleanRoot} - ${suffix}` : cleanRoot;
}
import { translateClassNamePt } from "@/lib/poe2-tree-i18n";
import { mergeAndDeduplicateSkillGroups } from "@/lib/poe2-skills-integrity";

export interface SavedProfileBuildOption {
  id: string;
  name: string;
  classId: string;
  ascendancyId: string;
}

interface BuildPlannerClientProps {
  allocatedNodeIds: string[];
  classId: string;
  ascendancyId: string;
  isAuthenticated: boolean;
  initialSavedBuildId?: string;
  initialBuildName?: string;
  initialAttributeChoices?: Record<string, "STR" | "DEX" | "INT">;
  initialRimBonuses?: string[];
  initialRawBuildJson?: unknown;
  savedProfileBuilds: SavedProfileBuildOption[];
}

type ActGearRecord = Partial<
  Record<ActStageId, Partial<Record<string, GearSlotRecommendation>>>
>;
type ActNodesRecord = Partial<Record<ActStageId, string[]>>;
type ActAttrChoicesRecord = Partial<
  Record<ActStageId, Record<string, "STR" | "DEX" | "INT">>
>;
type ActSkillsRecord = Partial<Record<ActStageId, ParsedSkillGroupItem[]>>;

function extractActStagesStateFromRawBuild(raw: unknown): {
  activeAct: ActStageId;
  actGear: ActGearRecord;
  actNodes: ActNodesRecord;
  actAttrChoices: ActAttrChoicesRecord;
  actSkills: ActSkillsRecord;
} | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Partial<Poe2BuildFileSchema>;

  const validActs = new Set<string>(POE2_ACT_STAGES.map((a) => a.id));
  let activeAct: ActStageId =
    obj.active_act && validActs.has(obj.active_act)
      ? obj.active_act
      : "act1";

  const actGear: ActGearRecord = {};
  const actNodes: ActNodesRecord = {};
  const actAttrChoices: ActAttrChoicesRecord = {};
  const actSkills: ActSkillsRecord = {};
  let foundAny = false;

  if (obj.act_stages && typeof obj.act_stages === "object") {
    for (const [actKey, stageData] of Object.entries(obj.act_stages)) {
      if (!validActs.has(actKey) || !stageData) continue;
      const k = actKey as ActStageId;

      if (Array.isArray(stageData.gearSlots) && stageData.gearSlots.length > 0) {
        const slotMap: Partial<Record<string, GearSlotRecommendation>> = {};
        for (const rawItem of stageData.gearSlots) {
          const normalized = normalizeImportedGearSlot(rawItem);
          if (normalized) {
            slotMap[normalized.slotId] = normalized;
            foundAny = true;
          }
        }
        if (Object.keys(slotMap).length > 0) {
          actGear[k] = slotMap;
        }
      }

      if (
        Array.isArray(stageData.allocatedNodeIds) &&
        stageData.allocatedNodeIds.length > 0
      ) {
        actNodes[k] = stageData.allocatedNodeIds;
        foundAny = true;
      }

      if (
        stageData.attributeChoices &&
        typeof stageData.attributeChoices === "object" &&
        Object.keys(stageData.attributeChoices).length > 0
      ) {
        actAttrChoices[k] = stageData.attributeChoices;
      }

      if (Array.isArray(stageData.skills) && stageData.skills.length > 0) {
        actSkills[k] = parseBuildSkillsList(stageData.skills);
        foundAny = true;
      }
    }
  }

  if (
    Object.keys(actGear).length === 0 &&
    Array.isArray(obj.inventory_slots) &&
    obj.inventory_slots.length > 0
  ) {
    const slotMap: Partial<Record<string, GearSlotRecommendation>> = {};
    for (const rawItem of obj.inventory_slots) {
      const normalized = normalizeImportedGearSlot(rawItem);
      if (normalized) {
        slotMap[normalized.slotId] = normalized;
        foundAny = true;
      }
    }
    if (Object.keys(slotMap).length > 0) {
      actGear[activeAct] = slotMap;
    }
  }

  if (
    !obj.active_act &&
    !actGear[activeAct] &&
    Object.keys(actGear).length > 0
  ) {
    const firstActWithGear = POE2_ACT_STAGES.find((s) => Boolean(actGear[s.id]));
    if (firstActWithGear) {
      activeAct = firstActWithGear.id;
    }
  }

  return foundAny
    ? { activeAct, actGear, actNodes, actAttrChoices, actSkills }
    : null;
}

function extractActGearFromRawBuild(raw: unknown): {
  activeAct: ActStageId;
  actGear: ActGearRecord;
} | null {
  const full = extractActStagesStateFromRawBuild(raw);
  if (!full || Object.keys(full.actGear).length === 0) return null;
  return { activeAct: full.activeAct, actGear: full.actGear };
}

export function BuildPlannerClient({
  allocatedNodeIds,
  classId,
  ascendancyId,
  isAuthenticated,
  initialSavedBuildId,
  initialBuildName,
  initialAttributeChoices,
  initialRimBonuses,
  initialRawBuildJson,
  savedProfileBuilds,
}: BuildPlannerClientProps) {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<
    "overview" | "tree" | "skills" | "gear"
  >("tree");
  const [treeLiveSnapshot, setTreeLiveSnapshot] =
    useState<PassiveTreeLiveSnapshot | null>(null);
  const [skillSyncState, setSkillSyncState] = useState<{
    integrity: SkillIntegrityReport | null;
    catalogMap: Map<string, GemCatalogEntry>;
  }>(() => ({
    integrity: null,
    catalogMap: new Map(),
  }));
  const handleSkillIntegritySync = useCallback(
    (payload: {
      integrity: SkillIntegrityReport;
      catalogMap: Map<string, GemCatalogEntry>;
    }) => {
      setSkillSyncState((prev) => {
        if (
          prev.integrity === payload.integrity &&
          prev.catalogMap === payload.catalogMap
        ) {
          return prev;
        }
        return payload;
      });
    },
    []
  );
  const [activeClassId, setActiveClassId] = useState(classId);
  const [plannerTreeState, setPlannerTreeState] = useState<{
    allocatedNodeIds: string[];
    classId: string;
    ascendancyId: string;
    attributeChoices?: Record<string, "STR" | "DEX" | "INT">;
    savedBuildId?: string;
    buildName?: string;
    version: number;
  }>({
    allocatedNodeIds,
    classId,
    ascendancyId,
    attributeChoices: initialAttributeChoices,
    savedBuildId: initialSavedBuildId,
    buildName: initialBuildName,
    version: 0,
  });

  useEffect(() => {
    setActiveClassId(classId);
    setPlannerTreeState((prev) => ({
      allocatedNodeIds,
      classId,
      ascendancyId,
      attributeChoices: initialAttributeChoices,
      savedBuildId: initialSavedBuildId,
      buildName: initialBuildName,
      version: prev.version + 1,
    }));
  }, [
    allocatedNodeIds,
    classId,
    ascendancyId,
    initialAttributeChoices,
    initialSavedBuildId,
    initialBuildName,
  ]);
  const [buildName, setBuildName] = useState(initialBuildName ?? "");
  const [buildMode, setBuildMode] = useState<Poe2BuildMode>(() =>
    getBuildProgressionSummary(initialRawBuildJson).mode
  );
  const [activeAct, setActiveAct] = useState<ActStageId>("act1");
  const [actGear, setActGear] = useState<ActGearRecord>({});
  const [actNodes, setActNodes] = useState<ActNodesRecord>({});
  const [actAttrChoices, setActAttrChoices] = useState<ActAttrChoicesRecord>({});
  const [actSkills, setActSkills] = useState<ActSkillsRecord>({});
  const [loadedBuildActGear, setLoadedBuildActGear] = useState<ActGearRecord>({});
  const [isImportedBuild, setIsImportedBuild] = useState(false);
  const [skillGroups, setSkillGroups] = useState<ParsedSkillGroupItem[]>([]);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [importingFile, setImportingFile] = useState(false);

  // Modal Global de Importar / Colar JSON
  const jsonImportDialogRef = useRef<HTMLDialogElement | null>(null);
  const [pastedJsonText, setPastedJsonText] = useState("");
  const [pastedJsonName, setPastedJsonName] = useState("");
  const [pastedJsonError, setPastedJsonError] = useState<string | null>(null);

  // Modal de Confirmação ao importar arquivo único (.build ou .json):
  // permite atualizar a build atual ou criar como build isolada (inclusive Ato 2..Endgame isolado)
  const act1NameDialogRef = useRef<HTMLDialogElement | null>(null);
  const [pendingAct1Import, setPendingAct1Import] = useState<{
    rawText: string;
    fileName?: string;
    suggestedName: string;
    stageId: ActStageId;
    importAs: "update_current" | "new_isolated";
    isSequence: boolean;
  } | null>(null);
  const [act1NameInput, setAct1NameInput] = useState("");
  const [act1NameError, setAct1NameError] = useState<string | null>(null);

  const closeAct1NameDialog = () => {
    setPendingAct1Import(null);
    setAct1NameError(null);
    act1NameDialogRef.current?.close();
  };

  const openJsonImportDialog = () => {
    setPastedJsonError(null);
    jsonImportDialogRef.current?.showModal();
  };

  const closeJsonImportDialog = () => {
    setPastedJsonError(null);
    jsonImportDialogRef.current?.close();
  };

  // Modal de validação de Nome da Build + Modo (Única vs Sequência até Endgame)
  const saveDialogRef = useRef<HTMLDialogElement | null>(null);
  const [draftBuildName, setDraftBuildName] = useState(initialBuildName ?? "");
  const [draftBuildMode, setDraftBuildMode] = useState<Poe2BuildMode>(buildMode);
  const [saveModalError, setSaveModalError] = useState<string | null>(null);

  // Modal de Importação em Lote (vários arquivos .build: Mesma Sequência vs Builds Únicas)
  const batchImportDialogRef = useRef<HTMLDialogElement | null>(null);
  const [batchImportItems, setBatchImportItems] = useState<
    Array<AnalyzedImportBuildItem & { customName: string }>
  >([]);
  const [batchImportMode, setBatchImportMode] =
    useState<Poe2BuildMode>("progression");
  const [batchImportReasonPt, setBatchImportReasonPt] = useState<string>("");
  const [batchSequenceName, setBatchSequenceName] = useState<string>("");
  const [batchClassId, setBatchClassId] = useState<string>("");
  const [batchImportError, setBatchImportError] = useState<string | null>(null);

  // Modal de conflito (quando build única ou sequência já existe no perfil)
  const conflictDialogRef = useRef<HTMLDialogElement | null>(null);
  const [pendingConflict, setPendingConflict] = useState<{
    message: string;
    conflicts: Array<{
      existingId: string;
      existingName: string;
      existingFileName: string;
    }>;
    onResolve: (action: "update" | "keep_both") => Promise<void>;
  } | null>(null);

  // Referência global para acionar Salvar/Atualizar no Perfil e Baixar .build de qualquer aba
  const treeActionRef = useRef<{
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
  } | null>(null);
  const [globalSaveState, setGlobalSaveState] = useState<{
    saving: boolean;
    savedBuildId?: string;
    message: { type: "success" | "error"; text: string } | null;
  }>({
    saving: false,
    savedBuildId: initialSavedBuildId,
    message: null,
  });

  const storageKey = initialSavedBuildId
    ? `poe2-planner-acts-gear:${initialSavedBuildId}`
    : "poe2-planner-acts-gear:draft";

  // Inicializa Equipamentos + Atos + Gemas a partir da build salva/importada (.build) ou localStorage
  useEffect(() => {
    const rawObj =
      initialRawBuildJson && typeof initialRawBuildJson === "object"
        ? (initialRawBuildJson as Partial<Poe2BuildFileSchema>)
        : null;

    setBuildName(initialBuildName ?? "");
    setIsImportedBuild(false);

    if (rawObj?.skills) {
      setSkillGroups(parseBuildSkillsList(rawObj.skills));
    } else {
      setSkillGroups([]);
    }

    const summary = getBuildProgressionSummary(initialRawBuildJson);
    const fromBuildFull = extractActStagesStateFromRawBuild(initialRawBuildJson);
    if (fromBuildFull) {
      setBuildMode(summary.mode);
      setActiveAct(fromBuildFull.activeAct);
      setActGear(fromBuildFull.actGear);
      setLoadedBuildActGear(fromBuildFull.actGear);

      const mergedNodes: ActNodesRecord = { ...fromBuildFull.actNodes };
      if (
        !mergedNodes[fromBuildFull.activeAct] &&
        allocatedNodeIds.length > 0
      ) {
        mergedNodes[fromBuildFull.activeAct] = allocatedNodeIds;
      }
      setActNodes(mergedNodes);

      const mergedAttrs: ActAttrChoicesRecord = { ...fromBuildFull.actAttrChoices };
      if (
        !mergedAttrs[fromBuildFull.activeAct] &&
        initialAttributeChoices &&
        Object.keys(initialAttributeChoices).length > 0
      ) {
        mergedAttrs[fromBuildFull.activeAct] = initialAttributeChoices;
      }
      setActAttrChoices(mergedAttrs);

      const mergedSkills: ActSkillsRecord = { ...fromBuildFull.actSkills };
      const topSkills = rawObj?.skills ? parseBuildSkillsList(rawObj.skills) : [];
      if (!mergedSkills[fromBuildFull.activeAct] && topSkills.length > 0) {
        mergedSkills[fromBuildFull.activeAct] = topSkills;
      }
      setActSkills(mergedSkills);
      if (mergedSkills[fromBuildFull.activeAct]) {
        setSkillGroups(mergedSkills[fromBuildFull.activeAct]!);
      }
      return;
    }

    setLoadedBuildActGear({});
    setActNodes(allocatedNodeIds.length > 0 ? { act1: allocatedNodeIds } : {});
    setActAttrChoices(
      initialAttributeChoices && Object.keys(initialAttributeChoices).length > 0
        ? { act1: initialAttributeChoices }
        : {}
    );
    setActSkills({});

    try {
      const savedLocal = window.localStorage.getItem(storageKey);
      if (savedLocal) {
        const parsed = JSON.parse(savedLocal) as {
          activeAct?: ActStageId;
          actGear?: ActGearRecord;
          skillGroups?: ParsedSkillGroupItem[];
          buildMode?: Poe2BuildMode;
        };
        if (parsed.buildMode === "single" || parsed.buildMode === "progression") {
          setBuildMode(parsed.buildMode);
        }
        if (parsed.activeAct) setActiveAct(parsed.activeAct);
        if (parsed.actGear) setActGear(parsed.actGear);
        if (!rawObj?.skills && Array.isArray(parsed.skillGroups)) {
          setSkillGroups(parsed.skillGroups);
        }
        return;
      }
    } catch {
      // ignora erro de localStorage
    }
    setActGear({});
  }, [initialRawBuildJson, initialBuildName, storageKey]);

  // Salva rascunho de atos, equipamentos e gemas no navegador automaticamente
  useEffect(() => {
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ activeAct, actGear, skillGroups, buildMode })
      );
    } catch {
      // ignora erro de quota
    }
  }, [activeAct, actGear, skillGroups, buildMode, storageKey]);

  const currentActItems = useMemo(
    () => actGear[activeAct] ?? {},
    [actGear, activeAct]
  );

  const currentActCount = useMemo(
    () =>
      Object.values(currentActItems).filter(
        (i) => i && (i.itemNamePt.trim() || i.itemNameEn.trim())
      ).length,
    [currentActItems]
  );

  // Estatísticas globais sincronizadas em tempo real (Árvore Passiva + Gemas & Habilidades + Equipamentos)
  const overviewStats = useMemo(
    () =>
      computeGlobalBuildOverviewStats({
        activeAct,
        itemsBySlot: currentActItems,
        skillGroups,
        treeSnapshot: treeLiveSnapshot,
        gemCatalogMap: skillSyncState.catalogMap,
        skillIntegrity: skillSyncState.integrity,
      }),
    [
      activeAct,
      currentActItems,
      skillGroups,
      treeLiveSnapshot,
      skillSyncState.catalogMap,
      skillSyncState.integrity,
    ]
  );

  const hasOverviewAlerts = overviewStats.integrityChecks.some(
    (c) => c.severity === "error"
  );

  const handleCurrentActItemsChange = (
    next: Partial<Record<string, GearSlotRecommendation>>
  ) => {
    setActGear((prev) => ({
      ...prev,
      [activeAct]: next,
    }));
  };

  const handleCopyFromPreviousAct = () => {
    const idx = POE2_ACT_STAGES.findIndex((a) => a.id === activeAct);
    if (idx <= 0) return;
    const prevAct = POE2_ACT_STAGES[idx - 1];
    const prevItems = actGear[prevAct.id];
    if (!prevItems || Object.keys(prevItems).length === 0) {
      setImportFeedback(`O ${prevAct.shortLabel} ainda não possui itens.`);
      setTimeout(() => setImportFeedback(null), 2400);
      return;
    }
    setActGear((prev) => ({
      ...prev,
      [activeAct]: { ...prevItems },
    }));
    setImportFeedback(`Equipamentos copiados do ${prevAct.shortLabel}!`);
    setTimeout(() => setImportFeedback(null), 2400);
  };

  // Troca de etapa (Ato 1..Endgame): salva o snapshot da Árvore Passiva e Gemas do ato atual
  // e carrega imediatamente a Árvore Passiva, Gemas e Equipamentos da etapa selecionada!
  const handleSelectActStage = (targetAct: ActStageId) => {
    if (targetAct === activeAct) return;

    const snap = treeActionRef.current?.getTreeSnapshot?.();
    const nextActNodes: ActNodesRecord = { ...actNodes };
    const nextActAttrs: ActAttrChoicesRecord = { ...actAttrChoices };
    const nextActSkills: ActSkillsRecord = { ...actSkills };

    if (snap && snap.allocatedNodeIds.length > 0) {
      nextActNodes[activeAct] = snap.allocatedNodeIds;
      nextActAttrs[activeAct] = snap.attributeChoices;
    }
    if (skillGroups.length > 0) {
      nextActSkills[activeAct] = skillGroups;
    }

    setActNodes(nextActNodes);
    setActAttrChoices(nextActAttrs);
    setActSkills(nextActSkills);
    setActiveAct(targetAct);

    // Se o ato selecionado já possui passivas próprias salvas/importadas, carrega na Árvore Passiva
    if (nextActNodes[targetAct] && nextActNodes[targetAct]!.length > 0) {
      setPlannerTreeState((prev) => ({
        ...prev,
        allocatedNodeIds: nextActNodes[targetAct]!,
        attributeChoices: nextActAttrs[targetAct] ?? prev.attributeChoices,
        version: prev.version + 1,
      }));
    }

    // Se o ato selecionado já possui gemas próprias salvas/importadas, carrega nas Gemas & Habilidades
    if (nextActSkills[targetAct] && nextActSkills[targetAct]!.length > 0) {
      setSkillGroups(nextActSkills[targetAct]!);
    }
  };

  const filledActStageIds = useMemo(() => {
    return POE2_ACT_STAGES.filter((stage) => {
      const slotMap = actGear[stage.id];
      const hasGear = Boolean(
        slotMap &&
          Object.values(slotMap).some(
            (i) => i && (i.itemNamePt.trim() || i.itemNameEn.trim())
          )
      );
      const hasNodes = Boolean(
        actNodes[stage.id] && actNodes[stage.id]!.length > 0
      );
      const hasSkills = Boolean(
        actSkills[stage.id] && actSkills[stage.id]!.length > 0
      );
      return hasGear || hasNodes || hasSkills;
    }).map((s) => s.id);
  }, [actGear, actNodes, actSkills]);

  const hasEndgameFilled = filledActStageIds.includes("endgame");
  const progressionStatus: Poe2ProgressionStatus =
    buildMode === "progression"
      ? hasEndgameFilled
        ? "completed"
        : "in_progress"
      : "completed";

  // Monta payload unificado para o arquivo `.build` (Árvore + Gemas/Suportes + Equipamentos de TODOS os Atos)
  const extraExportData = useMemo(() => {
    const actStages: Partial<Record<ActStageId, Poe2BuildActStageData>> = {};
    for (const stage of POE2_ACT_STAGES) {
      const slotMap = actGear[stage.id];
      const list = slotMap
        ? Object.values(slotMap).filter(
            (i): i is GearSlotRecommendation =>
              Boolean(i && (i.itemNamePt.trim() || i.itemNameEn.trim()))
          )
        : [];
      const stageNodes =
        stage.id === activeAct
          ? (treeActionRef.current?.getTreeSnapshot?.()?.allocatedNodeIds ??
            actNodes[stage.id] ??
            plannerTreeState.allocatedNodeIds)
          : actNodes[stage.id];
      const stageAttrs =
        stage.id === activeAct
          ? (treeActionRef.current?.getTreeSnapshot?.()?.attributeChoices ??
            actAttrChoices[stage.id] ??
            plannerTreeState.attributeChoices)
          : actAttrChoices[stage.id];
      const stageSkills =
        stage.id === activeAct ? skillGroups : actSkills[stage.id];

      if (
        list.length > 0 ||
        (stageNodes && stageNodes.length > 0) ||
        (stageSkills && stageSkills.length > 0)
      ) {
        actStages[stage.id] = {
          gearSlots: list,
          ...(stageNodes && stageNodes.length > 0
            ? { allocatedNodeIds: stageNodes }
            : {}),
          ...(stageAttrs && Object.keys(stageAttrs).length > 0
            ? { attributeChoices: stageAttrs }
            : {}),
          ...(stageSkills && stageSkills.length > 0
            ? { skills: skillGroupsToBuildEntries(stageSkills) }
            : {}),
        };
      }
    }

    const activeInventory = actStages[activeAct]?.gearSlots ?? [];
    return {
      skills: skillGroupsToBuildEntries(skillGroups),
      inventorySlots: activeInventory,
      activeAct,
      actStages,
      buildMode,
      progressionStatus,
    };
  }, [
    actGear,
    actNodes,
    actAttrChoices,
    actSkills,
    activeAct,
    skillGroups,
    buildMode,
    progressionStatus,
    plannerTreeState.allocatedNodeIds,
    plannerTreeState.attributeChoices,
  ]);

  const openSaveDialog = () => {
    setDraftBuildName(buildName);
    setDraftBuildMode(buildMode);
    setSaveModalError(null);
    saveDialogRef.current?.showModal();
  };

  const closeSaveDialog = () => {
    saveDialogRef.current?.close();
    setSaveModalError(null);
  };

  const handleRequestSaveToProfile = () => {
    if (!isAuthenticated) {
      void treeActionRef.current?.saveToProfile();
      return;
    }
    const isAlreadySaved = Boolean(
      globalSaveState.savedBuildId ?? initialSavedBuildId
    );
    // Exige nome da build e confirmação do modo (Build Única vs Sequência até Endgame)
    // sempre na primeira vez ou se o nome ainda estiver vazio/inválido
    if (!isAlreadySaved || buildName.trim().length < 2) {
      openSaveDialog();
      return;
    }
    void treeActionRef.current?.saveToProfile({
      name: buildName.trim(),
      buildMode,
      progressionStatus,
    });
  };

  const closeConflictDialog = () => {
    conflictDialogRef.current?.close();
    setPendingConflict(null);
    setBatchImportItems([]);
    setBatchSequenceName("");
    setBatchClassId("");
    setBatchImportReasonPt("");
    setBatchImportError(null);
  };

  const openConflictDialog = (params: {
    message: string;
    conflicts: Array<{
      existingId: string;
      existingName: string;
      existingFileName: string;
    }>;
    onResolve: (action: "update" | "keep_both") => Promise<void>;
  }) => {
    setPendingConflict(params);
    conflictDialogRef.current?.showModal();
  };

  const handleConfirmSaveDialog = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftBuildName.trim();
    if (cleanName.length < 2) {
      setSaveModalError(
        "Digite um nome para a build (mínimo de 2 caracteres) antes de salvar no perfil."
      );
      return;
    }
    setSaveModalError(null);
    setBuildName(cleanName);
    setBuildMode(draftBuildMode);

    const nextStatus: Poe2ProgressionStatus =
      draftBuildMode === "progression"
        ? hasEndgameFilled
          ? "completed"
          : "in_progress"
        : "completed";

    const result = await treeActionRef.current?.saveToProfile({
      name: cleanName,
      buildMode: draftBuildMode,
      progressionStatus: nextStatus,
    });
    if (result?.ok) {
      closeSaveDialog();
      return;
    }
    if (result?.conflict) {
      closeSaveDialog();
      openConflictDialog({
        message: result.conflict.message,
        conflicts: result.conflict.conflicts,
        onResolve: async (action) => {
          const retry = await treeActionRef.current?.saveToProfile({
            name: cleanName,
            buildMode: draftBuildMode,
            progressionStatus: nextStatus,
            conflictAction: action,
          });
          if (retry?.ok) {
            closeConflictDialog();
          }
        },
      });
    }
  };

  const handleAdvanceToNextAct = () => {
    const idx = POE2_ACT_STAGES.findIndex((a) => a.id === activeAct);
    if (idx < 0 || idx >= POE2_ACT_STAGES.length - 1) return;
    const nextStage = POE2_ACT_STAGES[idx + 1];
    setBuildMode("progression");
    handleSelectActStage(nextStage.id);
    setImportFeedback(
      `Avançou para ${nextStage.labelPt}. Continue editando e salve seu progresso até o Endgame!`
    );
    setTimeout(() => setImportFeedback(null), 3500);
  };

  const closeBatchImportDialog = () => {
    batchImportDialogRef.current?.close();
    setBatchImportError(null);
  };

  const submitSingleImportToApi = async (
    rawText: string,
    parsed: ReturnType<typeof parseOfficialPoe2BuildJson>,
    summary: ReturnType<typeof getBuildProgressionSummary>,
    extractedGear: ReturnType<typeof extractActGearFromRawBuild>,
    extractedSkills: ParsedSkillGroupItem[],
    _conflictAction?: "update" | "keep_both",
    targetBuildId?: string
  ) => {
    const detectedSingle = detectClassAndAscendancyFromBuild({
      classNameRaw: parsed.classNameRaw,
      ascendancyNameRaw: parsed.ascendancyNameRaw,
      buildName: parsed.name,
      fileName: parsed.fileName,
    });
    const resolvedClassId = detectedSingle.classId || activeClassId;

    setImportingFile(true);
    try {
      // Valida e reconcilia no servidor contra a árvore oficial e catálogo GGG
      // SEM salvar direto no banco de dados (salva apenas ao clicar em "Salvar no Perfil")
      const res = await fetch("/api/profile/builds/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          previewOnly: true,
          rawText,
          name: parsed.name,
          classId: resolvedClassId,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Erro ao validar arquivo .build.");
      }

      const resolved = data.resolved as {
        name: string;
        classId: string;
        ascendancyId: string;
        allocatedNodeIds: string[];
        attributeChoices: Record<string, "STR" | "DEX" | "INT">;
        rawBuildJson: Partial<Poe2BuildFileSchema>;
      };

      const reconciledGear =
        extractActGearFromRawBuild(resolved.rawBuildJson) ?? extractedGear;
      const reconciledSkills = parseBuildSkillsList(
        resolved.rawBuildJson.skills
      );
      const targetStage =
        parsed.activeAct ?? reconciledGear?.activeAct ?? activeAct;
      const finalSkillsForStage =
        reconciledSkills.length > 0 ? reconciledSkills : extractedSkills;

      setBuildName(resolved.name);
      setBuildMode(summary.mode);
      setActiveClassId(resolved.classId || resolvedClassId);
      setActiveAct(targetStage);
      setIsImportedBuild(true);
      if (reconciledGear) {
        const nextActGear: ActGearRecord = { ...reconciledGear.actGear };
        if (
          !nextActGear[targetStage] &&
          nextActGear[reconciledGear.activeAct]
        ) {
          nextActGear[targetStage] = nextActGear[reconciledGear.activeAct];
        }
        setActGear(nextActGear);
        setLoadedBuildActGear(nextActGear);
      }
      if (resolved.allocatedNodeIds && resolved.allocatedNodeIds.length > 0) {
        setActNodes((prev) => ({
          ...(summary.mode === "progression" ? prev : {}),
          [targetStage]: resolved.allocatedNodeIds,
        }));
        setActAttrChoices((prev) => ({
          ...(summary.mode === "progression" ? prev : {}),
          [targetStage]: resolved.attributeChoices ?? {},
        }));
      }
      if (finalSkillsForStage.length > 0) {
        setSkillGroups(finalSkillsForStage);
        setActSkills((prev) => ({
          ...(summary.mode === "progression" ? prev : {}),
          [targetStage]: finalSkillsForStage,
        }));
      }

      // Atualiza a Árvore Passiva no planejador sem gravar no banco ainda:
      // se targetBuildId foi informado, mantém o vínculo para atualizar a mesma build ao clicar em "Salvar no Perfil";
      // se não foi informado (nova build / ato isolado), desvincula savedBuildId para criar uma nova ao salvar.
      setGlobalSaveState((prev) => ({
        ...prev,
        savedBuildId: targetBuildId,
        message: null,
      }));
      setPlannerTreeState((prev) => ({
        allocatedNodeIds: resolved.allocatedNodeIds ?? [],
        classId: resolved.classId || resolvedClassId,
        ascendancyId: resolved.ascendancyId || "",
        attributeChoices: resolved.attributeChoices ?? {},
        savedBuildId: targetBuildId,
        buildName: resolved.name,
        version: prev.version + 1,
      }));

      const parts = [`${data.matchedCount} passivas`];
      if (data.skillsCount > 0) {
        const unmatchedSkills = Array.isArray(data.unmatchedSkills)
          ? (data.unmatchedSkills as string[])
          : [];
        parts.push(
          unmatchedSkills.length > 0
            ? `${data.skillsCount} gemas (${unmatchedSkills.length} divergência(s): ${unmatchedSkills.slice(0, 2).join(", ")})`
            : `${data.skillsCount} gemas validadas`
        );
      }
      if (data.equipmentCount > 0) {
        const unmatched = Array.isArray(data.unmatchedItems)
          ? (data.unmatchedItems as string[])
          : [];
        parts.push(
          unmatched.length > 0
            ? `${data.equipmentCount} equipamentos (${unmatched.length} fora do catálogo: ${unmatched.slice(0, 3).join(", ")})`
            : `${data.equipmentCount} equipamentos validados no catálogo oficial`
        );
      } else {
        parts.push(
          "0 itens no .build (cole um link poe.ninja/poe2/pob/... na aba Equipamentos se quiser trazer os itens)"
        );
      }
      setImportFeedback(
        `"${resolved.name}" carregada no planejador (${parts.join(" • ")}). Revise e clique em "Salvar no Perfil" para gravar no banco!`
      );
    } catch (err) {
      setImportFeedback(
        err instanceof Error ? err.message : "Erro ao importar arquivo .build."
      );
    } finally {
      setImportingFile(false);
      setTimeout(() => setImportFeedback(null), 7000);
    }
  };

  // Importação unificada de 1 ou vários arquivos `.build`
  const handleUnifiedImportBuildFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (fileList.length === 0) return;

    // ── Múltiplos arquivos selecionados → analisa e abre modal de confirmação ──
    if (fileList.length >= 2) {
      const loaded = await Promise.all(
        fileList.map(async (f) => ({
          fileName: f.name,
          rawText: await f.text(),
        }))
      );
      const analysis = analyzeImportedBuildBatch(loaded);
      const batchRoot =
        stripStageFromBuildName(buildName) ||
        analysis.suggestedSequenceName ||
        "Minha Build PoE 2";
      setBatchImportItems(
        analysis.items.map((item) => ({
          ...item,
          customName: formatBuildNameForActStage(
            batchRoot,
            item.assignedStageId
          ),
        }))
      );
      setBatchImportMode(analysis.detectedMode);
      setBatchImportReasonPt(analysis.reasonPt);
      setBatchSequenceName(batchRoot);
      setBatchClassId(analysis.suggestedClassId || "");
      setBatchImportError(null);
      batchImportDialogRef.current?.showModal();
      return;
    }

    // ── Arquivo único ──
    const file = fileList[0];
    setImportFeedback(null);
    try {
      const rawText = await file.text();
      await processSingleImportText(rawText, file.name);
    } catch (err) {
      setImportFeedback(
        err instanceof Error ? err.message : "Erro ao ler arquivo .build."
      );
      setTimeout(() => setImportFeedback(null), 5000);
    }
  };

  const finalizeSingleImportText = async (
    rawText: string,
    finalBuildName: string,
    fileName?: string,
    options?: {
      targetStage?: ActStageId;
      isSequence?: boolean;
      targetBuildId?: string;
    }
  ) => {
    const parsed = parseOfficialPoe2BuildJson(rawText, fileName);
    const stageId: ActStageId = options?.targetStage ?? activeAct;
    const isSequence = Boolean(options?.isSequence);
    const targetBuildId = options?.targetBuildId;

    let finalRawText = rawText;
    let finalRawBuildJson = {
      ...parsed.rawBuildJson,
      name: finalBuildName.trim() || parsed.name,
    };

    if (isSequence) {
      // Modo Sequência: preserva TODOS os dados (equipamentos, passivas, atributos e gemas)
      // de todos os atos anteriores já preenchidos na mesma build, e adiciona/atualiza a etapa selecionada!
      const liveSnap = treeActionRef.current?.getTreeSnapshot?.();
      const mergedStages: Partial<Record<ActStageId, Poe2BuildActStageData>> = {};

      for (const stageDef of POE2_ACT_STAGES) {
        const sk = stageDef.id;
        if (sk === stageId) continue;

        const slotMap = actGear[sk];
        const list = slotMap
          ? Object.values(slotMap).filter(
              (v): v is GearSlotRecommendation =>
                Boolean(v && (v.itemNamePt.trim() || v.itemNameEn.trim()))
            )
          : [];

        const prevNodes =
          sk === activeAct && liveSnap && liveSnap.allocatedNodeIds.length > 0
            ? liveSnap.allocatedNodeIds
            : actNodes[sk];
        const prevAttrs =
          sk === activeAct && liveSnap && Object.keys(liveSnap.attributeChoices).length > 0
            ? liveSnap.attributeChoices
            : actAttrChoices[sk];
        const prevSkills =
          sk === activeAct && skillGroups.length > 0
            ? skillGroupsToBuildEntries(skillGroups)
            : actSkills[sk] && actSkills[sk]!.length > 0
              ? skillGroupsToBuildEntries(actSkills[sk]!)
              : undefined;

        if (
          list.length > 0 ||
          (prevNodes && prevNodes.length > 0) ||
          (prevSkills && prevSkills.length > 0)
        ) {
          mergedStages[sk] = {
            gearSlots: list,
            ...(prevNodes && prevNodes.length > 0
              ? { allocatedNodeIds: prevNodes }
              : {}),
            ...(prevAttrs && Object.keys(prevAttrs).length > 0
              ? { attributeChoices: prevAttrs }
              : {}),
            ...(prevSkills && prevSkills.length > 0
              ? { skills: prevSkills }
              : {}),
          };
        }
      }

      const importedAttrs: Record<string, "STR" | "DEX" | "INT"> = {};
      for (const p of parsed.passiveEntries) {
        if (p.chosenAttr) importedAttrs[p.gameId] = p.chosenAttr;
      }
      const importedStageSkills = Array.isArray(parsed.rawBuildJson.skills)
        ? parsed.rawBuildJson.skills
        : [];

      mergedStages[stageId] = {
        gearSlots: parsed.normalizedInventorySlots,
        allocatedNodeIds: parsed.passiveEntries.map((p) => p.gameId),
        ...(Object.keys(importedAttrs).length > 0
          ? { attributeChoices: importedAttrs }
          : {}),
        ...(importedStageSkills.length > 0
          ? { skills: importedStageSkills }
          : {}),
        notesPt: fileName ? `Importado de ${fileName}` : "Importado via JSON",
      };

      finalRawBuildJson = {
        ...finalRawBuildJson,
        build_mode: "progression",
        active_act: stageId,
        progression_status:
          stageId === "endgame" ? "completed" : "in_progress",
        act_stages: mergedStages,
      };
      finalRawText = JSON.stringify(finalRawBuildJson);
    } else {
      // Modo Build Única / Ato Isolado (ex.: criar um Ato 2 isolado sem vincular a sequência):
      // grava apenas o ato selecionado como build única, sem misturar etapas anteriores!
      const isolatedStages: Partial<Record<ActStageId, Poe2BuildActStageData>> = {
        [stageId]: {
          gearSlots: parsed.normalizedInventorySlots,
          allocatedNodeIds: parsed.passiveEntries.map((p) => p.gameId),
          notesPt: fileName ? `Importado de ${fileName}` : "Importado via JSON",
        },
      };
      finalRawBuildJson = {
        ...finalRawBuildJson,
        build_mode: "single",
        active_act: stageId,
        progression_status: "completed",
        act_stages: isolatedStages,
      };
      finalRawText = JSON.stringify(finalRawBuildJson);
    }

    const namedParsed = {
      ...parsed,
      name: finalBuildName.trim() || parsed.name,
      activeAct: stageId,
      rawBuildJson: finalRawBuildJson,
    };
    const summary = getBuildProgressionSummary(namedParsed.rawBuildJson);
    const extractedGear = extractActGearFromRawBuild(namedParsed.rawBuildJson);
    const parsedSkills = parseBuildSkillsList(namedParsed.rawBuildJson.skills);

    // Em sequência, mescla habilidades sem duplicar; em ato isolado, usa apenas as habilidades da build importada
    const skillMergeResult = isSequence
      ? mergeAndDeduplicateSkillGroups(skillGroups, parsedSkills)
      : mergeAndDeduplicateSkillGroups(parsedSkills);
    const extractedSkills = skillMergeResult.merged;

    if (extractedSkills.length > 0) {
      finalRawBuildJson = {
        ...finalRawBuildJson,
        skills: skillGroupsToBuildEntries(extractedSkills),
      };
      finalRawText = JSON.stringify(finalRawBuildJson);
      namedParsed.rawBuildJson = finalRawBuildJson;
    }

    // Sempre valida no servidor (previewOnly) e carrega no planejador SEM salvar no banco ainda
    await submitSingleImportToApi(
      finalRawText,
      namedParsed,
      summary,
      extractedGear,
      extractedSkills,
      undefined,
      targetBuildId
    );
  };

  const processSingleImportText = async (
    rawText: string,
    fileName?: string,
    explicitCustomName?: string
  ) => {
    const parsed = parseOfficialPoe2BuildJson(rawText, fileName);
    const currentSavedId = globalSaveState.savedBuildId ?? initialSavedBuildId;
    const isSequenceMode = buildMode === "progression";

    // Caso 1: Já estamos trabalhando em uma build salva em modo "Sequência até Endgame"
    // → Atualiza diretamente a MESMA build (targetBuildId = currentSavedId),
    //   mantendo o nome base da build e adicionando/atualizando apenas a etapa (activeAct) na sequência!
    if (currentSavedId && isSequenceMode) {
      const rootName =
        stripStageFromBuildName(buildName) ||
        buildName.trim() ||
        stripStageFromBuildName(explicitCustomName ?? "") ||
        stripStageFromBuildName(parsed.name) ||
        parsed.name;
      await finalizeSingleImportText(rawText, rootName, fileName, {
        targetStage: activeAct,
        isSequence: true,
        targetBuildId: currentSavedId,
      });
      return;
    }

    // Caso 2: Usuário já forneceu explicitamente um nome no modal de JSON e não há build aberta
    if (!currentSavedId && explicitCustomName && explicitCustomName.trim().length >= 2) {
      await finalizeSingleImportText(rawText, explicitCustomName.trim(), fileName, {
        targetStage: activeAct,
        isSequence: isSequenceMode,
      });
      return;
    }

    // Caso 3: Build única já aberta (pergunta se quer ATUALIZAR a build atual ou CRIAR uma nova isolada)
    // OU build nova (pede nome respeitando exatamente se o usuário escolheu Build Única/Ato Isolado ou Sequência)
    const suggested = currentSavedId
      ? buildName.trim() || stripStageFromBuildName(parsed.name) || parsed.name
      : stripStageFromBuildName(parsed.name) || parsed.name || "Minha Build PoE 2";

    setPendingAct1Import({
      rawText,
      fileName,
      suggestedName: suggested,
      stageId: activeAct,
      importAs: currentSavedId ? "update_current" : "new_isolated",
      isSequence: isSequenceMode,
    });
    setAct1NameInput(suggested);
    setAct1NameError(null);
    act1NameDialogRef.current?.showModal();
  };

  const handleConfirmAct1Name = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAct1Import) return;
    const clean = act1NameInput.trim();
    if (clean.length < 2) {
      setAct1NameError("Informe um nome com pelo menos 2 caracteres.");
      return;
    }
    const pending = pendingAct1Import;
    const currentSavedId = globalSaveState.savedBuildId ?? initialSavedBuildId;
    const targetBuildId =
      pending.importAs === "update_current" && currentSavedId
        ? currentSavedId
        : undefined;

    closeAct1NameDialog();
    try {
      await finalizeSingleImportText(pending.rawText, clean, pending.fileName, {
        targetStage: pending.stageId,
        isSequence: pending.isSequence,
        targetBuildId,
      });
    } catch (err) {
      setImportFeedback(
        err instanceof Error ? err.message : "Erro ao importar build."
      );
      setTimeout(() => setImportFeedback(null), 5000);
    }
  };

  const handleConfirmPastedJsonImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = pastedJsonText.trim();
    if (!raw) {
      setPastedJsonError(
        "Cole um link (poe.ninja, pobb.in, Maxroll, pob.codes, poe2db, Pastebin, Rentry), código PoB2 ou JSON válido."
      );
      return;
    }
    setPastedJsonError(null);
    const customName = pastedJsonName.trim();

    // Se for JSON (.build) colado diretamente, segue o fluxo padrão
    if (raw.startsWith("{") || raw.startsWith("[")) {
      try {
        const fallbackFileName = customName
          ? `${customName}.json`
          : "build-importada.json";
        closeJsonImportDialog();
        setPastedJsonText("");
        setPastedJsonName("");
        await processSingleImportText(
          raw,
          fallbackFileName,
          customName || undefined
        );
      } catch (err) {
        setPastedJsonError(
          err instanceof Error
            ? err.message
            : "JSON inválido. Verifique o conteúdo."
        );
        jsonImportDialogRef.current?.showModal();
      }
      return;
    }

    // Link (poe.ninja, pobb.in, Maxroll, pob.codes, poe2db, Pastebin, Rentry, GitHub Raw, pob://)
    // ou código PoB2 bruto/XML -> importa TODAS as ferramentas (Árvore + Atributos + Gemas + Equipamentos)
    // já validado no servidor conforme as regras oficiais do catálogo PoE 2!
    setImportingFile(true);
    try {
      const res = await fetch("/api/poe2/import-pob", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: raw,
          mode: "full",
          name: customName || undefined,
          classId: activeClassId || undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        sourceLabel?: string;
        resolved?: {
          name: string;
          fileName?: string;
          rawBuildJson: Partial<Poe2BuildFileSchema>;
        };
      };

      if (!res.ok || !data.resolved?.rawBuildJson) {
        throw new Error(
          data.error ||
            "Não foi possível importar o link ou código PoB2 informado."
        );
      }

      const resolvedName = customName || data.resolved.name;
      const fallbackFileName =
        data.resolved.fileName || `${resolvedName || "build-pob2"}.build`;

      closeJsonImportDialog();
      setPastedJsonText("");
      setPastedJsonName("");
      await processSingleImportText(
        JSON.stringify(data.resolved.rawBuildJson),
        fallbackFileName,
        resolvedName || undefined
      );
    } catch (err) {
      setPastedJsonError(
        err instanceof Error
          ? err.message
          : "Não foi possível importar o link ou código PoB2."
      );
      jsonImportDialogRef.current?.showModal();
    } finally {
      setImportingFile(false);
    }
  };

  const submitBatchImportToApi = async (
    valid: Array<AnalyzedImportBuildItem & { customName: string }>,
    conflictAction?: "update" | "keep_both"
  ) => {
    setImportingFile(true);
    setBatchImportError(null);
    try {
      const res = await fetch("/api/profile/builds/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          importMode: batchImportMode,
          sequenceName: batchSequenceName.trim(),
          classId: batchClassId || undefined,
          ...(conflictAction ? { conflictAction } : {}),
          files: valid.map((it) => ({
            rawText: it.rawText,
            fileName: it.fileName,
            name: it.customName.trim(),
            stageId: it.assignedStageId,
          })),
        }),
      });
      const data = await res.json();

      if (res.status === 409 && data.conflict) {
        closeBatchImportDialog();
        openConflictDialog({
          message:
            data.error ??
            "Esta build ou sequência já existe no seu perfil. Deseja atualizar?",
          conflicts: Array.isArray(data.conflicts) ? data.conflicts : [],
          onResolve: async (action) => {
            await submitBatchImportToApi(valid, action);
            closeConflictDialog();
          },
        });
        return;
      }

      if (!res.ok) {
        throw new Error(data.error ?? "Erro ao importar os arquivos .build.");
      }

      closeBatchImportDialog();
      if (batchImportMode === "progression") {
        setBuildMode("progression");
        setImportFeedback(
          data.updatedExisting
            ? `Sequência "${data.build?.name ?? batchSequenceName.trim()}" atualizada com ${data.stagesCount ?? valid.length} etapas!`
            : `Sequência "${data.build?.name ?? batchSequenceName.trim()}" criada com ${data.stagesCount ?? valid.length} etapas! Continue editando até o Endgame.`
        );
      } else {
        setImportFeedback(
          `${data.importedCount ?? valid.length} build(s) salva(s) no seu perfil! Abrindo a primeira no planejador...`
        );
      }

      if (data.build?.id) {
        router.push(
          `/build-planner?saved=${encodeURIComponent(data.build.id)}`
        );
        router.refresh();
      }
    } catch (err) {
      setBatchImportError(
        err instanceof Error ? err.message : "Erro ao importar os arquivos."
      );
    } finally {
      setImportingFile(false);
    }
  };

  const handleConfirmBatchImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = batchImportItems.filter((i) => !i.error);
    if (valid.length === 0) {
      setBatchImportError("Nenhum arquivo .build válido na lista.");
      return;
    }

    if (batchImportMode === "progression" && batchSequenceName.trim().length < 2) {
      setBatchImportError(
        "Informe um nome para a sequência (mínimo de 2 caracteres)."
      );
      return;
    }
    if (
      batchImportMode === "single" &&
      valid.some((it) => it.customName.trim().length < 2)
    ) {
      setBatchImportError(
        "Preencha um nome válido (mínimo de 2 caracteres) para cada build."
      );
      return;
    }

    const needsManualClass =
      batchImportMode === "progression"
        ? !batchClassId && !valid.some((it) => Boolean(it.detectedClassId))
        : !batchClassId && valid.some((it) => !it.detectedClassId);
    if (needsManualClass) {
      setBatchImportError(
        "Selecione a classe base antes de importar (não detectada automaticamente em todos os arquivos)."
      );
      return;
    }

    if (isAuthenticated) {
      await submitBatchImportToApi(valid);
      return;
    }

    // Visitante sem login: mescla localmente no planejador
    setImportingFile(true);
    try {
      const merged = mergeBuildFilesIntoProgression(
        valid.map((it) => ({
          rawText: it.rawText,
          fileName: it.fileName,
          stageId: it.assignedStageId,
        })),
        batchSequenceName.trim() || "Sequência Importada"
      );
      const extractedGear = extractActGearFromRawBuild(merged);
      const extractedSkills = parseBuildSkillsList(merged.skills);
      setBuildMode("progression");
      setIsImportedBuild(true);
      if (extractedGear) {
        setActiveAct(extractedGear.activeAct);
        setActGear(extractedGear.actGear);
        setLoadedBuildActGear(extractedGear.actGear);
      }
      setSkillGroups(extractedSkills);
      closeBatchImportDialog();
      setImportFeedback(
        `Lidos ${valid.length} arquivos em sequência (${extractedSkills.length} gemas). Faça login para salvar no perfil.`
      );
    } catch (err) {
      setBatchImportError(
        err instanceof Error ? err.message : "Erro ao processar os arquivos."
      );
    } finally {
      setImportingFile(false);
    }
  };

  const activeActIndex = POE2_ACT_STAGES.findIndex((a) => a.id === activeAct);
  const activeActMeta =
    POE2_ACT_STAGES[activeActIndex] ?? POE2_ACT_STAGES[0];
  const nextActMeta =
    activeActIndex >= 0 && activeActIndex < POE2_ACT_STAGES.length - 1
      ? POE2_ACT_STAGES[activeActIndex + 1]
      : null;
  const canCopyPrev = activeAct !== "act1";
  const isUpdatingSaved = Boolean(
    globalSaveState.savedBuildId ?? initialSavedBuildId
  );

  return (
    <div className="min-w-0 max-w-full space-y-3">
      {/* BARRA GLOBAL DO PLANEJADOR: Abas (Árvore | Gemas | Equipamentos) + Salvar/Atualizar no Perfil + Baixar/Importar .build */}
      <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#181827] p-2 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Seções do Planejador de Builds"
          className="flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === "overview"}
            onClick={() => setActiveSection("overview")}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition sm:gap-2 sm:px-3.5 sm:text-sm ${
              activeSection === "overview"
                ? "border-[#f2bf43] bg-[#343449] text-[#f2bf43] shadow-[0_0_0_1px_rgba(242,191,67,0.35)]"
                : "border-transparent text-[#a9a9b8] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            Visão Geral
            {hasOverviewAlerts && (
              <span
                title="Há alertas de integridade ou Espírito insuficiente nesta build"
                className="h-2 w-2 rounded-full bg-rose-400"
              />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSection === "tree"}
            onClick={() => setActiveSection("tree")}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:gap-2 sm:px-3.5 sm:text-sm ${
              activeSection === "tree"
                ? "bg-[#343449] text-[#f2bf43] shadow-sm"
                : "text-[#a9a9b8] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <GitBranch className="h-4 w-4" />
            Árvore de Passivas
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSection === "skills"}
            onClick={() => setActiveSection("skills")}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:gap-2 sm:px-3.5 sm:text-sm ${
              activeSection === "skills"
                ? "bg-[#343449] text-[#f2bf43] shadow-sm"
                : "text-[#a9a9b8] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <Flame className="h-4 w-4" />
            Gemas &amp; Habilidades
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                activeSection === "skills"
                  ? "bg-[#f2bf43]/20 text-[#f2bf43]"
                  : "bg-white/5 text-[#a9a9b8]"
              }`}
            >
              {countSocketableSkillGroups(skillGroups)}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSection === "gear"}
            onClick={() => setActiveSection("gear")}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:gap-2 sm:px-3.5 sm:text-sm ${
              activeSection === "gear"
                ? "bg-[#343449] text-[#f2bf43] shadow-sm"
                : "text-[#a9a9b8] hover:bg-[#232333] hover:text-white"
            }`}
          >
            <Shield className="h-4 w-4" />
            Equipamentos &amp; Itens
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                activeSection === "gear"
                  ? "bg-[#f2bf43]/20 text-[#f2bf43]"
                  : "bg-white/5 text-[#a9a9b8]"
              }`}
            >
              {currentActCount}/15
            </span>
          </button>

          {isValidPoe2ClassId(activeClassId) && (
            <span
              title="Classe ativa sincronizada entre Árvore Passiva, Gemas & Habilidades e Equipamentos"
              className="hidden items-center gap-1.5 rounded-lg border border-[#f2bf43]/30 bg-[#f2bf43]/10 px-2.5 py-1 text-[11px] font-semibold text-[#f2bf43] lg:inline-flex"
            >
              Classe: <strong className="text-white">{translateClassNamePt(activeClassId)}</strong>
            </span>
          )}
        </div>

        {/* Ações Globais Persistentes (visíveis em qualquer aba!) */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {buildName.trim() && (
            <button
              type="button"
              onClick={openSaveDialog}
              title="Alterar nome da build ou modo (Build Única / Sequência até Endgame)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#151523] px-2.5 py-1.5 text-xs text-[#ceced6] transition hover:border-[#f2bf43]/40 hover:text-white"
            >
              <span className="max-w-[130px] truncate font-semibold text-white sm:max-w-[160px]">
                {buildName}
              </span>
              <Pencil className="h-3 w-3 text-[#f2bf43]" />
            </button>
          )}

          <button
            type="button"
            disabled={globalSaveState.saving}
            onClick={handleRequestSaveToProfile}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#f2bf43] bg-[#f2bf43] px-3 py-1.5 text-xs font-bold text-[#12121f] shadow-sm transition hover:bg-[#f7cd63] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {globalSaveState.saving
              ? "Salvando..."
              : isUpdatingSaved
                ? buildMode === "progression" && !hasEndgameFilled
                  ? "Salvar Progresso"
                  : "Atualizar no Perfil"
                : "Salvar no Perfil"}
          </button>

          <button
            type="button"
            onClick={() => treeActionRef.current?.downloadBuild()}
            title={
              buildMode === "progression"
                ? "Baixar .zip com 1 arquivo .build completo por ato (Árvore de Passivas, Gemas e Equipamentos)"
                : "Baixar arquivo .build completo desta build"
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#232333] px-3 py-1.5 text-xs font-semibold text-[#e2e2ea] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
          >
            <Download className="h-3.5 w-3.5" />
            {buildMode === "progression" ? "Baixar .zip (Atos)" : "Baixar .build"}
          </button>

          <label
            title="Importe 1 ou vários arquivos .build (Build Única ou Sequência até Endgame)"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-3 py-1.5 text-xs font-semibold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
          >
            <Upload className="h-3.5 w-3.5" />
            {importingFile ? "Importando..." : "Importar .build"}
            <input
              type="file"
              multiple
              accept=".build"
              disabled={importingFile}
              onChange={handleUnifiedImportBuildFile}
              className="hidden"
            />
          </label>

          <button
            type="button"
            disabled={importingFile}
            onClick={openJsonImportDialog}
            title="Importe build completa (Árvore, Gemas e Equipamentos) via link (poe.ninja, pobb.in, Maxroll, pob.codes, poe2db, Pastebin, Rentry), código PoB2 ou arquivo/conteúdo JSON"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-400 hover:text-[#12121f] disabled:opacity-50"
          >
            <FileJson className="h-3.5 w-3.5" />
            Importar Link / Código / JSON
          </button>
        </div>
      </div>

      {/* Feedback global (salvamento ou importação) */}
      {(globalSaveState.message || importFeedback) && (
        <div
          className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
            globalSaveState.message?.type === "error"
              ? "border-rose-500/35 bg-rose-500/15 text-rose-200"
              : "border-emerald-500/35 bg-emerald-500/15 text-emerald-200"
          }`}
        >
          {importFeedback ?? globalSaveState.message?.text}
        </div>
      )}

      {/* Linha 2: Modo da Build (Única vs Sequência até Endgame) + Progressão por Atos */}
      <div className="space-y-2 rounded-xl border border-white/10 bg-[#151523] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-white/10 bg-[#0f0f1a] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setBuildMode("single")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold transition ${
                  buildMode === "single"
                    ? "bg-[#343449] text-[#f2bf43]"
                    : "text-[#a9a9b8] hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Build Única
              </button>
              <button
                type="button"
                onClick={() => setBuildMode("progression")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold transition ${
                  buildMode === "progression"
                    ? "bg-[#f2bf43] text-[#12121f]"
                    : "text-[#a9a9b8] hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Sequência até Endgame
              </button>
            </div>

            {buildMode === "progression" ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  hasEndgameFilled
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-[#f2bf43]/40 bg-[#f2bf43]/10 text-[#f2bf43]"
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {hasEndgameFilled
                  ? `Endgame concluído (${filledActStageIds.length}/7 etapas)`
                  : `Em andamento (${filledActStageIds.length}/7 etapas) — continue editando até o Endgame`}
              </span>
            ) : (
              <span className="text-[11px] text-[#a9a9b8]">
                Configuração única • Precisa evoluir por atos?{" "}
                <button
                  type="button"
                  onClick={() => setBuildMode("progression")}
                  className="font-semibold text-[#f2bf43] underline-offset-2 hover:underline"
                >
                  Ativar Sequência até Endgame
                </button>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {buildMode === "progression" && canCopyPrev && activeSection === "gear" && (
              <button
                type="button"
                onClick={handleCopyFromPreviousAct}
                className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#232333] px-2.5 py-1 text-[11px] font-medium text-[#ceced6] transition hover:border-[#f2bf43]/50 hover:text-[#f2bf43]"
              >
                <CopyPlus className="h-3.5 w-3.5" />
                Copiar do ato anterior
              </button>
            )}
            {buildMode === "progression" && nextActMeta && (
              <button
                type="button"
                onClick={handleAdvanceToNextAct}
                className="inline-flex items-center gap-1 rounded-md border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-2.5 py-1 text-[11px] font-semibold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
              >
                Avançar p/ {nextActMeta.shortLabel}
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {buildMode === "progression" && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-2">
            <div className="flex w-full items-center gap-1.5 overflow-x-auto pb-0.5 sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
              <span className="mr-1 inline-flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#a9a9b8]">
                <MapPin className="h-3.5 w-3.5 text-[#f2bf43]" />
                Etapas:
              </span>
              {POE2_ACT_STAGES.map((stage) => {
                const isActive = activeAct === stage.id;
                const stageItemsCount = Object.values(
                  actGear[stage.id] ?? {}
                ).filter(
                  (i) => i && (i.itemNamePt.trim() || i.itemNameEn.trim())
                ).length;
                const stageNodesCount = actNodes[stage.id]?.length ?? 0;
                const stageSkillsCount = actSkills[stage.id]?.length ?? 0;
                const hasStageData =
                  stageItemsCount > 0 ||
                  stageNodesCount > 0 ||
                  stageSkillsCount > 0;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => handleSelectActStage(stage.id)}
                    title={`${stage.labelPt} (${stage.levelRange}) • ${stageNodesCount} passivas • ${stageSkillsCount} gemas • ${stageItemsCount} itens`}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      isActive
                        ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                        : hasStageData
                          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400"
                          : "border-white/10 bg-[#1d1d2f] text-[#ceced6] hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span>{stage.shortLabel}</span>
                    {hasStageData && (
                      <span
                        className={`rounded-full px-1 font-mono text-[9px] ${
                          isActive
                            ? "bg-black/20 text-[#12121f]"
                            : "bg-emerald-500/25 text-emerald-200"
                        }`}
                      >
                        {stageItemsCount > 0
                          ? `${stageItemsCount}i`
                          : stageNodesCount > 0
                            ? `${stageNodesCount}p`
                            : `${stageSkillsCount}g`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <span className="hidden font-mono text-[11px] text-[#a9a9b8] xl:inline">
              {activeActMeta.levelRange} • Salve quando quiser e continue depois até o Endgame
            </span>
          </div>
        )}
      </div>

      {/* Aba 0: Visão Geral — Estatísticas Globais & Integridade em Tempo Real */}
      {activeSection === "overview" && (
        <BuildOverviewPanel
          buildName={buildName || initialBuildName || ""}
          activeClassId={activeClassId}
          activeActLabelPt={activeActMeta.labelPt}
          activeActLevelRange={activeActMeta.levelRange}
          stats={overviewStats}
          treeSnapshot={treeLiveSnapshot}
          onNavigateSection={setActiveSection}
        />
      )}

      {/* Aba 1: Árvore Passiva (mantida montada; Salvar/Baixar .build unificado) */}
      <div className={activeSection === "tree" ? "block" : "hidden"}>
        <PassiveTreeViewer
          key={`tree-v-${plannerTreeState.version}`}
          allocatedNodeIds={plannerTreeState.allocatedNodeIds}
          ascendancyOrderPt={[]}
          classId={plannerTreeState.classId}
          ascendancyId={plannerTreeState.ascendancyId}
          defaultEditMode
          allowClassSwitch
          isAuthenticated={isAuthenticated}
          initialSavedBuildId={plannerTreeState.savedBuildId}
          initialBuildName={plannerTreeState.buildName}
          initialAttributeChoices={plannerTreeState.attributeChoices}
          initialRimBonuses={initialRimBonuses}
          extraExportData={extraExportData}
          onClassChange={setActiveClassId}
          onBuildNameChange={setBuildName}
          onRequestSaveToProfile={handleRequestSaveToProfile}
          actionRef={treeActionRef}
          onSaveStateChange={setGlobalSaveState}
          onTreeStatsChange={setTreeLiveSnapshot}
        />
      </div>

      {/* Aba 2: Gemas & Habilidades (sincronizada com a classe escolhida na Árvore e Espírito dos Equipamentos) */}
      <div className={activeSection === "skills" ? "block" : "hidden"}>
        <SkillsPlannerPanel
          groups={skillGroups}
          onChange={(nextGroups) => {
            setSkillGroups(nextGroups);
            setActSkills((prev) => ({
              ...prev,
              [activeAct]: nextGroups,
            }));
          }}
          activeClassId={activeClassId}
          availableSpirit={overviewStats.spirit.totalAvailable}
          spiritFromGear={overviewStats.spirit.fromGear}
          onIntegritySync={handleSkillIntegritySync}
        />
      </div>

      {/* Aba 3: Edição de Equipamentos por Ato */}
      <div className={activeSection === "gear" ? "block" : "hidden"}>
        <GearPlannerEditor
          activeAct={activeAct}
          activeClassId={activeClassId}
          itemsBySlot={currentActItems}
          onItemsBySlotChange={handleCurrentActItemsChange}
          isAuthenticated={isAuthenticated}
          activeSavedBuildId={globalSaveState.savedBuildId ?? initialSavedBuildId}
          isLoadedBuild={Boolean(
            globalSaveState.savedBuildId ||
              initialSavedBuildId ||
              isImportedBuild ||
              Object.keys(loadedBuildActGear).length > 0
          )}
          savedProfileBuilds={savedProfileBuilds}
          loadedBuildName={buildName || initialBuildName || undefined}
          loadedBuildActGear={loadedBuildActGear}
          onImportedActGear={(stageId, importedSlots) => {
            setIsImportedBuild(true);
            setLoadedBuildActGear((prev) => ({
              ...prev,
              [stageId]: importedSlots,
            }));
          }}
        />
      </div>

      {/* Modal Obrigatório de Nome da Build + Escolha de Modo (Única vs Sequência até Endgame) */}
      <dialog
        ref={saveDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeSaveDialog();
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-2xl border border-white/15 bg-[#1b1b2b] p-4 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-xs sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              {isUpdatingSaved
                ? "Configurar e Atualizar Build no Perfil"
                : "Salvar Build no Perfil"}
            </h3>
            <p className="mt-1 text-xs text-[#a9a9b8]">
              Dê um nome para identificar sua build e escolha se ela é única ou uma
              sequência por atos até o Endgame.
            </p>
          </div>
          <button
            type="button"
            onClick={closeSaveDialog}
            className="rounded-lg p-1 text-[#a9a9b8] transition hover:bg-white/10 hover:text-white"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirmSaveDialog} className="mt-4 space-y-4">
          {/* Campo obrigatório: Nome da Build */}
          <div>
            <label
              htmlFor="save-profile-build-name"
              className="mb-1.5 block text-xs font-semibold text-[#e2e2ea]"
            >
              Nome da Build <span className="text-rose-400">*</span>
            </label>
            <input
              id="save-profile-build-name"
              type="text"
              autoFocus
              required
              minLength={2}
              maxLength={120}
              value={draftBuildName}
              onChange={(e) => {
                setDraftBuildName(e.target.value);
                if (saveModalError) setSaveModalError(null);
              }}
              placeholder="Ex.: Druida Oráculo de Plantas (Ato 1 ao Endgame)"
              className="w-full rounded-lg border border-white/15 bg-[#12121f] px-3 py-2 text-sm text-white placeholder-[#64748b] focus:border-[#f2bf43] focus:outline-none"
            />
            {saveModalError && (
              <p className="mt-1.5 text-xs font-medium text-rose-400">
                {saveModalError}
              </p>
            )}
          </div>

          {/* Classe selecionada (obrigatória — confirma que não é genérica) */}
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#12121f] px-3 py-2 text-xs">
            <span className="text-[#a9a9b8]">Classe da Build:</span>
            <span className="font-semibold text-[#f2bf43]">
              {isValidPoe2ClassId(activeClassId)
                ? translateClassNamePt(activeClassId)
                : "Selecione uma classe na Árvore Passiva"}
            </span>
          </div>

          {/* Verificação do Tipo: Build Única vs Sequência até o Endgame */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#e2e2ea]">
              Como você está montando esta build?
            </span>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDraftBuildMode("single")}
                className={`rounded-xl border p-3 text-left transition ${
                  draftBuildMode === "single"
                    ? "border-[#f2bf43] bg-[#f2bf43]/15"
                    : "border-white/10 bg-[#141422] hover:border-white/25"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Sparkles className="h-4 w-4 text-[#f2bf43]" />
                  Build Única
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#a9a9b8]">
                  Uma única configuração fechada de passivas, gemas e
                  equipamentos (ex.: só Endgame ou um setup específico).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDraftBuildMode("progression")}
                className={`rounded-xl border p-3 text-left transition ${
                  draftBuildMode === "progression"
                    ? "border-[#f2bf43] bg-[#f2bf43]/15"
                    : "border-white/10 bg-[#141422] hover:border-white/25"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Layers className="h-4 w-4 text-[#f2bf43]" />
                  Sequência até o Endgame
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#a9a9b8]">
                  Evolução por etapas (Atos 1–6 → Endgame). Salve seu progresso
                  parcial agora e continue editando depois até o Endgame.
                </p>
              </button>
            </div>
          </div>

          {draftBuildMode === "progression" && (
            <div className="rounded-xl border border-white/10 bg-[#12121f] p-3 text-xs">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#e2e2ea]">
                  Progresso atual das etapas:
                </span>
                <span className="font-mono text-[#f2bf43]">
                  {filledActStageIds.length}/7 preenchidas
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {POE2_ACT_STAGES.map((st) => {
                  const filled = filledActStageIds.includes(st.id);
                  return (
                    <span
                      key={st.id}
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                        filled
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-white/10 bg-white/5 text-[#8d8da0]"
                      }`}
                    >
                      {st.shortLabel}
                    </span>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-[#a9a9b8]">
                {hasEndgameFilled
                  ? "Etapa de Endgame já preenchida! Você ainda poderá voltar e ajustar qualquer ato quando quiser."
                  : "Fique tranquilo: sua build será salva como 'Em andamento' no perfil para você continuar editando até completar o Endgame."}
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeSaveDialog}
              disabled={globalSaveState.saving}
              className="rounded-lg border border-white/15 bg-[#232333] px-4 py-2 text-xs font-semibold text-[#ceced6] transition hover:bg-[#2d2d42] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={
                globalSaveState.saving ||
                draftBuildName.trim().length < 2 ||
                !isValidPoe2ClassId(activeClassId)
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2bf43] px-4 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f7cd63] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {globalSaveState.saving
                ? "Salvando..."
                : isUpdatingSaved
                  ? "Atualizar Build"
                  : "Salvar no Perfil"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Modal de Importação de Múltiplos Arquivos .build (Mesma Sequência vs Builds Únicas) */}
      <dialog
        ref={batchImportDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeBatchImportDialog();
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto rounded-2xl border border-white/15 bg-[#1b1b2b] p-4 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-xs sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Importar {batchImportItems.length} arquivos .build
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#ceced6]">
              {batchImportReasonPt}
            </p>
          </div>
          <button
            type="button"
            onClick={closeBatchImportDialog}
            className="rounded-lg p-1 text-[#a9a9b8] transition hover:bg-white/10 hover:text-white"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirmBatchImport} className="mt-4 space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setBatchImportMode("progression")}
              className={`rounded-xl border p-3 text-left transition ${
                batchImportMode === "progression"
                  ? "border-[#f2bf43] bg-[#f2bf43]/15"
                  : "border-white/10 bg-[#141422] hover:border-white/25"
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Layers className="h-4 w-4 text-[#f2bf43]" />
                Mesma Sequência até Endgame
              </div>
              <p className="mt-1 text-[11px] text-[#a9a9b8]">
                Mescla os arquivos em 1 única build progressiva por atos (você
                pode continuar editando até o Endgame).
              </p>
            </button>

            <button
              type="button"
              onClick={() => setBatchImportMode("single")}
              className={`rounded-xl border p-3 text-left transition ${
                batchImportMode === "single"
                  ? "border-[#f2bf43] bg-[#f2bf43]/15"
                  : "border-white/10 bg-[#141422] hover:border-white/25"
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Sparkles className="h-4 w-4 text-[#f2bf43]" />
                Builds Únicas Separadas
              </div>
              <p className="mt-1 text-[11px] text-[#a9a9b8]">
                Importa cada arquivo como uma build independente no seu perfil.
              </p>
            </button>
          </div>

          {batchImportMode === "progression" && (
            <div>
              <label
                htmlFor="planner-batch-seq-name"
                className="mb-1 block text-xs font-semibold text-[#e2e2ea]"
              >
                Nome da Sequência <span className="text-rose-400">*</span>
              </label>
              <input
                id="planner-batch-seq-name"
                type="text"
                required
                minLength={2}
                value={batchSequenceName}
                onChange={(e) => {
                  setBatchSequenceName(e.target.value);
                  if (batchImportError) setBatchImportError(null);
                }}
                placeholder="Ex.: Druida Oráculo (Ato 1 ao Endgame)"
                className="w-full rounded-lg border border-white/15 bg-[#12121f] px-3 py-2 text-sm text-white focus:border-[#f2bf43] focus:outline-none"
              />
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="planner-batch-class"
                className="block text-xs font-semibold text-[#e2e2ea]"
              >
                Classe da Build <span className="text-rose-400">*</span>
              </label>
              {batchClassId && (
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  {translateClassNamePt(batchClassId)}
                </span>
              )}
            </div>
            <select
              id="planner-batch-class"
              value={batchClassId}
              onChange={(e) => {
                setBatchClassId(e.target.value);
                if (batchImportError) setBatchImportError(null);
              }}
              className="w-full rounded-lg border border-white/15 bg-[#12121f] px-3 py-2 text-xs text-white focus:border-[#f2bf43] focus:outline-none"
            >
              <option value="">Selecione a classe da build...</option>
              <option value="druid">Druida (Druid)</option>
              <option value="witch">Bruxa (Witch)</option>
              <option value="sorceress">Feiticeira (Sorceress)</option>
              <option value="ranger">Patrulheira (Ranger)</option>
              <option value="huntress">Caçadora (Huntress)</option>
              <option value="mercenary">Mercenário (Mercenary)</option>
              <option value="warrior">Guerreiro (Warrior)</option>
              <option value="monk">Monge (Monge / Monk)</option>
              <option value="duelist">Duelista (Duelist)</option>
              <option value="shadow">Sombra (Shadow)</option>
            </select>
          </div>

          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {batchImportItems.map((item, idx) => (
              <div
                key={`${item.fileName}-${idx}`}
                className={`rounded-lg border p-2.5 text-xs ${
                  item.error
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                    : "border-white/10 bg-[#12121f]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-[11px] text-[#f2bf43]">
                    {item.fileName}
                  </span>
                  <span className="text-[10px] text-[#a9a9b8]">
                    {item.passivesCount} passivas • {item.skillsCount} gemas •{" "}
                    {item.equipmentCount} itens
                  </span>
                </div>
                {item.error ? (
                  <p className="mt-1 text-[11px] text-rose-300">
                    Erro: {item.error}
                  </p>
                ) : batchImportMode === "progression" ? (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[11px] text-[#a9a9b8]">Etapa:</span>
                    <select
                      value={item.assignedStageId}
                      onChange={(e) =>
                        setBatchImportItems((prev) =>
                          prev.map((it, i) =>
                            i === idx
                              ? {
                                  ...it,
                                  assignedStageId: e.target.value as ActStageId,
                                }
                              : it
                          )
                        )
                      }
                      className="flex-1 rounded border border-white/15 bg-[#1b1b2b] px-2 py-1 text-xs text-white focus:border-[#f2bf43] focus:outline-none"
                    >
                      {POE2_ACT_STAGES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.labelPt} ({st.levelRange})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <input
                    type="text"
                    value={item.customName}
                    onChange={(e) =>
                      setBatchImportItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, customName: e.target.value } : it
                        )
                      )
                    }
                    placeholder="Nome desta build..."
                    className="mt-2 w-full rounded border border-white/15 bg-[#1b1b2b] px-2.5 py-1 text-xs text-white focus:border-[#f2bf43] focus:outline-none"
                  />
                )}
              </div>
            ))}
          </div>

          {batchImportError && (
            <p className="text-xs font-medium text-rose-400">
              {batchImportError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeBatchImportDialog}
              disabled={importingFile}
              className="rounded-lg border border-white/15 bg-[#232333] px-4 py-2 text-xs font-semibold text-[#ceced6] transition hover:bg-[#2d2d42] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={importingFile}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2bf43] px-4 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f7cd63] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {importingFile
                ? "Importando..."
                : batchImportMode === "progression"
                  ? "Mesclar em Sequência"
                  : `Importar ${batchImportItems.filter((i) => !i.error).length} Builds`}
            </button>
          </div>
        </form>
      </dialog>

      {/* Modal Global de Importar Arquivo .json ou Colar JSON */}
      <dialog
        ref={jsonImportDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeJsonImportDialog();
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto rounded-2xl border border-sky-400/35 bg-[#1b1b2b] p-4 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-xs sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <FileJson className="h-5 w-5 text-sky-300" />
              Importar Build Completa (Link, PoB2 ou JSON)
            </h3>
            <p className="mt-1 text-xs text-[#a9a9b8]">
              Carrega simultaneamente <strong className="text-white">Árvore Passiva</strong>,{" "}
              <strong className="text-white">Gemas &amp; Habilidades</strong> e{" "}
              <strong className="text-white">Equipamentos &amp; Itens</strong> validados no
              catálogo oficial PoE 2. Aceita links de{" "}
              <code className="text-sky-300">poe.ninja</code>,{" "}
              <code className="text-sky-300">pobb.in</code>,{" "}
              <code className="text-sky-300">maxroll.gg/poe2/pob</code>,{" "}
              <code className="text-sky-300">pob.codes</code>,{" "}
              <code className="text-sky-300">poe2db.tw</code>,{" "}
              <code className="text-sky-300">Pastebin</code>,{" "}
              <code className="text-sky-300">Rentry</code>,{" "}
              <code className="text-sky-300">pob://</code>, código PoB2 ou JSON.
            </p>
          </div>
          <button
            type="button"
            onClick={closeJsonImportDialog}
            className="rounded-lg p-1 text-[#a9a9b8] transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-sky-400/35 bg-[#12121f] px-4 py-3">
          <span className="text-xs text-[#ceced6]">
            Selecionar arquivo(s) <strong className="text-white">.json</strong> do computador:
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-400 hover:text-[#12121f]">
            <Upload className="h-3.5 w-3.5" />
            Escolher arquivo(s) .json
            <input
              type="file"
              multiple
              accept=".json,application/json"
              disabled={importingFile}
              onChange={(e) => {
                closeJsonImportDialog();
                void handleUnifiedImportBuildFile(e);
              }}
              className="hidden"
            />
          </label>
        </div>

        <form onSubmit={handleConfirmPastedJsonImport} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
              Nome da build (opcional — sobrescreve o nome detectado no link/código/JSON)
            </label>
            <input
              type="text"
              value={pastedJsonName}
              onChange={(e) => setPastedJsonName(e.target.value)}
              placeholder="Ex.: Minha Build Infernalista Ato 1"
              className="w-full rounded-lg border border-white/15 bg-[#12121f] px-3 py-2 text-xs text-white placeholder-[#7f7f94] focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
              Cole um link de build, código PoB2 ou JSON aqui
            </label>
            <textarea
              rows={7}
              value={pastedJsonText}
              onChange={(e) => {
                setPastedJsonText(e.target.value);
                if (pastedJsonError) setPastedJsonError(null);
              }}
              placeholder="Ex.: https://poe.ninja/poe2/pob/2cb0e  |  https://pobb.in/...  |  https://maxroll.gg/poe2/pob/...  |  código PoB2  |  JSON .build"
              className="w-full rounded-lg border border-white/15 bg-[#12121f] p-3 font-mono text-[11px] text-[#e2e2ea] placeholder-[#6e6e85] focus:border-sky-400 focus:outline-none"
            />
          </div>

          {pastedJsonError && (
            <p className="rounded-lg border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {pastedJsonError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeJsonImportDialog}
              className="rounded-lg border border-white/15 bg-[#232333] px-4 py-2 text-xs font-semibold text-[#ceced6] transition hover:bg-[#2d2d42] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={importingFile || !pastedJsonText.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 text-xs font-bold text-[#12121f] transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileJson className="h-3.5 w-3.5" />
              {importingFile ? "Validando e importando..." : "Importar Build Completa"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Modal de Confirmação ao Importar Build (.build ou .json) */}
      <dialog
        ref={act1NameDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeAct1NameDialog();
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border border-[#f2bf43]/40 bg-[#1b1b2b] p-4 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-xs sm:p-6"
      >
        {(() => {
          const currentSavedId =
            globalSaveState.savedBuildId ?? initialSavedBuildId;
          const stageLabel =
            POE2_ACT_STAGES.find(
              (s) => s.id === (pendingAct1Import?.stageId ?? activeAct)
            )?.shortLabel ?? "Ato 1";
          const isUpdating =
            Boolean(currentSavedId) &&
            pendingAct1Import?.importAs === "update_current";

          return (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {isUpdating
                      ? `Atualizar Build (${stageLabel})`
                      : pendingAct1Import?.isSequence
                        ? `Nova Sequência (${stageLabel})`
                        : `Build Isolada (${stageLabel})`}
                  </h3>
                  <p className="mt-1 text-xs text-[#a9a9b8]">
                    {isUpdating
                      ? `Os dados importados serão aplicados na build atual sem criar uma build duplicada no perfil.`
                      : pendingAct1Import?.isSequence
                        ? `Defina o nome base da sequência. As próximas etapas (Ato 2, Ato 3, …, Endgame) serão salvas dentro desta mesma build.`
                        : `Será salva como build única isolada (${stageLabel}), sem vincular a uma sequência de atos.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeAct1NameDialog}
                  className="rounded-lg p-1 text-[#a9a9b8] transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmAct1Name} className="mt-4 space-y-3">
                {currentSavedId && pendingAct1Import && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingAct1Import({
                          ...pendingAct1Import,
                          importAs: "update_current",
                        });
                        if (buildName.trim()) setAct1NameInput(buildName.trim());
                      }}
                      className={`rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                        pendingAct1Import.importAs === "update_current"
                          ? "border-[#f2bf43] bg-[#f2bf43]/15 text-[#f2bf43]"
                          : "border-white/10 bg-[#12121f] text-[#a9a9b8] hover:border-white/25"
                      }`}
                    >
                      Atualizar build atual
                      <span className="mt-0.5 block font-normal text-[10px] opacity-80">
                        Mantém na mesma build do perfil
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAct1Import({
                          ...pendingAct1Import,
                          importAs: "new_isolated",
                        })
                      }
                      className={`rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                        pendingAct1Import.importAs === "new_isolated"
                          ? "border-sky-400 bg-sky-500/15 text-sky-300"
                          : "border-white/10 bg-[#12121f] text-[#a9a9b8] hover:border-white/25"
                      }`}
                    >
                      Criar nova isolada
                      <span className="mt-0.5 block font-normal text-[10px] opacity-80">
                        Salva separada ({stageLabel} isolado)
                      </span>
                    </button>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
                    Nome da build
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={act1NameInput}
                    onChange={(e) => {
                      setAct1NameInput(e.target.value);
                      if (act1NameError) setAct1NameError(null);
                    }}
                    placeholder="Ex.: Infernalista Starter Demon Magus"
                    className="w-full rounded-lg border border-white/15 bg-[#12121f] px-3 py-2 text-xs text-white placeholder-[#7f7f94] focus:border-[#f2bf43] focus:outline-none"
                  />
                </div>

                {act1NameError && (
                  <p className="rounded-lg border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                    {act1NameError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={closeAct1NameDialog}
                    className="rounded-lg border border-white/15 bg-[#232333] px-4 py-2 text-xs font-semibold text-[#ceced6] transition hover:bg-[#2d2d42] hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={importingFile || act1NameInput.trim().length < 2}
                    className="rounded-lg bg-[#f2bf43] px-4 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f7cd63] disabled:opacity-50"
                  >
                    {importingFile
                      ? "Importando..."
                      : isUpdating
                        ? "Atualizar Build"
                        : "Confirmar e Importar"}
                  </button>
                </div>
              </form>
            </>
          );
        })()}
      </dialog>

      {/* Diálogo de confirmação quando build única ou sequência já existe no perfil */}
      <dialog
        ref={conflictDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeConflictDialog();
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border border-[#f2bf43]/40 bg-[#1b1b2b] p-4 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-xs sm:p-6"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#f2bf43]" />
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Build já existe no seu perfil
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#ceced6]">
              {pendingConflict?.message}
            </p>
          </div>
        </div>

        {pendingConflict && pendingConflict.conflicts.length > 0 && (
          <ul className="mt-3 space-y-1.5 rounded-xl border border-white/10 bg-[#12121f] p-3 text-xs">
            {pendingConflict.conflicts.map((c) => (
              <li
                key={c.existingId}
                className="flex items-center justify-between gap-2"
              >
                <span className="font-semibold text-white">
                  {c.existingName}
                </span>
                <span className="font-mono text-[10px] text-[#f2bf43]">
                  {c.existingFileName}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={closeConflictDialog}
            disabled={importingFile || globalSaveState.saving}
            className="rounded-lg border border-white/15 bg-[#232333] px-3.5 py-2 text-xs font-semibold text-[#ceced6] transition hover:bg-[#2d2d42] hover:text-white"
          >
            Não, cancelar
          </button>
          <button
            type="button"
            disabled={importingFile || globalSaveState.saving || !pendingConflict}
            onClick={() => {
              if (!pendingConflict) return;
              void pendingConflict.onResolve("keep_both");
            }}
            className="rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
          >
            Salvar como cópia
          </button>
          <button
            type="button"
            disabled={importingFile || globalSaveState.saving || !pendingConflict}
            onClick={() => {
              if (!pendingConflict) return;
              void pendingConflict.onResolve("update");
            }}
            className="rounded-lg bg-[#f2bf43] px-3.5 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f7cd63] disabled:opacity-50"
          >
            {importingFile || globalSaveState.saving
              ? "Atualizando..."
              : "Sim, atualizar build"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
