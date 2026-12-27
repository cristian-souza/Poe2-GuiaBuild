import { resolve4 as dnsResolve4, resolveMx as dnsResolveMx } from "node:dns/promises";

const EMAIL_FORMAT_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const MAX_EMAIL_LENGTH = 160;
const DNS_TIMEOUT_MS = 3000;

const DEFINITIVE_DNS_ERRORS = new Set([
  "ENOTFOUND",
  "ENODATA",
  "EBADNAME",
  "EBADQUERY",
]);

/**
 * Lista curada dos provedores de e-mail descartável/temporário mais comuns.
 */
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "10minutemail.com",
  "10minutemail.net",
  "20minutemail.com",
  "33mail.com",
  "anonbox.net",
  "burnermail.io",
  "crazymailing.com",
  "deadaddress.com",
  "dispostable.com",
  "dropmail.me",
  "emailondeck.com",
  "fakeinbox.com",
  "fakemailgenerator.com",
  "getairmail.com",
  "getnada.com",
  "grr.la",
  "guerrillamail.biz",
  "guerrillamail.com",
  "guerrillamail.de",
  "guerrillamail.info",
  "guerrillamail.net",
  "guerrillamail.org",
  "guerrillamailblock.com",
  "harakirimail.com",
  "inboxalias.com",
  "incognitomail.org",
  "jetable.org",
  "mailcatch.com",
  "maildrop.cc",
  "mailexpire.com",
  "mailinator.com",
  "mailinator.net",
  "mailinator2.com",
  "mailnesia.com",
  "mailnull.com",
  "mailscrap.com",
  "mintemail.com",
  "moakt.com",
  "mohmal.com",
  "mt2015.com",
  "mytemp.email",
  "nada.email",
  "nowmymail.com",
  "pokemail.net",
  "sharklasers.com",
  "spam4.me",
  "spambox.us",
  "spamex.com",
  "spamgourmet.com",
  "spamherelots.com",
  "temp-mail.io",
  "temp-mail.org",
  "tempail.com",
  "tempmail.com",
  "tempmail.net",
  "tempmailo.com",
  "throwawaymail.com",
  "tmpmail.net",
  "tmpmail.org",
  "trashmail.com",
  "trashmail.de",
  "trashmail.me",
  "trashmail.net",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
]);

export type EmailValidationResult =
  | { valid: true; email: string }
  | {
      valid: false;
      reason: "invalid_format" | "disposable_domain" | "invalid_domain";
      message: string;
    };

export interface EmailValidationOptions {
  resolveMx?: (domain: string) => Promise<unknown[]>;
  resolve4?: (domain: string) => Promise<string[]>;
  timeoutMs?: number;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isDisposableEmailDomain(domain: string): boolean {
  const clean = domain.trim().toLowerCase();
  if (!clean) return false;
  if (DISPOSABLE_EMAIL_DOMAINS.has(clean)) return true;

  const parts = clean.split(".");
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join(".");
    if (DISPOSABLE_EMAIL_DOMAINS.has(parent)) return true;
  }
  return false;
}

function getErrorCode(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code?: unknown }).code;
    if (typeof code === "string") return code;
  }
  return "";
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(Object.assign(new Error("DNS timeout"), { code: "ETIMEOUT" }));
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function validateEmailForSignup(
  rawEmail: string,
  options?: EmailValidationOptions
): Promise<EmailValidationResult> {
  const email = normalizeEmail(rawEmail);

  if (
    !email ||
    email.length > MAX_EMAIL_LENGTH ||
    !EMAIL_FORMAT_REGEX.test(email) ||
    email.includes("..")
  ) {
    return {
      valid: false,
      reason: "invalid_format",
      message: "Informe um endereço de e-mail válido.",
    };
  }

  const atIndex = email.lastIndexOf("@");
  const domain = email.slice(atIndex + 1);
  const tld = domain.split(".").pop() ?? "";
  if (tld.length < 2 || !/^[a-z]+$/i.test(tld)) {
    return {
      valid: false,
      reason: "invalid_format",
      message: "Informe um endereço de e-mail válido.",
    };
  }

  if (isDisposableEmailDomain(domain)) {
    return {
      valid: false,
      reason: "disposable_domain",
      message:
        "E-mails temporários ou descartáveis não são permitidos. Use um e-mail pessoal real.",
    };
  }

  const resolveMx = options?.resolveMx ?? dnsResolveMx;
  const resolve4 = options?.resolve4 ?? dnsResolve4;
  const timeoutMs = options?.timeoutMs ?? DNS_TIMEOUT_MS;

  try {
    const mxRecords = await withTimeout(resolveMx(domain), timeoutMs);
    if (Array.isArray(mxRecords) && mxRecords.length > 0) {
      return { valid: true, email };
    }
  } catch (err) {
    const code = getErrorCode(err);
    if (!DEFINITIVE_DNS_ERRORS.has(code)) {
      // Erro transitório de rede/DNS (ex.: ETIMEOUT, SERVFAIL): fail-open controlado
      return { valid: true, email };
    }
  }

  // RFC 5321: fallback para registro A quando o domínio não publica MX explícito
  try {
    const aRecords = await withTimeout(resolve4(domain), timeoutMs);
    if (Array.isArray(aRecords) && aRecords.length > 0) {
      return { valid: true, email };
    }
  } catch (err) {
    const code = getErrorCode(err);
    if (!DEFINITIVE_DNS_ERRORS.has(code)) {
      return { valid: true, email };
    }
  }

  return {
    valid: false,
    reason: "invalid_domain",
    message:
      "O domínio deste e-mail não parece existir ou não recebe mensagens. Verifique se digitou corretamente.",
  };
}
