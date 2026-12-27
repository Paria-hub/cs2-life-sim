import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { createNewCareer } from "./gameLogic";
import {
  getContractNegCooldownKey,
  getEraMaxMvpBonus,
  negotiateContractLever
} from "./contractNegotiationEngine";
import {
  getSponsorEraCap,
  getSponsorNegCooldownKey,
  MAX_SPONSOR_MONTHS_LEFT,
  negotiateBrandSponsor
} from "./sponsorNegotiationEngine";
import { signBrandSponsor } from "./proCareerEngine";
import { activateCaptainRosterGoal, loanPlayerOut, recallLoanEarly, tickActiveLoans } from "./mercatoEngine";
import { requestCaptainCoachChange } from "./captainAndTryoutEngine";
import { normalizeLegacySave } from "./saveManager";
import type { Contract, LangCode, PlayerState } from "../types/game";
import contractsTabRaw from "../components/tabs/ContractsTab.tsx?raw";
import awardsModalRaw from "../components/modals/AwardsModal.tsx?raw";
import breakdownRaw from "../components/match/MatchRoomBreakdownCard.tsx?raw";
import eseaTabRaw from "../components/tabs/EseaTab.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";
import shopTabRaw from "../components/tabs/ShopTab.tsx?raw";
import appRaw from "../App.tsx?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import briefingRaw from "../components/match/MatchRoomBriefingCard.tsx?raw";
import youtubeTabRaw from "../components/tabs/YoutubeTab.tsx?raw";
import mercatoEngineRaw from "./mercatoEngine.ts?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeCareer(overrides?: Partial<PlayerState>): PlayerState {
  const base = createNewCareer({
    name: "R98Tester",
    originId: "FR",
    role: "AWPer",
    startYear: 2027,
    birthYear: 2006,
    difficulty: "normal",
    runSeed: "R98-SEED"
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
    teammates: [],
    ...overrides
  };
}

