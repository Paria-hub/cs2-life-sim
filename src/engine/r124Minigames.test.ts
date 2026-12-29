import { describe, expect, it } from "vitest";
import { createNewCareer } from "./gameLogic";
import { applyTrainingMinigameResult, type TrainingMinigameKind } from "./trainingMinigamesEngine";

describe("r124 playable CS2 training scenarios", () => {
  const base = createNewCareer({
    name: "MiniTester",
    originId: "FR",
    role: "AWPer",
    startYear: 2025,
    birthYear: 2005,
    difficulty: "normal"
  });

  const kinds: TrainingMinigameKind[] = ["aim", "reaction", "smoke", "defuse", "peek", "spray"];

  it("supports all 6 scenarios with AP/energy guards and bounded stat/map gains", () => {
    for (const k of kinds) {
      const noAp = applyTrainingMinigameResult({ ...base, ap: 0 }, k, "Mirage", 100, "fr");
      expect(noAp.ok).toBe(false);

      const lowE = applyTrainingMinigameResult(
        { ...base, stats: { ...base.stats, energy: 10 } },
        k,
        "Mirage",
        100,
        "en"
      );
      expect(lowE.ok).toBe(false);

      const res = applyTrainingMinigameResult(base, k, "Mirage", 90, "fr");
      expect(res.ok).toBe(true);
      expect(res.next.ap).toBe(base.ap - 1);
      expect(res.next.stats.energy).toBe(base.stats.energy - 12);
      expect(res.mapGain).toBe(6);
      expect(res.statGain).toBe(3);
    }
  });

  it("maps defuse to clutch, peek/spray to aim", () => {
    const def = applyTrainingMinigameResult(base, "defuse", "Inferno", 90, "fr");
    expect(def.next.stats.clutch).toBeGreaterThan(base.stats.clutch);

    const pk = applyTrainingMinigameResult(base, "peek", "Dust2", 90, "fr");
    expect(pk.next.stats.aim).toBeGreaterThan(base.stats.aim);

    const sp = applyTrainingMinigameResult(base, "spray", "Ancient", 90, "fr");
    expect(sp.next.stats.aim).toBeGreaterThan(base.stats.aim);
  });
});
