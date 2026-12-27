import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isDisposableEmailDomain,
  normalizeEmail,
  validateEmailForSignup,
} from "../email-validation";

describe("email-validation", () => {
  it("normaliza espaços e converte para minúsculas", () => {
    assert.equal(normalizeEmail("  User.Name@Example.COM  "), "user.name@example.com");
  });

  it("rejeita formatos de e-mail inválidos ou longos demais", async () => {
    const invalidEmails = [
      "",
      "sem-arroba",
      "usuario@dominio",
      "@exemplo.com",
      "usuario@.com",
      "usuario@exemplo..com",
      `${"a".repeat(155)}@ex.com`,
    ];

    for (const email of invalidEmails) {
      const res = await validateEmailForSignup(email, {
        resolveMx: async () => [{ exchange: "mx.ex.com", priority: 10 }],
      });
      assert.equal(res.valid, false, `esperava rejeição para "${email}"`);
      if (!res.valid) {
        assert.equal(res.reason, "invalid_format");
      }
    }
  });

  it("identifica e bloqueia domínios de e-mail descartáveis (exato e subdomínio)", async () => {
    assert.equal(isDisposableEmailDomain("mailinator.com"), true);
    assert.equal(isDisposableEmailDomain("sub.mailinator.com"), true);
    assert.equal(isDisposableEmailDomain("gmail.com"), false);

    for (const email of [
      "bot@mailinator.com",
      "fake@10minutemail.com",
      "temp@guerrillamail.com",
      "throwaway@sub.yopmail.com",
    ]) {
      const res = await validateEmailForSignup(email, {
        resolveMx: async () => [{ exchange: "mx.fake.com", priority: 10 }],
      });
      assert.equal(res.valid, false);
      if (!res.valid) {
        assert.equal(res.reason, "disposable_domain");
      }
    }
  });

  it("aceita e-mail válido quando o domínio possui registros MX", async () => {
    const res = await validateEmailForSignup("Jogador@Gmail.com ", {
      resolveMx: async (domain) => {
        assert.equal(domain, "gmail.com");
        return [{ exchange: "gmail-smtp-in.l.google.com", priority: 5 }];
      },
    });
    assert.deepEqual(res, { valid: true, email: "jogador@gmail.com" });
  });

  it("rejeita domínio inexistente quando MX e A retornam ENOTFOUND/ENODATA", async () => {
    const makeErr = (code: string) => Object.assign(new Error(code), { code });

    const res = await validateEmailForSignup("alguem@dominio-inexistente.invalid", {
      resolveMx: async () => {
        throw makeErr("ENOTFOUND");
      },
      resolve4: async () => {
        throw makeErr("ENOTFOUND");
      },
    });
    assert.equal(res.valid, false);
    if (!res.valid) {
      assert.equal(res.reason, "invalid_domain");
    }

    const resNoData = await validateEmailForSignup("alguem@sem-mx.example", {
      resolveMx: async () => {
        throw makeErr("ENODATA");
      },
      resolve4: async () => {
        throw makeErr("ENODATA");
      },
    });
    assert.equal(resNoData.valid, false);
    if (!resNoData.valid) {
      assert.equal(resNoData.reason, "invalid_domain");
    }
  });

  it("aceita (fallback) quando MX retorna ENODATA mas existe registro A", async () => {
    const makeErr = (code: string) => Object.assign(new Error(code), { code });
    const res = await validateEmailForSignup("contato@empresa.com.br", {
      resolveMx: async () => {
        throw makeErr("ENODATA");
      },
      resolve4: async () => ["93.184.216.34"],
    });
    assert.deepEqual(res, { valid: true, email: "contato@empresa.com.br" });
  });

  it("permite cadastro (fail-open controlado) em erro transitório de DNS como ETIMEOUT/SERVFAIL", async () => {
    const makeErr = (code: string) => Object.assign(new Error(code), { code });
    const res = await validateEmailForSignup("player@outlook.com", {
      resolveMx: async () => {
        throw makeErr("ETIMEOUT");
      },
      resolve4: async () => {
        throw makeErr("SERVFAIL");
      },
    });
    assert.deepEqual(res, { valid: true, email: "player@outlook.com" });
  });
});
