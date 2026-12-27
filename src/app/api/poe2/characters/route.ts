import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import {
  fetchPoe2CharacterDetail,
  fetchPoe2Characters,
  fetchPoe2Profile,
  isPoeOAuthConfigured,
} from "@/lib/poe2-api";

const POE_GGG_PROVIDER = "poe2-ggg";

async function resolvePoeAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get("poe_access_token")?.value;
  if (cookieToken) return cookieToken;

  if (!db) return null;
  const session = await auth();
  if (!session?.user?.id) return null;

  const [acc] = await db
    .select({
      accessToken: accounts.access_token,
      expiresAt: accounts.expires_at,
    })
    .from(accounts)
    .where(
      and(
        eq(accounts.userId, session.user.id),
        eq(accounts.provider, POE_GGG_PROVIDER)
      )
    )
    .limit(1);

  if (!acc?.accessToken) return null;
  if (acc.expiresAt && acc.expiresAt * 1000 < Date.now()) {
    return null;
  }
  return acc.accessToken;
}

export async function GET(request: Request) {
  if (!isPoeOAuthConfigured()) {
    return NextResponse.json(
      {
        status: "not_configured",
        message:
          "Integração GGG OAuth 2.1 pronta; aguardando POE_OAUTH_CLIENT_ID e POE_OAUTH_CLIENT_SECRET no .env.local.",
      },
      { status: 503 }
    );
  }

  const token = await resolvePoeAccessToken();
  if (!token) {
    return NextResponse.json(
      {
        status: "unauthenticated",
        connectUrl: "/api/poe2/oauth/start",
      },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get("name");

    if (name) {
      const detail = await fetchPoe2CharacterDetail(token, name);
      return NextResponse.json({
        character: detail.data.character,
        rateLimit: detail.rateLimit,
      });
    }

    const [profile, chars] = await Promise.all([
      fetchPoe2Profile(token),
      fetchPoe2Characters(token),
    ]);

    return NextResponse.json({
      profile: profile.data,
      characters: chars.data.characters ?? [],
      rateLimit: chars.rateLimit,
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        message:
          err instanceof Error ? err.message : "Erro ao consultar API da GGG",
      },
      { status: 502 }
    );
  }
}
