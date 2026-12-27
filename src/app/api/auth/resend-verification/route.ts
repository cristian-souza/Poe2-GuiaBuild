import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { enforceRateLimit } from "@/lib/rate-limit";
import { normalizeEmail } from "@/lib/email-validation";
import {
  buildVerificationUrl,
  createVerificationTokenForEmail,
} from "@/lib/email-verification";
import { sendVerificationEmail } from "@/lib/email-service";

const GENERIC_SUCCESS_MESSAGE =
  "Se existir uma conta pendente para este e-mail, enviamos um novo link de confirmação.";

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, {
    namespace: "auth:resend-verification",
    limit: 3,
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

  const email =
    typeof body.email === "string" ? normalizeEmail(body.email) : "";

  if (!email || !email.includes("@") || email.length > 160) {
    return NextResponse.json(
      { error: "Informe um endereço de e-mail válido." },
      { status: 400 }
    );
  }

  try {
    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (user && user.email && user.passwordHash && !user.emailVerified) {
      const { rawToken } = await createVerificationTokenForEmail(user.email);
      const verificationUrl = buildVerificationUrl(user.email, rawToken);
      const emailResult = await sendVerificationEmail({
        to: user.email,
        name: user.name,
        verificationUrl,
      });

      if (!emailResult.ok) {
        return NextResponse.json(
          {
            error:
              "Não foi possível enviar o e-mail de confirmação no momento. Tente novamente em instantes.",
          },
          { status: 502 }
        );
      }
    }

    return NextResponse.json(
      { sent: true, message: GENERIC_SUCCESS_MESSAGE },
      { status: 200 }
    );
  } catch (err) {
    console.error("[resend-verification] erro ao reenviar e-mail:", err);
    return NextResponse.json(
      { error: "Erro ao processar o reenvio. Tente novamente." },
      { status: 500 }
    );
  }
}
