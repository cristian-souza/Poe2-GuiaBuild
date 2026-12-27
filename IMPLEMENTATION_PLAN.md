# Análise Completa do Mobalytics PoE 2 & Plano de Projeto (`Poe2-GuiaBuild`)

> [!NOTE]
> **Inspeção ao vivo concluída via Playwright MCP:** Acessamos `https://mobalytics.gg/poe-2` ao vivo, extraindo a estrutura real do DOM, seções da home, rotas internas e design tokens CSS exatos (cores, superfícies, tipografia e hierarquia). O plano abaixo incorpora esses dados reais, todas as decisões confirmadas e o status atualizado da implementação.

---

## 1. Análise Completa do Site de Referência (`mobalytics.gg/poe-2`)

O **Mobalytics PoE 2** funciona como um **hub all-in-one de builds, meta, ferramentas interativas e conteúdo editorial** para Path of Exile 2. Seu sucesso combina **descoberta rápida** (filtros + tier lists), **profundidade técnica** (variantes por estágio + árvore interativa + gemas + itens) e **SEO programático em escala**.

### 1.1 Arquitetura de Informação e Mapa de Rotas

```mermaid
flowchart TD
    Home["/ (Hub PoE 2)"] --> Builds["/builds (Catálogo de Builds)"]
    Home --> Starters["/starter-builds (League Starters)"]
    Home --> TierList["/tier-list (Rankings Meta)"]
    Home --> Planner["/build-planner (Criador de Builds)"]
    Home --> Database["/database (Uniques, Gemas, Itens, Passivas)"]
    Home --> Guides["/guides (Guias, Crafting, Atlas, Bosses)"]
    Home --> Profile["/profile/:user (Criadores & Comunidade)"]

    Builds --> BuildDetail["/builds/:slug (Página da Build)"]
    BuildDetail --> TabOverview["Resumo & Vídeo"]
    BuildDetail --> TabSkills["Skill Gems & Spirit"]
    BuildDetail --> TabGear["Equipamentos, Runes & Stats"]
    BuildDetail --> TabTree["Passive Tree & Ascendancy"]
    BuildDetail --> TabAtlas["Atlas Tree & Farming"]
    BuildDetail --> TabNotes["Leveling, FAQ & Changelog"]
```

### 1.2 Módulos e Funcionalidades Detalhadas

| Módulo | O que o Mobalytics oferece | Papel no produto |
| :--- | :--- | :--- |
| **1. Hub Inicial (`/`)** | Hero com patch/liga atual, busca global instantânea, atalhos por Classe/Ascendência, carrossel de Builds em Destaque (Verificadas/Criadores), resumo da Tier List atual, últimos guias e CTA para o Build Planner. | Porta de entrada e retenção imediata no lançamento de cada liga/patch. |
| **2. Catálogo de Builds (`/builds`)** | Listagem em cards/linhas com: título, autor (badge de verificado/criador), classe/ascendência, skill principal, patch, tags (`Starter`, `Endgame`, `Speed Leveling`, `SSF`, `Hardcore`, `Bossing`, `Mapping`), votos/curtidas e data de atualização. Filtros combináveis + ordenação (Populares, Mais Recentes, Melhor Avaliadas, Atualizadas no Patch). | Principal motor de descoberta e tráfego orgânico. |
| **3. Página da Build (`/builds/:slug`)** | **Seletor de Variantes** (ex: *Atos 1–3*, *Atos 4–6*, *Early Maps*, *Endgame Budget*, *Endgame Min-Max*) que troca sincronizadamente Skills, Gear e Passive Tree. Inclui: **Skill Gems** (ativa + suportes + reserva de Spirit + links), **Gear** (paperdoll interativo com slots, Uniques vs Rares, Runes/Soul Cores, prioridade de afixos e tooltips no estilo in-game), **Passive Skill Tree** interativa (com Weapon Set 1 / Weapon Set 2 e Ascendancy), **Atlas Tree**, vídeo embutido (YouTube) e **Guia escrito** (rotação, leveling passo a passo, FAQ, changelog). | Core de valor do site: o jogador deixa a aba aberta enquanto joga. |
| **4. Build Planner (`/build-planner`)** | Editor interativo para montar builds do zero: alocar pontos na árvore de passivas (com busca de nós, contagem de atributos STR/DEX/INT, pontos de Weapon Set e Ascendancy), montar grupos de gemas, configurar equipamentos, criar variantes e gerar link compartilhável (ou publicar no catálogo). | Gera conteúdo da comunidade (UGC) e engajamento recorrente. |
| **5. Tier Lists (`/tier-list`)** | Rankings em tiers (**S / A / B / C**) segmentados por objetivo: *League Starters*, *Endgame Mapping*, *Bossing*, *Ascendancies* e *Hardcore/SSF*. Cada item da tier list abre um resumo rápido e linka direto para as builds correspondentes. | Altíssimo volume de busca no início de toda liga. |
| **6. Database (`/database`)** | Catálogo pesquisável de **Unique Items**, **Skill & Support Gems**, **Base Items**, **Runes/Soul Cores** e **Keystones/Notables**, com tooltips ricos e lista de builds que usam aquele item ou gema. | Alimenta tooltips em todo o site e cria malha forte de SEO interno. |
| **7. Guias & Atlas (`/guides`)** | Artigos estruturados sobre mecânicas do PoE 2, Campaign Leveling, Crafting, Bosses e estratégias de **Atlas Passive Tree** para farm de currency. | Autoridade de domínio e atração de jogadores iniciantes e intermediários. |
| **8. Comunidade & Perfis** | Contas de usuário, perfil de criador, favoritos/bookmarks, sistema de votos (upvote), comentários nas builds, compartilhamento rápido e importação/exportação compatível com **Path of Building 2 (PoB2)**. | Retenção, curadoria comunitária e rede de criadores. |

