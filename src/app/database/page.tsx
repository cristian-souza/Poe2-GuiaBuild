import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogEntities } from "@/lib/catalog-repository";
import { ItemTooltipCard } from "@/components/poe2/item-tooltip";
import type { GameEntityItem } from "@/data/poe2-catalog";

export const metadata: Metadata = {
  title:
    "Catálogo de Itens, Armas, Armaduras, Gemas, Runas e Bases — PoE 2",
  description:
    "Explore todos os itens únicos, armas, armaduras, acessórios, gemas ativas, suportes, runas Kalguuranas, Núcleos d'Alma e bases oficiais de Path of Exile 2 com ícones individuais e busca rápida para Trade.",
};

const TYPE_FILTERS = [
  { id: "", label: "Todos" },
  { id: "unique", label: "Itens Únicos" },
  { id: "gem", label: "Gemas Ativas" },
  { id: "support", label: "Suportes" },
  { id: "rune", label: "Runas & Núcleos d'Alma" },
  { id: "currency", label: "Moedas & Crafting" },
  { id: "base", label: "Bases & Charms" },
];

const RARITY_FILTERS = [
  { id: "", label: "Todas" },
  { id: "unique", label: "Único" },
  { id: "magic", label: "Mágico" },
  { id: "normal", label: "Normal" },
  { id: "gem", label: "Gema" },
];

const ATTR_FILTERS = [
  { id: "", label: "Todos" },
  { id: "STR", label: "Força (STR)" },
  { id: "DEX", label: "Destreza (DEX)" },
  { id: "INT", label: "Inteligência (INT)" },
  { id: "SPIRIT", label: "Espírito (SPIRIT)" },
];

interface CategoryGroup {
  groupLabel: string;
  items: { id: string; label: string; matcher: RegExp }[];
}

const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    groupLabel: "Armas",
    items: [
      {
        id: "all-weapons",
        label: "Todas Armas",
        matcher:
          /\b(varinha|wand|cajado|bastão|staff|quarterstaff|espada|sword|maça|mace|machado|axe|arco|bow|besta|crossbow|lança|spear|adaga|dagger|cetro|sceptre|talismã|talisman|garra|claw|mangual|flail)\b/i,
      },
      { id: "wand", label: "Varinha", matcher: /\b(varinha|wand)\b/i },
      {
        id: "staff",
        label: "Cajado / Bastão",
        matcher: /\b(cajado|bastão|staff|quarterstaff)\b/i,
      },
      { id: "sword", label: "Espada", matcher: /\b(espada|sword|longsword|shortsword|broadsword|greatsword|blade|rapier|sabre|cutlass|claymore|falchion|gladius|scimitar)\b/i },
      { id: "mace", label: "Maça", matcher: /\b(maça|mace|hammer|greathammer|club|greatclub|maul|mallet|cudgel)\b/i },
      { id: "axe", label: "Machado", matcher: /\b(machado|axe|cleaver|hatchet|chopper)\b/i },
      { id: "bow", label: "Arco", matcher: /\b(arco|bow)\b/i },
      { id: "crossbow", label: "Besta", matcher: /\b(besta|crossbow)\b/i },
      { id: "spear", label: "Lança", matcher: /\b(lança|spear)\b/i },
      { id: "dagger", label: "Adaga", matcher: /\b(adaga|dagger|shank|knife|kris|stiletto)\b/i },
      { id: "sceptre", label: "Cetro", matcher: /\b(cetro|sceptre)\b/i },
      { id: "talisman", label: "Talismã", matcher: /\b(talismã|talisman)\b/i },
    ],
  },
  {
    groupLabel: "Armaduras & Mão Secundária",
    items: [
      {
        id: "all-armours",
        label: "Todas Armaduras",
        matcher:
          /\b(elmo|capacete|helmet|armadura corporal|body|luvas|gloves|botas|boots|escudo|broquel|shield|buckler|foco|focus|aljava|quiver)\b/i,
      },
      {
        id: "helmet",
        label: "Capacete / Elmo",
        matcher: /\b(elmo|capacete|helm|helmet|hood|cap|mask|crown|circlet|tiara|greathelm|bascinet|coif|cowl)\b/i,
      },
      {
        id: "body",
        label: "Armadura Corporal",
        matcher: /\b(armadura corporal|body|robe|regalia|raiment|plate|cuirass|coat|vest|mail|vestments)\b/i,
      },
      { id: "gloves", label: "Luvas", matcher: /\b(luvas|gloves|gauntlets|wraps|mitts|bracers|cuffs)\b/i },
      {
        id: "boots",
        label: "Botas",
        matcher: /\b(botas|boots|greaves|sandals|shoes|slippers|sabatons|leggings)\b/i,
      },
      {
        id: "shield",
        label: "Escudo / Broquel",
        matcher: /\b(escudo|broquel|shield|targe|buckler)\b/i,
      },
      { id: "focus", label: "Foco", matcher: /\b(foco|focus)\b/i },
      { id: "quiver", label: "Aljava", matcher: /\b(aljava|quiver)\b/i },
    ],
  },
  {
    groupLabel: "Acessórios, Frascos & Engastes",
    items: [
      { id: "amulet", label: "Amuleto", matcher: /\b(amuleto|amulet|pendant|chain)\b/i },
      { id: "ring", label: "Anel", matcher: /\b(anel|ring|signet)\b/i },
      { id: "belt", label: "Cinto", matcher: /\b(cinto|belt|sash)\b/i },
      { id: "jewel", label: "Joia", matcher: /\b(joia|jewel)\b/i },
      {
        id: "flask-charm",
        label: "Frasco / Patuá",
        matcher: /\b(frasco|flask|charm|patuá)\b/i,
      },
      { id: "rune-only", label: "Runa", matcher: /\b(runa|rune)\b/i },
      {
        id: "soul-core",
        label: "Núcleo d'Alma",
        matcher: /(núcleo d'alma|soul core)/i,
      },
    ],
  },
];

