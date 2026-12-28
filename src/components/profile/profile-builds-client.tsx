"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Upload,
  Download,
  Trash2,
  ExternalLink,
  Pencil,
  Check,
  X,
  FileCode2,
  AlertCircle,
  CheckCircle2,
  Plus,
  Search,
  Layers,
  Sparkles,
  Globe,
} from "lucide-react";
import {
  translateAscendancyNamePt,
  translateClassNamePt,
} from "@/lib/poe2-tree-i18n";
import {
  analyzeImportedBuildBatch,
  downloadSavedPoe2Build,
  getBuildProgressionSummary,
  parseBuildSkillsList,
  type AnalyzedImportBuildItem,
  type Poe2BuildFileSchema,
  type Poe2BuildMode,
} from "@/lib/poe2-build-export";
import { POE2_ACT_STAGES, type ActStageId } from "@/data/poe2-acts-guide";

export interface SavedBuildItem {
  id: string;
  name: string;
  fileName: string;
  classId: string;
  ascendancyId: string;
  allocatedNodeIds: string[];
  attributeChoices: Record<string, "STR" | "DEX" | "INT">;
  rimBonuses: string[];
  rawBuildJson: unknown;
  source: string;
  updatedAt: string;
}

interface ProfileBuildsClientProps {
  initialBuilds: SavedBuildItem[];
  dbConfigured: boolean;
}

const BASE_CLASSES = [
  { key: "witch", label: "Bruxa (Witch)" },
  { key: "sorceress", label: "Feiticeira (Sorceress)" },
  { key: "ranger", label: "Patrulheira (Ranger)" },
  { key: "huntress", label: "Caçadora (Huntress)" },
  { key: "mercenary", label: "Mercenário (Mercenary)" },
  { key: "warrior", label: "Guerreiro (Warrior)" },
  { key: "monk", label: "Monge (Monk)" },
  { key: "druid", label: "Druida (Druid)" },
  { key: "duelist", label: "Duelista (Duelist)" },
  { key: "shadow", label: "Sombra (Shadow)" },
];

