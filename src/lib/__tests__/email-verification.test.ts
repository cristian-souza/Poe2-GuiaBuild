import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildVerificationUrl,
  generateVerificationToken,
  hashVerificationToken,
} from "../email-verification";
import { sendVerificationEmail } from "../email-service";

describe("email-verification tokens & URL", () => {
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
