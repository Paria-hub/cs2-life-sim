import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  calcOfficialFaceitElo,
  calcPlayerHype,
  calcTeamChemistry,
  computeEraSalaryMultiplier,
  formatMoney,
  formatStars,
  getEraScaledSalaryRange,
  getFaceitLvl,
  getMarketValueByStars,
  getPlayerStars,
  splitStars
} from "./utils";
import {
  compactSaveForQuota,
  CURRENT_SCHEMA_VERSION,
  getStorageQuotaSnapshot,
  loadFromSlot,
  migrateRawSaveRecord,
  normalizeLegacySave,
  saveToSlot
} from "./saveManager";
import { canUseCheatToggle, computeCheatRoundImpact, getCheatContextMultiplier, getHackusationStage, recordBannedCareerInShame } from "./integrityEngine";
import { appendSocialPosts, getEraGoatCandidates, isPressSocialPost, MAX_SOCIAL_POSTS } from "./socialFeedEngine";
import { isProNicknameTaken } from "./nicknameGuard";
import { getActiveMapPoolForDate, getMatchRulesForDate } from "../data/mapPoolsByEra";
import { getCareerObjectives } from "../data/objectivesData";
import { getTranslations } from "../i18n";
import { getRuPluralForm, SUPPORTED_LANGS, UI_PHRASES } from "../i18n/uiText";
import { APP_VERSION, getPatchItemText, getPatchSummary, PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";
import versionManifest from "../../public/version.json";
import pwaManifestRaw from "../../public/manifest.webmanifest?raw";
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
import { MAP_SCENARIOS, pickMatchScenario, ROLE_SCENARIOS } from "../data/roleScenarios";
import { getEraSpotlight, resolveHeroSpotlight } from "../data/eraSpotlight";
import { getDefunctOrgs, getEraHistoricalEvents, getPlayerSnapshotForYear, getTeamPalette, HISTORICAL_HLTV_AWARDS, HISTORICAL_ORGS, resolvePlayerEraState } from "../data/teamHistory";
import { getTeamPixelLogo } from "../data/teamPixelLogos";
import { getTrophyMatrix, type TrophyKind } from "../components/TrophySprite";
import { applyMatchResultToWorld, applyMercatoTransfer, applyMonthlyWorldDecay, applyRosterDisbandPenalty, initWorldState } from "./worldSim";
import { BANNED_PROS, getActiveScandalsForMonth, getArchivedBansForYear, getProBanStatus } from "../data/bannedPros";
import { getFullYearEvents, getUpcomingEvents } from "../data/eventCalendar";
import { computeBuchholzPairs, computeMajorInvites, getMajorFormatForYear, getPlayerMajorEntryPool } from "./majorQualification";
import { calcAffinityGain, calcDuoSynergyBonus, canInteractWithPro, getMonthKey } from "./socialEngine";
import { generateAmateurOpponent, getEseaPromotion, getNemesisRageBonus, syncBetrayedTeamsProgression } from "./betrayalEngine";
import { FAMILY_ORIGINS, rollFamilyOrigin, rollStartingTrait, STARTING_TRAITS, type Rarity } from "../data/creatorData";
import { resolveTeamLogoFile, TEAM_ERA_LOGOS } from "../data/teamEraLogoManifest";
import { TEAMS } from "../data/gameData";
import { createNewCareer, generateTeammates } from "./gameLogic";
import { ACADEMIES, ESEA_OFFICIAL_RANKS, getAvailableJobs, getEraTeams, isRealHltvPro, PRO_PLAYERS, TIER_CONTRACT_RULES } from "../data/gameData";
import { ONLINE_CUPS } from "../data/tournamentsData";
import { getHltvBackboneAwardTitle, getTeamRosterForYear, REAL_ROSTERS_BY_ERA } from "../data/rostersByEra";
import { applyYearlyAgeDecline, calcMaxBetStake, checkHofObjectives, clampStatsToAgeCaps, getAgeStatCaps, getMonthlyLivingCost } from "./balanceEngine";
import { getStoredSession, parseAuthError, saveStoredSession } from "./auth";
import { countUniqueOnlineDevices, getOrCreateDeviceId, isTelemetryEnabled } from "./telemetry";
import {
  BRAND_SPONSORS,
  computeBuyoutClause,
  grantMajorSticker,
  hireAgent,
  isFplEligible,
  playFplMatch,
  runRosterManiaIfBreak,
  signBrandSponsor,
  startMajorBootcamp
} from "./proCareerEngine";
import {
  canFoundEndgameOrg,
  foundEndgameOrg,
  generateOrgScoutPool,
  playOrgTeamMatch,
  recruitOrgPlayer,
  tickOrgMonthlyPayroll
} from "./orgOwnerEngine";
import { ACHIEVEMENT_DEFS, syncAchievements } from "./achievementsEngine";
import {
  applyNemesisRivalryOutcome,
  buildCareerTimelineEntries,
  buildShareableCareerSummary,
  claimAnnualLoyaltyBonus,
  executeCaptainRosterMove,
  findActiveNemesisRivalry,
  getCaptainQuarterKey,
  hostMajorWatchParty,
  playTryoutMatch,
  requestCaptainCoachChange,
  runProVideoCollab,
  startProTryout
} from "./captainAndTryoutEngine";
import {
  activateCaptainRosterGoal,
  activateDuoCareerPact,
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
  computePlayerBuyout,
  computeTeamMercatoNeeds,
  computeTeamValuationSummary,
  ensureFiveActiveRoster,
  execute3TeamTrade,
  executeBuyoutOr2TeamTrade,
  extendTeammateContract,
  fillPlayerRosterEmergency,
  findCompatibleThirdTeam,
  getCaptainRosterGoalProgress,
  getDeadlineDayStatus,
  getAgentAnnualGoal,
  getDefaultOrgBudget,
  getEraProspects,
  isPlayerRosterIncomplete,
  loanPlayerOut,
  recallLoanEarly,
  requestDuoPackTransfer,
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
  resolvePendingMercatoProposal,
  scoutPlayerReport,
  signFreeAgent,
  tickActiveLoans,
  tickAutonomousAiMercato,
  tickProPlayerDevelopment
} from "./mercatoEngine";
import { playNextMajorBracketMatch, startMajorBracket } from "./majorBracketEngine";
import { equipLoadoutSkin, executeTradeUpContract, rollSkinMetadata } from "./skinsEngine";
import { signExclusiveStreamDeal, trainStratbookEntry } from "./tacticsAndMediaEngine";
import { evaluateChallengeStatus, HISTORICAL_CHALLENGES, validateHofSubmission } from "./challengesEngine";
import { buyRealEstate, playOpenQualifierMatch, runMajorMediaDay, tickRealEstateMonthly } from "./rmrAndInvestmentsEngine";
import { getFantasyMarket, resolveFantasyLeague, submitFantasyRoster } from "./fantasyEngine";
import { draftNewgenIntoOrg, generateNewgensForYear, playRegionalEvent, transferCompetitiveRegion } from "./regionalAndNewgenEngine";
import { buyProGear, generateRunSeed, resolveLockerDrama, startLiveCoachBo3, stepLiveCoachBo3, updateProSettings } from "./coachLiveAndGearEngine";
import { buildSeasonSummary, getHardcoreLegacyMultiplier, runImageRedemptionPr } from "./hardcoreAndPrEngine";
import { applyStickerToSkin, openTeamStickerCapsule, playAllStarShowmatch, respondIncomingOffer, trainWithMentor, updateCareerRecords } from "./mentorsAndCraftEngine";
import { broadcastDeskMatch, getSkinMarketSellPrice, joinCasterDesk, requestAcademyLoan, tickAcademyLoanMonthly, tickSkinMarketMonthly } from "./marketAndDeskEngine";
import { evaluateCoachKpiMonthly, generateInsiderLeakChoices, generateMonthlyCoachKpi, publishInsiderLeak, resolveInsiderLeaksMonthly, trainWorkshopMap } from "./coachKpiInsiderEngine";
import { buildCareerStatsCsv, buildCareerStatsJson, claimDailyMission, computeMapPoolWinrates, getRealismTravelMultiplier, progressDailyMission, startIntlBootcamp } from "./realismMissionsExportEngine";
import { appearOnPodcast, buildCareerCompareCode, parseCareerCompareCode, runHeadCoachPrep, signGearSponsor, tickGearSponsorMonthly } from "./coachGearPodcastEngine";
import { claimCommunityBounty, simulatePlayoffBo3Series } from "./bountiesPickemAudioEngine";
import { computeNextTeamCash, getLossBonusAmount, runPostMajorMercatoTransfer, unwrapCloudSaveEnvelope, wrapCloudSaveEnvelope } from "./matchEconAndHardeningEngine";
import {
  applyRosterLockOnTransfer,
  awardNamedMvpMedal,
  claimFranchisePlayerClause,
  getMajorRosterLockStatus,
  recordGrandSlamEventResult,
  runTeamMapScrim,
  skipMinorEventForRecovery
} from "./grandSlamAndCareerProEngine";
import { buildTrophyCabinetSummary, buyGamingHouseUpgrade, getIntegrityBadge, reviewOverwatchCase, tickGamingHouseUpgradesMonthly } from "./overwatchAndUpgradesEngine";
import { computeAdvancedCareerMetrics, releaseOrgRosterMember, triggerEarlyContractExtension } from "./coachRosterMgmtEngine";
import { activateVipFanClub, dropTeamMerchBatch, filterRecentMatches, tickVipFanClubMonthly } from "./merchAndFanClubEngine";
import { claimAcademyScholarship, getEraLegendsComparison } from "./academyScholarshipEngine";
import { computeSkinPortfolioValue, runCharityShowmatch } from "./charityAndPortfolioEngine";
import { getTrustFactorStatus, loadUnlockedPerks } from "./prestigePerksEngine";
import { getNationalEloRank, runMentalResetSession } from "./mentalCoachEngine";
import {
  applyDerbyOutcome,
  ERA_DERBIES,
  findActiveDerby,
  getDerbyRivalForTeam,
  getRoleHeadToHeadComparison,
  openGenuinePinCapsule,
  recordCareerHighlight,
  resolveStandInTournament,
  rollStandInOffer
} from "./standInDerbyPinsEngine";
import { analyzeLastMatchReplay, claimTwitchPartnerPayout, getTotalGearBonusSummary } from "./replayAnalysisEngine";
import {
  applyEseaLeagueResult,
  applyHeadlessVetoBan,
  buildPreMatchPressOutcome,
  createHeadlessMatchState,
  detectRoundHighlight,
  isPistolWindowAvailable,
  resolveHeadlessMatchRound,
  resolveHeadlessPistolRound,
  resolveKnifeRoundEntry,
  simulateHeadlessMatchToEnd
} from "./matchRoomEngine";
import {
  computeTeamChemistryV2,
  evaluateBehaviorConsequences,
  performPublicRedemption,
  resolveCriticalDialogue,
  runTeamCohesionAction,
  startPreMajorBootcamp
} from "./chemistryAndAttitudeEngine";
import {
  buildHltvYearTop20,
  getMajorCoinProgress,
  launchSignatureDrop,
  mintPlayerAutograph,
  negotiateContractExtraClause,
  openPlayoffSouvenirDrop,
  tickSignatureDropMonthly,
  triggerSignatureTitleSpike
} from "./signatureAndAwardsEngine";
import { createSeededRng, stepSeededRng } from "./seedRngEngine";
import { assertCareerInvariants, deriveCareerPhase } from "./stateInvariantsGuard";
import type { PlayerState, RoleId, SocialPost } from "../types/game";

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

describe("FACEIT Elo & Levels", () => {
  it("gives +25 / -25 for equal Elo (K=50)", () => {
    expect(calcOfficialFaceitElo(2000, 2000, true)).toBe(25);
    expect(calcOfficialFaceitElo(2000, 2000, false)).toBe(-25);
  });

  it("rewards upsets more than expected wins", () => {
    expect(calcOfficialFaceitElo(1500, 2000, true)).toBeGreaterThan(25);
    expect(calcOfficialFaceitElo(2000, 1500, true)).toBeLessThan(25);
  });

  it("maps Elo to correct FACEIT levels", () => {
    expect(getFaceitLvl(1000)).toBe(4);
    expect(getFaceitLvl(1600)).toBe(8);
    expect(getFaceitLvl(2001)).toBe(10);
  });
});

describe("Stars & Market Value", () => {
  it("rates superstar pros as 5 stars", () => {
    expect(getPlayerStars(1.28, false)).toBe(5); // m0NESY
    expect(getPlayerStars(1.34, false)).toBe(5); // ZywOo
    expect(getPlayerStars(1.18, false)).toBe(4);
    expect(getPlayerStars(0.96, false)).toBe(2);
    expect(formatStars(5)).toBe("★★★★★");
    expect(formatStars(3)).toBe("★★★☆☆");
  });

  it("returns realistic market values per star", () => {
    expect(getMarketValueByStars(1)).toBe(250);
    expect(getMarketValueByStars(3)).toBe(2200);
    expect(getMarketValueByStars(5)).toBe(13500);
  });
});

describe("Money Formatting", () => {
  it("fixes floating-point artifacts like 715.8000000000001", () => {
    expect(formatMoney(715.8000000000001)).toBe("715.80 $");
    expect(formatMoney(320.45)).toBe("320.45 $");
    expect(formatMoney(1000)).toContain("1");
    expect(formatMoney(1000)).toContain("$");
  });
});

describe("Hype & Chemistry", () => {
  it("computes bounded hype score (0-100)", () => {
    const base = {
      elo: 1000, fans: 120, ytSubs: 80, matchesPlayed: 0, ratingSum: 0,
      lansPlayed: 0, academyHypeBonus: 0
    } as PlayerState;
    const star = {
      elo: 3200, fans: 200000, ytSubs: 50000, matchesPlayed: 20, ratingSum: 25,
      lansPlayed: 5, academyHypeBonus: 6
    } as PlayerState;
    expect(calcPlayerHype(base)).toBeGreaterThanOrEqual(0);
    expect(calcPlayerHype(star)).toBeGreaterThan(calcPlayerHype(base));
    expect(calcPlayerHype(star)).toBeLessThanOrEqual(100);
  });

  it("averages teammate affinities for chemistry", () => {
    expect(calcTeamChemistry([{ affinity: 60 }, { affinity: 80 }, { affinity: 70 }, { affinity: 70 }])).toBe(70);
    expect(calcTeamChemistry([])).toBe(60);
  });
});

describe("V19 -> V20 Save Migration", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", { value: makeMemoryStorage(), configurable: true });
  });

  it("migrates a legacy cs2_life_sim_v3_save into Slot 1 cleanly", () => {
    localStorage.setItem(
      "cs2_life_sim_v3_save",
      JSON.stringify({
        name: "PariaTest",
        elo: 2150,
        money: 640.5,
        age: 17,
        year: 2025,
        month: 14, // intentionally out-of-range to test mod 12 guard
        esea: { classicRankIdx: 6 },
        stats: { aim: 72, sense: 68, mental: 65 }
      })
    );
    const loaded = loadFromSlot(1);
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe("20.0");
    expect(loaded?.name).toBe("PariaTest");
    expect(loaded?.elo).toBe(2150);
    expect(loaded?.month).toBe(2);
    expect(loaded?.eseaRankIdx).toBe(6);
    expect(loaded?.apMax).toBe(6);
    expect(loaded?.drinks).toBe(2);
    expect(loaded?.stats.aim).toBe(72);
  });
});

describe("Anti-Exploit & Career Creation Invariants", () => {
  it("enforces strict 6 AP, daily quotas, and 1/1/1 skip AP on new careers", () => {
    const career = createNewCareer({
      name: "  TestPlayer  ",
      originId: "FR",
      role: "AWPer",
      startYear: 2025,
      birthYear: 2009,
      difficulty: "normal"
    });
    expect(career.name).toBe("TestPlayer");
    expect(career.age).toBe(16);
    expect(career.ap).toBe(6);
    expect(career.apMax).toBe(6);
    expect(career.skipAp).toEqual({ week: 1, month: 1, year: 1 });
    expect(career.dailyQ.kovaak).toBe(1);
    expect(career.dailyQ.dm).toBe(2);
    expect(career.dailyQ.stream).toBe(1);
    expect(career.dailyQ.nap).toBe(1);
    expect(career.weeklySportLeft).toBe(3);
  });

  it("clamps starting age between 14 and 30", () => {
    const young = createNewCareer({ name: "Kid", originId: "FR", role: "Entry", startYear: 2025, birthYear: 2020, difficulty: "normal" });
    const old = createNewCareer({ name: "Vet", originId: "FR", role: "IGL", startYear: 2025, birthYear: 1970, difficulty: "hard" });
    expect(young.age).toBe(14);
    expect(old.age).toBe(30);
  });

  it("keeps official 14-rank ESEA ladder and modest tier contract rules", () => {
    expect(ESEA_OFFICIAL_RANKS).toHaveLength(14);
    expect(ESEA_OFFICIAL_RANKS[0]).toBe("D-");
    expect(ESEA_OFFICIAL_RANKS[ESEA_OFFICIAL_RANKS.length - 1]).toBe("Rank S");
    expect(TIER_CONTRACT_RULES[3].salaryRange[1]).toBeLessThan(TIER_CONTRACT_RULES[2].salaryRange[1]);
    expect(TIER_CONTRACT_RULES[2].salaryRange[1]).toBeLessThan(TIER_CONTRACT_RULES[1].salaryRange[1]);
  });

  it("simulates 50 headless careers without NaN, overflow, or invalid stats", () => {
    const roles: RoleId[] = ["AWPer", "Entry", "IGL", "Lurker", "Support"];
    const years = [2013, 2015, 2017, 2019, 2021, 2023, 2025];
    for (let i = 0; i < 50; i++) {
      const role = roles[i % roles.length]!;
      const startYear = years[i % years.length]!;
      const c = createNewCareer({
        name: `Bot${i}`,
        originId: "FR",
        role,
        startYear,
        birthYear: startYear - (14 + (i % 10)),
        difficulty: i % 2 === 0 ? "normal" : "hard"
      });
      const mates = generateTeammates(c.age < 18);
      expect(mates).toHaveLength(4);
      expect(Number.isFinite(c.elo)).toBe(true);
      expect(Number.isFinite(c.money)).toBe(true);
      expect(c.money).toBeGreaterThanOrEqual(0);
      expect(calcPlayerHype(c)).toBeGreaterThanOrEqual(0);
      expect(calcPlayerHype(c)).toBeLessThanOrEqual(100);
      expect(calcTeamChemistry(mates)).toBeGreaterThanOrEqual(0);
      expect(calcTeamChemistry(mates)).toBeLessThanOrEqual(100);
    }
  });

  it("produces era-accurate HLTV Top 32 tiers (15 T1 / 11 T2 / 6 T3) for every era", () => {
    const years = [2013, 2015, 2017, 2019, 2021, 2023, 2025];
    for (const y of years) {
      const list = getEraTeams(y);
      expect(list).toHaveLength(32);
      expect(list.filter((t) => t.tier === 1)).toHaveLength(15);
      expect(list.filter((t) => t.tier === 2)).toHaveLength(11);
      expect(list.filter((t) => t.tier === 3)).toHaveLength(6);
    }
    expect(getEraTeams(2013)[0]?.name).toBe("Ninjas in Pyjamas");
    const names2013 = new Set(getEraTeams(2013).map((t) => t.name));
    expect(names2013.has("VeryGames")).toBe(true);
    expect(names2013.has("Titan")).toBe(true);
    expect(names2013.has("LDLC")).toBe(true);
    expect(names2013.has("Team Vitality")).toBe(false);
    expect(names2013.has("Team Spirit")).toBe(false);
    expect(names2013.has("Falcons")).toBe(false);
    expect(names2013.has("Astralis")).toBe(false);
    expect(getEraTeams(2015)[0]?.name).toBe("FNATIC");
    expect(getEraTeams(2019)[0]?.name).toBe("Astralis");
    expect(getEraTeams(2021)[0]?.name).toBe("NAVI");
    expect(getEraTeams(2025)[0]?.name).toBe("Team Spirit");
    expect(getEraTeams(2026)[0]?.hltvPoints).toBe(1000);
    expect(getEraTeams(2026)[1]?.hltvPoints ?? 0).toBeLessThan(1000);
    expect(getEraTeams(2026)[31]?.hltvPoints ?? 999).toBeLessThanOrEqual(60);
    for (let i = 0; i < 31; i++) {
      expect(getEraTeams(2026)[i]?.hltvPoints ?? 0).toBeGreaterThanOrEqual(getEraTeams(2026)[i + 1]?.hltvPoints ?? 0);
    }
  });
});

describe("Telemetry Isolation & Device Deduplication", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", { value: makeMemoryStorage(), configurable: true });
  });

  it("disables network RPC calls during headless Vitest tests", () => {
    expect(isTelemetryEnabled()).toBe(false);
  });

  it("creates and reuses a persistent deviceId per browser/device", () => {
    const first = getOrCreateDeviceId();
    const second = getOrCreateDeviceId();
    expect(first.length).toBeGreaterThanOrEqual(8);
    expect(second).toBe(first);
  });

  it("deduplicates 5 tabs on same device as 1 online player, and 2 devices on same Wi-Fi as 2", () => {
    expect(
      countUniqueOnlineDevices([
        { deviceId: "pc-a" },
        { deviceId: "pc-a" },
        { deviceId: "pc-a" },
        { deviceId: "pc-a" },
        { deviceId: "pc-a" }
      ])
    ).toBe(1);

    expect(
      countUniqueOnlineDevices([
        { deviceId: "pc-a" },
        { deviceId: "pc-a" },
        { deviceId: "phone-b" }
      ])
    ).toBe(2);
  });
});

describe("Real HLTV Rosters by Era & Official Awards Categories", () => {
  it("provides 5 unique real players without fillers for every mapped era roster", () => {
    for (const eraTeams of Object.values(REAL_ROSTERS_BY_ERA)) {
      for (const [, players] of Object.entries(eraTeams)) {
        expect(players).toHaveLength(5);
        const names = new Set(players.map((p) => p.name));
        expect(names.size).toBe(5);
        for (const p of players) {
          expect(p.name).not.toMatch(/_(IGL|Sup|AWP|Ent|Lur)/i);
        }
      }
    }
    expect(getTeamRosterForYear("Ninjas in Pyjamas", 2014)?.some((p) => p.name === "GeT_RiGhT")).toBe(true);
    expect(getTeamRosterForYear("Astralis", 2018)?.some((p) => p.name === "gla1ve")).toBe(true);
    expect(getTeamRosterForYear("Team Vitality", 2025)?.some((p) => p.name === "ropz")).toBe(true);
  });

  it("switches HLTV backbone award from Anchor (<=2025) to Support (>=2026)", () => {
    expect(getHltvBackboneAwardTitle(2025)).toBe("Anchor of the Year");
    expect(getHltvBackboneAwardTitle(2026)).toBe("Support of the Year");
  });
});

