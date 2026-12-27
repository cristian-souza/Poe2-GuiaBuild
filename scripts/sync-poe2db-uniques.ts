/**
 * Sincronizador oficial de traduções PT-BR de Itens Únicos (Patch 1.0.1) via poe2db.tw/pt/Unique_item
 *
 * Gera: src/data/generated/poe2db-uniques-ptbr.json
 * Uso:  npx tsx scripts/sync-poe2db-uniques.ts
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export interface Poe2DbUniqueEntry {
  slug: string;
  nameEn: string;
  namePt: string;
  baseTypePt?: string;
  slotPt?: string;
  requirementsPt?: string;
  implicitsPt: string[];
  explicitsPt: string[];
  iconUrl?: string;
  patchCode: string;
}

export interface Poe2DbUniquesFile {
  source: string;
  patchCode: string;
  syncedAt: string;
  counts: {
    total: number;
  };
  items: Poe2DbUniqueEntry[];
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

function extractModLines(block: string, className: "implicitMod" | "explicitMod"): string[] {
  const regex = new RegExp(
    `<div class="${className}"[^>]*>([\\s\\S]*?)<\\/div>`,
    "gi"
  );
  const lines: string[] = [];
  for (const m of block.matchAll(regex)) {
    const cleaned = stripTags(m[1]);
    for (const line of cleaned.split("\n")) {
      const t = line.trim();
      if (t) lines.push(t);
    }
  }
  return lines;
}

async function main() {
  const url = "https://poe2db.tw/pt/Unique_item";
  console.log(`Baixando ${url}...`);
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ao acessar ${url}`);
  }
  const html = await res.text();
  console.log(`HTML baixado: ${(html.length / 1024).toFixed(1)} KB`);

  // Cada card de único fica em <div class="col"><div class="d-flex border-top rounded">...
  const blocks = html.split('<div class="col"><div class="d-flex border-top rounded">').slice(1);
  console.log(`Blocos encontrados: ${blocks.length}`);

  const byKey = new Map<string, Poe2DbUniqueEntry>();

  for (const rawBlock of blocks) {
    // Corta no início do próximo fechamento de seção/tab para evitar vazar texto
    const block = rawBlock.split('<div class="col">')[0] ?? rawBlock;

    const linkMatch =
      /<a class="UniqueItem"[^>]*href="\/pt\/([^"#?]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(
        block
      );
    if (!linkMatch) continue;

    const slug = linkMatch[1].trim();
    const linkInner = linkMatch[2];
    const namePtMatch = /<span class="uniqueName">([\s\S]*?)<\/span>/i.exec(linkInner);
    const typeLineMatch = /<span class="uniqueTypeLine">([\s\S]*?)<\/span>/i.exec(linkInner);

    const namePt = namePtMatch ? stripTags(namePtMatch[1]) : stripTags(linkInner);
    const baseTypePt = typeLineMatch ? stripTags(typeLineMatch[1]) : undefined;
    const nameEn = slugToEnglishName(slug);
    if (!namePt || !nameEn) continue;

    const iconMatch = /<img[^>]+src="([^"]+)"/i.exec(block);
    const iconUrl = iconMatch ? iconMatch[1] : undefined;

    const reqMatch = /<div class="requirements"[^>]*>([\s\S]*?)<\/div>/i.exec(block);
    const requirementsPt = reqMatch ? stripTags(reqMatch[1]).replace(/\s{2,}/g, " ") : undefined;

    const implicitsPt = extractModLines(block, "implicitMod");
    const explicitsPt = extractModLines(block, "explicitMod");

    const key = namePt.toLowerCase();
    const existing = byKey.get(key);
    // Mantém a entrada mais rica se houver repetição no HTML de abas diferentes
    if (
      !existing ||
      explicitsPt.length + implicitsPt.length >
        existing.explicitsPt.length + existing.implicitsPt.length
    ) {
      byKey.set(key, {
        slug,
        nameEn,
        namePt,
        ...(baseTypePt ? { baseTypePt } : {}),
        ...(requirementsPt ? { requirementsPt } : {}),
        implicitsPt,
        explicitsPt,
        ...(iconUrl ? { iconUrl } : {}),
        patchCode: "1.0.1",
      });
    }
  }

  const items = Array.from(byKey.values()).sort((a, b) =>
    a.namePt.localeCompare(b.namePt, "pt-BR")
  );

  const out: Poe2DbUniquesFile = {
    source: "https://poe2db.tw/pt/Unique_item",
    patchCode: "1.0.1",
    syncedAt: new Date().toISOString(),
    counts: { total: items.length },
    items,
  };

  const outDir = path.join(process.cwd(), "src", "data", "generated");
  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "poe2db-uniques-ptbr.json");
  await writeFile(outPath, JSON.stringify(out, null, 2), "utf-8");

  console.log(`Salvo ${items.length} itens únicos PT-BR em ${outPath}`);
  for (const sampleName of [
    "Bandoleira de Belmund",
    "Empunhadura de Berek",
    "Passagem de Berek",
    "Descanso de Berek",
    "Fivela da Herança",
    "Joiaúmbria",
  ]) {
    const found = items.find((i) => i.namePt.toLowerCase() === sampleName.toLowerCase());
    if (found) {
      console.log(`\n[SAMPLE] ${found.namePt} (${found.nameEn})`);
      console.log("  req:", found.requirementsPt ?? "");
      console.log("  imp:", found.implicitsPt);
      console.log("  exp:", found.explicitsPt);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
