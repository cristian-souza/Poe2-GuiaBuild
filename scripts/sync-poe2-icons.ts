/**
 * Sincroniza o mapa oficial de ícones individuais do Path of Exile 2 (CDN PoE2DB)
 * para TODOS os Itens Únicos, Gemas Ativas, Gemas de Espírito, Suportes, Runas,
 * Núcleos d'Alma (Soul Cores), Charms, Frascos e Bases de Equipamentos.
 *
 * Uso: npx tsx scripts/sync-poe2-icons.ts
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const CDN_PREFIX = "https://cdn.poe2db.tw/image/";

const PAGES = [
  "Unique_item",
  "Skill_Gems",
  "Spirit_Gems",
  "Support_Gems",
  "Soul_Core",
  "Runes",
  "Augment",
  "Charms",
  "Life_Flasks",
  "Mana_Flasks",
  "Amulets",
  "Rings",
  "Belts",
  "Helmets",
  "Body_Armours",
  "Gloves",
  "Boots",
  "Shields",
  "Tower_Shields",
  "Targes",
  "Crest_Shields",
  "Bucklers",
  "Foci",
  "Quivers",
  "Wands",
  "Staves",
  "Quarterstaves",
  "Bows",
  "Crossbows",
  "Spears",
  "Sceptres",
  "One_Hand_Maces",
  "Two_Hand_Maces",
  "One_Hand_Swords",
  "Two_Hand_Swords",
  "One_Hand_Axes",
  "Two_Hand_Axes",
  "Daggers",
  "Claws",
  "Flails",
  "Talismans",
  "Jewels",
];

function decodeHtml(str: string): string {
  return str
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .trim();
}

function toRelativeArtPath(url: string): string {
  return url.startsWith(CDN_PREFIX) ? url.slice(CDN_PREFIX.length) : url;
}

interface ExtractedPair {
  key: string;
  path: string;
  exact: boolean;
}

function extractIconPairs(html: string): ExtractedPair[] {
  const pairs: ExtractedPair[] = [];

  // Padrão A (100% exato): <a ... href="Astramentis"><img ... src="https://cdn.poe2db.tw/image/Art/..." alt="Astramentis" ...></a>
  const reAnchorImg =
    /<a\s+[^>]*href="([^"#?]+)"[^>]*>\s*<img[^>]*src="(https:\/\/cdn\.poe2db\.tw\/image\/Art\/[^"]+\.webp)"[^>]*alt="([^"]{2,80})"/g;
  let m: RegExpExecArray | null;
  while ((m = reAnchorImg.exec(html)) !== null) {
    let hrefName = m[1];
    try {
      hrefName = decodeURIComponent(hrefName);
    } catch {
      // mantém literal
    }
    hrefName = decodeHtml(hrefName.replace(/_/g, " "));
    const imgPath = toRelativeArtPath(m[2]);
    const altName = decodeHtml(m[3]);
    if (imgPath.includes("Art/2DArt/UIImages/")) continue;
    if (altName && !/^\d+$/.test(altName)) {
      pairs.push({ key: altName.toLowerCase(), path: imgPath, exact: true });
    }
    if (hrefName && !hrefName.includes("/") && !/^\d+$/.test(hrefName)) {
      pairs.push({ key: hrefName.toLowerCase(), path: imgPath, exact: true });
    }
  }

  // Padrão A2 (<img> com alt explícito do item)
  const reImgAlt =
    /<img[^>]*src="(https:\/\/cdn\.poe2db\.tw\/image\/Art\/[^"]+\.webp)"[^>]*alt="([^"]{2,80})"/g;
  while ((m = reImgAlt.exec(html)) !== null) {
    const imgPath = toRelativeArtPath(m[1]);
    const altName = decodeHtml(m[2]);
    if (imgPath.includes("Art/2DArt/UIImages/")) continue;
    if (altName && !/^\d+$/.test(altName)) {
      pairs.push({ key: altName.toLowerCase(), path: imgPath, exact: true });
    }
  }

  // Padrão B (proximidade estrita na mesma linha de tabela, sem cruzar </tr>)
  const reImgThenLink =
    /src="(https:\/\/cdn\.poe2db\.tw\/image\/Art\/[^"]+\.webp)"(?:(?!<\/tr>)[\s\S]){0,300}?<a\s+[^>]*class="[^"]*itemclass[^"]*|item_[^"]*"[^>]*href="[^"]+"[^>]*>([^<]{2,80})<\/a>/g;
  while ((m = reImgThenLink.exec(html)) !== null) {
    const imgPath = toRelativeArtPath(m[1]);
    const name = decodeHtml(m[2]);
    if (!name || name.startsWith("<") || /^\d+$/.test(name)) continue;
    if (imgPath.includes("Art/2DArt/UIImages/")) continue;
    pairs.push({ key: name.toLowerCase(), path: imgPath, exact: false });
  }

  // Padrão B2 (fallback de linha de tabela sem cruzar </tr> e sem cruzar outro <img)
  const reRowFallback =
    /src="(https:\/\/cdn\.poe2db\.tw\/image\/Art\/[^"]+\.webp)"(?:(?!<\/tr>|<img)[\s\S]){0,260}?<a\s+[^>]*href="[^"]+"[^>]*>([^<]{2,70})<\/a>/g;
  while ((m = reRowFallback.exec(html)) !== null) {
    const imgPath = toRelativeArtPath(m[1]);
    const name = decodeHtml(m[2]);
    if (!name || name.startsWith("<") || /^\d+$/.test(name)) continue;
    if (imgPath.includes("Art/2DArt/UIImages/")) continue;
    pairs.push({ key: name.toLowerCase(), path: imgPath, exact: false });
  }

  return pairs;
}

async function fetchPage(slug: string): Promise<ExtractedPair[]> {
  const url = `https://poe2db.tw/us/${slug}`;
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Poe2GuiaBuild/1.0",
        Accept: "text/html",
      },
    });
    if (!res.ok) {
      console.warn(`[sync:icons] ${slug} retornou ${res.status}`);
      return [];
    }
    const html = await res.text();
    const pairs = extractIconPairs(html);
    console.log(`[sync:icons] ${slug}: ${pairs.length} pares extraídos`);
    return pairs;
  } catch (err) {
    console.warn(`[sync:icons] Erro em ${slug}:`, (err as Error).message);
    return [];
  }
}

async function main() {
  const exactMap: Record<string, string> = {};
  const fallbackMap: Record<string, string> = {};

  for (let i = 0; i < PAGES.length; i += 5) {
    const batch = PAGES.slice(i, i + 5);
    const results = await Promise.all(batch.map((slug) => fetchPage(slug)));
    for (const pairs of results) {
      for (const { key, path: relPath, exact } of pairs) {
        if (exact) {
          if (!exactMap[key]) exactMap[key] = relPath;
        } else {
          if (!fallbackMap[key]) fallbackMap[key] = relPath;
        }
      }
    }
  }

  // Exact sempre tem prioridade sobre fallback
  const iconMap: Record<string, string> = { ...fallbackMap, ...exactMap };

  const outDir = path.join(process.cwd(), "src", "data", "generated");
  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "poe2-icon-map.json");
  await writeFile(outPath, JSON.stringify(iconMap, null, 0), "utf-8");

  console.log(
    `[sync:icons] Concluído! Exatos: ${Object.keys(exactMap).length} | Total mapeados: ${Object.keys(iconMap).length}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
