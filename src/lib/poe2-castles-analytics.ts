import type { EndgameCastleNode } from "@/lib/poe2-api";

export interface CastlePowerForecast {
  enemyNeighborsCount: number;
  enemyNeighborCommanders: number;
  decayPerHourPct: number; // ex: -3.0
  selfRegenPerHourPct: number; // +0.5
  commanderBonusPerHourPct: number;
  netPerHourPct: number;
  hoursToZero: number | null; // null quando estável ou subindo
  hoursToFull: number | null;
}

export interface FactionWarSummary {
  faction: string;
  castlesCount: number;
  uniqueOwners: number;
  rarityBonusPct: number;
  totalCommanders: number;
  capturedLast24h: number;
  avgStrengthPct: number;
  frontlineCount: number;
}

export interface ConquerorEntry {
  account: string;
  castlesCount: number;
  faction: string;
  topCastle: EndgameCastleNode;
}

export function getTimeHeldMs(capturedIso?: string, nowMs = Date.now()): number {
  if (!capturedIso) return 0;
  const t = new Date(capturedIso).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, nowMs - t);
}

export function formatDurationPt(ms: number): string {
  if (ms <= 0) return "agora";
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

/**
 * Fórmula real de Poder de Castelo (Conquerors of Wraeclast 1.0):
 * - Perde 1% / hora por cada castelo vizinho de facção inimiga
 * - Ganha +0.5% / hora sozinho
 * - Ganha +0.05% / hora por comandante excedente em relação aos vizinhos inimigos
 */
export function computeCastlePowerForecast(
  castle: EndgameCastleNode,
  castleByIndex: Map<number, EndgameCastleNode>
): CastlePowerForecast {
  let enemyNeighborsCount = 0;
  let enemyNeighborCommanders = 0;

  for (const adjIdx of castle.adjacent_castle_indices ?? []) {
    const neighbor = castleByIndex.get(adjIdx);
    if (neighbor && neighbor.faction !== castle.faction) {
      enemyNeighborsCount += 1;
      enemyNeighborCommanders += neighbor.commanders;
    }
  }

  const decayPerHourPct = -enemyNeighborsCount * 1.0;
  const selfRegenPerHourPct = 0.5;
  const commanderDelta = Math.max(0, castle.commanders - enemyNeighborCommanders);
  const commanderBonusPerHourPct =
    enemyNeighborsCount > 0 ? +(commanderDelta * 0.05).toFixed(2) : 0;

  const netPerHourPct = +(
    decayPerHourPct +
    selfRegenPerHourPct +
    commanderBonusPerHourPct
  ).toFixed(2);

  const currentPct = castle.relative_strength * 100;
  const hoursToZero =
    netPerHourPct < 0 && currentPct > 0
      ? Math.max(1, Math.round(currentPct / Math.abs(netPerHourPct)))
      : null;
  const hoursToFull =
    netPerHourPct > 0 && currentPct < 100
      ? Math.max(1, Math.round((100 - currentPct) / netPerHourPct))
      : null;

  return {
    enemyNeighborsCount,
    enemyNeighborCommanders,
    decayPerHourPct,
    selfRegenPerHourPct,
    commanderBonusPerHourPct,
    netPerHourPct,
    hoursToZero,
    hoursToFull,
  };
}

export function computeFactionWarSummaries(
  castles: EndgameCastleNode[],
  frontlineSet: Set<number>,
  nowMs = Date.now()
): FactionWarSummary[] {
  const byFaction = new Map<
    string,
    {
      count: number;
      owners: Set<string>;
      commanders: number;
      captured24h: number;
      strengthSum: number;
      frontline: number;
    }
  >();

  const dayMs = 24 * 60 * 60 * 1000;

  for (const c of castles) {
    let entry = byFaction.get(c.faction);
    if (!entry) {
      entry = {
        count: 0,
        owners: new Set(),
        commanders: 0,
        captured24h: 0,
        strengthSum: 0,
        frontline: 0,
      };
      byFaction.set(c.faction, entry);
    }
    entry.count += 1;
    if (c.account) entry.owners.add(c.account);
    entry.commanders += c.commanders;
    entry.strengthSum += c.relative_strength;
    if (frontlineSet.has(c.index)) entry.frontline += 1;
    if (getTimeHeldMs(c.captured, nowMs) <= dayMs) {
      entry.captured24h += 1;
    }
  }

  return Array.from(byFaction.entries())
    .map(([faction, e]) => ({
      faction,
      castlesCount: e.count,
      uniqueOwners: e.owners.size,
      rarityBonusPct: e.count, // +1% Map Item Rarity por castelo mantido pela facção
      totalCommanders: e.commanders,
      capturedLast24h: e.captured24h,
      avgStrengthPct: e.count ? Math.round((e.strengthSum / e.count) * 100) : 0,
      frontlineCount: e.frontline,
    }))
    .sort((a, b) => b.castlesCount - a.castlesCount);
}

export function computeTopConquerors(
  castles: EndgameCastleNode[]
): ConquerorEntry[] {
  const byAccount = new Map<
    string,
    { count: number; faction: string; topCastle: EndgameCastleNode }
  >();

  for (const c of castles) {
    if (!c.account) continue;
    const prev = byAccount.get(c.account);
    if (!prev) {
      byAccount.set(c.account, { count: 1, faction: c.faction, topCastle: c });
    } else {
      prev.count += 1;
      if (c.commanders > prev.topCastle.commanders) {
        prev.topCastle = c;
      }
    }
  }

  return Array.from(byAccount.entries())
    .map(([account, data]) => ({
      account,
      castlesCount: data.count,
      faction: data.faction,
      topCastle: data.topCastle,
    }))
    .sort(
      (a, b) =>
        b.castlesCount - a.castlesCount ||
        b.topCastle.commanders - a.topCastle.commanders
    );
}
