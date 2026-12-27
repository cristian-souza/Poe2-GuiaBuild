import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { getAdminOverviewData } from "@/lib/admin-queries";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const limited = await enforceRateLimit(request, {
    namespace: "admin:overview",
    limit: 60,
    windowMs: 5 * 60 * 1000,
  });
  if (limited) return limited;

  const gate = await requireAdminSession();
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  try {
    const data = await getAdminOverviewData();
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    console.error("[admin:overview] erro ao carregar dashboard:", err);
    return NextResponse.json(
      { error: "Não foi possível carregar os dados administrativos." },
      { status: 500 }
    );
  }
}
