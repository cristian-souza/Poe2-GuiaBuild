# Design: Validação de E-mail no Cadastro e Verificação Real de Contas

**Data:** 2026-12-27  
**Status:** Aprovado pelo usuário

## Objetivo e Motivação
Impedir cadastros falsos, bots e contas criadas com endereços de e-mail inexistentes ou descartáveis no **PoE2 GuiaBuild**, garantindo que apenas usuários que controlam um endereço de e-mail real consigam ativar e acessar sua conta por e-mail e senha.

## Metas, Não-Metas e Anti-Metas
- **Metas:**
  - Validar formato, bloquear domínios descartáveis conhecidos e verificar existência real do domínio (DNS MX) no cadastro.
  - Enviar e-mail real de confirmação via **Resend** com link contendo token de uso único (validade de 24h, armazenado como hash SHA-256).
  - Bloquear login com e-mail e senha enquanto `users.email_verified` for `null`.
  - Permitir reenvio do e-mail de verificação com proteção contra spam (rate limit).
  - Marcar contas OAuth (Google/Discord) como verificadas automaticamente.
  - Exibir status de e-mail verificado no perfil do usuário.
- **Não-metas:**
  - Fluxo de recuperação/redefinição de senha ("esqueci minha senha").
  - Troca de e-mail autenticado com re-verificação.
- **Anti-metas:**
  - Permitir enumeração de contas cadastradas ou de status de verificação via respostas de erro (ex.: revelar "e-mail não verificado" quando a senha informada estiver incorreta).
  - Armazenar tokens de verificação em texto puro no banco de dados.

## Restrições
- Reutilizar a stack existente: Next.js 15 App Router, Auth.js v5 (`next-auth@5.0.0-beta.25`), Drizzle ORM + PostgreSQL (Supabase) e as tabelas já existentes `users` (`email_verified`) e `verification_tokens`.
- Sem adição de dependências externas desnecessárias: usar API REST do Resend via `fetch` nativo e `node:dns/promises` + `node:crypto`.
- Nunca comitar chaves de API (`.env.local` permanece no `.gitignore`; `.env.example` recebe apenas placeholders).
- Toda a interface, mensagens de erro e conteúdo do e-mail em Português do Brasil (`pt-BR`).

## Abordagens Consideradas
1. **Resend (API REST) + Auth.js v5 + `verification_tokens` existente (Escolhida):** integra direto com o banco já pronto, alta entregabilidade, zero dependências extras, fácil de testar e manter.
2. **SMTP próprio via Nodemailer:** mais flexível para caixas de e-mail existentes, porém exige dependência adicional e configuração manual de host/porta/credenciais SMTP.

## Decisões de Design
- **Provedor de e-mail:** Resend via `RESEND_API_KEY` e remetente configurável via `RESEND_FROM_EMAIL` (padrão `PoE2 GuiaBuild <onboarding@resend.dev>` até o domínio próprio ser validado no Resend).
- **Fluxo de cadastro (`/entrar` → `POST /api/auth/register`):** valida e-mail (formato + lista de descartáveis + DNS MX), cria usuário com `emailVerified: null`, gera token de 32 bytes aleatórios (salva hash SHA-256 em `verification_tokens` com TTL de 24h) e envia o e-mail. Não executa `signIn` automático; mostra tela de "Verifique seu e-mail" com opção de reenvio.
- **Confirmação (`/verificar-email` → `POST /api/auth/verify-email`):** valida o token e e-mail, marca `users.emailVerified = new Date()`, remove o token consumido e redireciona/orienta o usuário para `/entrar?verificado=1`.
- **Reenvio (`POST /api/auth/resend-verification`):** limitado por rate limit (3 req / 15 min por IP), invalida tokens antigos do mesmo e-mail, emite novo token e envia via Resend. Sempre retorna resposta genérica de sucesso para evitar enumeração.
- **Login (`src/auth.ts`):** no provedor `Credentials`, valida a senha primeiro; se a senha estiver correta e `!user.emailVerified`, lança `CredentialsSignin` com código `email_not_verified` para a UI exibir o aviso e o botão de reenviar verificação. No callback `signIn` de OAuth (Google/Discord), garante `emailVerified` preenchido.
- **Perfil (`/perfil`):** exibe badge discreto de `E-mail verificado` quando `emailVerified` estiver presente.
