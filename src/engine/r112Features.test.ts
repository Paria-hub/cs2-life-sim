import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { buildHltvYearTop20 } from "./signatureAndAwardsEngine";
import { createNewCareer } from "./gameLogic";
import {
  computeMetaPrestigeSummary,
  computeNemesisSummary,
  MENTAL_CAMP_COST,
  runMentalCampSink,
  runOvergrindRiskReward
} from "./r110InsightsEngine";
import type { LangCode } from "../types/game";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";
import seasonCardRaw from "../components/SeasonObjectivesCard.tsx?raw";
import promptcadeRaw from "../../PROMPTCADE.md?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeCareer(name = "R112Tester") {
  return createNewCareer({
    name,
    originId: "FR",
    role: "AWPer",
    startYear: 2026,
    birthYear: 2005,
    difficulty: "normal",
    runSeed: "R112-SEED"
  });
}

describe("r112 (Promptcade Level 4): currency sink, risk-reward, UI juice & Nemesis +2% parity", () => {
  it("aligns Nemesis tooltip bonus with actual flat +2% match bonus", () => {
    const base = makeCareer("NemesisParity");
    const nem = computeNemesisSummary(
      {
        ...base,
        recentMatches: [
          { date: "2026-04", enemy: "Spirit", map: "Nuke", score: "9-13", won: false, rating: 0.9, eloDelta: -20, side: "CT" },
          { date: "2026-03", enemy: "Spirit", map: "Mirage", score: "8-13", won: false, rating: 0.88, eloDelta: -21, side: "T" }
        ]
      },
      "fr"
    );
    expect(nem).not.toBeNull();
    expect(nem!.hypeBonusPct).toBe(2);
    expect(nem!.hint).toContain("+2% match");
  });

  it("enforces Mental Camp currency sink funds, monthly cooldown, bounds & 6 langs", () => {
    const base = makeCareer("CampTest");
    const broke = runMentalCampSink({ ...base, money: 500 }, "en");
    expect(broke.ok).toBe(false);

    const rich = { ...base, money: 5000, tiltLevel: 30, stats: { ...base.stats, mental: 60, energy: 70, rep: 20 } };
    const ok = runMentalCampSink(rich, "fr");
    expect(ok.ok).toBe(true);
    expect(ok.next.money).toBe(5000 - MENTAL_CAMP_COST);
    expect(ok.next.tiltLevel).toBe(10);
    expect(ok.next.stats.mental).toBe(75);
    expect(ok.next.stats.energy).toBe(85);
    expect(ok.next.stats.rep).toBe(22);

    const twice = runMentalCampSink(ok.next, "fr");
    expect(twice.ok).toBe(false);
    expect(twice.next.money).toBe(ok.next.money);

    const ended = runMentalCampSink({ ...rich, ended: true }, "de");
    expect(ended.ok).toBe(false);

    const msgs = new Set(ALL_LANGS.map((l) => runMentalCampSink(rich, l).msg));
    expect(msgs.size).toBe(6);
  });

  it("enforces Overgrind risk-reward energy guard, stat bounds & 6 langs", () => {
    const base = makeCareer("GrindTest");
    const tired = runOvergrindRiskReward({ ...base, stats: { ...base.stats, energy: 10 } }, "en");
    expect(tired.ok).toBe(false);

    const fresh = { ...base, tiltLevel: 10, stats: { ...base.stats, energy: 80, aim: 70, sense: 60 } };
    const res = runOvergrindRiskReward(fresh, "fr");
    expect(res.ok).toBe(true);
    expect(res.next.stats.energy).toBe(55);
    expect(res.next.stats.aim).toBe(72);
    expect(res.next.stats.sense).toBe(61);
    expect(res.next.tiltLevel).toBe(16);

    const capped = runOvergrindRiskReward({ ...fresh, stats: { ...fresh.stats, aim: 100, sense: 100 } }, "es");
    expect(capped.next.stats.aim).toBe(100);
    expect(capped.next.stats.sense).toBe(100);

    const msgs = new Set(ALL_LANGS.map((l) => runOvergrindRiskReward(fresh, l).msg));
    expect(msgs.size).toBe(6);
  });

  it("blocks unsigned Free Agents / 1-match players from HLTV Top 20 (r113)", () => {
    const rookie = makeCareer("Paria");
    const freeAgent1Match = {
      ...rookie,
      year: 2013,
      startYear: 2013,
      matchesPlayed: 1,
      wins: 1,
      ratingSum: 1.45,
      lansPlayed: 0,
      contract: null
    };
    const resAm = buildHltvYearTop20(freeAgent1Match, 2013);
    expect(resAm.playerRank).toBeNull();
    expect(resAm.entries.some((e) => e.isPlayer)).toBe(false);

    const eligiblePro = {
      ...freeAgent1Match,
      matchesPlayed: 12,
      wins: 9,
      ratingSum: 15.6,
      lansPlayed: 4,
      majorsWon: 1,
      mvps: 1
    };
    const resPro = buildHltvYearTop20(eligiblePro, 2013);
    expect(resPro.playerRank).not.toBeNull();
    expect(resPro.entries.find((e) => e.isPlayer)?.bigEvents).toBe(5);
  });

  it("computes Meta Prestige summary, ships UI juice + PROMPTCADE.md, keeps locks & syncs r113", () => {
    const base = makeCareer("MetaTest");
    const meta = computeMetaPrestigeSummary(
      {
        ...base,
        elo: 2100,
        claimedSeasonObjectives: ["2025:elo", "2026:winrate"],
        eloHistory: [{ year: 2025, month: 10, elo: 2450, rating: 1.2 }]
      },
      "en"
    );
    expect(meta.totalClaimed).toBe(2);
    expect(meta.peakElo).toBe(2450);

    const labels = new Set(ALL_LANGS.map((l) => computeMetaPrestigeSummary(base, l).label));
    expect(labels.size).toBe(6);

    expect(seasonCardRaw).toContain("r112-shine");
    expect(seasonCardRaw).toContain("playBeep");
    expect(seasonCardRaw).toContain("cs2-round-badge-pop");
    expect(promptcadeRaw).toContain("CS2 Life Sim");

    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const revMatch = /^2026-12-\d{2}-r(\d+)$/.exec(PATCH_REVISION);
    expect(Number(revMatch?.[1] ?? 0)).toBeGreaterThanOrEqual(113);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      expect((PATCH_NOTES[0]!.summary[l] ?? "").trim()).toMatch(/r91–r\d+/);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
