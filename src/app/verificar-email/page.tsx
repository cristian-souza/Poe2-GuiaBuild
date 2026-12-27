import type { Metadata } from "next";
import { Flame } from "lucide-react";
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
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#f2bf43] to-[#fc7c00] text-[#12121f] shadow-lg shadow-[#fc7c00]/20">
            <Flame className="h-6 w-6" />
          </span>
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
