"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  RefreshCw,
} from "lucide-react";

interface VerifyEmailClientProps {
  token?: string;
  email?: string;
}

export function VerifyEmailClient({
  token = "",
  email = "",
}: VerifyEmailClientProps) {
  const hasParams = Boolean(token.trim() && email.trim());
  const [status, setStatus] = useState<
    "verifying" | "success" | "error" | "missing"
  >(hasParams ? "verifying" : "missing");
  const [errorMessage, setErrorMessage] = useState<string>(
    hasParams
      ? ""
      : "Link de verificação incompleto. Solicite um novo e-mail de confirmação abaixo."
  );

  const [resendEmail, setResendEmail] = useState(email.trim());
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const calledRef = useRef(false);

  useEffect(() => {
    if (!hasParams || calledRef.current) return;
    calledRef.current = true;

    const verify = async () => {
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            token: token.trim(),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          verified?: boolean;
          error?: string;
        };

        if (res.ok && data.verified) {
          setStatus("success");
        } else {
          setStatus("error");
          setErrorMessage(
            data.error ??
              "Link de verificação inválido ou expirado. Solicite um novo e-mail."
          );
        }
      } catch {
        setStatus("error");
        setErrorMessage(
          "Erro de conexão ao verificar sua conta. Tente novamente."
        );
      }
    };

    void verify();
  }, [email, hasParams, token]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleResend = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setResendFeedback(null);
    setResendError(null);

    const clean = resendEmail.trim().toLowerCase();
    if (!clean || !clean.includes("@")) {
      setResendError("Informe um endereço de e-mail válido.");
      return;
    }

    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: clean }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setResendError(
          data.error ?? "Não foi possível reenviar o e-mail agora."
        );
        return;
      }
      setResendFeedback(
        data.message ??
          "Se existir uma conta pendente para este e-mail, enviamos um novo link."
      );
      setCooldown(60);
    } catch {
      setResendError("Erro de conexão ao reenviar o e-mail.");
    } finally {
      setResending(false);
    }
  };

  if (status === "verifying") {
    return (
      <div className="flex flex-col items-center py-6 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-[#f2bf43]" />
        <p className="mt-4 text-sm font-semibold text-white">
          Confirmando seu e-mail...
        </p>
        <p className="mt-1 text-xs text-[#a9a9b8]">
          Aguarde um instante enquanto validamos sua conta.
        </p>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#22c55e]/40 bg-[#14261c] text-[#4ade80]">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div>
          <h2 className="font-display text-xl font-extrabold text-white">
            Conta verificada com sucesso!
          </h2>
          <p className="mt-1.5 text-xs text-[#a9a9b8]">
            Seu e-mail foi confirmado. Agora você já pode entrar na sua conta e
            salvar suas builds de Path of Exile 2.
          </p>
        </div>
        <Link
          href="/entrar?verificado=1"
          className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#f2bf43] to-[#fc7c00] px-4 py-3 text-sm font-extrabold text-[#12121f] shadow-lg shadow-[#fc7c00]/15 transition hover:brightness-110"
        >
          Ir para o Login
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-[#ef4444]/40 bg-[#2a151c] p-3.5 text-xs text-[#fecaca]"
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#f87171]" />
        <span>{errorMessage}</span>
      </div>

      <form onSubmit={handleResend} className="space-y-3" noValidate>
        <div>
          <label
            htmlFor="resend-email"
            className="mb-1 block text-xs font-semibold text-[#ceced6]"
          >
            Reenviar link de confirmação
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
              aria-hidden="true"
            />
            <input
              id="resend-email"
              type="email"
              required
              value={resendEmail}
              onChange={(e) => setResendEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full rounded-xl border border-white/15 bg-[#171726] py-2.5 pr-3 pl-9 text-sm text-white placeholder-[#94a3b8] transition focus:border-[#f2bf43] focus-visible:ring-2 focus-visible:ring-[#f2bf43]/60 focus:outline-none"
            />
          </div>
        </div>

        {resendError && (
          <p className="text-xs text-[#f87171]" role="alert">
            {resendError}
          </p>
        )}

        {resendFeedback && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-[#22c55e]/40 bg-[#14261c] p-3 text-xs text-[#bbf7d0]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" />
            <span>{resendFeedback}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={resending || cooldown > 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f2bf43] to-[#fc7c00] px-4 py-2.5 text-xs font-extrabold text-[#12121f] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {resending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Reenviando...
            </>
          ) : cooldown > 0 ? (
            <>
              <RefreshCw className="h-3.5 w-3.5" />
              Aguarde {cooldown}s para reenviar
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5" />
              Enviar novo link de confirmação
            </>
          )}
        </button>
      </form>

      <div className="border-t border-white/10 pt-4 text-center">
        <Link
          href="/entrar"
          className="text-xs font-semibold text-[#f2bf43] transition hover:underline"
        >
          Voltar para a tela de login
        </Link>
      </div>
    </div>
  );
}