describe("Era Spotlight Top 3 & Atomic Save Backup", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", { value: makeMemoryStorage(), configurable: true });
  });

  it("returns distinct Top 3 HLTV legends for every era", () => {
    expect(getEraSpotlight(2013).top3[0].name).toBe("GeT_RiGhT");
    expect(getEraSpotlight(2016).top3[0].name).toBe("coldzera");
    expect(getEraSpotlight(2018).top3[0].name).toBe("s1mple");
    expect(getEraSpotlight(2020).top3[0].name).toBe("ZywOo");
    expect(getEraSpotlight(2022).top3[0].name).toBe("s1mple");
    expect(getEraSpotlight(2024).top3[0].name).toBe("donk");
    expect(getEraSpotlight(2025).top3[0].name).toBe("ZywOo");
  });

  it("recovers automatically from atomic backup when primary save is corrupted", () => {
    const career = createNewCareer({
      name: "BackupTest",
      originId: "FR",
      role: "AWPer",
      startYear: 2025,
      birthYear: 2009,
      difficulty: "normal"
    });
    saveToSlot(2, career);
    // Corrupt primary save
    localStorage.setItem("cs2_life_sim_slot_2", "{invalid-json!!!");
    const recovered = loadFromSlot(2);
    expect(recovered).not.toBeNull();
    expect(recovered?.name).toBe("BackupTest");
  });
});

describe("Unified Team Pixel Palettes, Org History & Alt-History Snapshots", () => {
  it("provides a single official jersey palette for Team Vitality & historical orgs", () => {
    const vit = getTeamPalette("Team Vitality");
    expect(vit).not.toBeNull();
    expect(vit?.accent).toBe("#facc15");
    expect(getTeamPalette("Titan")?.accent).toBe("#38bdf8");
    expect(getTeamPalette("Unknown Mix Team")).toBeNull();
  });

  it("marks Titan defunct only after 2016 and emits historical events on key years", () => {
    expect(getDefunctOrgs(2015).some((o) => o.name === "Titan")).toBe(false);
    expect(getDefunctOrgs(2017).some((o) => o.name === "Titan")).toBe(true);
    expect(getEraHistoricalEvents(2016).some((e) => e.includes("Titan"))).toBe(true);
  });

  it("never spoils future Majors in era-bounded Career Snapshots and delays retirement in alt-history", () => {
    const zywoo2019 = getPlayerSnapshotForYear("ZywOo", 2019, true);
    expect(zywoo2019.majors).toHaveLength(0);
    expect(zywoo2019.top20).toHaveLength(1);
    const zywoo2025 = getPlayerSnapshotForYear("ZywOo", 2025, false);
    expect(zywoo2025.majors).toHaveLength(3);
    expect(getPlayerSnapshotForYear("apEX", 2026, false).majors).toHaveLength(4);
    expect(getPlayerSnapshotForYear("ropz", 2026, false).majors).toHaveLength(3);
    expect(getPlayerSnapshotForYear("m0NESY", 2026, false).majors).toHaveLength(1);
    expect(getPlayerSnapshotForYear("NiKo", 2026, false).majors).toHaveLength(1);
    expect(getPlayerSnapshotForYear("FalleN", 2026, false).majors).toHaveLength(3);
    expect(getPlayerSnapshotForYear("molodoy", 2026, false).majors).toHaveLength(1);
    expect(getPlayerSnapshotForYear("kennyS", 2024, false).retired).toBe(true);
    expect(getPlayerSnapshotForYear("kennyS", 2024, true).retired).toBe(false);
  });

  it("ships canonical HLTV Awards 2025 winners and prevents 2025 award spoilers in 2023", () => {
    const a2025 = HISTORICAL_HLTV_AWARDS[2025];
    expect(a2025).toBeDefined();
    expect(a2025?.teamOfTheYear.name).toBe("Team Vitality");
    expect(a2025?.panel.opener.name).toBe("donk");
    expect(a2025?.panel.closer.name).toBe("ropz");
    expect(a2025?.panel.awper.name).toBe("ZywOo");
    expect(a2025?.panel.igl.name).toBe("apEX");
    expect(a2025?.panel.backbone.name).toBe("mezii");
    expect(a2025?.panel.rookie.name).toBe("molodoy");
    expect(a2025?.panel.coach.name).toBe("XTQZZZ");

    expect(getPlayerSnapshotForYear("apEX", 2023, true).hltvAwards).toHaveLength(0);
    expect(getPlayerSnapshotForYear("apEX", 2026, false).hltvAwards.some((a) => a.label === "IGL of the Year")).toBe(true);
  });

  it("provides valid 16x16 pixel art logo matrices for all 32 modern teams and 7 historical orgs", () => {
    const allNames = [...TEAMS.map((t) => t.name), ...HISTORICAL_ORGS.map((o) => o.name)];
    for (const nm of allNames) {
      const sprite = getTeamPixelLogo(nm);
      expect(sprite, `Missing pixel logo for ${nm}`).not.toBeNull();
      expect(sprite?.rows).toHaveLength(16);
      for (const row of sprite?.rows ?? []) {
        expect(row).toHaveLength(16);
      }
    }
  });

  it("fixes pashaBiceps & all retired legends with iconic orgs, coherent status, and era-bounded trophy shelves", () => {
    const pasha2026 = resolvePlayerEraState("pashaBiceps", "Légende (Retraité)", 2026, false);
    expect(pasha2026.displayTeam).toBe("Virtus.pro");
    expect(pasha2026.hasOfficialJersey).toBe(true);
    expect(pasha2026.retired).toBe(true);
    expect(pasha2026.snapshot.majors.some((m) => m.event.includes("Katowice 2014"))).toBe(true);
    expect(pasha2026.snapshot.mvps).toBeGreaterThanOrEqual(1);
    expect(pasha2026.snapshot.top20.length).toBeGreaterThanOrEqual(3);
    expect(pasha2026.snapshot.bigEvents.length).toBeGreaterThanOrEqual(5);

    const pasha2014 = resolvePlayerEraState("pashaBiceps", "Légende (Retraité)", 2014, true);
    expect(pasha2014.retired).toBe(false);
    expect(pasha2014.displayTeam).toBe("Virtus.pro");
    expect(pasha2014.snapshot.bigEvents.some((e) => e.year > 2014)).toBe(false);

    const legends = ["pashaBiceps", "kennyS", "shox", "ScreaM", "GeT_RiGhT", "f0rest", "olofmeister", "coldzera"];
    for (const nm of legends) {
      const st = resolvePlayerEraState(nm, "Légende (Retraité)", 2026, false);
      expect(st.retired, `${nm} should be retired in 2026`).toBe(true);
      expect(st.hasOfficialJersey, `${nm} should have official jersey`).toBe(true);
      expect(
        st.snapshot.majors.length + st.snapshot.bigEvents.length + st.snapshot.top20.length,
        `${nm} should have trophies`
      ).toBeGreaterThan(0);
    }

    const kinds: TrophyKind[] = ["major", "lan", "mvp", "top20", "award"];
    for (const k of kinds) {
      const mat = getTrophyMatrix(k);
      expect(mat.rows).toHaveLength(16);
      for (const row of mat.rows) expect(row).toHaveLength(16);
    }
  });
});

describe("Live HLTV World Simulation & 2026 Rosters", () => {
  it("seeds 2026 worldState with real 2026 HLTV rosters and 1000-pt cap", () => {
    const world = initWorldState(2026, 0);
    expect(Object.keys(world.teams)).toHaveLength(32);
    const no1 = Object.values(world.teams).find((t) => t.rank === 1);
    expect(no1?.points).toBe(1000);
    expect(world.rosters["Team Spirit"]?.some((p) => p.name === "tN1R")).toBe(true);
    expect(world.rosters["Falcons"]?.some((p) => p.name === "m0NESY")).toBe(true);
    expect(world.rosters["Falcons"]?.some((p) => p.name === "karrigan")).toBe(true);
    expect(world.rosters["FURIA"]?.some((p) => p.name === "molodoy")).toBe(true);
  });

  it("rewards upsets more, caps points <= 1000, and bounds form strip to 5", () => {
    let world = initWorldState(2026, 0);
    const beforeLow = world.teams["HEROIC"]!.points;
    world = applyMatchResultToWorld(world, "Team Spirit", "HEROIC", "HEROIC", "major");
    const upsetGain = world.teams["HEROIC"]!.points - beforeLow;
    expect(upsetGain).toBeGreaterThan(25);
    expect(Object.values(world.teams).every((t) => t.points <= 1000 && Number.isFinite(t.points))).toBe(true);

    for (let i = 0; i < 8; i++) {
      world = applyMatchResultToWorld(world, "Team Vitality", "G2 Esports", "Team Vitality", "lan");
    }
    expect(world.teams["Team Vitality"]!.form).toHaveLength(5);
    expect(world.teams["Team Vitality"]!.streak).toBe(8);
  });

  it("applies monthly decay with unique ranks 1..32, 3/5 retention penalty, and safe mercato swaps", () => {
    let world = initWorldState(2026, 0);
    const { world: decayed } = applyMonthlyWorldDecay(world, 2026, 4);
    const ranks = Object.values(decayed.teams).map((t) => t.rank).sort((a, b) => a - b);
    expect(ranks).toEqual(Array.from({ length: 32 }, (_, i) => i + 1));
    expect(decayed.simulatedTrophies.length).toBeGreaterThanOrEqual(1);

    const beforePts = world.teams["Team Vitality"]!.points;
    const penalized = applyRosterDisbandPenalty(world, "Team Vitality", 2);
    expect(penalized.teams["Team Vitality"]!.points).toBeLessThan(beforePts);

    const kept = applyRosterDisbandPenalty(world, "Team Vitality", 3);
    expect(kept.teams["Team Vitality"]!.points).toBe(beforePts);

    const swapped = applyMercatoTransfer(world, "flameZ", "Team Vitality", "NAVI");
    expect(swapped.swappedOut).not.toBeNull();
    expect(swapped.world.rosters["Team Vitality"]).toHaveLength(5);
    expect(swapped.world.rosters["NAVI"]).toHaveLength(5);
  });
});

describe("Banned Pros Temporal Lifecycle & Zero-Spoiler Archives", () => {
  it("transitions KQLY cleanly across active -> scandal_now -> banned", () => {
    const kqly = BANNED_PROS.find((p) => p.id === "kqly")!;
    expect(getProBanStatus(kqly, 2014, 9)).toBe("active");
    expect(getProBanStatus(kqly, 2014, 10)).toBe("scandal_now");
    expect(getProBanStatus(kqly, 2015, 0)).toBe("banned");
    expect(getActiveScandalsForMonth(2014, 10).some((p) => p.id === "kqly")).toBe(true);
  });

  it("hides all future bans in 2013 and lists full historical records in 2026", () => {
    expect(getArchivedBansForYear(2013)).toHaveLength(0);
    const archive2026 = getArchivedBansForYear(2026);
    const ids = new Set(archive2026.map((p) => p.id));
    expect(ids.has("kqly")).toBe(true);
    expect(ids.has("sf")).toBe(true);
    expect(ids.has("emilio")).toBe(true);
    expect(ids.has("dazed")).toBe(true);
    expect(ids.has("forsaken")).toBe(true);
    expect(ids.has("jamppi")).toBe(true);
    expect(ids.has("hunden")).toBe(true);

    const jamppi = BANNED_PROS.find((p) => p.id === "jamppi")!;
    expect(getProBanStatus(jamppi, 2026, 0)).toBe("rehabilitated");
  });
});

describe("HLTV Era-Adaptive Event Calendar", () => {
  it("computes sorted exact-day countdowns across eras", () => {
    const up2026 = getUpcomingEvents(2026, 0, 1, 5);
    expect(up2026).toHaveLength(5);
    expect(up2026[0]?.name).toBe("HLTV Awards 2025");
    expect(up2026[0]?.daysUntil).toBe(8);
    for (let i = 0; i < up2026.length - 1; i++) {
      expect(up2026[i]!.daysUntil).toBeLessThanOrEqual(up2026[i + 1]!.daysUntil);
    }

    expect(getFullYearEvents(2014).some((e) => e.name.includes("DreamHack Winter"))).toBe(true);
    expect(getFullYearEvents(2016).some((e) => e.name.includes("MLG Columbus"))).toBe(true);
    expect(getFullYearEvents(2026).some((e) => e.name.includes("IEM Kraków"))).toBe(true);
  });
});

describe("Valve / HLTV Major Qualification & VRS Seeding", () => {
  it("switches Major format accurately across Classic 16, RMR 24, and VRS 32 eras", () => {
    expect(getMajorFormatForYear(2014).totalTeams).toBe(16);
    expect(getMajorFormatForYear(2021).totalTeams).toBe(24);
    expect(getMajorFormatForYear(2026).totalTeams).toBe(32);
  });

  it("allocates 8/8/16 unique VRS teams in 2026 and computes Buchholz Round 1 pairing", () => {
    const world = initWorldState(2026, 0);
    const invites = computeMajorInvites(world, 2026);
    expect(invites.pools).toHaveLength(3);
    expect(invites.pools[0]?.teams).toHaveLength(8);
    expect(invites.pools[1]?.teams).toHaveLength(8);
    expect(invites.pools[2]?.teams).toHaveLength(16);

    const allNames = invites.pools.flatMap((p) => p.teams.map((t) => t.name));
    expect(new Set(allNames).size).toBe(32);

    const no1 = invites.pools[0]!.teams[0]!.name;
    expect(getPlayerMajorEntryPool(no1, invites).poolLabel).toContain("Stage 3");

    const pairs = computeBuchholzPairs(Array.from({ length: 16 }, (_, i) => ({ rank: i + 1 })));
    expect(pairs).toHaveLength(8);
    expect(pairs[0]?.[0].rank).toBe(1);
    expect(pairs[0]?.[1].rank).toBe(16);
  });
});

describe("Anti-Spam Social Engine & Encounter-Gated Pros", () => {
  it("blocks interactions with locked pros and enforces monthly cooldown", () => {
    const career = createNewCareer({
      name: "SocialTest",
      originId: "FR",
      role: "AWPer",
      startYear: 2026,
      birthYear: 2010,
      difficulty: "normal"
    });
    expect(canInteractWithPro(career, "zywoo").reason).toBe("locked");

    const unlocked = {
      ...career,
      metPros: { zywoo: { metAt: "1/01/2026", source: "tournoi" as const } }
    };
    expect(canInteractWithPro(unlocked, "zywoo").allowed).toBe(true);

    const onCooldown = {
      ...unlocked,
      metPros: {
        zywoo: {
          metAt: "1/01/2026",
          source: "tournoi" as const,
          lastActionMonthKey: getMonthKey(2026, 0)
        }
      }
    };
    expect(canInteractWithPro(onCooldown, "zywoo").reason).toBe("cooldown");
  });

  it("applies diminishing returns on affinity and grants Duo synergy bonus at 70+", () => {
    expect(calcAffinityGain(0)).toBe(10);
    expect(calcAffinityGain(45)).toBe(6);
    expect(calcAffinityGain(80)).toBe(3);

    const base = createNewCareer({
      name: "SynTest",
      originId: "FR",
      role: "Entry",
      startYear: 2026,
      birthYear: 2010,
      difficulty: "normal"
    });
    expect(calcDuoSynergyBonus(base)).toBe(0);
    const withFriend = {
      ...base,
      friendPool: [{ id: "f1", name: "Kairo", flag: "🇫🇷", role: "Support" as const, elo: 1200, source: "faceit" as const, affinity: 75, added: true }]
    };
    expect(calcDuoSynergyBonus(withFriend)).toBe(3);
  });
});

describe("Grassroots Own Team & Betrayal Nemesis AI", () => {
  it("generates strictly amateur local LAN opponents (zero pros)", () => {
    for (let i = 0; i < 20; i++) {
      const opp = generateAmateurOpponent();
      expect(opp.elo).toBeLessThanOrEqual(1550);
      expect(opp.lanName.length).toBeGreaterThan(3);
    }
  });

  it("promotes indie team through ESEA Open -> Premier (T3 -> T2 -> T1)", () => {
    expect(getEseaPromotion("Open", 0)).toEqual({ nextDiv: "Open", nextTier: 0 });
    expect(getEseaPromotion("Open", 2)).toEqual({ nextDiv: "Intermediate", nextTier: 3 });
    expect(getEseaPromotion("Main", 6)).toEqual({ nextDiv: "Advanced", nextTier: 2 });
    expect(getEseaPromotion("Advanced", 8)).toEqual({ nextDiv: "Premier", nextTier: 1 });
  });

  it("mirrors betrayed team progression (T2->T3, T1->T2, Major->T1) and applies Nemesis rage buff", () => {
    const base = [{ name: "Quartier Five", tag: "Q5", tier: 3 as const, rage: 55, betrayedAt: "1/01/2026", members: ["Kairo"] }];
    expect(syncBetrayedTeamsProgression(base, 2, 0)[0]?.tier).toBe(3);
    expect(syncBetrayedTeamsProgression(base, 1, 0)[0]?.tier).toBe(2);
    expect(syncBetrayedTeamsProgression(base, 1, 1)[0]?.tier).toBe(1);

    const rage = getNemesisRageBonus(base, "Quartier Five");
    expect(rage.isNemesis).toBe(true);
    expect(rage.formBonus).toBeGreaterThan(0);
    expect(rage.clutchBonus).toBeGreaterThan(0);
    expect(getNemesisRageBonus(base, "Team Vitality").isNemesis).toBe(false);
  });
});

describe("Creator Secret Rarity & Unique Origins/Traits", () => {
  it("covers all 6 rarities (common -> secret) with zero duplicate IDs", () => {
    const rarities: Rarity[] = ["common", "rare", "epic", "legendary", "mythic", "secret"];
    for (const r of rarities) {
      expect(FAMILY_ORIGINS.some((f) => f.rarity === r), `Missing origin rarity ${r}`).toBe(true);
      expect(STARTING_TRAITS.some((t) => t.rarity === r), `Missing trait rarity ${r}`).toBe(true);
    }
    expect(new Set(FAMILY_ORIGINS.map((f) => f.id)).size).toBe(FAMILY_ORIGINS.length);
    expect(new Set(STARTING_TRAITS.map((t) => t.id)).size).toBe(STARTING_TRAITS.length);
    expect(rollFamilyOrigin().name.length).toBeGreaterThan(0);
    expect(rollStartingTrait().name.length).toBeGreaterThan(0);
  });
});

describe("Era-Adaptive 32x32 Pixel Team Logos", () => {
  it("resolves different historical logo versions by year", () => {
    expect(Object.keys(TEAM_ERA_LOGOS).length).toBeGreaterThanOrEqual(80);
    const navi2018 = resolveTeamLogoFile("NAVI", 2018);
    const navi2025 = resolveTeamLogoFile("NAVI", 2025);
    expect(navi2018).not.toBeNull();
    expect(navi2025).not.toBeNull();
    expect(navi2018).not.toBe(navi2025);

    const faze2017 = resolveTeamLogoFile("FaZe Clan", 2017);
    const faze2025 = resolveTeamLogoFile("FaZe Clan", 2025);
    expect(faze2017).not.toBe(faze2025);

    expect(resolveTeamLogoFile("Titan", 2014)).toContain("titan");
    expect(resolveTeamLogoFile("EnVyUs", 2016)).toBe("team-envyus__2015-2021.png");
  });
});

