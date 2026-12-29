# PoE2 GuiaBuild — Builds, Planejador e Catálogo de Path of Exile 2 (PT-BR)

Plataforma completa de **Path of Exile 2** em Português do Brasil (**pt-BR**) com nomes oficiais em inglês para o **Trade**, cobertura total das **10 classes base e 27 ascendências** do Patch **1.0 / 1.0.1 (*Conquerors of Wraeclast*)**, **Planejador de Builds interativo** (Árvore de Passivas + Gemas/Suportes + Equipamentos por Ato), **Catálogo oficial deduplicado** e importação/exportação compatível com o **In-Game Build Planner oficial da Grinding Gear Games (`.build`)** e **Path of Building 2 (PoB2)**.

---

## Sumário

- [Funcionalidades Principais](#funcionalidades-principais)
- [Mapa de Rotas](#mapa-de-rotas)
- [Guias Práticos de Uso](#guias-práticos-de-uso)
  - [1. Montar uma Build (Simples ou Sequência por Atos)](#1-montar-uma-build-simples-ou-sequência-por-atos)
  - [2. Importar Builds (Link, Arquivo `.build` ou JSON/PoB2)](#2-importar-builds-link-arquivo-build-ou-jsonpob2)
  - [3. Exportar e Usar Dentro do Path of Exile 2 (`.build` e `.zip`)](#3-exportar-e-usar-dentro-do-path-of-exile-2-build-e-zip)
  - [4. Explorar o Catálogo e Buscar no Trade Oficial](#4-explorar-o-catálogo-e-buscar-no-trade-oficial)
  - [5. Salvar, Gerenciar e Publicar no Perfil](#5-salvar-gerenciar-e-publicar-no-perfil)
- [Dicas para Melhor Uso](#dicas-para-melhor-uso)
- [Stack Tecnológica](#stack-tecnológica)
- [Instalação e Execução Local](#instalação-e-execução-local)
- [Scripts Disponíveis](#scripts-disponíveis)
- [Estrutura do Projeto](#estrutura-do-projeto)

---

## Funcionalidades Principais

### Planejador de Builds Completo (`/build-planner`)
- **Árvore de Passivas Oficial Interativa:** zoom, pan, busca de nós em PT-BR e EN, cálculo de caminho automático até o nó clicado, seleção de **Atributos (+5 Força / +5 Destreza / +5 Inteligência)**, sobreposição das **27 Ascendências** e painel de resumo de atributos, pontos principais (`0–122`) e pontos de ascendência (`0–8`).
- **Modo Build Única vs. Modo Sequência (Atos 1–6 → Endgame):**
  - Planeje sua progressão completa separada por etapa (`Ato 1`, `Ato 2`, `Ato 3`, `Ato 4`, `Ato 5`, `Ato 6` e `Endgame`), mantendo **árvore de passivas**, **gemas/suportes** e **equipamentos** independentes para cada ato.
- **Planejador de Gemas e Habilidades:** configuração de habilidades ativas e gemas de suporte com validação de integridade (limite de grupos, suportes duplicados, reserva de Espírito, aliases de renomeações do Patch 1.0 e habilidades inatas de arma/ascendência).
- **Planejador de Equipamentos (Inventário PoE 2):** todos os slots oficiais — `Arma Principal/Secundária (Set I e II)`, `Elmo`, `Armadura Corporal`, `Luvas`, `Botas`, `Amuleto`, `Anéis 1 e 2`, `Cinto`, `Frasco de Vida`, `Frasco de Mana`, `Patuás (Charms 1–3)` e `Talismã` — com tradução PT-BR e busca rápida no catálogo oficial.
- **Exportação Inteligente (`.build` / `.zip`):**
  - **Build Simples:** baixa um arquivo `<nome-da-build>.build`.
  - **Build em Sequência:** baixa um arquivo `<nome-da-build>.zip` contendo **1 arquivo `.build` completo por ato** (`<nome-da-build>-ato-1.build`, `<nome-da-build>-ato-2.build`, ..., `<nome-da-build>-endgame.build`), cada um com árvore de passivas, gemas e equipamentos daquela etapa.

### Importação Universal (Link, Arquivo `.build` e JSON/PoB2)
- **Importação por Link / Código PoB2:** suporte direto a `poe.ninja/poe2/pob/...`, `pobb.in`, `maxroll.gg/poe2/pob`, `pob.codes`, `poe2db.tw/pob`, `Pastebin`, `Rentry`, `GitHub Raw`, links `pob://` e código Base64/XML bruto do Path of Building 2.
- **Importação de Arquivos `.build` (Simples ou em Lote):**
  - Suporta upload de 1 arquivo ou múltiplos arquivos simultâneos (detectando automaticamente se formam uma **Sequência de Atos** ou **Builds Únicas**).
  - Mapeamento completo dos slots oficiais da GGG (`Weapon1/2`, `Offhand1/2`, `Helm1`, `BodyArmour1`, `Gloves1`, `Boots1`, `Amulet1`, `Belt1`, `Ring1/2`, `Flask1` separando Vida/Mana por `slot_x`, `Charm1` e `Trinket1`).
  - Limpeza automática de tags de formatação GGG (`<rgb(...)>{<b>{<m>{...}}}`) e detecção automática das **10 classes base e 27 ascendências** (por nome PT-BR/EN, slug ou ID interno GGG como `Druid1`, `Witch3b`, `Warrior2`, etc.).
  - Enriquecimento automático contra o catálogo oficial do PoE 2 com tradução PT-BR dos itens e reconciliação de skills/suportes.

### Catálogo Oficial de Itens, Gemas e Bases (`/database`)
- Catálogo deduplicado de itens sincronizados da API oficial da GGG (`trade2/data/items`), enriquecido com metadados do Path of Building e traduções PT-BR complementares do `poe2db.tw`. Os totais variam entre as fontes e snapshots.
- Algumas alterações de gemas do Patch 1.0.1 exibem um resumo no catálogo; a lista é parcial. Consulte as [notas oficiais](https://pathofexile2.com/br/community/post/24312). Afinidade de classe apenas prioriza resultados, enquanto atributos e requisitos de arma determinam o uso.
- Filtros combinados por tipo, categoria de arma/armadura/acessório, raridade, atributo (`STR`, `DEX`, `INT`, `SPIRIT`), novidades do Patch 1.0.1 e busca instantânea em PT-BR ou EN.
- Botão **Trade EN** em cada card para copiar o nome oficial em inglês para pesquisa direta no Trade do Path of Exile 2.

### Builds da Comunidade, Tier List, Economia e Perfil
- **Home (`/`)**: ticker de economia (Currency Exchange), atalhos visuais das **10 classes**, builds verificadas em destaque, ranking e guias para iniciantes.
- **Builds (`/builds` e `/builds/[slug]`)**: filtros por classe, ascendência, tipo (`League Starter`, `Endgame`, `Speed Leveling`), orçamento, tier e sistema de votos.
- **League Starters (`/starter-builds`)** e **Tier List (`/tier-list`)** do Patch atual.
- **Castelos & Ferramentas (`/castles` e `/ferramentas`)**: utilitários e recursos auxiliares para progressão.
- **Perfil do Usuário (`/perfil` e `/entrar`)**: autenticação via Auth.js v5 (E-mail/Senha, Discord, Google), gerenciamento de builds salvas/importadas, renomeação, download `.build`/`.zip`, clonagem e publicação de builds autorais para a comunidade.

---

## Mapa de Rotas

| Rota | Descrição |
| :--- | :--- |
| `/` | Página inicial, economia, navegação por 10 classes e destaques |
| `/build-planner` | Planejador completo (Árvore de Passivas, Gemas, Equipamentos, Importar/Exportar) |
| `/database` | Catálogo oficial de 4.176 itens, únicos, gemas, suportes, runas, moedas e bases |
| `/builds` | Listagem filtrável de builds verificadas e da comunidade |
| `/builds/[slug]` | Guia completo da build (variantes, árvore, gemas, gear, notas e votos) |
| `/starter-builds` | Seleção de League Starters para início de liga |
| `/tier-list` | Tier List atualizada por classe e ascendência |
| `/castles` | Ferramenta / referência de Castelos |
| `/ferramentas` | Central de ferramentas auxiliares de PoE 2 |
| `/perfil` | Minhas Builds salvas, importação em lote `.build` e publicação |
| `/entrar` | Login e cadastro de conta |

---

## Guias Práticos de Uso

### 1. Montar uma Build (Simples ou Sequência por Atos)
1. Acesse `/build-planner`.
2. Escolha a **Classe Base** e, quando desejar, ative a **Ascendência**.
3. Clique nos nós da árvore passiva (o planejador calcula automaticamente o caminho mínimo conectado). Em nós de atributo, escolha entre **+5 FOR**, **+5 DES** ou **+5 INT**.
4. Alterne entre as abas **Árvore**, **Gemas** e **Equipamentos** na barra superior.
5. Para planejar por progressão de campanha até mapas, ative o modo **Sequência até Endgame** ao salvar ou alterne o seletor de atos (`Ato 1` → `Ato 6` → `Endgame`). Cada ato armazena sua própria árvore, gemas e equipamentos.

### 2. Importar Builds (Link, Arquivo `.build` ou JSON/PoB2)
- **Por Link ou Código PoB2:**
  1. Na barra superior do `/build-planner`, clique em **Importar Link / Código / JSON**.
  2. Cole um link suportado (ex.: `https://poe.ninja/poe2/pob/...`, `https://pobb.in/...`, `https://maxroll.gg/poe2/pob/...`) ou o código Base64 do PoB2.
  3. O importador extrai classe, ascendência, árvore passiva, escolhas de atributo, gemas/suportes e todos os equipamentos já traduzidos para PT-BR.
- **Por Arquivo `.build` (1 ou vários atos):**
  1. Clique em **Importar .build** (no `/build-planner` ou em `/perfil`).
  2. Selecione 1 arquivo (Build Única) ou vários arquivos juntos (ex.: `Act 1`, `Act 2`, `Act 3`, `Act 4`, `Acts 5 & 6`, `Maps`, `Endgame`).
  3. O sistema analisa automaticamente os arquivos, identifica se pertencem à mesma sequência, ordena as etapas pela progressão (inclusive resolvendo conflitos pelo número de passivas) e preserva árvore, gemas e equipamentos de cada ato.

### 3. Exportar e Usar Dentro do Path of Exile 2 (`.build` e `.zip`)
1. Clique em **Baixar .build** (build simples) ou **Baixar .zip (Atos)** (build em sequência), tanto no `/build-planner` quanto em `/perfil`.
2. Se for uma build em sequência, descompacte o `.zip` — cada ato estará em um arquivo completo nomeado como `<nome-da-build>-ato-1.build`, `<nome-da-build>-ato-2.build`, ..., `<nome-da-build>-endgame.build`.
3. Copie os arquivos `.build` para a pasta oficial do **In-Game Build Planner** do Path of Exile 2:
   - **Windows:**
     ```text
     Documents\My Games\Path of Exile 2\BuildPlanner\
     ```
   - **SteamOS / Linux:**
     ```text
     ~/.local/share/Steam/steamapps/compatdata/2315204395/pfx/drive_c/users/steamuser/Documents/My Games/Path of Exile 2/BuildPlanner/
     ```
   - **Consoles / Nuvem oficial:** envie em `https://pathofexile2.com/my-account/builds/upload`.

### 4. Explorar o Catálogo e Buscar no Trade Oficial
1. Acesse `/database`.
2. Use as abas superiores (**Itens Únicos**, **Gemas Ativas**, **Suportes**, **Runas**, **Moedas**, **Bases**) e os filtros laterais/superiores de slot e atributo.
3. Digite em português ou inglês na busca (ex.: `Caça-cabeças` ou `Headhunter`, `Centelha` ou `Spark`).
4. Clique em **Trade EN** no card para copiar o nome exato em inglês e colar diretamente no site oficial de Trade do PoE 2.

### 5. Salvar, Gerenciar e Publicar no Perfil
1. Faça login em `/entrar` (ou crie uma conta).
2. No `/build-planner`, clique em **Salvar no Perfil** e escolha o nome e modo (**Build Única** ou **Sequência até Endgame**).
3. Em `/perfil`, você pode continuar editando builds em andamento, baixar `.build`/`.zip`, renomear, clonar ou clicar em **Publicar Build** para disponibilizar seu guia na página pública `/builds`.

---

## Dicas para Melhor Uso

- **Nomenclatura ao importar vários `.build` em lote:** inclua o estágio no nome do arquivo (ex.: `Act 1`, `Act 2`, `Campaign`, `Maps`, `Endgame` ou `CI`). Mesmo quando dois arquivos caem na mesma categoria (ex.: `Maps` e `CI`), o importador usa a contagem crescente de passivas para ordená-los automaticamente.
- **Reimportação limpa:** se você atualizar uma build existente com o mesmo nome, o sistema detecta o conflito e permite **Atualizar a build existente** ou **Manter ambas**.
- **Busca por variantes de base no `/database`:** variantes `Runemastered` são agrupadas em aliases dentro do item único principal para evitar poluição visual, mas continuam encontrando o item na busca.
- **Extensões de navegador em `localhost`:** extensões como MetaMask injetam scripts em todas as abas e podem gerar alertas no overlay de desenvolvimento do Next.js; se ocorrer, restrinja a extensão fora de `localhost:3000`.
- **Cache de desenvolvimento no Windows:** se trocar de branch ou atualizar dependências e notar comportamento estranho no Turbopack, remova a pasta `.next` e rode `npm run dev` novamente.

---

## Stack Tecnológica

- **Framework:** Next.js 15 (App Router, Turbopack, React 19, TypeScript 5)
- **Estilização:** Tailwind CSS v4 + `lucide-react`
- **Banco de Dados & ORM:** PostgreSQL (Supabase) + Drizzle ORM (`drizzle-orm`, `drizzle-kit`, `postgres`)
- **Autenticação:** Auth.js v5 (`next-auth@5.0.0-beta.25` + `@auth/drizzle-adapter`)
- **Qualidade:** ESLint 9 (`eslint-config-next`) + TypeScript strict (`tsc --noEmit`)

---

## Instalação e Execução Local

### Pré-requisitos
- **Node.js 20+** (recomendado 22+)
- Banco **PostgreSQL** (ex.: [Supabase](https://supabase.com/))

### Passos
1. **Clone o repositório e instale as dependências:**
   ```bash
   git clone https://github.com/cristian-souza/Poe2-GuiaBuild.git
   cd Poe2-GuiaBuild
   npm install
   ```

2. **Configure as variáveis de ambiente:**
   Copie `.env.example` para `.env.local` e preencha os valores:
   ```bash
   cp .env.example .env.local
   ```
   Principais variáveis em `.env.local`:
   - `DATABASE_URL` — URL de conexão PostgreSQL (Supabase Pooler ou Direct).
   - `AUTH_SECRET` — gere com `npx auth secret`.
   - `AUTH_URL` — `http://localhost:3000` em desenvolvimento.
   - `AUTH_DISCORD_ID` / `AUTH_DISCORD_SECRET` e `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` — opcionais para login social.
   - `NEXT_PUBLIC_SITE_URL` — URL pública do site (para SEO/OpenGraph).

3. **Envie o schema para o banco e rode o seed inicial:**
   ```bash
   npm run db:push
   npm run db:seed
   ```

4. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```
   Acesse `http://localhost:3000`.

---

## Scripts Disponíveis

| Comando | Função |
| :--- | :--- |
| `npm run dev` | Inicia o servidor de desenvolvimento (`next dev --turbopack`) |
| `npm run build` | Gera o build de produção (`next build`) |
| `npm run start` | Inicia o servidor de produção (`next start`) |
| `npm run typecheck` | Valida tipos TypeScript (`tsc --noEmit`) |
| `npm run lint` | Executa análise estática com ESLint |
| `npm run db:generate` | Gera migrations Drizzle a partir de `src/db/schema.ts` |
| `npm run db:push` | Aplica o schema Drizzle diretamente no PostgreSQL |
| `npm run db:seed` | Popula dados iniciais (patches, classes, ascendências, builds) |
| `npm run sync:official` | Sincroniza itens oficiais EN/PT-BR da API oficial da GGG (`trade2/data/items`) |
| `npm run sync:poe2db-gems` | Sincroniza gemas e suportes em PT-BR do `poe2db.tw/pt/` e atualiza `game_entities_db` |
| `npx tsx scripts/sync-poe2db-uniques.ts` | Sincroniza modificadores oficiais PT-BR de todos os Itens Únicos via `poe2db.tw/pt/Unique_item` |
| `npm run sync:tree` | Atualiza dados da árvore de passivas oficial |
| `npm run sync:pob` | Sincroniza metadados técnicos do Path of Building 2 |

---

## Estrutura do Projeto

```text
├── public/
│   ├── avatars/            # Retratos oficiais locais das 10 classes e 27 ascendências (.webp)
│   ├── data/               # Árvore passiva (EN/PT-BR), assets visuais da árvore e mapa de 7.444 ícones
│   └── images/             # Banners de mapas, campanha e chefes
├── scripts/                # Scripts de sincronização oficial (GGG API, PoE2DB PT-BR, PoB2, árvore)
├── src/
│   ├── app/                # Rotas Next.js App Router e endpoints de API (/api/*)
│   ├── components/         # Componentes UI (árvore passiva, planejador, equipamentos, skills, perfil)
│   ├── data/               # Catálogos, guias de atos, rankings e arquivos JSON gerados
│   ├── db/                 # Conexão Drizzle, schema PostgreSQL, RLS e seed
│   └── lib/                # Exportador .build/.zip, importador PoB2, tradutor PT-BR e loader do catálogo
├── drizzle.config.ts
├── next.config.ts
└── package.json
```
