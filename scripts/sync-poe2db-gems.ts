/**
 * Sincronizador oficial de traduções PT-BR de Gemas (Patch 1.0.1) via poe2db.tw/pt/
 *
 * Fontes:
 * - https://poe2db.tw/pt/Skill_Gems#SkillGemsGemcutting (e #GemasdeHabilidade)
 * - https://poe2db.tw/pt/Support_Gems (#GemasdeReforço)
 * - https://poe2db.tw/pt/Spirit_Gems (#SpiritGemsGemcutting e #SpiritGems)
 *
 * Gera: src/data/generated/poe2db-gems-ptbr.json
 * Uso:  npx tsx scripts/sync-poe2db-gems.ts
 *       npx tsx --env-file=.env.local scripts/sync-poe2db-gems.ts --db  (também atualiza game_entities_db no Postgres)
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export interface Poe2DbGemEntry {
  id: string;
  slug: string;
  type: "gem" | "support";
  isSpirit: boolean;
  nameEn: string;
  namePt: string;
  attribute: "STR" | "DEX" | "INT" | "SPIRIT";
  tagsPt: string[];
  levelTextPt?: string;
  descriptionPt?: string;
  iconUrl?: string;
  patchCode: string;
}

export interface Poe2DbGemsFile {
  source: string;
  patchCode: string;
  syncedAt: string;
  counts: {
    total: number;
    gems: number;
    spiritGems: number;
    supports: number;
  };
  items: Poe2DbGemEntry[];
}

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  "Accept-Language": "pt-BR,pt;q=0.9",
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n[ \t]+/g, "\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim()
  );
}

function slugToEnglishName(slug: string): string {
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    // mantém original
  }
  return decoded.replace(/_/g, " ").replace(/\s+/g, " ").trim();
}

function slugifyId(type: "gem" | "support", nameEn: string): string {
  const base = nameEn
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${type === "support" ? "sup" : "gem"}-${base}`;
}

function classToAttr(
  gemClass: string,
  isSpirit: boolean
): "STR" | "DEX" | "INT" | "SPIRIT" {
  if (isSpirit) return "SPIRIT";
  const lower = gemClass.toLowerCase();
  if (lower.includes("red")) return "STR";
  if (lower.includes("green")) return "DEX";
  if (lower.includes("blue")) return "INT";
  return "SPIRIT";
}

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) {
    throw new Error(`Falha ao baixar ${url}: HTTP ${res.status}`);
  }
  return res.text();
}

function extractPaneHtml(html: string, paneId: string): string {
  const marker = `id="${paneId}"`;
  const start = html.indexOf(marker);
  if (start < 0) return "";
  const openTagEnd = html.indexOf(">", start);
  const searchFrom = openTagEnd > start ? openTagEnd + 1 : start + marker.length + 40;
  const nextPane = html.indexOf('class="tab-pane', searchFrom);
  if (nextPane < 0) return html.slice(start);
  const nextDivStart = html.lastIndexOf("<div", nextPane);
  return html.slice(start, nextDivStart > start ? nextDivStart : nextPane);
}

/**
 * Extrai cards completos de um pane do poe2db.tw (#GemasdeHabilidade, #GemasdeReforço, #SpiritGems)
 */
