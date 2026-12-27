export type TutorialSource = "YouTube" | "Maxroll" | "Mobalytics" | "Ferramenta";
export type TutorialCategory =
  | "Guia Iniciante"
  | "Árvore de Passivas"
  | "Builds Starter"
  | "Mecânicas & Loot";
export type TutorialTier = "Essencial" | "Recomendado" | "Aprofundamento";

export interface BeginnerTutorialReference {
  id: string;
  titlePt: string;
  creator: string;
  source: TutorialSource;
  category: TutorialCategory;
  tier: TutorialTier;
  language: "PT-BR" | "EN";
  patchCode: string;
  publishedAt: string; // YYYY-MM-DD (usado para ordenar sempre o mais recente primeiro)
  durationOrFormat: string;
  summaryPt: string;
  url: string;
}

export interface BuildChoiceTip {
  id: string;
  titlePt: string;
  styleBadge: string;
  descriptionPt: string;
  recommendedClassesPt: string;
  filterHref: string;
  accentClass: string;
}

export interface GameplayTip {
  id: string;
  titlePt: string;
  tag: string;
  summaryPt: string;
  actionTipPt: string;
}

export interface SkillRouteStep {
  step: number;
  titlePt: string;
  summaryPt: string;
  ruleOfThumbPt: string;
}

export const BUILD_CHOICE_TIPS: readonly BuildChoiceTip[] = [
  {
    id: "one-button-safe",
    titlePt: "Fácil de Jogar (1 Botão / Seguro)",
    styleBadge: "Ideal para 1º personagem",
    descriptionPt:
      "Priorize builds com poucos botões e boa distância dos inimigos para focar em aprender as mecânicas dos chefes sem se perder na rotação.",
    recommendedClassesPt: "Bruxa (Infernalista), Druida (Oráculo), Patrulheira (Desbravadora)",
    filterHref: "/starter-builds?difficulty=Iniciante",
    accentClass: "border-emerald-400/30 bg-emerald-500/10 text-emerald-300",
  },
  {
    id: "fast-clear",
    titlePt: "Velocidade & Clear de Tela",
    styleBadge: "Farm rápido de mapas",
    descriptionPt:
      "Se você gosta de limpar mapas inteiros em segundos e acumular moeda rápido logo nos primeiros dias de liga, escolha builds de projéteis ou raio.",
    recommendedClassesPt: "Patrulheira (Olho Certeiro), Caçadora (Amazona), Feiticeira",
    filterHref: "/starter-builds?tag=Mapping",
    accentClass: "border-amber-400/30 bg-amber-500/10 text-amber-300",
  },
  {
    id: "tank-hc",
    titlePt: "Tanque & Alta Sobrevivência",
    styleBadge: "Hardcore / Poucas mortes",
    descriptionPt:
      "Combina bloqueio, armadura, controle de grupo ou armadilhas seguras para progredir sem travar em chefes punitivos dos Atos e Mapas T15+.",
    recommendedClassesPt: "Guerreiro (Ferreiro de Kitava / Titã), Sombra (Infiltrador)",
    filterHref: "/starter-builds?tag=Hardcore",
    accentClass: "border-sky-400/30 bg-sky-500/10 text-sky-300",
  },
  {
    id: "ssf-zero",
    titlePt: "Custo Zero (SSF / Sem Trade)",
    styleBadge: "Sem itens únicos caros",
    descriptionPt:
      "Builds que funcionam apenas com itens raros encontrados no chão e craft básico na bancada — perfeitas para começar sem gastar nada.",
    recommendedClassesPt: "Patrulheira (Desbravadora), Guerreiro, Bruxa",
    filterHref: "/starter-builds?budgetTier=ssf-zero",
    accentClass: "border-purple-400/30 bg-purple-500/10 text-purple-300",
  },
];

