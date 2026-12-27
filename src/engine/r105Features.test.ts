import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import {
  computeBudgetPreview,
  computeDynastyTracker,
  computeNegotiationScoutHint,
  computePlayerRadarAxes,
  computePreMonthChecklist,
  computeProRadarAxes
} from "./em26InsightsEngine";
import { createNewCareer } from "./gameLogic";
import type { LangCode, PlayerState } from "../types/game";
import appRaw from "../App.tsx?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import compsTabRaw from "../components/tabs/CompsTab.tsx?raw";
import hltvDetailRaw from "../components/tabs/hltv/HltvDetailModals.tsx?raw";
import negCardRaw from "../components/tabs/contracts/ContractsNegotiationCard.tsx?raw";
import shopTabRaw from "../components/tabs/ShopTab.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeCareer(): PlayerState {
  return createNewCareer({
    name: "R105Tester",
    originId: "FR",
    role: "AWPer",
    startYear: 2026,
    birthYear: 2005,
    difficulty: "normal",
    runSeed: "R105-SEED"
  });
}

describe("r105: Esports Manager 2026 UX pack (Checklist, 5-axis SVG Radar, Budget Preview, Scout Hint, Dynasty Tracker)", () => {
  it("computes bounded 5-axis radar data for player and HLTV pros in 6 langs", () => {
    const base = makeCareer();
    const pAxes = computePlayerRadarAxes(base.stats, base.pracLevel, "ru");
    expect(pAxes.length).toBe(5);
    expect(pAxes.every((a) => a.value >= 0 && a.value <= 100)).toBe(true);
    expect(pAxes.some((a) => a.label === "Тактика")).toBe(true);

    const awpAxes = computeProRadarAxes(1.32, "AWPer", "en");
    const iglAxes = computeProRadarAxes(1.12, "IGL", "de");
    expect(awpAxes.length).toBe(5);
    expect(iglAxes.find((a) => a.label === "Taktik")!.value).toBeGreaterThanOrEqual(70);
    expect(awpAxes[0]!.value).toBeGreaterThan(iglAxes[0]!.value);
  });

  it("computes pre-month checklist alerts, budget preview, scout hint, and dynasty tracker in 6 langs", () => {
    const base = makeCareer();
    const alerted: PlayerState = {
      ...base,
      ap: 4,
      attitudeScore: 40,
      pendingMercatoDrama: { kind: "star_exit", title: "Drama", detail: "Detail" },
      contract: {
        teamName: "Team Vitality",
        tier: 1,
        country: "🇫🇷",
        salary: 14000,
        monthsLeft: 12,
        yearsTotal: 1,
        monthsPlayed: 4,
        matchesInTeam: 6,
        trust: 35,
        benched: false,
        isTop5: true,
        minRating: 1.0,
        minMatches: 3,
        minPrac: 50,
        minChemistry: 50,
        majorsAtSign: 0,
        teammates: [
          { id: "m1", name: "M1", role: "IGL", rating: 1.05, affinity: 70, flag: "🇫🇷", age: 25 },
          { id: "m2", name: "M2", role: "Entry", rating: 1.08, affinity: 70, flag: "🇫🇷", age: 22 }
        ]
      }
    };

    const items = computePreMonthChecklist(alerted, "en");
    expect(items.some((i) => i.id === "roster" && i.severity === "alert")).toBe(true);
    expect(items.some((i) => i.id === "pending" && i.severity === "alert")).toBe(true);
    expect(items.some((i) => i.id === "ap" && i.severity === "warn")).toBe(true);
    expect(items.some((i) => i.id === "morale" && i.severity === "warn")).toBe(true);

    const ready = computePreMonthChecklist({ ...base, ap: 0 }, "fr");
    expect(ready.some((i) => i.id === "ap" && i.severity === "ok")).toBe(true);

    const bpOk = computeBudgetPreview(1000, 250, "en");
    expect(bpOk.affordable).toBe(true);
    expect(bpOk.after).toBe(750);
    expect(bpOk.text).toContain("750");

    const bpNo = computeBudgetPreview(100, 250, "fr");
    expect(bpNo.affordable).toBe(false);
    expect(bpNo.after).toBe(-150);

    const hintSet = new Set(ALL_LANGS.map((l) => computeNegotiationScoutHint(alerted, alerted.contract!, l).text));
    expect(hintSet.size).toBe(6);

    expect(computeDynastyTracker({ ...base, majorsWon: 0 }, "en").tier).toBe("building");
    expect(computeDynastyTracker({ ...base, majorsWon: 2 }, "fr").tier).toBe("contender");
    expect(computeDynastyTracker({ ...base, majorsWon: 3 }, "de").tier).toBe("dynasty");
    expect(computeDynastyTracker({ ...base, majorsWon: 4 }, "ru").tier).toBe("legend");
    expect(new Set(ALL_LANGS.map((l) => computeDynastyTracker({ ...base, majorsWon: 1 }, l).hint)).size).toBe(6);

    // NaN / corrupted-state resilience
    const nanAxes = computePlayerRadarAxes({ ...base.stats, aim: Number.NaN, sense: Number.NaN }, Number.NaN, "en");
    expect(nanAxes.every((a) => Number.isFinite(a.value) && a.value >= 0 && a.value <= 100)).toBe(true);
    const nanPro = computeProRadarAxes(Number.NaN, "", "fr");
    expect(nanPro.every((a) => Number.isFinite(a.value) && a.value >= 0 && a.value <= 100)).toBe(true);
    expect(Number.isFinite(computeDynastyTracker({ ...base, majorsWon: Number.NaN }, "en").majorsWon)).toBe(true);
    expect(Number.isFinite(computeBudgetPreview(Number.NaN, Number.NaN, "en").after)).toBe(true);
  });

  it("wires all r105 components, keeps pre-alpha locks & zero .reverse(), and syncs 2026-12-27-r105", () => {
    expect(appRaw).toContain("RadarChartSvg");
    expect(appRaw).toContain("PreMonthChecklistCard");
    expect(hltvDetailRaw).toContain("RadarChartSvg");
    expect(shopTabRaw).toContain("computeBudgetPreview");
    expect(negCardRaw).toContain("computeNegotiationScoutHint");
    expect(compsTabRaw).toContain("computeDynastyTracker");
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const m = PATCH_REVISION.match(/^\d{4}-\d{2}-\d{2}-r(\d+)$/);
    expect(m && Number(m[1]) >= 105).toBe(true);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      const sm = (PATCH_NOTES[0]!.summary[l] ?? "").match(/r91–r(\d+)/);
      expect(sm && Number(sm[1]) >= 105).toBe(true);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
