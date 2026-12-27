"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  RefreshCw,
  User,
} from "lucide-react";

interface AuthFormClientProps {
  redirectTarget: string;
  initialMode?: "login" | "register";
  initialError?: string;
  initialSuccess?: string;
  dbConfigured: boolean;
}

export function AuthFormClient({
  redirectTarget,
  initialMode = "login",
  initialError,
  initialSuccess,
  dbConfigured,
}: AuthFormClientProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [success, setSuccess] = useState<string | null>(initialSuccess ?? null);

  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<
    string | null
  >(null);
  const [pendingWarning, setPendingWarning] = useState<string | null>(null);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);

  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const switchMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setError(null);
    setSuccess(null);
    setNeedsEmailVerification(false);
    setResendStatus(null);
  };

  const handleResendVerification = async (targetEmail: string) => {
    const clean = targetEmail.trim().toLowerCase();
    if (!clean) return;

    setResending(true);
    setResendStatus(null);
    setPendingWarning(null);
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
        setPendingWarning(
          data.error ?? "Não foi possível reenviar o e-mail agora."
        );
        return;
      }
      setResendStatus(
        data.message ??
          "Novo link de confirmação enviado! Verifique sua caixa de entrada e spam."
      );
      setResendCooldown(60);
    } catch {
      setPendingWarning("Erro de conexão ao reenviar o e-mail.");
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setNeedsEmailVerification(false);
    setResendStatus(null);

    if (!dbConfigured) {
      setError("Banco de dados não configurado no servidor.");
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (mode === "register") {
      const cleanName = name.trim();
      if (cleanName.length < 2) {
        setError("Informe seu nome com pelo menos 2 caracteres.");
        return;
      }
      if (password.length < 8) {
        setError("A senha deve ter pelo menos 8 caracteres.");
        return;
      }
      if (password !== confirmPassword) {
        setError("As senhas não conferem.");
        return;
      }

      setLoading(true);
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            password,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          warning?: string;
          emailSent?: boolean;
          requiresVerification?: boolean;
        };
        if (!res.ok) {
          setError(data.error ?? "Não foi possível criar sua conta.");
          return;
        }

        if (data.requiresVerification) {
          setPendingVerificationEmail(cleanEmail);
          setPendingWarning(data.warning ?? null);
          setPassword("");
          setConfirmPassword("");
          if (data.emailSent) {
            setResendCooldown(60);
          }
          return;
        }

        setSuccess("Conta criada! Entrando no seu perfil...");
        const signInRes = await signIn("credentials", {
          email: cleanEmail,
          password,
          redirect: false,
        });

        if (signInRes?.error) {
          setSuccess(null);
          setError(
            "Conta criada, mas não foi possível iniciar a sessão automaticamente. Faça login abaixo."
          );
          setMode("login");
          return;
        }

        router.push(redirectTarget);
        router.refresh();
      } catch {
        setError("Erro de conexão ao criar conta. Tente novamente.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Modo Login
    if (!cleanEmail || !password) {
      setError("Preencha seu e-mail e senha.");
      return;
    }

    setLoading(true);
    try {
      const signInRes = await signIn("credentials", {
        email: cleanEmail,
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        if (signInRes.code === "email_not_verified") {
          setNeedsEmailVerification(true);
          setError(
            "Seu e-mail ainda não foi confirmado. Abra o link que enviamos para ativar sua conta."
          );
        } else {
          setError("E-mail ou senha incorretos. Verifique seus dados.");
        }
        return;
      }

      router.push(redirectTarget);
      router.refresh();
    } catch {
      setError("Erro de conexão ao tentar entrar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  if (pendingVerificationEmail) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#f2bf43]/40 bg-[#f2bf43]/15 text-[#f2bf43]">
          <MailCheck className="h-7 w-7" />
        </div>
        <div>
          <h2 className="font-display text-lg font-extrabold text-white">
            Verifique seu e-mail
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#a9a9b8]">
            Enviamos um link de confirmação para{" "}
            <strong className="text-white">{pendingVerificationEmail}</strong>.
            Clique no link recebido para ativar sua conta (válido por 24 horas).
          </p>
          <p className="mt-1 text-[11px] text-[#94a3b8]">
            Não encontrou? Confira também as pastas de Spam ou Promoções.
          </p>
        </div>

        {pendingWarning && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#f59e0b]/40 bg-[#2a2215] p-3 text-left text-xs text-[#fde68a]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#fbbf24]" />
            <span>{pendingWarning}</span>
          </div>
        )}

        {resendStatus && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-[#22c55e]/40 bg-[#14261c] p-3 text-left text-xs text-[#bbf7d0]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" />
            <span>{resendStatus}</span>
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={resending || resendCooldown > 0}
            onClick={() => handleResendVerification(pendingVerificationEmail)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#f2bf43]/40 bg-[#f2bf43]/10 px-4 py-2.5 text-xs font-bold text-[#f2bf43] transition hover:bg-[#f2bf43]/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {resending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Reenviando...
              </>
            ) : resendCooldown > 0 ? (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                Reenviar e-mail em {resendCooldown}s
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                Reenviar e-mail de verificação
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setEmail(pendingVerificationEmail);
              setPendingVerificationEmail(null);
              setPendingWarning(null);
              setResendStatus(null);
              switchMode("login");
            }}
            className="w-full rounded-xl border border-white/10 bg-[#171726] px-4 py-2.5 text-xs font-semibold text-[#ceced6] transition hover:text-white"
          >
            Já confirmei — ir para o Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Abas Entrar / Criar Conta */}
      <div
        role="tablist"
        aria-label="Modo de autenticação"
        className="mb-5 grid grid-cols-2 rounded-xl border border-white/10 bg-[#171726] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => switchMode("login")}
          className={`rounded-lg py-2 text-xs font-bold transition ${
            mode === "login"
              ? "bg-[#f2bf43] text-[#12121f] shadow"
              : "text-[#a9a9b8] hover:text-white"
          }`}
        >
          Entrar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          onClick={() => switchMode("register")}
          className={`rounded-lg py-2 text-xs font-bold transition ${
            mode === "register"
              ? "bg-[#f2bf43] text-[#12121f] shadow"
              : "text-[#a9a9b8] hover:text-white"
          }`}
        >
          Criar Conta
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        {mode === "register" && (
          <div>
            <label
              htmlFor="auth-name"
              className="mb-1 block text-xs font-semibold text-[#ceced6]"
            >
              Nome
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Como quer ser chamado"
                className="w-full rounded-xl border border-white/15 bg-[#171726] py-2.5 pr-3 pl-9 text-sm text-white placeholder-[#94a3b8] transition focus:border-[#f2bf43] focus-visible:ring-2 focus-visible:ring-[#f2bf43]/60 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-1 block text-xs font-semibold text-[#ceced6]"
          >
            E-mail
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
              aria-hidden="true"
            />
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              className="w-full rounded-xl border border-white/15 bg-[#171726] py-2.5 pr-3 pl-9 text-sm text-white placeholder-[#94a3b8] transition focus:border-[#f2bf43] focus-visible:ring-2 focus-visible:ring-[#f2bf43]/60 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="mb-1 block text-xs font-semibold text-[#ceced6]"
          >
            Senha
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
              aria-hidden="true"
            />
            <input
              id="auth-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              required
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                mode === "register" ? "Mínimo de 8 caracteres" : "Sua senha"
              }
              className="w-full rounded-xl border border-white/15 bg-[#171726] py-2.5 pr-10 pl-9 text-sm text-white placeholder-[#94a3b8] transition focus:border-[#f2bf43] focus-visible:ring-2 focus-visible:ring-[#f2bf43]/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#94a3b8] transition hover:text-white"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {mode === "register" && (
          <div>
            <label
              htmlFor="auth-confirm-password"
              className="mb-1 block text-xs font-semibold text-[#ceced6]"
            >
              Confirmar senha
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                id="auth-confirm-password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita sua senha"
                className="w-full rounded-xl border border-white/15 bg-[#171726] py-2.5 pr-3 pl-9 text-sm text-white placeholder-[#94a3b8] transition focus:border-[#f2bf43] focus-visible:ring-2 focus-visible:ring-[#f2bf43]/60 focus:outline-none"
              />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-[#ef4444]/40 bg-[#2a151c] p-3 text-xs text-[#fecaca]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#f87171]" />
              <span>{error}</span>
            </div>
            {needsEmailVerification && email.trim() && (
              <button
                type="button"
                disabled={resending || resendCooldown > 0}
                onClick={() => handleResendVerification(email)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-3 py-1.5 text-[11px] font-bold text-[#f2bf43] transition hover:bg-[#f2bf43]/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Reenviando...
                  </>
                ) : resendCooldown > 0 ? (
                  `Aguarde ${resendCooldown}s para reenviar`
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reenviar e-mail de verificação
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {resendStatus && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-[#22c55e]/40 bg-[#14261c] p-3 text-xs text-[#bbf7d0]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" />
            <span>{resendStatus}</span>
          </div>
        )}

        {pendingWarning && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#f59e0b]/40 bg-[#2a2215] p-3 text-xs text-[#fde68a]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#fbbf24]" />
            <span>{pendingWarning}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-[#22c55e]/40 bg-[#14261c] p-3 text-xs text-[#bbf7d0]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ade80]" />
            <span>{success}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !dbConfigured}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f2bf43] to-[#fc7c00] px-4 py-3 text-sm font-extrabold text-[#12121f] shadow-lg shadow-[#fc7c00]/15 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {mode === "register" ? "Criando conta..." : "Entrando..."}
            </>
          ) : mode === "register" ? (
            "Criar Minha Conta"
          ) : (
            "Entrar na Conta"
          )}
        </button>
      </form>
    </div>
  );
}
