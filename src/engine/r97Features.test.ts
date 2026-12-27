import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { createNewCareer } from "./gameLogic";
import { buildMatchBriefing } from "./matchBriefingEngine";
import { createHeadlessMatchState } from "./matchRoomEngine";
import {
  getContractNegCooldownKey,
  getEraMaxMvpBonus,
  getEraMaxSalary,
  MIN_BUYOUT_CLAUSE,
  negotiateContractLever
} from "./contractNegotiationEngine";
import { signExclusiveStreamDeal } from "./tacticsAndMediaEngine";
import { recordGrandSlamEventResult } from "./grandSlamAndCareerProEngine";
import { normalizeLegacySave } from "./saveManager";
import { formatMoney } from "./utils";
import type { Contract, LangCode, PlayerState } from "../types/game";
import academyTabRaw from "../components/tabs/AcademyTab.tsx?raw";
import endScreenRaw from "../components/EndScreen.tsx?raw";
import adminModalRaw from "../components/modals/AdminModal.tsx?raw";
import youtubeTabRaw from "../components/tabs/YoutubeTab.tsx?raw";
import contractsMercatoRaw from "../components/tabs/contracts/ContractsMercatoCard.tsx?raw";
import grandSlamRaw from "./grandSlamAndCareerProEngine.ts?raw";
import hltvTabRaw from "../components/tabs/HltvTab.tsx?raw";
import hltvTop20Raw from "../components/tabs/hltv/HltvTop20Card.tsx?raw";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import contractsTabRaw from "../components/tabs/ContractsTab.tsx?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import appRaw from "../App.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeBaseContract(overrides?: Partial<Contract>): Contract {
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
    teammates: [],
    ...overrides
  };
}

function makeCareer(overrides?: Partial<PlayerState>): PlayerState {
  const base = createNewCareer({
    name: "R97Tester",
    originId: "FR",
    role: "AWPer",
    startYear: 2027,
    birthYear: 2006,
    difficulty: "normal",
    runSeed: "R97-SEED"
  });
  return { ...base, ...overrides };
}

