import { NextResponse } from "next/server";
import {
  importFullBuildFromPobOrUrl,
  importGearSlotsFromPoeNinjaOrPob,
} from "@/lib/poe2-pob-importer";
import {
  enrichGearSlotsWithCatalog,
  resolveImportedBuildFile,
} from "@/lib/profile-builds-server";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, {
    namespace: "poe2:import-pob",
    limit: 20,
    windowMs: 5 * 60 * 1000,
  });
  if (limited) return limited;

  let body: {
    input?: string;
    mode?: "gear" | "full";
    name?: string;
    classId?: string;
  };
  try {
    body = (await request.json()) as {
      input?: string;
      mode?: "gear" | "full";
      name?: string;
      classId?: string;
    };
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const input = typeof body.input === "string" ? body.input.trim() : "";
  if (input.length < 5) {
    return NextResponse.json(
      {
        error:
          "Cole um link suportado (poe.ninja, pobb.in, maxroll.gg/poe2/pob, pob.codes, poe2db.tw, Pastebin, Rentry, GitHub Raw), código PoB2 ou JSON .build.",
      },
      { status: 400 }
    );
  }
  if (input.length > 2 * 1024 * 1024) {
    return NextResponse.json(
      { error: "O código ou conteúdo informado excede o limite de 2 MB." },
      { status: 413 }
    );
  }

  const mode = body.mode === "full" ? "full" : "gear";

  try {
    if (mode === "full") {
      const customName =
        typeof body.name === "string" && body.name.trim()
          ? body.name.trim().slice(0, 120)
          : undefined;
      const fallbackClassId =
        typeof body.classId === "string" && body.classId.trim()
          ? body.classId.trim().toLowerCase()
          : "";

      const full = await importFullBuildFromPobOrUrl(input, customName);
      const resolved = await resolveImportedBuildFile(
        JSON.stringify(full.buildJson),
        customName || full.buildJson.name,
        fallbackClassId
      );

      return NextResponse.json({
        mode: "full",
        sourceLabel: full.sourceLabel,
        sourceUrl: full.sourceUrl,
        activeSetTitle: full.activeSetTitle,
        level: full.level,
        resolved: {
          name: resolved.name,
          fileName: resolved.fileName,
          classId: resolved.classId,
          ascendancyId: resolved.ascendancyId,
          allocatedNodeIds: resolved.allocatedNodeIds,
          attributeChoices: resolved.attributeChoices,
          rawBuildJson: resolved.rawBuildJson,
        },
        matchedCount: resolved.allocatedNodeIds.length,
        unmatchedIds: resolved.unmatchedIds,
        equipmentCount: resolved.equipmentCount,
        matchedItemsCount: resolved.matchedItemsCount,
        unmatchedItems: resolved.unmatchedItems,
        skillsCount: resolved.skillsCount,
        matchedSkillsCount: resolved.matchedSkillsCount,
        unmatchedSkills: resolved.unmatchedSkills,
        actsCount: resolved.actsCount,
      });
    }

    const result = await importGearSlotsFromPoeNinjaOrPob(input);
    if (result.gearSlots.length === 0) {
      return NextResponse.json(
        {
          error: `Nenhum equipamento equipado foi encontrado em ${result.sourceLabel}.`,
        },
        { status: 422 }
      );
    }
    const validation = enrichGearSlotsWithCatalog(result.gearSlots);
    return NextResponse.json({
      ...result,
      gearSlots: validation.enriched,
      matchedItemsCount: validation.matchedItemsCount,
      unmatchedItems: validation.unmatchedItems,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Não foi possível importar os dados do link ou código informado.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
