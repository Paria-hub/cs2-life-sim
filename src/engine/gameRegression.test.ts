import { beforeEach, describe, expect, it } from "vitest";
import {
  computeEraSalaryMultiplier,
  formatMoney,
  getEraScaledSalaryRange,
  splitStars
} from "./utils";
import {
  loadFromSlot,
  normalizeLegacySave,
  saveToSlot
} from "./saveManager";
import { isPressSocialPost } from "./socialFeedEngine";
import { getActiveMapPoolForDate } from "../data/mapPoolsByEra";
import { getRuPluralForm, UI_PHRASES } from "../i18n/uiText";
import swRaw from "../../public/sw.js?raw";
import faceitTabRaw from "../components/tabs/FaceitTab.tsx?raw";
import seekTeamTabRaw from "../components/tabs/SeekTeamTab.tsx?raw";
import hltvTabRaw from "../components/tabs/HltvTab.tsx?raw";
import hofTabRaw from "../components/tabs/HofTab.tsx?raw";
import relationsTabRaw from "../components/tabs/RelationsTab.tsx?raw";
import youtubeTabRaw from "../components/tabs/YoutubeTab.tsx?raw";
import appRaw from "../App.tsx?raw";
import casesTabRaw from "../components/tabs/CasesTab.tsx?raw";
import eseaTabRaw from "../components/tabs/EseaTab.tsx?raw";
import matchRoomRaw from "../components/MatchRoom.tsx?raw";
import matchRoomEngineRaw from "./matchRoomEngine.ts?raw";
import { resolvePlayerEraState } from "../data/teamHistory";
import { initWorldState } from "./worldSim";
import { getFullYearEvents, getUpcomingEvents } from "../data/eventCalendar";
import { computeMajorInvites } from "./majorQualification";
import { createNewCareer } from "./gameLogic";
import { getEraTeams, isRealHltvPro, PRO_PLAYERS, TIER_CONTRACT_RULES } from "../data/gameData";
import {
  hireAgent
} from "./proCareerEngine";
import {
  executeCaptainRosterMove
} from "./captainAndTryoutEngine";
import {
  activateCaptainRosterGoal,
  buildAnnualSeasonSnapshot,
  buildCareerCompareVerdictText,
  buildCareerJsonExport,
  buildCareerMarkdownReport,
  buildCareerEconomySummary,
  buildMercatoCsv,
  buildProMarketProfile,
  buildRealHltvMercatoFeed,
  claimAgentAnnualGoal,
  claimCaptainRosterGoal,
  computeTeamMercatoNeeds,
  computeTeamValuationSummary,
  ensureFiveActiveRoster,
  execute3TeamTrade,
  executeBuyoutOr2TeamTrade,
  fillPlayerRosterEmergency,
  getCaptainRosterGoalProgress,
  getDeadlineDayStatus,
  getAgentAnnualGoal,
  getDefaultOrgBudget,
  getEraProspects,
  isPlayerRosterIncomplete,
  loanPlayerOut,
  recallLoanEarly,
  applyClubChangeReset,
  counterLoanBuyOption,
  evaluateSalaryCapCrunchMonthly,
  getEraInflationNewsForDate,
  getLoanRecallFee,
  getStructureSalaryCap,
  getTeamCapSnapshot,
  parseCareerJsonExport,
  renegotiatePlayerContract,
  resolveLoanBuyOption,
  resolveMercatoDrama,
  resolveBiddingWar,
  signFreeAgent,
  tickAutonomousAiMercato
} from "./mercatoEngine";
import { transferCompetitiveRegion } from "./regionalAndNewgenEngine";
import { runImageRedemptionPr } from "./hardcoreAndPrEngine";
import { generateInsiderLeakChoices } from "./coachKpiInsiderEngine";
import { appearOnPodcast, signGearSponsor } from "./coachGearPodcastEngine";
import {
  recordGrandSlamEventResult
} from "./grandSlamAndCareerProEngine";
import { runCharityShowmatch } from "./charityAndPortfolioEngine";
import {
  getRoleHeadToHeadComparison
} from "./standInDerbyPinsEngine";
import {
  applyEseaLeagueResult,
  buildPreMatchPressOutcome,
  createHeadlessMatchState,
  isPistolWindowAvailable,
  resolveHeadlessMatchRound,
  resolveHeadlessPistolRound,
  resolveKnifeRoundEntry,
  simulateHeadlessMatchToEnd
} from "./matchRoomEngine";
import type { PlayerState, SocialPost } from "../types/game";

function makeMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() { return store.size; }
  };
}