### 1.3 Identidade Visual, UX e Design System (Extraído ao Vivo de `mobalytics.gg/poe-2`)

- **Paleta Real Capturada do DOM:**
  - **Background Principal:** `#12121F` (`rgb(18, 18, 31)`)
  - **Superfície / Header / Cards:** `#232333` (`rgb(35, 35, 51)`)
  - **Superfície Secundária / Hover / Botões:** `#363647` (`rgb(54, 54, 71)`)
  - **Acento Principal (CTA / Destaques Dourados):** `#F2BF43` (`rgb(242, 191, 67)`)
  - **Acento Secundário (Laranja / Tags / Promo):** `#FC7C00` (`rgb(252, 124, 0)`)
  - **Acento Alerta / Badges Vermelhas:** `#E03E48` (`rgb(224, 62, 72)`)
  - **Textos:** Primário `#FFFFFF` | Secundário `#CECED6` | Muted `#A9A9B8`
- **Tipografia & Composição da Home Real:**
  - Referência usa `Gilroy` + `Roboto`. No nosso projeto adotamos **`Cinzel`** (display ARPG) + **`DM Sans`** (UI densa) + **`JetBrains Mono`** (números/stats/nomes EN para Trade).
  - A Home real organiza-se em **Hero Banner** → **Atalhos por Classe** → **Grid de 3 Colunas** (*Builds Verificadas + Destaques*, *Guias PoE 2*, *Meta & Top Personagens*) → **Cards Populares** → **Banner Database de Itens Únicos**.
- **Semântica de Cores do PoE 2:**
  - **Normal:** `#C8C8C8` | **Magic:** `#8888FF` | **Rare:** `#FFFF77` | **Unique:** `#AF6025`
  - **Skill Gems:** Vermelho (STR), Verde (DEX), Azul (INT), Dourado/Espírito (Spirit/Meta)
  - **Tiers:** S (Dourado/Âmbar), A (Roxo/Magenta), B (Azul), C (Cinza)
- **Tooltips Fiéis ao Jogo:** Ao passar o mouse ou visualizar qualquer item, gema, rune ou nó da árvore, exibir tooltip formatado como no PoE 2, com **nome em pt-BR + nome oficial em inglês + botão 1-clique para copiar para o Trade**.
- **UX de Segunda Tela:** Sticky tabs na página de build, busca global (`Ctrl+K`), layout responsivo e carregamento instantâneo.

### 1.4 Diferenciais Estratégicos para o Nosso Site

1. **Experiência nativa em Português do Brasil (pt-BR) + Termos Oficiais em Inglês (EN):** Exibir o nome em inglês lado a lado com botão de cópia rápida para facilitar buscas no Trade oficial do PoE 2.
2. **Importação/Exportação PoB2 nativa:** Colar código do *Path of Building 2* para preencher automaticamente a build (árvore, gemas e itens).
3. **Filtro de Orçamento Real:** Classificação clara (*SSF / Zero Custo*, *Barato / Exalted*, *Médio / 1–15 Divines*, *Alto / Min-Max*).
4. **Performance e Leveza:** Sem anúncios pesados que travam a aba quando o jogo está aberto.

