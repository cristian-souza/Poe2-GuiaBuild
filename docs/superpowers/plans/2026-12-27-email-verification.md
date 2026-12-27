# Validação de E-mail e Verificação Real de Contas — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar validação real de e-mail no cadastro (formato, bloqueio de descartáveis e DNS MX), envio real de e-mail de confirmação via Resend com token de uso único (24h), bloqueio de login até confirmação e selo de conta verificada no perfil.

**Architecture:** Reutiliza as tabelas já existentes `users.email_verified` e `verification_tokens` do Drizzle/PostgreSQL, adiciona módulos puros em `src/lib/` para validação de e-mail, tokens com hash SHA-256 e envio via API REST do Resend, e conecta esses módulos às rotas de API de autenticação, ao `src/auth.ts` (Auth.js v5) e às páginas `/entrar`, `/verificar-email` e `/perfil`.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript 5, Auth.js v5 (`next-auth`), Drizzle ORM, PostgreSQL (Supabase), Resend REST API, Node `node:crypto`, `node:dns/promises` e `node:test` (`npx tsx --test`).

**Spec:** [2026-12-27-email-verification-design.md](file:///g:/Projetos/Poe2-GuiaBuild/docs/superpowers/specs/2026-12-27-email-verification-design.md)

## Global Constraints

- Toda cópia de interface, erros de API e conteúdo de e-mail deve estar em Português do Brasil (`pt-BR`).
- Não adicionar pacotes npm novos; usar `fetch` nativo para Resend e módulos nativos do Node (`node:crypto`, `node:dns/promises`).
- Nunca comitar `.env.local` ou chaves reais de API; apenas placeholders em `.env.example`.
- Tokens de verificação devem ser salvos como hash SHA-256 em `verification_tokens.token`, nunca em texto puro, com TTL de 24 horas e uso único.
- `npm run typecheck` e `npm run lint` devem passar sem erros ao final.

## Review Focus

- **Token reutilizado ou expirado (>24h):** clicar no link duas vezes ou após 24h deve retornar erro claro (`invalid_or_expired`) e oferecer botão de reenvio em `/verificar-email`. (Testado na Task 2)
- **Domínio inexistente vs erro transitório de DNS:** domínio sem registros MX/A (`ENOTFOUND`/`ENODATA`) deve ser rejeitado no cadastro; erro transitório de rede (`ETIMEOUT`/`SERVFAIL`) deve falhar de forma segura sem bloquear usuários válidos. (Testado na Task 1)
- **Senha incorreta em conta não verificada:** `Credentials.authorize` deve validar `passwordHash` antes de checar `emailVerified`, impedindo enumeração de contas não verificadas. (Testado na Task 3)
- **Abuso de reenvio / enumeração de e-mails:** `POST /api/auth/resend-verification` deve aplicar rate limit (3 req / 15 min) e retornar HTTP 200 genérico tanto para e-mails inexistentes quanto para já verificados. (Testado na Task 3)
- **Falha da API do Resend durante envio:** erro HTTP do Resend (ex.: 403 de domínio não verificado ou 5xx) deve ser tratado de forma limpa, logado no servidor e retornar mensagem amigável sem travar a UI. (Testado na Task 2)

---

### Task 1: Validação real de e-mail (formato, descartáveis e DNS MX)

**Files:**
- Create: `src/lib/email-validation.ts`
- Test: `src/lib/__tests__/email-validation.test.ts`

**Interfaces:**
- Consumes: nenhum módulo interno.
- Produces:
  - `normalizeEmail(raw: string): string`
  - `isDisposableEmailDomain(domain: string): boolean`
  - `EmailValidationResult = { valid: true; email: string } | { valid: false; reason: "invalid_format" | "disposable_domain" | "invalid_domain"; message: string }`
  - `validateEmailForSignup(rawEmail: string, options?: { resolveMx?: (domain: string) => Promise<unknown[]>; resolve4?: (domain: string) => Promise<string[]> }): Promise<EmailValidationResult>`

- [ ] **Step 1: Escrever os testes unitários em `src/lib/__tests__/email-validation.test.ts`**

Cobrir:
- `normalizeEmail("  User@Example.COM  ")` retorna `"user@example.com"`.
- Rejeita formato inválido (`"sem-arroba"`, `"a@b"`, e-mail > 160 chars) com `reason: "invalid_format"`.
- Rejeita domínio descartável conhecido (`"teste@mailinator.com"`, `"teste@10minutemail.com"`, `"teste@guerrillamail.com"`) com `reason: "disposable_domain"`.
- Aceita domínio válido quando `resolveMx` retorna registros não vazios.
- Rejeita domínio inexistente quando `resolveMx` e `resolve4` lançam `ENOTFOUND` ou `ENODATA` com `reason: "invalid_domain"`.
- Aceita (fail-open) quando DNS lança erro transitório (`ETIMEOUT` / `SERVFAIL`).

- [ ] **Step 2: Rodar os testes para confirmar falha inicial**

Run: `npx tsx --test src/lib/__tests__/email-validation.test.ts`  
Expected: FAIL (módulo `../email-validation` não encontrado).

- [ ] **Step 3: Implementar `src/lib/email-validation.ts`**

Implementar `normalizeEmail`, lista curada `DISPOSABLE_EMAIL_DOMAINS` (Set com os principais provedores temporários), `isDisposableEmailDomain` (checando domínio exato e subdomínios) e `validateEmailForSignup` usando `dns.resolveMx` com fallback para `dns.resolve4` (RFC 5321 permite fallback para registro A quando não há MX) e timeout de 3000ms.

- [ ] **Step 4: Rodar os testes para confirmar aprovação**

Run: `npx tsx --test src/lib/__tests__/email-validation.test.ts`  
Expected: PASS em todos os casos.

- [ ] **Step 5: Commit**

```bash
git add src/lib/email-validation.ts src/lib/__tests__/email-validation.test.ts
git commit -m "feat(auth): adiciona validação real de e-mail com bloqueio de descartáveis e checagem DNS MX"
```

---

### Task 2: Serviço de envio via Resend e gestão de tokens de verificação (hash SHA-256)

**Files:**
- Create: `src/lib/email-service.ts`
- Create: `src/lib/email-verification.ts`
- Test: `src/lib/__tests__/email-verification.test.ts`
- Modify: `.env.example`
- Modify: `.env.local` (não comitar — apenas adicionar `RESEND_API_KEY` e `RESEND_FROM_EMAIL` localmente)

**Interfaces:**
- Consumes: `@/db`, `@/db/schema` (`verificationTokens`, `users`).
- Produces:
  - Em `src/lib/email-service.ts`:
    - `SendVerificationEmailParams = { to: string; name?: string | null; verificationUrl: string }`
    - `SendEmailResult = { ok: true; id: string; mode: "resend" | "dev-log" } | { ok: false; error: string; statusCode?: number }`
    - `sendVerificationEmail(params: SendVerificationEmailParams, deps?: { fetchImpl?: typeof fetch; apiKey?: string; fromEmail?: string; nodeEnv?: string }): Promise<SendEmailResult>`
  - Em `src/lib/email-verification.ts`:
    - `VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000`
    - `generateVerificationToken(): { rawToken: string; tokenHash: string }`
    - `hashVerificationToken(rawToken: string): string`
    - `getAppBaseUrl(): string`
    - `buildVerificationUrl(email: string, rawToken: string): string`
    - `createVerificationTokenForEmail(email: string): Promise<{ rawToken: string; expires: Date }>`
    - `consumeVerificationToken(email: string, rawToken: string): Promise<{ ok: true } | { ok: false; reason: "invalid_or_expired" | "db_unavailable" }>`

- [ ] **Step 1: Escrever testes unitários em `src/lib/__tests__/email-verification.test.ts`**

Cobrir:
- `generateVerificationToken()` gera `rawToken` hex de 64 chars e `tokenHash` igual a `hashVerificationToken(rawToken)` (e diferente de `rawToken`).
- `buildVerificationUrl("user@example.com", "abc123")` gera URL com `/verificar-email?token=abc123&email=user%40example.com`.
- `sendVerificationEmail` com `fetchImpl` mockado envia `POST https://api.resend.com/emails` com header `Authorization: Bearer <key>`, `to`, `from`, `subject` em pt-BR, `html` contendo `verificationUrl` e retorna `{ ok: true, id, mode: "resend" }`.
- `sendVerificationEmail` retorna `{ ok: false, error, statusCode: 403 }` quando Resend responde erro HTTP (ex.: 403/500).
- `sendVerificationEmail` sem `apiKey` em `nodeEnv: "development"` retorna `{ ok: true, mode: "dev-log" }` e em `nodeEnv: "production"` retorna `{ ok: false }`.

- [ ] **Step 2: Rodar os testes para confirmar falha inicial**

Run: `npx tsx --test src/lib/__tests__/email-verification.test.ts`  
Expected: FAIL (módulos não encontrados).

- [ ] **Step 3: Implementar `src/lib/email-service.ts` e `src/lib/email-verification.ts`**

- `email-service.ts`: template HTML limpo e responsivo com identidade visual escura/dourada do PoE2 GuiaBuild (`#12121f`, `#f2bf43`), botão "Confirmar minha conta", link em texto plano de fallback e aviso de expiração em 24h; escape HTML para `name`.
- `email-verification.ts`: usa `randomBytes(32).toString("hex")` e `createHash("sha256")`; `createVerificationTokenForEmail` remove tokens anteriores do mesmo `identifier` (normalizado) antes de inserir o novo em `verification_tokens`; `consumeVerificationToken` busca por `identifier` + `tokenHash`, verifica `expires > new Date()`, marca `users.emailVerified = new Date()` e deleta o token (tudo dentro de transação ou sequência segura com remoção garantida).
- Atualizar `.env.example` com `RESEND_API_KEY=""` e `RESEND_FROM_EMAIL="PoE2 GuiaBuild <onboarding@resend.dev>"`.
- Atualizar `.env.local` com a chave `RESEND_API_KEY` informada pelo usuário e `RESEND_FROM_EMAIL="PoE2 GuiaBuild <onboarding@resend.dev>"`.

- [ ] **Step 4: Rodar os testes para confirmar aprovação**

Run: `npx tsx --test src/lib/__tests__/email-verification.test.ts`  
Expected: PASS em todos os casos.

- [ ] **Step 5: Commit (excluindo `.env.local`)**

```bash
git add src/lib/email-service.ts src/lib/email-verification.ts src/lib/__tests__/email-verification.test.ts .env.example
git commit -m "feat(auth): adiciona serviço de e-mail via Resend e tokens de verificação com hash SHA-256"
```

---

### Task 3: Endpoints de cadastro, verificação, reenvio e bloqueio no Auth.js v5

**Files:**
- Modify: `src/app/api/auth/register/route.ts`
- Create: `src/app/api/auth/verify-email/route.ts`
- Create: `src/app/api/auth/resend-verification/route.ts`
- Modify: `src/auth.ts`
- Modify: `src/types/next-auth.d.ts`

**Interfaces:**
- Consumes:
  - `validateEmailForSignup`, `normalizeEmail` de `@/lib/email-validation`
  - `createVerificationTokenForEmail`, `consumeVerificationToken`, `buildVerificationUrl` de `@/lib/email-verification`
  - `sendVerificationEmail` de `@/lib/email-service`
  - `enforceRateLimit` de `@/lib/rate-limit`
- Produces:
  - `POST /api/auth/register` → `201 { user, requiresVerification: true, emailSent: boolean, warning?: string }`
  - `POST /api/auth/verify-email` (body `{ email, token }`) → `200 { verified: true }` | `400 { error }`
  - `POST /api/auth/resend-verification` (body `{ email }`) → `200 { sent: true, message: string }` (resposta genérica anti-enumeração, rate limit 3/15min)
  - `Credentials.authorize` em `src/auth.ts`: valida senha primeiro; se `!user.emailVerified`, lança `EmailNotVerifiedError` (`CredentialsSignin` com `code = "email_not_verified"`).
  - `Session["user"]["emailVerified"]: boolean` em `src/types/next-auth.d.ts`.

- [ ] **Step 1: Atualizar `src/types/next-auth.d.ts` e `src/auth.ts`**

- Adicionar `emailVerified?: boolean` em `User` e `Session["user"]`.
- Em `src/auth.ts`:
  - Definir `class EmailNotVerifiedError extends CredentialsSignin { code = "email_not_verified"; }`.
  - Em `authorize()`, manter a verificação de senha (`verifyPassword`) ANTES de checar `if (!user.emailVerified) throw new EmailNotVerifiedError();`.
  - Retornar `emailVerified: Boolean(user.emailVerified)` do `authorize()` e propagar em `jwt` e `session`.
  - No callback `signIn({ user, account })`: quando `account?.provider !== "credentials"` e `user?.email`, garantir que `users.emailVerified` seja atualizado para `new Date()` se estiver `null`.

- [ ] **Step 2: Atualizar `src/app/api/auth/register/route.ts`**

- Substituir a checagem simples de regex por `await validateEmailForSignup(rawEmail)`.
- Manter criação do usuário com `emailVerified: null`.
- Após criar o usuário, chamar `createVerificationTokenForEmail(email)`, `buildVerificationUrl(email, rawToken)` e `sendVerificationEmail({ to: email, name, verificationUrl })`.
- Retornar `201` com `{ user: created, requiresVerification: true, emailSent: emailResult.ok, ...(emailResult.ok ? {} : { warning: "Conta criada, mas não foi possível enviar o e-mail agora. Tente reenviar em instantes." }) }`.

- [ ] **Step 3: Criar `src/app/api/auth/verify-email/route.ts` e `src/app/api/auth/resend-verification/route.ts`**

- `verify-email/route.ts`: aplica rate limit (`auth:verify-email`, 10 req / 15 min), valida `email` e `token` (64 chars hex), chama `consumeVerificationToken(email, token)` e retorna `200 { verified: true }` ou `400 { error: "Link de verificação inválido ou expirado. Solicite um novo e-mail de confirmação." }`.
- `resend-verification/route.ts`: aplica rate limit (`auth:resend-verification`, 3 req / 15 min), valida formato do e-mail; busca usuário por `email`; se existir e `passwordHash` estiver presente e `!emailVerified`, cria novo token e envia e-mail via `sendVerificationEmail`; sempre retorna `200 { sent: true, message: "Se existir uma conta pendente para este e-mail, enviamos um novo link de confirmação." }`.

- [ ] **Step 4: Validar tipagem e lint**

Run: `npm run typecheck; npm run lint`  
Expected: ambos concluem com exit code 0.

- [ ] **Step 5: Commit**

```bash
git add src/auth.ts src/types/next-auth.d.ts src/app/api/auth/register/route.ts src/app/api/auth/verify-email/route.ts src/app/api/auth/resend-verification/route.ts
git commit -m "feat(auth): exige verificação de e-mail no login e adiciona endpoints de confirmação e reenvio"
```

---

### Task 4: Interface de verificação (`/verificar-email`), fluxo no `/entrar` e badge no `/perfil`

**Files:**
- Create: `src/app/verificar-email/page.tsx`
- Create: `src/components/auth/verify-email-client.tsx`
- Modify: `src/app/entrar/page.tsx`
- Modify: `src/components/auth/auth-form-client.tsx`
- Modify: `src/app/perfil/page.tsx`
- Modify: `src/components/profile/profile-dashboard-client.tsx`

**Interfaces:**
- Consumes:
  - `POST /api/auth/register` (`requiresVerification`, `emailSent`, `warning`)
  - `POST /api/auth/verify-email` (`{ email, token }`)
  - `POST /api/auth/resend-verification` (`{ email }`)
  - `signIn("credentials", ...)` retornando `code === "email_not_verified"`
- Produces:
  - Página `/verificar-email` que confirma o token automaticamente, mostra estado de carregamento/sucesso/erro e permite reenviar o link.
  - Fluxo atualizado em `/entrar` com estado pós-cadastro "Verifique seu e-mail", tratamento de `?verificado=1` e botão inline de reenvio quando login é bloqueado por `email_not_verified`.
  - Badge `E-mail verificado` no cabeçalho de `/perfil` quando `users.emailVerified` estiver preenchido.

- [ ] **Step 1: Criar `src/components/auth/verify-email-client.tsx` e `src/app/verificar-email/page.tsx`**

- `page.tsx` lê `searchParams` (`token`, `email`) e renderiza `VerifyEmailClient` dentro do mesmo card visual escuro/dourado de `/entrar`.
- `VerifyEmailClient`:
  - Se `token` e `email` presentes, chama `POST /api/auth/verify-email` uma única vez (protegido por `useRef` contra double-invoke do StrictMode).
  - Em sucesso: exibe ícone verde, mensagem "Conta verificada com sucesso!" e botão "Ir para o Login" (`/entrar?verificado=1`).
  - Em erro/expirado ou parâmetros ausentes: exibe aviso claro e formulário com campo de e-mail (pré-preenchido se veio na URL) + botão "Reenviar e-mail de verificação" chamando `POST /api/auth/resend-verification`.

- [ ] **Step 2: Atualizar `src/app/entrar/page.tsx` e `src/components/auth/auth-form-client.tsx`**

- `entrar/page.tsx`: ler `verificado` de `searchParams` e passar `initialSuccess` ("E-mail verificado com sucesso! Agora você pode entrar na sua conta.") para `AuthFormClient`.
- `auth-form-client.tsx`:
  - No cadastro (`mode === "register"`): ao receber `res.ok`, **não** chamar `signIn`; exibir estado `pendingVerificationEmail` mostrando o e-mail cadastrado, instruções para checar Caixa de Entrada/Spam, eventual `warning` se `emailSent === false`, botão **Reenviar e-mail** (com cooldown de 60s) e botão **Voltar para Entrar**.
  - No login (`mode === "login"`): checar `signInRes?.code === "email_not_verified"`; se verdadeiro, exibir alerta específico ("Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada ou reenvie o link abaixo.") e botão inline para chamar `POST /api/auth/resend-verification` com o e-mail digitado.

- [ ] **Step 3: Atualizar `src/app/perfil/page.tsx` e `src/components/profile/profile-dashboard-client.tsx`**

- Selecionar `emailVerified: users.emailVerified` na query de `/perfil`, incluir `emailVerified: Boolean(dbUser.emailVerified)` em `ProfileUserData` e renderizar um badge discreto `E-mail verificado` (com ícone `BadgeCheck` / `MailCheck`) ao lado do e-mail no cabeçalho do perfil.

- [ ] **Step 4: Verificação final completa**

Run:
1. `npx tsx --test src/lib/__tests__/email-validation.test.ts src/lib/__tests__/email-verification.test.ts`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run build`
Expected: todos os testes, typecheck, lint e build de produção passam sem erros.

- [ ] **Step 5: Commit**

```bash
git add src/app/verificar-email/page.tsx src/components/auth/verify-email-client.tsx src/app/entrar/page.tsx src/components/auth/auth-form-client.tsx src/app/perfil/page.tsx src/components/profile/profile-dashboard-client.tsx
git commit -m "feat(ui): adiciona página /verificar-email, fluxo de confirmação no /entrar e selo no perfil"
```
