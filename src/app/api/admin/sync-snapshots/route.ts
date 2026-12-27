import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import {
  fetchPoe2CurrencyExchange,
  fetchPoe2EndgameCastles,
} from "@/lib/poe2-api";
import { enforceRateLimit } from "@/lib/rate-limit";

function isAuthorizedCron(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) return false;
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${cronSecret}`;
}

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, {
    namespace: "admin:sync-snapshots",
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });
  if (limited) return limited;

  if (!isAuthorizedCron(request)) {
    const gate = await requireAdminSession();
    if (!gate.ok) {
      return NextResponse.json({ error: gate.error }, { status: gate.status });
    }
  }

  try {
    const [economy, castles] = await Promise.all([
      fetchPoe2CurrencyExchange(),
      fetchPoe2EndgameCastles(),
    ]);

    return NextResponse.json(
      {
        synced: true,
        economy: {
          source: economy.source,
          league: economy.league,
          ratesCount: economy.rates.length,
          updatedAt: economy.updatedAt,
        },
        castles: {
          source: castles.source,
          league: castles.league,
          totalCastles: castles.totalCastles,
          updatedAt: castles.updatedAt,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[admin:sync-snapshots] erro:", err);
    return NextResponse.json(
      { error: "Erro ao sincronizar snapshots." },
      { status: 500 }
    );
  }
}