---

## 2. Inventário de Skills, MCPs e Plugins

### 2.1 Ativados e Instalados

- **34 Skills locais ativadas** em `C:\Users\crist\.gemini\config\skills\`:
  - **`eng-dev` (15 skills)**
  - **`df-interface` (7 skills)**
  - **`seo-site` (12 skills)**
- **5 MCPs ativados** em `C:\Users\crist\.gemini\config\mcp_config.json`:
  - `context7`, `gitmcp`, `shadcn`, `playwright`, `chrome-devtools`
- **Plugins do Marketplace instalados:**
  - **Modern Web Guidance** (`antigravity-plugins-official/plugin/modern-web-guidance-plugin`)
  - **Supabase** (`antigravity-plugins-partners/plugin/supabase`)

### 2.2 Opcionais para Configurar (quando necessário)

- **Vercel** (`antigravity-plugins-partners/plugin/vercel-plugin`) — Para deploy contínuo na Vercel.
- **MCPs locais que aguardam apenas chave de API:** `github`, `firecrawl` ou `tavily`, `figma`.

---

## 3. Arquitetura Técnica

| Camada | Tecnologia | Justificativa |
| :--- | :--- | :--- |
| **Framework Web** | **Next.js 15 (App Router) + TypeScript** | SSR/ISR nativo para SEO programático, Server Actions e API Routes no mesmo projeto. |
| **Estilização & UI** | **Tailwind CSS v4 + Lucide Icons** | Velocidade de desenvolvimento, acessibilidade garantida e tema dark ARPG customizado. |
| **Passive Skill Tree** | **HTML5 Canvas (60fps)** | Renderização suave com zoom, pan, hover tooltips e busca de nós sem lag de DOM. |
| **Banco de Dados** | **Supabase (PostgreSQL) + Drizzle ORM** | Relacional forte para builds/variantes + suporte nativo a `JSONB` e políticas RLS seguras. |
| **Autenticação & Storage** | **Auth.js v5 (NextAuth)** (Discord, Google) + **Supabase Storage** | Sessões seguras integradas ao Postgres do Supabase via Drizzle Adapter. |
| **Busca Global** | **API `/api/search` (`Ctrl+K`)** → Postgres FTS / Meilisearch (escala) | Busca instantânea em builds, itens únicos e gemas em PT e EN. |
| **Deploy & Cache** | **Vercel** (ou Cloudflare Pages) + ISR / Edge Caching | Baixa latência global e revalidação sob demanda. |

---

## 4. Modelagem de Dados (Visão Geral)

```mermaid
erDiagram
    USERS ||--o{ BUILDS : creates
    USERS ||--o{ BUILD_VOTES : casts
    USERS ||--o{ COMMENTS : writes
    PATCHES ||--o{ BUILDS : targets
    CLASSES ||--o{ ASCENDANCIES : has
    ASCENDANCIES ||--o{ BUILDS : defines
    BUILDS ||--o{ BUILD_VARIANTS : contains
    BUILDS ||--o{ BUILD_VOTES : receives
    BUILDS ||--o{ COMMENTS : has

    USERS {
        text id PK
        text username
        text image
        boolean is_verified_creator
        text role
    }
    PATCHES {
        text code PK
        text name
        boolean is_current
    }
    BUILDS {
        uuid id PK
        text slug UK
        text title_pt
        text title_en
        text author_id FK
        text patch_code FK
        text ascendancy_id FK
        text main_skill_pt
        text main_skill_en
        text budget_tier
        text[] tags
        int votes_count
        text status
    }
    BUILD_VARIANTS {
        uuid id PK
        uuid build_id FK
        text name_pt
        int sort_order
        jsonb skill_setups
        jsonb gear_slots
        jsonb passive_tree_data
        text notes_markdown_pt
    }
    GAME_ENTITIES_DB {
        text id PK
        text type
        text name_en
        text name_pt
        text rarity
        jsonb stats_json
        text patch_code
    }
```

---

## 5. Estratégia de Dados do Path of Exile 2

1. **Passive Skill Tree:** Estrutura compatível com `grindinggear/poe2-skilltree-export` (`data.json`).
2. **Itens Únicos, Gemas e Modificadores:** Pipeline de seed versionado por patch baseado nos dados abertos de `PathOfBuildingCommunity/PathOfBuilding-PoE2` com camada `pt-BR` + `en`.
3. **Importação/Exportação PoB2:** Parser de código comprimido (Base64 + zlib) na Fase 2 para importar builds com 1 clique.

---

## 6. Roadmap de Implementação (Em Fases)

### Fase 0 — Fundação, Design System & Dados Base `[CONCLUÍDA]`
- [x] Setup Next.js 15 + TypeScript + Tailwind CSS v4 + Drizzle ORM + Supabase + Auth.js v5.
- [x] Schema PostgreSQL (`src/db/schema.ts`), políticas RLS (`src/db/rls.sql`) e script de seed (`src/db/seed.ts`).
- [x] Design System Dark ARPG (`globals.css`, `Cinzel` + `DM Sans` + `JetBrains Mono`), Layout Shell (`SiteHeader`, `CommandSearch Ctrl+K`, `SiteFooter`) e `ItemTooltipCard` com botão **Trade EN**.
- [x] Catálogo base de Classes, Ascendências, Patches, Uniques, Gemas e grafo da Passive Skill Tree.

### Fase 1 — MVP Funcional (Hub, Catálogo & Página da Build) `[CONCLUÍDA]`
- [x] **Hub Inicial (`/`)**: Hero do patch 1.0, atalhos por classe, grid de 3 colunas, builds populares e banner do Database.
- [x] **Catálogo (`/builds`)** e **League Starters (`/starter-builds`)**: filtros combináveis na URL + ordenação.
- [x] **Página da Build (`/builds/[slug]`)**: seletor de Variantes, Skill Gems + Barra de Espírito, Gear Paperdoll com tooltips e botão Trade EN, Visualizador Interativo da Passive Tree em HTML5 Canvas (60fps, zoom, pan, busca e tooltip), Guia & botão Copiar PoB2.
- [x] **Tier List (`/tier-list`)**, **Database (`/database`)**, **Login (`/entrar`)** e **SEO Técnico** (`sitemap.xml`, `robots.txt`, OpenGraph e JSON-LD).

### Fase 2 — Build Planner Interativo, Autenticação & Comunidade `[PRÓXIMA]`
- [ ] Autenticação ativa com Supabase + Discord/Google OAuth e páginas de Perfil (`/profile/[username]`).
- [ ] **Build Planner (`/build-planner`)**: alocação/remoção interativa de nós na árvore com pathfinding automático, suporte a Weapon Set 1 e 2, montagem de Skill Groups, configuração de Gear/Uniques/Runes, criação de variantes e publicação.
- [ ] **Importação PoB2**: importar build a partir de código do Path of Building 2.
- [ ] Sistema de **Votos (Upvotes)**, **Favoritos** e **Comentários** persistidos no Supabase.

### Fase 3 — Tier Lists Administráveis, Database Completo & Guias Editoriais `[PLANEJADA]`
- [ ] Ingestão completa de `grindinggear/poe2-skilltree-export` (+1.500 nós) e catálogo completo de Uniques/Gemas/Runes.
- [ ] Cross-linking automático no Database ("Builds que usam este item/gema").
- [ ] Guias & Atlas Passive Tree (`/guides`) em MDX com visualizador interativo do Atlas.
- [ ] Painel administrativo para atualizar Tier Lists por categoria e patch.

### Fase 4 — Polimento, Escala & Diferenciais `[PLANEJADA]`
- [ ] Comparador de builds lado a lado.
- [ ] Sincronização opcional com conta/personagem via API oficial da GGG.
- [ ] Monitoramento de erros (Sentry) e auditoria contínua de Core Web Vitals / Lighthouse.

---

## 7. Decisões Confirmadas

- **Banco & Auth:** **Supabase (PostgreSQL + Storage) + Auth.js v5** (com Drizzle ORM).
- **Idioma da Interface:** **100% pt-BR** com **nomes oficiais em inglês ao lado** + botão de cópia rápida para Trade.
- **Escopo do 1º Ciclo:** **Fase 0 + Fase 1** (concluídas e verificadas com `tsc`, `next build` e HTTP 200 em todas as rotas).
