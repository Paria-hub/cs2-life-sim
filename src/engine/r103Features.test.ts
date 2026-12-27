import { describe, expect, it } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import {
  applyNemesisRivalryOutcome,
  canHostWatchParty,
  claimAnnualLoyaltyBonus,
  hostMajorWatchParty,
  playTryoutMatch,
  runProVideoCollab,
  startProTryout
} from "./captainAndTryoutEngine";
import { createNewCareer } from "./gameLogic";
import { canTrainWithMentor, openTeamStickerCapsule, playAllStarShowmatch, trainWithMentor, applyStickerToSkin } from "./mentorsAndCraftEngine";
import {
  activateDuoCareerPact,
  buildRealHltvMercatoFeed,
  claimAgentAnnualGoal,
  counterLoanBuyOption,
  execute3TeamTrade,
  executeBuyoutOr2TeamTrade,
  extendTeammateContract,
  getAgentAnnualGoal,
  getEraInflationNewsForDate,
  loanPlayerOut,
  recallLoanEarly,
  renegotiatePlayerContract,
  requestDuoPackTransfer,
  resolveBiddingWar,
  resolveLoanBuyOption,
  resolveMercatoDrama,
  resolvePendingMercatoProposal,
  scoutPlayerReport,
  signFreeAgent,
  tickAutonomousAiMercato,
  tickProPlayerDevelopment
} from "./mercatoEngine";
import {
  canFoundEndgameOrg,
  foundEndgameOrg,
  generateOrgScoutPool,
  playOrgTeamMatch,
  recruitOrgPlayer,
  tickOrgMonthlyPayroll
} from "./orgOwnerEngine";
import { draftNewgenIntoOrg, getRegionLabel, playRegionalEvent, transferCompetitiveRegion } from "./regionalAndNewgenEngine";
import {
  getMajorCoinProgress,
  launchSignatureDrop,
  mintPlayerAutograph,
  negotiateContractExtraClause,
  openPlayoffSouvenirDrop,
  tickSignatureDropMonthly
} from "./signatureAndAwardsEngine";
import type { LangCode, PlayerState } from "../types/game";
import appRaw from "../App.tsx?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import chemistryCardRaw from "../components/tabs/contracts/ContractsChemistryCard.tsx?raw";
import compsTabRaw from "../components/tabs/CompsTab.tsx?raw";
import contractsHeaderRaw from "../components/tabs/contracts/ContractsHeaderCard.tsx?raw";
import contractsTabRaw from "../components/tabs/ContractsTab.tsx?raw";
import hltvTabRaw from "../components/tabs/HltvTab.tsx?raw";
import mercatoEngineRaw from "./mercatoEngine.ts?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];

function makeBase(): PlayerState {
  return createNewCareer({
    name: "R103Tester",
    originId: "FR",
    role: "AWPer",
    startYear: 2026,
    birthYear: 2005,
    difficulty: "normal",
    runSeed: "R103-SEED"
  });
}

function makeContract(): NonNullable<PlayerState["contract"]> {
  return {
    teamName: "Team Vitality",
    tier: 1,
    country: "🇫🇷",
    salary: 15000,
    monthsLeft: 5,
    yearsTotal: 1,
    monthsPlayed: 14,
    matchesInTeam: 20,
    trust: 80,
    benched: false,
    isTop5: true,
    minRating: 1.0,
    minMatches: 3,
    minPrac: 50,
    minChemistry: 50,
    majorsAtSign: 0,
    teammates: [
      { id: "m1", name: "Mate1", role: "IGL", rating: 1.05, affinity: 90, flag: "🇫🇷", age: 25 },
      { id: "m2", name: "Mate2", role: "Entry", rating: 1.08, affinity: 90, flag: "🇫🇷", age: 22 },
      { id: "m3", name: "Mate3", role: "Support", rating: 1.02, affinity: 90, flag: "🇫🇷", age: 23 },
      { id: "m4", name: "Mate4", role: "Lurker", rating: 1.06, affinity: 90, flag: "🇫🇷", age: 21 }
    ]
  };
}

