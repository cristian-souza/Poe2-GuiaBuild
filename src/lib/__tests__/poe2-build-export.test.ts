import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  BuildExportValidationError,
  buildActStageExportFilesFromRaw,
  normalizeOfficialPassiveGameId,
  parseBuildSkillsList,
  parseOfficialPoe2BuildJson,
  resolveOfficialAscendancyId,
  resolveOfficialGemMetadataId,
  serializeParsedSkillGroups,
  toGameCompatiblePoe2BuildObject,
  type Poe2BuildFileSchema,
} from "../poe2-build-export";
import { countSocketableSkillGroups } from "../poe2-skills-integrity";

describe("poe2-build-export (schema oficial PoE 2 — todas as classes)", () => {
  it("resolve todas as 27 ascendâncias oficiais do poe2-passive-tree.json", () => {
    const treePath = path.join(
      process.cwd(),
      "public",
      "data",
      "poe2-passive-tree.json"
    );
    const tree = JSON.parse(fs.readFileSync(treePath, "utf8")) as {
      classes: Array<{
        ascendancies?: Array<{ id: string; slug: string; name: string }>;
      }>;
    };

    let checked = 0;
    for (const cls of tree.classes) {
      for (const asc of cls.ascendancies ?? []) {
        assert.equal(
          resolveOfficialAscendancyId(asc.name),
          asc.id,
          `Falha ao resolver nome "${asc.name}" -> "${asc.id}"`
        );
        assert.equal(
          resolveOfficialAscendancyId(asc.slug),
          asc.id,
          `Falha ao resolver slug "${asc.slug}" -> "${asc.id}"`
        );
        assert.equal(
          resolveOfficialAscendancyId(asc.id),
          asc.id,
          `Falha ao resolver id "${asc.id}" -> "${asc.id}"`
        );
        checked++;
      }
    }

    assert.equal(checked, 27);
    assert.equal(resolveOfficialAscendancyId("Desconhecida"), undefined);
  });

  it("resolve gemas oficiais de todas as classes via Gems.lua (gameId exato da GGG)", () => {
    // Witch / Minions (incluindo IDs internos reais da GGG)
    assert.equal(
      resolveOfficialGemMetadataId("Skeletal Sniper"),
      "Metadata/Items/Gems/SkillGemSkeletalWarrior"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Skeletal Warrior"),
      "Metadata/Items/Gems/SkillGemSkeletalWarriorWeaponSkill"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Prolonged Duration I"),
      "Metadata/Items/Gems/SupportGemPersistence"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Meat Shield II"),
      "Metadata/Items/Gems/SupportGemMeatShieldTwo"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Elemental Armament II"),
      "Metadata/Items/Gems/SupportGemPrimalArmamentTwo"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Ignite I"),
      "Metadata/Items/Gems/SupportGemIgnition"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Multishot I"),
      "Metadata/Items/Gems/SupportGemScattershot"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Last Gasp"),
      "Metadata/Items/Gem/SupportGemLastGasp"
    );
    // Outras classes (Warrior, Ranger, Sorceress, Monk, Druid)
    assert.equal(
      resolveOfficialGemMetadataId("Earthquake"),
      "Metadata/Items/Gems/SkillGemEarthquake"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Lightning Arrow"),
      "Metadata/Items/Gems/SkillGemLightningArrow"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Spark"),
      "Metadata/Items/Gems/SkillGemSpark"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Tempest Flurry"),
      "Metadata/Items/Gems/SkillGemTempestFlurry"
    );
    assert.equal(
      resolveOfficialGemMetadataId("Entangle"),
      "Metadata/Items/Gem/SkillGemEntangle"
    );
    // Chave sintética PoB -> gameId real GGG
    assert.equal(
      resolveOfficialGemMetadataId("Metadata/Items/Gems/SkillGemBrutalitySupport"),
      "Metadata/Items/Gems/SupportGemBrutality"
    );
    // Ascendancy skill preservada
    assert.equal(
      resolveOfficialGemMetadataId(
        "Metadata/Items/Gem/SkillGemAscendancySummonInfernalHound"
      ),
      "Metadata/Items/Gem/SkillGemAscendancySummonInfernalHound"
    );
    // Desconhecida ignorada
    assert.equal(resolveOfficialGemMetadataId("Gema Inventada XYZ"), null);
  });

  it("normaliza todos os 234 gameIds de skillOverrides de todas as classes para nós base da árvore", () => {
    const treePath = path.join(
      process.cwd(),
      "public",
      "data",
      "poe2-passive-tree.json"
    );
    const tree = JSON.parse(fs.readFileSync(treePath, "utf8")) as {
      nodes: Array<{ id: string; gameId?: string }>;
      skillOverrides: Record<string, { gameId?: string }>;
      classes: Array<{
        overridePairs?: Record<string, string>;
        ascendancies?: Array<{ overridePairs?: Record<string, string> }>;
      }>;
    };
    const byId = new Map(tree.nodes.map((n) => [String(n.id), n]));
    const validBaseGameIds = new Set(
      tree.nodes.map((n) => n.gameId).filter(Boolean)
    );

    let verified = 0;
    for (const cls of tree.classes) {
      const pairsList = [
        cls.overridePairs ?? {},
        ...(cls.ascendancies ?? []).map((a) => a.overridePairs ?? {}),
      ];
      for (const pairs of pairsList) {
        for (const [baseId, ovId] of Object.entries(pairs)) {
          const ovGameId = tree.skillOverrides[String(ovId)]?.gameId;
          const baseGameId = byId.get(String(baseId))?.gameId;
          if (ovGameId && baseGameId) {
            const normalized = normalizeOfficialPassiveGameId(ovGameId);
            assert.equal(normalized, baseGameId);
            assert.equal(validBaseGameIds.has(normalized), true);
            verified++;
          }
        }
      }
    }

    assert.ok(verified >= 200, `Esperava >= 200 overrides verificados, obteve ${verified}`);
  });

  it("gera JSON estrito compatível com o cliente PoE 2 (passivas, skills, slots, Ring3 e unique_name)", () => {
    const raw: Poe2BuildFileSchema = {
      name: "INFERNALISTA ! DEMON MAGUS + ARQUEIROS — — Ato 1",
      author: "PoE2 GuiaBuild",
      link: "http://localhost:3000/build-planner?saved=123",
      description: "Pontos: 21/122",
      class: "Witch",
      ascendancy: "Infernalist",
      passives: [
        "witch_start2",
        {
          id: "intelligence38",
          weapon_set: 1,
          additional_text: "+5 Intelligence (+5 Inteligência)",
        },
        "witch_start2", // duplicada removida
      ],
      skills: [
        {
          id: "Skeletal Sniper",
          level_interval: [1, 100],
          additional_text: "Main DPS",
          support_skills: [
            { id: "Rapid Attacks I", level_interval: [1, 100] },
            { id: "Multishot I" },
          ],
        },
      ],
      inventory_slots: [
        {
          slotId: "weapon",
          slotLabelPt: "Arma Principal (Set I)",
          itemNamePt: "Cetro Barulhento",
          itemNameEn: "Doom Breaker",
          baseTypeEn: "Rattling Sceptre",
          rarity: "rare",
          priorityStatsPt: [],
          implicitsPt: ["Concede Habilidade: Guerreiro Esqueleto"],
          explicitsPt: ["+1 ao Nível de todas as Habilidades de Lacaio"],
        },
        {
          slotId: "ring3",
          slotLabelPt: "Anel 3 (Ritualista)",
          itemNamePt: "Snakepit",
          itemNameEn: "Snakepit",
          baseTypeEn: "Pearl Ring",
          rarity: "unique",
          priorityStatsPt: [],
          explicitsPt: ["Left ring slot: Projectiles Fork"],
        },
        {
          slotId: "lifeFlask",
          slotLabelPt: "Frasco de Vida",
          itemNamePt: "Frasco de Vida Maior",
          itemNameEn: "Greater Life Flask",
          baseTypeEn: "Greater Life Flask",
          rarity: "magic",
          priorityStatsPt: [],
          explicitsPt: ["Cargas aumentadas em 28%"],
        },
        {
          slotId: "manaFlask",
          slotLabelPt: "Frasco de Mana",
          itemNamePt: "Frasco de Mana Mediano",
          itemNameEn: "Medium Mana Flask",
          baseTypeEn: "Medium Mana Flask",
          rarity: "normal",
          priorityStatsPt: [],
          explicitsPt: ["Recupera 70 de Mana"],
        },
      ],
      active_act: "act1",
      build_mode: "single",
      progression_status: "in_progress",
    };

    const gameObj = toGameCompatiblePoe2BuildObject(raw);
    const allowedRootKeys = new Set([
      "name",
      "author",
      "link",
      "description",
      "ascendancy",
      "passives",
      "skills",
      "inventory_slots",
    ]);

    for (const key of Object.keys(gameObj)) {
      assert.equal(
        allowedRootKeys.has(key),
        true,
        `chave inesperada na raiz do .build: ${key}`
      );
    }

    assert.equal(gameObj.name, "INFERNALISTA ! DEMON MAGUS + ARQUEIROS — Ato 1");
    assert.equal(gameObj.link, undefined);
    assert.equal(gameObj.ascendancy, "Witch1");
    assert.deepEqual(gameObj.passives, [
      { id: "sorcerer_start2" },
      {
        id: "intelligence38",
        weapon_set: 1,
        additional_text: "+5 Intelligence (+5 Inteligência)",
      },
    ]);
    assert.deepEqual(gameObj.skills, [
      {
        id: "Metadata/Items/Gems/SkillGemSkeletalWarrior",
        level_interval: [1, 100],
        additional_text: "Main DPS",
        support_skills: [
          {
            id: "Metadata/Items/Gems/SupportGemMartialTempo",
            level_interval: [1, 100],
          },
          { id: "Metadata/Items/Gems/SupportGemScattershot" },
        ],
      },
    ]);
    assert.equal(gameObj.inventory_slots?.length, 4);
    assert.deepEqual(
      gameObj.inventory_slots?.map((s) => ({
        inventory_id: s.inventory_id,
        slot_x: s.slot_x,
        slot_y: s.slot_y,
        unique_name: s.unique_name,
      })),
      [
        { inventory_id: "Weapon1", slot_x: 0, slot_y: 0, unique_name: undefined },
        { inventory_id: "Ring3", slot_x: 0, slot_y: 0, unique_name: "Snakepit" },
        { inventory_id: "Flask1", slot_x: 0, slot_y: 0, unique_name: undefined },
        { inventory_id: "Flask1", slot_x: 1, slot_y: 0, unique_name: undefined },
      ]
    );
  });

  it("preserva a identidade das skills esqueléticas e metadados no round-trip", () => {
    const rawSkills = [
      {
        id: "Metadata/Items/Gems/SkillGemSkeletalWarrior",
        level_interval: [1, 40],
        additional_text: "Atirador",
        support_skills: [
          {
            id: "Metadata/Items/Gems/SupportGemBrutality",
            level_interval: 12,
            additional_text: "Suporte nivelado",
          },
        ],
      },
      {
        id: "Metadata/Items/Gems/SkillGemSkeletalWarriorWeaponSkill",
        support_skills: [{ id: "Metadata/Items/Gems/SupportGemScattershot" }],
      },
    ];
    const parsed = parseBuildSkillsList(rawSkills);

    assert.equal(parsed.length, 2);
    assert.deepEqual(
      parsed.map((group) => group.activeNameEn),
      ["Skeletal Sniper", "Skeletal Warrior"]
    );
    assert.deepEqual(serializeParsedSkillGroups(parsed), rawSkills);
  });

  it("distingue a habilidade Blood Rage do suporte Bloodthirst pelo ID", () => {
    const [group] = parseBuildSkillsList([
      {
        id: "Metadata/Items/Gems/SkillGemBloodRage",
        support_skills: [
          { id: "Metadata/Items/Gems/SupportGemBloodRage" },
        ],
      },
    ]);

    assert.equal(group.activeNameEn, "Blood Rage");
    assert.equal(group.supports[0].nameEn, "Bloodthirst");
    assert.equal(group.supports[0].namePt, "Sede de Sangue");
    assert.deepEqual(serializeParsedSkillGroups([group]), [
      {
        id: "Metadata/Items/Gems/SkillGemBloodRage",
        support_skills: [
          { id: "Metadata/Items/Gems/SupportGemBloodRage" },
        ],
      },
    ]);
  });

  it("não conta habilidades inatas nos nove espaços e não trunca suportes", () => {
    const parsed = parseBuildSkillsList([
      { id: "Metadata/Items/Gems/SkillGemSkeletalWarriorWeaponSkill" },
      { id: "Metadata/Items/Gem/SkillGemAscendancySummonInfernalHound" },
      {
        id: "Spark",
        support_skills: Array.from({ length: 6 }, (_, index) => ({
          id: `Support ${index + 1}`,
        })),
      },
    ]);
    const serialized = serializeParsedSkillGroups(parsed);

    assert.equal(countSocketableSkillGroups(parsed), 1);
    assert.equal(parsed[2].supports.length, 6);
    assert.notEqual(typeof serialized[2], "string");
    if (typeof serialized[2] !== "string") {
      assert.equal(serialized[2].support_skills?.length, 6);
    }
  });

  it("reconhece o ato indicado no nome quando o .build não tem active_act", () => {
    const parsed = parseOfficialPoe2BuildJson(
      JSON.stringify({ name: "Plant Oracle Druid", skills: [] }),
      "Act 2 - Plant Oracle Druid.build"
    );

    assert.equal(parsed.activeAct, "act2");
  });

  it("recusa exportar IDs desconhecidos em vez de descartá-los", () => {
    assert.throws(
      () =>
        toGameCompatiblePoe2BuildObject({
          name: "Build de teste",
          passives: [],
          skills: [
            { id: "Skill Desconhecida" },
            { id: "Spark", support_skills: [{ id: "Gema de Suporte Inventada" }] },
          ],
          inventory_slots: [],
        }),
      (error) =>
        error instanceof BuildExportValidationError &&
        /Skill Desconhecida/.test(error.message) &&
        /Gema de Suporte Inventada/.test(error.message)
    );
  });

  it("buildActStageExportFilesFromRaw exporta cada ato no formato oficial do jogo", () => {
    const raw: Poe2BuildFileSchema = {
      name: "Infernalista —",
      ascendancy: "Infernalist",
      class: "Witch",
      passives: ["witch_start2"],
      skills: [{ id: "Contagion" }],
      inventory_slots: [],
      build_mode: "progression",
      active_act: "act1",
      act_stages: {
        act1: {
          allocatedNodeIds: ["witch_start2", "minion_offence9"],
          skills: [{ id: "Volcano" }],
          gearSlots: [
            {
              slotId: "helmet",
              slotLabelPt: "Elmo",
              itemNamePt: "Elmo",
              itemNameEn: "Brimmed Helm",
              baseTypeEn: "Brimmed Helm",
              rarity: "magic",
              priorityStatsPt: [],
              explicitsPt: ["+10 à Força"],
            },
          ],
        },
      },
    };

    const files = buildActStageExportFilesFromRaw(raw);
    assert.equal(files.length, 1);
    const parsed = JSON.parse(files[0].content);
    assert.equal(parsed.ascendancy, "Witch1");
    assert.equal(parsed.class, undefined);
    assert.equal(parsed.active_act, undefined);
    assert.equal(parsed.build_mode, undefined);
    assert.equal(parsed.inventory_slots[0].inventory_id, "Helm1");
    assert.equal(parsed.skills[0].id, "Metadata/Items/Gems/SkillGemVolcano");
    assert.equal(parsed.passives[0].id, "sorcerer_start2");
  });

  it("não vaza passivas do último ato para atos anteriores e converte nodeIds numéricos no Perfil", () => {
    assert.equal(normalizeOfficialPassiveGameId("10192"), "sorcerer_start2");
    assert.equal(normalizeOfficialPassiveGameId("8983"), "minion_offence9");

    const raw: Poe2BuildFileSchema = {
      name: "Infernalista",
      ascendancy: "Infernalist",
      class: "Witch",
      passives: ["10192", "8983", "spells55", "auras8"],
      skills: [{ id: "Contagion" }, { id: "Pain Offering" }],
      inventory_slots: [],
      build_mode: "progression",
      active_act: "act3",
      act_stages: {
        act1: {
          allocatedNodeIds: ["10192", "8983"],
          skills: [{ id: "Contagion" }],
          gearSlots: [],
        },
        act2: {
          // Sem allocatedNodeIds próprios: NÃO deve herdar as 4 passivas do Ato 3!
          gearSlots: [
            {
              slotId: "helmet",
              slotLabelPt: "Elmo",
              itemNamePt: "Elmo",
              itemNameEn: "Brimmed Helm",
              baseTypeEn: "Brimmed Helm",
              rarity: "magic",
              priorityStatsPt: [],
              explicitsPt: ["+10 à Força"],
            },
          ],
        },
        act3: {
          allocatedNodeIds: ["10192", "8983", "spells55", "auras8"],
          skills: [{ id: "Contagion" }, { id: "Pain Offering" }],
          gearSlots: [],
        },
      },
    };

    const files = buildActStageExportFilesFromRaw(raw);
    assert.equal(files.length, 3);

    const f1 = JSON.parse(files[0].content);
    const f2 = JSON.parse(files[1].content);
    const f3 = JSON.parse(files[2].content);

    assert.deepEqual(
      f1.passives.map((p: { id: string }) => p.id),
      ["sorcerer_start2", "minion_offence9"]
    );
    assert.equal(f2.passives.length, 0);
    assert.equal(f3.passives.length, 4);
    assert.equal(f1.skills.length, 1);
    assert.equal(f2.skills, undefined);
    assert.equal(f3.skills.length, 2);
  });
});