export const GAMEPLAY_ESSENTIAL_TIPS: readonly GameplayTip[] = [
  {
    id: "use-currency",
    titlePt: "Use suas moedas básicas na campanha",
    tag: "Economia & Craft",
    summaryPt:
      "Não guarde todos os Orbes de Transmutação, Aprimoramento e Regalia até o fim do jogo. Melhorar sua arma a cada 10–15 níveis acelera muito os Atos.",
    actionTipPt:
      "Guarde apenas moedas raras (Exalted / Divine) para o Trade no Endgame.",
  },
  {
    id: "weapon-priority",
    titlePt: "Arma define seu dano (Melee vs. Conjuração)",
    tag: "Equipamentos",
    summaryPt:
      "Builds de ataque físico (Arco, Besta, Maça, Bastão) dependem de DPS físico alto na arma. Já builds de feitiço escalam muito mais com '+Nível de Habilidades'.",
    actionTipPt:
      "Cheque os vendedores na cidade sempre que subir de nível em busca de upgrades.",
  },
  {
    id: "resistances-cap",
    titlePt: "Meta obrigatória: 75% de Resistências Elementais",
    tag: "Sobrevivência",
    summaryPt:
      "A partir do Ato 3 e especialmente ao entrar em Mapas, ter menos de 75% em Fogo, Gelo ou Raio multiplica drasticamente o dano recebido.",
    actionTipPt:
      "Use anéis, cinto e runas encaixadas para fechar 75% antes de buscar mais dano.",
  },
  {
    id: "spirit-gems",
    titlePt: "Entenda Espírito (Spirit) e Gemas Brutas",
    tag: "Habilidades",
    summaryPt:
      "Gemas Brutas (Uncut Gems) permitem escolher a habilidade ou suporte exato que sua build precisa. Já o Espírito reserva buffs permanentes, auras e lacaios.",
    actionTipPt:
      "Foque em 4 a 5 habilidades bem sinergizadas em vez de 10 skills sem suporte.",
  },
  {
    id: "boss-stagger",
    titlePt: "Domine o Dodge Roll e a barra de Stagger",
    tag: "Combate & Chefes",
    summaryPt:
      "Chefes em PoE 2 punem quem fica parado trocando golpes. Observe o movimento (telegraph), role no tempo certo e use habilidades pesadas para quebrar a postura.",
    actionTipPt:
      "Sempre complete missões secundárias que dão pontos passivos, vida ou Espírito permanente.",
  },
  {
    id: "loot-filter",
    titlePt: "Instale um Filtro de Loot desde o Ato 1",
    tag: "Qualidade de Vida",
    summaryPt:
      "Um filtro de itens (como FilterBlade) oculta lixo branco/azul irrelevante e destaca com som e cor moedas valiosas, bases certas e gemas raras.",
    actionTipPt:
      "Comece no nível 'Semi-Strict' na campanha e suba para 'Strict' nos mapas.",
  },
];

export const SKILL_ROUTE_STEPS: readonly SkillRouteStep[] = [
  {
    step: 1,
    titlePt: "Comece pela região natural da sua classe",
    summaryPt:
      "Força fica à esquerda (Armadura/Vida/Melee), Destreza à direita (Evasão/Arco/Velocidade) e Inteligência no topo (Mana/Escudo de Energia/Feitiços).",
    ruleOfThumbPt:
      "Nos primeiros 25 pontos, evite atravessar o mapa inteiro: extraia máximo valor dos clusters próximos ao início.",
  },
  {
    step: 2,
    titlePt: "Use Notáveis (Notables) como checkpoints",
    summaryPt:
      "Nós pequenos servem principalmente como ponte. Planeje sua rota ligando os nós médios dourados (Notables) que multiplicam o tipo de dano da sua habilidade principal.",
    ruleOfThumbPt:
      "Se um cluster exige muitos nós de viagem para dar pouco retorno, procure outro caminho mais curto.",
  },
  {
    step: 3,
    titlePt: "Equilibre Defesa, Atributos e Dano (Regra 40/60)",
    summaryPt:
      "Um personagem morto dá zero DPS. Combine nós de dano com camadas defensivas (Escudo de Energia, Evasão, Armadura ou Bloqueio) e pegue FOR/DES/INT nos nós de viagem para equipar gemas.",
    ruleOfThumbPt:
      "Nos nós de '+5 de atributo', escolha exatamente o atributo que falta para subir suas gemas de nível.",
  },
  {
    step: 4,
    titlePt: "Só pegue Keystones quando tiver suporte na build",
    summaryPt:
      "Pedras Angulares (Keystones) como Mind Over Matter, Chaos Inoculation ou Giant's Blood mudam regras fundamentais do jogo e trazem penalidades pesadas.",
    ruleOfThumbPt:
      "Nunca clique numa Keystone 'no escuro': confirme antes se seus itens já cobrem a desvantagem dela.",
  },
  {
    step: 5,
    titlePt: "Explore Weapon Set Passives e o Respec com Ouro",
    summaryPt:
      "No PoE 2 você pode alocar pontos dedicados ao Conjunto de Armas I (Clear em área) e ao Conjunto II (Chefes / Maldições). Errou o caminho? Fale com The Hooded One para realocar com Ouro.",
    ruleOfThumbPt:
      "Teste a rota antes no nosso Planejador de Árvore para economizar Ouro na campanha.",
  },
];

