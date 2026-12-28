import { describe, expect, it } from "vitest";
import { createNewCareer } from "./gameLogic";
import { trainWithMentor } from "./mentorsAndCraftEngine";
import { getArchivedBansForYear, getProBanStatus, BANNED_PROS } from "../data/bannedPros";
import { buildHltvYearTop20 } from "./signatureAndAwardsEngine";
import { getProUnlockHint } from "./socialEngine";
import { PRO_PLAYERS } from "../data/gameData";
import { EXTRA_ROSTERS_BY_ERA } from "../data/rostersByEraExtra";

describe("r118 QA Red Team fixes", () => {
  it("clamps birthDay by month and leap year in createNewCareer", () => {
    const sFeb = createNewCareer({
      name: "TestBday",
      originId: "FR",
      role: "AWPer",
      startYear: 2013,
      birthYear: 1997,
      birthMonth: 1,
      birthDay: 31,
      difficulty: "normal"
    });
    expect(sFeb.birthDay).toBe(28);

    const sLeap = createNewCareer({
      name: "TestLeap",
      originId: "FR",
      role: "AWPer",
      startYear: 2016,
      birthYear: 2000,
      birthMonth: 1,
      birthDay: 31,
      difficulty: "normal"
    });
    expect(sLeap.birthDay).toBe(29);
  });

  it("enforces mentor minYear at runtime inside trainWithMentor", () => {
    const s = createNewCareer({
      name: "EarlyMentor",
      originId: "FR",
      role: "AWPer",
      startYear: 2014,
      birthYear: 1998,
      difficulty: "normal"
    });
    const rich = { ...s, elo: 2200, money: 50000, ap: 6 };
    const res = trainWithMentor(rich, "gla1ve", "fr");
    expect(res.ok).toBe(false);
    expect(res.reason).toContain("2025");
  });

  it("defaults bannedPros helpers to month=0 (no early-year spoiler)", () => {
    const sample = BANNED_PROS.find((p) => p.banMonth > 0);
    expect(sample).toBeDefined();
    if (sample) {
      expect(getProBanStatus(sample, sample.banYear)).toBe("active");
      expect(getArchivedBansForYear(sample.banYear).some((b) => b.id === sample.id)).toBe(false);
    }
  });

  it("removes London Conspiracy zeves/zEVES self-duplicate in 2016", () => {
    const roster = EXTRA_ROSTERS_BY_ERA["2016"]["London Conspiracy"] ?? [];
    const names = roster.map((m) => m.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });

  it("localizes buildHltvYearTop20 fallback and getProUnlockHint", () => {
    const s = createNewCareer({
      name: "LocTest",
      originId: "FR",
      role: "AWPer",
      startYear: 2016,
      birthYear: 1999,
      difficulty: "normal"
    });
    const topEn = buildHltvYearTop20(s, 2016, "en");
    expect(topEn.entries.length).toBeGreaterThan(0);
    expect(topEn.entries.some((e) => e.team === "Scene Pro")).toBe(false);
    expect(getProUnlockHint(PRO_PLAYERS[0]!, "en")).not.toContain("Croise-le");
    expect(getProUnlockHint(PRO_PLAYERS[0]!, "fr")).toContain("Croise-le");
  });
});
