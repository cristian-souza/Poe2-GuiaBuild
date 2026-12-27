import type { Metadata } from "next";
import { BrandLogoMark } from "@/components/layout/brand-logo";
import { VerifyEmailClient } from "@/components/auth/verify-email-client";

export const metadata: Metadata = {
  title: "Verificar E-mail — PoE2 GuiaBuild",
  description:
    "Confirme seu endereço de e-mail para ativar sua conta no PoE2 GuiaBuild.",
};

interface VerifyEmailPageProps {
  searchParams?: Promise<{
    token?: string;
    email?: string;
  }>;
}

export default async function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  const sp = (await searchParams) ?? {};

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
          <h1 className="font-display text-2xl font-extrabold text-white">
            Verificação de Conta
          </h1>
          <p className="mt-1 text-xs text-[#a9a9b8]">
            Confirmação de endereço de e-mail do PoE2 GuiaBuild
          </p>
        </div>

        <VerifyEmailClient token={sp.token} email={sp.email} />
      </div>
    </div>
  );
}