describe("r97: Briefing, Era-Scaled Contract Negotiation, HltvTop20Card & Intl Cleanup", () => {
  it("builds deterministic pre-match briefings with exact team H2H, FACEIT mix fallback & NaN guards", () => {
    const state = makeCareer({
      recentMatches: [
        { date: "01/01/2027", enemy: "G2 Esports", map: "Mirage", score: "13-9", won: true, rating: 1.3, eloDelta: 25, side: "CT" },
        { date: "02/01/2027", enemy: "G2 Esports", map: "Inferno", score: "11-13", won: false, rating: 0.95, eloDelta: -20, side: "T" },
        { date: "03/01/2027", enemy: "Sniper", map: "Nuke", score: "13-5", won: true, rating: 1.25, eloDelta: 22, side: "CT" }
      ]
    });
    const hm = createHeadlessMatchState(state, () => 0.42, "G2 Esports");
    const mapStats = new Map<string, { total: number; wins: number; winrate: number }>([
      [hm.remainingMaps[0]!, { total: 10, wins: 7, winrate: 70 }],
      [hm.remainingMaps[1]!, { total: 10, wins: 3, winrate: 30 }],
      [hm.remainingMaps[2]!, { total: 4, wins: 2, winrate: 50 }]
    ]);

    const b1 = buildMatchBriefing({ state, hm, mapStats, oppOverrideName: "G2 Esports" });
    const b2 = buildMatchBriefing({ state, hm, mapStats, oppOverrideName: "G2 Esports" });

    expect(b1).toEqual(b2);
    expect(b1.isTeamMatch).toBe(true);
    expect(b1.ctStrengthPct).toBeGreaterThanOrEqual(38);
    expect(b1.ctStrengthPct).toBeLessThanOrEqual(64);
    expect(b1.tStrengthPct).toBeGreaterThanOrEqual(38);
    expect(b1.tStrengthPct).toBeLessThanOrEqual(64);
    expect(b1.h2hWins).toBe(1);
    expect(b1.h2hLosses).toBe(1);
    expect(b1.mapIntel.find((m) => m.map === hm.remainingMaps[0])?.rec).toBe("keep");
    expect(b1.mapIntel.find((m) => m.map === hm.remainingMaps[1])?.rec).toBe("ban");
    expect(b1.mapIntel.find((m) => m.map === hm.remainingMaps[2])?.rec).toBe("neutral");

    // Exact H2H rejects partial matches ("NIP" must NOT match "Sniper"; "G2" must NOT match "G2 Esports")
    expect(buildMatchBriefing({ state, hm, mapStats, oppOverrideName: "NIP" }).h2hWins).toBe(0);
    expect(buildMatchBriefing({ state, hm, mapStats, oppOverrideName: "G2" }).h2hWins).toBe(0);

    // FACEIT solo queue without oppOverrideName / oppTeamName falls back cleanly (no bot name as team, 0 H2H)
    const hmMix = createHeadlessMatchState(state, () => 0.25);
    const bMix = buildMatchBriefing({ state, hm: { ...hmMix, oppTeamName: undefined }, mapStats });
    expect(bMix.isTeamMatch).toBe(false);
    expect(bMix.oppLabel).toBe("");
    expect(bMix.h2hWins).toBe(0);
    expect(bMix.h2hLosses).toBe(0);

    // Empty arrays and NaN Elo do not crash or leak NaN
    const bEmpty = buildMatchBriefing({
      state: { ...state, elo: Number.NaN },
      hm: { ...hmMix, remainingMaps: [], opps: [], allies: [], oppTeamName: undefined },
      mapStats: new Map()
    });
    expect(Number.isFinite(bEmpty.oppAvgElo)).toBe(true);
    expect(Number.isFinite(bEmpty.yourAvgElo)).toBe(true);
    expect(bEmpty.mapIntel).toEqual([]);

    // Verify all 3 favoredSide outcomes exist across deterministic team names
    const sides = new Set<string>();
    for (let i = 0; i < 40; i++) {
      sides.add(buildMatchBriefing({ state, hm, mapStats, oppOverrideName: `Team_${i}` }).favoredSide);
    }
    expect(sides.has("CT")).toBe(true);
    expect(sides.has("T")).toBe(true);
    expect(sides.has("even")).toBe(true);
  });

  it("enforces era caps, trade-block/ban/ended/budget guards, exact score thresholds, NaN safety & save sanitization", () => {
    // Era-scaled salary and MVP bonus caps (2013 << 2027)
    expect(getEraMaxSalary(1, 2013)).toBeLessThan(getEraMaxSalary(1, 2027));
    expect(getEraMaxMvpBonus(1, 2013)).toBeLessThan(getEraMaxMvpBonus(1, 2027));

    // Blocked states
    expect(negotiateContractLever(makeCareer({ contract: null }), "max_salary", "en").outcome).toBe("blocked");
    expect(negotiateContractLever(makeCareer({ contract: makeBaseContract({ benched: true }) }), "max_salary", "de").outcome).toBe("blocked");
    expect(negotiateContractLever(makeCareer({ ended: true, contract: makeBaseContract() }), "max_salary", "en").outcome).toBe("blocked");
    expect(negotiateContractLever(makeCareer({ banType: "VAC BAN", contract: makeBaseContract() }), "max_salary", "fr").outcome).toBe("blocked");
    expect(negotiateContractLever(makeCareer({ onTradeBlock: true, contract: makeBaseContract() }), "low_buyout", "es").outcome).toBe("blocked");
    expect(negotiateContractLever(makeCareer({ orgBudget: 0, contract: makeBaseContract() }), "max_salary", "ru").outcome).toBe("blocked");

    // High score (>=72) => accept (exact boundary 72: trust 80*0.4=32 + rep 100*0.25=25 + rating(1.0)=9 + agent 1*6=6 => 72)
    const at72 = makeCareer({
      matchesPlayed: 0,
      ratingSum: 0,
      fans: 0,
      agentTier: 1,
      stats: { ...makeCareer().stats, rep: 100 },
      contract: makeBaseContract({ trust: 80, salary: 12000 })
    });
    const accepted = negotiateContractLever(at72, "max_salary", "de");
    expect(accepted.ok).toBe(true);
    expect(accepted.outcome).toBe("accept");
    expect(accepted.next.contract!.salary).toBeGreaterThan(12000);
    expect(accepted.next.contract!.lastContractNegKey).toBe(getContractNegCooldownKey(at72.year, at72.month));

    // Score 71 => counter (trust 78*0.4=31.2 + rep 100*0.25=25 + rating(1.0)=9 + agent 1*6=6 => 71)
    const at71 = makeCareer({
      matchesPlayed: 0,
      ratingSum: 0,
      fans: 0,
      agentTier: 1,
      stats: { ...makeCareer().stats, rep: 100 },
      contract: makeBaseContract({ trust: 78, mvpBonus: 2000 })
    });
    const countered = negotiateContractLever(at71, "mvp_bonus", "en");
    expect(countered.ok).toBe(true);
    expect(countered.outcome).toBe("counter");
    expect(countered.next.contract!.mvpBonus).toBeGreaterThan(2000);
    expect(countered.next.contract!.mvpBonus).toBeLessThanOrEqual(getEraMaxMvpBonus(1, at71.year));

    // Rejection consumes cooldown on OTHER levers in same month
    const weak = makeCareer({
      matchesPlayed: 0,
      ratingSum: 0,
      fans: 0,
      agentTier: 0,
      stats: { ...makeCareer().stats, rep: 10 },
      contract: makeBaseContract({ trust: 20 })
    });
    const rejected = negotiateContractLever(weak, "low_buyout", "es");
    expect(rejected.ok).toBe(true);
    expect(rejected.outcome).toBe("reject");
    expect(rejected.next.contract!.trust).toBe(17);
    expect(negotiateContractLever(rejected.next, "max_salary", "en").outcome).toBe("blocked");

    // 2013 Tier 1 player cannot push past 2013 cap
    const cap2013 = getEraMaxSalary(1, 2013);
    const capped2013 = makeCareer({
      year: 2013,
      contract: makeBaseContract({ tier: 1, salary: cap2013, mvpBonus: getEraMaxMvpBonus(1, 2013), buyoutClause: MIN_BUYOUT_CLAUSE })
    });
    expect(negotiateContractLever(capped2013, "max_salary", "ru").outcome).toBe("blocked");
    expect(negotiateContractLever(capped2013, "mvp_bonus", "pt").outcome).toBe("blocked");
    expect(negotiateContractLever(capped2013, "low_buyout", "en").outcome).toBe("blocked");
    expect(capped2013.contract!.lastContractNegKey).toBeUndefined();

    // Tier-3 buyout <= 10,000 never gets raised
    const lowTier = makeCareer({
      contract: makeBaseContract({ tier: 3, salary: 500, buyoutClause: undefined })
    });
    expect(negotiateContractLever(lowTier, "low_buyout", "en").outcome).toBe("blocked");

    // Full NaN sweep across all numeric fields
    const nanState = makeCareer({
      fans: Number.NaN,
      agentTier: Number.NaN as 0,
      stats: { ...makeCareer().stats, rep: Number.NaN },
      contract: makeBaseContract({
        trust: Number.NaN,
        salary: Number.NaN,
        mvpBonus: Number.NaN,
        buyoutClause: Number.NaN
      })
    });
    const nanRes = negotiateContractLever(nanState, "max_salary", "en");
    expect(Number.isFinite(nanRes.next.contract!.trust)).toBe(true);
    expect(Number.isFinite(nanRes.next.contract!.salary)).toBe(true);

    // Save sanitization preserves valid YYYY-01..12 and strips malformed/out-of-range months
    const validKey = getContractNegCooldownKey(at72.year, at72.month);
    const saved = normalizeLegacySave({
      ...at72,
      contract: { ...at72.contract!, lastContractNegKey: validKey }
    } as unknown as Record<string, unknown>);
    expect(saved.contract?.lastContractNegKey).toBe(validKey);

    for (const bad of ["corrupt-key", "2027-00", "2027-13", "2027-99"]) {
      const cleaned = normalizeLegacySave({
        ...at72,
        contract: { ...at72.contract!, lastContractNegKey: bad }
      } as unknown as Record<string, unknown>);
      expect(cleaned.contract?.lastContractNegKey, `should strip ${bad}`).toBeUndefined();
    }
  });

  it("localizes formatMoney, stream deals, Grand Slam & eliminates hardcoded fr-FR/en-US/TOI/Slot toast", () => {
    expect(formatMoney(1500, "en")).toBe("1,500 $");
    expect(formatMoney(1500, "de")).toBe("1.500 $");
    expect(formatMoney(1500)).toBe(`${(1500).toLocaleString("fr-FR")} $`);

    const broke = makeCareer({ twitchSubs: 0, fans: 0 });
    expect(signExclusiveStreamDeal(broke, "Twitch", "de").reason).toContain("Benötigt");
    expect(signExclusiveStreamDeal(broke, "Twitch", "ru").reason).toContain("Нужно");
    expect(signExclusiveStreamDeal(broke, "Twitch", "es").reason).toContain("Requiere");
    expect(signExclusiveStreamDeal(broke, "Twitch", "pt").reason).toContain("Requer");
    expect(signExclusiveStreamDeal(broke, "Twitch", "en").reason).toContain("Requires");
    expect(signExclusiveStreamDeal(broke, "Twitch", "fr").reason).toContain("Requiert");

    expect(recordGrandSlamEventResult(makeCareer(), "IEM Katowice", "Team Vitality", true, "en").message).toContain("org prize");
    expect(recordGrandSlamEventResult(makeCareer(), "IEM Katowice", "Team Vitality", true, "de").message).toContain("Events");
    expect(recordGrandSlamEventResult(makeCareer(), "IEM Katowice", "Team Vitality", true, "ru").message).toContain("клубу");

    for (const [name, src] of [
      ["AcademyTab.tsx", academyTabRaw],
      ["EndScreen.tsx", endScreenRaw],
      ["AdminModal.tsx", adminModalRaw],
      ["YoutubeTab.tsx", youtubeTabRaw],
      ["ContractsMercatoCard.tsx", contractsMercatoRaw],
      ["grandSlamAndCareerProEngine.ts", grandSlamRaw]
    ] as const) {
      expect(src.includes('toLocaleString("fr-FR")'), `${name} still has fr-FR`).toBe(false);
      expect(src.includes('toLocaleString("en-US")'), `${name} still has en-US`).toBe(false);
    }

    expect(endScreenRaw).not.toMatch(/formatMoney\([^,)]+\)/);
    expect(youtubeTabRaw).not.toMatch(/formatMoney\([^,)]+\)/);
    expect(contractsMercatoRaw).not.toMatch(/formatMoney\([^,)]+\)/);
    expect(academyTabRaw).not.toMatch(/formatMoney\([^,)]+\)/);
    expect(hltvTabRaw).not.toContain(">TOI<");
    expect(hltvTop20Raw).not.toContain(">TOI<");
    expect(appRaw).not.toContain("notify(`Slot ${n}/4 chargé");
  });

  it("wires extracted cards, keeps pre-alpha locks & syncs r97", () => {
    expect(hltvTabRaw).toContain("HltvTop20Card");
    expect(matchRoomRaw).toContain("MatchRoomBriefingCard");
    expect(contractsTabRaw).toContain("ContractsNegotiationCard");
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