describe("r98: Captain 6-lang, Derby/Breakdown, Sponsor Negotiation, mercatoLoansEngine & r97 S4 fixes", () => {
  it("handles sponsor negotiation cooldown, era caps, guards, NaN safety & save sanitization", () => {
    expect(getSponsorEraCap(2013)).toBeLessThan(getSponsorEraCap(2027));
    expect(getSponsorNegCooldownKey(Number.NaN, Number.NaN)).toBe("2024-01");

    const baseSponsor = {
      id: "gear-pro",
      name: "HyperAim Peripherals",
      monthlyCash: 600,
      minStreams: 2,
      minRank: null,
      isRisky: false,
      monthsLeft: 6
    };

    // Blocked states
    expect(negotiateBrandSponsor(makeCareer({ ended: true, activeBrandSponsors: [baseSponsor] }), "gear-pro", "raise_pay", "en").outcome).toBe("blocked");
    expect(negotiateBrandSponsor(makeCareer({ banType: "VAC BAN", activeBrandSponsors: [baseSponsor] }), "gear-pro", "raise_pay", "fr").outcome).toBe("blocked");
    expect(negotiateBrandSponsor(makeCareer({ hackusations: 1, activeBrandSponsors: [baseSponsor] }), "gear-pro", "raise_pay", "de").outcome).toBe("blocked");
    expect(negotiateBrandSponsor(makeCareer({ activeBrandSponsors: [] }), "missing", "raise_pay", "ru").outcome).toBe("blocked");

    // Accept path & cooldown blocks second attempt in same month
    const strong = makeCareer({
      fans: 60000,
      twitchSubs: 4000,
      agentTier: 2,
      stats: { ...makeCareer().stats, rep: 85 },
      activeBrandSponsors: [baseSponsor]
    });
    const acc = negotiateBrandSponsor(strong, "gear-pro", "raise_pay", "de");
    expect(acc.ok).toBe(true);
    expect(acc.outcome).toBe("accept");
    expect(acc.next.activeBrandSponsors![0]!.monthlyCash).toBeGreaterThan(600);
    expect(negotiateBrandSponsor(acc.next, "gear-pro", "extend_term", "en").outcome).toBe("blocked");

    // Counter path (score ~51: fans 12 + subs 12 + rep 60*0.35=21 + agent 6 => 51)
    const mid = makeCareer({
      fans: 6000,
      twitchSubs: 1200,
      agentTier: 1,
      stats: { ...makeCareer().stats, rep: 60 },
      activeBrandSponsors: [baseSponsor]
    });
    const ctr = negotiateBrandSponsor(mid, "gear-pro", "extend_term", "en");
    expect(ctr.ok).toBe(true);
    expect(ctr.outcome).toBe("counter");
    expect(ctr.next.activeBrandSponsors![0]!.monthsLeft).toBe(7);

    // Reject path & NaN safety
    const weak = makeCareer({
      fans: Number.NaN,
      twitchSubs: Number.NaN,
      agentTier: Number.NaN as 0,
      stats: { ...makeCareer().stats, rep: Number.NaN },
      activeBrandSponsors: [{ ...baseSponsor, monthlyCash: Number.NaN, monthsLeft: Number.NaN, minStreams: Number.NaN }]
    });
    const rej = negotiateBrandSponsor(weak, "gear-pro", "raise_pay", "es");
    expect(rej.outcome).toBe("reject");
    expect(Number.isFinite(rej.next.activeBrandSponsors![0]!.monthlyCash)).toBe(true);
    expect(Number.isFinite(rej.next.activeBrandSponsors![0]!.monthsLeft)).toBe(true);
    expect(Number.isFinite(rej.next.activeBrandSponsors![0]!.minStreams)).toBe(true);

    // Cap/floor blocks without wasting cooldown
    const capped = makeCareer({
      activeBrandSponsors: [{
        ...baseSponsor,
        monthlyCash: getSponsorEraCap(2027),
        monthsLeft: MAX_SPONSOR_MONTHS_LEFT,
        minStreams: 0
      }]
    });
    expect(negotiateBrandSponsor(capped, "gear-pro", "raise_pay", "en").outcome).toBe("blocked");
    expect(negotiateBrandSponsor(capped, "gear-pro", "extend_term", "en").outcome).toBe("blocked");
    expect(negotiateBrandSponsor(capped, "gear-pro", "reduce_streams", "en").outcome).toBe("blocked");
    expect(capped.lastSponsorNegKey).toBeUndefined();

    // Save sanitization for lastSponsorNegKey (keeps valid YYYY-01..12 in 1900..2199, strips invalid)
    const validKey = getSponsorNegCooldownKey(strong.year, strong.month);
    expect(normalizeLegacySave({ ...strong, lastSponsorNegKey: validKey } as unknown as Record<string, unknown>).lastSponsorNegKey).toBe(validKey);
    for (const bad of ["bad", "0000-01", "2027-00", "2027-13"]) {
      expect(normalizeLegacySave({ ...strong, lastSponsorNegKey: bad } as unknown as Record<string, unknown>).lastSponsorNegKey).toBeUndefined();
    }

    // S2 regression: 2013 OddsX Crypto (3800) must NEVER be slashed by reject/extend_term/reduce_streams
    const old2013Crypto = { ...baseSponsor, id: "crypto-bet", name: "OddsX Crypto", monthlyCash: 3800, minStreams: 2, monthsLeft: 4 };
    const rej2013 = negotiateBrandSponsor(makeCareer({ year: 2013, fans: 0, twitchSubs: 0, stats: { ...makeCareer().stats, rep: 0 }, activeBrandSponsors: [old2013Crypto] }), "crypto-bet", "extend_term", "en");
    expect(rej2013.outcome).toBe("reject");
    expect(rej2013.next.activeBrandSponsors![0]!.monthlyCash).toBe(3800);
    const ext2013 = negotiateBrandSponsor({ ...strong, year: 2013, activeBrandSponsors: [old2013Crypto] }, "crypto-bet", "extend_term", "de");
    expect(ext2013.next.activeBrandSponsors![0]!.monthlyCash).toBe(3800);
    const red2013 = negotiateBrandSponsor({ ...strong, year: 2013, activeBrandSponsors: [old2013Crypto] }, "crypto-bet", "reduce_streams", "fr");
    expect(red2013.next.activeBrandSponsors![0]!.monthlyCash).toBe(3800);

    // S3 regression: signBrandSponsor blocks ended careers, NaN fans, and localizes reasons
    expect(signBrandSponsor(makeCareer({ ended: true, fans: 99999 }), "gear-pro", "de").ok).toBe(false);
    expect(signBrandSponsor(makeCareer({ fans: Number.NaN }), "gear-pro", "de").ok).toBe(false);
    expect(signBrandSponsor(makeCareer({ fans: 0 }), "gear-pro", "de").reason).toContain("Benötigt");
    expect(signBrandSponsor(makeCareer({ fans: 50000 }), "crypto-bet", "ru").reason).toContain("Топ-20");
    // 2013 raise_pay at 3800 is blocked cleanly without slashing monthlyCash
    expect(negotiateBrandSponsor({ ...strong, year: 2013, activeBrandSponsors: [old2013Crypto] }, "crypto-bet", "raise_pay", "en").outcome).toBe("blocked");

    // S3 regression: Captain actions localize messages in EN/DE
    const capState = makeCareer({ captainRank: true, contract: makeContract({ teammates: [] }) });
    expect(requestCaptainCoachChange(capState, "en").msg).toMatch(/New Coach signed|Coach change questioned/);
    expect(activateCaptainRosterGoal(capState, "chem", "de").msg).toContain("Kapitäns-Monatsziel");
  });

  it("fixes r97 S4 contract negotiation NaN handling, cooldown guard & 2013 accept vs counter", () => {
    expect(getContractNegCooldownKey(Number.NaN, Number.NaN)).toBe("2024-01");

    // In 2013 T3, accept (+100 min) > counter (+50 min)
    const c2013Base = makeCareer({
      year: 2013,
      matchesPlayed: 0,
      ratingSum: 0,
      fans: 0,
      contract: makeContract({ tier: 3, salary: 1200, mvpBonus: 0, trust: 80 })
    });
    const acc13 = negotiateContractLever({ ...c2013Base, agentTier: 1, stats: { ...c2013Base.stats, rep: 100 } }, "mvp_bonus", "en");
    const ctr13 = negotiateContractLever({ ...c2013Base, agentTier: 1, stats: { ...c2013Base.stats, rep: 100 }, contract: makeContract({ tier: 3, salary: 1200, mvpBonus: 0, trust: 78 }) }, "mvp_bonus", "en");
    expect(acc13.outcome).toBe("accept");
    expect(ctr13.outcome).toBe("counter");
    expect(acc13.next.contract!.mvpBonus!).toBeGreaterThan(ctr13.next.contract!.mvpBonus!);
    expect(acc13.next.contract!.mvpBonus!).toBeLessThanOrEqual(getEraMaxMvpBonus(3, 2013));

    // NaN fields sanitized even on accept branch
    const nanAcc = negotiateContractLever(
      makeCareer({
        fans: 60000,
        agentTier: 3,
        stats: { ...makeCareer().stats, rep: 90 },
        contract: makeContract({ trust: 90, salary: Number.NaN, mvpBonus: Number.NaN, buyoutClause: Number.NaN })
      }),
      "max_salary",
      "en"
    );
    expect(nanAcc.outcome).toBe("accept");
    expect(Number.isFinite(nanAcc.next.contract!.salary)).toBe(true);
    expect(Number.isFinite(nanAcc.next.contract!.mvpBonus!)).toBe(true);
    expect(Number.isFinite(nanAcc.next.contract!.buyoutClause!)).toBe(true);

    // Reject out-of-range year in saveManager
    expect(
      normalizeLegacySave({ ...c2013Base, contract: { ...c2013Base.contract!, lastContractNegKey: "0000-01" } } as unknown as Record<string, unknown>).contract?.lastContractNegKey
    ).toBeUndefined();
  });

  it("keeps mercatoEngine re-exports working after extracting mercatoLoansEngine.ts", () => {
    expect(mercatoEngineRaw).toContain("createMercatoLoansEngine");
    expect(typeof loanPlayerOut).toBe("function");
    expect(typeof tickActiveLoans).toBe("function");
    expect(typeof recallLoanEarly).toBe("function");
    const st = makeCareer({ captainRank: false, contract: null });
    expect(loanPlayerOut(st, "MateA", "Team Spirit").ok).toBe(false);
    expect(tickActiveLoans(st).returnedNames).toEqual([]);
  });

  it("wires r98 components, removes leftover TOI/FR strings, keeps locks & syncs r98", () => {
    expect(contractsTabRaw).toContain("ContractsCaptainCard");
    expect(contractsTabRaw).not.toContain("Bureau du Capitaine</h3>");
    expect(matchRoomRaw).toContain("MatchRoomBreakdownCard");
    expect(briefingRaw).toContain("briefing.isTeamMatch &&");
    expect(briefingRaw).toContain("rivalryName");
    expect(youtubeTabRaw).toContain("SponsorNegotiationCard");
    expect(youtubeTabRaw).not.toContain("Twitch (1 400 $/m)");
    expect(youtubeTabRaw).not.toContain("Kick (2 200 $/m)");
    expect(awardsModalRaw).not.toContain(">TOI<");
    expect(appRaw).toContain("<AwardsModal");
    expect(appRaw).toMatch(/<AwardsModal[\s\S]{0,160}lang=\{lang\}/);
    expect(awardsModalRaw).not.toContain("formatMoney(state.totalEarned)");
    const contractsMoneyCalls = contractsTabRaw.match(/formatMoney\([^\n;{}]*\)/g) ?? [];
    expect(contractsMoneyCalls.length).toBeGreaterThan(0);
    expect(contractsMoneyCalls.every((m) => m.includes("lang"))).toBe(true);
    expect(breakdownRaw).toContain('role="progressbar"');
    expect(eseaTabRaw).not.toContain(">TOI<");
    expect(startScreenRaw).not.toContain("formatMoney(s.money)");
    expect(shopTabRaw).not.toMatch(/formatMoney\([^,)]+\)/);
    expect(appRaw).not.toContain("window.confirm(`Supprimer le Slot");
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