const RAW_BEGINNER_TUTORIALS: BeginnerTutorialReference[] = [
  {
    id: "poe2-patch-101-notes-br",
    titlePt: "Notas Oficiais Patch 1.0.1 — Mudanças e Balanceamento (PT-BR)",
    creator: "Grinding Gear Games (Oficial)",
    source: "Ferramenta",
    category: "Mecânicas & Loot",
    tier: "Essencial",
    language: "PT-BR",
    patchCode: "1.0.1",
    publishedAt: "2026-12-23",
    durationOrFormat: "Referência Oficial",
    summaryPt:
      "Resumo oficial em português das últimas alterações de balanceamento, habilidades e correções do Patch 1.0.1 Conquerors of Wraeclast.",
    url: "https://pathofexile2.com/br/community/post/24312",
  },
  {
    id: "mobalytics-poe2-10-starters",
    titlePt: "Tier List & Builds League Starter 1.0 (Conquerors of Wraeclast)",
    creator: "Mobalytics (Fubgun, Ruetoo & Criadores)",
    source: "Mobalytics",
    category: "Builds Starter",
    tier: "Essencial",
    language: "EN",
    patchCode: "1.0.1",
    publishedAt: "2026-12-22",
    durationOrFormat: "Hub Interativo",
    summaryPt:
      "Ranking atualizado das melhores ascendências e builds iniciais do Patch 1.0 com árvores de passivas e progressão passo a passo.",
    url: "https://mobalytics.gg/poe-2/builds",
  },
  {
    id: "maxroll-poe2-10-build-guides",
    titlePt: "Guias Escritos de Leveling & League Starters 1.0",
    creator: "Maxroll Team (Goratha, Zizaran & Time)",
    source: "Maxroll",
    category: "Builds Starter",
    tier: "Essencial",
    language: "EN",
    patchCode: "1.0.1",
    publishedAt: "2026-12-21",
    durationOrFormat: "Guias Escritos",
    summaryPt:
      "Guias detalhados do Ato 1 ao Endgame com prioridades de itens, regex de vendedores e opções seguras para iniciantes e Hardcore.",
    url: "https://maxroll.gg/poe2/build-guides",
  },
  {
    id: "raxx-poe2-beginner-youtube",
    titlePt: "Guia Completo de Path of Exile 2 para Iniciantes (Campanha, Árvore e Endgame)",
    creator: "Raxxanterax",
    source: "YouTube",
    category: "Guia Iniciante",
    tier: "Essencial",
    language: "EN",
    patchCode: "1.0",
    publishedAt: "2026-12-18",
    durationOrFormat: "Vídeo Completo",
    summaryPt:
      "Explicação didática passo a passo cobrindo interface, gemas, Espírito, defesa, árvore de habilidades e transição para o Atlas.",
    url: "https://www.youtube.com/@Raxxanterax/search?query=Path%20of%20Exile%202%20beginner%20guide",
  },
  {
    id: "zizaran-poe2-beginner-youtube",
    titlePt: "Guia Rápido para Iniciantes & Erros Comuns no Início de Liga",
    creator: "Zizaran",
    source: "YouTube",
    category: "Guia Iniciante",
    tier: "Essencial",
    language: "EN",
    patchCode: "1.0",
    publishedAt: "2026-12-15",
    durationOrFormat: "Vídeo ~20 min",
    summaryPt:
      "Resumo direto ao ponto sobre uso de moedas na campanha, upgrades de arma, defesas obrigatórias e como não travar nos chefes.",
    url: "https://www.youtube.com/@Zizaran/search?query=Path%20of%20Exile%202%20beginner",
  },
  {
    id: "yt-br-arvore-passivas",
    titlePt: "Tutoriais em Português: Árvore de Passivas e Rota de Habilidades no PoE 2",
    creator: "Comunidade PoE 2 Brasil",
    source: "YouTube",
    category: "Árvore de Passivas",
    tier: "Recomendado",
    language: "PT-BR",
    patchCode: "1.0",
    publishedAt: "2026-12-14",
    durationOrFormat: "Vídeos PT-BR",
    summaryPt:
      "Seleção atualizada de vídeos em português explicando regiões da árvore, Notáveis, Keystones, Weapon Sets e como fazer respec com Ouro.",
    url: "https://www.youtube.com/results?search_query=Path+of+Exile+2+arvore+de+passivas+guia+iniciante&sp=CAI%253D",
  },
  {
    id: "maxroll-passive-tree-guide",
    titlePt: "Como Dominar a Árvore de Passivas e Weapon Set Specialization",
    creator: "Maxroll.gg",
    source: "Maxroll",
    category: "Árvore de Passivas",
    tier: "Essencial",
    language: "EN",
    patchCode: "1.0",
    publishedAt: "2026-12-12",
    durationOrFormat: "Guia Ilustrado",
    summaryPt:
      "Explica a anatomia da árvore de passivas, como usar Notáveis como checkpoints e como configurar os dois conjuntos de armas.",
    url: "https://maxroll.gg/poe2/getting-started",
  },
  {
    id: "mobalytics-poe2-beginner-guides",
    titlePt: "Fundamentos de PoE 2: Gemas, Espírito, Craft e Sobrevivência",
    creator: "Mobalytics",
    source: "Mobalytics",
    category: "Mecânicas & Loot",
    tier: "Recomendado",
    language: "EN",
    patchCode: "1.0",
    publishedAt: "2026-12-10",
    durationOrFormat: "Artigos Guiados",
    summaryPt:
      "Biblioteca de guias práticos sobre sistemas de gemas brutas, resistências, atributos, frascos e preparação para mapas T1–T16.",
    url: "https://mobalytics.gg/poe-2/guides",
  },
  {
    id: "filterblade-poe2",
    titlePt: "FilterBlade — Filtro de Loot Atualizado para Path of Exile 2",
    creator: "NeverSink",
    source: "Ferramenta",
    category: "Mecânicas & Loot",
    tier: "Essencial",
    language: "EN",
    patchCode: "1.0.1",
    publishedAt: "2026-12-20",
    durationOrFormat: "Ferramenta Web",
    summaryPt:
      "Filtro padrão da comunidade para destacar moedas, itens raros úteis e gemas importantes enquanto oculta lixo no chão.",
    url: "https://www.filterblade.xyz/?game=Poe2",
  },
  {
    id: "poe2db-pt-reference",
    titlePt: "PoE2DB Brasil — Catálogo Técnico de Gemas, Itens e Patch 1.0.1",
    creator: "PoE2DB",
    source: "Ferramenta",
    category: "Mecânicas & Loot",
    tier: "Aprofundamento",
    language: "PT-BR",
    patchCode: "1.0.1",
    publishedAt: "2026-12-19",
    durationOrFormat: "Database PT-BR",
    summaryPt:
      "Consulta rápida de tags de habilidades, requisitos de atributos, modificadores de itens e traduções oficiais PT-BR/EN.",
    url: "https://poe2db.tw/pt/Version_1.0.1",
  },
];

// Garante ordenação determinística: SEMPRE o mais recente primeiro (publishedAt DESC)
export const BEGINNER_TUTORIALS: readonly BeginnerTutorialReference[] = [
  ...RAW_BEGINNER_TUTORIALS,
].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
