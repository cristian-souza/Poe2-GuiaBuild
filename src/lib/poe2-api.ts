/**
 * Cliente Oficial da API Path of Exile 2 (Grinding Gear Games)
 * Documentação: https://www.pathofexile.com/developer/docs
 *
 * Recursos suportados para realm=poe2:
 * - OAuth 2.1 (Authorization Code + PKCE)
 * - Account Profile (/profile)
 * - Account Leagues (/account/leagues/poe2)
 * - Account Characters (/character/poe2 e /character/poe2/<name>)
 * - Currency Exchange (https://web.poecdn.com/api/currency-exchange/poe2)
 */

import {
  getSnapshotFromDb,
  parseCurrencyExchangeMarkets,
  upsertSnapshotInDb,
  type GggCurrencyMarket,
} from "@/lib/snapshots-repository";

const POE_API_BASE = "https://api.pathofexile.com";
const POE_OAUTH_BASE = "https://www.pathofexile.com/oauth";
const POE_CURRENCY_EXCHANGE_URL =
  "https://web.poecdn.com/api/currency-exchange/poe2";

export interface PoeRateLimitInfo {
  policy?: string;
  rules?: string;
  accountState?: string;
  ipState?: string;
}

export interface Poe2Profile {
  uuid: string;
  name: string;
  realm?: string;
  locale?: string;
}

export interface Poe2CharacterSummary {
  id: string;
  name: string;
  class: string;
  realm?: string;
  league?: string;
  level: number;
  experience?: number;
}

export interface Poe2CurrencyRate {
  id: string;
  namePt: string;
  nameEn: string;
  exaltedValue: number;
  divineValue: number;
  change24hPct: number;
  volume24h: number;
}

export interface Poe2EconomySnapshot {
  source: "ggg-live" | "reference-fallback";
  league: string;
  updatedAt: string;
  rates: Poe2CurrencyRate[];
}

export function isPoeOAuthConfigured(): boolean {
  return Boolean(
    process.env.POE_OAUTH_CLIENT_ID && process.env.POE_OAUTH_CLIENT_SECRET
  );
}

export function buildGggUserAgent(): string {
  const clientId = process.env.POE_OAUTH_CLIENT_ID || "poe2-guiabuild";
  const version = process.env.POE_APP_VERSION || "1.0.0";
  const contact =
    process.env.POE_OAUTH_CONTACT_EMAIL || "contato@poe2guiabuild.com.br";
  return `OAuth ${clientId}/${version} (contact: ${contact})`;
}

export function parseRateLimitHeaders(headers: Headers): PoeRateLimitInfo {
  return {
    policy: headers.get("x-rate-limit-policy") ?? undefined,
    rules: headers.get("x-rate-limit-rules") ?? undefined,
    accountState: headers.get("x-rate-limit-account-state") ?? undefined,
    ipState: headers.get("x-rate-limit-ip-state") ?? undefined,
  };
}

export function buildPoeAuthorizeUrl(params: {
  state: string;
  codeChallenge: string;
  scopes?: string[];
}): string {
  const clientId = process.env.POE_OAUTH_CLIENT_ID ?? "";
  const redirectUri =
    process.env.POE_OAUTH_REDIRECT_URI ??
    "http://localhost:3000/api/poe2/oauth/callback";
  const scope = (
    params.scopes ?? [
      "account:profile",
      "account:leagues",
      "account:characters",
    ]
  ).join(" ");

  const url = new URL(`${POE_OAUTH_BASE}/authorize`);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scope);
  url.searchParams.set("state", params.state);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

export async function exchangePoeCodeForToken(params: {
  code: string;
  codeVerifier: string;
}) {
  const clientId = process.env.POE_OAUTH_CLIENT_ID ?? "";
  const clientSecret = process.env.POE_OAUTH_CLIENT_SECRET ?? "";
  const redirectUri =
    process.env.POE_OAUTH_REDIRECT_URI ??
    "http://localhost:3000/api/poe2/oauth/callback";

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "authorization_code",
    code: params.code,
    redirect_uri: redirectUri,
    code_verifier: params.codeVerifier,
  });

  const res = await fetch(`${POE_OAUTH_BASE}/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": buildGggUserAgent(),
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GGG OAuth token error (${res.status}): ${errText}`);
  }

  return (await res.json()) as {
    access_token: string;
    expires_in: number;
    token_type: string;
    scope: string;
    refresh_token?: string;
  };
}