describe("r103: 10 mercato & career engines localized in 6 langs + 3 App/UI fixes + mercatoEngine < 2,000 l.", () => {
  it("localizes error (!r.ok) and success (ok: true) outputs across all 10 r103 engines in all 6 languages", () => {
    const base = makeBase();
    const pro: PlayerState = {
      ...base,
      age: 25,
      money: 30000,
      ap: 6,
      elo: 3200,
      fans: 25000,
      ytSubs: 5000,
      twitchSubs: 1200,
      captainRank: true,
      orgBudget: 2_500_000,
      matchesPlayed: 20,
      ratingSum: 26,
      contract: makeContract(),
      ownTeam: {
        name: "MyOrg",
        tag: "MYO",
        tier: 2,
        org: { name: "MyOrg", treasury: 15000, revenueSplit: 0.7, prestige: 70 },
        localLanWins: 2,
        eseaDiv: "Intermediate",
        eseaWins: 4,
        createdAt: "2026-01-01",
        members: [
          { id: "p1", name: "Alpha", flag: "🇫🇷", role: "Entry", elo: 2400 },
          { id: "p2", name: "Beta", flag: "🇫🇷", role: "Support", elo: 2300 },
          { id: "p3", name: "Gamma", flag: "🇫🇷", role: "IGL", elo: 2350 }
        ]
      },
      newgenPool: [
        { id: "ng1", name: "kyron", flag: "🇫🇷", role: "AWPer", age: 17, potential: 90, elo: 2300, region: "EU" }
      ],
      metPros: { zywoo: { metAt: "1/01/2026", source: "lan" } },
      affinities: { zywoo: 80 },
      duoPartnerId: "zywoo",
      pendingMercatoDrama: { kind: "star_exit", title: "Drama", detail: "Detail" },
      pendingMercatoProposal: {
        id: "prop1",
        mode: "2team",
        initiatorTeam: "NAVI",
        giveToPlayerName: "b1t",
        giveToPlayerTeam: "NAVI",
        giveToPlayerRole: "Entry",
        giveToPlayerStars: 4,
        giveToPlayerMonthsLeft: 12,
        giveToPlayerSalary: 12000,
        askFromPlayerIds: ["m2"],
        askFromPlayerNames: ["Mate2"],
        cashDelta: 0,
        summary: "Summary",
        reason: "Need",
        createdMonthKey: "2026-01"
      },
      pendingBiddingWar: {
        rivalTeam: "G2 Esports",
        targetName: "donk",
        baseCash: 100000,
        matchCash: 150000,
        dealType: "full",
        sellOnPct: 15,
        sellIds: ["m2"],
        boostPct: 10
      },
      pendingTryout: {
        teamName: "MOUZ",
        tier: 1,
        country: "🇩🇪",
        baseSalary: 10000,
        matchesPlayed: 0,
        wins: 0,
        ratingSum: 0,
        monthKey: "2026-01"
      }
    };

    // 1. regionalAndNewgenEngine
    expect(new Set(ALL_LANGS.map((l) => getRegionLabel("NA", l))).size).toBe(6);
    expect(getRegionLabel("NA", "de")).toContain("🇺🇸");
    expect(ALL_LANGS.map((l) => transferCompetitiveRegion(base, "EU", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => transferCompetitiveRegion(base, "EU", l).reason)).size).toBe(6);
    const moveOk = ALL_LANGS.map((l) => transferCompetitiveRegion(pro, "NA", l));
    expect(moveOk.every((r) => r.ok)).toBe(true);
    expect(moveOk.every((r) => r.next.competitiveRegion === "NA")).toBe(true);
    expect(ALL_LANGS.map((l) => playRegionalEvent(base, "missing", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => playRegionalEvent(base, "missing", l).reason)).size).toBe(6);
    expect(ALL_LANGS.map((l) => draftNewgenIntoOrg(base, "ng1", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => draftNewgenIntoOrg(base, "ng1", l).reason)).size).toBe(6);
    expect(draftNewgenIntoOrg(pro, "ng1", "en").ok).toBe(true);

    // 2. orgOwnerEngine
    const canOrgFail = ALL_LANGS.map((l) => canFoundEndgameOrg(base, l));
    expect(canOrgFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(canOrgFail.map((r) => r.reason)).size).toBe(6);
    const foundOk = foundEndgameOrg({ ...pro, ownTeam: null }, "Nova", "NOV", "en");
    expect(foundOk.ok).toBe(true);
    expect(foundOk.next.orgLedger?.[0]?.label).toContain("Initial capital");
    const cand = generateOrgScoutPool("seed")[0]!;
    expect(ALL_LANGS.map((l) => recruitOrgPlayer(base, cand, 100, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => recruitOrgPlayer(base, cand, 100, l).reason)).size).toBe(6);
    expect(ALL_LANGS.map((l) => playOrgTeamMatch(base, false, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => playOrgTeamMatch(base, false, l).reason)).size).toBe(6);
    expect(tickOrgMonthlyPayroll(pro, "en").log).toContain("Org Payroll");
    expect(tickOrgMonthlyPayroll(pro, "ru").log).toContain("Зарплаты");

    // 3. mentorsAndCraftEngine
    expect(ALL_LANGS.map((l) => canTrainWithMentor(base, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => canTrainWithMentor(base, l).reason)).size).toBe(6);
    expect(ALL_LANGS.map((l) => trainWithMentor(base, "kennys", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => trainWithMentor(base, "kennys", l).reason)).size).toBe(6);
    expect(ALL_LANGS.map((l) => openTeamStickerCapsule({ ...base, money: 0 }, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => openTeamStickerCapsule({ ...base, money: 0 }, l).reason)).size).toBe(6);
    expect(ALL_LANGS.map((l) => applyStickerToSkin(base, "s", "k", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => applyStickerToSkin(base, "s", "k", l).reason)).size).toBe(6);
    expect(ALL_LANGS.map((l) => playAllStarShowmatch(base, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => playAllStarShowmatch(base, l).reason)).size).toBe(6);

    // 4. signatureAndAwardsEngine
    expect(ALL_LANGS.map((l) => launchSignatureDrop(base, "mousepad", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => launchSignatureDrop(base, "mousepad", l).msg)).size).toBe(6);
    const sigOk = ALL_LANGS.map((l) => launchSignatureDrop(pro, "mousepad", l));
    expect(sigOk.every((r) => r.ok)).toBe(true);
    expect(new Set(sigOk.map((r) => r.msg)).size).toBe(6);
    expect(tickSignatureDropMonthly(sigOk[1]!.next, "en").log).toContain("Royalties");
    expect(tickSignatureDropMonthly(sigOk[4]!.next, "ru").log).toContain("Роялти");
    expect(ALL_LANGS.map((l) => negotiateContractExtraClause(base, "mvp_bonus", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => negotiateContractExtraClause(base, "mvp_bonus", l).msg)).size).toBe(6);
    const clauseOk = ALL_LANGS.map((l) => negotiateContractExtraClause(pro, "mvp_bonus", l));
    expect(clauseOk.every((r) => r.ok)).toBe(true);
    expect(new Set(clauseOk.map((r) => r.msg)).size).toBe(6);
    const mintOk = ALL_LANGS.map((l) => mintPlayerAutograph(pro, "IEM Cologne", () => 0.1, l));
    expect(new Set(mintOk.map((r) => r.msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => openPlayoffSouvenirDrop({ ...base, money: 0 }, "Mirage", () => 0.5, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => openPlayoffSouvenirDrop({ ...base, money: 0 }, "Mirage", () => 0.5, l).msg)).size).toBe(6);
    const souvOk = ALL_LANGS.map((l) => openPlayoffSouvenirDrop({ ...pro, majorsWon: 1 }, "Mirage", () => 0.5, l));
    expect(souvOk.every((r) => r.ok)).toBe(true);
    expect(new Set(souvOk.map((r) => r.msg)).size).toBe(6);
    expect(new Set(ALL_LANGS.map((l) => getMajorCoinProgress(base, l).nextHint)).size).toBe(6);
    expect(new Set(ALL_LANGS.map((l) => getMajorCoinProgress({ ...pro, majorsWon: 1 }, l).tierLabel)).size).toBe(6);

    // 5. captainAndTryoutEngine
    expect(ALL_LANGS.map((l) => startProTryout(base, "MOUZ", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => startProTryout(base, "MOUZ", l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => playTryoutMatch(base, () => 0.1, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => playTryoutMatch(base, () => 0.1, l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => claimAnnualLoyaltyBonus(base, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => claimAnnualLoyaltyBonus(base, l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => canHostWatchParty(base, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => canHostWatchParty(base, l).reason)).size).toBe(6);
    const wpOk = ALL_LANGS.map((l) => hostMajorWatchParty(pro, () => 0.2, l));
    expect(wpOk.every((r) => r.ok)).toBe(true);
    expect(new Set(wpOk.map((r) => r.msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => runProVideoCollab(base, "zywoo", "ZywOo", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => runProVideoCollab(base, "zywoo", "ZywOo", l).msg)).size).toBe(6);
    expect(new Set(ALL_LANGS.map((l) => applyNemesisRivalryOutcome(pro, "s1mple", true, l).taunt)).size).toBe(6);

    // 6. mercatoFeedEngine (all tags: OFFICIEL ai_trade, PRÊT w/ buyOptionPrice, TRIAL/RUMEUR)
    expect(new Set(ALL_LANGS.map((l) => buildRealHltvMercatoFeed(pro, 1, l)[0]!.note)).size).toBe(6);
    const richFeedState: PlayerState = {
      ...pro,
      mercatoHistory: [
        { id: "h1", year: 2026, month: 0, mode: "ai_trade", summary: "NAVI ↔ MOUZ", cashDelta: 50000 }
      ],
      activeLoans: [
        { playerName: "Mate1", fromTeam: "Team Vitality", toTeam: "MOUZ", monthsLeft: 4, originalRole: "IGL", originalRating: 1.05, originalFlag: "🇫🇷", buyOptionPrice: 40000 }
      ]
    };
    const aiFromSet = new Set(ALL_LANGS.map((l) => buildRealHltvMercatoFeed(richFeedState, 0, l).find((i) => i.tag === "OFFICIEL")?.from));
    expect(aiFromSet.has("IA ↔ IA") && aiFromSet.has("AI ↔ AI") && aiFromSet.has("ИИ ↔ ИИ") && aiFromSet.has("KI ↔ KI")).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => buildRealHltvMercatoFeed(richFeedState, 0, l).find((i) => i.tag === "PRÊT")?.note)).size).toBe(6);

    // 7. mercatoAiEngine + era inflation + free agent expiry post (all 6 langs)
    for (const yr of [2015, 2017, 2020, 2023, 2025]) {
      expect(new Set(ALL_LANGS.map((l) => getEraInflationNewsForDate(yr, 0, l))).size).toBe(6);
    }
    const aiAll = ALL_LANGS.map((l) =>
      tickAutonomousAiMercato(
        { ...pro, month: 0, year: 2025, eraInflationShownYears: [], pendingInstallmentDebt: 50000 },
        () => 0.99,
        l
      )
    );
    expect(new Set(aiAll.map((r) => r.news.join(" | "))).size).toBe(6);
    const expiryState: PlayerState = {
      ...pro,
      proMarket: {
        exppro: {
          name: "ExpPro",
          teamName: "MOUZ",
          role: "Entry",
          age: 24,
          peakAge: 26,
          declineAge: 30,
          rating: 1.08,
          potential: 1.12,
          formTrend: "prime",
          stars: 3,
          contractMonthsLeft: 1,
          salary: 8000,
          buyout: 50000
        }
      }
    };
    const expPosts = ALL_LANGS.map((l) => tickProPlayerDevelopment(expiryState, () => 0.1, l).socialFeed?.[0]?.text ?? "");
    expect(expPosts.every((t) => t.length > 10 && !t.includes("$0"))).toBe(true);
    expect(new Set(expPosts).size).toBe(6);

    // 8. mercatoLoansEngine
    expect(ALL_LANGS.map((l) => loanPlayerOut(base, "Mate1", "MOUZ", 6, false, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => loanPlayerOut(base, "Mate1", "MOUZ", 6, false, l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => resolveLoanBuyOption(base, true, 15, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => resolveLoanBuyOption(base, true, 15, l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => counterLoanBuyOption(base, () => 0.5, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => counterLoanBuyOption(base, () => 0.5, l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => recallLoanEarly(base, "Mate1", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => recallLoanEarly(base, "Mate1", l).msg)).size).toBe(6);

    // 9. mercatoTradesEngine (error + ok: true post/summary localization)
    expect(ALL_LANGS.map((l) => executeBuyoutOr2TeamTrade(base, "donk", [], 0, "full", 15, undefined, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => executeBuyoutOr2TeamTrade(base, "donk", [], 0, "full", 15, undefined, l).msg)).size).toBe(6);
    const tradeState: PlayerState = {
      ...pro,
      month: 6,
      orgBudget: 50_000_000,
      proMarket: {
        donk: {
          name: "donk",
          teamName: "Team Spirit",
          role: "Entry",
          age: 19,
          peakAge: 24,
          declineAge: 29,
          rating: 1.32,
          potential: 1.38,
          formTrend: "rising",
          stars: 5,
          contractMonthsLeft: 18,
          salary: 22000,
          buyout: 500000
        }
      }
    };
    const tradeOk = ALL_LANGS.map((l) => executeBuyoutOr2TeamTrade(tradeState, "donk", ["m2"], 500000, "full", 15, undefined, l));
    expect(tradeOk.every((r) => r.ok)).toBe(true);
    expect(new Set(tradeOk.map((r) => r.next.socialFeed?.[0]?.text ?? "")).size).toBe(6);
    expect(tradeOk[1]!.next.socialFeed?.[0]?.text ?? "").toContain("SOURCES:");
    expect(tradeOk[4]!.next.socialFeed?.[0]?.text ?? "").toContain("ИСТОЧНИКИ:");
    expect(ALL_LANGS.map((l) => execute3TeamTrade(base, "donk", "MOUZ", [], 0, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => execute3TeamTrade(base, "donk", "MOUZ", [], 0, l).msg)).size).toBe(6);

    // 10. mercatoEngine (externalized via src/i18n/mercatoEngineText.ts)
    expect(new Set(ALL_LANGS.map((l) => getAgentAnnualGoal({ ...pro, agentTier: 3 }, l).label)).size).toBeGreaterThanOrEqual(5);
    expect(getAgentAnnualGoal({ ...pro, agentTier: 3 }, "en").label).toContain(" or ");
    expect(getAgentAnnualGoal({ ...pro, agentTier: 3 }, "de").label).toContain(" oder ");
    expect(getAgentAnnualGoal({ ...pro, agentTier: 2 }, "ru").label).toContain(" или ");
    expect(ALL_LANGS.map((l) => claimAgentAnnualGoal(base, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => claimAgentAnnualGoal(base, l).msg)).size).toBe(6);
    const agentOk = ALL_LANGS.map((l) => claimAgentAnnualGoal({ ...pro, agentTier: 1, agentGoalClaimedYear: undefined }, l));
    expect(agentOk.every((r) => r.ok)).toBe(true);
    expect(new Set(agentOk.map((r) => r.msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => scoutPlayerReport(base, "donk", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => scoutPlayerReport(base, "donk", l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => extendTeammateContract(base, "Mate1", 12, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => extendTeammateContract(base, "Mate1", 12, l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => renegotiatePlayerContract(base, "raise", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => renegotiatePlayerContract(base, "raise", l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => signFreeAgent(base, "nobody", undefined, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => signFreeAgent(base, "nobody", undefined, l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => resolveMercatoDrama(base, "reassure", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => resolveMercatoDrama(base, "reassure", l).msg)).size).toBe(6);
    const dramaOk = ALL_LANGS.map((l) => resolveMercatoDrama(pro, "reassure", l));
    expect(dramaOk.every((r) => r.ok)).toBe(true);
    expect(new Set(dramaOk.map((r) => r.msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => resolvePendingMercatoProposal(base, "decline", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => resolvePendingMercatoProposal(base, "decline", l).msg)).size).toBe(6);
    const propDeclineOk = ALL_LANGS.map((l) => resolvePendingMercatoProposal(pro, "decline", l));
    expect(propDeclineOk.every((r) => r.ok)).toBe(true);
    expect(new Set(propDeclineOk.map((r) => r.msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => activateDuoCareerPact(base, l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => activateDuoCareerPact(base, l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => requestDuoPackTransfer(base, "G2 Esports", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => requestDuoPackTransfer(base, "G2 Esports", l).msg)).size).toBe(6);
    expect(ALL_LANGS.map((l) => resolveBiddingWar(base, "walk_away", l)).every((r) => !r.ok)).toBe(true);
    expect(new Set(ALL_LANGS.map((l) => resolveBiddingWar(base, "walk_away", l).msg)).size).toBe(6);
    const warWalkOk = ALL_LANGS.map((l) => resolveBiddingWar(pro, "walk_away", l));
    expect(warWalkOk.every((r) => r.ok)).toBe(true);
    expect(new Set(warWalkOk.map((r) => r.msg)).size).toBe(6);
  });

  it("localizes Pick'Em toast/log, CLIP VIRAL posts, highlight label, Match/Anti-Tilt badge, HltvTab tags, CompsTab labels & Contracts labels while keeping mercatoEngine < 2,000 l.", () => {
    expect(mercatoEngineRaw.split(/\r?\n/).length).toBeLessThan(2000);
    expect(hltvTabRaw.split(/\r?\n/).length).toBeLessThan(1600);
    expect(appRaw).toContain("Pick'Em Medal unlocked:");
    expect(appRaw).toContain("ВИРУСНЫЙ КЛИП");
    expect(appRaw).not.toContain("notify(`Médaille Pick'Em obtenue");
    expect(appRaw).not.toContain("label: `${kind} sur ${record.map}");
    expect(chemistryCardRaw).toContain('ru: "Анти-тильт"');
    expect(chemistryCardRaw).toContain('es: "Partido"');
    expect(compsTabRaw).not.toContain("REGION_LABELS");
    expect(compsTabRaw).toContain("getRegionLabel(");
    expect(compsTabRaw).toContain("getMajorCoinTierLabel(");
    expect(hltvTabRaw).toContain('de: "GERÜCHT"');
    expect(hltvTabRaw).toContain("majorCoin.tierLabel");
    expect(contractsTabRaw).not.toContain("Attitude {attitudeScore}%");
    expect(contractsHeaderRaw).not.toContain("Coach: {evalInfo.label}");
  });

  it("keeps pre-alpha locks, zero .reverse(), and syncs 2026-12-27-r103", () => {
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(startScreenRaw).toContain('const isCoachRole = r.id === "Coach";');
    expect(startScreenRaw).toContain('id="cs2-challenge"');
    expect(startScreenRaw).toContain("disabled={true}");
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const m = PATCH_REVISION.match(/^\d{4}-\d{2}-\d{2}-r(\d+)$/);
    expect(m && Number(m[1]) >= 103).toBe(true);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      const sm = (PATCH_NOTES[0]!.summary[l] ?? "").match(/r91–r(\d+)/);
      expect(sm && Number(sm[1]) >= 103).toBe(true);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
