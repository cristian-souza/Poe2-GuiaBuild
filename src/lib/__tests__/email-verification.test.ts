import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildVerificationUrl,
  consumeVerificationToken,
  generateVerificationToken,
  hashVerificationToken,
  isEmailVerificationEnabled,
  shouldMarkOAuthEmailVerified,
} from "../email-verification";
import { sendVerificationEmail } from "../email-service";

describe("email-verification tokens & URL", () => {
  it("ativa exigência de verificação por e-mail apenas quando REQUIRE_EMAIL_VERIFICATION=true", () => {
    assert.equal(isEmailVerificationEnabled("true"), true);
    assert.equal(isEmailVerificationEnabled(" TRUE "), true);
    assert.equal(isEmailVerificationEnabled("false"), false);
    assert.equal(isEmailVerificationEnabled(""), false);
    assert.equal(isEmailVerificationEnabled(undefined), false);
  });

  it("gera token aleatório hex de 64 caracteres e hash SHA-256 diferente do token puro", () => {
    const first = generateVerificationToken();
    const second = generateVerificationToken();

    assert.match(first.rawToken, /^[a-f0-9]{64}$/);
    assert.match(first.tokenHash, /^[a-f0-9]{64}$/);
    assert.notEqual(first.rawToken, first.tokenHash);
    assert.equal(first.tokenHash, hashVerificationToken(first.rawToken));
    assert.notEqual(first.rawToken, second.rawToken);
  });

  it("monta URL de verificação corretamente com email normalizado e codificado", () => {
    const url = buildVerificationUrl(
      "  Exilado+PoE2@Example.COM ",
      "deadbeef1234",
      "https://poe2guiabuild.com.br/"
    );
    assert.equal(
      url,
      "https://poe2guiabuild.com.br/verificar-email?token=deadbeef1234&email=exilado%2Bpoe2%40example.com"
    );
  });
});