export function ProfileBuildsClient({
  initialBuilds,
  dbConfigured,
}: ProfileBuildsClientProps) {
  const [builds, setBuilds] = useState<SavedBuildItem[]>(initialBuilds);
  const [importName, setImportName] = useState("");
  const [importClassId, setImportClassId] = useState("");
  const [classAutoDetected, setClassAutoDetected] = useState(false);
  const [importText, setImportText] = useState("");
  const [batchItems, setBatchItems] = useState<
    Array<AnalyzedImportBuildItem & { customName: string }>
  >([]);
  const [batchMode, setBatchMode] = useState<Poe2BuildMode>("single");
  const [batchReasonPt, setBatchReasonPt] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "planner" | "imported">("all");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deleteDialogRef = useRef<HTMLDialogElement | null>(null);

  const [publishTarget, setPublishTarget] = useState<SavedBuildItem | null>(null);
  const [publishSummaryPt, setPublishSummaryPt] = useState("");
  const [publishMainSkillPt, setPublishMainSkillPt] = useState("");
  const [publishMainSkillEn, setPublishMainSkillEn] = useState("");
  const [publishBuildType, setPublishBuildType] = useState<
    "starter" | "endgame" | "speed-leveling"
  >("endgame");
  const [publishBudgetTier, setPublishBudgetTier] = useState<
    "ssf-zero" | "barato" | "medio" | "alto"
  >("medio");
  const [publishDifficulty, setPublishDifficulty] = useState<
    "Fácil" | "Moderada" | "Avançada"
  >("Moderada");
  const [publishConfirmAuthorship, setPublishConfirmAuthorship] =
    useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const publishDialogRef = useRef<HTMLDialogElement | null>(null);

  const [pendingConflict, setPendingConflict] = useState<{
    payload: Record<string, unknown>;
    isBatch: boolean;
    mode: Poe2BuildMode;
    conflicts: Array<{
      existingId: string;
      existingName: string;
      existingFileName: string;
      incomingName: string;
    }>;
    message: string;
  } | null>(null);
  const conflictDialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredBuilds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return builds.filter((item) => {
      if (sourceFilter !== "all" && item.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q) ||
        translateClassNamePt(item.classId).toLowerCase().includes(q) ||
        translateAscendancyNamePt(item.ascendancyId).toLowerCase().includes(q)
      );
    });
  }, [builds, searchQuery, sourceFilter]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (fileList.length === 0) return;

    const loaded = await Promise.all(
      fileList.map(async (f) => ({
        fileName: f.name,
        rawText: await f.text(),
      }))
    );

    const analysis = analyzeImportedBuildBatch(loaded);
    setBatchItems(
      analysis.items.map((item) => ({
        ...item,
        customName: item.parsedName,
      }))
    );
    setBatchMode(analysis.detectedMode);
    setBatchReasonPt(analysis.reasonPt);
    setImportName(analysis.suggestedSequenceName);
    if (analysis.suggestedClassId) {
      setImportClassId(analysis.suggestedClassId);
      setClassAutoDetected(true);
    } else {
      setImportClassId("");
      setClassAutoDetected(false);
    }

    if (loaded.length === 1) {
      setImportText(loaded[0].rawText);
    } else {
      setImportText("");
    }
    setFeedback(null);
  };

  const handleImportTextChange = (text: string) => {
    setImportText(text);
    if (text.trim().startsWith("{")) {
      const analysis = analyzeImportedBuildBatch([
        { fileName: importName.trim() || "build.build", rawText: text },
      ]);
      if (analysis.suggestedClassId) {
        setImportClassId(analysis.suggestedClassId);
        setClassAutoDetected(true);
      }
      if (!importName.trim() && analysis.suggestedSequenceName) {
        setImportName(analysis.suggestedSequenceName);
      }
    }
  };

  const handleBatchStageChange = (index: number, stageId: ActStageId) => {
    setBatchItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, assignedStageId: stageId } : item
      )
    );
  };

  const handleBatchItemNameChange = (index: number, name: string) => {
    setBatchItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, customName: name } : item
      )
    );
  };

  const handleRemoveBatchItem = (index: number) => {
    setBatchItems((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length === 0) {
        setBatchReasonPt(null);
      } else {
        const reanalyzed = analyzeImportedBuildBatch(
          next.map((n) => ({ fileName: n.fileName, rawText: n.rawText }))
        );
        setBatchMode(reanalyzed.detectedMode);
        setBatchReasonPt(reanalyzed.reasonPt);
      }
      return next;
    });
  };

  const upsertSavedBuildsInState = (incoming: SavedBuildItem[]) => {
    setBuilds((prev) => {
      const incomingIds = new Set(incoming.map((b) => b.id));
      const remaining = prev.filter((b) => !incomingIds.has(b.id));
      return [...incoming, ...remaining];
    });
  };

  const resetImportForm = () => {
    setBatchItems([]);
    setBatchReasonPt(null);
    setImportName("");
    setImportClassId("");
    setClassAutoDetected(false);
    setImportText("");
    setFeedback(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const closeConflictDialog = () => {
    conflictDialogRef.current?.close();
    setPendingConflict(null);
  };

  const handleCancelConflict = () => {
    closeConflictDialog();
    resetImportForm();
  };

  const executeImportRequest = async (
    payload: Record<string, unknown>,
    opts: { isBatch: boolean; mode: Poe2BuildMode; validCount: number },
    conflictAction?: "update" | "keep_both"
  ) => {
    setImporting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/profile/builds/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          conflictAction ? { ...payload, conflictAction } : payload
        ),
      });
      const data = await res.json();

      if (res.status === 409 && data.conflict) {
        setPendingConflict({
          payload,
          isBatch: opts.isBatch,
          mode: opts.mode,
          conflicts: Array.isArray(data.conflicts) ? data.conflicts : [],
          message:
            data.error ??
            "Esta build já existe no seu perfil. Deseja atualizar?",
        });
        conflictDialogRef.current?.showModal();
        return;
      }

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Não foi possível importar o arquivo .build.",
        });
        return;
      }

      closeConflictDialog();
      const savedList: SavedBuildItem[] = (
        Array.isArray(data.builds) ? data.builds : [data.build]
      )
        .filter(Boolean)
        .map((b: SavedBuildItem) => ({
          ...b,
          updatedAt: b.updatedAt ?? new Date().toISOString(),
        }));

      upsertSavedBuildsInState(savedList);
      setBatchItems([]);
      setBatchReasonPt(null);
      setImportName("");
      setImportClassId("");
      setClassAutoDetected(false);
      setImportText("");

      if (opts.isBatch && opts.mode === "progression") {
        setFeedback({
          type: "success",
          text: data.updatedExisting
            ? `Sequência "${savedList[0]?.name}" atualizada com ${data.stagesCount ?? opts.validCount} etapas!`
            : `Sequência "${savedList[0]?.name}" criada com ${data.stagesCount ?? opts.validCount} etapas mescladas! Você pode continuar editando até o Endgame.`,
        });
      } else if (opts.isBatch) {
        const upd = typeof data.updatedCount === "number" ? data.updatedCount : 0;
        const createdCnt = savedList.length - upd;
        const summaryParts: string[] = [];
        if (upd > 0) summaryParts.push(`${upd} atualizada(s)`);
        if (createdCnt > 0) summaryParts.push(`${createdCnt} criada(s)`);
        setFeedback({
          type: "success",
          text: `Importação concluída: ${summaryParts.join(" e ")} no seu perfil!`,
        });
      } else {
        const created = savedList[0];
        const unmatched = Array.isArray(data.unmatchedIds)
          ? data.unmatchedIds.length
          : 0;
        const equipText =
          typeof data.equipmentCount === "number" && data.equipmentCount > 0
            ? ` e ${data.equipmentCount} equipamentos`
            : "";
        const verb = data.updatedExisting ? "atualizada" : "importada";
        setFeedback({
          type: "success",
          text:
            unmatched > 0
              ? `Build "${created?.name}" ${verb} com ${data.matchedCount} passivas${equipText} (${unmatched} IDs não encontrados no patch atual).`
              : `Build "${created?.name}" ${verb} com sucesso (${data.matchedCount} passivas${equipText})!`,
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Erro de comunicação ao importar a build.",
      });
    } finally {
      setImporting(false);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validBatch = batchItems.filter((item) => !item.error);

    // ── Fluxo multi-arquivos (2+ arquivos) ──
    if (validBatch.length >= 2) {
      if (batchMode === "progression" && importName.trim().length < 2) {
        setFeedback({
          type: "error",
          text: "Informe um nome para a sequência (mínimo de 2 caracteres) antes de importar.",
        });
        return;
      }
      if (
        batchMode === "single" &&
        validBatch.some((it) => it.customName.trim().length < 2)
      ) {
        setFeedback({
          type: "error",
          text: "Preencha um nome válido (mínimo de 2 caracteres) para cada arquivo antes de importar.",
        });
        return;
      }
      const hasMissingClass =
        batchMode === "progression"
          ? !importClassId && !validBatch.some((it) => Boolean(it.detectedClassId))
          : !importClassId && validBatch.some((it) => !it.detectedClassId);
      if (hasMissingClass) {
        setFeedback({
          type: "error",
          text: "Selecione a classe da build antes de importar (não foi possível detectar automaticamente em todos os arquivos).",
        });
        return;
      }

      await executeImportRequest(
        {
          importMode: batchMode,
          sequenceName: importName.trim(),
          classId: importClassId,
          files: validBatch.map((it) => ({
            rawText: it.rawText,
            fileName: it.fileName,
            name: it.customName.trim(),
            stageId: it.assignedStageId,
          })),
        },
        { isBatch: true, mode: batchMode, validCount: validBatch.length }
      );
      return;
    }

    // ── Fluxo arquivo único (selecionado ou JSON colado) ──
    const singleRawText = validBatch[0]?.rawText ?? importText;
    if (!singleRawText.trim()) {
      setFeedback({
        type: "error",
        text: "Selecione um ou mais arquivos .build ou cole o conteúdo JSON abaixo.",
      });
      return;
    }

    const singleName =
      importName.trim() || validBatch[0]?.customName?.trim() || "";
    if (singleName.length < 2) {
      setFeedback({
        type: "error",
        text: "Informe um nome para a build (mínimo de 2 caracteres) antes de importar.",
      });
      return;
    }

    const detectedSingleClass = validBatch[0]?.detectedClassId ?? "";
    if (!importClassId && !detectedSingleClass) {
      setFeedback({
        type: "error",
        text: "Selecione a classe da build antes de importar.",
      });
      return;
    }

    await executeImportRequest(
      {
        name: singleName,
        classId: importClassId,
        rawText: singleRawText,
      },
      { isBatch: false, mode: "single", validCount: 1 }
    );
  };

  const handleDownloadSaved = (item: SavedBuildItem) => {
    downloadSavedPoe2Build({
      name: item.name,
      fileName: item.fileName,
      allocatedNodeIds: item.allocatedNodeIds,
      rawBuildJson:
        item.rawBuildJson && typeof item.rawBuildJson === "object"
          ? (item.rawBuildJson as Poe2BuildFileSchema)
          : null,
    });
  };

  const handleRenameSave = async (id: string) => {
    const clean = editingName.trim();
    if (!clean) return;
    try {
      const res = await fetch(`/api/profile/builds/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Erro ao renomear a build.",
        });
        return;
      }
      setBuilds((prev) =>
        prev.map((b) =>
          b.id === id
            ? { ...b, name: data.build.name, fileName: data.build.fileName }
            : b
        )
      );
      setEditingId(null);
      setFeedback({
        type: "success",
        text: `Build renomeada para "${data.build.name}".`,
      });
    } catch {
      setFeedback({ type: "error", text: "Erro ao renomear a build." });
    }
  };

  const requestDelete = (id: string, name: string) => {
    setPendingDelete({ id, name });
    deleteDialogRef.current?.showModal();
  };

  const openPublishDialog = (item: SavedBuildItem) => {
    const raw =
      item.rawBuildJson && typeof item.rawBuildJson === "object"
        ? (item.rawBuildJson as { skills?: unknown; description?: string })
        : {};
    const skills = parseBuildSkillsList(raw.skills);
    setPublishTarget(item);
    setPublishSummaryPt(
      typeof raw.description === "string" && raw.description.trim().length >= 15
        ? raw.description.trim()
        : `Build autoral de ${translateClassNamePt(item.classId)} (${item.name}) montada no Planejador PoE2 GuiaBuild.`
    );
    setPublishMainSkillPt(skills[0]?.activeNamePt ?? item.name);
    setPublishMainSkillEn(skills[0]?.activeNameEn ?? item.name);
    setPublishBuildType("endgame");
    setPublishBudgetTier("medio");
    setPublishDifficulty("Moderada");
    setPublishConfirmAuthorship(false);
    setPublishError(null);
    publishDialogRef.current?.showModal();
  };

  const closePublishDialog = () => {
    publishDialogRef.current?.close();
    setPublishTarget(null);
    setPublishError(null);
  };

  const handleConfirmPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishTarget) return;

    if (!publishConfirmAuthorship) {
      setPublishError(
        "Confirme que esta build é de sua própria autoria para publicar."
      );
      return;
    }
    if (publishSummaryPt.trim().length < 15) {
      setPublishError(
        "Escreva um resumo com pelo menos 15 caracteres explicando a build."
      );
      return;
    }

    setPublishing(true);
    setPublishError(null);
    try {
      const res = await fetch(
        `/api/profile/builds/${publishTarget.id}/publish`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            confirmAuthorship: true,
            summaryPt: publishSummaryPt.trim(),
            mainSkillPt: publishMainSkillPt.trim(),
            mainSkillEn: publishMainSkillEn.trim(),
            buildType: publishBuildType,
            budgetTier: publishBudgetTier,
            difficulty: publishDifficulty,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setPublishError(data.error ?? "Não foi possível publicar a build.");
        return;
      }

      setBuilds((prev) =>
        prev.map((b) =>
          b.id === publishTarget.id
            ? {
                ...b,
                rawBuildJson: data.rawBuildJson ?? b.rawBuildJson,
                updatedAt: new Date().toISOString(),
              }
            : b
        )
      );

      const publishedName = publishTarget.name;
      closePublishDialog();
      setFeedback({
        type: "success",
        text: data.updatedExisting
          ? `Publicação da build "${publishedName}" atualizada em /builds/${data.slug}!`
          : `Build "${publishedName}" publicada com sucesso na comunidade (/builds/${data.slug})!`,
      });
    } catch {
      setPublishError("Erro de comunicação ao publicar a build.");
    } finally {
      setPublishing(false);
    }
  };

  const closeDeleteDialog = () => {
    deleteDialogRef.current?.close();
    setPendingDelete(null);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/profile/builds/${pendingDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: "Não foi possível excluir a build.",
        });
        return;
      }
      setBuilds((prev) => prev.filter((b) => b.id !== pendingDelete.id));
      setFeedback({
        type: "success",
        text: `Build "${pendingDelete.name}" removida do seu perfil.`,
      });
      closeDeleteDialog();
    } catch {
      setFeedback({ type: "error", text: "Erro ao excluir a build." });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* Coluna Esquerda: Importação de arquivo .build */}
        <section className="h-fit rounded-2xl border border-white/10 bg-[#232333] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Upload className="h-5 w-5 text-[#f2bf43]" />
            <h2 className="font-display text-lg font-bold text-white">
              Importar Build (.build)
            </h2>
          </div>
          <p className="mb-4 text-xs leading-relaxed text-[#a9a9b8]">
            Selecione <strong>um ou vários</strong> arquivos{" "}
            <code className="text-white">.build</code> do Path of Exile 2. O
            sistema detecta automaticamente se pertencem à{" "}
            <strong>mesma sequência (Atos 1–6 → Endgame)</strong> ou se são{" "}
            <strong>builds únicas</strong>.
          </p>

          {!dbConfigured && (
            <div className="mb-4 rounded-xl border border-[#f2bf43]/40 bg-[#1b1b2b] p-3 text-xs text-[#fde68a]">
              Banco de dados não configurado em{" "}
              <code className="text-white">.env.local</code>. Configure{" "}
              <code className="text-white">DATABASE_URL</code> para ativar o
              salvamento persistente no perfil.
            </div>
          )}

          <form onSubmit={handleImportSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="import-file"
                className="mb-1 block text-xs font-semibold text-[#ceced6]"
              >
                Selecionar arquivo(s) .build (aceita múltiplos)
              </label>
              <input
                ref={fileInputRef}
                id="import-file"
                type="file"
                multiple
                accept=".build,.json,application/json"
                onChange={handleFileChange}
                className="w-full cursor-pointer rounded-lg border border-white/15 bg-[#171726] px-3 py-2 text-xs text-[#ceced6] file:mr-3 file:rounded-md file:border-0 file:bg-[#f2bf43] file:px-2.5 file:py-1 file:text-xs file:font-bold file:text-[#12121f]"
              />
            </div>

            {/* Painel de Análise Automática para múltiplos arquivos */}
            {batchItems.length >= 2 && (
              <div className="space-y-2.5 rounded-xl border border-[#f2bf43]/35 bg-[#171726] p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#f2bf43]">
                      Análise de {batchItems.length} arquivos selecionados
                    </p>
                    {batchReasonPt && (
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#ceced6]">
                        {batchReasonPt}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBatchItems([]);
                      setBatchReasonPt(null);
                    }}
                    className="rounded p-1 text-[#a9a9b8] hover:bg-white/10 hover:text-white"
                    title="Limpar arquivos selecionados"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Escolha manual ou confirmação: Mesma Sequência vs Builds Únicas */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBatchMode("progression")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                      batchMode === "progression"
                        ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                        : "border-white/10 bg-[#232333] text-[#ceced6] hover:border-white/25"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Mesma Sequência
                  </button>
                  <button
                    type="button"
                    onClick={() => setBatchMode("single")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                      batchMode === "single"
                        ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                        : "border-white/10 bg-[#232333] text-[#ceced6] hover:border-white/25"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Builds Únicas
                  </button>
                </div>

                {/* Lista dos arquivos detectados */}
                <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                  {batchItems.map((item, idx) => (
                    <div
                      key={`${item.fileName}-${idx}`}
                      className={`rounded-lg border p-2 text-[11px] ${
                        item.error
                          ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                          : "border-white/10 bg-[#1e1e30] text-[#e2e2ea]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="truncate font-mono text-[10px] text-[#f2bf43]">
                          {item.fileName}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveBatchItem(idx)}
                          className="text-[#94a3b8] hover:text-rose-400"
                          title="Remover arquivo"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      {item.error ? (
                        <p className="mt-1 text-[10px] text-rose-300">
                          Erro: {item.error}
                        </p>
                      ) : (
                        <>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[#a9a9b8]">
                            <span>{item.passivesCount} passivas</span>
                            <span>• {item.skillsCount} gemas</span>
                            <span>• {item.equipmentCount} itens</span>
                            {(item.detectedClassId || item.classNameRaw) && (
                              <span className="font-semibold text-emerald-300">
                                •{" "}
                                {item.detectedClassId
                                  ? translateClassNamePt(item.detectedClassId)
                                  : item.classNameRaw}
                              </span>
                            )}
                          </div>
                          {batchMode === "progression" ? (
                            <div className="mt-1.5 flex items-center gap-2">
                              <span className="text-[10px] text-[#a9a9b8]">
                                Etapa:
                              </span>
                              <select
                                value={item.assignedStageId}
                                onChange={(e) =>
                                  handleBatchStageChange(
                                    idx,
                                    e.target.value as ActStageId
                                  )
                                }
                                className="flex-1 rounded border border-white/15 bg-[#12121f] px-2 py-0.5 text-[11px] text-white focus:border-[#f2bf43] focus:outline-none"
                              >
                                {POE2_ACT_STAGES.map((st) => (
                                  <option key={st.id} value={st.id}>
                                    {st.labelPt}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={item.customName}
                              onChange={(e) =>
                                handleBatchItemNameChange(idx, e.target.value)
                              }
                              placeholder="Nome desta build..."
                              className="mt-1.5 w-full rounded border border-white/15 bg-[#12121f] px-2 py-1 text-[11px] text-white focus:border-[#f2bf43] focus:outline-none"
                            />
                          )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(batchItems.length < 2 || batchMode === "progression") && (
              <div>
                <label
                  htmlFor="import-name"
                  className="mb-1 block text-xs font-semibold text-[#ceced6]"
                >
                  {batchItems.length >= 2
                    ? "Nome da Sequência *"
                    : "Nome da Build *"}
                </label>
                <input
                  id="import-name"
                  type="text"
                  value={importName}
                  onChange={(e) => setImportName(e.target.value)}
                  placeholder="Ex.: Druida Oráculo (Ato 1 ao Endgame)"
                  className="w-full rounded-lg border border-white/15 bg-[#171726] px-3 py-2 text-xs text-white placeholder-[#94a3b8] focus:border-[#f2bf43] focus:outline-none"
                />
              </div>
            )}

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="import-class"
                  className="block text-xs font-semibold text-[#ceced6]"
                >
                  Classe da build <span className="text-rose-400">*</span>
                </label>
                {classAutoDetected && importClassId && (
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                    Detectada do arquivo
                  </span>
                )}
              </div>
              <select
                id="import-class"
                value={importClassId}
                onChange={(e) => {
                  setImportClassId(e.target.value);
                  setClassAutoDetected(false);
                }}
                required
                className="w-full rounded-lg border border-white/15 bg-[#171726] px-3 py-2 text-xs text-white focus:border-[#f2bf43] focus:outline-none"
              >
                <option value="">Selecione a classe da build...</option>
                {BASE_CLASSES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {batchItems.length < 2 && (
              <div>
                <label
                  htmlFor="import-json"
                  className="mb-1 block text-xs font-semibold text-[#ceced6]"
                >
                  Ou cole o conteúdo do arquivo .build
                </label>
                <textarea
                  id="import-json"
                  rows={5}
                  value={importText}
                  onChange={(e) => handleImportTextChange(e.target.value)}
                  placeholder='{"name": "Minha Build", "ascendancy": "Blood Mage", "passives": [...]}'
                  className="w-full rounded-lg border border-white/15 bg-[#171726] p-2.5 font-mono text-[11px] text-[#dbeafe] placeholder-[#64748b] focus:border-[#f2bf43] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={importing || !dbConfigured}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f2bf43] px-4 py-2.5 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62] disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {importing
                ? "Importando..."
                : batchItems.length >= 2
                  ? batchMode === "progression"
                    ? `Mesclar ${batchItems.filter((i) => !i.error).length} Arquivos em Sequência`
                    : `Importar ${batchItems.filter((i) => !i.error).length} Builds Únicas`
                  : "Importar para Meu Perfil"}
            </button>
          </form>

          {feedback && (
            <div
              role={feedback.type === "error" ? "alert" : "status"}
              className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-xs ${
                feedback.type === "success"
                  ? "border-[#22c55e]/40 bg-[#14261c] text-[#bbf7d0]"
                  : "border-[#ef4444]/40 bg-[#2a151c] text-[#fecaca]"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#f87171]" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </section>

        {/* Coluna Direita: Minhas Builds Salvas */}
        <section className="rounded-2xl border border-white/10 bg-[#232333] p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Minhas Builds Salvas ({builds.length})
              </h2>
              <p className="text-xs text-[#a9a9b8]">
                Builds criadas no Planejador ou importadas via arquivo .build.
              </p>
            </div>
            <Link
              href="/build-planner"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-3 py-2 text-xs font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
            >
              <Plus className="h-4 w-4" />
              Nova Build no Planejador
            </Link>
          </div>

          {builds.length > 0 && (
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative w-full min-w-0 flex-1 sm:min-w-[200px]">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#94a3b8]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar por nome, classe ou arquivo..."
                  aria-label="Filtrar builds salvas"
                  className="w-full rounded-lg border border-white/10 bg-[#171726] py-2 pr-3 pl-8 text-xs text-white placeholder-[#64748b] focus:border-[#f2bf43] focus:outline-none sm:py-1.5"
                />
              </div>
              <div className="flex rounded-lg border border-white/10 bg-[#171726] p-0.5 text-[11px]">
                {(
                  [
                    { key: "all", label: "Todas" },
                    { key: "planner", label: "Planejador" },
                    { key: "imported", label: "Importadas" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSourceFilter(opt.key)}
                    className={`rounded-md px-2.5 py-1 font-semibold transition ${
                      sourceFilter === opt.key
                        ? "bg-[#f2bf43] text-[#12121f]"
                        : "text-[#a9a9b8] hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {builds.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 bg-[#1b1b2b] p-8 text-center">
              <FileCode2 className="mx-auto mb-2 h-8 w-8 text-[#64748b]" />
              <p className="text-sm font-semibold text-white">
                Nenhuma build salva no seu perfil ainda
              </p>
              <p className="mt-1 text-xs text-[#a9a9b8]">
                Crie sua árvore no{" "}
                <Link href="/build-planner" className="text-[#f2bf43] underline">
                  Planejador de Builds
                </Link>{" "}
                ou importe um arquivo <code className="text-white">.build</code>{" "}
                ao lado.
              </p>
            </div>
          ) : filteredBuilds.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 bg-[#1b1b2b] p-6 text-center text-xs text-[#a9a9b8]">
              Nenhuma build encontrada com esse filtro.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBuilds.map((item) => {
                const isEditing = editingId === item.id;
                const progression = getBuildProgressionSummary(item.rawBuildJson);
                const isProgression = progression.mode === "progression";
                const isInProgress =
                  isProgression && progression.status === "in_progress";
                const lastStageLabel =
                  POE2_ACT_STAGES.find((s) => s.id === progression.activeAct)
                    ?.shortLabel ?? "Ato 1";
                const isOwnBuild = item.source === "planner";
                const publishedSlug =
                  item.rawBuildJson &&
                  typeof item.rawBuildJson === "object" &&
                  typeof (item.rawBuildJson as { publishedSlug?: unknown })
                    .publishedSlug === "string"
                    ? (item.rawBuildJson as { publishedSlug: string })
                        .publishedSlug
                    : null;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-white/10 bg-[#1b1b2b] p-3.5 transition hover:border-[#f2bf43]/40 sm:p-4"
                  >
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="w-full min-w-0 lg:flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              className="w-full max-w-xs rounded-md border border-[#f2bf43]/60 bg-[#12121f] px-2.5 py-1 text-sm text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleRenameSave(item.id)}
                              className="rounded-md bg-[#22c55e] p-1.5 text-[#08120c]"
                              title="Salvar novo nome"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-md bg-white/10 p-1.5 text-white"
                              title="Cancelar"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="break-words font-display text-base font-bold text-white">
                              {item.name}
                            </h3>
                            {isProgression ? (
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                  isInProgress
                                    ? "border-[#f2bf43]/40 bg-[#f2bf43]/15 text-[#f2bf43]"
                                    : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                }`}
                              >
                                {isInProgress
                                  ? `Sequência • ${progression.filledStagesCount}/${progression.totalStages} etapas (Em andamento — ${lastStageLabel})`
                                  : `Sequência • Endgame concluído (${progression.filledStagesCount}/${progression.totalStages})`}
                              </span>
                            ) : (
                              <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-[#ceced6]">
                                Build Única
                              </span>
                            )}
                          </div>
                        )}

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] text-[#a9a9b8]">
                          <span className="max-w-full break-all rounded bg-white/5 px-2 py-0.5 font-mono text-[#f2bf43]">
                            {item.fileName}
                          </span>
                          <span>
                            Classe:{" "}
                            <strong className="text-white">
                              {translateClassNamePt(item.classId)}
                            </strong>
                          </span>
                          {item.ascendancyId && (
                            <span>
                              • Ascendência:{" "}
                              <strong className="text-[#fda4af]">
                                {translateAscendancyNamePt(item.ascendancyId)}
                              </strong>
                            </span>
                          )}
                          <span>
                            •{" "}
                            <strong className="text-white">
                              {item.allocatedNodeIds.length}
                            </strong>{" "}
                            passivas
                          </span>
                          <span className="rounded border border-white/10 px-1.5 py-0.5 text-[10px]">
                            {item.source === "imported"
                              ? "Importada (.build)"
                              : "Própria Autoria (Planejador)"}
                          </span>
                          {publishedSlug && (
                            <Link
                              href={`/builds/${publishedSlug}`}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                            >
                              <Globe className="h-3 w-3" />
                              Publicada • Ver Guia
                            </Link>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {isOwnBuild && (
                          <button
                            type="button"
                            onClick={() => openPublishDialog(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-[#08120c]"
                            title={
                              publishedSlug
                                ? "Atualizar guia publicado desta build"
                                : "Publicar build autoral na página de Builds da comunidade"
                            }
                          >
                            <Globe className="h-3.5 w-3.5" />
                            {publishedSlug
                              ? "Atualizar Publicação"
                              : "Publicar Build"}
                          </button>
                        )}
                        <Link
                          href={`/build-planner?saved=${item.id}`}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                            isInProgress
                              ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f] hover:bg-[#f7cd63]"
                              : "border-[#38bdf8]/40 bg-[#38bdf8]/15 text-[#7dd3fc] hover:bg-[#38bdf8] hover:text-[#090d16]"
                          }`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {isInProgress
                            ? "Continuar até Endgame"
                            : "Abrir no Planejador"}
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDownloadSaved(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-2.5 py-1.5 text-xs font-semibold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
                          title={
                            isProgression
                              ? "Baixar .zip com 1 arquivo .build completo por ato (Árvore, Gemas e Equipamentos)"
                              : "Baixar arquivo .build"
                          }
                        >
                          <Download className="h-3.5 w-3.5" />
                          {isProgression ? ".zip (Atos)" : ".build"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditingName(item.name);
                          }}
                          className="rounded-lg border border-white/10 bg-[#232333] p-1.5 text-[#ceced6] hover:text-white"
                          title="Renomear build"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDelete(item.id, item.name)}
                          className="rounded-lg border border-white/10 bg-[#232333] p-1.5 text-[#fca5a5] hover:border-[#ef4444]/60 hover:bg-[#2a151c]"
                          title="Excluir build"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Diálogo nativo de confirmação antes de excluir */}
      <dialog
        ref={deleteDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeDeleteDialog();
        }}
        className="m-auto w-full max-w-sm rounded-2xl border border-white/15 bg-[#232333] p-6 text-white shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-xs"
      >
        <h3 className="font-display text-lg font-bold text-white">
          Excluir build salva?
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-[#ceced6]">
          Tem certeza que deseja remover{" "}
          <strong className="text-white">
            &ldquo;{pendingDelete?.name}&rdquo;
          </strong>{" "}
          do seu perfil? Esta ação não pode ser desfeita.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={closeDeleteDialog}
            disabled={deleting}
            className="rounded-lg border border-white/15 bg-[#1b1b2b] px-3.5 py-2 text-xs font-semibold text-[#ceced6] transition hover:bg-[#2b2b3d] hover:text-white"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={deleting}
            className="rounded-lg bg-[#ef4444] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#dc2626] disabled:opacity-50"
          >
            {deleting ? "Excluindo..." : "Sim, excluir"}
          </button>
        </div>
      </dialog>

      {/* Diálogo de confirmação quando arquivo único ou sequência já existe no perfil */}
      <dialog
        ref={conflictDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          handleCancelConflict();
        }}
        className="m-auto w-full max-w-md rounded-2xl border border-[#f2bf43]/40 bg-[#1b1b2b] p-6 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-xs"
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
            onClick={handleCancelConflict}
            disabled={importing}
            className="rounded-lg border border-white/15 bg-[#232333] px-3.5 py-2 text-xs font-semibold text-[#ceced6] transition hover:bg-[#2d2d42] hover:text-white"
          >
            Não, cancelar
          </button>
          <button
            type="button"
            disabled={importing || !pendingConflict}
            onClick={() => {
              if (!pendingConflict) return;
              void executeImportRequest(
                pendingConflict.payload,
                {
                  isBatch: pendingConflict.isBatch,
                  mode: pendingConflict.mode,
                  validCount: pendingConflict.conflicts.length || 1,
                },
                "keep_both"
              );
            }}
            className="rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
          >
            Salvar como cópia
          </button>
          <button
            type="button"
            disabled={importing || !pendingConflict}
            onClick={() => {
              if (!pendingConflict) return;
              void executeImportRequest(
                pendingConflict.payload,
                {
                  isBatch: pendingConflict.isBatch,
                  mode: pendingConflict.mode,
                  validCount: pendingConflict.conflicts.length || 1,
                },
                "update"
              );
            }}
            className="rounded-lg bg-[#f2bf43] px-3.5 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f7cd63] disabled:opacity-50"
          >
            {importing ? "Atualizando..." : "Sim, atualizar build"}
          </button>
        </div>
      </dialog>

      {/* Diálogo para Publicar Build de Própria Autoria na Comunidade */}
      <dialog
        ref={publishDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closePublishDialog();
        }}
        className="m-auto w-full max-w-lg rounded-2xl border border-emerald-500/35 bg-[#1b1b2b] p-6 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-xs"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Globe className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Publicar Build na Comunidade
              </h3>
              <p className="mt-0.5 text-xs text-[#a9a9b8]">
                {publishTarget?.name} •{" "}
                {publishTarget ? translateClassNamePt(publishTarget.classId) : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closePublishDialog}
            className="rounded-lg p-1 text-[#a9a9b8] transition hover:bg-white/10 hover:text-white"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirmPublish} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="publish-summary"
              className="mb-1 block text-xs font-semibold text-[#e2e2ea]"
            >
              Resumo da Build (PT-BR) <span className="text-rose-400">*</span>
            </label>
            <textarea
              id="publish-summary"
              rows={3}
              required
              minLength={15}
              value={publishSummaryPt}
              onChange={(e) => setPublishSummaryPt(e.target.value)}
              placeholder="Explique o estilo de jogo, pontos fortes e para qual conteúdo ela brilha..."
              className="w-full rounded-lg border border-white/15 bg-[#12121f] p-2.5 text-xs text-white placeholder-[#64748b] focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="publish-skill-pt"
                className="mb-1 block text-xs font-semibold text-[#e2e2ea]"
              >
                Habilidade Principal (PT-BR)
              </label>
              <input
                id="publish-skill-pt"
                type="text"
                value={publishMainSkillPt}
                onChange={(e) => setPublishMainSkillPt(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#12121f] px-3 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="publish-skill-en"
                className="mb-1 block text-xs font-semibold text-[#e2e2ea]"
              >
                Habilidade Principal (EN)
              </label>
              <input
                id="publish-skill-en"
                type="text"
                value={publishMainSkillEn}
                onChange={(e) => setPublishMainSkillEn(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#12121f] px-3 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="publish-type"
                className="mb-1 block text-xs font-semibold text-[#e2e2ea]"
              >
                Tipo
              </label>
              <select
                id="publish-type"
                value={publishBuildType}
                onChange={(e) =>
                  setPublishBuildType(
                    e.target.value as "starter" | "endgame" | "speed-leveling"
                  )
                }
                className="w-full rounded-lg border border-white/15 bg-[#12121f] px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
              >
                <option value="starter">League Starter</option>
                <option value="endgame">Endgame</option>
                <option value="speed-leveling">Leveling Rápido</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="publish-budget"
                className="mb-1 block text-xs font-semibold text-[#e2e2ea]"
              >
                Orçamento
              </label>
              <select
                id="publish-budget"
                value={publishBudgetTier}
                onChange={(e) =>
                  setPublishBudgetTier(
                    e.target.value as "ssf-zero" | "barato" | "medio" | "alto"
                  )
                }
                className="w-full rounded-lg border border-white/15 bg-[#12121f] px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
              >
                <option value="ssf-zero">SSF / Zero</option>
                <option value="barato">Barato</option>
                <option value="medio">Médio</option>
                <option value="alto">Alto</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="publish-difficulty"
                className="mb-1 block text-xs font-semibold text-[#e2e2ea]"
              >
                Dificuldade
              </label>
              <select
                id="publish-difficulty"
                value={publishDifficulty}
                onChange={(e) =>
                  setPublishDifficulty(
                    e.target.value as "Fácil" | "Moderada" | "Avançada"
                  )
                }
                className="w-full rounded-lg border border-white/15 bg-[#12121f] px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
              >
                <option value="Fácil">Fácil</option>
                <option value="Moderada">Moderada</option>
                <option value="Avançada">Avançada</option>
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-white/10 bg-[#12121f] p-3 text-xs text-[#ceced6]">
            <input
              type="checkbox"
              checked={publishConfirmAuthorship}
              onChange={(e) => {
                setPublishConfirmAuthorship(e.target.checked);
                if (publishError) setPublishError(null);
              }}
              className="mt-0.5 h-4 w-4 accent-emerald-500"
            />
            <span>
              Confirmo que esta build é de{" "}
              <strong className="text-white">minha própria autoria</strong> e
              autorizo sua exibição pública na seção de Builds da comunidade.
            </span>
          </label>

          {publishError && (
            <p className="text-xs font-medium text-rose-400">{publishError}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closePublishDialog}
              disabled={publishing}
              className="rounded-lg border border-white/15 bg-[#232333] px-4 py-2 text-xs font-semibold text-[#ceced6] transition hover:bg-[#2d2d42] hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={
                publishing ||
                !publishConfirmAuthorship ||
                publishSummaryPt.trim().length < 15
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-[#08120c] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Globe className="h-3.5 w-3.5" />
              {publishing ? "Publicando..." : "Publicar na Comunidade"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
