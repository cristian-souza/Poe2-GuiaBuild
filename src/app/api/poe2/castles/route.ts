import { NextResponse } from "next/server";
import { fetchPoe2EndgameCastles } from "@/lib/poe2-api";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const league = (searchParams.get("league") ?? "Conquerors of Wraeclast")
    .trim()
    .slice(0, 100);
  const snapshot = await fetchPoe2EndgameCastles(league);

  return NextResponse.json(snapshot, {
    headers: {
      "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
    },
  });
}
