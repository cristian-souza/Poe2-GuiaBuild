import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  fetchPoe2CharacterDetail,
  fetchPoe2Characters,
  fetchPoe2Profile,
  isPoeOAuthConfigured,
} from "@/lib/poe2-api";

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

  const cookieStore = await cookies();
  const token = cookieStore.get("poe_access_token")?.value;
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
