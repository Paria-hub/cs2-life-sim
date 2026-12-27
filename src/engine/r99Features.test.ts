import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { createNewCareer } from "./gameLogic";
import { executeCaptainRosterMove, requestCaptainCoachChange } from "./captainAndTryoutEngine";
import { tickAutonomousAiMercato } from "./mercatoEngine";
import type { Contract, LangCode, PlayerState } from "../types/game";
import contractsTabRaw from "../components/tabs/ContractsTab.tsx?raw";
import chemistryCardRaw from "../components/tabs/contracts/ContractsChemistryCard.tsx?raw";
import structureTabRaw from "../components/tabs/StructureTab.tsx?raw";
import awardsModalRaw from "../components/modals/AwardsModal.tsx?raw";
import sponsorCardRaw from "../components/tabs/youtube/SponsorNegotiationCard.tsx?raw";
import careerChartRaw from "../components/CareerChartSvg.tsx?raw";
import seasonSummaryRaw from "../components/modals/SeasonSummaryModal.tsx?raw";
import hofTabRaw from "../components/tabs/HofTab.tsx?raw";
import mercatoEngineRaw from "./mercatoEngine.ts?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeCareer(overrides?: Partial<PlayerState>): PlayerState {
  const base = createNewCareer({
    name: "R99Tester",
    originId: "FR",
    role: "AWPer",
    startYear: 2027,
    birthYear: 2006,
    difficulty: "normal",
    runSeed: "R99-SEED"
  });
  return { ...base, ...overrides };
}

function makeContract(overrides?: Partial<Contract>): Contract {
  return {
    teamName: "Team Vitality",
    tier: 1,
    country: "FR",
    salary: 12000,
    yearsTotal: 2,
    monthsLeft: 18,
    monthsPlayed: 6,
    matchesInTeam: 20,
    trust: 80,
    benched: false,
    isTop5: true,
    minRating: 1.05,
    minMatches: 10,
    minPrac: 50,
    minChemistry: 60,
    majorsAtSign: 0,
    buyoutClause: 250000,
    mvpBonus: 2000,
    teammates: [
      { id: "m1", name: "StarMate", flag: "🇫🇷", role: "Entry", age: 23, affinity: 80, rating: 1.22 }
    ],
    ...overrides
  };
}

describe("r99: Chemistry 2.0, Awards Gala, Captain narratives, Chart range & mercatoAiEngine split", () => {
  it("localizes Captain narrative social posts, rival DM, Free Agent label & board crisis dialogue", () => {
    const base = makeCareer({ captainRank: true, contract: makeContract() });

    const kickEn = executeCaptainRosterMove(base, "kick", "m1", "en");
    expect(kickEn.ok).toBe(true);
    expect(kickEn.next.socialFeed?.[0]?.text).toContain("DRAMA");
    expect(kickEn.next.rivalDMs[0]?.teamName).toBe("Free Agent");
    expect(kickEn.next.rivalDMs[0]?.text).toContain("betrayed me");
    expect(kickEn.next.pendingCriticalDialogue?.title).toContain("Captaincy Crisis");

    const kickRu = executeCaptainRosterMove(base, "kick", "m1", "ru");
    expect(kickRu.next.rivalDMs[0]?.teamName).toBe("Свободный агент");
    expect(kickRu.next.pendingCriticalDialogue?.title).toContain("Кризис капитанства");

    const coachDe = requestCaptainCoachChange(base, "de");
    expect(coachDe.next.socialFeed?.[0]?.text).toMatch(/SCHOCK|STAFF/);
    if (coachDe.badMove) {
      expect(coachDe.next.pendingCriticalDialogue?.speaker).toBe("Vorstand & GM");
    }
  });

  it("keeps tickAutonomousAiMercato working cleanly via mercatoAiEngine wrapper", () => {
    expect(mercatoEngineRaw).toContain("createMercatoAiEngine");
    const state = makeCareer({ contract: makeContract() });
    const res = tickAutonomousAiMercato(state, () => 0.5);
    expect(Array.isArray(res.news)).toBe(true);
    expect(res.next.year).toBe(state.year);
  });

  it("extracts Chemistry 6-lang card, localizes Awards/Structure/Sponsor plurals & upgrades CareerChartSvg", () => {
    expect(contractsTabRaw).toContain("ContractsChemistryCard");
    expect(contractsTabRaw).not.toContain("Matrice des binômes");
    expect(chemistryCardRaw).toContain('role="progressbar"');
    expect(chemistryCardRaw).toContain("Team Chemistry 2.0");

    const structMoney = structureTabRaw.match(/formatMoney\([^\n;{}]*\)/g) ?? [];
    expect(structMoney.length).toBeGreaterThan(0);
    expect(structMoney.every((m) => m.includes("lang"))).toBe(true);

    expect(awardsModalRaw).not.toContain('>Ouverture du Gala');
    expect(awardsModalRaw).not.toContain('>En direct (non skippable)<');
    expect(awardsModalRaw).not.toContain('? "Révéler les Panel Awards →"');
    expect(awardsModalRaw).not.toMatch(/finishGala\}>\s*Terminer la cérémonie/);
    expect(awardsModalRaw).not.toContain('note: "Domination Major & régularité Tier 1"');

    expect(sponsorCardRaw).toContain('safeMonths === 1 ? "mes" : "meses"');
    expect(sponsorCardRaw).toContain('safeMonths === 1 ? "mês" : "meses"');

    expect(careerChartRaw).toContain('role="group"');
    expect(careerChartRaw).toContain("<title>{label}</title>");
    expect(careerChartRaw).toContain("netDelta");
    expect(hofTabRaw).toMatch(/<CareerChartSvg[\s\S]{0,160}lang=\{lang\}/);
    expect(seasonSummaryRaw).toMatch(/<CareerChartSvg[\s\S]{0,160}lang=\{lang\}/);
    expect(seasonSummaryRaw).toContain("formatMoney(summary.totalEarned, lang)");
  });

  it("keeps pre-alpha locks, no .reverse() & syncs r99", () => {
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(startScreenRaw).toContain('const isCoachRole = r.id === "Coach";');
    expect(startScreenRaw).toContain('id="cs2-challenge"');
    expect(startScreenRaw).toContain("disabled={true}");
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    expect(PATCH_REVISION).toMatch(/^2026-12-27-r\d+$/);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      expect((PATCH_NOTES[0]!.summary[l] ?? "").trim()).toMatch(/r91–r\d+/);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
