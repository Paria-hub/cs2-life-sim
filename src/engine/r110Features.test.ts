import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { computeVrsMomentum } from "./em26InsightsEngine";
import {
  computeAnnualFinanceRecap,
  computeNemesisSummary,
  computeSeasonObjectives,
  computeVrsEloSeries
} from "./r110InsightsEngine";
import { getEraInflationNewsForDate, getLoanRecallFee, getStructureSalaryCap } from "./mercatoEngine";
import {
  getEraInflationNewsForDate as ecoInflation,
  getLoanRecallFee as ecoRecall,
  getStructureSalaryCap as ecoCap
} from "./mercatoEconomyEngine";
import { createNewCareer } from "./gameLogic";
import type { LangCode } from "../types/game";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";
import replayRaw from "../components/match/MatchReplay2D.tsx?raw";
import radarRaw from "../components/RadarChartSvg.tsx?raw";
import hltvFantasyRaw from "../components/tabs/hltv/HltvFantasyAndDeskCard.tsx?raw";
import shopTabRaw from "../components/tabs/ShopTab.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeCareer(name = "R110Tester") {
  return createNewCareer({
    name,
    originId: "FR",
    role: "AWPer",
    startYear: 2024,
    birthYear: 2005,
    difficulty: "normal",
    runSeed: "R110-SEED"
  });
}

describe("r110: P1–P8 full combined pack", () => {
  it("P1: differentiates cooling vs decaying VRS hints in 6 langs & localizes S4 toasts", () => {
    const base = makeCareer("P1");
    for (const l of ALL_LANGS) {
      const cooling = computeVrsMomentum({ ...base, matchesPlayed: 5, recentMatches: [] }, l);
      const decaying = computeVrsMomentum({ ...base, matchesPlayed: 0, recentMatches: [] }, l);
      expect(cooling.status).toBe("cooling");
      expect(decaying.status).toBe("decaying");
      expect(cooling.hint).not.toBe(decaying.hint);
    }
    expect(hltvFantasyRaw).not.toContain("Broadcast ${state.casterDesk?.role}");
    expect(shopTabRaw).not.toContain("Upgrade ${netLabel}");
  });

  it("P2 & P6: computes NaN-safe Season Objectives & Nemesis H2H across 6 langs", () => {
    const base = makeCareer("P2P6");
    const nanObjs = computeSeasonObjectives({ ...base, matchesPlayed: Number.NaN, wins: Number.NaN, elo: Number.NaN }, "en");
    expect(nanObjs).toHaveLength(3);
    expect(nanObjs.every((o) => Number.isFinite(o.pct))).toBe(true);

    const labels = new Set(ALL_LANGS.map((l) => computeSeasonObjectives(base, l)[0]!.label));
    expect(labels.size).toBeGreaterThanOrEqual(4);

    expect(computeNemesisSummary({ ...base, recentMatches: [] }, "fr")).toBeNull();
    const nem = computeNemesisSummary(
      {
        ...base,
        recentMatches: [
          { date: "2024-05", won: false, enemy: "Spirit", score: "9-13", map: "Nuke", rating: 0.9, eloDelta: -22, side: "CT" },
          { date: "2024-04", won: false, enemy: "Spirit", score: "11-13", map: "Mirage", rating: 0.95, eloDelta: -18, side: "T" },
          { date: "2024-03", won: true, enemy: "G2", score: "13-8", map: "Inferno", rating: 1.25, eloDelta: 24, side: "CT" }
        ]
      },
      "fr"
    );
    expect(nem).not.toBeNull();
    expect(nem!.opponent).toBe("Spirit");
    expect(nem!.losses).toBe(2);
    expect(nem!.hypeBonusPct).toBe(7);
  });

  it("P4 & P5: builds 12-point VRS/Elo series & annual finance recap CSV safely", () => {
    const base = makeCareer("P4P5");
    const series = computeVrsEloSeries({ ...base, elo: 2450, month: 4 });
    expect(series).toHaveLength(12);
    expect(series[11]!.elo).toBe(2450);
    expect(series.every((p) => Number.isFinite(p.elo) && p.estRank >= 1 && p.estRank <= 150)).toBe(true);

    const nanSeries = computeVrsEloSeries({ ...base, elo: Number.NaN, month: Number.NaN });
    expect(nanSeries).toHaveLength(12);
    expect(nanSeries.every((p) => Number.isFinite(p.elo))).toBe(true);

    const recap = computeAnnualFinanceRecap({ ...base, totalEarned: 12000, drinks: 3 }, "de");
    expect(recap.rows.length).toBeGreaterThanOrEqual(4);
    expect(recap.csv).toContain("Category,Amount,Formatted");
    expect(recap.csv).toContain('"NET"');
    expect(Number.isFinite(recap.net)).toBe(true);
  });

  it("P3, P7, P8 & sync: killfeed, light-theme radar, mercatoEconomyEngine re-exports, locks & r110", () => {
    expect(replayRaw).toContain("⌖HS");
    expect(radarRaw).toContain("strokeOpacity");
    expect(radarRaw).toContain('fill="var(--text)"');
    expect(getStructureSalaryCap).toBe(ecoCap);
    expect(getLoanRecallFee).toBe(ecoRecall);
    expect(getEraInflationNewsForDate).toBe(ecoInflation);

    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const revMatch = /^2026-12-\d{2}-r(\d+)$/.exec(PATCH_REVISION);
    expect(Number(revMatch?.[1] ?? 0)).toBeGreaterThanOrEqual(110);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      expect((PATCH_NOTES[0]!.summary[l] ?? "").trim()).toMatch(/r91–r\d+/);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
