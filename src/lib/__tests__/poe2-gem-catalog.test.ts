import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GET } from "../../app/api/poe2/gems/route";
import { PATCH_101_GEM_CHANGE_NOTES_PT } from "../../data/poe2-catalog";

async function getCatalog(params: URLSearchParams) {
  const response = await GET(
    new Request(`http://localhost/api/poe2/gems?${params.toString()}`)
  );
  assert.equal(response.status, 200);
  return (await response.json()) as {
    total: number;
    items: Array<{
      nameEn: string;
      namePt: string;
      patchStatus?: string;
      patchChangeNotePt?: string;
    }>;
  };
}

describe("API de catálogo de gemas", () => {
  it("não exclui gemas por afinidade estimada de classe", async () => {
    const catalog = await getCatalog(
      new URLSearchParams({
        kind: "gem",
        classId: "warrior",
        classOnly: "1",
        q: "contagion",
      })
    );

    assert.ok(catalog.items.some((item) => item.nameEn === "Contagion"));
  });

  it("inclui notas traduzidas de alterações do Patch 1.0.1 no filtro", async () => {
    const catalog = await getCatalog(
      new URLSearchParams({
        kind: "support",
        patchFilter: "changed",
        q: "streamlined rounds",
      })
    );

    assert.equal(catalog.total, 1);
    assert.equal(catalog.items[0]?.nameEn, "Streamlined Rounds");
    assert.equal(catalog.items[0]?.namePt, "Munições Aerodinâmicas");
    assert.match(catalog.items[0]?.patchChangeNotePt ?? "", /Custo de Mana/);
  });

  it("mapeia as notas do patch a gemas presentes no catálogo", async () => {
    const catalog = await getCatalog(
      new URLSearchParams({
        kind: "all",
        patchFilter: "changed",
        limit: "100",
      })
    );

    for (const nameEn of Object.keys(PATCH_101_GEM_CHANGE_NOTES_PT)) {
      assert.ok(
        catalog.items.some(
          (item) => item.nameEn.toLowerCase() === nameEn
        ),
        `Gema sem correspondência no catálogo: ${nameEn}`
      );
    }
  });
});
