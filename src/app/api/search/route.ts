import { NextResponse } from "next/server";
import { searchGlobalEntities } from "@/lib/builds-repository";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 100);
  const results = await searchGlobalEntities(q);

  return NextResponse.json({
    builds: results.builds.map((b) => ({
      slug: b.slug,
      titlePt: b.titlePt,
      mainSkillPt: b.mainSkillPt,
      mainSkillEn: b.mainSkillEn,
      tierRank: b.tierRank,
      patchCode: b.patchCode,
      authorName: b.authorName,
    })),
    entities: results.entities.map((e) => ({
      id: e.id,
      type: e.type,
      namePt: e.namePt,
      nameEn: e.nameEn,
      rarity: e.rarity,
      slot: e.slot,
    })),
  });
}
