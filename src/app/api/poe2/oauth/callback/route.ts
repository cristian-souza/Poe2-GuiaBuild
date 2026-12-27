import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { exchangePoeCodeForToken } from "@/lib/poe2-api";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  if (error || !code || !state) {
    return NextResponse.redirect(
      `${origin}/entrar?poe_error=${encodeURIComponent(error ?? "missing_code")}`
    );
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get("poe_oauth_state")?.value;
  const codeVerifier = cookieStore.get("poe_oauth_verifier")?.value;

  if (!savedState || savedState !== state || !codeVerifier) {
    return NextResponse.redirect(`${origin}/entrar?poe_error=invalid_state`);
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

    return NextResponse.redirect(`${origin}/entrar?poe_connected=1`);
  } catch {
    return NextResponse.redirect(`${origin}/entrar?poe_error=token_exchange_failed`);
  }
}