function parseGemCards(
  paneHtml: string,
  type: "gem" | "support",
  isSpirit: boolean
): Poe2DbGemEntry[] {
  const results: Poe2DbGemEntry[] = [];
  const cardBlocks = paneHtml.split('<div class="col"><div class="d-flex border-top rounded">');

  for (let i = 1; i < cardBlocks.length; i++) {
    const block = cardBlocks[i];
    // Limita ao conteúdo do card antes do próximo fechamento de coluna
    const endIdx = block.indexOf("</div></div></div>");
    const card = endIdx >= 0 ? block.slice(0, endIdx) : block.slice(0, 3500);

    const imgMatch = /<img[^>]+src="([^"]+)"/i.exec(card);
    const linkMatch =
      /<div class="flex-grow-1[^"]*"><div><a[^>]*class="(gem_[a-z]+)"[^>]*href="\/pt\/([^"#?]+)"[^>]*>([^<]+)<\/a><\/div>/i.exec(
        card
      );
    if (!linkMatch) continue;

    const [, gemClass, slug, rawNamePt] = linkMatch;
    const namePt = decodeHtmlEntities(rawNamePt).trim();
    const nameEn = slugToEnglishName(slug);
    if (!namePt || !nameEn) continue;

    // Tags em PT-BR
    const tagsMatch = /<div class="default">([\s\S]*?)<\/div>/i.exec(card);
    const tagsPt = tagsMatch
      ? stripTags(tagsMatch[1])
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    // Nível
    const levelMatch = /<div>(Nível:[^<]+)<\/div>/i.exec(card);
    const levelTextPt = levelMatch ? stripTags(levelMatch[1]) : undefined;

    // Descrição em PT-BR (texto após a div de Nível ou após a div.default)
    let descRaw = "";
    if (levelMatch && levelMatch.index !== undefined) {
      descRaw = card.slice(levelMatch.index + levelMatch[0].length);
    } else if (tagsMatch && tagsMatch.index !== undefined) {
      descRaw = card.slice(tagsMatch.index + tagsMatch[0].length);
    }
    const descriptionPt = stripTags(descRaw)
      .replace(/\s*\n\s*/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();

    results.push({
      id: slugifyId(type, nameEn),
      slug,
      type,
      isSpirit,
      nameEn,
      namePt,
      attribute: classToAttr(gemClass, isSpirit),
      tagsPt,
      levelTextPt,
      descriptionPt: descriptionPt || undefined,
      iconUrl: imgMatch?.[1],
      patchCode: "1.0.1",
    });
  }

  return results;
}

/**
 * Também extrai links simples de Gemcutting (para garantir cobertura 100% caso alguma gema só esteja na tabela Gemcutting)
 */
function parseGemcuttingAnchors(
  paneHtml: string,
  type: "gem" | "support",
  isSpirit: boolean
): Poe2DbGemEntry[] {
  const results: Poe2DbGemEntry[] = [];
  const re =
    /<a[^>]*class="(gem_[a-z]+)"[^>]*href="\/pt\/([^"#?]+)"[^>]*>([^<]+)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(paneHtml)) !== null) {
    const [, gemClass, slug, rawNamePt] = m;
    const namePt = decodeHtmlEntities(rawNamePt).trim();
    const nameEn = slugToEnglishName(slug);
    if (!namePt || !nameEn) continue;
    results.push({
      id: slugifyId(type, nameEn),
      slug,
      type,
      isSpirit,
      nameEn,
      namePt,
      attribute: classToAttr(gemClass, isSpirit),
      tagsPt: [],
      patchCode: "1.0.1",
    });
  }
  return results;
}

async function syncToPostgres(items: Poe2DbGemEntry[]) {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl || dbUrl.includes("[SUA-SENHA]")) {
    console.warn("⚠️ DATABASE_URL não configurada; pulando atualização do Postgres.");
    return;
  }

  const { default: postgres } = await import("postgres");
  const sql = postgres(dbUrl, {
    prepare: false,
    ssl: dbUrl.includes("supabase.co") ? "require" : undefined,
  });

  try {
    // Garante patch 1.0.1 na tabela patches
    await sql`
      INSERT INTO patches (code, name, is_current)
      VALUES ('1.0.1', 'Conquerors of Wraeclast (1.0.1)', true)
      ON CONFLICT (code) DO UPDATE
      SET name = EXCLUDED.name, is_current = true
    `;

    let upserted = 0;
    const batchSize = 100;
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const rows = batch.map((item) => ({
        id: item.id,
        type: item.type,
        name_pt: item.namePt,
        name_en: item.nameEn,
        base_type_en: null,
        rarity: "gem",
        attribute: item.attribute,
        slot:
          item.type === "support"
            ? "Gema de Suporte"
            : item.isSpirit
              ? "Gema de Espírito"
              : "Gema Ativa",
        stats_json: {
          tags: item.tagsPt,
          propertiesPt: item.levelTextPt ? [item.levelTextPt] : [],
          explicitsPt: item.descriptionPt ? [item.descriptionPt] : [],
          iconUrl: item.iconUrl ?? null,
          isSpirit: item.isSpirit,
          source: "poe2db.tw/pt",
        },
        patch_code: item.patchCode,
      }));

      await sql`
        INSERT INTO game_entities_db ${sql(
          rows,
          "id",
          "type",
          "name_pt",
          "name_en",
          "base_type_en",
          "rarity",
          "attribute",
          "slot",
          "stats_json",
          "patch_code"
        )}
        ON CONFLICT (id) DO UPDATE SET
          type = EXCLUDED.type,
          name_pt = EXCLUDED.name_pt,
          name_en = EXCLUDED.name_en,
          attribute = EXCLUDED.attribute,
          slot = EXCLUDED.slot,
          stats_json = EXCLUDED.stats_json,
          patch_code = EXCLUDED.patch_code
      `;
      upserted += rows.length;
    }

    // Atualiza eventuais registros legados (ex: g-blink, s-imminent-doom) em uma única query
    const legacyUpdated = await sql`
      UPDATE game_entities_db AS target
      SET name_pt = src.name_pt, patch_code = src.patch_code
      FROM (
        SELECT name_en, name_pt, patch_code
        FROM game_entities_db
        WHERE id LIKE 'gem-%' OR id LIKE 'sup-%'
      ) AS src
      WHERE target.type IN ('gem', 'support')
        AND target.id NOT LIKE 'gem-%'
        AND target.id NOT LIKE 'sup-%'
        AND LOWER(target.name_en) = LOWER(src.name_en)
        AND (target.name_pt <> src.name_pt OR target.patch_code <> src.patch_code)
    `;

    console.log(
      `✅ Postgres atualizado: ${upserted} gemas/suportes upsertados (patch 1.0.1) + ${legacyUpdated.count} registros legados corrigidos.`
    );
  } finally {
    await sql.end();
  }
}

