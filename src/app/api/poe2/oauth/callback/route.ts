import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import { exchangePoeCodeForToken } from "@/lib/poe2-api";

const POE_GGG_PROVIDER = "poe2-ggg";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  const session = await auth();
  const baseRedirect = session?.user?.id ? `${origin}/perfil` : `${origin}/entrar`;

  if (error || !code || !state) {
    return NextResponse.redirect(
      `${baseRedirect}?poe_error=${encodeURIComponent(error ?? "missing_code")}`
    );
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get("poe_oauth_state")?.value;
  const codeVerifier = cookieStore.get("poe_oauth_verifier")?.value;

  if (!savedState || savedState !== state || !codeVerifier) {
    return NextResponse.redirect(`${baseRedirect}?poe_error=invalid_state`);
  }

  try {
    const token = await exchangePoeCodeForToken({ code, codeVerifier });

    cookieStore.delete("poe_oauth_state");
    cookieStore.delete("poe_oauth_verifier");
    cookieStore.set("poe_access_token", token.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: token.expires_in ?? 3600,
      path: "/",
    });

    // Persiste access_token e refresh_token no PostgreSQL vinculados à conta do usuário
    if (session?.user?.id && db) {
      const providerAccountId =
        (token as { sub?: string }).sub || session.user.id;
      const expiresAt = Math.floor(Date.now() / 1000) + (token.expires_in ?? 3600);

      await db
        .delete(accounts)
        .where(
          and(
            eq(accounts.userId, session.user.id),
            eq(accounts.provider, POE_GGG_PROVIDER)
          )
        );

      await db
        .insert(accounts)
        .values({
          userId: session.user.id,
          type: "oauth",
          provider: POE_GGG_PROVIDER,
          providerAccountId,
          access_token: token.access_token,
          refresh_token: token.refresh_token ?? null,
          expires_at: expiresAt,
          token_type: token.token_type ?? "Bearer",
          scope: token.scope ?? null,
        })
        .onConflictDoUpdate({
          target: [accounts.provider, accounts.providerAccountId],
          set: {
            userId: session.user.id,
            access_token: token.access_token,
            refresh_token: token.refresh_token ?? null,
            expires_at: expiresAt,
            token_type: token.token_type ?? "Bearer",
            scope: token.scope ?? null,
          },
        });
    }

    return NextResponse.redirect(`${baseRedirect}?poe_connected=1`);
  } catch (err) {
    console.error("[poe2:oauth:callback] falha na troca de token:", err);
    return NextResponse.redirect(
      `${baseRedirect}?poe_error=token_exchange_failed`
    );
  }
}
