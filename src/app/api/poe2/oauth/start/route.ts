import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { buildPoeAuthorizeUrl, isPoeOAuthConfigured } from "@/lib/poe2-api";

function base64Url(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export async function GET() {
  if (!isPoeOAuthConfigured()) {
    return NextResponse.json(
      {
        error: "poe_oauth_not_configured",
        message:
          "Configure POE_OAUTH_CLIENT_ID e POE_OAUTH_CLIENT_SECRET no .env.local após aprovação do app pela Grinding Gear Games.",
      },
      { status: 503 }
    );
  }

  const state = base64Url(randomBytes(24));
  const codeVerifier = base64Url(randomBytes(32));
  const codeChallenge = base64Url(
    createHash("sha256").update(codeVerifier).digest()
  );

  const cookieStore = await cookies();
  cookieStore.set("poe_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/",
  });
  cookieStore.set("poe_oauth_verifier", codeVerifier, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/",
  });

  const authorizeUrl = buildPoeAuthorizeUrl({ state, codeChallenge });
  return NextResponse.redirect(authorizeUrl);
}