async function main() {
  console.log("⏳ Baixando traduções oficiais PT-BR (Patch 1.0.1) de poe2db.tw/pt...");
  const [skillHtml, supportHtml, spiritHtml] = await Promise.all([
    fetchHtml("https://poe2db.tw/pt/Skill_Gems"),
    fetchHtml("https://poe2db.tw/pt/Support_Gems"),
    fetchHtml("https://poe2db.tw/pt/Spirit_Gems"),
  ]);

  const spiritCards = [
    ...parseGemCards(spiritHtml, "gem", true),
    ...parseGemcuttingAnchors(spiritHtml, "gem", true),
  ];
  const spiritSlugSet = new Set(spiritCards.map((s) => s.slug.toLowerCase()));

  const skillCards = [
    ...parseGemCards(skillHtml, "gem", false),
    ...parseGemcuttingAnchors(skillHtml, "gem", false),
  ];

  const supportCards = [
    ...parseGemCards(supportHtml, "support", false),
    ...parseGemcuttingAnchors(supportHtml, "support", false),
  ];

  // Deduplica mantendo sempre o card mais completo (com descrição/tags)
  const mergedMap = new Map<string, Poe2DbGemEntry>();

  const ingest = (list: Poe2DbGemEntry[]) => {
    for (const entry of list) {
      const key = `${entry.type}|${entry.nameEn.toLowerCase()}`;
      const existing = mergedMap.get(key);
      if (!existing) {
        mergedMap.set(key, {
          ...entry,
          isSpirit:
            entry.isSpirit ||
            (entry.type === "gem" && spiritSlugSet.has(entry.slug.toLowerCase())),
          attribute:
            entry.isSpirit ||
            (entry.type === "gem" && spiritSlugSet.has(entry.slug.toLowerCase()))
              ? "SPIRIT"
              : entry.attribute,
        });
      } else {
        // Enriquece se o novo tiver descrição/tags/ícone que faltavam
        if (!existing.descriptionPt && entry.descriptionPt) {
          existing.descriptionPt = entry.descriptionPt;
        }
        if (existing.tagsPt.length === 0 && entry.tagsPt.length > 0) {
          existing.tagsPt = entry.tagsPt;
        }
        if (!existing.levelTextPt && entry.levelTextPt) {
          existing.levelTextPt = entry.levelTextPt;
        }
        if (!existing.iconUrl && entry.iconUrl) {
          existing.iconUrl = entry.iconUrl;
        }
        if (entry.isSpirit) {
          existing.isSpirit = true;
          existing.attribute = "SPIRIT";
        }
      }
    }
  };

  ingest(spiritCards);
  ingest(skillCards);
  ingest(supportCards);

  const items = Array.from(mergedMap.values()).sort((a, b) =>
    a.nameEn.localeCompare(b.nameEn)
  );

  const gemsCount = items.filter((i) => i.type === "gem").length;
  const spiritCount = items.filter((i) => i.type === "gem" && i.isSpirit).length;
  const supportsCount = items.filter((i) => i.type === "support").length;

  const output: Poe2DbGemsFile = {
    source: "https://poe2db.tw/pt/Skill_Gems (+ Support_Gems + Spirit_Gems)",
    patchCode: "1.0.1",
    syncedAt: new Date().toISOString(),
    counts: {
      total: items.length,
      gems: gemsCount,
      spiritGems: spiritCount,
      supports: supportsCount,
    },
    items,
  };

  const outDir = path.join(process.cwd(), "src", "data", "generated");
  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "poe2db-gems-ptbr.json");
  await writeFile(outPath, JSON.stringify(output, null, 2), "utf-8");

  console.log(
    `✅ Salvo ${items.length} gemas PT-BR em ${outPath} (Ativas: ${gemsCount}, Espírito: ${spiritCount}, Suportes: ${supportsCount})`
  );

  if (process.argv.includes("--db")) {
    await syncToPostgres(items);
  }
}

main().catch((err) => {
  console.error("❌ Erro no sync poe2db:", err);
  process.exit(1);
});
