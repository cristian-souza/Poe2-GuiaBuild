import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { consumeVerificationToken } from "@/lib/email-verification";

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, {
    namespace: "auth:verify-email",
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (limited) return limited;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 }
    );
  }

  const email = typeof body.email === "string" ? body.email : "";
  const token = typeof body.token === "string" ? body.token : "";

  const result = await consumeVerificationToken(email, token);

  if (!result.ok) {
    if (result.reason === "db_unavailable") {
      return NextResponse.json(
        { error: "Serviço de banco de dados indisponível no momento." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error:
          "Link de verificação inválido ou expirado. Solicite um novo e-mail de confirmação.",
      },
      { status: 400 }
    );
  }

  return NextResponse.json({ verified: true }, { status: 200 });
}
