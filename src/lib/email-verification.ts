import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { users, verificationTokens } from "@/db/schema";
import { normalizeEmail } from "./email-validation";

export const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
export const EMAIL_VERIFICATION_PREFIX = "verify-email:";

/**
 * Controla se o cadastro exige confirmação por e-mail via Resend.
 * Defina REQUIRE_EMAIL_VERIFICATION="true" no .env assim que validar seu domínio no Resend.
 */
export function isEmailVerificationEnabled(
  envValue: string | undefined = process.env.REQUIRE_EMAIL_VERIFICATION
): boolean {
  return envValue?.trim().toLowerCase() === "true";
}

export function hashVerificationToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function generateVerificationToken(): {
  rawToken: string;
  tokenHash: string;
} {
  const rawToken = randomBytes(32).toString("hex");
  return {
    rawToken,
    tokenHash: hashVerificationToken(rawToken),
  };
}

export function getAppBaseUrl(): string {
  const raw =
    process.env.AUTH_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function buildVerificationUrl(
  email: string,
  rawToken: string,
  baseUrl?: string
): string {
  const normalized = normalizeEmail(email);
  const origin = (baseUrl ?? getAppBaseUrl()).replace(/\/+$/, "");
  const params = new URLSearchParams({
    token: rawToken,
    email: normalized,
  });
  return `${origin}/verificar-email?${params.toString()}`;
}

export function shouldMarkOAuthEmailVerified(
  provider?: string | null,
  profile?: Record<string, unknown> | null
): boolean {
  if (!provider || !profile) return false;
  if (provider === "google") {
    return profile.email_verified === true;
  }
  if (provider === "discord") {
    return profile.verified === true;
  }
  return false;
}

function buildIdentifier(email: string): string {
  return `${EMAIL_VERIFICATION_PREFIX}${normalizeEmail(email)}`;
}

/**
 * Invalida tokens antigos de verificação do e-mail e cria um novo token de uso único (24h)
 * dentro de uma transação atômica. Apenas o hash SHA-256 é salvo no banco.
 */
export async function createVerificationTokenForEmail(
  email: string,
  dbClient: typeof db = db
): Promise<{ rawToken: string; expires: Date }> {
  if (!dbClient) {
    throw new Error("Banco de dados indisponível para gerar token de verificação.");
  }

  const identifier = buildIdentifier(email);
  const { rawToken, tokenHash } = generateVerificationToken();
  const expires = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);

  await dbClient.transaction(async (tx) => {
    await tx
      .delete(verificationTokens)
      .where(eq(verificationTokens.identifier, identifier));

    await tx.insert(verificationTokens).values({
      identifier,
      token: tokenHash,
      expires,
    });
  });

  return { rawToken, expires };
}

export type ConsumeVerificationResult =
  | { ok: true }
  | { ok: false; reason: "invalid_or_expired" | "db_unavailable" };

/**
 * Valida o par (email, rawToken), remove o token (uso único) e marca o usuário
 * como verificado dentro de uma única transação.
 */
export async function consumeVerificationToken(
  email: string,
  rawToken: string,
  dbClient: typeof db = db
): Promise<ConsumeVerificationResult> {
  if (!dbClient) {
    return { ok: false, reason: "db_unavailable" };
  }

  const normalizedEmail = normalizeEmail(email);
  const cleanToken = rawToken.trim();
  if (!normalizedEmail || !/^[a-f0-9]{64}$/i.test(cleanToken)) {
    return { ok: false, reason: "invalid_or_expired" };
  }

  const identifier = buildIdentifier(normalizedEmail);
  const tokenHash = hashVerificationToken(cleanToken);
  const now = new Date();

  return dbClient.transaction(async (tx) => {
    const deletedRows = await tx
      .delete(verificationTokens)
      .where(
        and(
          eq(verificationTokens.identifier, identifier),
          eq(verificationTokens.token, tokenHash),
          gt(verificationTokens.expires, now)
        )
      )
      .returning({ identifier: verificationTokens.identifier });

    if (deletedRows.length === 0) {
      return { ok: false, reason: "invalid_or_expired" };
    }

    const updatedUsers = await tx
      .update(users)
      .set({ emailVerified: now })
      .where(eq(users.email, normalizedEmail))
      .returning({ id: users.id });

    if (updatedUsers.length === 0) {
      return { ok: false, reason: "invalid_or_expired" };
    }

    return { ok: true };
  });
}
