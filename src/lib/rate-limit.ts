import { NextResponse } from "next/server";

export interface RateLimitConfig {
  /** Prefixo do namespace (ex.: "auth:register", "poe2:import-pob") */
  namespace: string;
  /** Máximo de requisições permitidas dentro da janela */
  limit: number;
  /** Duração da janela em milissegundos */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

interface MemoryEntry {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __poe2RateLimitStore?: Map<string, MemoryEntry>;
};

const memoryStore =
  globalForRateLimit.__poe2RateLimitStore ??
  (globalForRateLimit.__poe2RateLimitStore = new Map<string, MemoryEntry>());

const MAX_MEMORY_ENTRIES = 5000;

function cleanupExpiredMemoryEntries(now: number) {
  if (memoryStore.size <= MAX_MEMORY_ENTRIES) return;
  for (const [key, entry] of memoryStore) {
    if (entry.resetAt <= now) {
      memoryStore.delete(key);
    }
  }
  // Se ainda estiver acima do limite, descarta os mais antigos
  if (memoryStore.size > MAX_MEMORY_ENTRIES) {
    const excess = memoryStore.size - MAX_MEMORY_ENTRIES;
    let removed = 0;
    for (const key of memoryStore.keys()) {
      memoryStore.delete(key);
      removed++;
      if (removed >= excess) break;
    }
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);
  return "unknown";
}

async function checkUpstashRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["PTTL", key],
      ]),
      signal: AbortSignal.timeout(2500),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 1);
    let ttlMs = Number(data?.[1]?.result ?? -1);

    if (count === 1 || ttlMs < 0) {
      await fetch(`${url.replace(/\/$/, "")}/pexpire/${encodeURIComponent(key)}/${windowMs}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(2000),
      }).catch(() => {});
      ttlMs = windowMs;
    }

    const now = Date.now();
    return {
      allowed: count <= limit,
      limit,
      remaining: Math.max(0, limit - count),
      resetAt: now + Math.max(0, ttlMs),
    };
  } catch {
    return null;
  }
}

function checkMemoryRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  cleanupExpiredMemoryEntries(now);

  const existing = memoryStore.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    memoryStore.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - 1),
      resetAt,
    };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= limit,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

/**
 * Aplica rate limiting por IP (usa Upstash Redis REST se configurado,
 * com fallback automático em memória). Retorna uma NextResponse 429
 * se o limite for excedido, ou `null` se permitido.
 */
export async function enforceRateLimit(
  request: Request,
  config: RateLimitConfig
): Promise<NextResponse | null> {
  const ip = getClientIp(request);
  const key = `rl:${config.namespace}:${ip}`;

  const result =
    (await checkUpstashRateLimit(key, config.limit, config.windowMs)) ??
    checkMemoryRateLimit(key, config.limit, config.windowMs);

  if (result.allowed) return null;

  const retryAfterSec = Math.max(
    1,
    Math.ceil((result.resetAt - Date.now()) / 1000)
  );

  return NextResponse.json(
    {
      error: `Muitas requisições em sequência. Aguarde ${retryAfterSec}s e tente novamente.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
      },
    }
  );
}
