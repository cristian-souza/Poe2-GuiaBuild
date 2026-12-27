import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isAdminEmail,
  isPlainJsonObject,
  isUserAdmin,
  parseAdminEmails,
  validateSelfAdminMutation,
} from "../admin-auth";

describe("admin-auth", () => {
  it("normaliza e separa múltiplos e-mails de ADMIN_EMAILS", () => {
    const parsed = parseAdminEmails(
      " Admin@Example.COM , cristiansouza_dev@outlook.com ; , outro@teste.com "
    );
    assert.equal(parsed.has("admin@example.com"), true);
    assert.equal(parsed.has("cristiansouza_dev@outlook.com"), true);
    assert.equal(parsed.has("outro@teste.com"), true);
    assert.equal(parsed.size, 3);
  });

  it("identifica administradores por role=admin ou por e-mail VERIFICADO em ADMIN_EMAILS", () => {
    const envList = "cristiansouza_dev@outlook.com,cristiasouza_dev@outlook.com";

    assert.equal(isAdminEmail("CRISTIANSOUZA_DEV@OUTLOOK.COM", envList), true);
    assert.equal(isAdminEmail("normal@example.com", envList), false);

    assert.equal(isUserAdmin({ role: "admin", email: "any@example.com" }, "", true), true);
    assert.equal(
      isUserAdmin(
        { role: "user", email: "cristiansouza_dev@outlook.com", emailVerified: true },
        envList,
        true
      ),
      true
    );
    // Quando REQUIRE_EMAIL_VERIFICATION=true: e-mail em ADMIN_EMAILS sem emailVerified NÃO recebe promoção
    assert.equal(
      isUserAdmin(
        { role: "user", email: "cristiansouza_dev@outlook.com", emailVerified: false },
        envList,
        true
      ),
      false
    );
    assert.equal(
      isUserAdmin(
        { role: "user", email: "cristiansouza_dev@outlook.com", emailVerified: null },
        envList,
        true
      ),
      false
    );
    // Quando REQUIRE_EMAIL_VERIFICATION=false: conta existente em ADMIN_EMAILS é reconhecida normalmente
    assert.equal(
      isUserAdmin(
        { role: "user", email: "cristiansouza_dev@outlook.com", emailVerified: null },
        envList,
        false
      ),
      true
    );
    assert.equal(isUserAdmin({ role: "creator", email: "c@example.com", emailVerified: true }, envList, true), false);
    assert.equal(isUserAdmin({ role: "user", email: "u@example.com", emailVerified: true }, envList, true), false);
  });

  it("rejeita JSON null, arrays e primitivos em isPlainJsonObject", () => {
    assert.equal(isPlainJsonObject(null), false);
    assert.equal(isPlainJsonObject(undefined), false);
    assert.equal(isPlainJsonObject([]), false);
    assert.equal(isPlainJsonObject("texto"), false);
    assert.equal(isPlainJsonObject(123), false);
    assert.equal(isPlainJsonObject({ role: "admin" }), true);
  });

  it("bloqueia autoexclusão e autorebaixamento do próprio administrador", () => {
    const selfDelete = validateSelfAdminMutation("admin-1", "admin-1", {
      action: "delete",
    });
    assert.equal(selfDelete.allowed, false);

    const selfDemote = validateSelfAdminMutation("admin-1", "admin-1", {
      action: "update",
      nextRole: "user",
    });
    assert.equal(selfDemote.allowed, false);

    const selfKeepAdmin = validateSelfAdminMutation("admin-1", "admin-1", {
      action: "update",
      nextRole: "admin",
    });
    assert.equal(selfKeepAdmin.allowed, true);

    const selfBadgeOnly = validateSelfAdminMutation("admin-1", "admin-1", {
      action: "update",
    });
    assert.equal(selfBadgeOnly.allowed, true);

    const otherDelete = validateSelfAdminMutation("admin-1", "user-2", {
      action: "delete",
    });
    assert.equal(otherDelete.allowed, true);
  });
});
