import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { computeVrsMomentum } from "./em26InsightsEngine";
import { adminApplyCareerPatch, adminApplyResourcePatch, adminGrantCustomSkin, adminSetSpins } from "./adminPanelEngine";
import { canRunImageRedemptionPr, runImageRedemptionPr } from "./hardcoreAndPrEngine";
import { broadcastDeskMatch, joinCasterDesk, requestAcademyLoan, tickAcademyLoanMonthly } from "./marketAndDeskEngine";
import { buyProGear, rollLockerDramaIfContract, startLiveCoachBo3, stepLiveCoachBo3 } from "./coachLiveAndGearEngine";
import { detectRoundHighlight } from "./matchRoomEngine";
import { createNewCareer } from "./gameLogic";
import type { LangCode } from "../types/game";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import compsTabRaw from "../components/tabs/CompsTab.tsx?raw";
import shopTabRaw from "../components/tabs/ShopTab.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeCareer(name = "R109Tester") {
  return createNewCareer({
    name,
    originId: "FR",
    role: "AWPer",
    startYear: 2024,
    birthYear: 2005,
    difficulty: "normal",
    runSeed: "R109-SEED"
  });
}

describe("r109: VRS Momentum, Admin/Save cap parity & 6-lang engine completion", () => {
  it("computes NaN-safe VRS Momentum states in 6 distinct languages", () => {
    const base = makeCareer("VrsTest");
    const decaying = computeVrsMomentum({ ...base, matchesPlayed: Number.NaN, recentMatches: [] }, "en");
    expect(decaying.status).toBe("decaying");
    expect(decaying.comeback).toBe(false);

    const activeState = {
      ...base,
      matchesPlayed: 8,
      badStreak: 0,
      recentMatches: [
        { won: true },
        { won: true },
        { won: true },
        { won: false }
      ] as typeof base.recentMatches
    };
    const badges = ALL_LANGS.map((l) => computeVrsMomentum(activeState, l).badge);
    expect(new Set(badges).size).toBeGreaterThanOrEqual(4);
    expect(computeVrsMomentum(activeState, "fr").comeback).toBe(true);
    expect(computeVrsMomentum({ ...base, matchesPlayed: 5, recentMatches: [] }, "de").status).toBe("cooling");
  });

  it("aligns Admin Panel caps with saveManager (skin.value, year, trophies)", () => {
    const base = makeCareer("CapTest");
    const sDateLow = adminApplyCareerPatch(base, { year: 1990, month: 0 });
    expect(sDateLow.year).toBe(2013);
    const sDateHigh = adminApplyCareerPatch(base, { year: 2200, month: 11 });
    expect(sDateHigh.year).toBe(2100);

    const sTroph = adminApplyCareerPatch(base, { majorsWon: 99, mvps: 500, sTierWins: 999 });
    expect(sTroph.majorsWon).toBe(30);
    expect(sTroph.mvps).toBe(100);
    expect(sTroph.sTierWins).toBe(200);

    const sSkin = adminGrantCustomSkin(base, { name: "Test Skin", value: 999_999, float: 0.01, wear: "FN", rarity: "red", statTrak: false });
    expect(sSkin.skin?.value).toBe(50_000);
    const sSkinLow = adminGrantCustomSkin(base, { name: "Low Skin", value: 0.001, float: 0.5, wear: "BS", rarity: "blue", statTrak: false });
    expect(sSkinLow.skin?.value).toBe(0.05);

    const sRes = adminApplyResourcePatch(base, { money: 999_999_999 });
    expect(sRes.money).toBe(100_000_000);
    const sSpins = adminSetSpins(base, 999);
    expect(sSpins.next.souvenirTokens).toBe(200);
  });

  it("localizes hardcoreAndPrEngine, marketAndDeskEngine, coachLiveAndGearEngine & matchRoomEngine in 6 languages", () => {
    const base = makeCareer("LangTest");
    const prReasons = new Set(ALL_LANGS.map((l) => canRunImageRedemptionPr(base, "press_conf", l).reason));
    expect(prReasons.size).toBe(6);

    const prApFail = new Set(ALL_LANGS.map((l) => runImageRedemptionPr({ ...base, fans: 5000, ap: 0 }, "press_conf", l).reason));
    expect(prApFail.size).toBeGreaterThanOrEqual(4);

    const deskReasons = new Set(ALL_LANGS.map((l) => joinCasterDesk({ ...base, age: 18, majorsWon: 0, fans: 0 }, "Analyst", l).reason));
    expect(deskReasons.size).toBe(6);

    const bcastReasons = new Set(ALL_LANGS.map((l) => broadcastDeskMatch(base, l).reason));
    expect(bcastReasons.size).toBe(6);

    const loanReasons = new Set(ALL_LANGS.map((l) => requestAcademyLoan(base, l).reason));
    expect(loanReasons.size).toBe(6);

    const loanLogs = new Set(
      ALL_LANGS.map(
        (l) =>
          tickAcademyLoanMonthly(
            { ...base, academyLoan: { teamName: "TestOrg", tier: 2, monthsLeft: 2, salary: 1500 } },
            l
          ).log
      )
    );
    expect(loanLogs.size).toBe(6);

    const coachReasons = new Set(ALL_LANGS.map((l) => startLiveCoachBo3(base, l).reason));
    expect(coachReasons.size).toBe(6);

    const stepReasons = new Set(ALL_LANGS.map((l) => stepLiveCoachBo3(base, false, l).reason));
    expect(stepReasons.size).toBe(6);

    const gearReasons = new Set(ALL_LANGS.map((l) => buyProGear({ ...base, money: 0 }, "mouse_superlight", l).reason));
    expect(gearReasons.size).toBe(6);

    // Deterministic highlight label check across languages
    const hLabels = new Set(
      ALL_LANGS.map((l) => {
        let i = 0;
        const seq = [0.01, 0.9]; // force Ace/Ninja branch
        return detectRoundHighlight({ ...base, stats: { ...base.stats, aim: 95, sense: 95, clutch: 95 } }, "full", true, () => seq[i++] ?? 0.9, l)?.label;
      })
    );
    expect(hLabels.size).toBe(6);
    expect(typeof rollLockerDramaIfContract(base, "en")).toBe("object");
  });

  it("wires UI polish, pre-alpha locks, zero .reverse(), and syncs 2026-12-27-r109", () => {
    expect(compsTabRaw).toContain("computeVrsMomentum");
    expect(shopTabRaw).toContain("formatMoney(4, lang)");
    expect(shopTabRaw).toContain("formatMoney(20, lang)");
    expect(shopTabRaw).toContain("getNetLabel(nextNet)");
    expect(matchRoomRaw).toContain('data-replay-box="true"');
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const revMatch = /^2026-12-\d{2}-r(\d+)$/.exec(PATCH_REVISION);
    expect(Number(revMatch?.[1] ?? 0)).toBeGreaterThanOrEqual(109);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      expect((PATCH_NOTES[0]!.summary[l] ?? "").trim()).toMatch(/r91–r\d+/);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
