import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword } from "@/lib/password";
import { enforceRateLimit } from "@/lib/rate-limit";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildBaseUsername(name: string, email: string): string {
  const source = name.trim() || email.split("@")[0] || "exilado";
  const normalized = source
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return normalized.length >= 3 ? normalized : "exilado";
}

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, {
    namespace: "auth:register",
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (limited) return limited;

  if (!db) {
    return NextResponse.json(
      { error: "Serviço de banco de dados indisponível no momento." },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (name.length < 2 || name.length > 80) {
    return NextResponse.json(
      { error: "Informe seu nome (entre 2 e 80 caracteres)." },
      { status: 400 }
    );
  }

  if (!EMAIL_REGEX.test(email) || email.length > 160) {
    return NextResponse.json(
      { error: "Informe um endereço de e-mail válido." },
      { status: 400 }
    );
  }

  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "A senha deve ter entre 8 e 128 caracteres." },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { error: "Já existe uma conta cadastrada com este e-mail." },
      { status: 409 }
    );
  }

  const baseUsername = buildBaseUsername(name, email);
  let candidateUsername = baseUsername;

  const [existingUsername] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, candidateUsername))
    .limit(1);

  if (existingUsername) {
    const suffix = randomBytes(2).toString("hex");
    candidateUsername = `${baseUsername.slice(0, 22)}-${suffix}`;
  }

  const passwordHash = await hashPassword(password);

  try {
    const [created] = await db
      .insert(users)
      .values({
        name,
        email,
        username: candidateUsername,
        passwordHash,
        role: "user",
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        username: users.username,
      });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    const pgCode =
      (err as { code?: string; cause?: { code?: string } })?.code ??
      (err as { cause?: { code?: string } })?.cause?.code;
    const pgConstraint =
      (err as { constraint_name?: string; cause?: { constraint_name?: string } })
        ?.constraint_name ??
      (err as { cause?: { constraint_name?: string } })?.cause?.constraint_name ??
      "";

    if (pgCode === "23505") {
      if (pgConstraint.includes("email")) {
        return NextResponse.json(
          { error: "Já existe uma conta cadastrada com este e-mail." },
          { status: 409 }
        );
      }
      // Retry único em caso de colisão concorrente de username
      try {
        const retryUsername = `${baseUsername.slice(0, 18)}-${randomBytes(3).toString("hex")}`;
        const [retried] = await db
          .insert(users)
          .values({
            name,
            email,
            username: retryUsername,
            passwordHash,
            role: "user",
          })
          .returning({
            id: users.id,
            name: users.name,
            email: users.email,
            username: users.username,
          });
        return NextResponse.json({ user: retried }, { status: 201 });
      } catch {
        return NextResponse.json(
          { error: "Não foi possível criar sua conta. Tente novamente." },
          { status: 409 }
        );
      }
    }

    console.error("[register] erro ao criar usuário:", err);
    return NextResponse.json(
      { error: "Não foi possível criar sua conta. Tente novamente." },
      { status: 500 }
    );
  }
}
