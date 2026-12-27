import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { isDatabaseConfigured } from "@/db";
import { isPoeOAuthConfigured } from "@/lib/poe2-api";
import { AuthFormClient } from "@/components/auth/auth-form-client";
import { BrandLogoMark } from "@/components/layout/brand-logo";
import { Link2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Entrar ou Criar Conta — PoE2 GuiaBuild",
  description:
    "Crie sua conta ou faça login para salvar builds, importar arquivos .build e gerenciar seu perfil no PoE2 GuiaBuild.",
};

interface SignInPageProps {
  searchParams?: Promise<{
    callbackUrl?: string;
    modo?: string;
    error?: string;
    verificado?: string;
  }>;
}

function mapAuthError(code?: string): string | undefined {
  if (!code) return undefined;
  switch (code) {
    case "CredentialsSignin":
      return "E-mail ou senha incorretos.";
    case "OAuthAccountNotLinked":
      return "Este e-mail já está cadastrado com outro método de login.";
    case "AccessDenied":
      return "Acesso negado pelo provedor de autenticação.";
    default:
      return "Não foi possível concluir a autenticação. Tente novamente.";
  }
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const sp = (await searchParams) ?? {};
  const redirectTarget =
    sp.callbackUrl && sp.callbackUrl.startsWith("/") ? sp.callbackUrl : "/perfil";

  const session = await auth();
  if (session?.user?.id) {
    redirect(redirectTarget);
  }

  const initialMode = sp.modo === "cadastro" ? "register" : "login";
  const initialError = mapAuthError(sp.error);
  const initialSuccess =
    sp.verificado === "1"
      ? "E-mail confirmado com sucesso! Agora você já pode entrar na sua conta."
      : undefined;

  const hasDiscord = Boolean(
    process.env.AUTH_DISCORD_ID && process.env.AUTH_DISCORD_SECRET
  );
  const hasGoogle = Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
  );
  const hasPoeOAuth = isPoeOAuthConfigured();

  return (
    <div className="mx-auto max-w-md py-10">
      <div className="rounded-2xl border border-white/10 bg-[#232333] p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="relative mb-3.5 flex h-14 w-14 items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-brand-aura pointer-events-none absolute inset-0 rounded-2xl bg-[#fc7c00]/30 blur-lg"
            />
            <BrandLogoMark className="animate-brand-float relative h-14 w-14 drop-shadow-[0_4px_14px_rgba(242,191,67,0.3)]" />
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-wide text-white">
            PoE2 <span className="text-[#f2bf43]">GuiaBuild</span>
          </h1>
          <p className="mt-1 text-xs text-[#a9a9b8]">
            Entre ou crie sua conta para salvar e importar arquivos{" "}
            <code className="text-white">.build</code>, votar e gerenciar suas
            builds no perfil.
          </p>
        </div>

        <AuthFormClient
          redirectTarget={redirectTarget}
          initialMode={initialMode}
          initialError={initialError}
          initialSuccess={initialSuccess}
          dbConfigured={isDatabaseConfigured}
        />

        {(hasDiscord || hasGoogle) && (
          <div className="mt-6">
            <div className="relative mb-4 flex items-center justify-center">
              <span className="w-full border-t border-white/10" />
              <span className="bg-[#232333] px-3 text-[11px] font-medium whitespace-nowrap text-[#94a3b8]">
                ou continue com
              </span>
              <span className="w-full border-t border-white/10" />
            </div>

            <div className="space-y-2.5">
              {hasDiscord && (
                <form
                  action={async () => {
                    "use server";
                    await signIn("discord", { redirectTo: redirectTarget });
                  }}
                >
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#5865F2] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#4752C4]"
                  >
                    Continuar com Discord
                  </button>
                </form>
              )}

              {hasGoogle && (
                <form
                  action={async () => {
                    "use server";
                    await signIn("google", { redirectTo: redirectTarget });
                  }}
                >
                  <button
                    type="submit"
                    className="w-full rounded-xl border border-white/15 bg-white px-4 py-2.5 text-xs font-bold text-[#12121f] transition hover:bg-gray-100"
                  >
                    Continuar com Google
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Bloco Sync de Personagens PoE 2 (GGG OAuth 2.1) */}
        {hasPoeOAuth && (
          <div className="mt-6 border-t border-white/10 pt-5">
            <h2 className="mb-2 flex items-center gap-1.5 font-display text-sm font-bold text-white">
              <Link2 className="h-4 w-4 text-[#f2bf43]" />
              Sincronizar Personagens PoE 2 (API GGG)
            </h2>
            <Link
              href="/api/poe2/oauth/start"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#f2bf43]/50 bg-[#f2bf43]/15 px-4 py-2.5 text-xs font-bold text-[#f2bf43] transition hover:bg-[#f2bf43] hover:text-[#12121f]"
            >
              Conectar Conta Path of Exile (OAuth 2.1)
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
