import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { isEmailVerificationEnabled } from "./email-verification";

export const ADMIN_ROLES = ["user", "creator", "admin"] as const;
export type UserRole = (typeof ADMIN_ROLES)[number];

export function isPlainJsonObject(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseAdminEmails(
  raw: string | undefined = process.env.ADMIN_EMAILS
): Set<string> {
  const result = new Set<string>();
  if (!raw) return result;
  for (const part of raw.split(/[,;\s]+/)) {
    const clean = part.trim().toLowerCase();
    if (clean && clean.includes("@")) {
      result.add(clean);
    }
  }
  return result;
}

export function isAdminEmail(
  email?: string | null,
  rawEnv: string | undefined = process.env.ADMIN_EMAILS
): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  return parseAdminEmails(rawEnv).has(clean);
}

export function isUserAdmin(
  user: {
    role?: string | null;
    email?: string | null;
    emailVerified?: Date | boolean | null;
  },
  rawEnv: string | undefined = process.env.ADMIN_EMAILS,
  requireVerifiedEmail: boolean = isEmailVerificationEnabled()
): boolean {
  if (user.role === "admin") return true;
  if (requireVerifiedEmail && !user.emailVerified) return false;
  return isAdminEmail(user.email, rawEnv);
}

export function validateSelfAdminMutation(
  actorId: string,
  targetId: string,
  mutation: { action: "delete" } | { action: "update"; nextRole?: string }
): { allowed: true } | { allowed: false; error: string } {
  if (actorId !== targetId) {
    return { allowed: true };
  }

  if (mutation.action === "delete") {
    return {
      allowed: false,
      error: "Você não pode excluir a própria conta de administrador.",
    };
  }

  if (mutation.nextRole !== undefined && mutation.nextRole !== "admin") {
    return {
      allowed: false,
      error: "Você não pode remover seu próprio papel de administrador.",
    };
  }

  return { allowed: true };
}

export type AdminSessionResult =
  | {
      ok: true;
      admin: {
        id: string;
        email: string | null;
        name: string | null;
        role: string;
      };
    }
  | {
      ok: false;
      status: 401 | 403 | 503;
      error: string;
    };

/**
 * Valida a sessão atual e confirma o papel de administrador diretamente no banco.
 * Se o e-mail estiver verificado e listado em ADMIN_EMAILS, promove role="admin" automaticamente.
 */
export async function requireAdminSession(): Promise<AdminSessionResult> {
  const { auth } = await import("@/auth");
  const session = await auth();

  if (!session?.user?.id) {
    return {
      ok: false,
      status: 401,
      error: "Autenticação necessária para acessar esta área.",
    };
  }

  if (!db) {
    return {
      ok: false,
      status: 503,
      error: "Banco de dados indisponível no momento.",
    };
  }

  const [dbUser] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      emailVerified: users.emailVerified,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  if (!dbUser) {
    return {
      ok: false,
      status: 401,
      error: "Sessão inválida. Faça login novamente.",
    };
  }

  if (
    !isUserAdmin({
      role: dbUser.role,
      email: dbUser.email,
      emailVerified: dbUser.emailVerified,
    })
  ) {
    return {
      ok: false,
      status: 403,
      error: "Acesso restrito a administradores.",
    };
  }

  if (
    dbUser.role !== "admin" &&
    (!isEmailVerificationEnabled() || Boolean(dbUser.emailVerified)) &&
    isAdminEmail(dbUser.email)
  ) {
    await db
      .update(users)
      .set({ role: "admin" })
      .where(eq(users.id, dbUser.id))
      .catch(() => {});
  }

  return {
    ok: true,
    admin: {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: "admin",
    },
  };
}
