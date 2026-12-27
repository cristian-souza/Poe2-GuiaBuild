# Dashboard Administrativo (`/admin`) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir um painel administrativo completo em `/admin` com APIs seguras em `/api/admin/*` para gerenciar contas cadastradas, builds publicadas, builds salvas e comentários, com atalho no cabeçalho exclusivo para administradores.

**Architecture:** Um módulo central `src/lib/admin-auth.ts` valida sessão + papel `admin` direto no PostgreSQL (com suporte a `ADMIN_EMAILS` para bootstrap) e bloqueia autoexclusão/autorebaixamento. As rotas `/api/admin/*` expõem operações de leitura/mutação validadas com rate limit, consumidas por `AdminDashboardClient` renderizado na rota Server Component `/admin`.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript 5, Auth.js v5, Drizzle ORM, PostgreSQL (Supabase), Tailwind CSS v4, `lucide-react`, `node:test` (`npx tsx --test`).

**Spec:** [2026-12-27-admin-dashboard-design.md](file:///g:/Projetos/Poe2-GuiaBuild/docs/superpowers/specs/2026-12-27-admin-dashboard-design.md)

## Global Constraints

- Toda interface, mensagens de erro e confirmação devem estar em Português do Brasil (`pt-BR`).
- Não alterar schema do banco nem exigir migrations novas; reutilizar `users`, `builds`, `user_saved_builds`, `build_votes` e `comments`.
- Toda rota `/api/admin/*` deve revalidar `requireAdminSession()` no banco antes de ler ou alterar dados.
- Nunca comitar `.env.local`; adicionar apenas placeholder `ADMIN_EMAILS=""` em `.env.example`.
- `npm run typecheck`, `npm run lint` e `npm run build` devem passar sem erros.

## Review Focus

- **Acesso não autorizado (`/admin` e `/api/admin/*`):** usuário deslogado recebe `401` na API / redirect para `/entrar?callbackUrl=/admin` na página; usuário logado não-admin recebe `403` na API / redirect para `/` na página, mesmo se manipular o cookie/UI. (Testado na Task 1)
- **Autoexclusão ou autorebaixamento do admin:** tentar deletar a própria conta ou trocar o próprio `role` para `"user"`/`"creator"` deve retornar `400` no backend e ficar desabilitado na UI. (Testado na Task 1)
- **Payloads inválidos nas mutações:** `role` fora de `["user","creator","admin"]`, `status` fora de `["published","draft"]`, `tierRank` fora de `["S","A","B","C"]` ou IDs inexistentes devem retornar `400`/`404` sem erro 500. (Testado na Task 2)
- **Revogação de admin em tempo real:** se o `role` de um usuário for rebaixado no banco enquanto o JWT antigo ainda está ativo, `requireAdminSession()` deve negar acesso imediatamente consultando `users` no banco. (Testado na Task 1)
- **Consistência da contagem e UI após mutações:** excluir uma conta, build ou comentário atualiza os cards de resumo e as listas sem precisar recarregar a página manualmente. (Verificado na Task 3)

---

### Task 1: Módulo de autorização administrativa (`src/lib/admin-auth.ts`) e configuração `ADMIN_EMAILS`

**Files:**
- Create: `src/lib/admin-auth.ts`
- Test: `src/lib/__tests__/admin-auth.test.ts`
- Modify: `.env.example`
- Modify: `.env.local` (não comitar — configurar `ADMIN_EMAILS`)

**Interfaces:**
- Consumes: `auth` de `@/auth`, `db` de `@/db`, `users` de `@/db/schema`.
- Produces:
  - `ADMIN_ROLES = ["user", "creator", "admin"] as const`
  - `UserRole = (typeof ADMIN_ROLES)[number]`
  - `parseAdminEmails(raw?: string): Set<string>`
  - `isAdminEmail(email?: string | null, rawEnv?: string): boolean`
  - `isUserAdmin(user: { role?: string | null; email?: string | null }, rawEnv?: string): boolean`
  - `validateSelfAdminMutation(actorId: string, targetId: string, mutation: { action: "delete" } | { action: "update"; nextRole?: string }): { allowed: true } | { allowed: false; error: string }`
  - `AdminSessionResult = { ok: true; admin: { id: string; email: string | null; name: string | null; role: string } } | { ok: false; status: 401 | 403 | 503; error: string }`
  - `requireAdminSession(): Promise<AdminSessionResult>`

- [ ] **Step 1: Escrever testes unitários em `src/lib/__tests__/admin-auth.test.ts`**

Cobrir:
- `parseAdminEmails` separa vírgulas, remove espaços e normaliza minúsculas.
- `isUserAdmin` aceita `role === "admin"`, aceita e-mail em `ADMIN_EMAILS`, rejeita `role === "user"` fora da lista.
- `validateSelfAdminMutation` bloqueia `delete` quando `actorId === targetId`, bloqueia `update` com `nextRole !== "admin"` quando `actorId === targetId`, permite alterar `isVerifiedCreator` na própria conta ou alterar/excluir terceiros.

- [ ] **Step 2: Rodar os testes para confirmar RED**

Run: `npx tsx --test src/lib/__tests__/admin-auth.test.ts`  
Expected: FAIL (`Cannot find module '../admin-auth'`).

- [ ] **Step 3: Implementar `src/lib/admin-auth.ts` e atualizar `.env.example` / `.env.local`**

- Implementar as funções puras e `requireAdminSession()` consultando `users` no banco por `session.user.id`. Se `isAdminEmail(dbUser.email)` for verdadeiro e `dbUser.role !== "admin"`, promover `users.role = "admin"` no banco.
- Adicionar `ADMIN_EMAILS=""` em `.env.example` e configurar `ADMIN_EMAILS="cristiansouza_dev@outlook.com,cristiasouza_dev@outlook.com"` em `.env.local`.

- [ ] **Step 4: Rodar os testes para confirmar GREEN**

Run: `npx tsx --test src/lib/__tests__/admin-auth.test.ts`  
Expected: PASS em todos os casos.

- [ ] **Step 5: Commit (excluindo `.env.local`)**

```bash
git add src/lib/admin-auth.ts src/lib/__tests__/admin-auth.test.ts .env.example
git commit -m "feat(admin): adiciona autorização administrativa no servidor com suporte a ADMIN_EMAILS"
```

---

### Task 2: Rotas REST administrativas (`/api/admin/*`)

**Files:**
- Create: `src/lib/admin-queries.ts` (consultas agregadas reutilizáveis entre `/admin` SSR e `GET /api/admin/overview`)
- Create: `src/app/api/admin/overview/route.ts`
- Create: `src/app/api/admin/users/[id]/route.ts`
- Create: `src/app/api/admin/builds/[id]/route.ts`
- Create: `src/app/api/admin/saved-builds/[id]/route.ts`
- Create: `src/app/api/admin/comments/[id]/route.ts`

**Interfaces:**
- Consumes: `requireAdminSession`, `validateSelfAdminMutation`, `ADMIN_ROLES` de `@/lib/admin-auth`; `enforceRateLimit` de `@/lib/rate-limit`; `db` e tabelas de `@/db/schema`.
- Produces:
  - `AdminOverviewPayload` (tipos compartilhados `AdminStats`, `AdminUserRow`, `AdminBuildRow`, `AdminSavedBuildRow`, `AdminCommentRow`) e `getAdminOverviewData()` em `src/lib/admin-queries.ts`.
  - `GET /api/admin/overview` → `200 AdminOverviewPayload`
  - `PATCH /api/admin/users/[id]` (body `{ role?, isVerifiedCreator?, emailVerified? }`) → `200 { user }`
  - `DELETE /api/admin/users/[id]` → `200 { deleted: true, id }`
  - `PATCH /api/admin/builds/[id]` (body `{ status?, isVerified?, tierRank? }`) → `200 { build }`
  - `DELETE /api/admin/builds/[id]` → `200 { deleted: true, id }`
  - `DELETE /api/admin/saved-builds/[id]` → `200 { deleted: true, id }`
  - `DELETE /api/admin/comments/[id]` → `200 { deleted: true, id }`

- [ ] **Step 1: Implementar `src/lib/admin-queries.ts`**

Consultar em paralelo (`Promise.all`):
- Contagens totais: `users`, `verifiedCreators`, `verifiedEmails`, `publishedBuilds`, `draftBuilds`, `savedBuilds`, `votes`, `comments`.
- Listas ordenadas por mais recentes (limite 200 cada):
  - `users` com contagem de builds publicadas e salvas.
  - `builds` (slug, titlePt, authorName, classId, ascendancyId, tierRank, buildType, status, isVerified, votesCount, updatedAt).
  - `userSavedBuilds` com join no `users` (nome/email do dono).
  - `comments` com join em `users` e `builds` (autor e título/slug da build).

- [ ] **Step 2: Criar as 5 rotas `/api/admin/*`**

- Todas chamam `requireAdminSession()` logo no início e retornam `status` 401/403/503 se falhar.
- Validar UUID para rotas de `builds`, `saved-builds` e `comments` (`UUID_REGEX`) antes de consultar o Postgres (evitando erro `22P02`).
- Em `PATCH /api/admin/users/[id]` e `DELETE /api/admin/users/[id]`, chamar `validateSelfAdminMutation()`.
- Em `PATCH /api/admin/builds/[id]`, validar `status` (`"published" | "draft"`), `tierRank` (`"S" | "A" | "B" | "C"`) e `isVerified` (boolean).

- [ ] **Step 3: Validar tipagem e lint**

Run: `npm run typecheck; npm run lint`  
Expected: exit code 0 em ambos.

- [ ] **Step 4: Commit**

```bash
git add src/lib/admin-queries.ts src/app/api/admin/overview/route.ts src/app/api/admin/users/[id]/route.ts src/app/api/admin/builds/[id]/route.ts src/app/api/admin/saved-builds/[id]/route.ts src/app/api/admin/comments/[id]/route.ts
git commit -m "feat(admin): cria endpoints REST protegidos para gestão de contas, builds e comentários"
```

---

### Task 3: Interface `/admin`, componente `AdminDashboardClient` e atalho no `SiteHeader`

**Files:**
- Create: `src/app/admin/page.tsx`
- Create: `src/components/admin/admin-dashboard-client.tsx`
- Modify: `src/components/layout/site-header.tsx`

**Interfaces:**
- Consumes: `requireAdminSession`, `isUserAdmin` de `@/lib/admin-auth`; `getAdminOverviewData`, `AdminOverviewPayload` de `@/lib/admin-queries`; rotas `/api/admin/*`.
- Produces:
  - Página `/admin` protegida no servidor (redireciona deslogado para `/entrar?callbackUrl=/admin` e não-admin para `/`).
  - Dashboard interativo com cards de resumo, 4 abas (Contas, Builds Publicadas, Builds Salvas, Comentários), busca/filtros, edição inline, confirmação de exclusão e botão de atualizar dados.
  - Link **Admin** visível no `SiteHeader` somente para administradores.

- [ ] **Step 1: Criar `src/components/admin/admin-dashboard-client.tsx` e `src/app/admin/page.tsx`**

- `page.tsx`: `export const dynamic = "force-dynamic"`, chama `requireAdminSession()`, redireciona conforme status, carrega `getAdminOverviewData()` e passa `initialData` + `currentAdminId` para `AdminDashboardClient`.
- `AdminDashboardClient`:
  - Cards de resumo no topo (Contas, Criadores Verificados, Builds Publicadas, Builds Salvas, Votos, Comentários) + botão **Atualizar**.
  - Aba **Contas**: busca por nome/username/e-mail + filtro por papel; seletor de papel (`Usuário`/`Criador`/`Admin`), toggle **Criador Verificado**, toggle **E-mail verificado** e botão **Excluir** (com confirmação inline "Confirmar / Cancelar" e desabilitado para a própria conta).
  - Aba **Builds Publicadas**: busca por título/autor/classe + filtro de status (`Todas`/`Publicadas`/`Rascunhos`); toggle **Publicar/Ocultar**, toggle **Verificada**, seletor de **Tier (`S`/`A`/`B`/`C`)**, link para abrir a build e botão **Excluir** com confirmação.
  - Aba **Builds Salvas**: busca por nome/dono/classe + botão **Excluir** com confirmação.
  - Aba **Comentários**: busca por texto/autor/build + botão **Excluir** com confirmação.

- [ ] **Step 2: Atualizar `src/components/layout/site-header.tsx`**

- Incluir `role: users.role` na consulta do usuário logado no cabeçalho, verificar `isUserAdmin({ role, email })` e exibir um botão discreto **Admin** (`/admin`) com ícone `Shield` apenas para administradores.

- [ ] **Step 3: Verificação final completa**

Run:
1. `npx tsx --test src/lib/__tests__/admin-auth.test.ts src/lib/__tests__/email-validation.test.ts src/lib/__tests__/email-verification.test.ts`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run build`
Expected: todos os testes, typecheck, lint e build de produção passam sem erros.

- [ ] **Step 4: Commit**

```bash
git add src/app/admin/page.tsx src/components/admin/admin-dashboard-client.tsx src/components/layout/site-header.tsx
git commit -m "feat(admin): adiciona dashboard /admin e atalho no cabeçalho para administradores"
```