describe("email-service (Resend)", () => {
  it("envia e-mail via API REST do Resend com cabeçalho Bearer e conteúdo em pt-BR", async () => {
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;

    const fakeFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedInit = init;
      return new Response(JSON.stringify({ id: "re_email_123" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const result = await sendVerificationEmail(
      {
        to: "jogador@example.com",
        name: "Exilado <script>alert(1)</script>",
        verificationUrl: "https://poe2guiabuild.com.br/verificar-email?token=abc&email=jogador%40example.com",
      },
      {
        fetchImpl: fakeFetch,
        apiKey: "re_test_key",
        fromEmail: "PoE2 GuiaBuild <onboarding@resend.dev>",
        nodeEnv: "production",
      }
    );

    assert.deepEqual(result, { ok: true, id: "re_email_123", mode: "resend" });
    assert.equal(capturedUrl, "https://api.resend.com/emails");
    assert.equal(capturedInit?.method, "POST");
    const headers = capturedInit?.headers as Record<string, string>;
    assert.equal(headers.Authorization, "Bearer re_test_key");

    const body = JSON.parse(String(capturedInit?.body)) as {
      from: string;
      to: string[];
      subject: string;
      html: string;
      text: string;
    };
    assert.equal(body.from, "PoE2 GuiaBuild <onboarding@resend.dev>");
    assert.deepEqual(body.to, ["jogador@example.com"]);
    assert.ok(body.html.includes("https://poe2guiabuild.com.br/verificar-email?token=abc&amp;email=jogador%40example.com"));
    assert.ok(!body.html.includes("<script>"));
    assert.ok(body.text.includes("https://poe2guiabuild.com.br/verificar-email?token=abc&email=jogador%40example.com"));
  });

  it("retorna erro estruturado quando a API do Resend responde 403", async () => {
    const fakeFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({ message: "You can only send testing emails to your own email address." }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );

    const result = await sendVerificationEmail(
      {
        to: "outro@example.com",
        name: "Outro",
        verificationUrl: "https://poe2guiabuild.com.br/verificar-email?token=abc",
      },
      {
        fetchImpl: fakeFetch,
        apiKey: "re_test_key",
        fromEmail: "PoE2 GuiaBuild <onboarding@resend.dev>",
        nodeEnv: "production",
      }
    );

    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.statusCode, 403);
      assert.ok(result.error.includes("testing emails"));
    }
  });

  it("usa fallback dev-log sem apiKey em development e falha em production", async () => {
    const devResult = await sendVerificationEmail(
      {
        to: "dev@example.com",
        name: "Dev",
        verificationUrl: "http://localhost:3000/verificar-email?token=abc",
      },
      { apiKey: "", nodeEnv: "development" }
    );
    assert.equal(devResult.ok, true);
    if (devResult.ok) {
      assert.equal(devResult.mode, "dev-log");
    }

    const prodResult = await sendVerificationEmail(
      {
        to: "prod@example.com",
        name: "Prod",
        verificationUrl: "https://poe2guiabuild.com.br/verificar-email?token=abc",
      },
      { apiKey: "", nodeEnv: "production" }
    );
    assert.equal(prodResult.ok, false);
  });
});

describe("oauth email verification gate", () => {
  it("autoriza marcação apenas para Google (email_verified=true) e Discord (verified=true)", () => {
    assert.equal(
      shouldMarkOAuthEmailVerified("google", { email_verified: true }),
      true
    );
    assert.equal(
      shouldMarkOAuthEmailVerified("google", { email_verified: false }),
      false
    );
    assert.equal(shouldMarkOAuthEmailVerified("google", undefined), false);

    assert.equal(
      shouldMarkOAuthEmailVerified("discord", { verified: true }),
      true
    );
    assert.equal(
      shouldMarkOAuthEmailVerified("discord", { verified: false }),
      false
    );
    assert.equal(
      shouldMarkOAuthEmailVerified("credentials", { email_verified: true }),
      false
    );
  });
});

describe("consumeVerificationToken (transacional e uso único)", () => {
  it("rejeita token com formato inválido sem acessar o banco", async () => {
    let txCalled = false;
    const fakeDb = {
      transaction: async () => {
        txCalled = true;
        return { ok: true as const };
      },
    };
    const res = await consumeVerificationToken("user@example.com", "curto", fakeDb as never);
    assert.deepEqual(res, { ok: false, reason: "invalid_or_expired" });
    assert.equal(txCalled, false);
  });

  it("executa delete + update dentro de uma transação e falha se nenhum usuário for atualizado", async () => {
    const validToken = "a".repeat(64);
    let txCalls = 0;

    const makeFakeDb = (deletedCount: number, updatedUsersCount: number) => ({
      transaction: async <T,>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
        txCalls += 1;
        const tx = {
          delete: () => ({
            where: () => ({
              returning: async () =>
                Array.from({ length: deletedCount }, () => ({ identifier: "x" })),
            }),
          }),
          update: () => ({
            set: () => ({
              where: () => ({
                returning: async () =>
                  Array.from({ length: updatedUsersCount }, () => ({ id: "u1" })),
              }),
            }),
          }),
        };
        return fn(tx);
      },
    });

    const expiredRes = await consumeVerificationToken(
      "user@example.com",
      validToken,
      makeFakeDb(0, 1) as never
    );
    assert.deepEqual(expiredRes, { ok: false, reason: "invalid_or_expired" });

    const missingUserRes = await consumeVerificationToken(
      "user@example.com",
      validToken,
      makeFakeDb(1, 0) as never
    );
    assert.deepEqual(missingUserRes, { ok: false, reason: "invalid_or_expired" });

    const okRes = await consumeVerificationToken(
      "user@example.com",
      validToken,
      makeFakeDb(1, 1) as never
    );
    assert.deepEqual(okRes, { ok: true });
    assert.equal(txCalls, 3);
  });
});
