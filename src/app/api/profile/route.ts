import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/password";
import { isValidProfileImageValue } from "@/lib/class-avatars";
import { enforceRateLimit } from "@/lib/rate-limit";

const USERNAME_REGEX = /^[a-z0-9][a-z0-9_-]{2,29}$/;

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Você precisa estar logado." },
      { status: 401 }
    );
  }
  if (!db) {
    return NextResponse.json(
      { error: "Banco de dados não configurado." },
      { status: 503 }
    );
  }

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      email: users.email,
      image: users.image,
      role: users.role,
      isVerifiedCreator: users.isVerifiedCreator,
      createdAt: users.createdAt,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  if (!user) {
    return NextResponse.json(
      { error: "Usuário não encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email,
      image: user.image,
      role: user.role,
      isVerifiedCreator: user.isVerifiedCreator,
      createdAt: user.createdAt.toISOString(),
      hasPassword: Boolean(user.passwordHash),
    },
  });
}

export async function PATCH(request: Request) {
  const limited = await enforceRateLimit(request, {
    namespace: "profile:patch",
    limit: 20,
    windowMs: 10 * 60 * 1000,
  });
  if (limited) return limited;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Você precisa estar logado." },
      { status: 401 }
    );
  }
  if (!db) {
    return NextResponse.json(
      { error: "Banco de dados não configurado." },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const [currentUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  if (!currentUser) {
    return NextResponse.json(
      { error: "Usuário não encontrado." },
      { status: 404 }
    );
  }

  const updates: Partial<typeof users.$inferInsert> = {};

  if (typeof body.name === "string") {
    const cleanName = body.name.trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      return NextResponse.json(
        { error: "O nome deve ter entre 2 e 80 caracteres." },
        { status: 400 }
      );
    }
    updates.name = cleanName;
  }

  if (typeof body.username === "string") {
    const cleanUsername = body.username.trim().toLowerCase().replace(/^@/, "");
    if (!USERNAME_REGEX.test(cleanUsername)) {
      return NextResponse.json(
        {
          error:
            "Username inválido. Use de 3 a 30 caracteres (letras minúsculas, números, _ ou -).",
        },
        { status: 400 }
      );
    }

    const [conflict] = await db
      .select({ id: users.id })
      .from(users)
      .where(
        and(eq(users.username, cleanUsername), ne(users.id, session.user.id))
      )
      .limit(1);

    if (conflict) {
      return NextResponse.json(
        { error: "Este @username já está em uso por outro jogador." },
        { status: 409 }
      );
    }

    updates.username = cleanUsername;
  }

  if (body.image === null || body.image === "") {
    updates.image = null;
  } else if (typeof body.image === "string") {
    const cleanImage = body.image.trim();
    if (!isValidProfileImageValue(cleanImage)) {
      return NextResponse.json(
        {
          error:
            "Imagem inválida. Escolha um avatar de classe ou envie uma foto PNG/JPG/WebP de até 250 KB.",
        },
        { status: 400 }
      );
    }
    updates.image = cleanImage;
  }

  if (typeof body.newPassword === "string" && body.newPassword.length > 0) {
    const newPassword = body.newPassword;
    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";

    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json(
        { error: "A nova senha deve ter entre 8 e 128 caracteres." },
        { status: 400 }
      );
    }

    if (currentUser.passwordHash) {
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Informe sua senha atual para definir uma nova senha." },
          { status: 400 }
        );
      }
      const valid = await verifyPassword(
        currentPassword,
        currentUser.passwordHash
      );
      if (!valid) {
        return NextResponse.json(
          { error: "A senha atual informada está incorreta." },
          { status: 400 }
        );
      }
    }

    updates.passwordHash = await hashPassword(newPassword);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "Nenhuma alteração enviada." },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, session.user.id))
    .returning({
      id: users.id,
      name: users.name,
      username: users.username,
      email: users.email,
      image: users.image,
      role: users.role,
      isVerifiedCreator: users.isVerifiedCreator,
    });

  return NextResponse.json({ user: updated });
}
