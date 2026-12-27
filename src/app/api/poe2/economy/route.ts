import { NextResponse } from "next/server";
import { fetchPoe2CurrencyExchange } from "@/lib/poe2-api";

export async function GET() {
  const snapshot = await fetchPoe2CurrencyExchange();
  return NextResponse.json(snapshot, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
