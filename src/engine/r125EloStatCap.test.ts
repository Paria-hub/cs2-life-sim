import { describe, expect, it } from "vitest";
import { clampStatsToEloCap, getEloStatCap } from "./balanceEngine";
import { createNewCareer } from "./gameLogic";
import { applyTrainingMinigameResult } from "./trainingMinigamesEngine";

describe("r125 Elo-based stat cap lock", () => {
  it("returns the expected cap for each FACEIT Elo tier", () => {
    expect(getEloStatCap(1000)).toBe(68);
    expect(getEloStatCap(1200)).toBe(75);
    expect(getEloStatCap(1500)).toBe(82);
    expect(getEloStatCap(1800)).toBe(88);
    expect(getEloStatCap(2001)).toBe(94);
    expect(getEloStatCap(2500)).toBe(100);
  });

  it("blocks training past the low-Elo cap without reducing legacy saves", () => {
    const base = createNewCareer({
      name: "CapTest",
      originId: "FR",
      role: "AWPer",
      startYear: 2025,
      birthYear: 2005,
      difficulty: "normal"
    });
    const atCap = { ...base, elo: 1000, stats: { ...base.stats, aim: 68 } };
    const res = applyTrainingMinigameResult(atCap, "aim", "Mirage", 100, "fr");
    expect(res.ok).toBe(true);
    expect(res.next.stats.aim).toBe(68);
    expect(res.statGain).toBe(0);
    expect(res.msg).toContain("Cap Elo 68");

    const legacy = { ...base, elo: 1000, stats: { ...base.stats, aim: 85 } };
    const clamped = clampStatsToEloCap({ ...legacy.stats, aim: 87 }, legacy.elo, legacy.stats);
    expect(clamped.aim).toBe(85);
  });
});
