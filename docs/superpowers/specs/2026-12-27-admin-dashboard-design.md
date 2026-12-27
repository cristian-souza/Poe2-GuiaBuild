# Design: Dashboard Administrativo de Contas e Conteúdos (`/admin`)

**Data:** 2026-12-27  
**Status:** Aprovado pelo usuário

## Objetivo e Motivação
Fornecer um painel administrativo restrito no **PoE2 GuiaBuild** para acompanhar métricas da plataforma, gerenciar contas cadastradas (papéis, selo de criador verificado, verificação manual de e-mail e remoção) e moderar conteúdos (builds publicadas, builds salvas por usuários e comentários) sem precisar acessar o banco de dados diretamente.

## Metas, Não-Metas e Anti-Metas
- **Metas:**
  - Proteger `/admin` e todas as rotas `/api/admin/*` validando sessão + papel `admin` no servidor a cada requisição.
  - Suportar bootstrap de administrador via variável `ADMIN_EMAILS` (além da coluna `users.role = "admin"`), garantindo acesso imediato para a conta administradora do usuário.
  - Exibir cards de resumo em tempo real (contas, criadores verificados, builds publicadas, builds salvas, votos, comentários).
  - Gerenciar **Contas**: busca, filtro por papel, troca de papel (`user` / `creator` / `admin`), alternância de `isVerifiedCreator`, verificação manual de e-mail e exclusão de conta.
  - Gerenciar **Builds Publicadas**: busca, filtro por status (`published` / `draft`), publicar/ocultar, marcar/desmarcar `isVerified`, alterar `tierRank` (`S` / `A` / `B` / `C`) e excluir.
  - Moderar **Builds Salvas** e **Comentários**: busca, inspeção e exclusão com confirmação.
  - Exibir atalho **Admin** no `SiteHeader` apenas para administradores.
- **Não-metas:**
  - Editor completo de árvore passiva ou catálogo de itens (`game_entities_db`) dentro do `/admin`.
  - Logs de auditoria persistidos em tabela nova (não cria novas migrations no banco).
- **Anti-metas:**
  - Confiar apenas no JWT/client para autorizar ações administrativas (sempre revalidar `users.role` no banco).
  - Permitir que o administrador exclua ou rebaixe a própria conta por acidente.

## Restrições
- Reutilizar as tabelas existentes do Drizzle/PostgreSQL (`users`, `builds`, `user_saved_builds`, `build_votes`, `comments`) sem exigir novas migrations.
- Interface, mensagens e validações em Português do Brasil (`pt-BR`), mantendo a identidade visual escura/dourada (`#12121f`, `#232333`, `#f2bf43`).
- `npm run typecheck`, `npm run lint` e `npm run build` devem passar sem erros.

## Abordagens Consideradas
1. **Painel integrado em `/admin` com APIs REST `/api/admin/*` + `ADMIN_EMAILS` (Escolhida):** reutiliza Auth.js v5, Drizzle e a identidade visual do site, sem dependências extras e com controle total de segurança no servidor.
2. **Painel externo (ex.: Supabase Studio / Drizzle Studio):** não oferece UX amigável para moderação diária nem trava contra erros operacionais.

## Decisões de Design
- **Autorização:** módulo central `src/lib/admin-auth.ts` com `requireAdminSession()` usado tanto na página `/admin` quanto em todas as rotas `/api/admin/*`. Se o e-mail do usuário autenticado estiver em `ADMIN_EMAILS`, ele é reconhecido como admin e promovido automaticamente no banco caso ainda não esteja com `role = "admin"`.
- **Proteção contra auto-bloqueio:** `validateSelfAdminMutation()` bloqueia exclusão ou rebaixamento da própria conta do administrador logado (no backend e na UI).
- **Navegação:** `SiteHeader` mostra um botão discreto **Admin** (ícone `Shield`) apenas para usuários que passam em `isUserAdmin()`.