async function gggAuthenticatedGet<T>(
  endpointPath: string,
  accessToken: string
): Promise<{ data: T; rateLimit: PoeRateLimitInfo }> {
  const res = await fetch(`${POE_API_BASE}${endpointPath}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "User-Agent": buildGggUserAgent(),
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const rateLimit = parseRateLimitHeaders(res.headers);
  if (!res.ok) {
    throw new Error(`GGG API ${endpointPath} retornou HTTP ${res.status}`);
  }

  const data = (await res.json()) as T;
  return { data, rateLimit };
}

export async function fetchPoe2Profile(accessToken: string) {
  return gggAuthenticatedGet<Poe2Profile>("/profile", accessToken);
}

export async function fetchPoe2AccountLeagues(accessToken: string) {
  return gggAuthenticatedGet<{ leagues: unknown[] }>(
    "/account/leagues/poe2",
    accessToken
  );
}

export async function fetchPoe2Characters(accessToken: string) {
  return gggAuthenticatedGet<{ characters: Poe2CharacterSummary[] }>(
    "/character/poe2",
    accessToken
  );
}

export async function fetchPoe2CharacterDetail(
  accessToken: string,
  characterName: string
) {
  const safeName = encodeURIComponent(characterName);
  return gggAuthenticatedGet<{ character: Record<string, unknown> }>(
    `/character/poe2/${safeName}`,
    accessToken
  );
}

// ============================================================
// Economia PoE 2 — Currency Exchange (com fallback resiliente)
// ============================================================

const FALLBACK_RATES: Poe2CurrencyRate[] = [
  {
    id: "divine",
    namePt: "Orbe Divino",
    nameEn: "Divine Orb",
    exaltedValue: 118,
    divineValue: 1,
    change24hPct: 2.4,
    volume24h: 48200,
  },
  {
    id: "exalted",
    namePt: "Orbe Exaltado",
    nameEn: "Exalted Orb",
    exaltedValue: 1,
    divineValue: 0.0085,
    change24hPct: 0.0,
    volume24h: 312000,
  },
  {
    id: "chaos",
    namePt: "Orbe do Caos",
    nameEn: "Chaos Orb",
    exaltedValue: 2.8,
    divineValue: 0.0237,
    change24hPct: -1.1,
    volume24h: 94500,
  },
  {
    id: "greater-jeweller",
    namePt: "Orbe do Joalheiro Maior",
    nameEn: "Greater Jeweller's Orb",
    exaltedValue: 34,
    divineValue: 0.29,
    change24hPct: 4.2,
    volume24h: 19400,
  },
  {
    id: "perfect-jeweller",
    namePt: "Orbe do Joalheiro Perfeito",
    nameEn: "Perfect Jeweller's Orb",
    exaltedValue: 295,
    divineValue: 2.5,
    change24hPct: 1.8,
    volume24h: 6150,
  },
  {
    id: "mirror",
    namePt: "Espelho de Kalandra",
    nameEn: "Mirror of Kalandra",
    exaltedValue: 53100,
    divineValue: 450,
    change24hPct: 3.1,
    volume24h: 142,
  },
];

export async function fetchPoe2CurrencyExchange(): Promise<Poe2EconomySnapshot> {
  try {
    const res = await fetch(POE_CURRENCY_EXCHANGE_URL, {
      headers: {
        "User-Agent": buildGggUserAgent(),
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 300 },
    });

    if (res.ok) {
      const json = (await res.json()) as {
        markets?: GggCurrencyMarket[];
      };

      if (Array.isArray(json.markets) && json.markets.length > 0) {
        const parsed = parseCurrencyExchangeMarkets(json.markets);
        if (parsed) {
          const liveSnapshot: Poe2EconomySnapshot = {
            source: "ggg-live",
            league: parsed.league,
            updatedAt: new Date().toISOString(),
            rates: parsed.rates,
          };
          void upsertSnapshotInDb("economy", {
            league: liveSnapshot.league,
            source: "ggg-live",
            payload: liveSnapshot,
          });
          return liveSnapshot;
        }
      }
    }
  } catch {
    // Fallback para último snapshot salvo no PostgreSQL ou taxas de referência
  }

  const cachedDb = await getSnapshotFromDb<Poe2EconomySnapshot>("economy");
  if (cachedDb?.payload?.rates?.length) {
    return {
      ...cachedDb.payload,
      updatedAt: cachedDb.updatedAt,
    };
  }

  return {
    source: "reference-fallback",
    league: "Conquerors of Wraeclast (1.0)",
    updatedAt: new Date().toISOString(),
    rates: FALLBACK_RATES,
  };
}

// ============================================================
// Endgame Castles PoE 2 (API pública oficial da GGG)
// https://web.poecdn.com/api/endgame-castles/<league>
// ============================================================

export interface EndgameCastleNode {
  index: number;
  block_x: number;
  block_y: number;
  captured: string;
  faction: string;
  account: string | null;
  relative_strength: number;
  commanders: number;
  adjacent_castle_indices: number[];
  flags: Record<string, unknown>;
}

export interface EndgameCastlesSnapshot {
  source: "ggg-live" | "fallback";
  league: string;
  updatedAt: string;
  totalCastles: number;
  factionCounts: Record<string, number>;
  castles: EndgameCastleNode[];
}

export async function fetchPoe2EndgameCastles(
  league = "Conquerors of Wraeclast"
): Promise<EndgameCastlesSnapshot> {
  const url = `https://web.poecdn.com/api/endgame-castles/${encodeURIComponent(league)}`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": buildGggUserAgent(),
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 120 },
    });

    if (res.ok) {
      const json = (await res.json()) as { data?: EndgameCastleNode[] };
      const castles = Array.isArray(json.data) ? json.data : [];
      const factionCounts: Record<string, number> = {};
      for (const c of castles) {
        factionCounts[c.faction] = (factionCounts[c.faction] ?? 0) + 1;
      }

      const liveCastles: EndgameCastlesSnapshot = {
        source: "ggg-live",
        league,
        updatedAt: new Date().toISOString(),
        totalCastles: castles.length,
        factionCounts,
        castles,
      };
      if (castles.length > 0) {
        void upsertSnapshotInDb("castles", {
          league,
          source: "ggg-live",
          payload: liveCastles,
        });
      }
      return liveCastles;
    }
  } catch {
    // Fallback para último snapshot salvo no PostgreSQL
  }

  const cachedDb = await getSnapshotFromDb<EndgameCastlesSnapshot>("castles");
  if (cachedDb?.payload?.castles?.length) {
    return {
      ...cachedDb.payload,
      updatedAt: cachedDb.updatedAt,
    };
  }

  return {
    source: "fallback",
    league,
    updatedAt: new Date().toISOString(),
    totalCastles: 0,
    factionCounts: {},
    castles: [],
  };
}
