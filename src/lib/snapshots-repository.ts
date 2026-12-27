import { eq } from "drizzle-orm";
import { db, isDatabaseConfigured } from "@/db";
import { dataSnapshots } from "@/db/schema";

export type SnapshotKey = "economy" | "castles" | "ladder";

export interface StoredSnapshot<T> {
  key: SnapshotKey;
  league: string;
  source: string;
  payload: T;
  updatedAt: string;
}

export interface GggCurrencyMarket {
  league?: string;
  market_id?: string;
  volume_traded?: Record<string, number>;
  lowest_ratio?: Record<string, number>;
}

export interface ParsedCurrencyRate {
  id: string;
  namePt: string;
  nameEn: string;
  exaltedValue: number;
  divineValue: number;
  change24hPct: number;
  volume24h: number;
}

const TRACKED_CURRENCIES: Array<{
  id: string;
  aliases: string[];
  namePt: string;
  nameEn: string;
}> = [
  {
    id: "divine",
    aliases: ["divine", "divine-orb"],
    namePt: "Orbe Divino",
    nameEn: "Divine Orb",
  },
  {
    id: "exalted",
    aliases: ["exalted", "exalted-orb"],
    namePt: "Orbe Exaltado",
    nameEn: "Exalted Orb",
  },
  {
    id: "chaos",
    aliases: ["chaos", "chaos-orb"],
    namePt: "Orbe do Caos",
    nameEn: "Chaos Orb",
  },
  {
    id: "greater-jeweller",
    aliases: ["greater-jewellers-orb", "greater-jeweller"],
    namePt: "Orbe do Joalheiro Maior",
    nameEn: "Greater Jeweller's Orb",
  },
  {
    id: "perfect-jeweller",
    aliases: ["perfect-jewellers-orb", "perfect-jeweller"],
    namePt: "Orbe do Joalheiro Perfeito",
    nameEn: "Perfect Jeweller's Orb",
  },
  {
    id: "mirror",
    aliases: ["mirror", "mirror-of-kalandra"],
    namePt: "Espelho de Kalandra",
    nameEn: "Mirror of Kalandra",
  },
];

function canonicalCurrencyId(raw: string): string | null {
  const clean = raw.trim().toLowerCase();
  for (const c of TRACKED_CURRENCIES) {
    if (c.aliases.includes(clean)) return c.id;
  }
  return null;
}

/**
 * Extrai cotações reais em Exalted e Divine a partir dos pares da API Currency Exchange da GGG.
 * Retorna `null` se não houver pares suficientes para calcular preços reais.
 */
export function parseCurrencyExchangeMarkets(
  markets: GggCurrencyMarket[]
): { league: string; rates: ParsedCurrencyRate[] } | null {
  if (!Array.isArray(markets) || markets.length === 0) return null;

  const league = markets[0]?.league || "Conquerors of Wraeclast (1.0)";
  const exaltedPrices = new Map<string, { price: number; volume: number }>();
  const divinePrices = new Map<string, { price: number; volume: number }>();

  for (const m of markets) {
    if (!m.market_id || !m.lowest_ratio) continue;
    const parts = m.market_id.split("|");
    if (parts.length !== 2) continue;

    const a = canonicalCurrencyId(parts[0]);
    const b = canonicalCurrencyId(parts[1]);
    if (!a || !b) continue;

    const ratioA = Number(m.lowest_ratio[parts[0]] ?? 0);
    const ratioB = Number(m.lowest_ratio[parts[1]] ?? 0);
    if (!(ratioA > 0) || !(ratioB > 0)) continue;

    const volA = Number(m.volume_traded?.[parts[0]] ?? 0);
    const volB = Number(m.volume_traded?.[parts[1]] ?? 0);

    // Preço de `a` em unidades de `b` = ratioB / ratioA
    if (b === "exalted") {
      exaltedPrices.set(a, { price: ratioB / ratioA, volume: Math.round(volA) });
    } else if (a === "exalted") {
      exaltedPrices.set(b, { price: ratioA / ratioB, volume: Math.round(volB) });
    }

    if (b === "divine") {
      divinePrices.set(a, { price: ratioB / ratioA, volume: Math.round(volA) });
    } else if (a === "divine") {
      divinePrices.set(b, { price: ratioA / ratioB, volume: Math.round(volB) });
    }
  }

  const divineInExalted = exaltedPrices.get("divine")?.price;
  if (!divineInExalted || !(divineInExalted > 0)) return null;

  const rates: ParsedCurrencyRate[] = [];
  for (const cur of TRACKED_CURRENCIES) {
    if (cur.id === "exalted") {
      rates.push({
        id: cur.id,
        namePt: cur.namePt,
        nameEn: cur.nameEn,
        exaltedValue: 1,
        divineValue: Number((1 / divineInExalted).toFixed(4)),
        change24hPct: 0,
        volume24h: exaltedPrices.get("divine")?.volume ?? 0,
      });
      continue;
    }
    if (cur.id === "divine") {
      const entry = exaltedPrices.get("divine")!;
      rates.push({
        id: cur.id,
        namePt: cur.namePt,
        nameEn: cur.nameEn,
        exaltedValue: Number(entry.price.toFixed(1)),
        divineValue: 1,
        change24hPct: 0,
        volume24h: entry.volume,
      });
      continue;
    }

    const exEntry = exaltedPrices.get(cur.id);
    const divEntry = divinePrices.get(cur.id);
    if (exEntry) {
      rates.push({
        id: cur.id,
        namePt: cur.namePt,
        nameEn: cur.nameEn,
        exaltedValue: Number(exEntry.price.toFixed(2)),
        divineValue: Number((exEntry.price / divineInExalted).toFixed(4)),
        change24hPct: 0,
        volume24h: exEntry.volume,
      });
    } else if (divEntry) {
      rates.push({
        id: cur.id,
        namePt: cur.namePt,
        nameEn: cur.nameEn,
        exaltedValue: Number((divEntry.price * divineInExalted).toFixed(1)),
        divineValue: Number(divEntry.price.toFixed(2)),
        change24hPct: 0,
        volume24h: divEntry.volume,
      });
    }
  }

  if (rates.length < 2) return null;
  return { league, rates };
}

export async function getSnapshotFromDb<T>(
  key: SnapshotKey
): Promise<StoredSnapshot<T> | null> {
  if (!isDatabaseConfigured || !db) return null;
  try {
    const [row] = await db
      .select()
      .from(dataSnapshots)
      .where(eq(dataSnapshots.key, key))
      .limit(1);
    if (!row) return null;
    return {
      key: row.key as SnapshotKey,
      league: row.league,
      source: row.source,
      payload: row.payload as T,
      updatedAt: row.updatedAt.toISOString(),
    };
  } catch (err) {
    console.error(`[snapshots-repository] erro ao ler snapshot "${key}":`, err);
    return null;
  }
}

export async function upsertSnapshotInDb<T>(
  key: SnapshotKey,
  data: { league: string; source: string; payload: T }
): Promise<boolean> {
  if (!isDatabaseConfigured || !db) return false;
  try {
    await db
      .insert(dataSnapshots)
      .values({
        key,
        league: data.league,
        source: data.source,
        payload: data.payload as unknown as Record<string, unknown>,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: dataSnapshots.key,
        set: {
          league: data.league,
          source: data.source,
          payload: data.payload as unknown as Record<string, unknown>,
          updatedAt: new Date(),
        },
      });
    return true;
  } catch (err) {
    console.error(`[snapshots-repository] erro ao salvar snapshot "${key}":`, err);
    return false;
  }
}