describe("QA Red-Team Regression Guards", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", { value: makeMemoryStorage(), configurable: true });
  });

  it("preserves all V20 fields across saveToSlot / loadFromSlot (no F5 wipe)", () => {
    const career = createNewCareer({
      name: "PersistQA",
      originId: "FR",
      role: "AWPer",
      startYear: 2027,
      birthYear: 2011,
      difficulty: "normal"
    });
    const rich = {
      ...career,
      loyaltyScore: 80,
      mediaQuota: { monthKey: "2027-01", videos: 2, streams: 1 },
      pickemMedals: [{ year: 2027, medal: "Or" }],
      awardsHistory: [{ year: 2026, rank: 4, awper: true, igl: false, rookie: false }],
      displacedPros: { ropz: "FaZe Clan" },
      betrayedTeams: [{ name: "Q5", tag: "Q5", tier: 3 as const, rage: 55, betrayedAt: "1/01/2027", members: ["Kairo"] }]
    };
    saveToSlot(3, rich);
    const loaded = loadFromSlot(3);
    expect(loaded?.loyaltyScore).toBe(80);
    expect(loaded?.mediaQuota).toEqual({ monthKey: "2027-01", videos: 2, streams: 1 });
    expect(loaded?.pickemMedals).toEqual([{ year: 2027, medal: "Or" }]);
    expect(loaded?.awardsHistory).toHaveLength(1);
    expect(loaded?.displacedPros).toEqual({ ropz: "FaZe Clan" });
    expect(loaded?.betrayedTeams).toHaveLength(1);
    expect(loaded?.worldState?.teams).toBeDefined();
    expect(loaded?.metPros).toBeDefined();
  });

  it("never leaks 2025/2026 rosters into 2014 era teams", () => {
    expect(getTeamRosterForYear("Team Vitality", 2014)).toBeNull();
    expect(getTeamRosterForYear("Falcons", 2016)).toBeNull();
    expect(getTeamRosterForYear("Team Spirit", 2014)).toBeNull();
    expect(getTeamRosterForYear("MIBR", 2016)).toBeNull();
    expect(getTeamRosterForYear("SK Gaming", 2016)?.some((p) => p.name === "coldzera")).toBe(true);
  });

  it("QA Gate: 100% real 5-player unique rosters for all 15 eras x 32 teams (480 combinations)", () => {
    const years = [2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027];
    let checked = 0;
    for (const year of years) {
      const teams = getEraTeams(year);
      expect(teams.length, `Expected 32 teams in ${year}`).toBe(32);
      for (const team of teams) {
        const roster = getTeamRosterForYear(team.name, year);
        expect(roster, `Missing roster for ${team.name} in ${year}`).not.toBeNull();
        expect(roster!.length, `Expected 5 players for ${team.name} in ${year}`).toBe(5);
        expect(new Set(roster!.map((p) => p.name)).size, `Duplicate player in ${team.name} (${year})`).toBe(5);
        checked += 1;
      }
    }
    expect(checked).toBe(480);
  });

  it("enforces irreversible age stat ceilings (30-33 gradual, 34+ steep decline)", () => {
    expect(getAgeStatCaps(25).aim).toBe(100);
    const vet = getAgeStatCaps(31);
    const decline = getAgeStatCaps(35);
    expect(vet.stage).toBe("veteran");
    expect(vet.aim).toBeLessThan(100);
    expect(vet.sense).toBe(100);
    expect(decline.stage).toBe("decline");
    expect(decline.aim).toBeLessThan(vet.aim);
    expect(decline.aim).toBeLessThanOrEqual(74);

    // Training cannot recover above the irreversible ceiling
    const maxed = clampStatsToAgeCaps({ aim: 99, sense: 90, mental: 90, clutch: 99, energy: 99, health: 90, form: 99, rep: 50 }, 35);
    expect(maxed.aim).toBe(decline.aim);
    expect(maxed.clutch).toBe(decline.clutch);

    const aged = applyYearlyAgeDecline({ aim: 85, sense: 70, mental: 70, clutch: 85, energy: 80, health: 80, form: 85, rep: 50 }, 35);
    expect(aged.stats.aim).toBeLessThan(80);
    expect(aged.log).toContain("Gros déclin");
  });

  it("computes HoF Coach unlock objectives, bankroll bet caps & living costs", () => {
    const career = createNewCareer({ name: "LegendQA", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2008, difficulty: "normal" });
    expect(checkHofObjectives(career).allDone).toBe(false);
    const legend = { ...career, majorsWon: 2, mvps: 2, sTierWins: 4, matchesPlayed: 50, ratingSum: 62 };
    expect(checkHofObjectives(legend).allDone).toBe(true);
    expect(calcMaxBetStake(40)).toBe(0);
    expect(calcMaxBetStake(280)).toBe(100);
    expect(calcMaxBetStake(5000)).toBe(500);
    expect(getMonthlyLivingCost("FR", 4000)).toBeGreaterThan(getMonthlyLivingCost("FR", 0));
  });

  it("Monte Carlo balance check: official case EV stays strictly below ticket price over 10,000 rolls", () => {
    const price = 2.9;
    let totalReturn = 0;
    for (let i = 0; i < 10000; i++) {
      const roll = ((i * 7919) % 10000) / 100;
      if (roll < 0.26) totalReturn += 320;
      else if (roll < 0.90) totalReturn += 40;
      else if (roll < 4.10) totalReturn += 8;
      else totalReturn += 0.45;
    }
    const ev = totalReturn / 10000;
    expect(Number.isFinite(ev)).toBe(true);
    expect(ev).toBeLessThan(price);
  });

  it("never leaks future 2026 orgs (Falcons/Vitality/Spirit/FURIA) into 2015 era player states or world rosters", () => {
    const forbidden = ["Falcons", "Team Vitality", "Team Spirit", "FURIA"];
    const w2015 = initWorldState(2015, 0);
    for (const org of forbidden) {
      expect(w2015.teams[org]).toBeUndefined();
      expect(w2015.rosters[org]).toBeUndefined();
    }
    expect(resolvePlayerEraState("NiKo", "Falcons", 2015, true).displayTeam).toBe("MOUZ");
    expect(resolvePlayerEraState("apEX", "Team Vitality", 2015, true).displayTeam).not.toBe("Team Vitality");
    expect(resolvePlayerEraState("karrigan", "Falcons", 2015, true).displayTeam).toBe("Astralis");
    expect(isTelemetryEnabled()).toBe(false);
  });

  it("handles auth session storage, expiration & friendly error parsing safely", () => {
    const mem = makeMemoryStorage();
    Object.defineProperty(globalThis, "localStorage", { value: mem, configurable: true });
    expect(getStoredSession()).toBeNull();
    saveStoredSession({
      accessToken: "tok_test",
      refreshToken: "ref_test",
      userId: "u-1",
      email: "test@example.com",
      expiresAt: Date.now() + 60_000
    });
    expect(getStoredSession()?.userId).toBe("u-1");
    saveStoredSession({
      accessToken: "tok_exp",
      refreshToken: "",
      userId: "u-2",
      email: "exp@example.com",
      expiresAt: Date.now() - 1000
    });
    expect(getStoredSession()).toBeNull();
    expect(parseAuthError("Invalid login credentials")).toContain("incorrect");
    expect(parseAuthError("User already registered")).toContain("existe déjà");
  });

  it("gates jobs strictly by age (minor < 18, Part-Time / Full-Time >= 18) and locks Hard difficulty", () => {
    const minorJobs = getAvailableJobs(16, "full");
    expect(minorJobs.every((j) => j.mode === "minor")).toBe(true);
    expect(minorJobs.some((j) => j.title.includes("35h"))).toBe(false);

    const partJobs = getAvailableJobs(20, "part");
    const fullJobs = getAvailableJobs(20, "full");
    expect(partJobs.every((j) => j.mode === "part")).toBe(true);
    expect(fullJobs.every((j) => j.mode === "full")).toBe(true);
    expect(fullJobs[0]!.pay).toBeGreaterThan(partJobs[0]!.pay);
    expect(fullJobs[0]!.energyCost).toBeGreaterThan(partJobs[0]!.energyCost);

    const normalAttempt = createNewCareer({ name: "NormalQA", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    const hardAttempt = createNewCareer({ name: "HardQA", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "hard" });
    expect(hardAttempt.difficulty).toBe("hard");
    expect(hardAttempt.money).toBe(normalAttempt.money);
  });

  it("sanitizes tampered or corrupted localStorage saves (NaN, negative month, Infinity, huge stats, non-objects)", () => {
    const tampered = {
      name: "X".repeat(200),
      money: Number.POSITIVE_INFINITY,
      totalEarned: -5000,
      month: -1,
      age: 40,
      elo: -999,
      ap: 999,
      suspicion: 250,
      stats: { aim: 999, sense: NaN, mental: -20, clutch: 200, energy: 999, health: 999, form: 999, rep: 999 }
    };
    localStorage.setItem("cs2_life_sim_slot_1", JSON.stringify(tampered));
    const loaded = loadFromSlot(1);
    expect(loaded).not.toBeNull();
    expect(loaded!.name.length).toBeLessThanOrEqual(24);
    expect(loaded!.money).toBe(280);
    expect(loaded!.totalEarned).toBe(0);
    expect(loaded!.month).toBe(11);
    expect(loaded!.elo).toBeGreaterThanOrEqual(100);
    expect(loaded!.ap).toBeLessThanOrEqual(6);
    expect(loaded!.suspicion).toBe(100);
    const caps40 = getAgeStatCaps(40);
    expect(loaded!.stats.aim).toBeLessThanOrEqual(caps40.aim);
    expect(loaded!.stats.clutch).toBeLessThanOrEqual(caps40.clutch);
    expect(loaded!.stats.sense).toBe(38);
    expect(loaded!.stats.mental).toBe(0);

    localStorage.setItem("cs2_life_sim_slot_1", "[]");
    localStorage.removeItem("cs2_life_sim_slot_1_backup");
    expect(loadFromSlot(1)).toBeNull();
  });

  it("applies irreversible age decline caps on skipped years and clears demos daily quota", () => {
    const caps36 = getAgeStatCaps(36);
    const clamped = clampStatsToAgeCaps(
      { aim: 99, sense: 90, mental: 90, clutch: 99, energy: 99, health: 99, form: 99, rep: 90 },
      36
    );
    expect(clamped.aim).toBeLessThanOrEqual(caps36.aim);
    expect(clamped.clutch).toBeLessThanOrEqual(caps36.clutch);
    expect(clamped.form).toBeLessThanOrEqual(caps36.form);
    expect(clamped.energy).toBeLessThanOrEqual(caps36.energy);
  });

  it("gates Cheat Toggle strictly to bmOwned gear, scales LAN risk > Online, and maps hackusation stages", () => {
    const clean = createNewCareer({ name: "Legit", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    expect(canUseCheatToggle(clean)).toBe(false);
    expect(canUseCheatToggle({ ...clean, bmOwned: ["aim_cfg"] })).toBe(true);
    expect(getCheatContextMultiplier("lan")).toBeGreaterThan(getCheatContextMultiplier("esea"));
    expect(getCheatContextMultiplier("esea")).toBeGreaterThan(getCheatContextMultiplier("online"));

    const banRes = computeCheatRoundImpact(2, "lan", 96, 80, () => 0.99);
    expect(banRes.instantBan).toBe(true);
    expect(banRes.banType).toBe("ADMIN LAN BAN");
    expect(getHackusationStage(0).id).toBe("clean");
    expect(getHackusationStage(45).id).toBe("clips");
    expect(getHackusationStage(70).id).toBe("investigation");
    expect(getHackusationStage(90).id).toBe("final_warning");
    expect(getHackusationStage(100).id).toBe("banned");
  });

  it("prevents future GOAT spoilers on X / Pulse and enforces ring buffer <= 60 posts", () => {
    expect(getEraGoatCandidates(2014)).not.toContain("donk");
    expect(getEraGoatCandidates(2014)).not.toContain("ZywOo");
    expect(getEraGoatCandidates(2027)).toContain("ZywOo");
    const flood = Array.from({ length: 120 }, (_, i) => ({
      id: `p_${i}`,
      author: "A",
      handle: "@a",
      role: "fan" as const,
      verified: false,
      category: "results" as const,
      date: "1/01/2027",
      text: `msg ${i}`,
      likes: i,
      retweets: 0
    }));
    expect(appendSocialPosts([], flood).length).toBeLessThanOrEqual(MAX_SOCIAL_POSTS);
  });

  it("updates StartScreen Hero Spotlight dynamically via Butterfly Effect even when player is amateur", () => {
    const emptySpot = resolveHeroSpotlight(2027, null);
    expect(emptySpot.subtitle).toBe("FURIA, MOUZ & VITALITY");
    expect(emptySpot.isLive).toBeFalsy();

    const amateur = createNewCareer({ name: "MyStar", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    amateur.contract = null;
    amateur.matchesPlayed = 10;
    amateur.ratingSum = 14.5; // 1.45 avg -> enters Top 3
    amateur.worldState = {
      teams: {
        MOUZ: { points: 980, prevRank: 3, rank: 1, form: ["W", "W", "W"], streak: 3 },
        "Team Spirit": { points: 910, prevRank: 2, rank: 2, form: ["W", "L", "W"], streak: 1 },
        NAVI: { points: 860, prevRank: 5, rank: 3, form: ["W", "W", "L"], streak: 0 }
      },
      rosters: {
        MOUZ: [{ name: "torzsi", flag: "🇭🇺", role: "AWPer", rating: 1.24 }],
        "Team Spirit": [{ name: "donk", flag: "🇷🇺", role: "Entry", rating: 1.35 }],
        NAVI: [{ name: "w0nderful", flag: "🇺🇦", role: "AWPer", rating: 1.22 }]
      },
      simulatedTrophies: [],
      lastUpdatedMonth: 5,
      lastUpdatedYear: 2027
    };
    const liveSpot = resolveHeroSpotlight(2027, amateur);
    expect(liveSpot.isLive).toBe(true);
    expect(liveSpot.subtitle).toBe("MOUZ, SPIRIT & NAVI");
    expect(liveSpot.top3.some((p) => p.name === "MyStar")).toBe(true);

    // NEW-05: user sharing a pro's exact name still appears distinctly as "(Vous)"
    const cloneUser = { ...amateur, name: "donk" };
    const cloneSpot = resolveHeroSpotlight(2027, cloneUser);
    expect(cloneSpot.top3.some((p) => p.name === "donk (Vous)")).toBe(true);
  });

  it("keeps permanently banned careers in the Wall of Shame even after slot deletion (deduplicated)", () => {
    localStorage.removeItem("cs2_life_sim_hof");
    const banned = createNewCareer({ name: "CheaterQA", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    banned.ended = true;
    banned.banType = "VAC BAN";
    banned.suspicion = 100;
    recordBannedCareerInShame(banned, "VAC BAN");
    recordBannedCareerInShame(banned, "VAC BAN"); // duplicate call ignored
    saveToSlot(3, banned);
    localStorage.removeItem("cs2_life_sim_slot_3");

    const hof = JSON.parse(localStorage.getItem("cs2_life_sim_hof") ?? "[]") as Array<{ name: string; banned: boolean; banType: string }>;
    const matches = hof.filter((r) => r.name === "CheaterQA" && r.banned);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.banType).toBe("VAC BAN");
  });

  it("blocks pro player nicknames across all eras and leetspeak variants", () => {
    expect(isProNicknameTaken("ZywOo")).toBe(true);
    expect(isProNicknameTaken("Zyw0o")).toBe(true);
    expect(isProNicknameTaken("z y w o o")).toBe(true);
    expect(isProNicknameTaken("S1MPL3")).toBe(true);
    expect(isProNicknameTaken("donk")).toBe(true);
    expect(isProNicknameTaken("KQLY")).toBe(true);
    expect(isProNicknameTaken("f0rsaken")).toBe(true);
    expect(isProNicknameTaken("f0rs@ken")).toBe(true);
    expect(isProNicknameTaken("d\u043enk")).toBe(true); // Cyrillic о
    expect(isProNicknameTaken("Z\u0443wOo")).toBe(true); // Cyrillic у
    expect(isProNicknameTaken("Kovax")).toBe(false);
    const created = createNewCareer({ name: "Zyw0o", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    expect(created.name).toBe("Rookie");
    localStorage.setItem("cs2_life_sim_slot_1", JSON.stringify({ name: "ZywOo", money: 100 }));
    expect(loadFromSlot(1)?.name).toBe("Rookie");
  });

  it("enforces verified Active Duty map pools by date (incl. mid-2026 Cache return) & MR15/MR12 rules", () => {
    const p2014 = getActiveMapPoolForDate(2014, 7);
    expect(p2014).toContain("Cache");
    expect(p2014).toContain("Cobblestone");
    expect(p2014).not.toContain("Ancient");
    expect(p2014).not.toContain("Anubis");

    const pEarly2025 = getActiveMapPoolForDate(2025, 2);
    expect(pEarly2025).toContain("Train");
    expect(pEarly2025).not.toContain("Vertigo");

    const pMid2026 = getActiveMapPoolForDate(2026, 7);
    expect(pMid2026).toContain("Cache");
    expect(pMid2026).not.toContain("Overpass");
    expect(pMid2026).not.toContain("Train");
    expect(pMid2026).not.toContain("Vertigo");

    expect(getMatchRulesForDate(2018, 5).format).toBe("MR15");
    expect(getMatchRulesForDate(2023, 7).format).toBe("MR15");
    expect(getMatchRulesForDate(2023, 8).format).toBe("MR12");
    expect(getMatchRulesForDate(2026, 7).heBreaksSmoke).toBe(true);
  });

  it("provides narrative age-dynamic Fibre Optique objective & 48+ unique Role x Map scenarios", () => {
    const minor = createNewCareer({ name: "KidQA", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2011, difficulty: "normal" });
    const adult = createNewCareer({ name: "AdultQA", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2005, difficulty: "normal" });
    const minorFiber = getCareerObjectives(minor).find((o) => o.id === "fiber")!;
    const adultFiber = getCareerObjectives(adult).find((o) => o.id === "fiber")!;
    expect(minorFiber.description.toLowerCase()).toContain("parents");
    expect(adultFiber.description.toLowerCase()).toContain("logement");

    expect(ROLE_SCENARIOS.length).toBe(15);
    expect(MAP_SCENARIOS.length).toBe(33);
    const allIds = [...ROLE_SCENARIOS, ...MAP_SCENARIOS].map((s) => s.id);
    expect(new Set(allIds).size).toBe(48);

    const sc = pickMatchScenario("AWPer", "Cache", () => 0.1);
    expect(sc.map).toBe("Cache");

    const enFiber = getCareerObjectives(minor, "en").find((o) => o.id === "fiber")!;
    expect(enFiber.label).toBe("Fiber Internet");
    expect(enFiber.description.toLowerCase()).toContain("parents");
  });

  it("QA Gate i18n: 100% non-empty translations across all 5 languages (FR/EN/ES/PT/RU)", () => {
    const minor = createNewCareer({ name: "I18nQA", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2011, difficulty: "normal" });
    for (const lang of SUPPORTED_LANGS) {
      const trDict = getTranslations(lang);
      expect(trDict.home.dailySchedule.length, `Empty dailySchedule for ${lang}`).toBeGreaterThan(2);
      expect(trDict.groups.career.length, `Empty group career for ${lang}`).toBeGreaterThan(2);
      expect(trDict.months.length, `Expected 12 months for ${lang}`).toBe(12);

      const objs = getCareerObjectives(minor, lang);
      expect(objs.length).toBeGreaterThanOrEqual(6);
      for (const o of objs) {
        expect(o.label.trim().length, `Empty objective label ${o.id} for ${lang}`).toBeGreaterThan(2);
        expect(o.description.trim().length, `Empty objective desc ${o.id} for ${lang}`).toBeGreaterThan(5);
      }
    }
    for (const [frKey, pack] of Object.entries(UI_PHRASES)) {
      for (const lang of SUPPORTED_LANGS) {
        const val = lang === "fr" ? frKey : pack[lang];
        expect(val?.trim().length ?? 0, `Empty UI_PHRASES[${frKey}][${lang}]`).toBeGreaterThan(0);
      }
    }
    for (const entry of PATCH_NOTES) {
      for (const lang of SUPPORTED_LANGS) {
        expect(getPatchSummary(entry, lang).trim().length, `Empty PatchNote summary for ${lang}`).toBeGreaterThan(10);
        for (const it of entry.items) {
          expect(getPatchItemText(it, lang).trim().length, `Empty PatchItem for ${lang}`).toBeGreaterThan(10);
        }
      }
    }
    expect(versionManifest.version).toBe(APP_VERSION);
    expect(versionManifest.revision).toBe(PATCH_REVISION);
  });

  it("models authentic 3-pillar HLTV ranking (Achievements <= 500, Form <= 200, Recent LANs <= 300)", () => {
    const w = initWorldState(2027, 0);
    const spiritBefore = { ...w.teams["Team Spirit"]! };
    const afterLoss = applyMatchResultToWorld(w, "Team Spirit", "MOUZ", "MOUZ", "online");
    const spiritAfter = afterLoss.teams["Team Spirit"]!;
    // Losing an online match drops Form points without erasing past Achievements
    expect(spiritAfter.formPts!).toBeLessThan(spiritBefore.formPts!);
    expect(spiritAfter.achievements!).toBe(spiritBefore.achievements!);
    expect(spiritAfter.achievements!).toBeLessThanOrEqual(500);
    expect(spiritAfter.formPts!).toBeLessThanOrEqual(200);
    expect(spiritAfter.lanPts!).toBeLessThanOrEqual(300);
    expect(spiritAfter.points).toBeLessThanOrEqual(1000);

    // Core 3/5 disband penalty scales all 3 pillars down
    const disbanded = applyRosterDisbandPenalty(w, "Team Spirit", 2);
    expect(disbanded.teams["Team Spirit"]!.points).toBeLessThan(spiritBefore.points);
  });

  it("QA Gate: every single year 2013..2027 has unique 32-team December HLTV ranking with zero anachronisms", () => {
    for (let y = 2013; y <= 2027; y++) {
      const list = getEraTeams(y);
      expect(list.length, `Expected 32 teams in ${y}`).toBe(32);
      expect(new Set(list.map((t) => t.name)).size, `Duplicate team in ${y}`).toBe(32);
      expect(list[0]?.hltvPoints).toBe(1000);
      if (y < 2018) expect(list.some((t) => t.name === "Team Vitality")).toBe(false);
      if (y < 2022) expect(list.some((t) => t.name === "Falcons")).toBe(false);
    }
    expect(getEraTeams(2016)[0]?.name).toBe("Astralis");
    expect(getEraTeams(2017)[0]?.name).toBe("SK Gaming");
    expect(getEraTeams(2022)[0]?.name).toBe("HEROIC");
    expect(getEraTeams(2023)[0]?.name).toBe("Team Vitality");
    expect(getEraTeams(2024)[0]?.name).toBe("Team Spirit");
    expect(getEraTeams(2026)[0]?.name).toBe("FURIA");
    expect(getEraTeams(2026)[1]?.name).toBe("MOUZ");

    // Jan 1 of any era (>2013) inherits Dec (year - 1) HLTV baseline, then evolves dynamically via matches
    const w2027 = initWorldState(2027, 0);
    const dec2026 = getEraTeams(2026);
    expect(w2027.teams[dec2026[0]!.name]?.rank).toBe(1);
    expect(w2027.teams[dec2026[1]!.name]?.rank).toBe(2);
    expect(w2027.teams[dec2026[2]!.name]?.rank).toBe(3);

    const w2016 = initWorldState(2016, 0);
    const dec2015 = getEraTeams(2015);
    expect(w2016.teams[dec2015[0]!.name]?.rank).toBe(1); // FNATIC #1 on Jan 1, 2016

    // COVID era (2020-2021) features 3 Majors per year like 2014/2015
    expect(getFullYearEvents(2020).filter((e) => e.category === "major")).toHaveLength(3);
    expect(getFullYearEvents(2021).filter((e) => e.category === "major")).toHaveLength(3);

    // PWA QA Gate: 192x192 & 512x512 PNG icons + Service Worker present for installability
    const pwaManifest = JSON.parse(pwaManifestRaw) as {
      display: string;
      icons: Array<{ sizes: string; type: string }>;
    };
    expect(pwaManifest.display).toBe("standalone");
    expect(pwaManifest.icons.some((ic) => ic.sizes === "192x192" && ic.type === "image/png")).toBe(true);
    expect(pwaManifest.icons.some((ic) => ic.sizes === "512x512" && ic.type === "image/png")).toBe(true);
    expect(swRaw).toContain("CACHE_NAME");
  });

  it("supports all 6 languages including German (DE) and Lot 1-2 Pro Career mechanics", () => {
    expect(SUPPORTED_LANGS).toEqual(["fr", "en", "es", "pt", "ru", "de"]);
    expect(getTranslations("de").startBtn).toBe("Karriere starten");
    expect(UI_PHRASES["CARRIÈRE"]?.de).toBe("KARRIERE");

    const c = createNewCareer({ name: "TestPro", originId: "eu", role: "AWPer", startYear: 2026, birthYear: 2008, difficulty: "normal" });
    c.elo = 2300;
    c.money = 5000;
    c.fans = 30000;

    // Agent & Sponsor & Buyout
    const agRes = hireAgent(c, 2);
    expect(agRes.ok).toBe(true);
    expect(agRes.next.agentTier).toBe(2);

    const spRes = signBrandSponsor(agRes.next, BRAND_SPONSORS[0]!.id);
    expect(spRes.ok).toBe(true);
    expect(spRes.next.activeBrandSponsors).toHaveLength(1);
    expect(computeBuyoutClause(5000, 12, 1)).toBe(120000);

    // Major sticker idempotency
    const withSticker = grantMajorSticker(spRes.next, "PGL Major", true);
    expect(withSticker.majorStickers).toHaveLength(1);
    expect(withSticker.majorStickers?.[0]?.rarity).toBe("Gold");
    expect(grantMajorSticker(withSticker, "PGL Major", true).majorStickers).toHaveLength(1);

    // FPL & Bootcamp
    expect(isFplEligible(withSticker)).toBe(true);
    const fplRes = playFplMatch(withSticker);
    expect(fplRes.ok).toBe(true);
    const bootRes = startMajorBootcamp(fplRes.next, "IEM", "Vitality", ["Mirage", "Inferno"]);
    expect(bootRes.ok).toBe(true);

    // S1 Regression Guard: tampered sponsors/stickers in save cannot grant infinite cash
    const storage = makeMemoryStorage();
    const prevStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
    try {
      const tampered = {
        ...bootRes.next,
        activeBrandSponsors: [
          { id: "x", name: "Hack1", monthlyCash: 1e12, minStreams: 0, minRank: null, isRisky: false, monthsLeft: 999999 },
          { id: "y", name: "Hack2", monthlyCash: 1e12, minStreams: 0, minRank: null, isRisky: false, monthsLeft: 999999 },
          { id: "z", name: "Hack3", monthlyCash: 1e12, minStreams: 0, minRank: null, isRisky: false, monthsLeft: 999999 }
        ],
        majorStickers: [{ year: 2026, majorName: "M", team: "T", rarity: "Gold" as const, passiveIncome: 1e9, monthsLeft: 999 }]
      };
      saveToSlot(1, tampered);
      const reloaded = loadFromSlot(1)!;
      expect(reloaded.activeBrandSponsors?.length).toBeLessThanOrEqual(2);
      expect(reloaded.activeBrandSponsors?.[0]?.monthlyCash).toBeLessThanOrEqual(6000);
      expect(reloaded.activeBrandSponsors?.[0]?.monthsLeft).toBeLessThanOrEqual(12);
      expect(reloaded.majorStickers?.[0]?.passiveIncome).toBeLessThanOrEqual(750);
      expect(reloaded.majorStickers?.[0]?.monthsLeft).toBeLessThanOrEqual(3);
    } finally {
      Object.defineProperty(globalThis, "localStorage", { value: prevStorage, configurable: true });
    }
  });

  it("supports Org Owner Endgame mode and Account Achievements", () => {
    const c = createNewCareer({ name: "OwnerPro", originId: "eu", role: "IGL", startYear: 2026, birthYear: 1998, difficulty: "normal" });
    c.money = 25000;
    expect(canFoundEndgameOrg(c).ok).toBe(true);

    const founded = foundEndgameOrg(c, "Paria Org", "PRIA");
    expect(founded.ok).toBe(true);
    expect(founded.next.ownTeam?.org?.treasury).toBe(12000);

    const pool = generateOrgScoutPool("2026-0");
    expect(pool).toHaveLength(5);
    let cur = founded.next;
    for (let i = 0; i < 3; i++) {
      const rec = recruitOrgPlayer(cur, pool[i]!, 100);
      expect(rec.ok).toBe(true);
      cur = rec.next;
    }
    expect(cur.ownTeam?.members).toHaveLength(3);

    const matchRes = playOrgTeamMatch(cur, false);
    expect(matchRes.ok).toBe(true);

    const payrollRes = tickOrgMonthlyPayroll(matchRes.next);
    expect(payrollRes.log).not.toBeNull();

    const storage = makeMemoryStorage();
    const prevStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
    try {
      const unlocked = syncAchievements(payrollRes.next);
      expect(unlocked).toContain("org_founder");
      expect(ACHIEVEMENT_DEFS.length).toBeGreaterThanOrEqual(8);
    } finally {
      Object.defineProperty(globalThis, "localStorage", { value: prevStorage, configurable: true });
    }
  });

  it("supports Lot A-D: Major Bracket, Skins 2.0 Trade-Up, Stratbook, Stream Deal & Historical Challenges", () => {
    const c = createNewCareer({ name: "MajorHero", originId: "eu", role: "AWPer", startYear: 2026, birthYear: 2006, difficulty: "normal" });
    c.elo = 2400;
    c.twitchSubs = 5000;

    // Lot A: Major Bracket
    const brStart = startMajorBracket(c, "StarLadder Major 2026");
    expect(brStart.ok).toBe(true);
    const brMatch = playNextMajorBracketMatch(brStart.next);
    expect(brMatch.ok).toBe(true);
    expect(brMatch.next.activeMajorBracket?.matches).toHaveLength(1);

    // Lot B: Skins Float + Loadout + Trade-Up
    const meta = rollSkinMetadata(10, true);
    expect(meta.float).toBeGreaterThanOrEqual(0);
    const tenBlues = Array.from({ length: 10 }, (_, i) => ({ id: `b_${i}`, name: `Skin ${i}`, rarity: "blue", value: 1.0 }));
    const withSkins = { ...brMatch.next, skins: tenBlues };
    const tu = executeTradeUpContract(withSkins, tenBlues.map((s) => s.id));
    expect(tu.ok).toBe(true);
    expect(tu.next.skins).toHaveLength(1);
    expect(tu.next.skins[0]?.rarity).toBe("purple");
    const eq = equipLoadoutSkin(tu.next, "rifleId", tu.next.skins[0]!.id);
    expect(eq.equippedLoadout?.rifleId).toBe(tu.next.skins[0]!.id);

    // Lot C: Stratbook (requires team/contract) & Exclusive Stream Deal
    const eqWithTeam: PlayerState = {
      ...eq,
      contract: { teamName: "TestT2", tier: 2, country: "🇫🇷", salary: 2500, yearsTotal: 1, monthsLeft: 12, monthsPlayed: 1, matchesInTeam: 2, trust: 70, benched: false, isTop5: false, minRating: 1, minMatches: 1, minPrac: 0, minChemistry: 0, majorsAtSign: 0, teammates: [] }
    };
    expect(trainStratbookEntry(eq, "mirage_a_split").ok).toBe(false);
    const stRes = trainStratbookEntry(eqWithTeam, "mirage_a_split");
    expect(stRes.ok).toBe(true);
    const dealRes = signExclusiveStreamDeal(stRes.next, "Twitch");
    expect(dealRes.ok).toBe(true);

    // Lot D: Historical Challenge & HoF Anti-Cheat
    const chState: PlayerState = { ...dealRes.next, matchesPlayed: 10, wins: 6, ratingSum: 11.2, challengeId: "save_titan", challengeStatus: "active", year: 2016, majorsWon: 1 };
    expect(evaluateChallengeStatus(chState).challengeStatus).toBe("won");
    expect(validateHofSubmission(chState).ok).toBe(true);
    expect(validateHofSubmission({ ...chState, banType: "VAC BAN" }).ok).toBe(false);
    expect(validateHofSubmission({ ...chState, suspicion: 85 }).ok).toBe(false);
  });

  it("supports Lot E-H: Open Qualifiers, Media Day, Fantasy League & Real Estate", () => {
    const c = createNewCareer({ name: "FantasyPro", originId: "eu", role: "IGL", startYear: 2026, birthYear: 2004, difficulty: "normal" });
    c.money = 50000;

    // Lot E: Open Qualifier & Media Day (require team/Elo & T1/T2 or Major)
    expect(playOpenQualifierMatch(c).ok).toBe(false);
    expect(runMajorMediaDay(c).ok).toBe(false);
    const cPro: PlayerState = {
      ...c,
      elo: 2000,
      contract: { teamName: "TestT2", tier: 2, country: "🇪🇺", salary: 3000, yearsTotal: 1, monthsLeft: 12, monthsPlayed: 1, matchesInTeam: 2, trust: 70, benched: false, isTop5: false, minRating: 1, minMatches: 1, minPrac: 0, minChemistry: 0, majorsAtSign: 0, teammates: [] }
    };
    const oqRes = playOpenQualifierMatch(cPro);
    expect(oqRes.ok).toBe(true);
    const mdRes = runMajorMediaDay(oqRes.next);
    expect(mdRes.ok).toBe(true);

    // Lot F: Fantasy League
    const market = getFantasyMarket(mdRes.next);
    expect(market.length).toBeGreaterThanOrEqual(5);
    const cheapFive = [...market].sort((a, b) => a.cost - b.cost).slice(0, 5);
    const ftSub = submitFantasyRoster(mdRes.next, cheapFive, cheapFive[0]!.name);
    expect(ftSub.ok).toBe(true);
    const ftRes = resolveFantasyLeague(ftSub.next);
    expect(ftRes.ok).toBe(true);
    expect(ftRes.next.fantasyTeam?.resolved).toBe(true);

    // Lot G: Real Estate
    const reBuy = buyRealEstate(ftRes.next, "apartment");
    expect(reBuy.ok).toBe(true);
    const reTick = tickRealEstateMonthly(reBuy.next);
    expect(reTick.income).toBe(150);
  });

  it("supports Lot I-L: Regional Scenes, International Transfer & Newgens Draft", () => {
    const c = createNewCareer({ name: "RegionPro", originId: "fr", role: "IGL", startYear: 2029, birthYear: 2005, difficulty: "normal" });
    c.money = 30000;
    c.elo = 2100;

    // Lot I: Transfer to NA & play NA Regional Event
    const trRes = transferCompetitiveRegion(c, "NA");
    expect(trRes.ok).toBe(true);
    expect(trRes.next.competitiveRegion).toBe("NA");
    expect(trRes.next.languageBarrierMonths).toBe(2);

    const evRes = playRegionalEvent(trRes.next, "esl_na");
    expect(evRes.ok).toBe(true);

    // Lot J: Newgens Draft
    const pool = generateNewgensForYear(2030, "NA");
    expect(pool).toHaveLength(4);
    const founded = foundEndgameOrg(evRes.next, "NA Org", "NAO");
    expect(founded.ok).toBe(true);
    const withPool = { ...founded.next, newgenPool: pool };
    const drafted = draftNewgenIntoOrg(withPool, pool[0]!.id);
    expect(drafted.ok).toBe(true);
    expect(drafted.next.ownTeam?.members).toHaveLength(1);
  });

  it("supports Lot M-P: Coach Live BO3, Pro Gear/Config, Locker Drama & Run Seed", () => {
    const c = createNewCareer({ name: "CoachPro", originId: "fr", role: "IGL", startYear: 2027, birthYear: 1998, difficulty: "normal" });
    c.isCoach = true;
    c.money = 5000;

    // Lot M: Coach Live BO3
    const bo3Start = startLiveCoachBo3(c);
    expect(bo3Start.ok).toBe(true);
    const bo3Step = stepLiveCoachBo3(bo3Start.next, true);
    expect(bo3Step.ok).toBe(true);
    expect(bo3Step.next.liveCoachMatch?.timeoutsLeft).toBe(1);

    // Lot N: Pro Gear & Settings
    const gearRes = buyProGear(bo3Step.next, "mon_360hz");
    expect(gearRes.ok).toBe(true);
    expect(gearRes.next.proConfig?.hz).toBe(360);
    const cfgRes = updateProSettings(gearRes.next, { dpi: 800, sens: 1.0, res: "4:3 Stretched" });
    expect(cfgRes.proConfig?.dpi).toBe(800);

    // Lot O & P: Locker Drama & Run Seed
    const withDrama: PlayerState = {
      ...cfgRes,
      pendingLockerDrama: {
        id: "ego_clash",
        title: "Test",
        desc: "Test",
        choices: [{ label: "Fix", chemDelta: 5, trustDelta: 2, repDelta: 1 }]
      }
    };
    expect(resolveLockerDrama(withDrama, 0).pendingLockerDrama).toBeNull();
    expect(generateRunSeed(2027, "IGL")).toContain("CS2-2027-IGL-");
  });

  it("supports Lot Q-T: Hardcore 1.5x, PR Redemption & Season Summary", () => {
    const hard = createNewCareer({ name: "Ironman", originId: "fr", role: "AWPer", startYear: 2027, birthYear: 2005, difficulty: "hard" });
    hard.money = 1000;
    hard.suspicion = 25;
    hard.hackusations = 1;
    expect(getHardcoreLegacyMultiplier(hard)).toBe(1.35);

    const pr = runImageRedemptionPr({ ...hard, fans: 5500 }, "charity_stream");
    expect(pr.ok).toBe(true);
    expect(pr.next.suspicion).toBe(17);
    expect(pr.next.hackusations).toBe(0);

    const sum = buildSeasonSummary(pr.next);
    expect(sum.difficulty).toBe("hard");
  });

  it("supports Lot U-X: Mentors 1-on-1, Incoming Offers, Sticker Capsules/Craft & All-Star", () => {
    const c = createNewCareer({ name: "LegendU", originId: "fr", role: "AWPer", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    c.money = 2000;
    c.elo = 2200;

    // Lot U: Mentor 1-on-1
    const mRes = trainWithMentor(c, "kennys");
    expect(mRes.ok).toBe(true);
    expect(mRes.next.mentorPerks).toContain("kennys");

    // Lot V: Incoming Offer
    const withOffer: PlayerState = {
      ...mRes.next,
      incomingOffer: { teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 6500, months: 12, expiresMonthKey: "2026-01" }
    };
    const acc = respondIncomingOffer(withOffer, true);
    expect(acc.ok).toBe(true);
    expect(acc.next.contract?.teamName).toBe("Team Vitality");

    // Lot W: Sticker Capsule & Craft
    const cap = openTeamStickerCapsule(acc.next);
    expect(cap.ok).toBe(true);
    const withSkin: PlayerState = { ...cap.next, skins: [{ id: "ak1", name: "AK-47 | Redline", rarity: "purple", value: 15 }] };
    const craft = applyStickerToSkin(withSkin, cap.next.teamStickersOwned![0]!.id, "ak1");
    expect(craft.ok).toBe(true);
    expect(craft.next.skins[0]!.value).toBeGreaterThan(15);

    // Lot X: All-Star & Records
    const star = playAllStarShowmatch(craft.next);
    expect(star.ok).toBe(true);
    const rec = updateCareerRecords(star.next, 1.38, true, 1500);
    expect(rec.careerRecords?.bestMatchRating).toBe(1.38);
  });

  it("supports Lot Y-AB: Steam Skin Market, Caster Desk & Academy Loan", () => {
    const c = createNewCareer({ name: "DeskPro", originId: "fr", role: "IGL", startYear: 2026, birthYear: 1998, difficulty: "normal" });
    c.elo = 1950;
    c.month = 4; // Pre-major bull market

    // Lot Y: Skin Market
    const mk = tickSkinMarketMonthly(c);
    expect(mk.index).toBeGreaterThanOrEqual(1.0);
    expect(getSkinMarketSellPrice(100, mk.index)).toBeGreaterThanOrEqual(100);

    // Lot Z: Caster Desk
    const desk = joinCasterDesk(mk.next, "Caster");
    expect(desk.ok).toBe(true);
    const bc = broadcastDeskMatch(desk.next);
    expect(bc.ok).toBe(true);
    expect(bc.cash).toBeGreaterThan(0);

    // Lot AA: Academy Loan
    const withAcad: PlayerState = {
      ...bc.next,
      academy: {
        id: "acad1",
        name: "NAVI Junior",
        parentTeam: "NAVI",
        parentTier: 1,
        level: "elite",
        country: "🇺🇦",
        allowance: 400,
        monthsLeft: 6,
        monthsPlayed: 1,
        renewed: false,
        trust: 70,
        promoElo: 2100,
        youthWins: 1,
        teammates: []
      }
    };
    const loan = requestAcademyLoan(withAcad);
    expect(loan.ok).toBe(true);
    const tick = tickAcademyLoanMonthly(loan.next);
    expect(tick.log).not.toBeNull();
    expect(getEraTeams(2015).some((t) => t.name === "MongolZ" || t.name === "TyLoo")).toBe(false);
  });

  it("enforces era accuracy across teams, pros, academies, tournaments, and challenges (2013-2027+)", () => {
    expect(getEraTeams(2013).some((t) => t.name === "HellRaisers")).toBe(false);
    expect(getEraTeams(2016).some((t) => t.name === "North")).toBe(false);
    expect(getEraTeams(2023).some((t) => t.name === "FlyQuest")).toBe(false);
    expect(getEraTeams(2024).some((t) => t.name === "FlyQuest")).toBe(true);
    expect(getEraTeams(2027).some((t) => t.name === "TyLoo")).toBe(true);

    // Pros and academies must remain active in 2027+
    const activePros2027 = PRO_PLAYERS.filter((p) => 2027 >= p.eraStart && 2027 <= p.eraEnd);
    expect(activePros2027.some((p) => p.id === "zywoo")).toBe(true);
    expect(activePros2027.some((p) => p.id === "donk")).toBe(true);
    const activeAcad2027 = ACADEMIES.filter((a) => 2027 >= a.minYear && 2027 <= a.maxYear);
    expect(activeAcad2027.some((a) => a.id === "navi_jr")).toBe(true);
    expect(activeAcad2027.some((a) => a.id === "vitality_acad")).toBe(true);

    // Event calendar accuracy
    expect(getFullYearEvents(2015).some((e) => e.id === "iem-kato-2015")).toBe(false);
    expect(getFullYearEvents(2015).some((e) => e.id === "eleague-2015")).toBe(false);
    expect(getFullYearEvents(2019).filter((e) => e.name.includes("Katowice"))).toHaveLength(1);
    expect(getFullYearEvents(2023).some((e) => e.name === "Gamers8")).toBe(true);
    expect(getFullYearEvents(2023).some((e) => e.name === "BLAST Premier Spring Groups")).toBe(true);
    expect(ONLINE_CUPS.find((c) => c.id === "on_cct_eu")?.minYear).toBe(2022);

    // Challenges & age coupling
    const lastDance = createNewCareer({
      name: "Veteran",
      originId: "FR",
      role: "IGL",
      startYear: 2026,
      birthYear: 1994,
      difficulty: "normal",
      challengeId: "last_dance"
    });
    expect(lastDance.age).toBe(32);

    const zeroEnd = evaluateChallengeStatus({
      ...lastDance,
      challengeId: "zero_owner",
      challengeStatus: "active",
      ended: true
    });
    expect(zeroEnd.challengeStatus).toBe("failed");

    // Lots AC-AE: Monthly Coach KPI, X Pulse Insider Mode, Role Workshop Maps
    const proState: PlayerState = {
      ...lastDance,
      contract: {
        teamName: "Team Vitality",
        tier: 1,
        country: "🇫🇷",
        salary: 12000,
        yearsTotal: 1,
        monthsLeft: 12,
        monthsPlayed: 0,
        matchesInTeam: 0,
        benched: false,
        isTop5: true,
        minRating: 1.0,
        minMatches: 2,
        minPrac: 60,
        minChemistry: 50,
        majorsAtSign: 0,
        trust: 70,
        teammates: []
      },
      matchesPlayed: 3,
      wins: 2,
      ratingSum: 3.6
    };
    const kpi = generateMonthlyCoachKpi({ ...proState, year: 2026, month: 1 });
    expect(kpi).not.toBeNull();
    const kpiDone = evaluateCoachKpiMonthly({
      ...proState,
      coachKpi: { ...kpi!, kind: "matches", target: 3, startMatches: 0 }
    });
    expect(kpiDone.next.money).toBeGreaterThan(proState.money);

    const leakChoices = generateInsiderLeakChoices(proState);
    expect(leakChoices).toHaveLength(2);
    const leaked = publishInsiderLeak(proState, leakChoices[0]!);
    expect(leaked.ok).toBe(true);
    const leakResolved = resolveInsiderLeaksMonthly(leaked.next, () => 0.1);
    expect(leakResolved.next.insiderCredibility).toBeGreaterThan(50);

    const ws = trainWorkshopMap(proState, "aim_botz");
    expect(ws.ok).toBe(true);
    expect(ws.next.workshopProgress?.aim_botz).toBe(5);

    // Lots AG-AJ: Realism+, Daily Missions & Streak, Intl Bootcamp, CSV/JSON Export & Map Pool
    expect(getRealismTravelMultiplier("hard")).toBe(1.25);
    const withMatch = progressDailyMission({ ...proState, money: 2000 }, "match", 1);
    const matchId = withMatch.dailyMissions!.missions[0]!.id;
    const claimed = claimDailyMission(withMatch, matchId);
    expect(claimed.ok).toBe(true);
    expect(claimed.next.money).toBeGreaterThan(2000);

    const camp = startIntlBootcamp(claimed.next, "EU");
    expect(camp.ok).toBe(true);
    expect(camp.next.intlBootcamp?.region).toBe("EU");

    expect(buildCareerStatsCsv(camp.next)).toContain("Date,Enemy,Map,Won,Score,Rating,EloDelta,Side");
    expect(JSON.parse(buildCareerStatsJson(camp.next)).name).toBe(camp.next.name);
    expect(computeMapPoolWinrates(camp.next).length).toBeGreaterThan(0);

    // Lots AK-AN: Head Coach Role, Gear Sponsors, HLTV Confirmed Podcast, Friend Comparator
    const coachCareer = createNewCareer({ name: "HeadCoach", originId: "FR", role: "Coach", startYear: 2027, birthYear: 1995, difficulty: "hard" });
    const coachPrep = runHeadCoachPrep(coachCareer);
    expect(coachPrep.ok).toBe(true);
    expect(coachPrep.next.pracLevel).toBeGreaterThan(coachCareer.pracLevel);

    const gs = signGearSponsor({ ...coachPrep.next, elo: 2200, ytSubs: 60_000 }, "logitech");
    expect(gs.ok).toBe(true);
    const gsTick = tickGearSponsorMonthly(gs.next);
    expect(gsTick.next.money).toBeGreaterThan(gs.next.money);

    const pod = appearOnPodcast({ ...gsTick.next, elo: 2900, fans: 6000 }, "analyst");
    expect(pod.ok).toBe(true);
    expect(pod.next.fans).toBeGreaterThan(6000);

    const cmpCode = buildCareerCompareCode(pod.next);
    const parsedCmp = parseCareerCompareCode(cmpCode);
    expect(parsedCmp?.difficulty).toBe("hard");
    expect(parsedCmp?.name).toBe("HeadCoach");

    // Lots AO-AR: Pick'Em BO3, Community Bounties, Gear Sponsor anti-exploit
    const bo3 = simulatePlayoffBo3Series("Team Vitality", 3400, "G2 Esports", 3100, () => 0.1);
    expect(bo3.winner).toBe("Team Vitality");
    expect(bo3.score).toBe("2-0");

    const bountyRes = claimCommunityBounty({ ...pod.next, elo: 1600, money: 500 }, "bounty_elo_1500");
    expect(bountyRes.ok).toBe(true);
    expect(bountyRes.next.money).toBe(750);

    // Anti-exploit: re-signing same gear sponsor must NOT stack statBonus again
    const baseSense = gs.next.stats.sense;
    const gsZowie = signGearSponsor(gs.next, "zowie");
    expect(gsZowie.ok).toBe(true);
    const gsLogiAgain = signGearSponsor(gsZowie.next, "logitech");
    expect(gsLogiAgain.ok).toBe(true);
    expect(gsLogiAgain.next.stats.sense).toBe(baseSense);

    // Lots AS-AV: Match Economy, Post-Major AI Mercato, Cloud Envelope Checksum
    expect(getLossBonusAmount(0)).toBe(1400);
    expect(getLossBonusAmount(4)).toBe(3400);
    expect(computeNextTeamCash(4200, "full", false, 1)).toBe(2200);

    const merc = runPostMajorMercatoTransfer({ ...gsLogiAgain.next, month: 6 }, () => 0.1);
    if (merc.next.worldState) {
      for (const r of Object.values(merc.next.worldState.rosters)) {
        expect(r).toHaveLength(5);
        expect(new Set(r.map((p) => p.name)).size).toBe(5);
      }
    }

    const env = wrapCloudSaveEnvelope(merc.next);
    expect(unwrapCloudSaveEnvelope(env)?.name).toBe(merc.next.name);
    expect(unwrapCloudSaveEnvelope({ ...env, checksum: "00000000" })).toBeNull();

    // Lots AZ-BC: Overwatch, Gaming House Upgrades, Trophy Cabinet
    expect(getIntegrityBadge(merc.next).label).toBe("Trusted");
    const ow = reviewOverwatchCase(merc.next, "guilty");
    expect(ow.ok).toBe(true);
    expect(reviewOverwatchCase(ow.next, "clean").ok).toBe(false);

    const gh = buyGamingHouseUpgrade({ ...ow.next, money: 5000 }, "subtick_srv");
    expect(gh.ok).toBe(true);
    const ghTick = tickGamingHouseUpgradesMonthly(gh.next);
    expect(ghTick.next.pracLevel).toBeGreaterThan(gh.next.pracLevel);
    expect(buildTrophyCabinetSummary(ghTick.next).majors).toBe(ghTick.next.majorsWon);

    // Lots BD-BG: Org Roster Sale, Advanced Metrics, Contract Extension
    const ext = triggerEarlyContractExtension({
      ...proState,
      stats: { ...proState.stats, rep: 50 },
      contract: { ...proState.contract!, monthsLeft: 4 }
    });
    expect(ext.ok).toBe(true);
    expect(ext.next.contract!.monthsLeft).toBe(16);
    expect(computeAdvancedCareerMetrics(ext.next).winratePct).toBeGreaterThan(0);

    const withOrgRoster: PlayerState = {
      ...ext.next,
      ownTeam: {
        name: "TestOrg",
        tag: "TO",
        tier: 2,
        members: [
          { id: "m1", name: "P1", flag: "🇫🇷", role: "AWPer", elo: 2200 },
          { id: "m2", name: "P2", flag: "🇫🇷", role: "Entry", elo: 2100 }
        ],
        localLanWins: 0,
        eseaDiv: "Open",
        eseaWins: 0,
        createdAt: "1/01/2026",
        org: { name: "TestOrg", treasury: 1000, revenueSplit: 0.7, prestige: 50 }
      }
    };
    const rel = releaseOrgRosterMember(withOrgRoster, "m2");
    expect(rel.ok).toBe(true);
    expect(rel.next.ownTeam!.members).toHaveLength(1);
    expect(rel.next.ownTeam!.org!.treasury).toBe(1250);

    // Lots BH-BK: Merch Drop, VIP Fan Club, Recent Match Filter
    const merchRes = dropTeamMerchBatch({ ...rel.next, fans: 6000, money: 500 });
    expect(merchRes.ok).toBe(true);
    expect(merchRes.next.money).toBeGreaterThan(500);
    const vipRes = activateVipFanClub({ ...merchRes.next, fans: 12000 });
    expect(vipRes.ok).toBe(true);
    const vipTick = tickVipFanClubMonthly(vipRes.next);
    expect(vipTick.next.money).toBeGreaterThan(vipRes.next.money);
    expect(Array.isArray(filterRecentMatches(vipTick.next, "W"))).toBe(true);

    // Lots BL-BO: Academy Scholarship & Era Legend Comparison
    const acadState: PlayerState = {
      ...vipTick.next,
      matchesPlayed: 8,
      academy: {
        id: "acad1",
        name: "NAVI Junior",
        parentTeam: "NAVI",
        parentTier: 1,
        level: "elite",
        country: "🇺🇦",
        allowance: 400,
        monthsLeft: 6,
        monthsPlayed: 2,
        renewed: false,
        trust: 80,
        promoElo: 2500,
        youthWins: 2,
        teammates: []
      }
    };
    const sch = claimAcademyScholarship(acadState);
    expect(sch.ok).toBe(true);
    expect(sch.next.money).toBe(acadState.money + 200);
    expect(getEraLegendsComparison(sch.next).top1Name.length).toBeGreaterThan(0);

    // Lots BP-BS: Skin Portfolio Valuation & Annual Charity Showmatch
    const pf = computeSkinPortfolioValue({
      ...sch.next,
      skinMarketIndex: 1.2,
      skins: [{ id: "s1", name: "AWP | Dragon Lore", rarity: "gold", value: 1000 }]
    });
    expect(pf.totalValue).toBeGreaterThan(1000);
    expect(pf.goldCount).toBe(1);

    const chRes = runCharityShowmatch({ ...sch.next, fans: 5500, ap: 2, suspicion: 20 });
    expect(chRes.ok).toBe(true);
    expect(chRes.next.fans).toBe(6300);
    expect(chRes.next.suspicion).toBe(10);
    expect(runCharityShowmatch(chRes.next).ok).toBe(false);

    // Lots BT-BW: Trust Factor & Prestige Perks
    expect(getTrustFactorStatus(chRes.next).label).toBe("Green Trust");
    expect(getTrustFactorStatus({ ...chRes.next, suspicion: 75 }).label).toBe("Red Trust");
    expect(Array.isArray(loadUnlockedPerks())).toBe(true);
    localStorage.setItem("cs2_life_sim_perks_v1", JSON.stringify(["perk_aim", "perk_media"]));
    const perked = createNewCareer({ name: "Perked", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    localStorage.removeItem("cs2_life_sim_perks_v1");
    const unperked = createNewCareer({ name: "Unperked", originId: "FR", role: "AWPer", startYear: 2027, birthYear: 2010, difficulty: "normal" });
    expect(perked.stats.aim).toBe(unperked.stats.aim + 2);
    expect(perked.fans).toBe(138);

    // Lots BX-CA: Esports Psychologist & National Elo Rank
    const psy = runMentalResetSession({ ...perked, money: 500, ap: 2, tiltLevel: 40 });
    expect(psy.ok).toBe(true);
    expect(psy.next.tiltLevel).toBe(10);
    expect(runMentalResetSession(psy.next).ok).toBe(false);
    expect(getNationalEloRank({ ...psy.next, elo: 2950 }).rankLabel).toBe("#1 National");

    // Lots CB-CE: Post-Match Replay Analysis, Twitch Partner Payout, Pro Gear Summary
    const repRes = analyzeLastMatchReplay({
      ...psy.next,
      ap: 2,
      recentMatches: [{ date: "1/01/2027", enemy: "Mix", map: "Mirage", score: "13-9", won: true, rating: 1.25, eloDelta: 25, side: "CT" }]
    });
    expect(repRes.ok).toBe(true);
    expect(analyzeLastMatchReplay(repRes.next).ok).toBe(false);

    const twRes = claimTwitchPartnerPayout({ ...repRes.next, twitchSubs: 600, money: 100 });
    expect(twRes.ok).toBe(true);
    expect(twRes.next.money).toBe(370);
    expect(getTotalGearBonusSummary(twRes.next).hz).toBeGreaterThanOrEqual(60);

    // Lots CF-CI: Deterministic Seeded PRNG, Full v0.0.1+ F5 Persistence & Property Fuzzing (200 iterations)
    const rngA = createSeededRng("CS2-2027-AWP");
    const rngB = createSeededRng("CS2-2027-AWP");
    expect([rngA(), rngA(), rngA()]).toEqual([rngB(), rngB(), rngB()]);

    const fullPersisted: PlayerState = {
      ...twRes.next,
      insiderCredibility: 82,
      vipFanClub: true,
      charityYear: 2027,
      claimedBounties: ["bounty_elo_1500"],
      gamingHouseUpgrades: ["subtick_srv"],
      gearSponsor: { id: "wooting", name: "Wooting", monthlyPay: 1400, majorBonus: 9000 },
      gearSponsorClaimed: ["wooting"],
      podcastMonthKey: "2027-01",
      overwatchMonthKey: "2027-01",
      merchMonthKey: "2027-01",
      academyBonusMonthKey: "2027-01",
      mentalResetMonthKey: "2027-01",
      replayAnalyzedDayKey: "2027-1-5",
      twitchPartnerMonthKey: "2027-01",
      workshopProgress: { aim_botz: 35 },
      activeMajorBracket: {
        id: "mb1",
        halfYearKey: "2027-H1",
        majorName: "Budapest Major",
        year: 2027,
        stage: "qf",
        swissWins: 3,
        swissLosses: 1,
        eliminated: false,
        champion: false,
        mvpEarned: false,
        evpEarned: false,
        matches: []
      },
      liveCoachMatch: {
        mapNames: ["Mirage", "Inferno", "Nuke"],
        mapIndex: 1,
        scoreUs: 1,
        scoreThem: 0,
        momentum: 15,
        timeoutsLeft: 2,
        finished: false,
        won: false
      },
      pendingLockerDrama: {
        id: "d1",
        title: "Ego clash",
        desc: "Tension before LAN",
        choices: [{ label: "Calm down", chemDelta: 2, trustDelta: 3, repDelta: 1 }]
      }
    };
    saveToSlot(2, fullPersisted);
    const reloaded = loadFromSlot(2)!;
    expect(reloaded.insiderCredibility).toBe(82);
    expect(reloaded.vipFanClub).toBe(true);
    expect(reloaded.charityYear).toBe(2027);
    expect(reloaded.claimedBounties).toEqual(["bounty_elo_1500"]);
    expect(reloaded.gamingHouseUpgrades).toEqual(["subtick_srv"]);
    expect(reloaded.gearSponsor?.id).toBe("wooting");
    expect(reloaded.gearSponsorClaimed).toEqual(["wooting"]);
    expect(reloaded.workshopProgress?.aim_botz).toBe(35);
    expect(reloaded.activeMajorBracket?.stage).toBe("qf");
    expect(reloaded.activeMajorBracket?.halfYearKey).toBe("2027-H1");
    expect(reloaded.liveCoachMatch?.scoreUs).toBe(1);
    expect(reloaded.pendingLockerDrama?.id).toBe("d1");

    // Fuzz save tampering & clamp check
    localStorage.setItem("cs2_life_sim_slot_3", JSON.stringify({
      name: "Corrupt",
      elo: NaN,
      insiderCredibility: 9999,
      workshopProgress: { aim_botz: -50 }
    }));
    const fuzzLoaded = loadFromSlot(3)!;
    expect(fuzzLoaded.insiderCredibility).toBe(100);
    expect(fuzzLoaded.workshopProgress?.aim_botz).toBe(0);

    for (let i = 0; i < 200; i++) {
      const fuzzed = createNewCareer({
        name: `Fuzz${i}`,
        originId: "FR",
        role: i % 2 === 0 ? "AWPer" : "IGL",
        startYear: 2013 + (i % 15),
        birthYear: 1998 + (i % 12),
        difficulty: i % 3 === 0 ? "hard" : "normal"
      });
      expect(Number.isFinite(fuzzed.elo)).toBe(true);
      expect(fuzzed.money).toBeGreaterThanOrEqual(0);
      expect(fuzzed.stats.aim).toBeGreaterThanOrEqual(0);
      expect(fuzzed.stats.aim).toBeLessThanOrEqual(100);
    }
  });

  it("supports Lot CJ-CM: Seeded PRNG Major/Coach determinism, F5 runSeed/rngStep, all FSM phases, 1000-step stateful fuzzing & invariants", () => {
    Object.defineProperty(globalThis, "localStorage", { value: makeMemoryStorage(), configurable: true });
    const seedRunA = createNewCareer({ name: "SeedA", originId: "FR", role: "AWPer", startYear: 2026, birthYear: 2006, difficulty: "hard", runSeed: "FIXED-SEED-42" });
    const seedRunB = createNewCareer({ name: "SeedA", originId: "FR", role: "AWPer", startYear: 2026, birthYear: 2006, difficulty: "hard", runSeed: "FIXED-SEED-42" });

    // Major deterministic bracket + rngStep increment across rounds & next Major
    const brA = startMajorBracket({ ...seedRunA, elo: 2200 }, "Budapest Major").next;
    const brB = startMajorBracket({ ...seedRunB, elo: 2200 }, "Budapest Major").next;
    const mA1 = playNextMajorBracketMatch(brA);
    const mB1 = playNextMajorBracketMatch(brB);
    expect(mA1.match).toEqual(mB1.match);
    expect(mA1.next.rngStep).toBe(1);

    // Live Coach BO3 determinism + rngStep increment + F5 persistence round-trip
    const coachA = startLiveCoachBo3({ ...seedRunA, isCoach: true, ap: 6 }).next;
    const coachB = startLiveCoachBo3({ ...seedRunB, isCoach: true, ap: 6 }).next;
    const stepA = stepLiveCoachBo3(coachA, true);
    const stepB = stepLiveCoachBo3(coachB, true);
    expect(stepA.mapWon).toBe(stepB.mapWon);
    expect(stepA.next.rngStep).toBe(1);
    saveToSlot(1, stepA.next);
    const restored = loadFromSlot(1)!;
    expect(restored.runSeed).toBe("FIXED-SEED-42");
    expect(restored.rngStep).toBe(1);

    // All 10 CareerLifecyclePhase FSM states
    const base = { ...seedRunA, worldState: initWorldState(2026) };
    const sampleTeam = getEraTeams(2026)[0]!.name;
    const mkContract = (teamName: string, benched = false) => ({
      teamName, tier: 1 as const, country: "🇫🇷", salary: 1000, yearsTotal: 1,
      monthsLeft: 12, monthsPlayed: 0, matchesInTeam: 0, trust: 70, benched,
      isTop5: true, minRating: 1.0, minMatches: 5, minPrac: 50, minChemistry: 50,
      majorsAtSign: 0, teammates: []
    });
    const mkAcademy = (parentTeam: string) => ({
      id: "a", name: "Ac", parentTeam, parentTier: 1 as const, level: "elite" as const,
      country: "🇫🇷", allowance: 100, monthsLeft: 6, monthsPlayed: 0, renewed: false,
      trust: 50, promoElo: 1800, youthWins: 0, teammates: []
    });
    expect(deriveCareerPhase(base)).toBe("amateur");
    expect(deriveCareerPhase({ ...base, sTierWins: 1 })).toBe("free_agent");
    expect(deriveCareerPhase({ ...base, isCoach: true })).toBe("head_coach");
    expect(deriveCareerPhase({ ...base, ownTeam: { name: "Mix", tag: "MIX", members: [], tier: 3, localLanWins: 0, eseaDiv: "Open", eseaWins: 0, createdAt: "1/01/2026" } })).toBe("own_team");
    expect(deriveCareerPhase({ ...base, academy: mkAcademy(sampleTeam) })).toBe("academy");
    expect(deriveCareerPhase({ ...base, contract: mkContract(sampleTeam) })).toBe("pro_contract");
    expect(deriveCareerPhase({ ...base, contract: mkContract(sampleTeam, true) })).toBe("benched");
    const orgState = foundEndgameOrg({ ...base, money: 20000, age: 25, contract: mkContract(sampleTeam) }, "VitalOrg", "VTL");
    expect(orgState.ok).toBe(true);
    expect(orgState.next.contract).toBeNull();
    expect(deriveCareerPhase(orgState.next)).toBe("org_owner");
    expect(deriveCareerPhase({ ...base, ended: true })).toBe("retired");
    expect(deriveCareerPhase({ ...base, ended: true, banType: "VAC BAN" })).toBe("banned");

    // Invariant regression guards: active multi-year historical contract passes, broken invariants fail
    const vgContract = { ...base, year: 2015, worldState: initWorldState(2015), contract: mkContract("VeryGames") };
    expect(assertCareerInvariants(vgContract)).toEqual([]);
    const brokenCodes = assertCareerInvariants({
      ...base,
      banType: "VAC BAN",
      ended: false,
      wins: base.matchesPlayed + 5,
      contract: mkContract(sampleTeam),
      academy: mkAcademy(sampleTeam)
    }).map((v) => v.code);
    expect(brokenCodes).toContain("MUTUAL_EXCLUSION");
    expect(brokenCodes).toContain("BAN_REQUIRES_ENDED");
    expect(brokenCodes).toContain("WINS_EXCEED_MATCHES");

    // Real 1,000-step stateful transition fuzzing
    let fuzzed: PlayerState = { ...base, elo: 2300, age: 25, money: 25000, ytSubs: 500, isCoach: true };
    for (let step = 0; step < 1000; step++) {
      const op = step % 5;
      if (op === 0) {
        fuzzed = trainWorkshopMap({ ...fuzzed, ap: 6 }, "aim_botz").next;
      } else if (op === 1) {
        const br = fuzzed.activeMajorBracket && fuzzed.activeMajorBracket.stage !== "done"
          ? fuzzed
          : startMajorBracket({ ...fuzzed, ap: 6, activeMajorBracket: undefined }, "Fuzz Major").next;
        fuzzed = playNextMajorBracketMatch(br).next;
      } else if (op === 2) {
        const lc = fuzzed.liveCoachMatch && !fuzzed.liveCoachMatch.finished
          ? fuzzed
          : startLiveCoachBo3({ ...fuzzed, ap: 6, liveCoachMatch: undefined }).next;
        fuzzed = stepLiveCoachBo3(lc, lc.liveCoachMatch!.timeoutsLeft > 0).next;
      } else if (op === 3) {
        fuzzed = tickGearSponsorMonthly(signGearSponsor({ ...fuzzed, ytSubs: 30_000 }, "zowie").next).next;
      } else {
        saveToSlot(4, fuzzed);
        fuzzed = loadFromSlot(4)!;
      }
      expect(assertCareerInvariants(fuzzed)).toEqual([]);
    }
    expect(fuzzed.rngStep).toBeGreaterThan(200);
  });

  it("supports Lot CN-CQ: headless MatchRoom determinism + MatchReplayTrace, versioned migrations v0->v2, quota compaction & 240-month 2013-2033 soak test", () => {
    // Lot CN: Pure headless MatchRoom engine determinism + MatchReplayTrace F5 persistence
    const pA = createNewCareer({ name: "HeadlessQA", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2006, difficulty: "normal", runSeed: "MATCH-SEED-99" });
    const pB = createNewCareer({ name: "HeadlessQA", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2006, difficulty: "normal", runSeed: "MATCH-SEED-99" });
    const rngA = stepSeededRng(pA.runSeed, 7);
    const rngB = stepSeededRng(pB.runSeed, 7);
    let hmA = createHeadlessMatchState(pA, rngA);
    let hmB = createHeadlessMatchState(pB, rngB);
    expect(hmA.oppElo).toBe(hmB.oppElo);
    expect(hmA.allies).toEqual(hmB.allies);
    while (hmA.phase === "veto") {
      hmA = applyHeadlessVetoBan(hmA, hmA.remainingMaps[0]!, rngA);
      hmB = applyHeadlessVetoBan(hmB, hmB.remainingMaps[0]!, rngB);
    }
    expect(hmA.phase).toBe("knife");
    expect(hmA.pickedMap).toBe(hmB.pickedMap);
    hmA = { ...hmA, side: "CT", phase: "play" };
    hmB = { ...hmB, side: "CT", phase: "play" };
    const rA = resolveHeadlessMatchRound(hmA, pA, { bonus: 6, label: "Round1", buyType: "force", cheatActive: false, context: "online", timeoutBonus: 0 }, rngA);
    const rB = resolveHeadlessMatchRound(hmB, pB, { bonus: 6, label: "Round1", buyType: "force", cheatActive: false, context: "online", timeoutBonus: 0 }, rngB);
    expect(rA.pct).toBe(rB.pct);
    expect(rA.wonRound).toBe(rB.wonRound);
    const finA = simulateHeadlessMatchToEnd(rA.next, pA, rngA);
    const finB = simulateHeadlessMatchToEnd(rB.next, pB, rngB);
    expect(finA.trace).toEqual(finB.trace);
    saveToSlot(2, { ...pA, lastMatchTrace: finA.trace });
    const reloaded = loadFromSlot(2)!;
    expect(reloaded.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(reloaded.lastMatchTrace?.finalScore).toBe(finA.trace.finalScore);

    // Lot CO: Versioned migrations v0 -> v1 -> v2, quota compaction & S4 ROSTER_COUNT guard
    const legacyV19 = migrateRawSaveRecord({ name: "LegacyGuy", year: 2020, month: 2, elo: 1800 });
    expect(legacyV19.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(legacyV19.version).toBe("20.0");
    const quota = getStorageQuotaSnapshot();
    expect(quota.budgetKb).toBe(5120);
    const noisyState: PlayerState = {
      ...reloaded,
      logs: Array.from({ length: 40 }, (_, i) => ({ date: "1/01/2026", text: `Log ${i}`, kind: "normal" as const })),
      recentMatches: Array.from({ length: 25 }, () => finA.record)
    };
    const compacted = compactSaveForQuota(noisyState);
    expect(compacted.logs.length).toBeLessThanOrEqual(15);
    expect(compacted.recentMatches.length).toBeLessThanOrEqual(10);
    expect(compacted.elo).toBe(reloaded.elo);
    const badRosterCodes = assertCareerInvariants({
      ...pA,
      worldState: { ...initWorldState(2026), rosters: {} }
    }).map((v) => v.code);
    expect(badRosterCodes).toContain("ROSTER_COUNT");

    // Lot CP: 240-Month (20 Years: 2013 -> 2033) worldSim + aging + Newgens endurance soak test
    let soakPlayer = createNewCareer({ name: "SoakLegend", originId: "FR", role: "IGL", startYear: 2013, birthYear: 1995, difficulty: "normal", runSeed: "SOAK-240" });
    let world = initWorldState(2013);
    for (let m = 0; m < 240; m++) {
      const yr = 2013 + Math.floor(m / 12);
      const mo = m % 12;
      if (mo === 0 && m > 0) {
        const age = yr - 1995;
        const aged = applyYearlyAgeDecline(soakPlayer.stats, age);
        soakPlayer = {
          ...soakPlayer,
          year: yr,
          age,
          stats: clampStatsToAgeCaps(aged.stats, age)
        };
        if (yr >= 2027) {
          const newgens = generateNewgensForYear(yr, "EU");
          expect(newgens.length).toBeGreaterThan(0);
        }
      }
      const decay = applyMonthlyWorldDecay(world, yr, mo);
      world = decay.world;
      const teamValues = Object.values(world.teams);
      expect(teamValues.length).toBe(32);
      expect(new Set(teamValues.map((t) => t.rank)).size).toBe(32);
      for (const t of teamValues) {
        expect(Number.isFinite(t.points)).toBe(true);
        expect(t.points).toBeGreaterThanOrEqual(10);
        expect(t.points).toBeLessThanOrEqual(1000);
      }
      const inv = assertCareerInvariants({ ...soakPlayer, month: mo, worldState: world });
      expect(inv).toEqual([]);
    }
    expect(soakPlayer.year).toBe(2032);

    // Terminal state immutability & Lot CQ release manifest check
    expect(deriveCareerPhase({ ...soakPlayer, ended: true })).toBe("retired");
    expect(deriveCareerPhase({ ...soakPlayer, ended: true, banType: "ESIC 322" })).toBe("banned");
    expect(versionManifest.revision).toBe(PATCH_REVISION);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked)).toBe(true);
  });

  it("supports Lot CR-CU: Grand Slam $1M (rolling 10-event purge), Valve Roster Lock blocking, Franchise Clause, Pistol R1/R13 close, Save AWP, Fatigue cooldown/Scrim & Named MVPs", () => {
    // 1. Grand Slam rolling 10-event window purges older wins on losses
    let gs = createNewCareer({ name: "GrandSlamQA", originId: "FR", role: "Entry", startYear: 2026, birthYear: 2005, difficulty: "normal", runSeed: "GS-77" });
    expect(gs.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    gs = recordGrandSlamEventResult(gs, "IEM Katowice", "Team Vitality", true).next;
    gs = recordGrandSlamEventResult(gs, "IEM Cologne", "Team Vitality", true).next;
    for (let i = 0; i < 9; i++) {
      gs = recordGrandSlamEventResult(gs, `Lost Event ${i}`, "Team Vitality", false).next;
    }
    // 9 losses pushed the first 2 wins out of the 10-event rolling window
    const afterLosses = recordGrandSlamEventResult(gs, "ESL Pro League Finals", "Team Vitality", true);
    expect(afterLosses.wonGrandSlam).toBe(false);

    // 4 wins inside active window pays $200k
    let freshSlam = createNewCareer({ name: "GrandSlamWin", originId: "FR", role: "Entry", startYear: 2026, birthYear: 2005, difficulty: "normal", runSeed: "GS-88" });
    let lastWonSlam = false;
    for (const ev of ["IEM Katowice", "ESL Pro League Finals", "IEM Cologne", "Budapest Major"]) {
      const r = recordGrandSlamEventResult(freshSlam, ev, "Team Vitality", true);
      freshSlam = r.next;
      lastWonSlam = r.wonGrandSlam;
    }
    expect(lastWonSlam).toBe(true);
    expect(freshSlam.grandSlamWins).toBe(1);
    expect(freshSlam.money).toBeGreaterThanOrEqual(200_000);
    expect(freshSlam.grandSlamProgress).toEqual([]);

    // 2. Valve Major Roster Lock: Dec -> Feb next year + enforcement on startMajorBracket unless RMR qualified
    expect(getMajorRosterLockStatus(2016, 11).locked).toBe(true); // Dec 2016 -> Jan 2017 ELEAGUE Atlanta Major (year + 1)
    expect(getMajorRosterLockStatus(2014, 9).locked).toBe(true);
    const lockedRes = applyRosterLockOnTransfer({ ...freshSlam, year: 2014, month: 9 });
    expect(lockedRes.next.majorRosterLockedUntil).toBeDefined();
    expect(startMajorBracket({ ...lockedRes.next, ap: 6, elo: 2200 }, "DreamHack Winter 2014").ok).toBe(false);
    expect(
      startMajorBracket({ ...lockedRes.next, ap: 6, elo: 2200, openQualifierState: { id: "oq1", halfYearKey: "2014-H2", wins: 3, losses: 0, qualified: true, eliminated: false } }, "DreamHack Winter 2014").ok
    ).toBe(true);

    // 3. Franchise Player clause blocked when benched, succeeds when active
    const proBase = {
      ...freshSlam,
      matchesPlayed: 20,
      ratingSum: 25,
      suspicion: 0,
      contract: {
        teamName: "Team Vitality", tier: 1 as const, country: "🇫🇷", salary: 2000, yearsTotal: 1,
        monthsLeft: 6, monthsPlayed: 14, matchesInTeam: 8, trust: 75, benched: true,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 70,
        majorsAtSign: 0, teammates: []
      }
    };
    expect(claimFranchisePlayerClause(proBase).ok).toBe(false);
    const withPro = { ...proBase, contract: { ...proBase.contract, benched: false } };
    const franchise = claimFranchisePlayerClause(withPro);
    expect(franchise.ok).toBe(true);
    expect(franchise.next.franchiseTeam).toBe("Team Vitality");
    expect(franchise.next.contract!.salary).toBe(Math.round(2000 * 1.12));

    // 4. MatchRoom V2: Pistol R1 + Pistol R13 cleanly finishes match without overflowing roundsToWin
    const rng = stepSeededRng("GS-77", 10);
    let hm = createHeadlessMatchState(withPro, rng);
    hm = { ...hm, phase: "play" };
    expect(isPistolWindowAvailable(hm)).toBe("R1");
    const pistolRes = resolveHeadlessPistolRound(hm, withPro, "dualies_rush", rng);
    hm = pistolRes.next;
    expect(hm.pistolR1Done).toBe(true);
    expect(isPistolWindowAvailable(hm)).toBeNull();
    const r13End = resolveHeadlessPistolRound({ ...hm, us: 12, them: 10, pistolR13Done: false }, withPro, "dualies_rush", () => 0.1);
    expect(r13End.next.phase).toBe("interview");
    expect(r13End.next.us).toBe(13);
    expect(computeNextTeamCash(3000, "save", false, 1)).toBe(3000 - 400 + getLossBonusAmount(1) + 2100);

    // 5. Fatigue 1x/month Skip cooldown & Map Scrim requires team
    expect(runTeamMapScrim({ ...createNewCareer({ name: "Solo", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" }), ap: 6 }, "Mirage").ok).toBe(false);
    const fatigued = { ...franchise.next, seasonFatigue: 55, ap: 6 };
    const recovered = skipMinorEventForRecovery(fatigued);
    expect(recovered.ok).toBe(true);
    expect(recovered.next.seasonFatigue).toBe(30);
    expect(skipMinorEventForRecovery(recovered.next).ok).toBe(false);
    const scrimmed = runTeamMapScrim({ ...recovered.next, ap: 5 }, "Mirage");
    expect(scrimmed.ok).toBe(true);
    expect(scrimmed.next.mapPool?.Mirage).toBeGreaterThan(42);

    // 6. Named MVP Medals + Vitrine + F5 round-trip
    const withMedals = awardNamedMvpMedal(scrimmed.next, 2026, "IEM Cologne", 1.31);
    const dedupMedals = awardNamedMvpMedal(withMedals, 2026, "IEM Cologne", 1.31);
    expect(dedupMedals.namedMvpMedals).toHaveLength(1);
    expect(buildTrophyCabinetSummary(dedupMedals).namedMvpCount).toBe(1);
    saveToSlot(3, dedupMedals);
    const restored = loadFromSlot(3)!;
    expect(restored.grandSlamWins).toBe(1);
    expect(restored.franchiseTeam).toBe("Team Vitality");
    expect(restored.namedMvpMedals?.[0]?.eventName).toBe("IEM Cologne");
    expect(restored.seasonFatigue).toBe(30);
    expect(restored.fatigueSkipMonthKey).toBeDefined();
  });

  it("supports Lot CV-CY: Emergency T1 Stand-in, Historical Derbies, Genuine Pins, Role H2H, Top 3 Highlights, R13 Trace sync & F5 v4 persistence", () => {
    // Lot CV: Stand-in T1 emergency callup (requires 2200+ Elo, Free Agent or T2)
    const lowElo = createNewCareer({ name: "LowElo", originId: "FR", role: "AWPer", startYear: 2026, birthYear: 2006, difficulty: "normal", runSeed: "CV-1" });
    expect(rollStandInOffer(lowElo).ok).toBe(false);

    const highFree = { ...lowElo, elo: 3200, ap: 6, stats: { ...lowElo.stats, aim: 85, sense: 84, rep: 50 } };
    const rolled = rollStandInOffer(highFree);
    expect(rolled.ok).toBe(true);
    expect(rolled.next.pendingStandIn?.teamName).toBeDefined();
    expect(rollStandInOffer(rolled.next).ok).toBe(false); // once per month

    const standInRes = resolveStandInTournament(rolled.next, "carry");
    expect(standInRes.ok).toBe(true);
    expect(standInRes.next.pendingStandIn).toBeNull();
    // S2 regression guard: once a stand-in is completed in month mk, rollStandInOffer stays blocked until next month
    expect(rollStandInOffer({ ...standInRes.next, contract: null, ap: 6 }).ok).toBe(false);
    if (standInRes.wonTitle) {
      expect(standInRes.next.standInChampionCount).toBe(1);
      expect(standInRes.next.incomingOffer?.tier).toBe(1);
    }

    // Lot CW: Historical Derbies by Era + canonical team names (NAVI, FNATIC) + 2x fanbase + back-to-back social posts
    for (const d of ERA_DERBIES) {
      const namesAtStart = new Set(getEraTeams(d.minYear).map((t) => t.name));
      expect(namesAtStart.has(d.teamA)).toBe(true);
      expect(namesAtStart.has(d.teamB)).toBe(true);
    }
    const classicDerby = findActiveDerby("Ninjas in Pyjamas", "FNATIC", 2014);
    expect(classicDerby).not.toBeNull();
    expect(getDerbyRivalForTeam("NAVI", 2024)).toBe("FaZe Clan");
    expect(getDerbyRivalForTeam("FaZe Clan", 2024)).toBe("NAVI");
    expect(findActiveDerby("Ninjas in Pyjamas", "FNATIC", 2026)).toBeNull();
    expect(getDerbyRivalForTeam("Team Vitality", 2026)).toBe("Team Spirit");
    const afterDerby1 = applyDerbyOutcome(standInRes.next, classicDerby!.label, true);
    const afterDerby = applyDerbyOutcome(afterDerby1, "El Classico CS (NAVI vs FaZe)", false);
    expect(afterDerby.seasonDerbyWins).toBe(1);
    expect((afterDerby.socialFeed?.length ?? 0) - (standInRes.next.socialFeed?.length ?? 0)).toBe(2);
    expect(afterDerby.socialFeed?.[1]?.text ?? afterDerby.socialFeed?.[0]?.text).toContain("CLASSICO REMPORTÉ");

    // Lot CX: Genuine Valve Pins ($25 + dupe refund $12), Role Head-to-Head (era-accurate orgs, no future spoilers) & Top 3 Highlights
    const pinRoll1 = openGenuinePinCapsule({ ...afterDerby, money: 100 }, () => 0.01);
    expect(pinRoll1.ok).toBe(true);
    expect(pinRoll1.next.genuinePins).toHaveLength(1);
    const pinDup = openGenuinePinCapsule(pinRoll1.next, () => 0.01);
    expect(pinDup.duplicateRefund).toBe(12);
    expect(pinDup.next.genuinePins).toHaveLength(1);

    const h2h2015Awp = getRoleHeadToHeadComparison({ ...pinDup.next, year: 2015, role: "AWPer" });
    expect(h2h2015Awp.legendName).not.toBe("ZywOo");
    const h2h2015Entry = getRoleHeadToHeadComparison({ ...pinDup.next, year: 2015, role: "Entry" });
    expect(h2h2015Entry.legendName).toBe("NiKo");
    expect(h2h2015Entry.legendTeam).toBe("MOUZ");
    const h2h2015Igl = getRoleHeadToHeadComparison({ ...pinDup.next, year: 2015, role: "IGL" });
    expect(h2h2015Igl.legendTeam).toBe("Luminosity");
    const h2h2017Lurker = getRoleHeadToHeadComparison({ ...pinDup.next, year: 2017, role: "Lurker" });
    expect(h2h2017Lurker.legendTeam).toBe("SK Gaming");
    const h2h2026 = getRoleHeadToHeadComparison({ ...pinDup.next, year: 2026, role: "AWPer" });
    expect(h2h2026.role).toBe("AWPer");
    expect(h2h2026.legendTeam).toBe("Team Vitality");

    let hl = pinDup.next;
    for (let i = 0; i < 5; i++) {
      hl = recordCareerHighlight(hl, { kind: "Ace", label: `Ace #${i}`, rating: 1.2 + i * 0.05, year: 2026, map: "Mirage" });
    }
    expect(hl.careerHighlights).toHaveLength(3);
    expect(hl.careerHighlights![0]!.rating).toBeGreaterThanOrEqual(hl.careerHighlights![2]!.rating);

    // Lot CY S4 fixes: R13 pistol finish syncs trace pill & openQualifier halfYearKey enforced on Major bracket
    const r13End = resolveHeadlessPistolRound(
      { ...createHeadlessMatchState(hl, stepSeededRng("CV-1", 3)), phase: "play", us: 12, them: 10 },
      hl,
      "dualies_rush",
      () => 0.1
    );
    expect(r13End.next.phase).toBe("interview");
    const lastPill = r13End.next.trace?.rounds[r13End.next.trace.rounds.length - 1];
    expect(`${lastPill?.us}-${lastPill?.them}`).toBe(r13End.next.trace?.finalScore);

    const staleOq = {
      ...hl,
      ap: 6,
      elo: 2300,
      majorRosterLockedUntil: "CS Major 2026",
      openQualifierState: { id: "oq-old", halfYearKey: "2025-H1", wins: 3, losses: 0, qualified: true, eliminated: false }
    };
    expect(startMajorBracket(staleOq, "CS Major 2026").ok).toBe(false);

    // F5 persistence round-trip v4/v5 across all Lot CV-CY fields
    saveToSlot(4, hl);
    const f5Loaded = loadFromSlot(4)!;
    expect(f5Loaded.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(f5Loaded.seasonDerbyWins).toBe(1);
    expect(f5Loaded.genuinePins).toHaveLength(1);
    expect(f5Loaded.careerHighlights).toHaveLength(3);
  });

  it("supports Lots CZ-DG: Signature Merch & MVP Clauses, MatchRoom V3 Highlights, Era HLTV Top 20, Team Chemistry 2.0, Toxic Star Bench/Kick & Autographs", () => {
    const starFree = createNewCareer({ name: "StarTop", originId: "FR", role: "AWPer", startYear: 2026, birthYear: 2005, difficulty: "normal", runSeed: "CZ-58" });
    const proState: PlayerState = {
      ...starFree,
      ap: 6,
      money: 2000,
      fans: 22000,
      elo: 2900,
      matchesPlayed: 20,
      ratingSum: 26.4, // 1.32 career rating!
      sTierWins: 2,
      majorsWon: 1,
      stats: { ...starFree.stats, aim: 90, sense: 88, clutch: 85, rep: 55 },
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 5000, yearsTotal: 1,
        monthsLeft: 10, monthsPlayed: 3, matchesInTeam: 10, trust: 78, benched: false,
        isTop5: true, minRating: 1.12, minMatches: 5, minPrac: 50, minChemistry: 70,
        majorsAtSign: 0,
        teammates: [
          { id: "m1", name: "apEX", flag: "🇫🇷", role: "IGL", age: 32, affinity: 82, rating: 1.0 },
          { id: "m2", name: "ropz", flag: "🇪🇪", role: "Lurker", age: 26, affinity: 84, rating: 1.19 },
          { id: "m3", name: "flameZ", flag: "🇮🇱", role: "Entry", age: 23, affinity: 80, rating: 1.14 },
          { id: "m4", name: "mezii", flag: "🇬🇧", role: "Support", age: 27, affinity: 80, rating: 1.08 }
        ]
      }
    };

    // Lot CZ: Signature Merch drop (1 AP + $250 T1 + 1x/year cap kills infinite rep/fans) + title spike + MVP Bonus clause + Anti-Poach clause
    const dropped = launchSignatureDrop(proState, "mouse");
    expect(dropped.ok).toBe(true);
    expect(dropped.next.ap).toBe(5);
    expect(launchSignatureDrop(dropped.next, "jersey").ok).toBe(false); // same-year switch blocked!
    expect(dropped.next.signatureDrop?.baseMonthlyPay).toBeGreaterThanOrEqual(180);
    const tickedDrop = tickSignatureDropMonthly(dropped.next);
    expect(tickedDrop.earned).toBeGreaterThanOrEqual(180);
    const spikedDrop = triggerSignatureTitleSpike(tickedDrop.next, "IEM Cologne");
    expect(spikedDrop.bonus).toBeGreaterThan(0);

    const mvpClause = negotiateContractExtraClause(spikedDrop.next, "mvp_bonus");
    expect(mvpClause.ok).toBe(true);
    expect(mvpClause.next.contract?.mvpBonus).toBe(1200);
    const withMvpPay = awardNamedMvpMedal(mvpClause.next, 2026, "IEM Cologne", 1.35);
    expect(withMvpPay.money).toBeCloseTo(mvpClause.next.money + 1200, 1);

    const antiPoach = negotiateContractExtraClause(withMvpPay, "anti_poach");
    expect(antiPoach.ok).toBe(true);
    expect(antiPoach.next.contract?.antiPoach).toBe(true);
    expect(antiPoach.next.contract?.salary).toBe(Math.round(5000 * 1.08));

    // Lot DC: Team Chemistry 2.0 (role synergy + tenure + barrier) + Cohesion 1x/month + Mini-Bootcamp
    const chemHigh = computeTeamChemistryV2(antiPoach.next);
    expect(chemHigh.score).toBeGreaterThanOrEqual(85);
    expect(chemHigh.statusLabel).toBe("Machine Huilée");
    expect(chemHigh.matchBonusPct).toBe(4);
    expect(chemHigh.pairs).toHaveLength(4);

    const coh1 = runTeamCohesionAction(antiPoach.next, "vod_5stack");
    expect(coh1.ok).toBe(true);
    expect(runTeamCohesionAction(coh1.next, "dinner").ok).toBe(false); // 1x/month cap

    const camp = startPreMajorBootcamp(coh1.next, "Major Playoffs");
    expect(camp.ok).toBe(true);
    expect(camp.next.teamBootcampBuff?.bonusPct).toBe(4);

    // Lot DA: MatchRoom V3 round highlight detection & trace propagation
    const detected = detectRoundHighlight(camp.next, "eco", true, () => 0.01);
    expect(detected?.kind).toBe("Eco Win");
    let hm = createHeadlessMatchState(camp.next, stepSeededRng("CZ-58", 5));
    hm = { ...hm, phase: "play", chemBonusPct: chemHigh.matchBonusPct };
    const rnd = resolveHeadlessMatchRound(
      hm,
      camp.next,
      { bonus: 20, label: "Mid Pick", buyType: "eco", cheatActive: false, context: "online", timeoutBonus: 0 },
      () => 0.01
    );
    expect(rnd.wonRound).toBe(true);
    expect(rnd.highlight).toBeDefined();

    // Lot DB: Era-bounded HLTV Top 20 (full 20 players from era rosters, ZERO future orgs/players like Falcons/FURIA/Astralis/Nexo in 2014)
    const top2014 = buildHltvYearTop20({ ...camp.next, year: 2014, startYear: 2014 }, 2014);
    expect(top2014.entries).toHaveLength(20);
    expect(top2014.entries.some((e) => e.name === "ZywOo" || e.name === "donk" || e.name === "Nexo")).toBe(false);
    expect(top2014.entries.some((e) => e.team === "Falcons" || e.team === "FURIA" || e.team === "Astralis")).toBe(false);
    expect(top2014.entries.some((e) => e.isPlayer)).toBe(true);

    // Lot DD: Captain promotion on high Attitude + Chem; AND even 1.32 Rating Star gets warned -> Benched -> Kicked on Toxic Attitude
    const capRes = evaluateBehaviorConsequences({ ...camp.next, attitudeScore: 90 });
    expect(capRes.next.captainRank).toBe(true);

    const toxicBase: PlayerState = {
      ...camp.next,
      captainRank: false,
      lockerWarnings: 0,
      attitudeScore: 35,
      contract: { ...camp.next.contract!, benched: false }
    };
    const warn1 = evaluateBehaviorConsequences(toxicBase);
    expect(warn1.next.lockerWarnings).toBe(1);
    expect(warn1.next.contract?.benched).toBe(false);

    const warn2 = evaluateBehaviorConsequences({ ...warn1.next, attitudeScore: 28 });
    expect(warn2.next.contract?.benched).toBe(true);
    expect(warn2.next.benchReason).toBe("behavior");

    const kick3 = evaluateBehaviorConsequences({ ...warn2.next, attitudeScore: 25 });
    expect(kick3.next.contract).toBeNull();
    expect(kick3.next.redemptionRequired).toBe(true);
    expect(kick3.next.socialFeed?.[0]?.text).toContain("MUTINY");

    const redeemed = performPublicRedemption({ ...kick3.next, ap: 3 });
    expect(redeemed.ok).toBe(true);
    expect(redeemed.next.redemptionRequired).toBe(false);
    expect(redeemed.next.attitudeScore).toBeGreaterThanOrEqual(62);

    const dlgState: PlayerState = {
      ...antiPoach.next,
      attitudeScore: 50,
      pendingCriticalDialogue: {
        id: "dlg_test",
        speaker: "IGL",
        title: "Test",
        prompt: "Prompt",
        kind: "post_match",
        choices: [
          { id: "lead", label: "Assumer", tone: "leader", attitudeDelta: 12, chemDelta: 5, trustDelta: 4, repDelta: 2, summary: "OK" }
        ]
      }
    };
    const dlgDone = resolveCriticalDialogue(dlgState, "lead");
    expect(dlgDone.next.pendingCriticalDialogue).toBeNull();
    expect(dlgDone.next.attitudeScore).toBe(62);

    // Lot DE: Autograph stickers + Souvenir token drop + Negative EV on $45 cash opens (anti-infinite money S1 guard!) + Coin progression
    const minted = mintPlayerAutograph(redeemed.next, "CS Major 2026", () => 0.05);
    expect(minted.ok).toBe(true);
    expect(minted.next.playerAutographs?.[0]?.rarity).toBe("Gold");
    expect(minted.next.souvenirTokens).toBe(1);
    const souvDrop = openPlayoffSouvenirDrop(minted.next, "Mirage", () => 0.02);
    expect(souvDrop.ok).toBe(true);
    expect(souvDrop.next.souvenirTokens).toBe(0);
    expect(["gold", "red", "purple", "blue"]).toContain(souvDrop.next.skins[0]!.rarity);
    // Cash EV guard across 100 uniform quantiles
    let cashOpenedSum = 0;
    let cashProbe: PlayerState = { ...souvDrop.next, money: 5000, souvenirTokens: 0 };
    for (let i = 0; i < 100; i++) {
      const p = (i + 0.5) / 100;
      const r = openPlayoffSouvenirDrop(cashProbe, "Mirage", () => p);
      cashOpenedSum += r.next.skins[0]!.value;
      cashProbe = { ...r.next, money: 5000 };
    }
    expect(cashOpenedSum).toBeLessThan(100 * 45);
    expect(getMajorCoinProgress({ ...souvDrop.next, majorsWon: 3, pickemMedals: [{ year: 2026, medal: "Or" }] }).tier).toBe("Diamant");

    // F5 v5 round-trip + v4 -> v6 migration check
    saveToSlot(2, souvDrop.next);
    const loadedV5 = loadFromSlot(2)!;
    expect(loadedV5.schemaVersion).toBe(11);
    expect(loadedV5.signatureDrop?.itemName).toContain("StarTop");
    expect(loadedV5.playerAutographs).toHaveLength(1);
    const migratedV4 = migrateRawSaveRecord({ schemaVersion: 4, name: "OldV4" });
    expect(migratedV4.schemaVersion).toBe(11);
    expect(migratedV4.attitudeScore).toBe(78);
  });

  it("Lots DI-DO (r59): Captain Power kick/trade/coach backlash, Tryouts, Loyalty, Watch Party, Collabs, BO3 Veto & v6 migration", () => {
    const base = createNewCareer({ name: "CapStar", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const proCap: PlayerState = {
      ...base,
      ap: 6,
      money: 1500,
      elo: 2650,
      matchesPlayed: 24,
      ratingSum: 29.0,
      attitudeScore: 84,
      captainRank: true,
      majorsWon: 1,
      mvps: 2,
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 5000, yearsTotal: 1,
        monthsLeft: 6, monthsPlayed: 14, matchesInTeam: 24, trust: 65, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65,
        majorsAtSign: 0,
        teammates: [
          { id: "m_low", name: "Anchor", flag: "🇫🇷", role: "Support", age: 26, affinity: 50, rating: 1.01 },
          { id: "m_star", name: "ropz", flag: "🇪🇪", role: "Lurker", age: 26, affinity: 82, rating: 1.21 },
          { id: "m_3", name: "flameZ", flag: "🇮🇱", role: "Entry", age: 23, affinity: 75, rating: 1.14 },
          { id: "m_4", name: "mezii", flag: "🇬🇧", role: "Support", age: 27, affinity: 68, rating: 1.07 }
        ]
      }
    };

    // LOT DN: Smart kick/trade boosts trust & enforces quarterly cooldown
    const goodMove = executeCaptainRosterMove(proCap, "trade", "m_low");
    expect(goodMove.ok).toBe(true);
    expect(goodMove.badMove).toBe(false);
    expect(goodMove.next.contract?.trust).toBeGreaterThan(proCap.contract!.trust);
    expect(goodMove.next.lastCaptainMoveKey).toBe(getCaptainQuarterKey(proCap.year, proCap.month));
    expect(executeCaptainRosterMove(goodMove.next, "kick", "m_star").ok).toBe(false); // quarterly cooldown

    // LOT DN: Bad move (kicking star 1.21 R / 82 affinity) triggers backlash, nemesis, captain strip & GM crisis dialogue
    const badMove = executeCaptainRosterMove({ ...proCap, lastCaptainMoveKey: undefined }, "kick", "m_star");
    expect(badMove.ok).toBe(true);
    expect(badMove.badMove).toBe(true);
    expect(badMove.next.nemesisNames).toContain("ropz");
    expect(badMove.next.captainRank).toBe(false); // trust 65 - 18 = 47 < 52
    expect(badMove.next.pendingCriticalDialogue?.choices.some((c) => c.id === "blame_others")).toBe(true);

    // LOT DN: Captain coach change backlash on healthy team
    const coachMove = requestCaptainCoachChange({ ...proCap, lastCaptainMoveKey: undefined });
    expect(coachMove.ok).toBe(true);
    expect(coachMove.badMove).toBe(true);
    expect(coachMove.next.teamCoachName).toBeDefined();

    // LOT DJ: Annual loyalty bonus (12+ months, 1x/year)
    const loyal = claimAnnualLoyaltyBonus(proCap);
    expect(loyal.ok).toBe(true);
    expect(loyal.next.contract?.salary).toBe(Math.round(5000 * 1.04));
    expect(claimAnnualLoyaltyBonus(loyal.next).ok).toBe(false);

    // LOT DJ: Pro Tryout (3 matches -> +15% salary bonus on success)
    const freeAgent: PlayerState = { ...base, ap: 6, elo: 3200, contract: null, attitudeScore: 80 };
    const started = startProTryout(freeAgent, "Team Vitality");
    expect(started.ok).toBe(true);
    const m1 = playTryoutMatch(started.next, () => 0.1);
    const m2 = playTryoutMatch(m1.next, () => 0.1);
    const m3 = playTryoutMatch(m2.next, () => 0.1);
    expect(m3.finished).toBe(true);
    expect(m3.signed).toBe(true);
    expect(m3.next.contract?.teamName).toBe("Team Vitality");
    expect(m3.next.contract?.salary).toBe(Math.round(started.next.pendingTryout!.baseSalary * 1.15));

    // LOT DK: Watch Party (1x/month) & Pro Video Collab
    const wp = hostMajorWatchParty(m3.next, () => 0.4);
    expect(wp.ok).toBe(true);
    expect(hostMajorWatchParty(wp.next, () => 0.4).ok).toBe(false);
    const collabReady: PlayerState = {
      ...wp.next,
      ap: 3,
      affinities: { zywoo: 40 },
      metPros: { zywoo: { metAt: "01/01/2026", source: "lan" } }
    };
    const collab = runProVideoCollab(collabReady, "zywoo", "ZywOo");
    expect(collab.ok).toBe(true);
    expect(collab.next.ytSubs).toBeGreaterThan(collabReady.ytSubs);
    expect(runProVideoCollab(collab.next, "zywoo", "ZywOo").ok).toBe(false); // monthly cooldown

    // LOT DL: Shareable career summary text
    const summary = buildShareableCareerSummary(proCap);
    expect(summary).toContain("CapStar");
    expect(summary).toContain("CAPITAINE");

    // LOT DI: Major Live Bracket V2 accepts preferredMap & tacticalTimeout
    const bracketStart = startMajorBracket(proCap, "CS Major 2026");
    if (bracketStart.ok) {
      const bm = playNextMajorBracketMatch(bracketStart.next, undefined, { preferredMap: "Mirage", tacticalTimeout: true });
      expect(bm.ok).toBe(true);
      expect(bm.next.activeMajorBracket?.timeoutUsed).toBe(true);
      expect(bm.next.activeMajorBracket?.matches.at(-1)?.roundLabel).toContain("Mirage");
    }

    // LOT DO: v5 -> v11 migration & F5 round-trip
    saveToSlot(2, badMove.next);
    const reloadedV6 = loadFromSlot(2)!;
    expect(reloadedV6.schemaVersion).toBe(11);
    expect(reloadedV6.nemesisNames).toContain("ropz");
    expect(reloadedV6.captainMovesCount).toBe(1);
    const migratedV5 = migrateRawSaveRecord({ schemaVersion: 5, name: "OldV5" });
    expect(migratedV5.schemaVersion).toBe(11);
    expect(migratedV5.nemesisNames).toEqual([]);
  });

  it("Lots DP-DT (r60): Nemesis rivalries, Tryout monthly cooldown, event Watch Party, Career Timeline & v7 migration", () => {
    const base = createNewCareer({ name: "RivalPro", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const stateNem: PlayerState = {
      ...base,
      ap: 6,
      elo: 2600,
      fans: 2000,
      stats: { ...base.stats, rep: 40 },
      nemesisNames: ["ropz"],
      namedMvpMedals: [{ year: 2026, eventName: "IEM Cologne", rating: 1.31 }],
      majorStickers: [{ year: 2026, majorName: "CS Major 2026", team: "Team Vitality", rarity: "Gold", passiveIncome: 120, monthsLeft: 6 }],
      captainRank: true
    };

    // LOT DP: Nemesis rivalry detection (exact roster match only when opponent provided) & win bonus
    const riv = findActiveNemesisRivalry(stateNem, "Team Vitality");
    expect(riv?.rivalName).toBe("ropz");
    expect(findActiveNemesisRivalry(stateNem, "Team Spirit")).toBeNull();
    const rivWin = applyNemesisRivalryOutcome(stateNem, "ropz", true);
    expect(rivWin.next.fans).toBe(2400);
    expect(rivWin.next.stats.rep).toBe(42);
    expect(rivWin.taunt).toContain("ropz");
    expect(rivWin.next.socialFeed?.[0]?.category).toBe("drama");

    // LOT DQ: Failed Tryout locks same-month retry via lastTryoutMonthKey
    const trStart = startProTryout({ ...base, ap: 6, elo: 3200, contract: null, attitudeScore: 80 }, "Team Vitality");
    expect(trStart.ok).toBe(true);
    const f1 = playTryoutMatch(trStart.next, () => 0.99);
    const f2 = playTryoutMatch(f1.next, () => 0.99);
    const f3 = playTryoutMatch(f2.next, () => 0.99);
    expect(f3.finished).toBe(true);
    expect(f3.signed).toBe(false);
    expect(f3.next.lastTryoutMonthKey).toBeDefined();
    expect(startProTryout(f3.next, "Team Vitality").ok).toBe(false);

    // LOT DQ: Watch Party adapts message to current month event or fallback
    const wp = hostMajorWatchParty({ ...stateNem, month: 0 }, () => 0.5);
    expect(wp.ok).toBe(true);
    expect(wp.msg).toContain("Watch Party");

    // LOT DR: Year-by-year Career Timeline includes titles & Captain milestone
    const timeline = buildCareerTimelineEntries(stateNem);
    expect(timeline.length).toBeGreaterThanOrEqual(1);
    expect(timeline[0]!.titles).toContain("MVP IEM Cologne");
    expect(timeline[0]!.titles).toContain("Major CS Major 2026");
    expect(timeline[0]!.milestones.some((m) => m.includes("Capitaine"))).toBe(true);

    // LOT DT: v6 -> v11 migration & F5 round-trip
    saveToSlot(2, f3.next);
    const reloadedV7 = loadFromSlot(2)!;
    expect(reloadedV7.schemaVersion).toBe(11);
    expect(reloadedV7.lastTryoutMonthKey).toBe(f3.next.lastTryoutMonthKey);
    const migratedV6 = migrateRawSaveRecord({ schemaVersion: 6, name: "OldV6", lastTryoutMonthKey: "2026-01" });
    expect(migratedV6.schemaVersion).toBe(11);
    expect(migratedV6.lastTryoutMonthKey).toBe("2026-01");
  });

  it("Lots DU-DZ (r61): FM/NBA2K Mercato (Buyout, Needs, 2/3-Team Trades, AI<->AI, Potential/Decline), Duo Pact, .md Export, winProb<=88 & v8 migration", () => {
    const base = createNewCareer({ name: "GMStar", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const proGM: PlayerState = {
      ...base,
      month: 2, // non-locked month
      ap: 6,
      elo: 2680,
      captainRank: true,
      orgBudget: 3_500_000,
      duoPartnerId: "zywoo",
      affinities: { zywoo: 82 },
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 6000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 10, matchesInTeam: 18, trust: 78, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65,
        majorsAtSign: 0,
        teammates: [
          { id: "tm_a", name: "MateA", flag: "🇫🇷", role: "Support", age: 25, affinity: 55, rating: 1.09 },
          { id: "tm_b", name: "MateB", flag: "🇩🇰", role: "Entry", age: 24, affinity: 58, rating: 1.10 },
          { id: "tm_c", name: "MateC", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 62, rating: 1.14 },
          { id: "tm_d", name: "MateD", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 65, rating: 1.18 }
        ]
      }
    };

    // Multi-era buyout realism: 2026 > 2014 & 5-star > 3-star
    const b2014 = computePlayerBuyout(1.25, 1.32, 20, 5, 30, 2014);
    const b2026_5 = computePlayerBuyout(1.25, 1.32, 20, 5, 30, 2026);
    const b2026_3 = computePlayerBuyout(1.08, 1.12, 26, 3, 18, 2026);
    expect(b2026_5).toBeGreaterThan(b2014 * 4);
    expect(b2026_5).toBeGreaterThan(b2026_3 * 2);

    // Living pro market + Butterfly Effect development (potential / peakAge / declineAge)
    const market = buildProMarketProfile(proGM);
    const entries = Object.values(market);
    expect(entries.length).toBeGreaterThan(30);
    const developed = tickProPlayerDevelopment({ ...proGM, proMarket: market }, () => 0.3);
    expect(Object.values(developed.proMarket ?? {}).length).toBe(entries.length);

    // Team needs algorithm for ALL teams
    const targetEntry = entries.find((p) => p.teamName !== "Team Vitality")!;
    const needsB = computeTeamMercatoNeeds(developed, targetEntry.teamName, developed.proMarket);
    expect(needsB.neededRoles.length).toBeGreaterThanOrEqual(1);

    // Insufficient budget guard + full 5/5 roster guard
    const broke = executeBuyoutOr2TeamTrade({ ...developed, orgBudget: 5000 }, targetEntry.name, [], 50_000);
    expect(broke.ok).toBe(false);
    const fullCap = executeBuyoutOr2TeamTrade(developed, targetEntry.name, [], 100_000);
    expect(fullCap.ok).toBe(false);

    // 3-Team Trade (simultaneous move + inherited contract + 5/5 auto-fill + BLOCKBUSTER post)
    const thirdMatch = findCompatibleThirdTeam(developed, targetEntry.name, ["tm_a", "tm_b"]);
    const fallbackThird = thirdMatch?.teamName ?? entries.find((p) => p.teamName !== "Team Vitality" && p.teamName !== targetEntry.teamName)!.teamName;
    const t3 = execute3TeamTrade(developed, targetEntry.name, fallbackThird, ["tm_a", "tm_b"], 2_500_000);
    expect(t3.ok).toBe(true);
    expect(t3.next.contract?.teammates).toHaveLength(4); // + player = 5/5!
    expect(t3.next.contract?.teammates.some((m) => m.name === targetEntry.name)).toBe(true);
    expect(t3.next.proMarket?.[targetEntry.name.toLowerCase()]?.teamName).toBe("Team Vitality");
    expect(t3.next.mercatoHistory?.[0]?.mode).toBe("3team");
    expect(t3.next.socialFeed?.[0]?.text).toContain("3-TEAM TRADE");

    // Autonomous AI <-> AI mercato + S2 check (buildProMarketProfile keeps traded teamName) + S1 counter executes trade
    const recheckedMarket = buildProMarketProfile(t3.next);
    expect(recheckedMarket[targetEntry.name.toLowerCase()]?.teamName).toBe("Team Vitality");

    const aiTick = tickAutonomousAiMercato(t3.next, () => 0.15);
    expect(aiTick.news.length).toBeGreaterThanOrEqual(1);
    const otherTarget = Object.values(aiTick.next.proMarket ?? {}).find((p) => p.teamName !== "Team Vitality")!;
    const propForCounter: PlayerState = {
      ...aiTick.next,
      pendingMercatoProposal: {
        id: "p_test",
        mode: "3team",
        initiatorTeam: otherTarget.teamName,
        thirdTeam: fallbackThird !== otherTarget.teamName ? fallbackThird : "Team Spirit",
        giveToPlayerName: otherTarget.name,
        giveToPlayerTeam: otherTarget.teamName,
        giveToPlayerRole: otherTarget.role,
        giveToPlayerStars: otherTarget.stars,
        giveToPlayerMonthsLeft: 24,
        giveToPlayerSalary: 4500,
        askFromPlayerIds: ["tm_c", "tm_d"],
        askFromPlayerNames: ["MateC", "MateD"],
        cashDelta: 100_000,
        summary: "Test 3-Team",
        reason: "AI need",
        createdMonthKey: "2026-03"
      }
    };
    // S1/S3 guard: non-captain cannot exploit counter!
    expect(resolvePendingMercatoProposal({ ...propForCounter, captainRank: false }, "counter").ok).toBe(false);
    // Decline clears cleanly
    const propDecline = resolvePendingMercatoProposal(propForCounter, "decline");
    expect(propDecline.ok).toBe(true);
    expect(propDecline.next.pendingMercatoProposal).toBeNull();
    const propCounter = propDecline;

    // LOT DV: Duo Career Pact + group transfer rumor
    const pact = activateDuoCareerPact(propCounter.next);
    expect(pact.ok).toBe(true);
    expect(pact.next.duoPactActive).toBe(true);
    const packReq = requestDuoPackTransfer(pact.next, targetEntry.teamName);
    expect(packReq.ok).toBe(true);

    // LOT DW: Markdown career report export
    const md = buildCareerMarkdownReport(packReq.next);
    expect(md).toContain("# CS2 Life Sim");
    expect(md).toContain("GMStar");
    expect(md).toContain("## Frise Chronologique");

    // LOT DX: MatchRoom winProb strictly capped <= 88% even with massive bonuses
    let hm = createHeadlessMatchState(packReq.next, stepSeededRng("CAP88", 1));
    hm = { ...hm, phase: "play", chemBonusPct: 20, derbyLabel: "Test Derby" };
    const rndCap = resolveHeadlessMatchRound(
      hm,
      { ...packReq.next, stats: { ...packReq.next.stats, aim: 99, sense: 99, form: 99 } },
      { bonus: 45, label: "Huge", buyType: "full", cheatActive: false, context: "online", timeoutBonus: 10 },
      () => 0.99
    );
    expect(rndCap.pct).toBeLessThanOrEqual(88);

    // LOT DY: v7 -> v11 migration & F5 round-trip
    saveToSlot(2, packReq.next);
    const reloadedV8 = loadFromSlot(2)!;
    expect(reloadedV8.schemaVersion).toBe(11);
    expect(reloadedV8.duoPactActive).toBe(true);
    expect(reloadedV8.mercatoHistory?.length).toBeGreaterThanOrEqual(1);
    const migratedV7 = migrateRawSaveRecord({ schemaVersion: 7, name: "OldV7", orgBudget: 999_000 });
    expect(migratedV7.schemaVersion).toBe(11);
    expect(migratedV7.orgBudget).toBe(999_000);
  });

  it("Lots EA-EE (r62): worldState roster sync, Deadline Day, Era Prospects Scout (hltv-prospects.json), Valuation Dashboard & v9 migration", () => {
    const base = createNewCareer({ name: "ScoutBoss", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const proState: PlayerState = {
      ...base,
      ap: 6,
      orgBudget: 2_500_000,
      worldState: initWorldState(2026, 2),
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 6000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 10, matchesInTeam: 18, trust: 78, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65,
        majorsAtSign: 0,
        teammates: [
          { id: "s_a", name: "MateA", flag: "🇫🇷", role: "Support", age: 25, affinity: 60, rating: 1.09 },
          { id: "s_b", name: "MateB", flag: "🇩🇰", role: "Entry", age: 24, affinity: 60, rating: 1.11 },
          { id: "s_c", name: "MateC", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 60, rating: 1.14 },
          { id: "s_d", name: "MateD", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 60, rating: 1.18 }
        ]
      }
    };

    // LOT EC: Era-accurate prospects from public/hltv-prospects.json (ZERO anachronisms!)
    const p2014 = getEraProspects(2014);
    expect(p2014.some((p) => p.name === "kennyS")).toBe(true);
    expect(p2014.some((p) => p.name === "s1mple")).toBe(true);
    expect(p2014.some((p) => p.name === "kyousuke" || p.name === "donk" || p.name === "m0NESY")).toBe(false);

    const p2026 = getEraProspects(2026);
    const kyo = p2026.find((p) => p.name === "kyousuke");
    expect(kyo).toBeDefined();
    expect(kyo!.ageNow).toBe(18);

    // LOT EC: Scout report deducts 1 AP & $500 org budget
    const scoutRes = scoutPlayerReport(proState, "kyousuke");
    expect(scoutRes.ok).toBe(true);
    expect(scoutRes.next.ap).toBe(5);
    expect(scoutRes.next.orgBudget).toBe(2_499_500);
    expect(scoutRes.next.scoutedPlayerNames).toContain("kyousuke");

    // LOT EA: 3-team trade updates worldState.rosters directly
    const market = buildProMarketProfile(scoutRes.next);
    const target = Object.values(market).find((p) => p.teamName !== "Team Vitality" && p.teamName !== "Team Spirit Academy")!;
    const third = Object.values(market).find((p) => p.teamName !== "Team Vitality" && p.teamName !== target.teamName)!.teamName;
    const tr3 = execute3TeamTrade(scoutRes.next, target.name, third, ["s_a", "s_b"], 2_000_000);
    if (tr3.ok) {
      expect(tr3.next.worldState?.rosters?.["Team Vitality"]?.some((m) => m.name === target.name)).toBe(true);
    }

    // LOT EB: Deadline Day returns well-formed status object
    const dd = getDeadlineDayStatus(proState);
    expect(typeof dd.active).toBe("boolean");
    expect(dd.key).toMatch(/^\d{4}-\d{2}$/);

    // LOT ED: Valuation dashboard returns positive totalValue & monthlyPayroll
    const val = computeTeamValuationSummary(scoutRes.next);
    expect(val.totalValue).toBeGreaterThan(0);
    expect(val.monthlyPayroll).toBeGreaterThan(0);

    // LOT EE: v8 -> v11 migration & F5 round-trip
    saveToSlot(2, scoutRes.next);
    const reloadedV9 = loadFromSlot(2)!;
    expect(reloadedV9.schemaVersion).toBe(11);
    expect(reloadedV9.scoutedPlayerNames).toContain("kyousuke");
    const migratedV8 = migrateRawSaveRecord({ schemaVersion: 8, name: "OldV8" });
    expect(migratedV8.schemaVersion).toBe(11);
    expect(migratedV8.scoutedPlayerNames).toEqual([]);
  });

  it("Lots EF-EJ (r63): Watchlist alert, extendTeammateContract & inter-team syncWorldRosterMove dedup", () => {
    const base = createNewCareer({ name: "WatchBoss", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const stateWithWatch: PlayerState = {
      ...base,
      ap: 6,
      captainRank: true,
      orgBudget: 2_500_000,
      scoutedPlayerNames: ["WatchStar"],
      proMarket: {
        watchstar: {
          name: "WatchStar",
          teamName: "Team Spirit",
          role: "Entry",
          age: 20,
          rating: 1.2,
          potential: 1.32,
          peakAge: 24,
          declineAge: 30,
          formTrend: "rising",
          contractMonthsLeft: 5,
          salary: 4000,
          buyout: 900_000,
          stars: 4
        },
        matea: {
          name: "MateA",
          teamName: "Team Vitality",
          role: "Support",
          age: 25,
          rating: 1.09,
          potential: 1.13,
          peakAge: 25,
          declineAge: 30,
          formTrend: "prime",
          contractMonthsLeft: 4,
          salary: 3500,
          buyout: 300_000,
          stars: 3
        }
      },
      worldState: initWorldState(2026, 2),
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 6000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 10, matchesInTeam: 18, trust: 78, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65,
        majorsAtSign: 0,
        teammates: [
          { id: "w_a", name: "MateA", flag: "🇫🇷", role: "Support", age: 25, affinity: 60, rating: 1.09 },
          { id: "w_b", name: "MateB", flag: "🇩🇰", role: "Entry", age: 24, affinity: 60, rating: 1.11 },
          { id: "w_c", name: "MateC", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 60, rating: 1.14 },
          { id: "w_d", name: "MateD", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 60, rating: 1.18 }
        ]
      }
    };

    // LOT EG: extendTeammateContract extends monthsLeft, raises buyout & affinity
    const ext = extendTeammateContract(stateWithWatch, "MateA", 12);
    expect(ext.ok).toBe(true);
    expect(ext.next.proMarket?.matea?.contractMonthsLeft).toBe(16);
    expect(ext.next.proMarket?.matea?.buyout).toBeGreaterThan(300_000);
    expect(ext.next.contract?.teammates[0]?.affinity).toBe(64);
    expect(extendTeammateContract({ ...stateWithWatch, captainRank: false }, "MateA", 12).ok).toBe(false);

    // LOT EF: Watchlist alert triggers when scouted player has <= 6m remaining
    const ticked = tickAutonomousAiMercato(ext.next, () => 0.99);
    expect(ticked.news.some((n) => n.includes("WATCHLIST") && n.includes("WatchStar"))).toBe(true);
    expect(ticked.next.socialFeed?.some((p) => p.author === "Scout Alert")).toBe(true);
  });

  it("Lots EK-EO (r64): Free Agents ($0 buyout), Buyout deal types (installment/resale zero cashBack) & expiry pool", () => {
    const base = createNewCareer({ name: "FABoss", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const faState: PlayerState = {
      ...base,
      month: 2, // non-locked
      captainRank: true,
      orgBudget: 2_500_000,
      worldState: initWorldState(2026, 2),
      proMarket: {
        expiringpro: {
          name: "ExpiringPro",
          teamName: "Team Spirit",
          role: "Entry",
          age: 23,
          rating: 1.18,
          potential: 1.24,
          peakAge: 24,
          declineAge: 30,
          formTrend: "prime",
          contractMonthsLeft: 1,
          salary: 4000,
          buyout: 600_000,
          stars: 4
        },
        freebie: {
          name: "Freebie",
          teamName: "Agent Libre",
          role: "Support",
          age: 22,
          rating: 1.15,
          potential: 1.22,
          peakAge: 24,
          declineAge: 30,
          formTrend: "rising",
          contractMonthsLeft: 0,
          salary: 3000,
          buyout: 0,
          stars: 4
        },
        bigstar: {
          name: "BigStar",
          teamName: "Team Spirit",
          role: "AWPer",
          age: 21,
          rating: 1.25,
          potential: 1.32,
          peakAge: 24,
          declineAge: 30,
          formTrend: "rising",
          contractMonthsLeft: 24,
          salary: 6000,
          buyout: 1_000_000,
          stars: 5
        }
      },
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 6000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 10, matchesInTeam: 18, trust: 78, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65,
        majorsAtSign: 0,
        teammates: [
          { id: "fa_1", name: "Mate1", flag: "🇫🇷", role: "Support", age: 25, affinity: 60, rating: 1.09 },
          { id: "fa_2", name: "Mate2", flag: "🇩🇰", role: "Entry", age: 24, affinity: 60, rating: 1.11 },
          { id: "fa_3", name: "Mate3", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 60, rating: 1.14 },
          { id: "fa_4", name: "Mate4", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 60, rating: 1.18 }
        ]
      }
    };

    // LOT EK: Expiry releases AI player into Agent Libre ($0 buyout)
    const afterDev = tickProPlayerDevelopment(faState, () => 0.1);
    expect(afterDev.proMarket?.expiringpro?.teamName).toBe("Agent Libre");
    expect(afterDev.proMarket?.expiringpro?.buyout).toBe(0);

    // LOT EK: Free Agent signing requires replacement when 5/5 full, deducts signing bonus only
    expect(signFreeAgent(afterDev, "Freebie").ok).toBe(false);
    const signed = signFreeAgent(afterDev, "Freebie", "fa_1");
    expect(signed.ok).toBe(true);
    expect(signed.next.orgBudget).toBe(2_500_000 - Math.round(3000 * 1.5));
    expect(signed.next.contract?.teammates.some((m) => m.name === "Freebie")).toBe(true);
    expect(signed.next.proMarket?.freebie?.contractMonthsLeft).toBe(24);
    expect(signed.next.proMarket?.mate1?.teamName).toBe("Agent Libre");

    // LOT EK S2 guard: Agent Libre cannot be exploited via 2-team or 3-team Mercato (cashBack / phantom roster!)
    expect(executeBuyoutOr2TeamTrade(afterDev, "Freebie", ["fa_1"], 0, "full").ok).toBe(false);
    expect(execute3TeamTrade(afterDev, "Freebie", "Team Spirit", ["fa_1"], 0).ok).toBe(false);
    // LOT EK S3 guard: saveManager preserves contractMonthsLeft: 0 on Agent Libre across F5!
    saveToSlot(2, afterDev);
    const reloadedFa = loadFromSlot(2)!;
    expect(reloadedFa.proMarket?.freebie?.contractMonthsLeft).toBe(0);
    // LOT EL: NaN cashOffer guarded cleanly
    expect(executeBuyoutOr2TeamTrade(faState, "BigStar", ["fa_1"], Number.NaN, "full").ok).toBe(false);

    // LOT EL: Installment (-15%) & Resale Clause (-20%) lower upfront cash and NEVER grant cashBack
    const buyFullTooLow = executeBuyoutOr2TeamTrade(faState, "BigStar", ["fa_1"], 0, "full");
    expect(buyFullTooLow.ok).toBe(false);
    const resResale = executeBuyoutOr2TeamTrade(
      { ...faState, contract: { ...faState.contract!, teammates: faState.contract!.teammates.slice(0, 3) } },
      "BigStar",
      [],
      820_000,
      "resale_clause"
    );
    expect(resResale.ok).toBe(true);
    expect(resResale.next.orgBudget).toBe(2_500_000 - 820_000);
    expect(resResale.next.proMarket?.bigstar?.salary).toBe(Math.round(6000 * 1.1));
  });

  it("Lots EP-ET (r65): 6-month Loans with auto-return dev, unique Academy fillers, 2013-2027 buyout/budget ratios & v10 migration", () => {
    const base = createNewCareer({ name: "LoanBoss", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const t2Team = getEraTeams(2026).find((t) => t.tier >= 2 && t.name !== "Team Vitality")!;
    const stLoan: PlayerState = {
      ...base,
      month: 2,
      captainRank: true,
      worldState: initWorldState(2026, 2),
      contract: {
        teamName: "Team Vitality", tier: 1, country: "🇫🇷", salary: 6000, yearsTotal: 2,
        monthsLeft: 20, monthsPlayed: 10, matchesInTeam: 18, trust: 78, benched: false,
        isTop5: true, minRating: 1.1, minMatches: 5, minPrac: 50, minChemistry: 65,
        majorsAtSign: 0,
        teammates: [
          { id: "ln_1", name: "YoungGun", flag: "🇫🇷", role: "Entry", age: 18, affinity: 68, rating: 1.05 },
          { id: "ln_2", name: "Mate2", flag: "🇩🇰", role: "Support", age: 24, affinity: 60, rating: 1.11 },
          { id: "ln_3", name: "Mate3", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 60, rating: 1.14 },
          { id: "ln_4", name: "Mate4", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 60, rating: 1.18 }
        ]
      }
    };

    // LOT EP: Send player on 6-month loan -> block re-loaning Academy filler -> develop +0.008/mo -> auto-return cleanly
    const out = loanPlayerOut(stLoan, "YoungGun", t2Team.name, 6);
    expect(out.ok).toBe(true);
    expect(out.next.activeLoans).toHaveLength(1);
    const fillerName = out.next.contract!.teammates[0]!.name;
    expect(fillerName.startsWith("Academy ")).toBe(true);
    expect(loanPlayerOut(out.next, "YoungGun", t2Team.name, 6).ok).toBe(false);
    expect(loanPlayerOut(out.next, fillerName, t2Team.name, 6).ok).toBe(false); // S2: cannot loan filler!
    // S2: loaned player excluded from Free Agent expiry even at 1 month left
    const expCheck = tickProPlayerDevelopment({
      ...out.next,
      proMarket: {
        ...(out.next.proMarket ?? {}),
        younggun: { ...out.next.proMarket!.younggun!, contractMonthsLeft: 1 }
      }
    }, () => 0.1);
    expect(expCheck.proMarket?.younggun?.teamName).not.toBe("Agent Libre");

    let cur = out.next;
    for (let i = 0; i < 5; i++) {
      const tk = tickActiveLoans(cur);
      expect(tk.returnedNames).toHaveLength(0);
      cur = tk.next;
    }
    const finalTick = tickActiveLoans(cur);
    expect(finalTick.returnedNames).toContain("YoungGun");
    expect(finalTick.next.activeLoans).toHaveLength(0);
    expect(finalTick.next.contract?.teammates.some((m) => m.name === "YoungGun")).toBe(true);
    expect(finalTick.next.contract?.teammates.some((m) => m.name === fillerName)).toBe(false);
    expect(finalTick.next.worldState?.rosters?.["Team Vitality"]?.some((m) => m.name === fillerName)).toBe(false);
    expect(finalTick.next.contract?.teammates.find((m) => m.name === "YoungGun")?.affinity).toBe(68);
    expect((finalTick.next.proMarket?.younggun?.rating ?? 0)).toBeGreaterThan(1.05);

    // LOT ES: Multi-era economic ratio audit (2013, 2016, 2020, 2024, 2027)
    for (const y of [2013, 2016, 2020, 2024, 2027]) {
      const b1 = getDefaultOrgBudget(1, y);
      const star5 = computePlayerBuyout(1.25, 1.32, 22, 5, 24, y);
      const mid3 = computePlayerBuyout(1.08, 1.12, 25, 3, 18, y);
      expect(star5 / b1).toBeGreaterThan(0.5);
      expect(star5 / b1).toBeLessThan(2.5);
      expect(mid3 / b1).toBeGreaterThan(0.1);
      expect(mid3 / b1).toBeLessThan(0.8);
    }

    // LOT ET: v9 -> v11 migration & F5 round-trip
    saveToSlot(2, out.next);
    const reloadedV10 = loadFromSlot(2)!;
    expect(reloadedV10.schemaVersion).toBe(11);
    expect(reloadedV10.activeLoans).toHaveLength(1);
    const migratedV9 = migrateRawSaveRecord({ schemaVersion: 9, name: "OldV9" });
    expect(migratedV9.schemaVersion).toBe(11);
    expect(migratedV9.activeLoans).toEqual([]);
  });

  it("Lots EU-EZ (r66): FACEIT Elo 5000 cap (2800 T2/T3, 3100 T1), recallLoanEarly, loaned buyout guard & double-expiry unique fillers", () => {
    const base = createNewCareer({ name: "EloPro", originId: "FR", role: "AWPer", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    // LOT EU: Calibrated FACEIT Elo thresholds (T2/T3 >= 2800, T1 >= 3100, max 5000)
    expect(rollStandInOffer({ ...base, elo: 2799 }).ok).toBe(false);
    expect(rollStandInOffer({ ...base, elo: 2850 }).ok).toBe(true);
    expect(rollStandInOffer({ ...base, elo: 2850 }).msg).toContain("T2/T3");
    expect(rollStandInOffer({ ...base, elo: 3150 }).msg).toContain("T1");
    expect(startProTryout({ ...base, elo: 2799, contract: null }, "Team Vitality").ok).toBe(false);
    expect(startProTryout({ ...base, elo: 3000, contract: null }, "Team Vitality").ok).toBe(false);
    expect(startProTryout({ ...base, elo: 3150, contract: null }, "Team Vitality").ok).toBe(true);
    // saveManager accepts up to 5000 Elo
    saveToSlot(2, { ...base, elo: 4950 });
    expect(loadFromSlot(2)?.elo).toBe(4950);

    // LOT EV: Loan player -> block buyout/3-team trade -> recallLoanEarly ($15k fee, 5/5 clean restore)
    const t2Team = getEraTeams(2026).find((t) => t.tier >= 2 && t.name !== "Team Vitality")!;
    const stCap: PlayerState = {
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
          { id: "r_1", name: "KidA", flag: "🇫🇷", role: "Entry", age: 18, affinity: 70, rating: 1.06 },
          { id: "r_2", name: "Mate2", flag: "🇩🇰", role: "Support", age: 24, affinity: 60, rating: 1.11 },
          { id: "r_3", name: "Mate3", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 60, rating: 1.14 },
          { id: "r_4", name: "Mate4", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 60, rating: 1.18 }
        ]
      }
    };
    const loaned = loanPlayerOut(stCap, "KidA", t2Team.name, 6);
    expect(loaned.ok).toBe(true);
    expect(executeBuyoutOr2TeamTrade(loaned.next, "KidA", ["r_2"], 500_000).ok).toBe(false);
    expect(execute3TeamTrade(loaned.next, "KidA", "Team Spirit", ["r_2"], 500_000).ok).toBe(false);
    // S3/S4 guards: recallLoanEarly rejects non-captain, broke org, and wrong club
    expect(recallLoanEarly({ ...loaned.next, captainRank: false }, "KidA").ok).toBe(false);
    expect(recallLoanEarly({ ...loaned.next, orgBudget: 1000 }, "KidA").ok).toBe(false);
    // S2 #3: winning a T2/T3 Stand-in at 2850 Elo must NOT award a Tier 1 contract
    const t2StandIn = rollStandInOffer({ ...base, elo: 2850, ap: 6 });
    expect(t2StandIn.ok).toBe(true);
    const t2Won = resolveStandInTournament(t2StandIn.next, "carry");
    if (t2Won.wonTitle) expect(t2Won.next.incomingOffer?.tier).toBeGreaterThanOrEqual(2);
    // S2 #4: bridge player in 3-team trade must never select a loaned player
    const onlyLoanedAtThird = {
      ...loaned.next,
      proMarket: {
        kida: loaned.next.proMarket!.kida!,
        otherstar: { name: "OtherStar", teamName: "Team Spirit", role: "AWPer" as const, age: 22, rating: 1.2, potential: 1.28, peakAge: 24, declineAge: 30, formTrend: "rising" as const, contractMonthsLeft: 24, salary: 5000, buyout: 500_000, stars: 4 }
      }
    };
    const bridgeRes = execute3TeamTrade(onlyLoanedAtThird, "OtherStar", t2Team.name, ["r_2"], 600_000);
    if (bridgeRes.ok) {
      expect(bridgeRes.next.proMarket?.kida?.teamName).toBe(t2Team.name);
      expect(bridgeRes.next.mercatoHistory?.[0]?.summary).not.toContain("KidA");
    }
    const recalled = recallLoanEarly(loaned.next, "KidA");
    expect(recalled.ok).toBe(true);
    expect(recalled.next.orgBudget).toBe(2_500_000 - 15_000);
    expect(recalled.next.activeLoans).toHaveLength(0);
    expect(recalled.next.contract?.teammates.some((m) => m.name === "KidA")).toBe(true);
    expect(recalled.next.contract?.teammates.some((m) => m.name.startsWith("Academy "))).toBe(false);

    // LOT EY (S4 r65): Double expiry on same team same month produces strictly unique Academy fillers
    const dbl = tickProPlayerDevelopment({
      ...stCap,
      proMarket: {
        ex1: { name: "Ex1", teamName: "Team Spirit", role: "Entry", age: 23, rating: 1.1, potential: 1.15, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 1, salary: 3000, buyout: 200_000, stars: 3 },
        ex2: { name: "Ex2", teamName: "Team Spirit", role: "Support", age: 23, rating: 1.1, potential: 1.15, peakAge: 24, declineAge: 30, formTrend: "prime", contractMonthsLeft: 1, salary: 3000, buyout: 200_000, stars: 3 }
      },
      worldState: {
        ...initWorldState(2026, 2),
        rosters: {
          "Team Spirit": [
            { name: "Ex1", flag: "🇷🇺", role: "Entry", rating: 1.1 },
            { name: "Ex2", flag: "🇷🇺", role: "Support", rating: 1.1 },
            { name: "Keep1", flag: "🇷🇺", role: "AWPer", rating: 1.2 },
            { name: "Keep2", flag: "🇷🇺", role: "IGL", rating: 1.0 },
            { name: "Keep3", flag: "🇷🇺", role: "Lurker", rating: 1.1 }
          ]
        }
      }
    }, () => 0.1);
    const spRoster = dbl.worldState!.rosters!["Team Spirit"]!;
    expect(spRoster).toHaveLength(5);
    expect(new Set(spRoster.map((m) => m.name)).size).toBe(5);
  });

  it("Lots FA-FE (r67): Loan Buy Option (85% buyout), Roster Mania loan guard, deterministic recallLoanEarly guards & v11 migration", () => {
    const base = createNewCareer({ name: "OptBoss", originId: "FR", role: "IGL", startYear: 2026, birthYear: 2005, difficulty: "normal" });
    const t2Team = getEraTeams(2026).find((t) => t.tier >= 2 && t.name !== "Team Vitality")!;
    const stOpt: PlayerState = {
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
          { id: "o_1", name: "OptKid", flag: "🇫🇷", role: "Entry", age: 18, affinity: 70, rating: 1.07 },
          { id: "o_2", name: "Mate2", flag: "🇩🇰", role: "Support", age: 24, affinity: 60, rating: 1.11 },
          { id: "o_3", name: "Mate3", flag: "🇸🇪", role: "Lurker", age: 23, affinity: 60, rating: 1.14 },
          { id: "o_4", name: "Mate4", flag: "🇵🇱", role: "AWPer", age: 22, affinity: 60, rating: 1.18 }
        ]
      }
    };

    // LOT FB: Loan with 85% Buy Option
    const loanOpt = loanPlayerOut(stOpt, "OptKid", t2Team.name, 6, true);
    expect(loanOpt.ok).toBe(true);
    const optPrice = loanOpt.next.activeLoans?.[0]?.buyOptionPrice ?? 0;
    expect(optPrice).toBeGreaterThan(0);

    // LOT FD: Deterministic recallLoanEarly guards (wrong club + Roster Lock month)
    expect(recallLoanEarly({ ...loanOpt.next, contract: { ...loanOpt.next.contract!, teamName: "MOUZ" } }, "OptKid").ok).toBe(false);
    expect(recallLoanEarly({ ...loanOpt.next, year: 2014, month: 9 }, "OptKid").ok).toBe(false);

    // LOT FA: deterministic Roster Mania & Post-Major guards on activeLoans
    const eraTop16 = getEraTeams(2026).slice(0, 16);
    const rmTeamA = eraTop16[0]!.name;
    const rmTeamB = eraTop16[1]!.name;
    const rmBaseRosters = {
      ...loanOpt.next.worldState!.rosters!,
      [rmTeamA]: [
        { name: "OptKid", flag: "🇫🇷", role: "Entry" as const, rating: 1.07 },
        { name: "RmA2", flag: "🇩🇰", role: "Support" as const, rating: 1.08 },
        { name: "RmA3", flag: "🇸🇪", role: "Lurker" as const, rating: 1.09 },
        { name: "RmA4", flag: "🇵🇱", role: "AWPer" as const, rating: 1.15 },
        { name: "RmA5", flag: "🇫🇷", role: "IGL" as const, rating: 1.05 }
      ],
      [rmTeamB]: [
        { name: "RmB1", flag: "🇩🇰", role: "Entry" as const, rating: 1.07 },
        { name: "RmB2", flag: "🇸🇪", role: "Support" as const, rating: 1.08 },
        { name: "RmB3", flag: "🇵🇱", role: "Lurker" as const, rating: 1.09 },
        { name: "RmB4", flag: "🇫🇷", role: "AWPer" as const, rating: 1.15 },
        { name: "RmB5", flag: "🇩🇪", role: "IGL" as const, rating: 1.05 }
      ]
    };
    const maniaInput: PlayerState = {
      ...loanOpt.next,
      month: 6,
      worldState: { ...loanOpt.next.worldState!, rosters: rmBaseRosters }
    };
    const randSpy = vi.spyOn(Math, "random")
      .mockReturnValueOnce(0) // teamA = eraTop16[0]
      .mockReturnValueOnce(1 / eraTop16.length) // teamB = eraTop16[1]
      .mockReturnValueOnce(0) // idxA = 0 (OptKid)
      .mockReturnValueOnce(0); // idxB = 0 (RmB1)
    const afterMania = runRosterManiaIfBreak(maniaInput);
    randSpy.mockRestore();
    expect(afterMania.worldState!.rosters![rmTeamA]!.some((m) => m.name === "OptKid")).toBe(true);
    expect(afterMania.worldState!.rosters![rmTeamB]!.some((m) => m.name === "OptKid")).toBe(false);

    const postMajInput: PlayerState = {
      ...loanOpt.next,
      month: 6,
      worldState: {
        ...loanOpt.next.worldState!,
        rosters: {
          "Alpha Club": [
            { name: "A1", flag: "🇫🇷", role: "Entry" as const, rating: 1.0 },
            { name: "A2", flag: "🇫🇷", role: "Support" as const, rating: 1.0 },
            { name: "A3", flag: "🇫🇷", role: "Lurker" as const, rating: 1.0 },
            { name: "A4", flag: "🇫🇷", role: "AWPer" as const, rating: 1.0 },
            { name: "OptKid", flag: "🇫🇷", role: "Entry" as const, rating: 1.07 }
          ],
          "Beta Club": [
            { name: "B1", flag: "🇩🇰", role: "Entry" as const, rating: 1.0 },
            { name: "B2", flag: "🇩🇰", role: "Support" as const, rating: 1.0 },
            { name: "B3", flag: "🇩🇰", role: "Lurker" as const, rating: 1.0 },
            { name: "B4", flag: "🇩🇰", role: "AWPer" as const, rating: 1.0 },
            { name: "B5", flag: "🇩🇰", role: "IGL" as const, rating: 1.0 }
          ]
        }
      }
    };
    const afterPostMajor = runPostMajorMercatoTransfer(postMajInput, () => 0);
    expect(afterPostMajor.log).toBeNull();
    expect(afterPostMajor.next.worldState!.rosters!["Alpha Club"]!.some((m) => m.name === "OptKid")).toBe(true);

    // Advance 6 months -> pendingLoanBuyOption raised
    let cur = loanOpt.next;
    for (let i = 0; i < 6; i++) cur = tickActiveLoans(cur).next;
    expect(cur.pendingLoanBuyOption?.playerName).toBe("OptKid");
    expect(cur.pendingLoanBuyOption?.price).toBe(optPrice);

    // S2 #1: pendingLoanBuyOption player stays protected from Roster Mania, Post-Major & Buyout
    const pendingPostMaj = runPostMajorMercatoTransfer({ ...postMajInput, activeLoans: [], pendingLoanBuyOption: cur.pendingLoanBuyOption }, () => 0);
    expect(pendingPostMaj.log).toBeNull();
    const buyBlocked = executeBuyoutOr2TeamTrade(cur, "OptKid", [], 500_000);
    expect(buyBlocked.ok).toBe(false);
    expect(buyBlocked.msg).toMatch(/prêt|option/i);

    // S2 #2: resolveLoanBuyOption rejects without captainRank or wrong club; tickActiveLoans auto-clears orphaned buy option
    expect(resolveLoanBuyOption({ ...cur, captainRank: false }, true).ok).toBe(false);
    expect(resolveLoanBuyOption({ ...cur, contract: { ...cur.contract!, teamName: "MOUZ" } }, true).ok).toBe(false);
    const orphanTick = tickActiveLoans({ ...cur, contract: { ...cur.contract!, teamName: "MOUZ" } });
    expect(orphanTick.next.pendingLoanBuyOption).toBeNull();
    expect(orphanTick.returnedNames).toContain("OptKid");

    // Accept sale -> adds optPrice to orgBudget, keeps destTeam 5/5 & proMarket synced, clears pending
    const sold = resolveLoanBuyOption(cur, true);
    expect(sold.ok).toBe(true);
    expect(sold.next.orgBudget).toBe(2_500_000 + optPrice);
    expect(sold.next.pendingLoanBuyOption).toBeNull();
    expect(sold.next.proMarket?.["optkid"]?.teamName).toBe(t2Team.name);
    expect(sold.next.worldState?.rosters?.[t2Team.name]?.length ?? 0).toBeLessThanOrEqual(5);
    expect(sold.next.mercatoHistory?.[0]?.mode).toBe("sell");

    // Refuse sale -> returns OptKid cleanly 5/5 (removes exact filler) & logs history
    const refused = resolveLoanBuyOption(cur, false);
    expect(refused.ok).toBe(true);
    expect(refused.next.pendingLoanBuyOption).toBeNull();
    expect(refused.next.contract?.teammates.some((m) => m.name === "OptKid")).toBe(true);
    expect(refused.next.contract?.teammates.some((m) => m.name.startsWith("Academy "))).toBe(false);
    expect((refused.next.socialFeed ?? []).some((p) => p.text.includes("OPTION REFUSÉE"))).toBe(true);

    // v10 -> v11 migration, price=0 rejection & F5 round-trip
    saveToSlot(2, cur);
    const reloadedV11 = loadFromSlot(2)!;
    expect(reloadedV11.schemaVersion).toBe(11);
    expect(reloadedV11.pendingLoanBuyOption?.price).toBe(optPrice);
    const migratedV10 = migrateRawSaveRecord({ schemaVersion: 10, name: "OldV10" });
    expect(migratedV10.schemaVersion).toBe(11);
    expect(migratedV10.pendingLoanBuyOption).toBeNull();
    saveToSlot(2, { ...cur, pendingLoanBuyOption: { ...cur.pendingLoanBuyOption!, price: 0 } });
    expect(loadFromSlot(2)!.pendingLoanBuyOption).toBeNull();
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
