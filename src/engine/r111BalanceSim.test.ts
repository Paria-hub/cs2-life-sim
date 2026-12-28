import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { createNewCareer } from "./gameLogic";
import { stepSeededRng } from "./seedRngEngine";
import {
  applyMonthlyVrsMomentumTick,
  claimSeasonObjectiveReward,
  computeSeasonObjectives,
  computeVrsEloSeries
} from "./r110InsightsEngine";
import {
  createHeadlessMatchState,
  resolveHeadlessMatchRound
} from "./matchRoomEngine";
import { clamp } from "./utils";
import type { LangCode, PlayerState } from "../types/game";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeCareer(name = "Sim10Y") {
  return createNewCareer({
    name,
    originId: "FR",
    role: "AWPer",
    startYear: 2024,
    birthYear: 2005,
    difficulty: "normal",
    runSeed: "SIM-10Y-SEED"
  });
}

describe("r111 (Road to 0.0.2): active loops, 10-season balance simulation & bundle split", () => {
  it("claims Season Objective rewards once, blocks double-claim & unearned claims across 6 langs", () => {
    const fresh = makeCareer("ClaimFresh");
    const unearned = claimSeasonObjectiveReward(fresh, "elo", "en");
    expect(unearned.ok).toBe(false);

    const ready: PlayerState = {
      ...fresh,
      elo: 2100,
      matchesPlayed: 10,
      wins: 7,
      lansPlayed: 3,
      fans: 1000,
      stats: { ...fresh.stats, rep: 20 }
    };
    const res1 = claimSeasonObjectiveReward(ready, "winrate", "fr");
    expect(res1.ok).toBe(true);
    expect(res1.next.fans).toBe(2500);
    expect(res1.next.claimedSeasonObjectives).toContain(`${ready.year}:winrate`);

    const doubleClaim = claimSeasonObjectiveReward(res1.next, "winrate", "fr");
    expect(doubleClaim.ok).toBe(false);
    expect(doubleClaim.next.fans).toBe(2500);

    const resElo = claimSeasonObjectiveReward(res1.next, "elo", "de");
    expect(resElo.ok).toBe(true);
    expect(resElo.next.stats.rep).toBe(23);

    const msgs = new Set(ALL_LANGS.map((l) => claimSeasonObjectiveReward(ready, "winrate", l).msg));
    expect(msgs.size).toBe(6);
  });

  it("applies active monthly VRS Momentum tick without punishing brand-new careers", () => {
    const fresh = makeCareer("VrsFresh");
    const t0 = applyMonthlyVrsMomentumTick({ ...fresh, matchesPlayed: 0 }, "fr");
    expect(t0.log).toBeNull();
    expect(t0.next.fans).toBe(fresh.fans);

    const decaying = applyMonthlyVrsMomentumTick({ ...fresh, matchesPlayed: 10, fans: 500, recentMatches: [] }, "en");
    expect(decaying.kind).toBe("bad");
    expect(decaying.next.fans).toBe(475);

    const comeback = applyMonthlyVrsMomentumTick(
      {
        ...fresh,
        matchesPlayed: 10,
        badStreak: 0,
        fans: 500,
        recentMatches: [
          { date: "2024-04", enemy: "G2", map: "Mirage", score: "13-8", won: true, rating: 1.2, eloDelta: 20, side: "CT" },
          { date: "2024-04", enemy: "NAVI", map: "Nuke", score: "13-9", won: true, rating: 1.2, eloDelta: 20, side: "T" },
          { date: "2024-03", enemy: "Vitality", map: "Inferno", score: "13-11", won: true, rating: 1.1, eloDelta: 18, side: "CT" },
          { date: "2024-03", enemy: "Spirit", map: "Dust2", score: "9-13", won: false, rating: 0.9, eloDelta: -18, side: "T" }
        ]
      },
      "fr"
    );
    expect(comeback.kind).toBe("good");
    expect(comeback.next.fans).toBe(600);
  });

  it("applies +2% Nemesis hype bonus when facing your Nemesis in MatchRoom", () => {
    const base = makeCareer("NemesisTest");
    const withNemesis: PlayerState = {
      ...base,
      recentMatches: [
        { date: "2024-04", enemy: "Spirit", map: "Nuke", score: "9-13", won: false, rating: 0.9, eloDelta: -20, side: "CT" },
        { date: "2024-03", enemy: "Spirit", map: "Mirage", score: "10-13", won: false, rating: 0.92, eloDelta: -19, side: "T" }
      ]
    };
    const mOther = createHeadlessMatchState(withNemesis, () => 0.5, "G2");
    const mNem = createHeadlessMatchState(withNemesis, () => 0.5, "Spirit");
    const opts = { bonus: 0, label: "Full", buyType: "full" as const, cheatActive: false, context: "online" as const, timeoutBonus: 0, lang: "fr" as const };
    const rOther = resolveHeadlessMatchRound(mOther, withNemesis, opts, () => 0.99);
    const rNem = resolveHeadlessMatchRound(mNem, withNemesis, opts, () => 0.99);
    expect(rNem.pct).toBe(rOther.pct + 2);
  });

  it("prefers real state.eloHistory in computeVrsEloSeries", () => {
    const base = makeCareer("HistTest");
    const series = computeVrsEloSeries({
      ...base,
      eloHistory: [
        { year: 2024, month: 0, elo: 1500, rating: 1.05 },
        { year: 2024, month: 1, elo: 1750, rating: 1.15 },
        { year: 2024, month: 2, elo: 1920, rating: 1.22 }
      ]
    });
    expect(series).toHaveLength(3);
    expect(series[0]!.elo).toBe(1500);
    expect(series[2]!.elo).toBe(1920);
  });

  it("stays balanced with zero NaN/Infinity over a deterministic 10-season (120-month) simulation", () => {
    let s = makeCareer("LongSim10Y");
    const rng = stepSeededRng("SIM-10Y-BALANCE", 1);
    let totalMatches = 0;

    for (let monthTick = 0; monthTick < 120; monthTick++) {
      // Simulate 2 matches per month (unless inactive break month every 12th month)
      const inactive = monthTick % 12 === 11;
      const matchesThisMonth = inactive ? 0 : 2;
      const recent = [...(s.recentMatches ?? [])];

      for (let k = 0; k < matchesThisMonth; k++) {
        const winProb = clamp(0.45 + (s.stats.aim - 50) * 0.004, 0.3, 0.72);
        const won = rng() < winProb;
        const eloDelta = won ? Math.round(18 + rng() * 14) : -Math.round(16 + rng() * 12);
        const enemy = ["Spirit", "NAVI", "G2", "Vitality", "FaZe"][Math.floor(rng() * 5)]!;
        recent.unshift({
          date: `${s.year}-${String(s.month + 1).padStart(2, "0")}`,
          enemy,
          map: "Mirage",
          score: won ? "13-9" : "9-13",
          won,
          rating: won ? 1.18 : 0.92,
          eloDelta,
          side: k % 2 === 0 ? "CT" : "T"
        });
        totalMatches++;
        s = {
          ...s,
          matchesPlayed: s.matchesPlayed + 1,
          wins: s.wins + (won ? 1 : 0),
          elo: clamp(s.elo + eloDelta, 100, 5000),
          money: Math.max(0, Math.round((s.money + (won ? 120 : 40)) * 100) / 100),
          fans: Math.min(50_000_000, s.fans + (won ? 80 : 15)),
          recentMatches: recent.slice(0, 12)
        };
      }

      // Monthly progression + active VRS momentum tick + Season Objective claims
      const nextMonth = (s.month + 1) % 12;
      const nextYear = s.year + (nextMonth === 0 ? 1 : 0);
      const tickRes = applyMonthlyVrsMomentumTick(
        {
          ...s,
          month: nextMonth,
          year: nextYear,
          age: s.age + (nextMonth === 0 ? 1 : 0),
          lansPlayed: nextMonth % 4 === 0 ? s.lansPlayed + 1 : s.lansPlayed,
          stats: { ...s.stats, aim: clamp(s.stats.aim + (monthTick % 3 === 0 ? 1 : 0), 0, 100) },
          eloHistory: [...(s.eloHistory ?? []), { year: nextYear, month: nextMonth, elo: s.elo, rating: 1.05 }].slice(-48)
        },
        "fr"
      );
      s = tickRes.next;

      for (const obj of computeSeasonObjectives(s, "fr")) {
        if (obj.done && !obj.claimed) {
          const claimed = claimSeasonObjectiveReward(s, obj.id, "fr");
          if (claimed.ok) s = claimed.next;
        }
      }

      // Per-month invariants
      expect(Number.isFinite(s.elo)).toBe(true);
      expect(s.elo).toBeGreaterThanOrEqual(100);
      expect(s.elo).toBeLessThanOrEqual(5000);
      expect(Number.isFinite(s.money)).toBe(true);
      expect(s.money).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(s.fans)).toBe(true);
      expect(s.fans).toBeGreaterThanOrEqual(0);
      expect(s.stats.rep).toBeGreaterThanOrEqual(0);
      expect(s.stats.rep).toBeLessThanOrEqual(100);
    }

    expect(totalMatches).toBe(220);
    const winrate = s.wins / Math.max(1, s.matchesPlayed);
    expect(winrate).toBeGreaterThanOrEqual(0.25);
    expect(winrate).toBeLessThanOrEqual(0.85);
    expect((s.claimedSeasonObjectives ?? []).length).toBeGreaterThan(0);
  });

  it("keeps pre-alpha locks, zero .reverse(), and syncs 2026-12-27-r111", () => {
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const revMatch = /^2026-12-\d{2}-r(\d+)$/.exec(PATCH_REVISION);
    expect(Number(revMatch?.[1] ?? 0)).toBeGreaterThanOrEqual(111);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      expect((PATCH_NOTES[0]!.summary[l] ?? "").trim()).toMatch(/r91–r\d+/);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
