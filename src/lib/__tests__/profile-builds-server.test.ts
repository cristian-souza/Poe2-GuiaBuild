import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateAndReconcileSkillsWithCatalog } from "../profile-builds-server";

describe("profile build skill reconciliation", () => {
  it("preserves official IDs and unsupported entries while checking the catalog", () => {
    const skills = [
      {
        id: "Metadata/Items/Gems/SkillGemSkeletalWarrior",
        support_skills: [
          { id: "Metadata/Items/Gems/SupportGemScattershot" },
        ],
      },
      {
        id: "Metadata/Items/Gems/SkillGemSkeletalWarriorWeaponSkill",
      },
      { id: "Metadata/Items/Gems/SkillGemNotInCatalog" },
    ];

    const result = validateAndReconcileSkillsWithCatalog(skills);

    assert.deepEqual(result.reconciled, skills);
    assert.ok(result.unmatchedSkills.includes("Not In Catalog"));
  });
});