const CATEGORY_MAP = new Map(
  CATEGORY_GROUPS.flatMap((g) => g.items.map((i) => [i.id, i]))
);

function matchesCategory(item: GameEntityItem, catId: string): boolean {
  const def = CATEGORY_MAP.get(catId);
  if (!def) return true;
  if (catId === "rune-only") {
    return item.type === "rune" && !/soul core|núcleo d'alma/i.test(`${item.nameEn} ${item.slot ?? ""}`);
  }
  if (catId === "soul-core") {
    return item.type === "rune" && /soul core|núcleo d'alma/i.test(`${item.nameEn} ${item.slot ?? ""}`);
  }
  const probe = `${item.slot ?? ""} ${item.baseTypeEn ?? ""}`;
  if (catId === "amulet" && /\b(charm|patuá)\b/i.test(probe)) return false;
  if (catId === "shield" && /\b(elmo|helm|helmet)\b/i.test(probe)) return false;
  return def.matcher.test(probe);
}

export default async function DatabasePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().toLowerCase() : "";
  const typeFilter = typeof params.type === "string" ? params.type : "";
  const rarityFilter = typeof params.rarity === "string" ? params.rarity : "";
  const slotFilter = typeof params.slot === "string" ? params.slot : "";
  const attrFilter = typeof params.attr === "string" ? params.attr : "";
  const patchStatusFilter =
    typeof params.patchStatus === "string" ? params.patchStatus : "";
  const page = Math.max(
    1,
    Number(typeof params.page === "string" ? params.page : "1") || 1
  );
  const pageSize = 36;

  const catalog = await getCatalogEntities();

  const filtered = catalog.items.filter((e) => {
    if (typeFilter && e.type !== typeFilter) return false;
    if (rarityFilter && e.rarity !== rarityFilter) return false;
    if (slotFilter && !matchesCategory(e, slotFilter)) return false;
    if (attrFilter && e.attribute !== attrFilter) return false;
    if (patchStatusFilter && e.patchStatus !== patchStatusFilter) return false;
    if (q) {
      const hay =
        `${e.namePt} ${e.nameEn} ${e.baseTypeEn ?? ""} ${e.baseTypePt ?? ""} ${e.slot ?? ""} ${(e.aliases ?? []).join(" ")} ${(e.tags ?? []).join(" ")} ${(e.propertiesPt ?? []).join(" ")} ${e.requirementsPt ?? ""} ${(e.implicitsPt ?? []).join(" ")} ${e.explicitsPt.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const buildHref = (overrides: {
    type?: string;
    rarity?: string;
    slot?: string;
    attr?: string;
    patchStatus?: string;
    q?: string;
    page?: number;
  }) => {
    const nextType = overrides.type !== undefined ? overrides.type : typeFilter;
    const nextRarity =
      overrides.rarity !== undefined ? overrides.rarity : rarityFilter;
    const nextSlot = overrides.slot !== undefined ? overrides.slot : slotFilter;
    const nextAttr = overrides.attr !== undefined ? overrides.attr : attrFilter;
    const nextPatchStatus =
      overrides.patchStatus !== undefined
        ? overrides.patchStatus
        : patchStatusFilter;
    const nextQ = overrides.q !== undefined ? overrides.q : q;
    const nextPage = overrides.page;

    const sp = new URLSearchParams();
    if (nextType) sp.set("type", nextType);
    if (nextRarity) sp.set("rarity", nextRarity);
    if (nextSlot) sp.set("slot", nextSlot);
    if (nextAttr) sp.set("attr", nextAttr);
    if (nextPatchStatus) sp.set("patchStatus", nextPatchStatus);
    if (nextQ) sp.set("q", nextQ);
    if (nextPage && nextPage > 1) sp.set("page", String(nextPage));
    const qs = sp.toString();
    return qs ? `/database?${qs}` : "/database";
  };

  const hasAnyFilter = Boolean(
    typeFilter ||
      rarityFilter ||
      slotFilter ||
      attrFilter ||
      patchStatusFilter ||
      q
  );

  const activeAdvancedCount = [
    slotFilter,
    rarityFilter,
    attrFilter,
    patchStatusFilter,
  ].filter(Boolean).length;

  const new101Count = catalog.items.filter((i) => i.patchStatus === "new").length;
  const changed101Count = catalog.items.filter(
    (i) => i.patchStatus === "changed"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#f2bf43]/35 bg-[#f2bf43]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#f2bf43]">
              Atualizado: Patch 1.0.1
            </span>
            <a
              href="https://pathofexile2.com/br/community/post/24312"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-medium text-[#ceced6] hover:text-[#f2bf43] hover:underline"
            >
              Comunidade Oficial PoE 2 BR (Notas 1.0.1) ↗
            </a>
            <span className="text-[#5c5c72]">•</span>
            <a
              href="https://pathofexile2.com/br/community/patch-notes"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-medium text-[#a9a9b8] hover:text-[#f2bf43] hover:underline"
            >
              Todos os Patch Notes (BR) ↗
            </a>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
            Catálogo Oficial de Path of Exile 2 (PT-BR + EN)
          </h1>
          <p className="text-sm text-[#a9a9b8]">
            Filtre por tipo de arma, armadura, acessório, raridade, atributo ou
            engaste. Inclui os novos únicos, suportes, ídolos, essências Sanguar
            e amuletos do Patch 1.0.1 em Português do Brasil.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-[11px]">
          <span className="rounded-md border border-[#af6025]/40 bg-[#af6025]/15 px-2.5 py-1 text-[#f59e0b]">
            {catalog.counts.uniques} Únicos
          </span>
          <span className="rounded-md border border-[#1ba29b]/40 bg-[#1ba29b]/15 px-2.5 py-1 text-[#5eead4]">
            {catalog.counts.gems} Gemas
          </span>
          <span className="rounded-md border border-blue-400/35 bg-blue-400/10 px-2.5 py-1 text-blue-300">
            {catalog.counts.supports} Suportes
          </span>
          <span className="rounded-md border border-[#f2bf43]/35 bg-[#f2bf43]/10 px-2.5 py-1 text-[#f2bf43]">
            {catalog.counts.runes} Runas &amp; Soul Cores
          </span>
          <span className="rounded-md border border-emerald-400/35 bg-emerald-400/10 px-2.5 py-1 text-emerald-300">
            {catalog.counts.currency} Moedas &amp; Crafting
          </span>
          <span className="rounded-md border border-white/15 bg-[#232333] px-2.5 py-1 text-[#ceced6]">
            {catalog.counts.bases} Bases &amp; Charms
          </span>
        </div>
      </div>

      {/* Painel Completo de Filtros (Tipo, Armas, Armaduras, Acessórios, Raridade e Atributo) */}
      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#1e1e30] p-4 shadow-lg sm:p-5">
        {/* Linha 1: Busca + Abas Principais */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form className="flex-1" action="/database" method="get">
            {typeFilter && (
              <input type="hidden" name="type" value={typeFilter} />
            )}
            {rarityFilter && (
              <input type="hidden" name="rarity" value={rarityFilter} />
            )}
            {slotFilter && (
              <input type="hidden" name="slot" value={slotFilter} />
            )}
            {attrFilter && (
              <input type="hidden" name="attr" value={attrFilter} />
            )}
            {patchStatusFilter && (
              <input type="hidden" name="patchStatus" value={patchStatusFilter} />
            )}
            <div className="flex items-center gap-2">
              <label htmlFor="database-search" className="sr-only">
                Buscar itens, gemas ou runas em português ou inglês
              </label>
              <input
                id="database-search"
                name="q"
                defaultValue={typeof params.q === "string" ? params.q : ""}
                type="search"
                placeholder="Buscar em PT ou EN (ex: Headhunter, Windscream, Iron Rune, Entangle, Siphoning Wand)..."
                className="w-full rounded-lg border border-white/10 bg-[#141422] px-4 py-2 text-sm text-white placeholder-[#a9a9b8] focus:border-[#f2bf43] focus-visible:ring-2 focus-visible:ring-[#f2bf43]/60 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-[#f2bf43] px-4 py-2 text-xs font-bold text-[#12121f] transition hover:bg-[#f5cb62]"
              >
                Buscar
              </button>
            </div>
          </form>

          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {TYPE_FILTERS.map((f) => {
              const active = typeFilter === f.id;
              return (
                <Link
                  key={f.id || "all"}
                  href={buildHref({ type: f.id, page: 1 })}
                  className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[#f2bf43] bg-[#f2bf43] text-[#12121f]"
                      : "border-white/10 bg-[#141422] text-[#ceced6] hover:border-white/25"
                  }`}
                >
                  {f.label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Filtros Avançados recolhíveis no Mobile (< lg) para não poluir a primeira dobra */}
        <details className="group border-t border-white/5 pt-3 lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#141422] px-3.5 py-2.5 text-xs font-semibold text-[#e2e2ea] transition hover:border-[#f2bf43]/40">
            <span className="flex items-center gap-2">
              <span className="text-[#f2bf43]">⚙</span>
              <span>Filtros Avançados (Armas, Armaduras, Raridade...)</span>
              {activeAdvancedCount > 0 && (
                <span className="rounded-full bg-[#f2bf43] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#12121f]">
                  {activeAdvancedCount}
                </span>
              )}
            </span>
            <span className="text-[11px] text-[#a9a9b8] transition group-open:rotate-180">
              ▾
            </span>
          </summary>

          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-1 gap-2.5">
              {CATEGORY_GROUPS.map((group) => (
                <div
                  key={`mob-${group.groupLabel}`}
                  className="min-w-0 space-y-1.5 rounded-xl border border-white/5 bg-[#151524] p-3"
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#f2bf43]">
                    {group.groupLabel}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((cat) => {
                      const active = slotFilter === cat.id;
                      return (
                        <Link
                          key={`mob-${cat.id}`}
                          href={buildHref({
                            slot: active ? "" : cat.id,
                            page: 1,
                          })}
                          className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition ${
                            active
                              ? "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                              : "border-white/10 bg-[#1e1e30] text-[#ceced6]"
                          }`}
                        >
                          {cat.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 rounded-xl border border-white/5 bg-[#151524] p-3 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#a9a9b8]">
                  Raridade:
                </span>
                {RARITY_FILTERS.map((r) => {
                  const active = rarityFilter === r.id;
                  return (
                    <Link
                      key={`mob-${r.id || "all-r"}`}
                      href={buildHref({ rarity: r.id, page: 1 })}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                          : "border-white/10 bg-[#141422] text-[#ceced6]"
                      }`}
                    >
                      {r.label}
                    </Link>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#a9a9b8]">
                  Atributo:
                </span>
                {ATTR_FILTERS.map((a) => {
                  const active = attrFilter === a.id;
                  return (
                    <Link
                      key={`mob-${a.id || "all-a"}`}
                      href={buildHref({ attr: a.id, page: 1 })}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? "border-[#38bdf8] bg-[#38bdf8]/20 text-[#7dd3fc]"
                          : "border-white/10 bg-[#141422] text-[#ceced6]"
                      }`}
                    >
                      {a.label}
                    </Link>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#a9a9b8]">
                  Patch 1.0.1:
                </span>
                <Link
                  href={buildHref({
                    patchStatus: patchStatusFilter === "new" ? "" : "new",
                    page: 1,
                  })}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                    patchStatusFilter === "new"
                      ? "border-emerald-400 bg-emerald-500/25 text-emerald-300"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  }`}
                >
                  Novos ({new101Count})
                </Link>
                <Link
                  href={buildHref({
                    patchStatus:
                      patchStatusFilter === "changed" ? "" : "changed",
                    page: 1,
                  })}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                    patchStatusFilter === "changed"
                      ? "border-amber-400 bg-amber-500/25 text-amber-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  Modificados ({changed101Count})
                </Link>
              </div>
            </div>
          </div>
        </details>

        {hasAnyFilter && (
          <div className="flex items-center justify-end lg:hidden">
            <Link
              href="/database"
              className="text-xs font-semibold text-[#e03e48] hover:underline"
            >
              Limpar todos os filtros
            </Link>
          </div>
        )}

        {/* Linha 2 (Desktop lg+): Grupos de Equipamento (Armas, Armaduras & Mão Secundária, Acessórios & Engastes) */}
        <div className="hidden grid-cols-1 gap-3 border-t border-white/5 pt-3.5 lg:grid lg:grid-cols-3">
          {CATEGORY_GROUPS.map((group) => (
            <div
              key={group.groupLabel}
              className="min-w-0 space-y-1.5 rounded-xl border border-white/5 bg-[#151524] p-3"
            >
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#f2bf43]">
                {group.groupLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((cat) => {
                  const active = slotFilter === cat.id;
                  return (
                    <Link
                      key={cat.id}
                      href={buildHref({
                        slot: active ? "" : cat.id,
                        page: 1,
                      })}
                      className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition sm:px-2 sm:py-1 ${
                        active
                          ? "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                          : "border-white/10 bg-[#1e1e30] text-[#ceced6] hover:border-white/25 hover:text-white"
                      }`}
                    >
                      {cat.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Linha 3 (Desktop lg+): Raridade + Atributo (Gemas) + Limpar */}
        <div className="hidden flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-3 text-xs lg:flex">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
                Raridade:
              </span>
              {RARITY_FILTERS.map((r) => {
                const active = rarityFilter === r.id;
                return (
                  <Link
                    key={r.id || "all-r"}
                    href={buildHref({ rarity: r.id, page: 1 })}
                    className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition sm:py-1 ${
                      active
                        ? "border-[#f2bf43] bg-[#f2bf43]/20 text-[#f2bf43]"
                        : "border-white/10 bg-[#141422] text-[#ceced6] hover:border-white/25"
                    }`}
                  >
                    {r.label}
                  </Link>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
                Atributo (Gemas):
              </span>
              {ATTR_FILTERS.map((a) => {
                const active = attrFilter === a.id;
                return (
                  <Link
                    key={a.id || "all-a"}
                    href={buildHref({ attr: a.id, page: 1 })}
                    className={`rounded-md border px-2.5 py-1.5 text-[11px] font-semibold transition sm:px-2 sm:py-1 ${
                      active
                        ? "border-[#38bdf8] bg-[#38bdf8]/20 text-[#7dd3fc]"
                        : "border-white/10 bg-[#141422] text-[#ceced6] hover:border-white/25"
                    }`}
                  >
                    {a.label}
                  </Link>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#a9a9b8]">
                Patch 1.0.1:
              </span>
              <Link
                href={buildHref({
                  patchStatus: patchStatusFilter === "new" ? "" : "new",
                  page: 1,
                })}
                className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  patchStatusFilter === "new"
                    ? "border-emerald-400 bg-emerald-500/25 text-emerald-300"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400"
                }`}
              >
                Novos ({new101Count})
              </Link>
              <Link
                href={buildHref({
                  patchStatus: patchStatusFilter === "changed" ? "" : "changed",
                  page: 1,
                })}
                className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  patchStatusFilter === "changed"
                    ? "border-amber-400 bg-amber-500/25 text-amber-300"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:border-amber-400"
                }`}
              >
                Modificados ({changed101Count})
              </Link>
            </div>
          </div>

          {hasAnyFilter && (
            <Link
              href="/database"
              className="text-xs font-semibold text-[#e03e48] hover:underline"
            >
              Limpar filtros
            </Link>
          )}
        </div>
      </div>

      <p className="text-xs text-[#a9a9b8]">
        Mostrando <strong className="text-white">{slice.length}</strong> de{" "}
        <strong className="text-white">{filtered.length}</strong> registros
        (Página {safePage} de {totalPages})
        {catalog.syncedAt
          ? " • Sincronizado 100% com a API Oficial Path of Exile 2 (GGG — EN + PT-BR)"
          : " • Catálogo base local"}
      </p>

      {slice.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#1e1e30] p-10 text-center">
          <p className="font-display text-base font-bold text-white">
            Nenhum registro encontrado com esses filtros
          </p>
          <p className="mt-1 text-xs text-[#a9a9b8]">
            Tente remover um dos filtros de categoria, raridade ou atributo.
          </p>
          <Link
            href="/database"
            className="mt-4 inline-block rounded-lg border border-[#f2bf43]/40 bg-[#f2bf43]/15 px-4 py-2 text-xs font-semibold text-[#f2bf43] hover:bg-[#f2bf43] hover:text-[#12121f]"
          >
            Limpar todos os filtros
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {slice.map((item) => (
            <ItemTooltipCard
              key={item.id}
              namePt={item.namePt}
              nameEn={item.nameEn}
              baseTypeEn={item.baseTypeEn}
              rarity={item.rarity}
              slot={item.slot}
              attribute={item.attribute}
              tags={item.tags}
              propertiesPt={item.propertiesPt}
              requirementsPt={item.requirementsPt}
              implicitsPt={item.implicitsPt}
              explicitsPt={item.explicitsPt}
              flavorPt={item.flavorPt}
              iconPath={item.iconPath}
              officialImageUrl={item.officialImageUrl}
              patchCode={item.patchCode}
              patchStatus={item.patchStatus}
              patchChangeNotePt={item.patchChangeNotePt}
              compact
              showTradeLink
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          {safePage > 1 && (
            <Link
              href={buildHref({ page: safePage - 1 })}
              className="rounded-lg border border-white/10 bg-[#232333] px-3.5 py-1.5 text-xs font-semibold text-[#ceced6] hover:border-[#f2bf43]/50 hover:text-white"
            >
              ← Anterior
            </Link>
          )}
          <span className="px-3 font-mono text-xs text-[#a9a9b8]">
            {safePage} / {totalPages}
          </span>
          {safePage < totalPages && (
            <Link
              href={buildHref({ page: safePage + 1 })}
              className="rounded-lg border border-white/10 bg-[#232333] px-3.5 py-1.5 text-xs font-semibold text-[#ceced6] hover:border-[#f2bf43]/50 hover:text-white"
            >
              Próxima →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
