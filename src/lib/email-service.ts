const RESEND_API_URL = "https://api.resend.com/emails";
const DEFAULT_FROM_EMAIL = "PoE2 GuiaBuild <onboarding@resend.dev>";

export interface SendVerificationEmailParams {
  to: string;
  name?: string | null;
  verificationUrl: string;
}

export type SendEmailResult =
  | { ok: true; id: string; mode: "resend" | "dev-log" }
  | { ok: false; error: string; statusCode?: number };

export interface SendEmailDeps {
  fetchImpl?: typeof fetch;
  apiKey?: string;
  fromEmail?: string;
  nodeEnv?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildVerificationEmailHtml(
  safeName: string,
  safeUrl: string
): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Confirme sua conta — PoE2 GuiaBuild</title>
  </head>
  <body style="margin:0;padding:0;background-color:#12121f;color:#e5e7eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#12121f;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#232333;border:1px solid rgba(255,255,255,0.1);border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 28px 20px;text-align:center;border-bottom:1px solid rgba(255,255,255,0.08);">
                <div style="display:inline-block;padding:8px 14px;border-radius:10px;background:linear-gradient(135deg,#f2bf43,#fc7c00);color:#12121f;font-weight:800;font-size:14px;letter-spacing:0.3px;">
                  PoE2 GuiaBuild
                </div>
                <h1 style="margin:16px 0 0;font-size:22px;line-height:1.3;color:#ffffff;font-weight:800;">
                  Confirme seu e-mail
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px;">
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#d1d5db;">
                  Olá, <strong style="color:#ffffff;">${safeName}</strong>!
                </p>
                <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#a9a9b8;">
                  Falta só um passo para ativar sua conta no <strong style="color:#ffffff;">PoE2 GuiaBuild</strong> e salvar, importar e publicar suas builds de Path of Exile 2.
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 22px;">
                  <tr>
                    <td style="border-radius:12px;background:linear-gradient(90deg,#f2bf43,#fc7c00);">
                      <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:800;color:#12121f;text-decoration:none;">
                        Confirmar minha conta
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 10px;font-size:12px;line-height:1.5;color:#94a3b8;">
                  Este link é de uso único e expira em <strong>24 horas</strong>. Se o botão não abrir, copie e cole o endereço abaixo no navegador:
                </p>
                <p style="margin:0 0 18px;padding:10px 12px;background-color:#171726;border:1px solid rgba(255,255,255,0.08);border-radius:8px;font-size:12px;line-height:1.4;word-break:break-all;color:#f2bf43;">
                  ${safeUrl}
                </p>
                <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
                  Se você não criou uma conta no PoE2 GuiaBuild, pode ignorar este e-mail com segurança.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildVerificationEmailText(name: string, url: string): string {
  return [
    `Olá, ${name}!`,
    "",
    "Confirme seu endereço de e-mail para ativar sua conta no PoE2 GuiaBuild:",
    url,
    "",
    "Este link é de uso único e expira em 24 horas.",
    "Se você não solicitou este cadastro, ignore esta mensagem.",
  ].join("\n");
}

export async function sendVerificationEmail(
  params: SendVerificationEmailParams,
  deps?: SendEmailDeps
): Promise<SendEmailResult> {
  const apiKey =
    deps?.apiKey !== undefined ? deps.apiKey : (process.env.RESEND_API_KEY ?? "");
  const fromEmail =
    deps?.fromEmail || process.env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL;
  const nodeEnv = deps?.nodeEnv ?? process.env.NODE_ENV ?? "development";
  const fetchImpl = deps?.fetchImpl ?? fetch;

  const displayName = params.name?.trim() || "Exilado";

  if (!apiKey.trim()) {
    if (nodeEnv !== "production") {
      console.info(
        `[email-service:dev-log] RESEND_API_KEY ausente. Link de verificação para ${params.to}: ${params.verificationUrl}`
      );
      return { ok: true, id: "dev-log", mode: "dev-log" };
    }
    return {
      ok: false,
      error: "Serviço de envio de e-mail (RESEND_API_KEY) não configurado.",
    };
  }

  const html = buildVerificationEmailHtml(
    escapeHtml(displayName),
    escapeHtml(params.verificationUrl)
  );
  const text = buildVerificationEmailText(displayName, params.verificationUrl);

  try {
    const response = await fetchImpl(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.to],
        subject: "Confirme sua conta no PoE2 GuiaBuild",
        html,
        text,
      }),
      signal: AbortSignal.timeout(10000),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      error?: { message?: string };
    };

    if (!response.ok) {
      const errorMessage =
        payload.message ||
        payload.error?.message ||
        `Erro HTTP ${response.status} ao enviar e-mail via Resend.`;
      console.error("[email-service] falha no Resend:", {
        status: response.status,
        error: errorMessage,
      });
      return {
        ok: false,
        error: errorMessage,
        statusCode: response.status,
      };
    }

    return {
      ok: true,
      id: payload.id ?? "sent",
      mode: "resend",
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro de rede ao contatar o Resend.";
    console.error("[email-service] exceção ao enviar e-mail:", err);
    return {
      ok: false,
      error: message,
    };
  }
}