describe("QA Red-Team Regression Guards (Lots FF-JG)", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", { value: makeMemoryStorage(), configurable: true });
  });

  it("Lots FF-FJ (r68): 7->5 multi-loan trim, counterLoanBuyOption (+10%), Financial Fair-Play & netMercatoBalance", () => {
    const base = createNewCareer({ name: "FfpBoss", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const t2Team = getEraTeams(2026).find((t) => t.tier >= 2 && t.name !== "Team Vitality")!;
    const st: PlayerState = {
      ...base,
      month: 2,
      elo: 3300,
      captainRank: true,
      orgBudget: 2_500_000,
      worldState: initWorldState(2026, 2),
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 6000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 10, matchesInTeam: 18, trust: 78, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65,
        majorsAtSign: 0,
        teammates: [
          { id: "f_1", name: "OptA", flag: "🇫🇷", role: "Entry", age: 18, affinity: 70, rating: 1.07 },
          { id: "f_2", name: "OptB", flag: "🇩🇰", role: "Support", age: 24, affinity: 60, rating: 1.05 },
          { id: "f_3", name: "Mate3", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 60, rating: 1.14 }
        ]
      }
    };

    // 7 -> 5 double loan trim
    const sevenRoster = {
      ...st.worldState!.rosters!,
      [t2Team.name]: [
        { name: "Orig1", flag: "🇪🇺", role: "AWPer" as const, rating: 1.10 },
        { name: "Orig2", flag: "🇪🇺", role: "IGL" as const, rating: 1.02 },
        { name: "Orig3", flag: "🇪🇺", role: "Lurker" as const, rating: 1.04 },
        { name: "Orig4", flag: "🇪🇺", role: "Support" as const, rating: 0.99 },
        { name: "Orig5", flag: "🇪🇺", role: "Entry" as const, rating: 0.96 },
        { name: "OptA", flag: "🇫🇷", role: "Entry" as const, rating: 1.07 },
        { name: "OptB", flag: "🇩🇰", role: "Support" as const, rating: 1.05 }
      ]
    };
    const pendingOpt = {
      playerName: "OptA", fromTeam: "Team Vitality", toTeam: t2Team.name, price: 120_000,
      originalRole: "Entry" as const, originalRating: 1.07
    };
    const trimmed = resolveLoanBuyOption({
      ...st,
      worldState: { ...st.worldState!, rosters: sevenRoster },
      pendingLoanBuyOption: pendingOpt
    }, true);
    expect(trimmed.ok).toBe(true);
    expect(trimmed.next.worldState!.rosters![t2Team.name]!).toHaveLength(5);
    expect(trimmed.next.worldState!.rosters![t2Team.name]!.some((m) => m.name === "OptA")).toBe(true);

    // counterLoanBuyOption (+10%): accepted when AI budget covers 1.25x & RNG succeeds
    const cntOk = counterLoanBuyOption({ ...st, pendingLoanBuyOption: { ...pendingOpt, price: 100_000 } }, () => 0.1);
    expect(cntOk.ok).toBe(true);
    expect(cntOk.accepted).toBe(true);
    expect(cntOk.next.orgBudget).toBe(2_500_000 + 110_000);

    // counterLoanBuyOption (+10%): refused when overpriced EVEN IF originalRole is needed (S2 #1 canAfford &&)
    const t2Needs = computeTeamValuationSummary(st);
    expect(t2Needs.ffpStatus).toBe("healthy");
    const neededRole = computeTeamMercatoNeeds(st, t2Team.name).neededRoles[0] ?? "Entry";
    const cntNo = counterLoanBuyOption({
      ...st,
      pendingLoanBuyOption: { ...pendingOpt, price: 9_000_000, originalRole: neededRole }
    });
    expect(cntNo.ok).toBe(true);
    expect(cntNo.accepted).toBe(false);
    expect(cntNo.next.pendingLoanBuyOption).toBeNull();
    expect(cntNo.next.contract!.teammates.some((m) => m.name === "OptA")).toBe(true);
    expect(resolveLoanBuyOption({ ...st, pendingLoanBuyOption: { ...pendingOpt, price: 0 } }, true).ok).toBe(false);

    // Financial Fair-Play statuses (healthy / tight / red) + dry full buyout block + installment 50% debit
    const tightBudget = Math.round((t2Needs.monthlyPayroll * 12) / 0.8);
    expect(computeTeamValuationSummary({ ...st, orgBudget: tightBudget }).ffpStatus).toBe("tight");
    const redBudget = Math.round((t2Needs.monthlyPayroll * 12) / 0.95);
    expect(computeTeamValuationSummary({ ...st, orgBudget: redBudget }).ffpStatus).toBe("red");

    const ffpTarget = {
      name: "CheapStar", teamName: t2Team.name, role: "Entry" as const, age: 21,
      rating: 1.12, potential: 1.2, peakAge: 24, declineAge: 30, formTrend: "rising" as const,
      contractMonthsLeft: 18, salary: 12_000, buyout: 200_000, stars: 3
    };
    const ffpState: PlayerState = {
      ...st,
      orgBudget: 250_000,
      proMarket: { ...(st.proMarket ?? {}), cheapstar: ffpTarget }
    };
    const dryBlocked = executeBuyoutOr2TeamTrade(ffpState, "CheapStar", [], 200_000, "full");
    expect(dryBlocked.ok).toBe(false);
    expect(dryBlocked.msg).toMatch(/Fair-Play/i);
    const instOk = executeBuyoutOr2TeamTrade(ffpState, "CheapStar", [], 180_000, "installment");
    expect(instOk.ok).toBe(true);
    expect(instOk.next.orgBudget).toBe(250_000 - 90_000);
    expect(instOk.next.pendingInstallmentDebt).toBe(90_000);
    expect(instOk.next.netMercatoBalance).toBe(-90_000);

    // Monthly ticks deduct remaining installment debt until 100% paid
    let paidCur = instOk.next;
    for (let i = 0; i < 12 && (paidCur.pendingInstallmentDebt ?? 0) > 0; i++) {
      paidCur = tickAutonomousAiMercato(paidCur, () => 0.99).next;
    }
    expect(paidCur.pendingInstallmentDebt).toBe(0);
    expect(paidCur.orgBudget).toBe(250_000 - 180_000);

    // signFreeAgent keeps netMercatoBalance & cashDelta synced with orgBudget
    const faSt: PlayerState = {
      ...instOk.next,
      orgBudget: 100_000,
      netMercatoBalance: -90_000,
      proMarket: {
        ...(instOk.next.proMarket ?? {}),
        faone: {
          name: "FaOne", teamName: "Agent Libre", role: "Support", age: 21,
          rating: 1.1, potential: 1.2, peakAge: 24, declineAge: 30, formTrend: "rising",
          contractMonthsLeft: 0, salary: 4_000, buyout: 0, stars: 3
        }
      },
      contract: { ...instOk.next.contract!, teammates: instOk.next.contract!.teammates.slice(0, 3) }
    };
    const faRes = signFreeAgent(faSt, "FaOne");
    expect(faRes.ok).toBe(true);
    expect(faRes.next.netMercatoBalance).toBe(-90_000 - 6_000);
    expect(faRes.next.mercatoHistory?.[0]?.cashDelta).toBe(-6_000);

    // Cumulative netMercatoBalance survives history eviction & parses decimals in legacy fallback
    const legacyBalState: PlayerState = {
      ...st,
      netMercatoBalance: undefined,
      mercatoHistory: [
        { id: "m1", year: 2026, month: 2, mode: "sell", summary: "Vente (+1234.56 $)" },
        { id: "m2", year: 2026, month: 1, mode: "buyout", summary: `Buyout sec : Star (${formatMoney(150_000)})` }
      ]
    };
    expect(computeTeamValuationSummary(legacyBalState).netMercatoBalance).toBeCloseTo(1234.56 - 150_000, 2);
    const evictedState: PlayerState = {
      ...instOk.next,
      mercatoHistory: Array.from({ length: 24 }, (_, i) => ({
        id: `ai_${i}`, year: 2026, month: 2, mode: "ai_trade" as const, summary: `AI swap ${i}`
      }))
    };
    expect(computeTeamValuationSummary(evictedState).netMercatoBalance).toBe(-90_000);
  });

  it("Lots FK-FP (r69): Salary Cap Crunch (Trade Block / Paycut / Force Trade / Salary Dump), debt purge, RNG counter & mercato drama", () => {
    const base = createNewCareer({ name: "CapStar", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const t1_2014 = getStructureSalaryCap(1, 2014, 0, 0);
    const t1_2026 = getStructureSalaryCap(1, 2026, 0, 0);
    const t1_2026_win = getStructureSalaryCap(1, 2026, 2, 2);
    const t3_2026 = getStructureSalaryCap(3, 2026, 0, 0);
    expect(t1_2014).toBeLessThan(t1_2026);
    expect(t1_2026).toBeLessThan(t1_2026_win);
    expect(t3_2026).toBeLessThan(t1_2026);

    const debtSt: PlayerState = {
      ...base,
      month: 2,
      captainRank: true,
      orgBudget: 500_000,
      pendingInstallmentDebt: 60_000,
      worldState: initWorldState(2026, 2),
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 18_000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 10, matchesInTeam: 10, trust: 70, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65,
        majorsAtSign: 0,
        teammates: [
          { id: "c_1", name: "HighSal1", flag: "🇫🇷", role: "Entry", age: 23, affinity: 60, rating: 1.12 },
          { id: "c_2", name: "HighSal2", flag: "🇩🇰", role: "Support", age: 24, affinity: 60, rating: 1.1 },
          { id: "c_3", name: "HighSal3", flag: "🇸🇪", role: "Lurker", age: 24, affinity: 60, rating: 1.09 },
          { id: "c_4", name: "HighSal4", flag: "🇵🇱", role: "AWPer", age: 23, affinity: 60, rating: 1.11 }
        ]
      },
      proMarket: {
        highsal1: { name: "HighSal1", teamName: "Team Vitality", role: "Entry", age: 23, rating: 1.12, potential: 1.18, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 14_000, buyout: 220_000, stars: 3 },
        highsal2: { name: "HighSal2", teamName: "Team Vitality", role: "Support", age: 24, rating: 1.1, potential: 1.15, peakAge: 25, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 12_000, buyout: 190_000, stars: 3 },
        highsal3: { name: "HighSal3", teamName: "Team Vitality", role: "Lurker", age: 24, rating: 1.09, potential: 1.14, peakAge: 25, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 10_000, buyout: 160_000, stars: 3 },
        highsal4: { name: "HighSal4", teamName: "Team Vitality", role: "AWPer", age: 23, rating: 1.11, potential: 1.16, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 11_000, buyout: 180_000, stars: 3 }
      }
    };
    const tickRes = tickAutonomousAiMercato(debtSt, () => 0.99);
    expect(tickRes.next.pendingInstallmentDebt).toBe(50_000);
    expect(tickRes.news.some((n) => n.includes("Mensualité"))).toBe(true);
    const purged = applyClubChangeReset("Team Vitality", { ...tickRes.next, contract: { ...debtSt.contract!, teamName: "MOUZ" } });
    expect(purged.pendingInstallmentDebt).toBe(0);
    expect(purged.onTradeBlock).toBe(false);

    const overpaidSt: PlayerState = {
      ...debtSt,
      matchesPlayed: 10,
      ratingSum: 9.8,
      majorsWon: 0,
      sTierWins: 0
    };
    const tbRes = evaluateSalaryCapCrunchMonthly(overpaidSt, () => 0.1);
    expect(tbRes.next.onTradeBlock).toBe(true);
    expect(tbRes.next.pendingMercatoDrama?.kind).toBe("trade_block");

    const pcRes = resolveMercatoDrama(tbRes.next, "paycut");
    expect(pcRes.ok).toBe(true);
    expect(pcRes.next.onTradeBlock).toBe(false);
    expect(pcRes.next.contract!.salary).toBe(14_400);

    const ftRes = resolveMercatoDrama(tbRes.next, "force_trade");
    expect(ftRes.ok).toBe(true);
    expect(ftRes.next.contract!.teamName).not.toBe("Team Vitality");
    expect(ftRes.next.contract!.tier).toBeGreaterThan(1);
    expect(ftRes.next.contract!.isTop5).toBe(false);
    expect(ftRes.next.pendingInstallmentDebt).toBe(0);
    expect(ftRes.next.onTradeBlock).toBe(false);
    expect(resolveMercatoDrama(tbRes.next, "reassure").ok).toBe(false);
    expect(computeTeamValuationSummary({ ...overpaidSt, matchesPlayed: 0, ratingSum: 0 }).isPlayerOverpaid).toBe(false);

    const starSt: PlayerState = {
      ...debtSt,
      matchesPlayed: 10,
      ratingSum: 12.6,
      majorsWon: 0,
      sTierWins: 0
    };
    const sdRes = evaluateSalaryCapCrunchMonthly(starSt, () => 0.1);
    expect(sdRes.next.onTradeBlock).toBeFalsy();
    expect(sdRes.next.pendingMercatoDrama?.kind).toBe("salary_dump");
    expect(sdRes.next.contract!.teammates.some((m) => m.name === "HighSal1")).toBe(false);
    expect(sdRes.next.contract!.teammates.some((m) => m.name.startsWith("Academy "))).toBe(true);

    const drReassure = resolveMercatoDrama(sdRes.next, "reassure");
    expect(drReassure.ok).toBe(true);
    expect(drReassure.next.pendingMercatoDrama).toBeNull();
    const drTrophies = resolveMercatoDrama(sdRes.next, "trophies");
    expect(drTrophies.ok).toBe(true);
    const drDefend = resolveMercatoDrama(sdRes.next, "defend");
    expect(drDefend.ok).toBe(true);
    expect(drDefend.next.fans).toBe(sdRes.next.fans + 800);

    const rival = getEraTeams(2026).find((t) => t.name !== "Team Vitality")!.name;
    const capBlocked = executeBuyoutOr2TeamTrade({
      ...starSt,
      orgBudget: 2_000_000,
      contract: { ...starSt.contract!, teammates: starSt.contract!.teammates.slice(0, 3) },
      proMarket: {
        ...starSt.proMarket,
        captarget: { name: "CapTarget", teamName: rival, role: "Entry", age: 21, rating: 1.15, potential: 1.22, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 10_000, buyout: 200_000, stars: 4 }
      }
    }, "CapTarget", [], 200_000, "full");
    expect(capBlocked.ok).toBe(false);
    expect(capBlocked.msg).toMatch(/Salary Cap/i);

    const t2Team = getEraTeams(2026).find((t) => t.tier >= 2 && t.name !== "Team Vitality")!;
    const pendingOpt = { playerName: "HighSal1", fromTeam: "Team Vitality", toTeam: t2Team.name, price: 100_000, originalRole: "Entry" as const, originalRating: 1.12 };
    const cntRngFail = counterLoanBuyOption({ ...debtSt, pendingLoanBuyOption: pendingOpt }, () => 0.95);
    expect(cntRngFail.ok).toBe(true);
    expect(cntRngFail.accepted).toBe(false);
    expect(cntRngFail.next.rngStep).toBe((debtSt.rngStep ?? 0) + 1);
  });

  it("Lots FQ-FU (r70): Era salary scaling, strict 5/5 force_trade, Cap on installment/resale, Cap Snapshot, renegotiation & org prize money", () => {
    // 1. Era-authentic salary & cap scaling (2013-2014 vs 2018 vs 2026+)
    expect(computeEraSalaryMultiplier(2014)).toBeLessThan(computeEraSalaryMultiplier(2018));
    expect(computeEraSalaryMultiplier(2018)).toBeLessThan(computeEraSalaryMultiplier(2026));
    const t1Range2014 = getEraScaledSalaryRange(TIER_CONTRACT_RULES[1].salaryRange, 2014);
    const t1Range2026 = getEraScaledSalaryRange(TIER_CONTRACT_RULES[1].salaryRange, 2026);
    expect(t1Range2014[1]).toBeLessThan(t1Range2026[0]);

    const c2014 = createNewCareer({ name: "Era14", originId: "SE", role: "AWPer", startYear: 2014, birthYear: 1995, difficulty: "normal" });
    const c2026 = createNewCareer({ name: "Era26", originId: "FR", role: "AWPer", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const mkt14 = Object.values(buildProMarketProfile({ ...c2014, worldState: initWorldState(2014, 0) }));
    const mkt26 = Object.values(buildProMarketProfile({ ...c2026, worldState: initWorldState(2026, 0) }));
    const avg14 = mkt14.reduce((s, p) => s + p.salary, 0) / Math.max(1, mkt14.length);
    const avg26 = mkt26.reduce((s, p) => s + p.salary, 0) / Math.max(1, mkt26.length);
    expect(avg14).toBeLessThan(avg26 * 0.5);

    // 2. force_trade strict 5/5 on both old and new clubs
    const vitWorld = initWorldState(2026, 2);
    vitWorld.rosters["Team Vitality"] = [
      { name: "FtPlayer", flag: "🇫🇷", role: "IGL", rating: 0.98 },
      { name: "V2", flag: "🇫🇷", role: "Entry", rating: 1.1 },
      { name: "V3", flag: "🇩🇰", role: "Support", rating: 1.05 },
      { name: "V4", flag: "🇸🇪", role: "Lurker", rating: 1.04 },
      { name: "V5", flag: "🇵🇱", role: "AWPer", rating: 1.12 }
    ];
    const tbState: PlayerState = {
      ...c2026,
      name: "FtPlayer",
      role: "IGL",
      onTradeBlock: true,
      pendingMercatoDrama: { kind: "trade_block", title: "Trade Block", detail: "Overpaid" },
      worldState: vitWorld,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 18_000, yearsTotal: 2,
        monthsLeft: 18, monthsPlayed: 8, matchesInTeam: 10, trust: 55, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "v2", name: "V2", flag: "🇫🇷", role: "Entry", age: 23, affinity: 60, rating: 1.1 },
          { id: "v3", name: "V3", flag: "🇩🇰", role: "Support", age: 24, affinity: 60, rating: 1.05 },
          { id: "v4", name: "V4", flag: "🇸🇪", role: "Lurker", age: 24, affinity: 60, rating: 1.04 },
          { id: "v5", name: "V5", flag: "🇵🇱", role: "AWPer", age: 23, affinity: 60, rating: 1.12 }
        ]
      }
    };
    const ft = resolveMercatoDrama(tbState, "force_trade");
    expect(ft.ok).toBe(true);
    const destName = ft.next.contract!.teamName;
    expect(ft.next.worldState!.rosters!["Team Vitality"]!).toHaveLength(5);
    expect(ft.next.worldState!.rosters![destName]!).toHaveLength(5);
    expect(ft.next.worldState!.rosters![destName]!.some((m) => m.name === "FtPlayer")).toBe(true);
    // contract.teammates strictly matches surviving worldState.rosters[destName] (S2 #2)
    const survivingNames = new Set(ft.next.worldState!.rosters![destName]!.filter((m) => m.name !== "FtPlayer").map((m) => m.name));
    expect(ft.next.contract!.teammates.every((m) => survivingNames.has(m.name))).toBe(true);

    // 3. Salary Cap blocks installment & resale_clause dry buyouts over cap
    const rival = getEraTeams(2026).find((t) => t.name !== "Team Vitality")!.name;
    const overCapDry: PlayerState = {
      ...tbState,
      onTradeBlock: false,
      pendingMercatoDrama: null,
      captainRank: true,
      orgBudget: 2_000_000,
      contract: { ...tbState.contract!, salary: 25_000, teammates: tbState.contract!.teammates.slice(0, 3) },
      proMarket: {
        v2: { name: "V2", teamName: "Team Vitality", role: "Entry", age: 23, rating: 1.1, potential: 1.15, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 14_000, buyout: 200_000, stars: 3 },
        v3: { name: "V3", teamName: "Team Vitality", role: "Support", age: 24, rating: 1.05, potential: 1.1, peakAge: 25, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 12_000, buyout: 180_000, stars: 3 },
        v4: { name: "V4", teamName: "Team Vitality", role: "Lurker", age: 24, rating: 1.04, potential: 1.1, peakAge: 25, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 12_000, buyout: 180_000, stars: 3 },
        capstar: { name: "CapStar", teamName: rival, role: "AWPer", age: 22, rating: 1.18, potential: 1.25, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 10_000, buyout: 200_000, stars: 4 }
      }
    };
    expect(executeBuyoutOr2TeamTrade(overCapDry, "CapStar", [], 200_000, "installment").msg).toMatch(/Salary Cap/i);
    expect(executeBuyoutOr2TeamTrade(overCapDry, "CapStar", [], 200_000, "resale_clause").msg).toMatch(/Salary Cap/i);

    // 4. getTeamCapSnapshot & renegotiatePlayerContract
    const snap = getTeamCapSnapshot(tbState, rival);
    expect(snap.salaryCap).toBeGreaterThan(0);
    expect(snap.capUsagePct).toBeGreaterThan(0);

    const negState: PlayerState = {
      ...c2026,
      matchesPlayed: 15,
      ratingSum: 18.6, // 1.24 avg
      worldState: initWorldState(2026, 2),
      contract: {
        ...tbState.contract!,
        salary: 5_000,
        monthsLeft: 10,
        trust: 75,
        teammates: tbState.contract!.teammates.map((m) => ({ ...m, rating: 1.08 }))
      }
    };
    expect(renegotiatePlayerContract({ ...negState, onTradeBlock: true }, "raise").ok).toBe(false);
    const raiseRes = renegotiatePlayerContract(negState, "raise");
    expect(raiseRes.ok).toBe(true);
    expect(raiseRes.next.contract!.salary).toBe(5_750);
    // Cooldown prevents spamming raise twice in the same semester (S2 #1)
    expect(renegotiatePlayerContract(raiseRes.next, "raise").ok).toBe(false);
    const extRes = renegotiatePlayerContract({ ...negState, orgBudget: 500_000 }, "extend");
    expect(extRes.ok).toBe(true);
    expect(extRes.next.contract!.monthsLeft).toBe(34);
    expect(extRes.next.orgBudget!).toBeLessThan(500_000);
    expect(extRes.next.money).toBeGreaterThan(negState.money);

    // 2014 T3 default orgBudget stays FFP Healthy at 100% Cap (S3 #2)
    expect(getStructureSalaryCap(3, 2014, 0, 0) * 12 / getDefaultOrgBudget(3, 2014)).toBeLessThanOrEqual(0.75);

    // 5. Major / S-Tier trophy prize-money injected into orgBudget (era-scaled)
    const win26 = recordGrandSlamEventResult({ ...c2026, orgBudget: 500_000, contract: negState.contract }, "BLAST.tv Major 2026", "Team Vitality", true);
    const win14 = recordGrandSlamEventResult({ ...c2014, orgBudget: 500_000, contract: negState.contract }, "ESL One Major 2014", "Ninjas in Pyjamas", true);
    expect(win26.next.orgBudget).toBe(500_000 + Math.round(250_000 * 1.15));
    expect(win14.next.orgBudget).toBe(500_000 + Math.round(250_000 * 0.35));
    expect(win26.message).toMatch(/dotation org/i);
  });

  it("Lots FV-FZ (r71): Era loan recall fee, AI club trophy cap boost, Cap Crunch -15% buyout discount & inflation briefs", () => {
    // 1. Era-scaled recall fee (5250 in 2014 vs 15000 in 2026)
    expect(getLoanRecallFee(2014)).toBe(5_250);
    expect(getLoanRecallFee(2026)).toBe(15_000);
    const c14 = createNewCareer({ name: "Rec14", originId: "SE", role: "AWPer", startYear: 2014, birthYear: 1995, difficulty: "normal" });
    const t2_14 = getEraTeams(2014).find((t) => t.tier >= 2 && t.name !== "FNATIC")!;
    const stRec14: PlayerState = {
      ...c14,
      month: 4,
      captainRank: true,
      orgBudget: 20_000,
      worldState: initWorldState(2014, 4),
      contract: {
        teamName: "FNATIC", tier: 1, country: "🇸🇪", salary: 2_000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 8, matchesInTeam: 10, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "r_1", name: "Kid14", flag: "🇸🇪", role: "Entry", age: 18, affinity: 65, rating: 1.06 },
          { id: "r_2", name: "M2", flag: "🇸🇪", role: "Support", age: 23, affinity: 65, rating: 1.08 },
          { id: "r_3", name: "M3", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 65, rating: 1.1 },
          { id: "r_4", name: "M4", flag: "🇸🇪", role: "IGL", age: 24, affinity: 65, rating: 1.04 }
        ]
      }
    };
    const loaned14 = loanPlayerOut(stRec14, "Kid14", t2_14.name, 6);
    expect(loaned14.ok).toBe(true);
    const rec14 = recallLoanEarly(loaned14.next, "Kid14");
    expect(rec14.ok).toBe(true);
    expect(rec14.next.orgBudget).toBe(20_000 - 5_250);

    // 2. AI club trophy cap boost (Astralis 2019 & FNATIC 2016 kind==="major" without "major" word in event)
    const c19 = createNewCareer({ name: "Cap19", originId: "DK", role: "AWPer", startYear: 2019, birthYear: 1998, difficulty: "normal" });
    const astSnap = getTeamCapSnapshot({ ...c19, worldState: initWorldState(2019, 0) }, "Astralis");
    expect(astSnap.trophyCount).toBeGreaterThan(0);
    expect(astSnap.salaryCap).toBeGreaterThan(getStructureSalaryCap(1, 2019, 0, 0));
    const c16 = createNewCareer({ name: "Cap16", originId: "SE", role: "AWPer", startYear: 2016, birthYear: 1996, difficulty: "normal" });
    const fncSnap = getTeamCapSnapshot({ ...c16, worldState: initWorldState(2016, 0) }, "FNATIC");
    // FNATIC won 3 Majors 2013-2015 (DHW13, Katowice15, Cologne15) -> +45% cap bonus via t.kind === "major"
    expect(fncSnap.salaryCap).toBeGreaterThanOrEqual(getStructureSalaryCap(1, 2016, 3, 0));

    // S3 #4: combined floor prevents stacking resale_clause (0.80) * Cap Crunch (0.85) = 0.68x
    // and S4 #1: extend blocked when orgBudget < signingBonus
    const c26 = createNewCareer({ name: "Disc26", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const negLowBudget = renegotiatePlayerContract({
      ...c26,
      orgBudget: 1_000,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 5_000, yearsTotal: 1,
        monthsLeft: 10, monthsPlayed: 2, matchesInTeam: 5, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: []
      }
    }, "extend");
    expect(negLowBudget.ok).toBe(false);

    // 3. Cap Crunch -15% opportunistic buyout discount
    const crunchClub = getEraTeams(2026).find((t) => t.tier === 3 && t.name !== "Team Vitality")!;
    const crunchWorld = initWorldState(2026, 2);
    crunchWorld.rosters[crunchClub.name] = [
      { name: "CrStar", flag: "🇪🇺", role: "Entry", rating: 1.15 },
      { name: "Cr2", flag: "🇪🇺", role: "Support", rating: 1.05 },
      { name: "Cr3", flag: "🇪🇺", role: "Lurker", rating: 1.05 },
      { name: "Cr4", flag: "🇪🇺", role: "AWPer", rating: 1.05 },
      { name: "Cr5", flag: "🇪🇺", role: "IGL", rating: 1.05 }
    ];
    const discSt: PlayerState = {
      ...c26,
      month: 2,
      captainRank: true,
      orgBudget: 2_000_000,
      worldState: crunchWorld,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 5_000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 8, matchesInTeam: 10, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "d_1", name: "Dm1", flag: "🇫🇷", role: "Support", age: 23, affinity: 65, rating: 1.06 },
          { id: "d_2", name: "Dm2", flag: "🇩🇰", role: "Lurker", age: 23, affinity: 65, rating: 1.06 },
          { id: "d_3", name: "Dm3", flag: "🇸🇪", role: "AWPer", age: 23, affinity: 65, rating: 1.06 }
        ]
      },
      proMarket: {
        crstar: { name: "CrStar", teamName: crunchClub.name, role: "Entry", age: 22, rating: 1.15, potential: 1.22, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 10_000, buyout: 200_000, stars: 4 },
        cr2: { name: "Cr2", teamName: crunchClub.name, role: "Support", age: 23, rating: 1.05, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 5_000, buyout: 80_000, stars: 2 },
        cr3: { name: "Cr3", teamName: crunchClub.name, role: "Lurker", age: 23, rating: 1.05, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 5_000, buyout: 80_000, stars: 2 },
        cr4: { name: "Cr4", teamName: crunchClub.name, role: "AWPer", age: 23, rating: 1.05, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 5_000, buyout: 80_000, stars: 2 },
        cr5: { name: "Cr5", teamName: crunchClub.name, role: "IGL", age: 23, rating: 1.05, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 5_000, buyout: 80_000, stars: 2 }
      }
    };
    expect(getTeamCapSnapshot(discSt, crunchClub.name).capStatus).toBe("crunch");
    // 200k * 0.92 * 0.85 = 156,400 (< normal 184,000 threshold!)
    const discBuy = executeBuyoutOr2TeamTrade(discSt, "CrStar", [], 160_000, "full");
    expect(discBuy.ok).toBe(true);
    expect(discBuy.msg).toMatch(/Cap Crunch -15%/i);
    // Floor 0.75x prevents stacking resale_clause (0.80) * Cap Crunch (0.85) = 0.68x (140k < 150k)
    expect(executeBuyoutOr2TeamTrade(discSt, "CrStar", [], 140_000, "resale_clause").ok).toBe(false);

    // 4. Era inflation Pulse briefs (idempotent)
    for (const yr of [2015, 2017, 2020, 2023, 2025]) {
      expect(getEraInflationNewsForDate(yr, 0)).toBeTruthy();
      expect(getEraInflationNewsForDate(yr, 3)).toBeNull();
    }
    expect(getEraInflationNewsForDate(2026, 0)).toBeNull();
    const infTick1 = tickAutonomousAiMercato({ ...c26, year: 2025, month: 0 }, () => 0.99);
    expect(infTick1.news.some((n) => n.includes("ÉCONOMIE 2025+"))).toBe(true);
    const infTick2 = tickAutonomousAiMercato(infTick1.next, () => 0.99);
    expect((infTick2.next.socialFeed ?? []).filter((p) => p.id === "era-inf-2025")).toHaveLength(1);
  });

  it("Lots GA-GE (r72): Persistent inflation flag, exact 2013-2019 Major prizes, active 15% sell-on clause & HoF economic summary", () => {
    const c26 = createNewCareer({ name: "Econ26", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const c14 = createNewCareer({ name: "Maj14", originId: "SE", role: "AWPer", startYear: 2014, birthYear: 1995, difficulty: "normal" });

    // 1. eraInflationShownYears survives full socialFeed purge (LOT GA)
    const inf1 = tickAutonomousAiMercato({ ...c26, year: 2025, month: 0 }, () => 0.99);
    expect(inf1.next.eraInflationShownYears).toContain(2025);
    const infAfterWipe = tickAutonomousAiMercato({ ...inf1.next, socialFeed: [] }, () => 0.99);
    expect(infAfterWipe.news.some((n) => n.includes("ÉCONOMIE 2025+"))).toBe(false);
    expect((infAfterWipe.next.socialFeed ?? []).some((p) => p.id === "era-inf-2025")).toBe(false);

    // 2. Historical 2014 Major ("EMS One Katowice 2014" without "Major" word) pays full Major org prize
    const maj14 = recordGrandSlamEventResult({ ...c14, orgBudget: 200_000 }, "EMS One Katowice 2014", "Virtus.pro", true);
    expect(maj14.next.orgBudget).toBe(200_000 + Math.round(250_000 * 0.35));

    // 3. Active 15% sell-on clause on resale_clause purchase -> automatic 15% deduction on resale (LOT GB)
    const sellerTeam = getEraTeams(2026).find((t) => t.name !== "Team Vitality")!;
    const buySt: PlayerState = {
      ...c26,
      month: 2,
      captainRank: true,
      orgBudget: 2_000_000,
      worldState: initWorldState(2026, 2),
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 5_000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 8, matchesInTeam: 10, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "e_1", name: "Em1", flag: "🇫🇷", role: "Support", age: 23, affinity: 65, rating: 1.06 },
          { id: "e_2", name: "Em2", flag: "🇩🇰", role: "Lurker", age: 23, affinity: 65, rating: 1.06 },
          { id: "e_3", name: "Em3", flag: "🇸🇪", role: "AWPer", age: 23, affinity: 65, rating: 1.06 }
        ]
      },
      proMarket: {
        resalekid: { name: "ResaleKid", teamName: sellerTeam.name, role: "Entry", age: 19, rating: 1.12, potential: 1.24, peakAge: 23, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 4_000, buyout: 200_000, stars: 3 }
      }
    };
    const bought = executeBuyoutOr2TeamTrade(buySt, "ResaleKid", [], 180_000, "resale_clause");
    expect(bought.ok).toBe(true);
    expect(bought.next.sellOnClauses?.["resalekid"]).toEqual({ club: sellerTeam.name, pct: 15 });

    const buyerTeam = getEraTeams(2026).find((t) => t.tier >= 2 && t.name !== "Team Vitality" && t.name !== sellerTeam.name)!;
    const withOpt: PlayerState = {
      ...bought.next,
      pendingLoanBuyOption: {
        playerName: "ResaleKid", fromTeam: "Team Vitality", toTeam: buyerTeam.name,
        price: 300_000, originalRole: "Entry", originalRating: 1.12
      }
    };
    const prevBudget = withOpt.orgBudget!;
    const resold = resolveLoanBuyOption(withOpt, true);
    expect(resold.ok).toBe(true);
    expect(resold.next.orgBudget).toBe(prevBudget + 255_000); // 300k - 15% (45k)
    expect(resold.next.sellOnClauses?.["resalekid"]).toBeUndefined();
    expect(resold.msg).toMatch(/15%/);

    // 4. HofTab Economic Journey summary badges (LOT GC)
    expect(buildCareerEconomySummary({ ...c26, netMercatoBalance: -250_000 }).styleBadge).toBe("galactique");
    expect(buildCareerEconomySummary({ ...c26, netMercatoBalance: 150_000 }).styleBadge).toBe("econome");
    expect(buildCareerEconomySummary({
      ...c26,
      netMercatoBalance: 0,
      mercatoHistory: Array.from({ length: 6 }, (_, i) => ({ id: `mv_${i}`, year: 2026, month: i, mode: "buyout" as const, summary: "Move" }))
    }).styleBadge).toBe("mercenaire");
    expect(buildCareerEconomySummary({ ...c26, netMercatoBalance: 0 }).styleBadge).toBe("equilibre");

    // 5. Changing clubs purges sellOnClauses so new org never inherits old club's clause
    const afterClubSwap = applyClubChangeReset("Team Vitality", { ...bought.next, contract: { ...bought.next.contract!, teamName: "NAVI" } });
    expect(afterClubSwap.sellOnClauses).toEqual({});

    // 6. Full 2013-2019 eventCalendar Major matrix (S2 #1): every major pays Major prize, every stier pays S-Tier prize
    for (let yr = 2013; yr <= 2019; yr++) {
      const mult = computeEraSalaryMultiplier(yr);
      const baseSt: PlayerState = { ...createNewCareer({ name: `Cal${yr}`, originId: "FR", role: "IGL", startYear: yr, birthYear: yr - 20, difficulty: "normal" }), orgBudget: 100_000 };
      for (const ev of getFullYearEvents(yr)) {
        if (ev.category !== "major" && ev.category !== "stier") continue;
        const res = recordGrandSlamEventResult(baseSt, ev.name, "Fnatic", true);
        const expected = 100_000 + Math.round((ev.category === "major" ? 250_000 : 90_000) * mult);
        expect(res.next.orgBudget, `${yr} ${ev.name} (${ev.category})`).toBe(expected);
      }
    }
    expect(recordGrandSlamEventResult({ ...c14, orgBudget: 100_000 }, "StarLadder Berlin 2019", "Astralis", true).next.orgBudget).toBe(100_000 + Math.round(250_000 * 0.35));

    // 7. Prototype pollution & constructor NaN guards + save/load fuzz (S2 #3, S3 #5, S4 #8)
    const protoBypass = resolveLoanBuyOption({
      ...withOpt,
      pendingLoanBuyOption: { playerName: "constructor", fromTeam: "Team Vitality", toTeam: buyerTeam.name, price: 100_000, originalRole: "Entry", originalRating: 1.1 }
    }, true);
    expect(protoBypass.ok).toBe(true);
    expect(Number.isFinite(protoBypass.next.orgBudget)).toBe(true);
    expect(Number.isFinite(protoBypass.next.netMercatoBalance)).toBe(true);
    const badClauses: Record<string, unknown> = {};
    for (let i = 0; i < 45; i++) badClauses[`bad_${i}`] = { club: "", pct: 15 };
    badClauses["goodkid"] = { club: "MOUZ", pct: 99 };
    badClauses["nanpct"] = { club: "G2", pct: Number.NaN };
    badClauses["negpct"] = { club: "OG", pct: -10 };
    badClauses["constructor"] = { club: "Evil", pct: 50 };
    // Define own enumerable __proto__ safely via JSON.parse
    const parsedWithProto = JSON.parse('{"__proto__":{"club":"Evil","pct":50},"real":{"club":"FaZe","pct":15}}') as Record<string, unknown>;
    saveToSlot(3, {
      ...bought.next,
      eraInflationShownYears: [2005, 2015, 2015, Number.NaN, ...Array.from({ length: 24 }, (_, i) => 2016 + i)],
      sellOnClauses: { ...badClauses, ...parsedWithProto } as PlayerState["sellOnClauses"]
    });
    const loadedR72 = loadFromSlot(3)!;
    expect(loadedR72.eraInflationShownYears).toHaveLength(20);
    expect(loadedR72.eraInflationShownYears).toContain(2039); // newest 20 kept
    expect(loadedR72.eraInflationShownYears).not.toContain(2005);
    expect(Object.prototype.hasOwnProperty.call(loadedR72.sellOnClauses ?? {}, "__proto__")).toBe(false);
    expect((loadedR72.sellOnClauses as Record<string, unknown> & { club?: string }).club).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(loadedR72.sellOnClauses ?? {}, "constructor")).toBe(false);
    expect(loadedR72.sellOnClauses?.["goodkid"]).toEqual({ club: "MOUZ", pct: 50 });
    expect(loadedR72.sellOnClauses?.["nanpct"]).toEqual({ club: "G2", pct: 15 });
    expect(loadedR72.sellOnClauses?.["negpct"]).toEqual({ club: "OG", pct: 1 });
    expect(loadedR72.sellOnClauses?.["real"]).toEqual({ club: "FaZe", pct: 15 });

    // 8. sellOnClauses purged on signFreeAgent, executeCaptainRosterMove, execute3TeamTrade & deducted on Salary Dump (S2 #2, S3 #5)
    const faPurgeBase: PlayerState = {
      ...bought.next,
      proMarket: {
        ...bought.next.proMarket,
        fanew: { name: "FaNew", teamName: "Agent Libre", role: "Entry", age: 20, rating: 1.09, potential: 1.18, peakAge: 23, declineAge: 30, formTrend: "rising", contractMonthsLeft: 0, salary: 3_000, buyout: 0, stars: 3 }
      },
      contract: {
        ...bought.next.contract!,
        teammates: [
          ...bought.next.contract!.teammates.slice(0, 3),
          { id: "rk_id", name: "ResaleKid", flag: "🇫🇷", role: "Entry", age: 19, affinity: 60, rating: 1.12 }
        ]
      }
    };
    const faSigned = signFreeAgent(faPurgeBase, "FaNew", "rk_id");
    expect(faSigned.ok).toBe(true);
    expect(faSigned.next.sellOnClauses?.["resalekid"]).toBeUndefined();

    const capPurge = executeCaptainRosterMove({ ...faPurgeBase, lastCaptainMoveKey: undefined }, "kick", "rk_id");
    expect(capPurge.ok).toBe(true);
    expect(capPurge.next.sellOnClauses?.["resalekid"]).toBeUndefined();

    const thirdClub = getEraTeams(2026).find((t) => t.name !== "Team Vitality" && t.name !== sellerTeam.name && t.tier === 1)!;
    const tr3PurgeBase: PlayerState = {
      ...faPurgeBase,
      orgBudget: 5_000_000,
      proMarket: {
        ...faPurgeBase.proMarket,
        starwant: { name: "StarWant", teamName: sellerTeam.name, role: "AWPer", age: 22, rating: 1.25, potential: 1.32, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 24, salary: 15_000, buyout: 500_000, stars: 5 },
        bridgep: { name: "BridgeP", teamName: thirdClub.name, role: "Entry", age: 21, rating: 1.12, potential: 1.2, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 24, salary: 8_000, buyout: 200_000, stars: 3 },
        resalekid: { name: "ResaleKid", teamName: "Team Vitality", role: "Entry", age: 19, rating: 1.12, potential: 1.24, peakAge: 23, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 4_000, buyout: 200_000, stars: 3 }
      }
    };
    const tr3Res = execute3TeamTrade(tr3PurgeBase, "StarWant", thirdClub.name, ["rk_id"], 500_000);
    expect(tr3Res.ok).toBe(true);
    expect(tr3Res.next.sellOnClauses?.["resalekid"]).toBeUndefined();

    const dumpBase: PlayerState = {
      ...c26,
      orgBudget: 100_000,
      sellOnClauses: { pricey: { club: "MOUZ", pct: 15 } },
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 5_000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 8, matchesInTeam: 10, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "dp1", name: "Pricey", flag: "🇫🇷", role: "Entry", age: 22, affinity: 60, rating: 1.18 },
          { id: "dp2", name: "Mate2", flag: "🇫🇷", role: "Support", age: 22, affinity: 60, rating: 1.06 },
          { id: "dp3", name: "Mate3", flag: "🇫🇷", role: "Lurker", age: 22, affinity: 60, rating: 1.06 },
          { id: "dp4", name: "Mate4", flag: "🇫🇷", role: "AWPer", age: 22, affinity: 60, rating: 1.06 }
        ]
      },
      proMarket: {
        pricey: { name: "Pricey", teamName: "Team Vitality", role: "Entry", age: 22, rating: 1.18, potential: 1.24, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 24, salary: 120_000, buyout: 200_000, stars: 4 },
        mate2: { name: "Mate2", teamName: "Team Vitality", role: "Support", age: 22, rating: 1.06, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 24, salary: 30_000, buyout: 50_000, stars: 3 },
        mate3: { name: "Mate3", teamName: "Team Vitality", role: "Lurker", age: 22, rating: 1.06, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 24, salary: 30_000, buyout: 50_000, stars: 3 },
        mate4: { name: "Mate4", teamName: "Team Vitality", role: "AWPer", age: 22, rating: 1.06, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 24, salary: 30_000, buyout: 50_000, stars: 3 }
      }
    };
    const dumpRes = evaluateSalaryCapCrunchMonthly(dumpBase, () => 0.1);
    expect(dumpRes.log).toMatch(/SALARY DUMP/i);
    expect(dumpRes.log).toMatch(/15%/);
    expect(dumpRes.next.sellOnClauses?.["pricey"]).toBeUndefined();
    expect(dumpRes.next.orgBudget).toBe(100_000 + Math.round(Math.round(200_000 * 0.85) * 0.85));
  });

  it("Lots GF-GJ (r73): careerPeakSalary, biggestBuyoutPaid, totalOrgPrizeMoney, ESL One Katowice 2015 guard & two-way incoming sell-on payout", () => {
    const c26 = createNewCareer({ name: "TwoWay26", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const c15 = createNewCareer({ name: "Kato15", originId: "SE", role: "AWPer", startYear: 2015, birthYear: 1995, difficulty: "normal" });
    const c18 = createNewCareer({ name: "Kato18", originId: "SE", role: "AWPer", startYear: 2018, birthYear: 1995, difficulty: "normal" });

    // 1. ESL One Katowice bounded strictly to 2015 (LOT GH) + cumulative totalOrgPrizeMoney
    const k15 = recordGrandSlamEventResult({ ...c15, orgBudget: 100_000 }, "ESL One Katowice", "Fnatic", true);
    expect(k15.next.orgBudget).toBe(100_000 + Math.round(250_000 * computeEraSalaryMultiplier(2015)));
    expect(k15.next.totalOrgPrizeMoney).toBe(Math.round(250_000 * computeEraSalaryMultiplier(2015)));
    const k18 = recordGrandSlamEventResult({ ...c18, orgBudget: 100_000 }, "ESL One Katowice", "Astralis", true);
    expect(k18.next.orgBudget).toBe(100_000 + Math.round(90_000 * computeEraSalaryMultiplier(2018)));

    // 2. careerPeakSalary & biggestBuyoutPaid persist across paycuts / club changes (LOT GF)
    const seller = getEraTeams(2026).find((t) => t.name !== "Team Vitality")!;
    const baseSt: PlayerState = {
      ...c26,
      month: 2,
      captainRank: true,
      careerPeakSalary: 12_000,
      orgBudget: 2_000_000,
      worldState: initWorldState(2026, 2),
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 12_000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 8, matchesInTeam: 10, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "g_1", name: "Gm1", flag: "🇫🇷", role: "Support", age: 23, affinity: 65, rating: 1.06 },
          { id: "g_2", name: "Gm2", flag: "🇩🇰", role: "Lurker", age: 23, affinity: 65, rating: 1.06 },
          { id: "g_3", name: "Gm3", flag: "🇸🇪", role: "AWPer", age: 23, affinity: 65, rating: 1.06 }
        ]
      },
      proMarket: {
        sellstar: { name: "SellStar", teamName: seller.name, role: "Entry", age: 20, rating: 1.15, potential: 1.26, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 5_000, buyout: 250_000, stars: 4 }
      }
    };
    const buy = executeBuyoutOr2TeamTrade(baseSt, "SellStar", [], 250_000, "full");
    expect(buy.ok).toBe(true);
    expect(buy.next.biggestBuyoutPaid).toBe(250_000);
    const raised = renegotiatePlayerContract({ ...buy.next, matchesPlayed: 10, ratingSum: 13 }, "raise");
    expect(raised.ok).toBe(true);
    expect(raised.next.careerPeakSalary).toBeGreaterThan(12_000);
    const summaryAfterDrop = buildCareerEconomySummary({
      ...raised.next,
      contract: { ...raised.next.contract!, salary: 5_000 }
    });
    expect(summaryAfterDrop.currentSalary).toBe(5_000);
    expect(summaryAfterDrop.careerPeakSalary).toBe(raised.next.careerPeakSalary);
    expect(summaryAfterDrop.biggestBuyoutPaid).toBe(250_000);

    // 3. Loan buy option sale records incomingSellOnClauses -> AI<->AI swap pays 15% automatically (LOT GG)
    const otherIdx = getEraTeams(2026).filter((t) => t.name !== "Team Vitality");
    const clubA = otherIdx[0]!;
    const clubB = otherIdx[1]!;
    const loanOptSale = resolveLoanBuyOption({
      ...raised.next,
      pendingLoanBuyOption: {
        playerName: "SellStar", fromTeam: "Team Vitality", toTeam: clubA.name,
        price: 300_000, originalRole: "Entry", originalRating: 1.15
      }
    }, true);
    expect(loanOptSale.ok).toBe(true);
    expect(loanOptSale.next.incomingSellOnClauses?.["sellstar"]).toEqual({ buyerClub: clubA.name, pct: 15 });

    const aiMarketBase: PlayerState = {
      ...loanOptSale.next,
      orgBudget: 500_000,
      month: 5,
      proMarket: {
        sellstar: { name: "SellStar", teamName: clubA.name, role: "Entry", age: 20, rating: 1.15, potential: 1.26, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 6_000, buyout: 400_000, stars: 4 },
        otherp: { name: "OtherP", teamName: clubB.name, role: "Support", age: 24, rating: 1.06, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 5_000, buyout: 100_000, stars: 3 }
      }
    };
    // rng = 0.0 deterministically picks clubA (idx 0) and clubB (idx 0 of remaining) and runs the AI<->AI swap
    const aiTick = tickAutonomousAiMercato(aiMarketBase, () => 0);
    expect(aiTick.news.some((n) => n.includes("sell-on") && n.includes("SellStar"))).toBe(true);
    expect(aiTick.next.incomingSellOnClauses?.["sellstar"]).toBeUndefined();
    const postSellStar = aiTick.next.proMarket!["sellstar"]!;
    const expectedBonus = Math.round(Math.max(postSellStar.buyout, Math.round(postSellStar.salary * 12)) * 0.15);
    expect(expectedBonus).toBeGreaterThan(0);
    expect(aiTick.next.orgBudget).toBe(500_000 + expectedBonus);

    // 4. Club switch purges incomingSellOnClauses while keeping careerPeakSalary + saveManager sanitization
    const swapped = applyClubChangeReset("Team Vitality", {
      ...loanOptSale.next,
      contract: { ...loanOptSale.next.contract!, teamName: "NAVI", salary: 8_000 }
    });
    expect(swapped.incomingSellOnClauses).toEqual({});
    expect(swapped.careerPeakSalary).toBe(raised.next.careerPeakSalary);

    const parsedProto = JSON.parse('{"__proto__":{"buyerClub":"Evil","pct":50},"realin":{"buyerClub":"FaZe","pct":99}}') as Record<string, unknown>;
    saveToSlot(3, {
      ...swapped,
      careerPeakSalary: 9_999_999,
      biggestBuyoutPaid: -500,
      totalOrgPrizeMoney: 250_000,
      incomingSellOnClauses: { ...parsedProto, constructor: { buyerClub: "Bad", pct: 50 } } as PlayerState["incomingSellOnClauses"]
    });
    const loaded = loadFromSlot(3)!;
    expect(loaded.careerPeakSalary).toBe(5_000_000);
    expect(loaded.biggestBuyoutPaid).toBe(0);
    expect(loaded.totalOrgPrizeMoney).toBe(250_000);
    expect(Object.prototype.hasOwnProperty.call(loaded.incomingSellOnClauses ?? {}, "__proto__")).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(loaded.incomingSellOnClauses ?? {}, "constructor")).toBe(false);
    expect(loaded.incomingSellOnClauses?.["realin"]).toEqual({ buyerClub: "FaZe", pct: 50 });

    // 5. Extra QA regression guards (r73 Round 1 S2/S3/S4):
    // 5a. ESL One Katowice explicit/other years
    const c14 = createNewCareer({ name: "Kato14", originId: "SE", role: "AWPer", startYear: 2014, birthYear: 1995, difficulty: "normal" });
    const c16 = createNewCareer({ name: "Kato16", originId: "SE", role: "AWPer", startYear: 2016, birthYear: 1995, difficulty: "normal" });
    expect(recordGrandSlamEventResult({ ...c14, orgBudget: 100_000 }, "ESL One Katowice", "Fnatic", true).next.orgBudget).toBe(100_000 + Math.round(90_000 * computeEraSalaryMultiplier(2014)));
    expect(recordGrandSlamEventResult({ ...c16, orgBudget: 100_000 }, "ESL One Katowice", "Fnatic", true).next.orgBudget).toBe(100_000 + Math.round(90_000 * computeEraSalaryMultiplier(2016)));
    expect(recordGrandSlamEventResult({ ...c18, orgBudget: 100_000 }, "ESL One Katowice 2015", "Fnatic", true).next.orgBudget).toBe(100_000 + Math.round(250_000 * computeEraSalaryMultiplier(2018)));
    expect(recordGrandSlamEventResult({ ...c15, orgBudget: 100_000 }, "ESL One Katowice 2016", "Fnatic", true).next.orgBudget).toBe(100_000 + Math.round(90_000 * computeEraSalaryMultiplier(2015)));

    // 5b. Salary Dump does NOT add a phantom incomingSellOnClauses receivable
    const dumpGhostCheck = evaluateSalaryCapCrunchMonthly({
      ...c26,
      orgBudget: 49_950_000,
      netMercatoBalance: 0,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 5_000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 8, matchesInTeam: 10, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "dp1", name: "Pricey2", flag: "🇫🇷", role: "Entry", age: 22, affinity: 60, rating: 1.18 },
          { id: "dp2", name: "Mate2", flag: "🇫🇷", role: "Support", age: 22, affinity: 60, rating: 1.06 },
          { id: "dp3", name: "Mate3", flag: "🇫🇷", role: "Lurker", age: 22, affinity: 60, rating: 1.06 },
          { id: "dp4", name: "Mate4", flag: "🇫🇷", role: "AWPer", age: 22, affinity: 60, rating: 1.06 }
        ]
      },
      proMarket: {
        pricey2: { name: "Pricey2", teamName: "Team Vitality", role: "Entry", age: 22, rating: 1.18, potential: 1.24, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 24, salary: 120_000, buyout: 200_000, stars: 4 },
        mate2: { name: "Mate2", teamName: "Team Vitality", role: "Support", age: 22, rating: 1.06, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 24, salary: 30_000, buyout: 50_000, stars: 3 },
        mate3: { name: "Mate3", teamName: "Team Vitality", role: "Lurker", age: 22, rating: 1.06, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 24, salary: 30_000, buyout: 50_000, stars: 3 },
        mate4: { name: "Mate4", teamName: "Team Vitality", role: "AWPer", age: 22, rating: 1.06, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 24, salary: 30_000, buyout: 50_000, stars: 3 }
      }
    }, () => 0.1);
    expect(dumpGhostCheck.next.incomingSellOnClauses?.["pricey2"]).toBeUndefined();
    expect(dumpGhostCheck.next.orgBudget).toBe(50_000_000);
    expect(dumpGhostCheck.next.netMercatoBalance).toBe(50_000); // clamped to actual orgBudget delta

    // 5c. 3-team trade updates biggestBuyoutPaid & settles incomingSellOnClauses on bridge player
    const third3 = getEraTeams(2026).find((t) => t.name !== "Team Vitality" && t.name !== seller.name && t.tier === 1)!;
    const tr3Base: PlayerState = {
      ...baseSt,
      orgBudget: 3_000_000,
      incomingSellOnClauses: { bridgein: { buyerClub: third3.name, pct: 15 } },
      contract: {
        ...baseSt.contract!,
        teammates: [
          ...baseSt.contract!.teammates,
          { id: "g_4", name: "SendMe", flag: "🇫🇷", role: "Entry", age: 21, affinity: 60, rating: 1.1 }
        ]
      },
      proMarket: {
        wantstar: { name: "WantStar", teamName: seller.name, role: "AWPer", age: 22, rating: 1.22, potential: 1.3, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 24, salary: 12_000, buyout: 400_000, stars: 5 },
        bridgein: { name: "BridgeIn", teamName: third3.name, role: "Entry", age: 21, rating: 1.12, potential: 1.2, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 24, salary: 8_000, buyout: 200_000, stars: 3 },
        sendme: { name: "SendMe", teamName: "Team Vitality", role: "Entry", age: 21, rating: 1.1, potential: 1.18, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 5_000, buyout: 200_000, stars: 3 }
      }
    };
    const tr3Out = execute3TeamTrade(tr3Base, "WantStar", third3.name, ["g_4"], 450_000);
    expect(tr3Out.ok).toBe(true);
    expect(tr3Out.next.biggestBuyoutPaid).toBe(450_000);
    expect(tr3Out.next.incomingSellOnClauses?.["bridgein"]).toBeUndefined();
    expect(tr3Out.next.orgBudget).toBe(3_000_000 - 450_000 + 30_000); // 15% of 200k

    // 5d. In-memory NaN/Infinity guard on buildCareerEconomySummary
    const nanSafeSum = buildCareerEconomySummary({
      ...c26,
      careerPeakSalary: Number.NaN,
      biggestBuyoutPaid: Number.POSITIVE_INFINITY,
      totalOrgPrizeMoney: Number.NaN
    });
    expect(nanSafeSum.careerPeakSalary).toBe(0);
    expect(nanSafeSum.biggestBuyoutPaid).toBe(0);
    expect(nanSafeSum.totalOrgPrizeMoney).toBe(0);
  });

  it("Lots GK-GO (r74): Negotiable sell-on tiers (10/15/25%), 50M cap quiet settlement & formula-safe Mercato CSV export", () => {
    const c26 = createNewCareer({ name: "Tier26", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const seller = getEraTeams(2026).find((t) => t.name !== "Team Vitality")!;
    const mkSt = (budget = 2_000_000): PlayerState => ({
      ...c26,
      month: 2,
      captainRank: true,
      orgBudget: budget,
      worldState: initWorldState(2026, 2),
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 5_000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 8, matchesInTeam: 10, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "t_1", name: "Tm1", flag: "🇫🇷", role: "Support", age: 23, affinity: 65, rating: 1.06 },
          { id: "t_2", name: "Tm2", flag: "🇩🇰", role: "Lurker", age: 23, affinity: 65, rating: 1.06 },
          { id: "t_3", name: "Tm3", flag: "🇸🇪", role: "AWPer", age: 23, affinity: 65, rating: 1.06 }
        ]
      },
      proMarket: {
        tierkid: { name: "TierKid", teamName: seller.name, role: "Entry", age: 19, rating: 1.12, potential: 1.24, peakAge: 23, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 10_000, buyout: 200_000, stars: 3 }
      }
    });

    // 1. 10% tier rejects 150k (< 168k), 25% tier accepts 150k (== 150k) with +15% salary & stores pct: 25
    expect(executeBuyoutOr2TeamTrade(mkSt(), "TierKid", [], 150_000, "resale_clause", 10).ok).toBe(false);
    const b10 = executeBuyoutOr2TeamTrade(mkSt(), "TierKid", [], 170_000, "resale_clause", 10);
    expect(b10.ok).toBe(true);
    expect(b10.next.sellOnClauses?.["tierkid"]).toEqual({ club: seller.name, pct: 10 });
    expect(b10.next.proMarket?.["tierkid"]?.salary).toBe(10_700);

    const b25 = executeBuyoutOr2TeamTrade(mkSt(), "TierKid", [], 150_000, "resale_clause", 25);
    expect(b25.ok).toBe(true);
    expect(b25.next.sellOnClauses?.["tierkid"]).toEqual({ club: seller.name, pct: 25 });
    expect(b25.next.proMarket?.["tierkid"]?.salary).toBe(11_500);

    // 2. Resale deducts exact 25% (75k of 300k) and displays credited cap suffix at 50M
    const buyer = getEraTeams(2026).find((t) => t.name !== "Team Vitality" && t.name !== seller.name)!;
    const res25 = resolveLoanBuyOption({
      ...b25.next,
      orgBudget: 49_950_000,
      pendingLoanBuyOption: { playerName: "TierKid", fromTeam: "Team Vitality", toTeam: buyer.name, price: 300_000, originalRole: "Entry", originalRating: 1.12 }
    }, true);
    expect(res25.ok).toBe(true);
    expect(res25.next.orgBudget).toBe(50_000_000);
    expect(res25.msg).toMatch(/25%/);
    expect(res25.msg).toMatch(/50[\s\u202f\u00a0]000[\s\u202f\u00a0]\$/);
    expect(res25.msg).toMatch(/plafond 50M/);

    // 2b. Invalid sellOnPct values fall back safely to 15% & Cap Crunch displays REAL effective discount
    for (const badPct of [0, -5, 99, Number.NaN, 12]) {
      const fb = executeBuyoutOr2TeamTrade(mkSt(), "TierKid", [], 165_000, "resale_clause", badPct as 10 | 15 | 25);
      expect(fb.ok).toBe(true);
      expect(fb.next.sellOnClauses?.["tierkid"]?.pct).toBe(15);
    }
    const crunchTeam = getEraTeams(2026).find((t) => t.name !== "Team Vitality" && t.tier === 3) ?? seller;
    const crunchWorld = initWorldState(2026, 2);
    const realCrunchMate = crunchWorld.rosters[crunchTeam.name]![0]!;
    const crunchMarket: NonNullable<PlayerState["proMarket"]> = {
      tierkid: { name: "TierKid", teamName: crunchTeam.name, role: "Entry", age: 19, rating: 1.12, potential: 1.24, peakAge: 23, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 10_000, buyout: 200_000, stars: 3 },
      [realCrunchMate.name.toLowerCase()]: { name: realCrunchMate.name, teamName: crunchTeam.name, role: realCrunchMate.role, age: 24, rating: realCrunchMate.rating, potential: 1.15, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 250_000, buyout: 100_000, stars: 3 }
    };
    const crunchSt: PlayerState = { ...mkSt(), worldState: crunchWorld, proMarket: crunchMarket };
    const crunch25 = executeBuyoutOr2TeamTrade(crunchSt, "TierKid", [], 150_000, "resale_clause", 25);
    expect(crunch25.ok).toBe(true);
    expect(crunch25.msg).not.toMatch(/Cap Crunch -15%/);
    const crunch10 = executeBuyoutOr2TeamTrade(crunchSt, "TierKid", [], 150_000, "resale_clause", 10);
    expect(crunch10.ok).toBe(true);
    expect(crunch10.msg).toMatch(/Cap Crunch -11%/);

    // 2c. execute3TeamTrade partial credit at 50M cap includes % and plafond 50M
    const thirdC = getEraTeams(2026).find((t) => t.name !== "Team Vitality" && t.name !== seller.name && t.tier === 1)!;
    const neededRole3 = computeTeamMercatoNeeds(mkSt(), seller.name).neededRoles[0] ?? "Entry";
    const tr3CapSt: PlayerState = {
      ...mkSt(49_990_000),
      incomingSellOnClauses: { brgcap: { buyerClub: thirdC.name, pct: 15 } },
      contract: {
        ...mkSt().contract!,
        teammates: [...mkSt().contract!.teammates, { id: "t_4", name: "Send4", flag: "🇫🇷", role: "Entry", age: 21, affinity: 60, rating: 1.1 }]
      },
      proMarket: {
        wantc: { name: "WantC", teamName: seller.name, role: "AWPer", age: 22, rating: 1.22, potential: 1.3, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 24, salary: 12_000, buyout: 400_000, stars: 5 },
        brgcap: { name: "BrgCap", teamName: thirdC.name, role: neededRole3, age: 21, rating: 1.12, potential: 1.2, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 24, salary: 8_000, buyout: 200_000, stars: 3 },
        send4: { name: "Send4", teamName: "Team Vitality", role: "Entry", age: 21, rating: 1.24, potential: 1.3, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 24, salary: 12_000, buyout: 450_000, stars: 5 }
      }
    };
    const tr3CapRes = execute3TeamTrade(tr3CapSt, "WantC", thirdC.name, ["t_4"], 0);
    expect(tr3CapRes.ok).toBe(true);
    expect(tr3CapRes.next.orgBudget).toBe(50_000_000);
    expect(tr3CapRes.msg).toMatch(/15%/);
    expect(tr3CapRes.msg).toMatch(/plafond 50M/);

    // 3. tickAutonomousAiMercato at exact 50M cap consumes clause quietly with ZERO (+0 $) spam
    const otherIdx = getEraTeams(2026).filter((t) => t.name !== "Team Vitality");
    const clubA = otherIdx[0]!;
    const clubB = otherIdx[1]!;
    const aiCapped = tickAutonomousAiMercato({
      ...mkSt(50_000_000),
      month: 5,
      incomingSellOnClauses: { sellc: { buyerClub: clubA.name, pct: 15 } },
      proMarket: {
        sellc: { name: "SellC", teamName: clubA.name, role: "Entry", age: 20, rating: 1.15, potential: 1.26, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 6_000, buyout: 400_000, stars: 4 },
        otherc: { name: "OtherC", teamName: clubB.name, role: "Support", age: 24, rating: 1.06, potential: 1.1, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 18, salary: 5_000, buyout: 100_000, stars: 3 }
      }
    }, () => 0);
    expect(aiCapped.next.incomingSellOnClauses?.["sellc"]).toBeUndefined();
    expect(aiCapped.news.some((n) => n.includes("+0"))).toBe(false);
    expect((aiCapped.next.socialFeed ?? []).some((p) => p.text.includes("+0"))).toBe(false);
    expect((aiCapped.next.mercatoHistory ?? []).some((m) => m.summary.includes("+0"))).toBe(false);

    // 4. buildMercatoCsv escapes quotes, normalizes CR/LF BEFORE prefixing formulas & handles NaN/Infinity
    const csv = buildMercatoCsv([
      { id: "m1", year: 2026, month: 2, mode: "buyout", summary: '=CMD|"a"\nline2', cashDelta: -250000 },
      { id: "m2", year: 2026, month: 3, mode: "sell", summary: "@SUM(A1)", cashDelta: 120000 },
      { id: "m3", year: 2026, month: 4, mode: "sell", summary: " =CMD|' /C calc'!A0", cashDelta: Number.NaN },
      { id: "m4", year: 2026, month: 5, mode: "sell", summary: "\n=SUM(B1)", cashDelta: Number.POSITIVE_INFINITY },
      { id: "m5", year: 2026, month: 6, mode: "sell", summary: "\r=SUM(C1)", cashDelta: 0 },
      { id: "m6", year: 2026, month: 7, mode: "sell", summary: "+1-2\t=X", cashDelta: 0 }
    ]);
    const lines = csv.split("\n");
    expect(lines[0]).toBe("date,mode,cashDelta,summary");
    expect(lines[1]).toBe('"2026-03","buyout",-250000,"\'=CMD|""a"" line2"');
    expect(lines[2]).toBe('"2026-04","sell",120000,"\'@SUM(A1)"');
    expect(lines[3]).toBe('"2026-05","sell",0,"\' =CMD|\' /C calc\'!A0"');
    expect(lines[4]).toBe('"2026-06","sell",0,"\' =SUM(B1)"');
    expect(lines[5]).toBe('"2026-07","sell",0,"\' =SUM(C1)"');
    expect(lines[6]).toBe('"2026-08","sell",0,"\'+1-2\t=X"');
  });

  it("Lots GP-GT (r75): Unified Agent Mercato perks (0/5/10/15%), negotiable loan sale sell-on tiers (10/15/25%) & Deadline Day daysLeft", () => {
    const c26 = createNewCareer({ name: "Agent26", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    // 1. Reuse existing hireAgent (tier 0 -> 1 -> 3) with Mercato raise bonus & extension commission
    const t1 = hireAgent({ ...c26, elo: 2400, money: 50_000 }, 1);
    expect(t1.ok).toBe(true);
    expect(t1.next.agentTier).toBe(1);
    const t3 = hireAgent({ ...t1.next, elo: 2400, money: 50_000 }, 3);
    expect(t3.ok).toBe(true);
    expect(t3.next.agentTier).toBe(3);

    const contSt: PlayerState = {
      ...t3.next,
      matchesPlayed: 10,
      ratingSum: 13,
      orgBudget: 2_000_000,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 10_000, yearsTotal: 2,
        monthsLeft: 10, monthsPlayed: 8, matchesInTeam: 10, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: []
      }
    };
    const raised = renegotiatePlayerContract(contSt, "raise");
    expect(raised.ok).toBe(true);
    expect(raised.next.contract!.salary).toBe(Math.round(10_000 * 1.15 * 1.15)); // +15% raise * +15% Tier 1 Agency
    const beforeExtMoney = raised.next.money;
    const ext = renegotiatePlayerContract(raised.next, "extend");
    expect(ext.ok).toBe(true);
    const grossBonus = Math.round(15_000 * computeEraSalaryMultiplier(2026));
    const expectedNet = grossBonus - Math.round(grossBonus * 0.15);
    expect(ext.next.money).toBeCloseTo(beforeExtMoney + expectedNet, 2);

    // 2. Tier 3 agency shields against Trade Block roll when player is genuinely overpaid (0.85 R)
    const tbBase: PlayerState = {
      ...contSt,
      agentTier: 3,
      matchesPlayed: 10,
      ratingSum: 8.5,
      contract: { ...contSt.contract!, salary: 250_000 },
      proMarket: { agent26: { name: "Agent26", teamName: "Team Vitality", role: "IGL", age: 21, rating: 0.85, potential: 1.0, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 10, salary: 250_000, buyout: 500_000, stars: 3 } }
    };
    expect(evaluateSalaryCapCrunchMonthly(tbBase, () => 0.3).next.onTradeBlock).toBeFalsy();
    expect(evaluateSalaryCapCrunchMonthly({ ...tbBase, agentTier: 0 }, () => 0.3).next.onTradeBlock).toBe(true);

    // 3. Loan buy option outgoing sell-on tier trade-offs (10% full, 15% -5%, 25% -12%)
    const optSt: PlayerState = {
      ...contSt,
      captainRank: true,
      worldState: initWorldState(2026, 2),
      pendingLoanBuyOption: { playerName: "OutKid", fromTeam: "Team Vitality", toTeam: "MOUZ", price: 200_000, originalRole: "Entry", originalRating: 1.1 }
    };
    const s10 = resolveLoanBuyOption(optSt, true, 10);
    expect(s10.next.orgBudget).toBe(2_200_000);
    expect(s10.next.incomingSellOnClauses?.["outkid"]).toEqual({ buyerClub: "MOUZ", pct: 10 });
    const s15 = resolveLoanBuyOption(optSt, true, 15);
    expect(s15.next.orgBudget).toBe(2_000_000 + Math.round(200_000 * 0.95));
    expect(s15.next.incomingSellOnClauses?.["outkid"]).toEqual({ buyerClub: "MOUZ", pct: 15 });
    const s25 = resolveLoanBuyOption(optSt, true, 25);
    expect(s25.next.orgBudget).toBe(2_000_000 + Math.round(200_000 * 0.88));
    expect(s25.next.incomingSellOnClauses?.["outkid"]).toEqual({ buyerClub: "MOUZ", pct: 25 });

    // 4. Invalid sellOnPct rejected strictly on resolveLoanBuyOption (zero silent -5% discount)
    for (const bad of [0, -5, 99, Number.NaN, 12]) {
      expect(resolveLoanBuyOption(optSt, true, bad as 10 | 15 | 25).ok).toBe(false);
    }

    // 5. Raise capped strictly at 35% of salaryCap even with Tier 3 agency (deterministic: start at 32% of cap)
    const baseCapVal = computeTeamValuationSummary({ ...contSt, lastRenegotiationKey: undefined });
    const startAt32 = Math.round(baseCapVal.salaryCap * 0.32);
    const capEdgeSt: PlayerState = {
      ...contSt,
      lastRenegotiationKey: undefined,
      contract: { ...contSt.contract!, salary: startAt32 }
    };
    const capMax35 = Math.round(computeTeamValuationSummary(capEdgeSt).salaryCap * 0.35);
    const cappedRaise = renegotiatePlayerContract(capEdgeSt, "raise");
    expect(cappedRaise.ok).toBe(true);
    expect(cappedRaise.next.contract!.salary).toBe(capMax35);

    // 6. Trade Block shield NOT applied when player is NOT overpaid (Salary Dump unaffected by Tier 3 agent)
    const dumpT3: PlayerState = {
      ...contSt,
      agentTier: 3,
      matchesPlayed: 10,
      ratingSum: 13.5,
      contract: {
        ...contSt.contract!,
        salary: 5_000,
        teammates: [
          { id: "dm1", name: "PriceyT3", flag: "🇫🇷", role: "Entry", age: 22, affinity: 60, rating: 1.18 },
          { id: "dm2", name: "M2", flag: "🇫🇷", role: "Support", age: 22, affinity: 60, rating: 1.06 }
        ]
      },
      proMarket: {
        priceyt3: { name: "PriceyT3", teamName: "Team Vitality", role: "Entry", age: 22, rating: 1.18, potential: 1.24, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 24, salary: 250_000, buyout: 200_000, stars: 4 }
      }
    };
    expect(evaluateSalaryCapCrunchMonthly(dumpT3, () => 0.35).log).toMatch(/SALARY DUMP/i);

    // 7. Exact calendar daysLeft (Feb 28 non-leap = 1, Feb 1 leap = 29, NaN safe = 28) & saveManager numeric agentTier (0..3)
    const ddFeb28 = getDeadlineDayStatus({ ...c26, year: 2025, month: 1, day: 28 });
    expect(ddFeb28.active).toBe(true);
    expect(ddFeb28.daysLeft).toBe(1);
    const ddLeap = getDeadlineDayStatus({ ...c26, year: 2024, month: 1, day: 1 });
    expect(ddLeap.active).toBe(true);
    expect(ddLeap.daysLeft).toBe(29);
    const ddNan = getDeadlineDayStatus({ ...c26, year: 2025, month: 1, day: Number.NaN });
    expect(ddNan.daysLeft).toBe(28);
    expect(Number.isFinite(ddNan.daysLeft)).toBe(true);

    saveToSlot(3, { ...t3.next, agentTier: 99 as unknown as PlayerState["agentTier"] });
    expect(loadFromSlot(3)?.agentTier).toBe(0);
    saveToSlot(3, t3.next);
    expect(loadFromSlot(3)?.agentTier).toBe(3);
  });

  it("Lots GU-GY (r76): Deadline Day bidding war, annual agent goal (-3% cut), sellOnEarnedTotal & deadlineDealsCount", () => {
    const c25 = createNewCareer({ name: "War25", originId: "FR", role: "IGL", startYear: 2025, birthYear: 2004, difficulty: "normal" });
    const seller = getEraTeams(2025).find((t) => t.name !== "Team Vitality")!;
    const baseSt: PlayerState = {
      ...c25,
      year: 2025,
      month: 1, // Feb 2025 = DEADLINE DAY active
      day: 25,
      captainRank: true,
      agentTier: 3,
      elo: 3200,
      matchesPlayed: 10,
      ratingSum: 12.5,
      orgBudget: 3_000_000,
      worldState: initWorldState(2025, 1),
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 10_000, yearsTotal: 2,
        monthsLeft: 10, monthsPlayed: 8, matchesInTeam: 10, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "w_1", name: "Wm1", flag: "🇫🇷", role: "Support", age: 23, affinity: 65, rating: 1.06 },
          { id: "w_2", name: "Wm2", flag: "🇩🇰", role: "Lurker", age: 23, affinity: 65, rating: 1.06 },
          { id: "w_3", name: "Wm3", flag: "🇸🇪", role: "AWPer", age: 23, affinity: 65, rating: 1.06 }
        ]
      },
      proMarket: {
        starwar: { name: "StarWar", teamName: seller.name, role: "Entry", age: 20, rating: 1.2, potential: 1.3, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 18, salary: 10_000, buyout: 250_000, stars: 5 }
      }
    };

    // 1. Trigger bidding war during DEADLINE DAY on 1.20 R star -> walk_away (0 rep farm!) & match + rngStep increment
    const warTriggered = executeBuyoutOr2TeamTrade(baseSt, "StarWar", [], 250_000, "full", 15, { customRng: () => 0.1 });
    expect(warTriggered.ok).toBe(true);
    expect(warTriggered.next.pendingBiddingWar).toBeTruthy();
    expect(warTriggered.next.rngStep).toBe((baseSt.rngStep ?? 0) + 1);
    expect(warTriggered.next.orgBudget).toBe(3_000_000); // untouched until resolved

    const walked = resolveBiddingWar(warTriggered.next, "walk_away");
    expect(walked.ok).toBe(true);
    expect(walked.next.pendingBiddingWar).toBeNull();
    expect(walked.next.stats.rep).toBe(baseSt.stats.rep); // zero infinite rep farm!
    expect(walked.next.orgBudget).toBe(3_000_000);

    // 1b. 2-team trade bidding war subtracts tradeValue (never double-bills departed player)
    const twoTeamWar = executeBuyoutOr2TeamTrade(
      {
        ...baseSt,
        proMarket: {
          ...baseSt.proMarket,
          starwar: { ...baseSt.proMarket!["starwar"]!, buyout: 500_000 },
          wm3: { name: "Wm3", teamName: "Team Vitality", role: "AWPer", age: 23, rating: 1.18, potential: 1.24, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 20, salary: 10_000, buyout: 400_000, stars: 4 }
        }
      },
      "StarWar",
      ["w_3"],
      60_000,
      "full",
      15,
      { customRng: () => 0.1 }
    );
    expect(twoTeamWar.ok).toBe(true);
    expect(twoTeamWar.next.pendingBiddingWar!.matchCash).toBeLessThan(200_000);

    // 1c. Club change purges pendingBiddingWar
    expect(applyClubChangeReset("Team Vitality", { ...warTriggered.next, contract: { ...warTriggered.next.contract!, teamName: "NAVI" } }).pendingBiddingWar).toBeNull();

    const matched = resolveBiddingWar(warTriggered.next, "match");
    expect(matched.ok).toBe(true);
    expect(matched.next.pendingBiddingWar).toBeNull();
    expect(matched.next.deadlineDealsCount).toBe(1);
    expect(matched.next.orgBudget).toBeLessThan(3_000_000 - 250_000);

    // 2. Overpay path hits trust (-5) and clears bidding war
    const overpaid = resolveBiddingWar(warTriggered.next, "overpay");
    expect(overpaid.ok).toBe(true);
    expect(overpaid.next.contract!.trust).toBe(70);
    expect(overpaid.next.pendingBiddingWar).toBeNull();

    // 2b. Dedicated deterministic overpay cap test at 50M ceiling (48M * 1.12 = 53.76M -> clamped to 50M)
    const capWar = resolveBiddingWar(
      {
        ...baseSt,
        orgBudget: 50_000_000,
        pendingBiddingWar: {
          rivalTeam: "MOUZ",
          targetName: "StarWar",
          baseCash: 45_000_000,
          matchCash: 48_000_000,
          dealType: "full",
          sellOnPct: 15,
          sellIds: ["w_3"],
          boostPct: 8
        }
      },
      "overpay"
    );
    expect(capWar.ok).toBe(true);
    expect(capWar.next.orgBudget).toBe(0);
    expect(capWar.next.biggestBuyoutPaid).toBe(50_000_000);
    expect(capWar.next.contract!.trust).toBe(70);
    expect(capWar.next.pendingBiddingWar).toBeNull();

    // 3. Annual agent goal codes (0/1/2/3), ended/ban guard & -3% commission discount on extend (15% -> 12%)
    expect(getAgentAnnualGoal({ ...baseSt, agentTier: 0 }).code).toBe("none");
    expect(getAgentAnnualGoal({ ...baseSt, agentTier: 1 }).code).toBe("t1");
    expect(getAgentAnnualGoal({ ...baseSt, agentTier: 2 }).code).toBe("t2");
    const goalBefore = getAgentAnnualGoal(baseSt);
    expect(goalBefore.code).toBe("t3");
    expect(goalBefore.met).toBe(true);
    expect(claimAgentAnnualGoal({ ...baseSt, ended: true }).ok).toBe(false);
    expect(claimAgentAnnualGoal({ ...baseSt, banType: "VAC BAN" }).ok).toBe(false);
    const claimed = claimAgentAnnualGoal(baseSt);
    expect(claimed.ok).toBe(true);
    expect(claimed.next.agentGoalClaimedYear).toBe(2025);
    expect(claimAgentAnnualGoal(claimed.next).ok).toBe(false); // 1x/year
    const ext = renegotiatePlayerContract(claimed.next, "extend");
    expect(ext.ok).toBe(true);
    expect(ext.msg).toMatch(/12%/);

    // 4. REAL sellOnEarnedTotal credit from execute3TeamTrade + saveManager fuzzing (sellIds len, baseCash <= matchCash)
    const thirdR = getEraTeams(2025).find((t) => t.name !== "Team Vitality" && t.name !== seller.name && t.tier === 1)!;
    const neededR = computeTeamMercatoNeeds(baseSt, seller.name).neededRoles[0] ?? "Entry";
    const realSo3 = execute3TeamTrade(
      {
        ...baseSt,
        orgBudget: 3_000_000,
        incomingSellOnClauses: { brg76: { buyerClub: thirdR.name, pct: 15 } },
        proMarket: {
          want76: { name: "Want76", teamName: seller.name, role: "AWPer", age: 22, rating: 1.22, potential: 1.3, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 24, salary: 12_000, buyout: 400_000, stars: 5 },
          brg76: { name: "Brg76", teamName: thirdR.name, role: neededR, age: 21, rating: 1.12, potential: 1.2, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 24, salary: 8_000, buyout: 200_000, stars: 3 },
          wm3: { name: "Wm3", teamName: "Team Vitality", role: "AWPer", age: 21, rating: 1.24, potential: 1.3, peakAge: 24, declineAge: 30, formTrend: "rising", contractMonthsLeft: 24, salary: 12_000, buyout: 450_000, stars: 5 }
        }
      },
      "Want76",
      thirdR.name,
      ["w_3"],
      0
    );
    expect(realSo3.ok).toBe(true);
    expect(realSo3.next.sellOnEarnedTotal).toBe(30_000);
    expect(realSo3.next.deadlineDealsCount).toBe(1);
    const sum = buildCareerEconomySummary({ ...realSo3.next, totalOrgPrizeMoney: 250_000 });
    expect(sum.sellOnEarnedTotal).toBe(30_000);
    expect(sum.deadlineDealsCount).toBe(1);
    expect(sum.totalOrgPrizeMoney).toBe(250_000);

    saveToSlot(3, {
      ...warTriggered.next,
      sellOnEarnedTotal: -10,
      deadlineDealsCount: 999,
      pendingBiddingWar: {
        ...warTriggered.next.pendingBiddingWar!,
        baseCash: 999_999_999,
        matchCash: 300_000,
        sellIds: ["x".repeat(100), "ok_id", "third_drop"]
      }
    });
    const loaded = loadFromSlot(3)!;
    expect(loaded.sellOnEarnedTotal).toBe(0);
    expect(loaded.deadlineDealsCount).toBe(500);
    expect(loaded.pendingBiddingWar?.baseCash).toBe(300_000);
    expect(loaded.pendingBiddingWar?.sellIds).toHaveLength(2);
    expect(loaded.pendingBiddingWar?.sellIds[0]).toHaveLength(48);
  });

  it("Lots GZ-HD (r77): Pre-match press stance outcomes, Captain monthly roster goal & Career JSON export", () => {
    const base = createNewCareer({ name: "PressCap", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const st: PlayerState = {
      ...base,
      year: 2026,
      month: 3,
      day: 10,
      runSeed: "SEED-R77",
      elo: 3150,
      captainRank: true,
      matchesPlayed: 10,
      ratingSum: 12.0,
      orgBudget: 1_000_000,
      careerPeakSalary: 14_000,
      biggestBuyoutPaid: 420_000,
      totalOrgPrizeMoney: 250_000,
      sellOnEarnedTotal: 45_000,
      deadlineDealsCount: 2,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 10_000, yearsTotal: 2,
        monthsLeft: 18, monthsPlayed: 6, matchesInTeam: 10, trust: 70, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "g_1", name: "Gm1", flag: "🇫🇷", role: "Support", age: 24, affinity: 80, rating: 1.1 },
          { id: "g_2", name: "Gm2", flag: "🇩🇰", role: "Entry", age: 23, affinity: 80, rating: 1.12 },
          { id: "g_3", name: "Gm3", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 80, rating: 1.12 },
          { id: "g_4", name: "Gm4", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 80, rating: 1.15 }
        ]
      }
    };

    // 1. Pre-match press stance outcomes (win & loss + 6-language post)
    const pResp = buildPreMatchPressOutcome(st, "respectful", "NAVI", true, "Mirage", "13-9", "ru");
    expect(pResp.repDelta).toBe(1);
    expect(pResp.mentalDelta).toBe(2);
    expect(pResp.attitudeDelta).toBe(2);
    expect(pResp.fanDelta).toBe(150);
    expect(pResp.post.text).toMatch(/NAVI/);
    expect(pResp.post.text).toMatch(/[А-Яа-яЁё]/);
    expect(buildPreMatchPressOutcome(st, "respectful", "NAVI", true, "Mirage", "13-9", "es").post.text).toMatch(/Rueda respetuosa/);
    expect(buildPreMatchPressOutcome(st, "confident", "MOUZ", true, "Mirage", "13-9", "pt").post.text).toMatch(/prometeu a vitória/);
    expect(buildPreMatchPressOutcome(st, "trashtalk", "NAVI", false, "Mirage", "8-13", "de").post.text).toMatch(/EIGENTOR/);
    const pConfLoss = buildPreMatchPressOutcome(st, "confident", "MOUZ", false, "Inferno", "9-13", "en");
    expect(pConfLoss.repDelta).toBe(-1);
    expect(pConfLoss.fanDelta).toBe(0);
    const pTrashWin = buildPreMatchPressOutcome(st, "trashtalk", "FaZe Clan", true, "Nuke", "13-11", "fr");
    expect(pTrashWin.repDelta).toBe(8);
    expect(pTrashWin.fanDelta).toBe(900);
    expect(pTrashWin.attitudeDelta).toBe(-4);
    const pTrashLoss = buildPreMatchPressOutcome(st, "trashtalk", "FaZe Clan", false, "Nuke", "6-13", "fr");
    expect(pTrashLoss.repDelta).toBe(-4);
    expect(pTrashLoss.mentalDelta).toBe(-6);
    expect(pTrashLoss.fanDelta).toBe(-150);

    // 2. Captain monthly roster goal: guards, 1x/month lock, anti-farm +1 match check, 50M cap toast, club reset & fuzz
    expect(activateCaptainRosterGoal({ ...st, ended: true }, "matches").ok).toBe(false);
    expect(activateCaptainRosterGoal({ ...st, banType: "VAC BAN" }, "matches").ok).toBe(false);
    expect(activateCaptainRosterGoal({ ...st, captainRank: false }, "matches").ok).toBe(false);
    expect(activateCaptainRosterGoal({ ...st, contract: { ...st.contract!, benched: true } }, "matches").ok).toBe(false);

    const act = activateCaptainRosterGoal(st, "matches");
    expect(act.ok).toBe(true);
    expect(activateCaptainRosterGoal(act.next, "rating").ok).toBe(false); // 1x/month anti-repick
    expect(claimCaptainRosterGoal(act.next).ok).toBe(false); // 0/3

    const after3 = { ...act.next, matchesPlayed: 13 };
    const prog = getCaptainRosterGoalProgress(after3);
    expect(prog.active).toBe(true);
    expect(prog.current).toBe(3);
    expect(prog.met).toBe(true);

    const claimed = claimCaptainRosterGoal(after3);
    expect(claimed.ok).toBe(true);
    expect(claimed.next.contract!.trust).toBe(76);
    expect(claimed.next.orgBudget).toBe(1_000_000 + prog.bonusBudget);
    expect(claimCaptainRosterGoal(claimed.next).ok).toBe(false); // 1x claim

    // Rating & Chem goals require >= 1 match played since activation (no day-1 free farm)
    const actR = activateCaptainRosterGoal({ ...st, month: 4 }, "rating");
    expect(actR.ok).toBe(true);
    expect(getCaptainRosterGoalProgress(actR.next).matchesOk).toBe(false);
    expect(claimCaptainRosterGoal(actR.next).ok).toBe(false);
    const actRAfter1 = { ...actR.next, matchesPlayed: 11, ratingSum: 13.2 };
    expect(getCaptainRosterGoalProgress(actRAfter1).met).toBe(true);
    expect(claimCaptainRosterGoal(actRAfter1).ok).toBe(true);

    const actC = activateCaptainRosterGoal({ ...st, month: 5 }, "chem");
    expect(actC.ok).toBe(true);
    expect(claimCaptainRosterGoal(actC.next).ok).toBe(false);
    const capHit = claimCaptainRosterGoal({ ...actC.next, orgBudget: 49_990_000, matchesPlayed: 11 });
    expect(capHit.ok).toBe(true);
    expect(capHit.next.orgBudget).toBe(50_000_000);
    expect(capHit.msg).toMatch(/10[\s\u202f\u00a0]000/);

    const capFull = claimCaptainRosterGoal({ ...actC.next, orgBudget: 50_000_000, matchesPlayed: 11 });
    expect(capFull.ok).toBe(true);
    expect(capFull.msg).toMatch(/plafond 50M/);

    // Club change resets captainRosterGoal
    expect(applyClubChangeReset("Team Vitality", { ...act.next, contract: { ...act.next.contract!, teamName: "NAVI" } }).captainRosterGoal).toBeNull();

    // saveManager strict sanitization fuzz
    saveToSlot(2, {
      ...act.next,
      matchesPlayed: 10,
      captainRosterGoal: { kind: "chem", target: 50, baselineMatches: 99_999, monthKey: "2026-04", claimed: false }
    });
    const loadedGoal = loadFromSlot(2)!.captainRosterGoal;
    expect(loadedGoal?.target).toBe(75);
    expect(loadedGoal?.baselineMatches).toBe(10);
    saveToSlot(2, {
      ...act.next,
      captainRosterGoal: { kind: "matches", target: 1, monthKey: "2026-04", claimed: false }
    });
    expect(loadFromSlot(2)!.captainRosterGoal).toBeNull(); // missing baselineMatches rejected
    saveToSlot(2, {
      ...act.next,
      captainRosterGoal: { kind: "chem", target: 75, monthKey: "2026-13", claimed: false }
    });
    expect(loadFromSlot(2)!.captainRosterGoal).toBeNull(); // invalid monthKey rejected
    saveToSlot(2, {
      ...act.next,
      captainRosterGoal: { kind: "chem", target: 75, monthKey: "2026-00", claimed: false }
    });
    expect(loadFromSlot(2)!.captainRosterGoal).toBeNull(); // month 00 rejected
    saveToSlot(2, {
      ...act.next,
      captainRosterGoal: { kind: "invalid" as "chem", target: 75, monthKey: "2026-04", claimed: false }
    });
    expect(loadFromSlot(2)!.captainRosterGoal).toBeNull();

    // 3. Career JSON export validity & fields
    const rawJson = buildCareerJsonExport(st);
    const parsed = JSON.parse(rawJson);
    expect(parsed.schema).toBe("cs2-life-sim-career-export-v1");
    expect(parsed.runSeed).toBe("SEED-R77");
    expect(parsed.identity.name).toBe("PressCap");
    expect(parsed.identity.team).toBe("Team Vitality");
    expect(parsed.economy.careerPeakSalary).toBe(14_000);
    expect(parsed.economy.biggestBuyoutPaid).toBe(420_000);
    expect(parsed.economy.totalOrgPrizeMoney).toBe(250_000);
    expect(parsed.economy.sellOnEarnedTotal).toBe(45_000);
    expect(parsed.economy.deadlineDealsCount).toBe(2);
  });

  it("Lots HE-HI (r78): Captain leadership streak (+10% Leader Exemplaire), strict parseCareerJsonExport & saveManager edge fuzz", () => {
    const base = createNewCareer({ name: "LeadCap", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const st: PlayerState = {
      ...base,
      year: 2026,
      month: 3,
      day: 10,
      runSeed: "SEED-R78",
      elo: 3200,
      captainRank: true,
      captainGoalsCompleted: 2,
      matchesPlayed: 10,
      ratingSum: 12.2,
      orgBudget: 1_000_000,
      careerPeakSalary: 16_000,
      biggestBuyoutPaid: 500_000,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 10_000, yearsTotal: 2,
        monthsLeft: 18, monthsPlayed: 6, matchesInTeam: 10, trust: 70, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: [
          { id: "h_1", name: "Hm1", flag: "🇫🇷", role: "Support", age: 24, affinity: 80, rating: 1.1 },
          { id: "h_2", name: "Hm2", flag: "🇩🇰", role: "Entry", age: 23, affinity: 80, rating: 1.12 },
          { id: "h_3", name: "Hm3", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 80, rating: 1.12 },
          { id: "h_4", name: "Hm4", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 80, rating: 1.15 }
        ]
      }
    };

    // 1. Unlock Exemplary Leader badge at 3rd completed captain goal (+10% org bonus on subsequent goals)
    const beforeBonus = getCaptainRosterGoalProgress(st).bonusBudget;
    const g3 = activateCaptainRosterGoal(st, "rating");
    expect(g3.ok).toBe(true);
    const c3 = claimCaptainRosterGoal({ ...g3.next, matchesPlayed: 11, ratingSum: 13.4 });
    expect(c3.ok).toBe(true);
    expect(c3.next.captainGoalsCompleted).toBe(3);
    expect(c3.msg).toMatch(/Leader Exemplaire/);
    const afterProg = getCaptainRosterGoalProgress(c3.next);
    expect(afterProg.isExemplaryLeader).toBe(true);
    expect(afterProg.bonusBudget).toBeGreaterThan(beforeBonus);

    // Persists across club switch (career leadership stat) & reflected in economy summary / JSON export
    const switched = applyClubChangeReset("Team Vitality", { ...c3.next, contract: { ...c3.next.contract!, teamName: "NAVI" } });
    expect(switched.captainGoalsCompleted).toBe(3);
    expect(buildCareerEconomySummary(switched).isExemplaryLeader).toBe(true);

    // 2. Round-trip buildCareerJsonExport -> parseCareerJsonExport + backward-compat r77 & security fuzz
    const exported = buildCareerJsonExport(c3.next);
    const okParsed = parseCareerJsonExport(exported);
    expect(okParsed.ok).toBe(true);
    if (okParsed.ok) {
      expect(okParsed.data.name).toBe("LeadCap");
      expect(okParsed.data.elo).toBe(3200);
      expect(okParsed.data.careerPeakSalary).toBe(16_000);
      expect(okParsed.data.biggestBuyoutPaid).toBe(500_000);
      expect(okParsed.data.captainGoalsCompleted).toBe(3);
    }

    // r77 payload without captainGoalsCompleted remains valid (defaults to 0)
    const legacyPayload = JSON.parse(exported);
    delete legacyPayload.economy.captainGoalsCompleted;
    const okLegacy = parseCareerJsonExport(JSON.stringify(legacyPayload));
    expect(okLegacy.ok).toBe(true);
    if (okLegacy.ok) expect(okLegacy.data.captainGoalsCompleted).toBe(0);

    // Invalid / oversized / malicious payloads
    expect(parseCareerJsonExport("").ok).toBe(false);
    expect(parseCareerJsonExport("{bad json").ok).toBe(false);
    expect(parseCareerJsonExport(JSON.stringify({ schema: "wrong" })).ok).toBe(false);
    expect(parseCareerJsonExport(JSON.stringify({ schema: "cs2-life-sim-career-export-v1", identity: {} })).ok).toBe(false);
    expect(parseCareerJsonExport(JSON.stringify({ schema: "cs2-life-sim-career-export-v1", identity: {}, career: {}, economy: {} })).ok).toBe(false);
    expect(parseCareerJsonExport(" ".repeat(70_000)).ok).toBe(false);
    const protoRaw = '{"schema":"cs2-life-sim-career-export-v1","__proto__":{"polluted":1},"identity":{"name":"Bob\\n\\u0000\\u0085\\u200B\\u202EEvil","team":"MOUZ","year":2026},"career":{"elo":999999,"rating":9.5,"majorsWon":-2},"economy":{"careerPeakSalary":-50,"biggestBuyoutPaid":999999999,"netMercatoBalance":0}}';
    const protoRes = parseCareerJsonExport(protoRaw);
    expect(protoRes.ok).toBe(true);
    if (protoRes.ok) {
      expect(protoRes.data.name).toBe("BobEvil");
      expect(protoRes.data.elo).toBe(10_000);
      expect(protoRes.data.rating).toBe(5);
      expect(protoRes.data.majorsWon).toBe(0);
      expect(protoRes.data.careerPeakSalary).toBe(0);
      expect(protoRes.data.biggestBuyoutPaid).toBe(50_000_000);
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    }

    // 2b. Math.floor parity (2.6 must NOT unlock Exemplary Leader prematurely) & markdown report parity
    expect(getCaptainRosterGoalProgress({ ...st, captainGoalsCompleted: 2.6 }).isExemplaryLeader).toBe(false);
    expect(buildCareerEconomySummary({ ...st, captainGoalsCompleted: 2.6 }).captainGoalsCompleted).toBe(2);
    expect(buildCareerMarkdownReport(c3.next)).toMatch(/Objectifs Capitaine.*3.*Leader Exemplaire/);

    // 2c. isPressSocialPost strict classification (no mercato / AC / GOAT false positives)
    const samplePost = (id: string, handle: string, role: SocialPost["role"], category: SocialPost["category"]) => ({
      id, author: "Test", handle, role, verified: true, category, date: "10/04/2026", text: "x", likes: 1, retweets: 1
    });
    expect(isPressSocialPost(samplePost("press-2026-3-1-trashtalk", "@HLTVPress", "journalist", "results"))).toBe(true);
    expect(isPressSocialPost(samplePost("nem-match-2026-3-1-100", "@HLTVorg", "journalist", "drama"))).toBe(true);
    expect(isPressSocialPost(samplePost("pod-2026-04-1", "@HLTVconfirmed", "journalist", "drama"))).toBe(true);
    expect(isPressSocialPost(samplePost("merc-1", "@HLTVorg", "journalist", "mercato"))).toBe(false);
    expect(isPressSocialPost(samplePost("goat-1", "@CSPulseData", "analyst", "goat"))).toBe(false);
    expect(isPressSocialPost(samplePost("ac-1", "@DemoWatchAC", "journalist", "drama"))).toBe(false);

    // 3. Explicit r77 Round 2 saveManager edge fuzz (direct normalizeLegacySave for NaN, -1, upper bounds & cap)
    const migratedNan = normalizeLegacySave({
      ...st,
      matchesPlayed: 999_999,
      captainGoalsCompleted: 999,
      captainRosterGoal: { kind: "matches", target: 99, baselineMatches: Number.NaN, monthKey: "2026-04", claimed: false }
    });
    expect(migratedNan.matchesPlayed).toBe(50_000);
    expect(migratedNan.captainGoalsCompleted).toBe(500);
    expect(migratedNan.captainRosterGoal).toBeNull();
    saveToSlot(2, {
      ...st,
      captainRosterGoal: { kind: "matches", target: 99, baselineMatches: -1, monthKey: "2026-04", claimed: false }
    });
    expect(loadFromSlot(2)?.captainRosterGoal).toBeNull();
    saveToSlot(2, {
      ...st,
      matchesPlayed: 10,
      captainRosterGoal: { kind: "rating", target: 9.9, baselineMatches: 5, monthKey: "2026-04", claimed: false }
    });
    expect(loadFromSlot(2)?.captainRosterGoal?.target).toBe(1.5);
    saveToSlot(2, {
      ...st,
      matchesPlayed: 10,
      captainRosterGoal: { kind: "matches", target: 99, baselineMatches: 5, monthKey: "2026-04", claimed: false }
    });
    expect(loadFromSlot(2)?.captainRosterGoal?.target).toBe(10);
  });

  it("Lots HJ-HN (r79): strict JSON primitive types, BiDi/BOM strip, Math.floor parity & buildAnnualSeasonSnapshot", () => {
    const base = createNewCareer({ name: "SnapPro", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    // 1. Reject invalid primitive types in parseCareerJsonExport (incl. invisible-only name)
    const badTypes = [
      JSON.stringify({ schema: "cs2-life-sim-career-export-v1", identity: { name: null }, career: { elo: 2000 }, economy: { netMercatoBalance: 0 } }),
      JSON.stringify({ schema: "cs2-life-sim-career-export-v1", identity: { name: "   " }, career: { elo: 2000 }, economy: { netMercatoBalance: 0 } }),
      JSON.stringify({ schema: "cs2-life-sim-career-export-v1", identity: { name: "\u2060\uFEFF" }, career: { elo: 2000 }, economy: { netMercatoBalance: 0 } }),
      JSON.stringify({ schema: "cs2-life-sim-career-export-v1", identity: { name: "Ok" }, career: { elo: "bad" }, economy: { netMercatoBalance: 0 } }),
      JSON.stringify({ schema: "cs2-life-sim-career-export-v1", identity: { name: "Ok" }, career: { elo: 2000 }, economy: { netMercatoBalance: null } })
    ];
    for (const payload of badTypes) {
      const res = parseCareerJsonExport(payload);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error).toBe("invalid_types");
    }

    // 2. Strip \u061C, \u2060-\u2064, \uFEFF, \u00AD + Math.floor parity + zero -0 leak
    const trickyRaw = '{"schema":"cs2-life-sim-career-export-v1","identity":{"name":"\\uFEFFAl\\u061Cex\\u2060\\u00ADPro","team":"Vitality","year":2026.9},"career":{"elo":3200.9,"rating":1.25,"majorsWon":1.8},"economy":{"careerPeakSalary":15000.7,"biggestBuyoutPaid":400000.9,"netMercatoBalance":-0,"captainGoalsCompleted":2.6}}';
    const parsedTricky = parseCareerJsonExport(trickyRaw);
    expect(parsedTricky.ok).toBe(true);
    if (parsedTricky.ok) {
      expect(parsedTricky.data.name).toBe("AlexPro");
      expect(parsedTricky.data.year).toBe(2026);
      expect(parsedTricky.data.elo).toBe(3200);
      expect(parsedTricky.data.majorsWon).toBe(1);
      expect(parsedTricky.data.captainGoalsCompleted).toBe(2);
      expect(Object.is(parsedTricky.data.netMercatoBalance, 0)).toBe(true);
    }
    const negFloor = parseCareerJsonExport(JSON.stringify({
      schema: "cs2-life-sim-career-export-v1",
      identity: { name: "Neg" },
      career: { elo: 2000 },
      economy: { netMercatoBalance: -1.2 }
    }));
    expect(negFloor.ok).toBe(true);
    if (negFloor.ok) expect(negFloor.data.netMercatoBalance).toBe(-2);

    // 3. buildAnnualSeasonSnapshot (separate Majors/S-Tier, year clamped, free agent fallback, zero NaN)
    const snap = buildAnnualSeasonSnapshot({
      ...base,
      year: 2026,
      matchesPlayed: 20,
      wins: 14,
      ratingSum: 24.4,
      majorsWon: 1,
      sTierWins: 2,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 12_000, yearsTotal: 2,
        monthsLeft: 18, monthsPlayed: 6, matchesInTeam: 20, trust: 75, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65, majorsAtSign: 0,
        teammates: []
      },
      mercatoHistory: [
        { id: "m1", year: 2026, month: 1, mode: "buyout", summary: "Buy" },
        { id: "m2", year: 2026, month: 2, mode: "ai_trade", summary: "AI" },
        { id: "m3", year: 2025, month: 5, mode: "sell", summary: "Old" }
      ]
    });
    expect(snap.winratePct).toBe(70);
    expect(snap.avgRating).toBe(1.22);
    expect(snap.majorsWon).toBe(1);
    expect(snap.sTierWins).toBe(2);
    expect(snap.mercatoDealsThisYear).toBe(1);
    expect(snap.capPct).toBeGreaterThan(0);

    const freeSnap = buildAnnualSeasonSnapshot({ ...base, year: 9999, contract: null, matchesPlayed: 0, wins: 0 });
    expect(freeSnap.year).toBe(2099);
    expect(freeSnap.winratePct).toBe(0);
    expect(freeSnap.capPct).toBe(0);
    expect(freeSnap.avgRating).toBe(0);
    expect(Number.isFinite(freeSnap.salaryCap)).toBe(true);
  });

  it("Lots HO-HT (r80 — #100): Seeded Knife Round, MR12/MR15 halftime CT<->T swap, Copy Verdict, SW v2 & 24-char name", () => {
    const base = createNewCareer({ name: "KnifePro", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const mr12 = createHeadlessMatchState(base, () => 0.1);

    // 1. Seeded Knife Round win (rng < 0.5) & loss (rng >= 0.5) on CT-sided map (Nuke) & T-sided map (Anubis)
    const krWin = resolveKnifeRoundEntry(mr12, "Nuke", ["Nuke"], () => 0.2);
    expect(krWin.phase).toBe("knife");
    expect(krWin.knifeWon).toBe(true);
    const krLossCt = resolveKnifeRoundEntry(mr12, "Nuke", ["Nuke"], () => 0.8);
    expect(krLossCt.knifeWon).toBe(false);
    expect(krLossCt.side).toBe("T"); // opponent takes CT on Nuke -> player starts T
    const krLossT = resolveKnifeRoundEntry(mr12, "Anubis", ["Anubis"], () => 0.8);
    expect(krLossT.knifeWon).toBe(false);
    expect(krLossT.side).toBe("CT"); // opponent takes T on Anubis -> player starts CT

    // 2. MR12 halftime CT -> T swap once (resets teamCash to 800 & lossStreak to 0, inverts MAP_SIDE_BIAS_EXT pct!)
    const preHalfMr12 = { ...mr12, phase: "play" as const, pickedMap: "Nuke", side: "CT" as const, us: 6, them: 5, teamCash: 7500, lossStreak: 3, halftimeSwapped: false, pistolR1Done: true };
    const rSwap = resolveHeadlessMatchRound(preHalfMr12, base, { bonus: 0, label: "R12", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.2);
    expect(rSwap.halftimeSwap).toEqual({ from: "CT", to: "T" });
    expect(rSwap.next.side).toBe("T");
    expect(rSwap.next.halftimeSwapped).toBe(true);
    expect(rSwap.next.teamCash).toBe(800);
    expect(rSwap.next.lossStreak).toBe(0);
    // Subsequent round on T-side Nuke has -6% lower win pct than CT-side (+4 vs -2) and does NOT swap again
    const rPost = resolveHeadlessMatchRound(rSwap.next, base, { bonus: 0, label: "R14", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.2);
    expect(rPost.pct).toBe(rSwap.pct - 6);
    expect(rPost.halftimeSwap).toBeUndefined();
    expect(rPost.next.side).toBe("T");
    const r13AfterSwap = resolveHeadlessPistolRound(rSwap.next, base, "usp_kevlar", () => 0.2);
    expect(r13AfterSwap.halftimeSwap).toBeUndefined();
    expect(r13AfterSwap.next.side).toBe("T");

    // 3. Direct R16 pistol swap resets teamCash base to 800 (800 + 1800 = 2600) AND never swaps on match-ending pistol
    const base15 = createNewCareer({ name: "Go15", originId: "FR", role: "Entry", startYear: 2018, birthYear: 1999, difficulty: "normal" });
    const mr15 = createHeadlessMatchState(base15, () => 0.1);
    const preR16 = { ...mr15, phase: "play" as const, pickedMap: "Train", side: "T" as const, us: 8, them: 7, teamCash: 9000, lossStreak: 2, pistolR1Done: true, halftimeSwapped: false };
    const p16 = resolveHeadlessPistolRound(preR16, base15, "dualies_rush", () => 0.2);
    expect(p16.tag).toBe("R16");
    expect(p16.halftimeSwap).toEqual({ from: "T", to: "CT" });
    expect(p16.next.side).toBe("CT");
    expect(p16.next.teamCash).toBe(2600);
    expect(p16.next.lossStreak).toBe(0);
    const pFinish = resolveHeadlessPistolRound({ ...mr12, phase: "play" as const, pickedMap: "Nuke", side: "CT" as const, us: 11, them: 1, teamCash: 7500, pistolR1Done: true, halftimeSwapped: false }, base, "dualies_rush", () => 0.2);
    expect(pFinish.finished).toBeDefined();
    expect(pFinish.halftimeSwap).toBeUndefined();
    expect(pFinish.next.side).toBe("CT");

    // 4. buildCareerCompareVerdictText (FR/EN, RU Cyrillic & NaN/Infinity guards)
    const vFr = buildCareerCompareVerdictText({ playerName: "ZywOo", rivalName: "s1mple", myWins: 4, otherWins: 3, eloDiff: 150, ratingDiff: 0.08, majorsDiff: -1, lang: "fr" });
    expect(vFr).toBe("⚖️ ZywOo vs s1mple : 4-3 | Elo +150 | Rating +0.08 | Majors -1");
    const vRu = buildCareerCompareVerdictText({ playerName: "A", rivalName: "B", myWins: 2, otherWins: 2, eloDiff: 0, ratingDiff: -0.001, majorsDiff: 0, lang: "ru" });
    expect(vRu).toContain("Рейтинг +0.00");
    const vNan = buildCareerCompareVerdictText({ playerName: "A", rivalName: "B", myWins: 0, otherWins: 0, eloDiff: Number.NaN, ratingDiff: Number.POSITIVE_INFINITY, majorsDiff: Number.NaN });
    expect(vNan).toBe("⚖️ A vs B : 0-0 | Elo +0 | Rating +0.00 | Majors +0");

    // 5. Service worker v2 + scoped purge + version.json & cross-origin cache exclusions
    expect(swRaw).toContain('const CACHE_NAME = "cs2-life-sim-pwa-v2"');
    expect(swRaw).toContain('k.startsWith("cs2-life-sim-pwa-") && k !== CACHE_NAME');
    expect(swRaw).toContain("url.origin !== self.location.origin");
    expect(swRaw).toContain('url.pathname.endsWith("version.json")');

    // 6. 24-char non-breaking rival name in parseCareerJsonExport
    const longName = "W".repeat(24);
    const parsedLong = parseCareerJsonExport(JSON.stringify({
      schema: "cs2-life-sim-career-export-v1",
      identity: { name: `${longName}EXTRA`, team: "Vitality", year: 2026 },
      career: { elo: 3100, rating: 1.2 },
      economy: { netMercatoBalance: 5000 }
    }));
    expect(parsedLong.ok).toBe(true);
    if (parsedLong.ok) expect(parsedLong.data.name).toBe(longName);
  });

  it("Lots HU-HY (r81): ESEA MatchRoom standings sync, startSide/halftimeScore F5 trace & MR3 Overtime ($10,000 + side swap)", () => {
    const base = createNewCareer({ name: "OtPro", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const mr12 = createHeadlessMatchState(base, () => 0.1, "Nordic Wolves");
    expect(mr12.oppTeamName).toBe("Nordic Wolves");

    // 1. startSide & halftimeScore persisted and sanitized in saveManager
    const preHalf = { ...mr12, phase: "play" as const, pickedMap: "Nuke", side: "CT" as const, startSide: "CT" as const, us: 6, them: 5, teamCash: 6000, lossStreak: 2, halftimeSwapped: false, pistolR1Done: true };
    const rH = resolveHeadlessMatchRound(preHalf, base, { bonus: 0, label: "HT", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.2);
    expect(rH.next.halftimeScore).toBeDefined();
    expect(rH.next.startSide).toBe("CT");
    saveToSlot(2, {
      ...base,
      lastMatchTrace: {
        map: "Nuke",
        side: "T",
        startSide: "CT",
        halftimeScore: "6-6",
        overtimePlayed: true,
        finalScore: "16-14",
        won: true,
        eloDelta: 25,
        rating: 1.25,
        rounds: []
      }
    });
    const loadedTrace = loadFromSlot(2)?.lastMatchTrace;
    expect(loadedTrace?.startSide).toBe("CT");
    expect(loadedTrace?.halftimeScore).toBe("6-6");
    expect(loadedTrace?.overtimePlayed).toBe(true);
    // Reject malformed halftimeScore
    saveToSlot(2, { ...base, lastMatchTrace: { map: "Nuke", side: "T", halftimeScore: "evil", finalScore: "13-10", won: true, eloDelta: 20, rating: 1.1, rounds: [] } });
    expect(loadFromSlot(2)?.lastMatchTrace?.halftimeScore).toBeUndefined();

    // 2. MR3 Overtime: enters at 12-12 ($10,000), swaps side after 3 OT rounds, finishes at 16-14
    const preOt = { ...mr12, phase: "play" as const, pickedMap: "Nuke", side: "T" as const, startSide: "CT" as const, us: 11, them: 12, teamCash: 3000, lossStreak: 2, halftimeSwapped: true, pistolR1Done: true, pistolR13Done: true };
    const enterOt = resolveHeadlessMatchRound(preOt, base, { bonus: 40, label: "Tie", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.5);
    expect(enterOt.overtimeStarted).toBe(true);
    expect(enterOt.next.us).toBe(12);
    expect(enterOt.next.them).toBe(12);
    expect(enterOt.next.teamCash).toBe(10_000);
    expect(enterOt.next.side).toBe("T");

    const ot1 = resolveHeadlessMatchRound(enterOt.next, base, { bonus: 40, label: "OT1", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.01);
    expect(ot1.overtimeSwap).toBeUndefined();
    const ot2 = resolveHeadlessMatchRound(ot1.next, base, { bonus: 40, label: "OT2", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.01);
    expect(ot2.overtimeSwap).toBeUndefined();
    const ot3 = resolveHeadlessMatchRound(ot2.next, base, { bonus: -50, label: "OT3", buyType: "eco", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.99);
    expect(ot3.overtimeSwap).toEqual({ from: "T", to: "CT" });
    expect(ot3.next.side).toBe("CT");
    expect(ot3.next.teamCash).toBe(10_000);
    const ot4 = resolveHeadlessMatchRound(ot3.next, base, { bonus: 40, label: "OT4", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.01);
    expect(ot4.finished).toBeUndefined(); // 15-13 (not yet 16)
    const ot5 = resolveHeadlessMatchRound(ot4.next, base, { bonus: -50, label: "OT5", buyType: "eco", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.99);
    expect(ot5.next.us).toBe(15);
    expect(ot5.next.them).toBe(14);
    const ot6 = resolveHeadlessMatchRound(ot5.next, base, { bonus: 40, label: "OT6", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.01);
    expect(ot6.finished).toBeDefined();
    expect(ot6.finished!.record.score).toBe("16-14");
    expect(ot6.finished!.trace.overtimePlayed).toBe(true);

    // 3. applyEseaLeagueResult with skipCoreStats: true updates standings/rank/cash without double-counting core stats
    const withPass: PlayerState = {
      ...base,
      ap: 5,
      matchesPlayed: 4,
      wins: 2,
      eseaRankIdx: 2,
      eseaState: { passPlan: "season", passMonthsLeft: 3, rankProgress: 50, seasonNumber: 1, standings: [] }
    };
    const eseaRes = applyEseaLeagueResult(withPass, {
      oppId: "opp_1",
      oppName: "Nordic Wolves",
      oppFlag: "🇸🇪",
      map: "Nuke",
      myRounds: 16,
      oppRounds: 14,
      rating: 1.28,
      eloDelta: 24,
      side: "CT",
      skipCoreStats: true,
      rng: () => 0.5
    });
    expect(eseaRes.won).toBe(true);
    expect(eseaRes.next.ap).toBe(5);
    expect(eseaRes.next.matchesPlayed).toBe(4);
    expect(eseaRes.next.wins).toBe(2);
    expect(eseaRes.next.eseaRankIdx).toBe(3); // promoted!
    expect(eseaRes.next.eseaState?.standings.find((t) => t.isPlayer)?.wins).toBe(1);
    expect(eseaRes.next.eseaState?.standings.find((t) => t.id === "opp_1")?.losses).toBe(1);
    expect(eseaRes.log).toMatch(/ESEA LIVE/);

    // 4. QA Red Team R1 regression guards:
    // 4a. Pistol R13/R16 disabled once in Overtime (even if pistolR13Done is false)
    const otNoPistol = { ...enterOt.next, pistolR13Done: false };
    expect(isPistolWindowAvailable(otNoPistol)).toBeNull();
    expect(resolveHeadlessPistolRound(otNoPistol, base, "usp_kevlar", () => 0.2).tag).toBeNull();

    // 4b. resolveKnifeRoundEntry sets startSide directly
    const kRes = resolveKnifeRoundEntry(mr12, "Nuke", ["Nuke"], () => 0.9);
    expect(kRes.startSide).toBe(kRes.side);

    // 4c. simulateHeadlessMatchToEnd in OT & tight regulation never regresses score
    const sim1212Win = simulateHeadlessMatchToEnd({ ...enterOt.next, us: 12, them: 12, overtimeActive: true }, base, () => 0.05);
    expect(sim1212Win.record.won).toBe(true);
    const [s12wU, s12wT] = sim1212Win.record.score.split("-").map(Number);
    expect(s12wU!).toBeGreaterThanOrEqual(16);
    expect(s12wT!).toBeGreaterThanOrEqual(12);
    expect(Math.abs(s12wU! - s12wT!) >= 2 || Math.max(s12wU!, s12wT!) === 22).toBe(true);

    const sim1514Lose = simulateHeadlessMatchToEnd({ ...enterOt.next, us: 15, them: 14, overtimeActive: true }, base, () => 0.99);
    const [s15lU, s15lT] = sim1514Lose.record.score.split("-").map(Number);
    expect(s15lU!).toBeGreaterThanOrEqual(15);
    expect(s15lT!).toBeGreaterThanOrEqual(14);
    expect(s15lT!).toBeGreaterThan(s15lU!);

    const sim1211Lose = simulateHeadlessMatchToEnd({ ...mr12, phase: "play" as const, us: 12, them: 11, overtimeActive: false }, base, () => 0.99);
    const [s1211U, s1211T] = sim1211Lose.record.score.split("-").map(Number);
    expect(s1211U!).toBeGreaterThanOrEqual(12);
    expect(s1211T!).toBeGreaterThanOrEqual(16);

    // 4d. applyEseaLeagueResult blocks 15/14, expired pass & caps totalEarned at 500M (aligned with saveManager)
    const expiredPass = applyEseaLeagueResult({ ...withPass, eseaState: { ...withPass.eseaState!, passMonthsLeft: 0 } }, {
      oppId: "opp_1", oppName: "Nordic Wolves", oppFlag: "🇸🇪", map: "Nuke", myRounds: 13, oppRounds: 9, rating: 1.2, eloDelta: 20, side: "CT", skipCoreStats: true, rng: () => 0.5
    });
    expect(expiredPass.next).toEqual({ ...withPass, eseaState: { ...withPass.eseaState!, passMonthsLeft: 0 } });
    const cappedEsea = applyEseaLeagueResult({ ...withPass, totalEarned: 499_999_990 }, {
      oppId: "opp_1", oppName: "Nordic Wolves", oppFlag: "🇸🇪", map: "Nuke", myRounds: 13, oppRounds: 9, rating: 1.2, eloDelta: 20, side: "CT", skipCoreStats: true, rng: () => 0.5
    });
    expect(cappedEsea.next.totalEarned).toBe(500_000_000);
    // 4d-bis. Regulation 11-10 win gain=4 (15-12) finishes cleanly instead of snapping to 12-12 OT
    let regStep = 0;
    const regSeq = [0.01, 0.99, 0.99];
    const regBurst = resolveHeadlessMatchRound(
      { ...mr12, phase: "play" as const, us: 11, them: 10, overtimeActive: false, pistolR1Done: true, pistolR13Done: true },
      base,
      { bonus: 40, label: "Close", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 0 },
      () => regSeq[regStep++] ?? 0.5
    );
    expect(regBurst.wonRound).toBe(true);
    expect(regBurst.overtimeStarted).toBeUndefined();
    expect(regBurst.finished?.record.score).toBe("13-11");
    const fullSeasonState: PlayerState = {
      ...withPass,
      eseaState: {
        passPlan: "season", passMonthsLeft: 3, rankProgress: 20, seasonNumber: 1,
        standings: [{ id: "player_team", name: "Me", tag: "ME", flag: "🇫🇷", region: "EU", rating: 55, wins: 10, losses: 4, rd: 15, isPlayer: true }]
      }
    };
    const blocked15 = applyEseaLeagueResult(fullSeasonState, {
      oppId: "opp_1", oppName: "Nordic Wolves", oppFlag: "🇸🇪", map: "Nuke", myRounds: 13, oppRounds: 9, rating: 1.2, eloDelta: 20, side: "CT", skipCoreStats: true, rng: () => 0.5
    });
    expect(blocked15.next.eseaState?.standings[0]?.wins).toBe(10);

    // 4e. saveManager sanitizes corrupt eseaState & rejects "99-99" halftimeScore
    saveToSlot(2, {
      ...base,
      eseaState: {
        passPlan: "invalid" as unknown as "none",
        passMonthsLeft: 999,
        rankProgress: -50,
        seasonNumber: NaN,
        standings: [{ id: "x", name: "X", tag: "X", flag: "🇪🇺", region: "EU", rating: NaN, wins: 99, losses: -3, rd: 9999, isPlayer: false }]
      },
      lastMatchTrace: { map: "Nuke", side: "T", halftimeScore: "99-99", finalScore: "13-10", won: true, eloDelta: 20, rating: 1.1, rounds: [] }
    });
    const sanitized = loadFromSlot(2)!;
    expect(sanitized.eseaState?.passPlan).toBe("none");
    expect(sanitized.eseaState?.passMonthsLeft).toBe(36);
    expect(sanitized.eseaState?.rankProgress).toBe(0);
    expect(sanitized.eseaState?.seasonNumber).toBe(1);
    expect(sanitized.eseaState?.standings).toEqual([]);
    expect(sanitized.lastMatchTrace?.halftimeScore).toBeUndefined();
    // 4f. Multiple isPlayer rows deduplicated and wins+losses capped to 14
    saveToSlot(2, {
      ...base,
      eseaState: {
        passPlan: "monthly", passMonthsLeft: 1, rankProgress: 10, seasonNumber: 1,
        standings: [
          { id: "p1", name: "P1", tag: "P1", flag: "🇫🇷", region: "EU", rating: 55, wins: 10, losses: 10, rd: 0, isPlayer: true },
          { id: "p2", name: "P2", tag: "P2", flag: "🇩🇪", region: "EU", rating: 55, wins: 2, losses: 2, rd: 0, isPlayer: true }
        ]
      }
    });
    const dedup = loadFromSlot(2)?.eseaState?.standings ?? [];
    expect(dedup.filter((r) => r.isPlayer)).toHaveLength(1);
    expect((dedup[0]?.wins ?? 0) + (dedup[0]?.losses ?? 0)).toBe(14);
    // 4g. Late pistol R13/R16 enters OT cleanly at 12-10 loss / 11-12 win ($10,000, zero score regression) & closes after skipped halftime round
    const p1210Loss = resolveHeadlessPistolRound(
      { ...mr12, phase: "play" as const, us: 12, them: 10, overtimeActive: false, pistolR1Done: true, pistolR13Done: false, halftimeSwapped: false },
      base, "usp_kevlar", () => 0.99
    );
    expect(p1210Loss.next.overtimeActive).toBe(true);
    expect(p1210Loss.next.us).toBe(12);
    expect(p1210Loss.next.them).toBe(12);
    expect(p1210Loss.next.teamCash).toBe(10_000);
    expect(p1210Loss.next.pistolR13Done).toBe(true);
    const p1112Win = resolveHeadlessPistolRound(
      { ...mr12, phase: "play" as const, us: 11, them: 12, overtimeActive: false, pistolR1Done: true, pistolR13Done: false, halftimeSwapped: false },
      base, "dualies_rush", () => 0.01
    );
    expect(p1112Win.next.overtimeActive).toBe(true);
    expect(p1112Win.next.us).toBe(12);
    expect(p1112Win.next.them).toBe(12);
    expect(p1112Win.finished).toBeUndefined();
    const skippedHalf = resolveHeadlessMatchRound(
      { ...mr12, phase: "play" as const, us: 7, them: 6, halftimeSwapped: true, pistolR1Done: true, pistolR13Done: false },
      base, { bonus: 0, label: "Skip", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 0 }, () => 0.5
    );
    expect(skippedHalf.next.pistolR13Done).toBe(true);
    expect(isPistolWindowAvailable(skippedHalf.next)).toBeNull();
  });

  it("Lot HZ-IA (r82 — #102): Real HLTV Mercato feed (zero fake OFFICIEL/duplicates) & Nexo strictly excluded from real pros", () => {
    const day1 = createNewCareer({ name: "Realist", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    const feedEmpty = buildRealHltvMercatoFeed(day1, 0);
    expect(feedEmpty).toHaveLength(4);
    expect(feedEmpty.some((x) => x.tag === "OFFICIEL")).toBe(false);
    expect(feedEmpty.some((x) => x.player.toLowerCase() === "nexo")).toBe(false);
    expect(new Set(feedEmpty.map((x) => x.player.toLowerCase())).size).toBe(feedEmpty.length);

    const withMove: PlayerState = {
      ...day1,
      mercatoHistory: [{ id: "m1", year: 2027, month: 0, mode: "ai_trade", summary: "m0NESY → Team Spirit", cashDelta: 1_080_000 }]
    };
    const feedReal = buildRealHltvMercatoFeed(withMove, 2);
    expect(feedReal[0]?.tag).toBe("OFFICIEL");
    expect(feedReal[0]?.player).toBe("m0NESY");
    expect(feedReal.filter((x) => x.player.toLowerCase() === "m0nesy")).toHaveLength(1);
    expect(isRealHltvPro({ id: "duo_fr", team: "Ami Faceit" })).toBe(false);
    expect(getRoleHeadToHeadComparison(day1).legendTeam).not.toContain("Ami Faceit");
  });

  it("Lot IB (r82 — #103): Scout Youth Prodigies strict 15-19 age, excludes T1 starters & uses live rosters / Newgens", () => {
    const day1 = createNewCareer({ name: "ScoutCheck", originId: "FR", role: "Entry", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    const p2027 = getEraProspects(2027, day1.worldState?.rosters);
    expect(p2027.length).toBeGreaterThan(0);
    for (const p of p2027) {
      expect(p.ageNow).toBeGreaterThanOrEqual(15);
      expect(p.ageNow).toBeLessThanOrEqual(19);
    }
    const names = p2027.map((p) => p.name);
    expect(names).not.toContain("m0NESY");
    expect(names).not.toContain("b1t");
    expect(names).not.toContain("donk");
    expect(names).not.toContain("Jimpphat");
    expect(names).not.toContain("kyousuke");
    expect(p2027.every((p) => p.isNewgen)).toBe(true);
  });

  it("Lot IC (r82 — #104): Day-1 realism gates (Gear Sponsors OR rule, HLTV Confirmed, PR, Charity)", () => {
    const day1 = createNewCareer({ name: "Rookie", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    // Rejected on Day 1 (1000 Elo, 120 fans, 85 subs, no contract)
    expect(signGearSponsor(day1, "zowie").ok).toBe(false);
    expect(signGearSponsor({ ...day1, elo: 2200, ytSubs: 600 }, "logitech").ok).toBe(false);
    expect(appearOnPodcast(day1, "diplomat").ok).toBe(false);
    expect(runImageRedemptionPr({ ...day1, money: 1000 }, "press_conf").ok).toBe(false);
    expect(runImageRedemptionPr({ ...day1, money: 1000 }, "charity_stream").ok).toBe(false);
    expect(runCharityShowmatch({ ...day1, fans: 2000 }).ok).toBe(false);

    // Allowed via big creator OR pro contract
    expect(signGearSponsor({ ...day1, ytSubs: 25_000 }, "zowie").ok).toBe(true);
    expect(signGearSponsor({ ...day1, ytSubs: 60_000 }, "logitech").ok).toBe(true);
    expect(signGearSponsor({ ...day1, ytSubs: 120_000 }, "razer").ok).toBe(true);
    expect(signGearSponsor({ ...day1, ytSubs: 250_000 }, "wooting").ok).toBe(true);
    expect(signGearSponsor({ ...day1, contract: { teamName: "TestT3", tier: 3, country: "🇫🇷", salary: 1000, yearsTotal: 1, monthsLeft: 12, monthsPlayed: 0, matchesInTeam: 0, trust: 70, benched: false, isTop5: false, minRating: 1, minMatches: 1, minPrac: 0, minChemistry: 0, majorsAtSign: 0, teammates: [] } }, "zowie").ok).toBe(true);
    expect(appearOnPodcast({ ...day1, elo: 2800, fans: 5000 }, "analyst").ok).toBe(true);
    expect(runImageRedemptionPr({ ...day1, money: 1000, hackusations: 20 }, "press_conf").ok).toBe(true);
  });

  it("Lot ID-IE (r82 — #105): Strict 5/5 active roster guard, ESEA 6-lang messages & OT 21-21 sudden death", () => {
    const base = createNewCareer({ name: "Cap5", originId: "FR", role: "IGL", startYear: 2027, birthYear: 2004, difficulty: "normal" });
    const fourOfFive: PlayerState = {
      ...base,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 10_000, yearsTotal: 2, monthsLeft: 24,
        monthsPlayed: 1, matchesInTeam: 5, trust: 70, benched: false, isTop5: true, minRating: 1, minMatches: 1,
        minPrac: 0, minChemistry: 0, majorsAtSign: 0,
        teammates: [
          { id: "t1", name: "A", flag: "🇫🇷", role: "AWPer", age: 22, affinity: 60, rating: 1.2 },
          { id: "t2", name: "B", flag: "🇫🇷", role: "Entry", age: 23, affinity: 60, rating: 1.1 },
          { id: "t3", name: "C", flag: "🇫🇷", role: "Lurker", age: 24, affinity: 60, rating: 1.05 }
        ]
      }
    };
    expect(isPlayerRosterIncomplete(fourOfFive)).toBe(true);
    const filled = fillPlayerRosterEmergency(fourOfFive, "standin");
    expect(filled.ok).toBe(true);
    expect(isPlayerRosterIncomplete(filled.next)).toBe(false);
    expect(filled.next.contract!.teammates).toHaveLength(4);
    expect(filled.next.contract!.trust).toBe(65);
    const addedMateName = filled.next.contract!.teammates[3]!.name;
    expect(filled.next.worldState?.rosters["Team Vitality"]?.some((r) => r.name === addedMateName)).toBe(true);
    expect(filled.next.worldState?.rosters["Team Vitality"]).toHaveLength(5);

    // Real AI TRADE & loan dedup in buildRealHltvMercatoFeed + Insider leak never targets player's own team
    const richFeed = buildRealHltvMercatoFeed({
      ...base,
      mercatoHistory: [
        { id: "ai1", year: 2027, month: 0, mode: "ai_trade", summary: "AI TRADE : m0NESY (Falcons) ↔ sh1ro (Team Spirit)", cashDelta: 0 },
        { id: "ln1", year: 2027, month: 0, mode: "sell", summary: "PRÊT 6m : ropz prêté à G2 Esports", cashDelta: 0 }
      ],
      activeLoans: [{ playerName: "ropz", fromTeam: "Team Vitality", toTeam: "G2 Esports", monthsLeft: 6, originalRole: "Lurker", originalRating: 1.19 }]
    }, 0);
    expect(richFeed.filter((x) => x.player.toLowerCase() === "ropz")).toHaveLength(1);
    expect(richFeed.filter((x) => x.player.toLowerCase() === "m0nesy")).toHaveLength(1);
    // Short player name "Al" must NOT false-match inside "Falcons"
    const shortFeed = buildRealHltvMercatoFeed({
      ...base,
      name: "Al",
      mercatoHistory: [{ id: "wb1", year: 2027, month: 0, mode: "ai_trade", summary: "AI TRADE : m0NESY (Falcons) ↔ sh1ro (Team Spirit)", cashDelta: 0 }]
    }, 0);
    expect(shortFeed[0]?.player).not.toBe("Al");
    const leaks = generateInsiderLeakChoices(base);
    for (const lk of leaks) {
      const liveClub = Object.entries(base.worldState?.rosters ?? {}).find(([, r]) => r.some((m) => m.name === lk.targetPlayer))?.[0];
      expect(lk.targetTeam).not.toBe(liveClub);
    }

    // AI roster auto-fill to 5/5
    const truncatedWorld = {
      ...base.worldState!,
      rosters: { ...base.worldState!.rosters, Falcons: (base.worldState!.rosters["Falcons"] ?? []).slice(0, 3) }
    };
    const repaired = ensureFiveActiveRoster(truncatedWorld, "Falcons", 2027, 0);
    expect(repaired?.rosters["Falcons"]).toHaveLength(5);

    // Sudden death 21-21 -> 22-21 / 21-22 & ESEA 6 languages
    const mr12 = createHeadlessMatchState(base, () => 0.1);
    const sdWin = simulateHeadlessMatchToEnd({ ...mr12, phase: "play" as const, us: 21, them: 21, overtimeActive: true }, base, () => 0.01);
    expect(sdWin.record.score).toBe("22-21");
    const sdLose = simulateHeadlessMatchToEnd({ ...mr12, phase: "play" as const, us: 21, them: 21, overtimeActive: true }, base, () => 0.99);
    expect(sdLose.record.score).toBe("21-22");

    const passState: PlayerState = {
      ...base, eseaRankIdx: 2,
      eseaState: { passPlan: "season", passMonthsLeft: 3, rankProgress: 60, seasonNumber: 1, standings: [] }
    };
    for (const lang of ["fr", "en", "es", "pt", "ru", "de"] as const) {
      const res = applyEseaLeagueResult(passState, {
        oppId: "opp_1", oppName: "Nordic Wolves", oppFlag: "🇸🇪", map: "Nuke",
        myRounds: 13, oppRounds: 9, rating: 1.2, eloDelta: 20, side: "CT", skipCoreStats: true, lang, rng: () => 0.5
      });
      expect(res.promotedText.length).toBeGreaterThan(0);
    }
    const enExp = applyEseaLeagueResult({ ...passState, eseaState: { ...passState.eseaState!, passMonthsLeft: 0 } }, {
      oppId: "opp_1", oppName: "Nordic Wolves", oppFlag: "🇸🇪", map: "Nuke",
      myRounds: 13, oppRounds: 9, rating: 1.2, eloDelta: 20, side: "CT", lang: "en"
    });
    expect(enExp.log).toContain("expired");
  });

  it("Lots IH-IL (r83): excludes academies from VRS 32 Majors, aligns karrigan/Cache souvenirs/stars/pro gear & Faceit/Seek uniqueness", async () => {
    // 1. VRS 32 Major Qualification excludes academies, keeps 32 unique teams, contiguous ranks 1..32, monotone points (even under decay)
    const world = initWorldState(2026, 0);
    const invites = computeMajorInvites(world, 2026);
    const allMajorTeams = invites.pools.flatMap((p) => p.teams);
    const allMajorNames = allMajorTeams.map((t) => t.name);
    expect(allMajorNames).toHaveLength(32);
    expect(new Set(allMajorNames).size).toBe(32);
    expect(allMajorNames.some((n) => /\b(acad\.?|academy|junior|rising|talent)\b/i.test(n))).toBe(false);
    expect(allMajorTeams.map((t) => t.rank)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1));
    for (let i = 0; i < allMajorTeams.length - 1; i++) {
      expect(allMajorTeams[i]!.hltvPoints).toBeGreaterThanOrEqual(allMajorTeams[i + 1]!.hltvPoints);
    }
    const decayedWorld = {
      ...world,
      teams: Object.fromEntries(Object.entries(world.teams).map(([k, v], i) => [k, { ...v, points: Math.max(10, 45 - i * 2) }]))
    };
    const decayedInvites = computeMajorInvites(decayedWorld, 2026);
    const decTeams = decayedInvites.pools.flatMap((p) => p.teams);
    expect(decTeams.map((t) => t.rank)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1));
    expect(decTeams[30]!.hltvPoints).toBeGreaterThanOrEqual(decTeams[31]!.hltvPoints);

    // 2. karrigan iconicTeam = FaZe Clan while 2026-2027 timeline matches Falcons roster
    const karrigan2026 = resolvePlayerEraState("karrigan", "FaZe Clan", 2026, false);
    expect(karrigan2026.displayTeam).toBe("Falcons");
    const karriganIcon = resolvePlayerEraState("karrigan", "Légende (Retraité)", 2026, false);
    expect(karriganIcon.displayTeam).toBe("Falcons");
    const karriganLegacy = resolvePlayerEraState("karrigan", "Légende (Retraité)", 2022, false);
    expect(karriganLegacy.displayTeam).toBe("FaZe Clan");

    // 3. Cache Souvenir drop works on mid-2026+ Active Duty pool
    const career = createNewCareer({ name: "CacheQa", originId: "FR", role: "Support", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    const cachePool = getActiveMapPoolForDate(2027, 0);
    expect(cachePool).toContain("Cache");
    expect(cachePool).not.toContain("Overpass");
    const { openPlayoffSouvenirDrop } = await import("./signatureAndAwardsEngine");
    const souvRes = openPlayoffSouvenirDrop({ ...career, souvenirTokens: 1 }, "Cache", () => 0.4);
    expect(souvRes.ok).toBe(true);
    expect(souvRes.next.skins[0]?.name).toContain("Radiation Hazard");

    // 4. splitStars separates gold filled vs muted empty stars & guards NaN
    expect(splitStars(3)).toEqual({ filled: "★★★", empty: "☆☆" });
    expect(splitStars(5)).toEqual({ filled: "★★★★★", empty: "" });
    expect(splitStars(Number.NaN)).toEqual({ filled: "★", empty: "☆☆☆☆" });

    // 4b. Monitor Hz derived from pcBuild.monitor (never hardcoded 144Hz on 60Hz Bureau)
    const { getMonitorHzFromBuild, getTotalGearBonusSummary } = await import("./replayAnalysisEngine");
    expect(getMonitorHzFromBuild(career)).toBe(60);
    expect(getTotalGearBonusSummary(career).hz).toBe(60);
    expect(getMonitorHzFromBuild({ ...career, pcBuild: { ...career.pcBuild, monitor: 3 } })).toBe(360);

    // 4c. transferCompetitiveRegion enforces Elo/contract lock in engine
    const lowEloTransfer = transferCompetitiveRegion({ ...career, elo: 1000, money: 5000, contract: null }, "NA");
    expect(lowEloTransfer.ok).toBe(false);

    // 5. PRO_GEAR_ITEMS has zero overlap with PC_SLOTS item names
    const { PC_SLOTS } = await import("../data/extraData");
    const { PRO_GEAR_ITEMS } = await import("./coachLiveAndGearEngine");
    const pcNames = new Set(PC_SLOTS.flatMap((s) => s.tiers.map((t) => t.name.toLowerCase())));
    for (const pg of PRO_GEAR_ITEMS) {
      expect(pcNames.has(pg.name.toLowerCase())).toBe(false);
    }

    // 6. FACEIT, matchRoomEngine & Seek Team names do not share recycled prefixes
    for (const recycled of ["Kairo12", "Soren77", "Trixy09", "Daxen44", "Nylz88", "Brax23", "Mavik55", "PyroX19"]) {
      expect(faceitTabRaw.includes(recycled)).toBe(false);
      expect(matchRoomEngineRaw.includes(recycled)).toBe(false);
    }
    expect(seekTeamTabRaw.includes("Kairo")).toBe(true);
  });

  it("Lots IM-IP (r84): covers all 26 secondary EN UI_PHRASES keys (5 target langs), preserves 60Hz fallback & unique opponents", async () => {
    const r84Keys = [
      "Pro T1 titulaire OU 250k abos YT/Twitch",
      "Pro T1 / Top 20 HLTV OU 120k abos YT/Twitch",
      "Session Coach T3",
      "Session Coach T2",
      "Session Coach T1",
      "Kiné / Poignet",
      "Psy sportif (LAN)",
      "Prépa physique & Nutrition",
      "Bootcamp d'équipe",
      "Media Training & PR",
      "+35 Énergie, +12 Santé, +6 Mental",
      "+10 Mental, +8 Forme",
      "Endurance & sommeil. +25 ⚡, +4 Forme",
      "+7 Sense, +5 Mental, +4 Forme",
      "Image pro impeccable. +8 Rep, +5 000 fans",
      "Gros buzz viral & réactions chat.",
      "Coulisses d'un événement CS2.",
      "Croise-le en Tournoi T1, LAN ou ≥ 2800 Elo",
      "Croise-le en ESEA, Pracc ou ≥ 2300 Elo",
      "Croise-le sur FACEIT (≥ 1800 Elo) ou en LAN",
      "Mois suivant",
      "Contrat pro : Libre",
      "Verrouillé",
      "Débloqué",
      "🔒 Verrouillé",
      "🔒 Prérequis incomplets"
    ];
    for (const key of r84Keys) {
      const entry = UI_PHRASES[key];
      expect(entry, `Missing UI_PHRASES key: ${key}`).toBeTruthy();
      for (const lc of ["en", "es", "pt", "ru", "de"] as const) {
        expect(entry?.[lc], `Missing ${lc} for: ${key}`).toBeTruthy();
      }
    }

    const proNames = new Set(PRO_PLAYERS.map((p) => p.name.toLowerCase()));
    for (const opp of ["Vexen", "Kolden", "TaroJP", "JarekPL", "SantiAR"]) {
      expect(matchRoomEngineRaw.includes(opp)).toBe(true);
      expect(seekTeamTabRaw.includes(opp)).toBe(false);
      expect(faceitTabRaw.includes(opp)).toBe(false);
      expect(proNames.has(opp.toLowerCase())).toBe(false);
    }

    // Save normalization and gear defaults preserve 60Hz instead of rewriting to 144Hz
    const career = createNewCareer({ name: "HzQa", originId: "FR", role: "Support", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    const raw60 = { ...career, proConfig: { dpi: 800, sens: 1.0, res: "4:3 Stretched", hz: 60, gearOwned: [] } };
    const normalized60 = normalizeLegacySave(raw60);
    expect(normalized60?.proConfig?.hz).toBe(60);
    const normalizedInvalid = normalizeLegacySave({ ...raw60, proConfig: { ...raw60.proConfig, hz: 75 } });
    expect(normalizedInvalid?.proConfig?.hz).toBe(60);

    const { buyProGear, updateProSettings } = await import("./coachLiveAndGearEngine");
    const noCfg = { ...career, proConfig: undefined, money: 1000 };
    expect(updateProSettings(noCfg, { dpi: 800 }).proConfig?.hz).toBe(60);
    expect(buyProGear(noCfg, "mouse_superlight").next.proConfig?.hz).toBe(60);
    expect(buyProGear(noCfg, "mon_360hz").next.proConfig?.hz).toBe(360);
  });

  it("Lots IQ-IT (r85): cosmetic polish, 6-lang UI_PHRASES, IEM Kraków 2026+, Major countdown & CasesTab filters", () => {
    const r85Keys = [
      "Code promo trade de skins.",
      "Lien affiliation marketplace.",
      "Partenariat ouverture caisses.",
      "Intégration rapide démo.",
      "Collab défi 1v1.",
      "Analyse de démo & react.",
      "Défi 1v1 & caisses.",
      "Duo Pug NA/EU.",
      "Showmatch Faceit.",
      "Review inventaire & Pick'Em.",
      "Opening fou Hellcase.",
      "Pro OU ≥ 1 800 Elo OU ≥ 1 500 fans requis.",
      "Pro OU ≥ 200 subs Twitch OU ≥ 1 500 fans requis.",
      "⏳ Utilisé ce mois"
    ];
    for (const key of r85Keys) {
      const entry = UI_PHRASES[key];
      expect(entry, `Missing UI_PHRASES key: ${key}`).toBeTruthy();
      for (const lc of ["en", "es", "pt", "ru", "de"] as const) {
        expect(entry?.[lc], `Missing ${lc} for: ${key}`).toBeTruthy();
      }
    }

    // No broken French grammar or internal "Supabase" word in player-facing HofTab headers
    expect(appRaw.includes("Passe par une ")).toBe(false);
    expect(hofTabRaw.includes("Top Mondial Supabase")).toBe(false);
    expect(hofTabRaw.includes("Live Supabase")).toBe(false);
    expect(hofTabRaw.includes("Supabase en direct")).toBe(false);

    // 2026+ calendar and HltvTab flagship event use IEM Kraków consistently; 2020 uses ESL One Cologne
    const upcoming2027 = getUpcomingEvents(2027, 0, 1, 10);
    expect(upcoming2027.some((e) => e.name === "IEM Kraków")).toBe(true);
    expect(upcoming2027.some((e) => e.name === "IEM Katowice")).toBe(false);
    expect(getFullYearEvents(2020).some((e) => e.name === "ESL One Cologne")).toBe(true);
    expect(getFullYearEvents(2020).some((e) => e.name === "IEM Cologne")).toBe(false);
    const nextMaj2027 = upcoming2027.find((e) => e.category === "major");
    expect(nextMaj2027?.daysUntil).toBeGreaterThan(0);

    // Late-season 2027 points to Spring Major 2028 (calendar modal follows nextMajorEvent.year)
    const late2027Major = getUpcomingEvents(2027, 11, 28, 12).find((e) => e.category === "major");
    expect(late2027Major?.year).toBe(2028);
    expect(hltvTabRaw.includes("setCalendarYear(nextMajorEvent.year)")).toBe(true);
    expect(hltvTabRaw.includes("getFullYearEvents(activeCalendarYear)")).toBe(true);

    // Historical eras & MR15/MR12 parity in HltvTab (no static legacy EVENTS_POOL)
    expect(hltvTabRaw.includes("EVENTS_POOL")).toBe(false);
    expect(hltvTabRaw.includes("BLAST Pro Series")).toBe(true);
    expect(hltvTabRaw.includes("RaidCall EMS")).toBe(true);
    expect(hltvTabRaw.includes("SLTV StarSeries")).toBe(true);
    expect(hltvTabRaw.includes("const winScore = ot ? (isMr12 ? 16 : 19) : (isMr12 ? 13 : 16)")).toBe(true);
    expect(hltvTabRaw.includes("const regWin = state.year >= 2024 ? 13 : 16")).toBe(true);

    // RelationsTab & YoutubeTab localize streamer descriptions and Watch Party fallback
    expect(relationsTabRaw.includes("{tr(lang, s.desc)}")).toBe(true);
    expect(youtubeTabRaw.includes('en: "Match of the Week"')).toBe(true);

    // CasesTab auto-resets empty rarity filter, copies before sort, shows Steam value + tooltip on best drop
    expect(casesTabRaw.includes('const effectiveRarity = invRarity !== "all" && state.skins.some((s) => s.rarity === invRarity) ? invRarity : "all"')).toBe(true);
    expect(casesTabRaw.includes("[...filtered].sort(")).toBe(true);
    expect(casesTabRaw.includes("title={`${bestSkin.name}")).toBe(true);
    expect(casesTabRaw.includes("getSkinMarketSellPrice(bestSkin.value")).toBe(true);
  });

  it("Lots IU-IX (r86): Escape calendar reset, BLAST Pro 2017+, real RU plural test, sticker picker & hardened confirms", () => {
    // True unit test of Russian pluralization across edge cases (1, 2, 5, 11-14, 21, 22, 102, 111)
    expect(getRuPluralForm(1, "Автограф", "Автографа", "Автографов")).toBe("Автограф");
    expect(getRuPluralForm(2, "Автограф", "Автографа", "Автографов")).toBe("Автографа");
    expect(getRuPluralForm(4, "Автограф", "Автографа", "Автографов")).toBe("Автографа");
    expect(getRuPluralForm(5, "Автограф", "Автографа", "Автографов")).toBe("Автографов");
    expect(getRuPluralForm(11, "Автограф", "Автографа", "Автографов")).toBe("Автографов");
    expect(getRuPluralForm(12, "Автограф", "Автографа", "Автографов")).toBe("Автографов");
    expect(getRuPluralForm(21, "Автограф", "Автографа", "Автографов")).toBe("Автограф");
    expect(getRuPluralForm(22, "Автограф", "Автографа", "Автографов")).toBe("Автографа");
    expect(getRuPluralForm(102, "Автограф", "Автографа", "Автографов")).toBe("Автографа");
    expect(getRuPluralForm(111, "Автограф", "Автографа", "Автографов")).toBe("Автографов");

    // HltvTab: Escape resets calendarYear, Event calendar resets to state.year, 2016 excludes BLAST Pro Series, no "MAJ " leak
    expect(hltvTabRaw.includes("else if (showFullCalendar) { setShowFullCalendar(false); setCalendarYear(null); }")).toBe(true);
    expect(hltvTabRaw.includes("onClick={() => { setCalendarYear(state.year); setShowFullCalendar(true); }}")).toBe(true);
    expect(hltvTabRaw.includes('if (year === 2016) return ["IEM Katowice", "ESL One Cologne", "MLG Columbus", "ESL Pro League"];')).toBe(true);
    expect(hltvTabRaw.includes("getRuPluralForm(ac,")).toBe(true);
    expect(hltvTabRaw.includes("MAJ {state.day}")).toBe(false);
    expect(hltvTabRaw.includes("ev.year !== state.year")).toBe(true);
    expect(hltvTabRaw.includes('fr: "Calendrier", en: "Event calendar"')).toBe(true);

    // CasesTab: sticker target selector (16px anti-zoom, visible sticker rarity), 350ms double-tap guard, auto-disarm, equipped warning, hard invRarity & stickerTargetId resets
    expect(casesTabRaw.includes("stickerTargetId")).toBe(true);
    expect(casesTabRaw.includes("fontSize: 16")).toBe(true);
    expect(casesTabRaw.includes("st.team} ({st.rarity.toUpperCase()})")).toBe(true);
    expect(casesTabRaw.includes("confirmArmedAtRef")).toBe(true);
    expect(casesTabRaw.includes("Date.now() - confirmArmedAtRef.current < 350")).toBe(true);
    expect(casesTabRaw.includes("tradeUpConsumesEquipped")).toBe(true);
    expect(casesTabRaw.includes("if (stickerTargetId && consumedIds.has(stickerTargetId)) setStickerTargetId")).toBe(true);
    expect(casesTabRaw.includes("if (stickerTargetId === id) setStickerTargetId")).toBe(true);
    expect(casesTabRaw.includes("Number(equippedIds.has(a.id)) - Number(equippedIds.has(b.id))")).toBe(true);
    expect(casesTabRaw.includes('if (invRarity !== "all" && !nextSkins.some((sk) => sk.rarity === invRarity)) setInvRarity("all");')).toBe(true);
    expect(casesTabRaw.includes("ruGenRarity(tradeUpRarity)")).toBe(true);
    expect(casesTabRaw.includes("rarityLabel(NEXT_RARITY[tradeUpRarity])")).toBe(true);

    // RelationsTab: friendPool labels localized across 6 langs
    expect(relationsTabRaw.includes('fr: "Ajouter en ami", en: "Add friend"')).toBe(true);
    expect(relationsTabRaw.includes('fr: "Cooldown (mois)", en: "Cooldown (mo)"')).toBe(true);
  });

  it("Lots IY-JC (r87): 5v5 live scoreboard, CT/T tactical matrix, FACEIT Elo breakdown & ESEA Top 4 playoffs", async () => {
    const {
      buildFaceitEloBreakdown,
      computeCumulativeCtTProfile,
      computeFaceitStreak,
      computeSideRatings,
      createInitialScoreboard5v5,
      getPlayerMvp,
      getTiltAlertStatus,
      initEseaPlayoffsIfQualified,
      resolveEseaPlayoffResult,
      resolveTacticalCallOutcome,
      TACTICAL_CALLS_BY_SIDE,
      tickScoreboardRound
    } = await import("./matchRoomV4Engine");

    // 1. Live 5v5 scoreboard invariants & role weighting
    const allies = [
      { name: "You", flag: "🇫🇷", elo: 1800, isYou: true },
      { name: "A1", flag: "🇫🇷", elo: 1750 },
      { name: "A2", flag: "🇸🇪", elo: 1760 },
      { name: "A3", flag: "🇩🇰", elo: 1740 },
      { name: "A4", flag: "🇵🇱", elo: 1790 }
    ];
    const opps = [
      { name: "O1", flag: "🇩🇪", elo: 1750 },
      { name: "O2", flag: "🇧🇷", elo: 1750 },
      { name: "O3", flag: "🇺🇦", elo: 1750 },
      { name: "O4", flag: "🇫🇮", elo: 1750 },
      { name: "O5", flag: "🇬🇧", elo: 1750 }
    ];
    let board = createInitialScoreboard5v5(allies, opps, "Entry");
    expect(board).toHaveLength(10);
    expect(board.filter((p) => p.isAlly)).toHaveLength(5);
    expect(board.find((p) => p.isYou)?.role).toBe("Entry");

    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 20; i++) {
      board = tickScoreboardRound(board, i % 3 !== 0, rng);
    }
    const allyKills = board.filter((p) => p.isAlly).reduce((a, p) => a + p.kills, 0);
    const oppDeaths = board.filter((p) => !p.isAlly).reduce((a, p) => a + p.deaths, 0);
    const oppKills = board.filter((p) => !p.isAlly).reduce((a, p) => a + p.kills, 0);
    const allyDeaths = board.filter((p) => p.isAlly).reduce((a, p) => a + p.deaths, 0);
    expect(allyKills).toBe(oppDeaths);
    expect(oppKills).toBe(allyDeaths);
    for (const p of board) {
      expect(Number.isFinite(p.rating)).toBe(true);
      expect(p.rating).toBeGreaterThanOrEqual(0.35);
      expect(p.rating).toBeLessThanOrEqual(2.5);
    }
    const mvp = getPlayerMvp(board, true);
    expect(mvp?.isAlly).toBe(true);

    // 2. Side ratings CT vs T & cumulative profile
    const sideStats = computeSideRatings([
      { side: "CT", won: true }, { side: "CT", won: true }, { side: "CT", won: true },
      { side: "T", won: false }, { side: "T", won: false }, { side: "T", won: false }
    ], 1.1);
    expect(sideStats.ctRating).toBeGreaterThan(sideStats.tRating);
    const profile = computeCumulativeCtTProfile([
      { date: "1/01/2027", enemy: "Mix", map: "Mirage", score: "13-9", won: true, rating: 1.2, eloDelta: 25, side: "CT", ctRating: 1.35, tRating: 0.95 }
    ]);
    expect(profile.ctAvg).toBe(1.35);
    expect(profile.tAvg).toBe(0.95);

    // 3. CT/T Tactical Call Matrix (READ / COUNTERED / neutral + IGL edge)
    expect(TACTICAL_CALLS_BY_SIDE.T).toHaveLength(5);
    expect(TACTICAL_CALLS_BY_SIDE.CT).toHaveLength(5);
    const tRead = resolveTacticalCallOutcome("T", "rush_b", "IGL", () => 0, "aggro_mid");
    expect(tRead.outcome).toBe("read");
    expect(tRead.bonusPct).toBe(10);
    const tCountered = resolveTacticalCallOutcome("T", "rush_b", "Entry", () => 0, "stack_b");
    expect(tCountered.outcome).toBe("countered");
    expect(tCountered.bonusPct).toBe(-5);
    const ctRead = resolveTacticalCallOutcome("CT", "stack_b", "Support", () => 0, "rush_b");
    expect(ctRead.outcome).toBe("read");
    expect(ctRead.bonusPct).toBe(8);

    // 4. FACEIT Elo breakdown, streak & tilt warning + 5000 cap
    const streak3W = computeFaceitStreak([
      { date: "3", enemy: "A", map: "Mirage", score: "13-8", won: true, rating: 1.3, eloDelta: 25, side: "CT" },
      { date: "2", enemy: "B", map: "Mirage", score: "13-9", won: true, rating: 1.1, eloDelta: 25, side: "T" },
      { date: "1", enemy: "C", map: "Mirage", score: "13-7", won: true, rating: 1.2, eloDelta: 25, side: "CT" }
    ]);
    expect(streak3W).toEqual({ kind: "win", count: 3 });
    const bd = buildFaceitEloBreakdown(2000, 2000, true, { streak: streak3W, isFiveStack: true, isMvp: true, rating: 1.3 });
    expect(bd.streakBonus).toBe(4);
    expect(bd.lobbyBonus).toBe(3);
    expect(bd.mvpBonus).toBe(4);
    expect(bd.total).toBe(bd.base + 11);
    const capped = buildFaceitEloBreakdown(4995, 4900, true, { streak: streak3W, isFiveStack: true, isMvp: true });
    expect(4995 + capped.total).toBe(5000);
    expect(capped.cappedAt5000).toBe(true);
    expect(getTiltAlertStatus({ kind: "loss", count: 3 }, 70).level).toBe("warn");

    // 5. ESEA Top 4 Playoffs qualification, single promotion, reward & F5 persistence
    const makeStandings = (playerWins: number, otherWins: number[]) => [
      { id: "player_team", name: "Me", tag: "ME", flag: "🇫🇷", region: "EU" as const, rating: 55, wins: playerWins, losses: 14 - playerWins, rd: 20, isPlayer: true },
      ...otherWins.map((w, i) => ({ id: `o${i}`, name: `Opp${i}`, tag: `O${i}`, flag: "🇩🇪", region: "EU" as const, rating: 50 + i, wins: w, losses: 14 - w, rd: i, isPlayer: false }))
    ];
    const baseCareer = createNewCareer({ name: "PoQa", originId: "FR", role: "IGL", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    const fifthPlace = {
      ...baseCareer,
      eseaRankIdx: 3,
      eseaState: { passPlan: "season" as const, passMonthsLeft: 3, rankProgress: 50, seasonNumber: 2, standings: makeStandings(6, [12, 11, 10, 9, 5, 4, 3]) }
    };
    expect(initEseaPlayoffsIfQualified(fifthPlace).ok).toBe(false);

    const fourthPlace = {
      ...baseCareer,
      eseaRankIdx: 3,
      money: 1000,
      eseaState: { passPlan: "season" as const, passMonthsLeft: 3, rankProgress: 50, seasonNumber: 2, standings: makeStandings(9, [12, 11, 10, 8, 5, 4, 3]) }
    };
    const poInit = initEseaPlayoffsIfQualified(fourthPlace);
    expect(poInit.ok).toBe(true);
    expect(poInit.next.eseaState?.playoffs?.stage).toBe("semi");
    expect(poInit.next.eseaState?.playoffs?.semiOpponent.id).toBe("o0"); // #4 faces #1

    const sfWin = resolveEseaPlayoffResult(poInit.next, { won: true, score: "13-9", stage: "semi" });
    expect(sfWin.ok).toBe(true);
    expect(sfWin.next.eseaState?.playoffs?.stage).toBe("final");

    const fWin = resolveEseaPlayoffResult(sfWin.next, { won: true, score: "13-11", stage: "final" });
    expect(fWin.ok).toBe(true);
    expect(fWin.champion).toBe(true);
    expect(fWin.promoted).toBe(true);
    expect(fWin.next.eseaRankIdx).toBe(4);
    expect(fWin.next.money).toBeGreaterThan(1000);
    expect(fWin.next.eseaState?.divisionTrophies).toContain("ESEA S2 Champion");

    // Re-running final cannot double-promote or double-reward
    const dup = resolveEseaPlayoffResult(fWin.next, { won: true, score: "13-11", stage: "final" });
    expect(dup.ok).toBe(false);
    expect(dup.next.eseaRankIdx).toBe(4);

    // F5 save normalization preserves playoffs, division trophies, scoreboard & sanitizes corrupt recentMatches
    const withSbAndCorrupt = {
      ...fWin.next,
      recentMatches: [
        null,
        { date: "1/01/2027", enemy: "Bad", map: "Mirage", score: "13-9", won: true, rating: Number.NaN, eloDelta: 999, side: "CT", eloBreakdown: { base: 20, streakBonus: 4, lobbyBonus: 0, mvpBonus: 4 } }
      ],
      lastMatchTrace: {
        map: "Mirage",
        side: "CT",
        finalScore: "13-9",
        won: true,
        eloDelta: 28,
        rating: 1.25,
        ctRating: 1.3,
        tRating: 1.1,
        adr: 88,
        hsPct: 52,
        mvpName: "PoQa",
        rounds: [],
        scoreboard: [{ name: "PoQa", flag: "🇫🇷", role: "IGL", isYou: true, isAlly: true, kills: 20, deaths: 12, assists: 5, adr: 88, hsPct: 52, openingWon: 3, openingLost: 1, clutches: 1, rating: 1.25 }]
      }
    };
    const saved = normalizeLegacySave(withSbAndCorrupt as unknown as Record<string, unknown>);
    expect(saved?.eseaState?.playoffs?.stage).toBe("champion");
    expect(saved?.eseaState?.playoffs?.promotedApplied).toBe(true);
    expect(saved?.eseaState?.divisionTrophies).toContain("ESEA S2 Champion");
    expect(saved?.recentMatches).toHaveLength(1);
    expect(Number.isFinite(saved?.recentMatches[0]?.rating)).toBe(true);
    expect(saved?.recentMatches[0]?.eloDelta).toBe(200);
    expect(saved?.lastMatchTrace?.scoreboard).toHaveLength(1);

    // 6. R2 regression guards: symmetric 5-cycle tactical matrix, no double-count CT/T, seasonNumber mismatch, applyEseaLeagueResult trophy preservation
    for (const tCall of TACTICAL_CALLS_BY_SIDE.T) {
      const outcomes = TACTICAL_CALLS_BY_SIDE.CT.map((c) => resolveTacticalCallOutcome("T", tCall.id, "Entry", () => 0, c.id).outcome);
      expect(outcomes.filter((o) => o === "read")).toHaveLength(1);
      expect(outcomes.filter((o) => o === "countered")).toHaveLength(1);
    }
    for (const ctCall of TACTICAL_CALLS_BY_SIDE.CT) {
      const outcomes = TACTICAL_CALLS_BY_SIDE.T.map((t) => resolveTacticalCallOutcome("CT", ctCall.id, "Entry", () => 0, t.id).outcome);
      expect(outcomes.filter((o) => o === "read")).toHaveLength(1);
      expect(outcomes.filter((o) => o === "countered")).toHaveLength(1);
    }
    const noDupProfile = computeCumulativeCtTProfile(
      [{ date: "1/01/2027", enemy: "X", map: "Mirage", score: "13-9", won: true, rating: 1.2, eloDelta: 25, side: "CT", ctRating: 1.4, tRating: 0.9 }],
      { map: "Mirage", side: "CT", finalScore: "13-9", won: true, eloDelta: 25, rating: 1.2, ctRating: 1.4, tRating: 0.9, rounds: [] }
    );
    expect(noDupProfile.sampleSize).toBe(1);
    expect(resolveEseaPlayoffResult({ ...sfWin.next, eseaState: { ...sfWin.next.eseaState!, seasonNumber: 99 } }, { won: true, score: "13-5", stage: "final" }).ok).toBe(false);

    const { applyEseaLeagueResult } = await import("./matchRoomEngine");
    const nextSeasonWithTrophy = {
      ...fWin.next,
      eseaState: {
        ...fWin.next.eseaState!,
        seasonNumber: 3,
        standings: fWin.next.eseaState!.standings.map((s) => ({ ...s, wins: 0, losses: 0, rd: 0 })),
        playoffs: undefined
      }
    };
    const leagueAfterTrophy = applyEseaLeagueResult(nextSeasonWithTrophy, {
      oppId: "o0", oppName: "Opp0", oppFlag: "🇩🇪", map: "Mirage",
      myRounds: 13, oppRounds: 8, rating: 1.2, eloDelta: 0, side: "CT", simulated: true
    });
    expect(leagueAfterTrophy.next.eseaState?.divisionTrophies).toContain("ESEA S2 Champion");

    // Death assignment is no longer fixed index 0 on every lost round
    const deathCounts = new Map<string, number>();
    let seedD = 777;
    const rngD = () => { seedD = (seedD * 1664525 + 1013904223) >>> 0; return seedD / 4294967296; };
    for (let t = 0; t < 20; t++) {
      let b = createInitialScoreboard5v5(allies, opps, "Entry");
      b = tickScoreboardRound(b, false, rngD);
      for (const p of b.filter((x) => x.isAlly)) deathCounts.set(p.name, (deathCounts.get(p.name) ?? 0) + p.deaths);
    }
    const distinctDeaths = new Set(Array.from(deathCounts.values()));
    expect(distinctDeaths.size).toBeGreaterThan(1);
  });

  it("Lots JD-JG (r88): real 5-Stack Elo bonus, FACEIT/ESEA competition split, CAP 5000 & F5 persistence", async () => {
    const {
      buildFaceitEloBreakdown,
      computeCumulativeCtTProfile,
      computeFaceitStreak,
      filterFaceitMatches
    } = await import("./matchRoomV4Engine");

    // 1. Real 5-Stack Elo bonus (+3 win / -2 loss) and cappedAt5000 flag
    const w5 = buildFaceitEloBreakdown(2000, 2000, true, { isFiveStack: true });
    expect(w5.lobbyBonus).toBe(3);
    expect(w5.total).toBe(w5.base + 3);
    const l5 = buildFaceitEloBreakdown(2000, 2000, false, { isFiveStack: true });
    expect(l5.lobbyBonus).toBe(-2);
    expect(l5.total).toBe(l5.base - 2);
    const cap = buildFaceitEloBreakdown(4990, 4800, true, { isFiveStack: true, isMvp: true });
    expect(cap.cappedAt5000).toBe(true);
    expect(4990 + cap.total).toBe(5000);

    // 2. FACEIT vs ESEA competition split (legacy records without competition stay FACEIT)
    const mixed: PlayerState["recentMatches"] = [
      { date: "3", enemy: "ESEA PO", map: "Mirage", score: "13-9", won: false, rating: 0.88, eloDelta: 0, side: "T", competition: "esea_playoff" },
      { date: "2", enemy: "ESEA Opp", map: "Nuke", score: "13-7", won: false, rating: 0.9, eloDelta: -10, side: "CT", competition: "esea" },
      { date: "1", enemy: "Mix 1", map: "Inferno", score: "13-8", won: true, rating: 1.25, eloDelta: 28, side: "CT", competition: "faceit" },
      { date: "0", enemy: "Legacy", map: "Mirage", score: "13-10", won: true, rating: 1.1, eloDelta: 25, side: "T" }
    ];
    const faceitOnly = filterFaceitMatches(mixed);
    expect(faceitOnly).toHaveLength(2);
    expect(computeFaceitStreak(faceitOnly)).toEqual({ kind: "win", count: 2 });

    // 3. lastTrace dedup respects competition strictly (no double-count on same comp, NO false match legacy vs esea_playoff)
    const dedupSame = computeCumulativeCtTProfile(
      mixed,
      { map: "Inferno", side: "CT", finalScore: "13-8", won: true, eloDelta: 28, rating: 1.25, ctRating: 1.3, tRating: 1.2, competition: "faceit", rounds: [] }
    );
    expect(dedupSame.sampleSize).toBe(2);
    const dedupCross = computeCumulativeCtTProfile(
      [{ date: "0", enemy: "Legacy", map: "Mirage", score: "13-10", won: true, rating: 1.1, eloDelta: 25, side: "T" }],
      { map: "Mirage", side: "CT", finalScore: "13-10", won: true, eloDelta: 0, rating: 1.2, ctRating: 1.2, tRating: 1.2, competition: "esea_playoff", rounds: [] }
    );
    expect(dedupCross.sampleSize).toBe(2); // Legacy (faceit) MUST NOT suppress esea_playoff trace

    // 4. F5 save normalization persists competition and strictly validates cappedAt5000 === true
    const baseCareer = createNewCareer({ name: "StackQa", originId: "FR", role: "IGL", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    const raw = {
      ...baseCareer,
      recentMatches: [
        { date: "1", enemy: "Mix", map: "Mirage", score: "13-9", won: true, rating: 1.3, eloDelta: 10, side: "CT", competition: "faceit", eloBreakdown: { base: 25, streakBonus: 4, lobbyBonus: 3, mvpBonus: 4, cappedAt5000: true } },
        { date: "2", enemy: "BadFlag", map: "Dust2", score: "13-8", won: true, rating: 1.1, eloDelta: 22, side: "CT", competition: "faceit", eloBreakdown: { base: 22, streakBonus: 0, lobbyBonus: 0, mvpBonus: 0, cappedAt5000: "false" } },
        { date: "3", enemy: "PO", map: "Nuke", score: "13-7", won: true, rating: 1.1, eloDelta: 0, side: "T", competition: "esea_playoff" }
      ],
      lastMatchTrace: { map: "Mirage", side: "CT", finalScore: "13-9", won: true, eloDelta: 10, rating: 1.3, competition: "faceit", rounds: [] }
    };
    const saved = normalizeLegacySave(raw as unknown as Record<string, unknown>);
    expect(saved?.recentMatches[0]?.competition).toBe("faceit");
    expect(saved?.recentMatches[0]?.eloBreakdown?.cappedAt5000).toBe(true);
    expect(saved?.recentMatches[1]?.eloBreakdown?.cappedAt5000).toBeUndefined();
    expect(saved?.recentMatches[2]?.competition).toBe("esea_playoff");
    expect(saved?.lastMatchTrace?.competition).toBe("faceit");

    // 5. Wiring & realism contracts across FaceitTab, MatchRoom, EseaTab & App.tsx
    expect(faceitTabRaw).not.toContain("0% bonus Elo");
    expect(faceitTabRaw).not.toContain("+15% gain sur victoire");
    expect(faceitTabRaw).toContain("selectedFriends.length === 4");
    expect(faceitTabRaw).toContain("filterFaceitMatches(state.recentMatches)");
    expect(faceitTabRaw).toContain("computeCumulativeCtTProfile(faceitOnly");
    expect(faceitTabRaw).toContain("CAP 5000");

    expect(matchRoomRaw).toContain("computeFaceitStreak(filterFaceitMatches(state.recentMatches))");
    expect(matchRoomRaw).toContain('effectiveCompetition === "esea_playoff"');
    expect(matchRoomRaw).toContain('effectiveCompetition === "faceit"');
    expect(matchRoomRaw).toContain("clamp(state.elo + Math.round(eloBd!.base * 0.4), 100, 5000) - state.elo");
    expect(matchRoomRaw).toContain("Interview d'après-match :");
    expect(matchRoomRaw).toContain("Entrevista postpartido:");
    expect(matchRoomRaw).toContain("Entrevista pós-jogo:");
    expect(matchRoomRaw).toContain("Интервью после матча:");
    expect(matchRoomRaw).toContain("Interview nach dem Match:");
    expect(matchRoomRaw).toContain("🏆 SIEG");

    // Behavioral check: ESEA league Elo cap 5000 + applied == logged (40%), and low-Elo lobby floor == 100
    const { applyEseaLeagueResult, createHeadlessMatchState } = await import("./matchRoomEngine");
    const capState = {
      ...baseCareer,
      elo: 4998,
      eseaState: { passPlan: "season" as const, passMonthsLeft: 3, rankProgress: 0, seasonNumber: 1, standings: [] }
    };
    const eseaCap = applyEseaLeagueResult(capState, {
      oppId: "opp_1", oppName: "Nordic Wolves", oppFlag: "🇸🇪", map: "Mirage",
      myRounds: 13, oppRounds: 8, rating: 1.2, eloDelta: 15, side: "CT", simulated: true
    });
    expect(eseaCap.next.elo).toBe(5000);
    expect(eseaCap.next.recentMatches[0]?.eloDelta).toBe(2);
    expect(eseaCap.next.recentMatches[0]?.competition).toBe("esea");
    const lowState = { ...baseCareer, elo: 120 };
    const lowHm = createHeadlessMatchState(lowState, () => 0.1);
    expect(lowHm.oppElo).toBeGreaterThanOrEqual(100);
    expect(lowHm.oppElo).toBeLessThan(500);

    expect(eseaTabRaw).toContain("state.stats.energy < 12");
    expect(eseaTabRaw).toContain("state.stats.energy < 6");
    expect(eseaTabRaw).toContain('competition: "esea_playoff" as const');
    expect(eseaTabRaw).toContain("(-1 AP, -16⚡)");
    expect(eseaTabRaw).toContain("(-1 AP, -6⚡)");
    expect(eseaTabRaw).toContain(".slice(0, 40)");

    expect(/Math\.max\(500\s*,/.test(appRaw)).toBe(false);
    expect(/Math\.max\(500\s*,/.test(matchRoomEngineRaw)).toBe(false);
    expect(appRaw).toContain("const isFaceitMatch = !pendingEseaOpp;");
    expect(appRaw).toContain("lastMatchTrace: isFaceitMatch ? (replayTrace ?? state.lastMatchTrace) : state.lastMatchTrace");
    expect(appRaw).toContain("setPendingFiveStack(false);");
    expect(appRaw).not.toContain("clamp(state.eseaRankIdx + (won && Math.random() < 0.2 ? 1 : 0)");
  });
});

