import { describe, expect, it, vi } from "vitest";
import versionJson from "../../public/version.json";
import { PATCH_NOTES, PATCH_REVISION } from "../data/patchNotes";

let forceRetiredLegend = false;
vi.mock("../data/teamHistory", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../data/teamHistory")>();
  return {
    ...actual,
    resolvePlayerEraState: (...args: Parameters<typeof actual.resolvePlayerEraState>) => {
      const res = actual.resolvePlayerEraState(...args);
      return forceRetiredLegend ? { ...res, retired: true } : res;
    }
  };
});
import { claimAcademyScholarship } from "./academyScholarshipEngine";
import { HISTORICAL_CHALLENGES } from "./challengesEngine";
import { canRunCharityShowmatch, runCharityShowmatch } from "./charityAndPortfolioEngine";
import {
  evaluateBehaviorConsequences,
  getLocalizedCriticalDialogue,
  performPublicRedemption,
  resolveCriticalDialogue,
  runTeamCohesionAction,
  startPreMajorBootcamp
} from "./chemistryAndAttitudeEngine";
import { releaseOrgRosterMember, triggerEarlyContractExtension } from "./coachRosterMgmtEngine";
import { createNewCareer } from "./gameLogic";
import {
  applyRosterLockOnTransfer,
  claimFranchisePlayerClause,
  recordGrandSlamEventResult,
  runTeamMapScrim,
  skipMinorEventForRecovery
} from "./grandSlamAndCareerProEngine";
import { getNationalEloRank, runMentalResetSession } from "./mentalCoachEngine";
import { activateVipFanClub, dropTeamMerchBatch, tickVipFanClubMonthly } from "./merchAndFanClubEngine";
import {
  buyGamingHouseUpgrade,
  getGamingHouseUpgradeText,
  getIntegrityBadge,
  reviewOverwatchCase,
  tickGamingHouseUpgradesMonthly
} from "./overwatchAndUpgradesEngine";
import { analyzeLastMatchReplay, claimTwitchPartnerPayout } from "./replayAnalysisEngine";
import {
  applyDerbyOutcome,
  getRoleHeadToHeadComparison,
  openGenuinePinCapsule,
  resolveStandInTournament,
  rollStandInOffer
} from "./standInDerbyPinsEngine";
import type { LangCode, PlayerState } from "../types/game";
import hltvTabRaw from "../components/tabs/HltvTab.tsx?raw";
import hltvDetailModalsRaw from "../components/tabs/hltv/HltvDetailModals.tsx?raw";
import criticalDialogueModalRaw from "../components/modals/CriticalDialogueModal.tsx?raw";
import appUpdateOverlaysRaw from "../components/AppUpdateOverlays.tsx?raw";
import startScreenRaw from "../components/StartScreen.tsx?raw";

const ALL_LANGS: LangCode[] = ["fr", "en", "es", "pt", "ru", "de"];
const NON_FR_LANGS: LangCode[] = ["en", "es", "pt", "ru", "de"];

function makeBase(): PlayerState {
  return createNewCareer({
    name: "R102Tester",
    originId: "FR",
    role: "AWPer",
    startYear: 2026,
    birthYear: 2005,
    difficulty: "normal",
    runSeed: "R102-SEED"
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
    monthsPlayed: 3,
    matchesInTeam: 6,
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

describe("r102: 10 localized engine modules (6 langs, success + error), HltvDetailModals (<1600 l.) & S3/S4 closure", () => {
  it("localizes both error and success outputs across all 10 engine modules for all 6 languages with formatMoney consistency", () => {
    const base = makeBase();
    const pro: PlayerState = {
      ...base,
      money: 15000,
      ap: 6,
      elo: 3200,
      fans: 25000,
      twitchSubs: 1200,
      matchesPlayed: 20,
      ratingSum: 26,
      tiltLevel: 40,
      seasonFatigue: 50,
      attitudeScore: 92,
      redemptionRequired: true,
      contract: makeContract(),
      recentMatches: [
        {
          date: "1/01/2026",
          enemy: "G2",
          map: "Mirage",
          score: "13-9",
          won: true,
          rating: 1.25,
          eloDelta: 25,
          side: "CT"
        }
      ],
      pendingStandIn: { teamName: "NAVI", eventName: "IEM Cologne 2026", monthKey: "2026-01" },
      ownTeam: {
        name: "MyOrg",
        tag: "MYO",
        tier: 2,
        org: { name: "MyOrg", treasury: 5000, revenueSplit: 0.7, prestige: 50 },
        localLanWins: 2,
        eseaDiv: "Intermediate",
        eseaWins: 4,
        createdAt: "2026-01-01",
        members: [
          { id: "p1", name: "Alpha", flag: "🇫🇷", role: "Entry", elo: 2400 },
          { id: "p2", name: "Beta", flag: "🇫🇷", role: "Support", elo: 2300 }
        ]
      },
      academy: {
        id: "vit-acad",
        name: "Vitality Academy",
        parentTeam: "Team Vitality",
        parentTier: 1,
        level: "elite",
        country: "🇫🇷",
        allowance: 500,
        monthsLeft: 10,
        monthsPlayed: 2,
        renewed: false,
        trust: 75,
        promoElo: 2800,
        youthWins: 5,
        teammates: makeContract().teammates
      }
    };

    // 1. coachRosterMgmtEngine (success + error)
    const extFail = ALL_LANGS.map((l) => triggerEarlyContractExtension(base, l));
    expect(extFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(extFail.map((r) => r.msg)).size).toBe(6);
    const extOk = ALL_LANGS.map((l) => triggerEarlyContractExtension(pro, l));
    expect(extOk.every((r) => r.ok)).toBe(true);
    expect(new Set(extOk.map((r) => r.msg)).size).toBe(6);
    const relFail = ALL_LANGS.map((l) => releaseOrgRosterMember(base, "missing", l));
    expect(relFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(relFail.map((r) => r.msg)).size).toBe(6);
    const relOk = ALL_LANGS.map((l) => releaseOrgRosterMember(pro, "p2", l));
    expect(relOk.every((r) => r.ok)).toBe(true);
    expect(new Set(relOk.map((r) => r.msg)).size).toBe(6);

    // 2. academyScholarshipEngine (success + error)
    const scholFail = ALL_LANGS.map((l) => claimAcademyScholarship(base, l));
    expect(scholFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(scholFail.map((r) => r.msg)).size).toBe(6);
    const scholOk = ALL_LANGS.map((l) => claimAcademyScholarship(pro, l));
    expect(scholOk.every((r) => r.ok)).toBe(true);
    expect(new Set(scholOk.map((r) => r.msg)).size).toBe(6);

    // 3. overwatchAndUpgradesEngine (success + error + upgrade names + integrity badge + monthly tick)
    const curMk = `${base.year}-${String(base.month + 1).padStart(2, "0")}`;
    const owFail = ALL_LANGS.map((l) => reviewOverwatchCase({ ...base, overwatchMonthKey: curMk }, "guilty", l));
    expect(owFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(owFail.map((r) => r.msg)).size).toBe(6);
    const owOk = ALL_LANGS.map((l) => reviewOverwatchCase(pro, "guilty", l));
    expect(owOk.every((r) => r.ok)).toBe(true);
    expect(new Set(owOk.map((r) => r.msg)).size).toBe(6);

    const ghFail = ALL_LANGS.map((l) => buyGamingHouseUpgrade(base, "subtick_srv", l));
    expect(ghFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(ghFail.map((r) => r.msg)).size).toBe(6);
    const ghSubOk = ALL_LANGS.map((l) => buyGamingHouseUpgrade(pro, "subtick_srv", l));
    expect(ghSubOk.every((r) => r.ok)).toBe(true);
    expect(ghSubOk.find((_, i) => ALL_LANGS[i] === "en")!.msg).toContain("Private Subtick Server");
    expect(ghSubOk.find((_, i) => ALL_LANGS[i] === "de")!.msg).toContain("Privater Subtick-Server");
    expect(ghSubOk.find((_, i) => ALL_LANGS[i] === "ru")!.msg).toContain("Приватный Subtick-сервер");
    const ghGymOk = ALL_LANGS.map((l) => buyGamingHouseUpgrade(pro, "gym_kine", l));
    expect(ghGymOk.every((r) => r.ok)).toBe(true);
    expect(new Set(ghGymOk.map((r) => r.msg)).size).toBe(6);
    expect(getGamingHouseUpgradeText("gym_kine", "en").desc).toContain("Health");
    expect(getIntegrityBadge(base).label).toBe("Trusted");
    expect(new Set(ALL_LANGS.map((l) => getIntegrityBadge(base, l).label)).size).toBe(6);

    const withGh: PlayerState = { ...base, gamingHouseUpgrades: ["data_analyst"] };
    expect(tickGamingHouseUpgradesMonthly(withGh, "fr").log ?? "").toContain("Santé");
    expect(tickGamingHouseUpgradesMonthly(withGh, "en").log ?? "").toContain("Health");
    expect(tickGamingHouseUpgradesMonthly(withGh, "de").log ?? "").toContain("Gesundheit");

    // 4. merchAndFanClubEngine (success + error + FR/EN/RU/DE formatMoney check)
    const merchFail = ALL_LANGS.map((l) => dropTeamMerchBatch(base, l));
    expect(merchFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(merchFail.map((r) => r.msg)).size).toBe(6);
    const merchOk = ALL_LANGS.map((l) => dropTeamMerchBatch(pro, l));
    expect(merchOk.every((r) => r.ok)).toBe(true);
    expect(new Set(merchOk.map((r) => r.msg)).size).toBe(6);
    const vipFail = ALL_LANGS.map((l) => activateVipFanClub(base, l));
    expect(vipFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(vipFail.map((r) => r.msg)).size).toBe(6);
    const vipOk = ALL_LANGS.map((l) => activateVipFanClub(pro, l));
    expect(vipOk.every((r) => r.ok)).toBe(true);
    expect(new Set(vipOk.map((r) => r.msg)).size).toBe(6);

    const withVip: PlayerState = { ...base, vipFanClub: true, fans: 12000 };
    const vipFr = tickVipFanClubMonthly(withVip, "fr").log ?? "";
    expect(vipFr).not.toMatch(/\+\$\d/);
    expect(vipFr).toContain("$");
    expect(tickVipFanClubMonthly(withVip, "en").log ?? "").toContain("memberships");
    expect(tickVipFanClubMonthly(withVip, "ru").log ?? "").toContain("подписки");
    expect(tickVipFanClubMonthly(withVip, "de").log ?? "").toContain("Abos");

    // 5. mentalCoachEngine (success + error + national rank)
    const mentalFail = ALL_LANGS.map((l) => runMentalResetSession({ ...base, money: 0 }, l));
    expect(mentalFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(mentalFail.map((r) => r.msg)).size).toBe(6);
    const mentalOk = ALL_LANGS.map((l) => runMentalResetSession(pro, l));
    expect(mentalOk.every((r) => r.ok)).toBe(true);
    expect(new Set(mentalOk.map((r) => r.msg)).size).toBe(6);
    expect(getNationalEloRank(pro, "ru").rankLabel).toContain("в стране");

    // 6. replayAnalysisEngine (success + error)
    const repFail = ALL_LANGS.map((l) => analyzeLastMatchReplay(base, l));
    expect(repFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(repFail.map((r) => r.msg)).size).toBe(6);
    const repOk = ALL_LANGS.map((l) => analyzeLastMatchReplay(pro, l));
    expect(repOk.every((r) => r.ok)).toBe(true);
    expect(new Set(repOk.map((r) => r.msg)).size).toBe(6);
    const twFail = ALL_LANGS.map((l) => claimTwitchPartnerPayout(base, l));
    expect(twFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(twFail.map((r) => r.msg)).size).toBe(6);
    const twClaimedFail = claimTwitchPartnerPayout({ ...pro, twitchPartnerMonthKey: `${pro.year}-${String(pro.month + 1).padStart(2, "0")}` }, "pt");
    expect(twClaimedFail.ok).toBe(false);
    expect(twClaimedFail.msg).toContain("Parceiro Twitch");
    const twOk = ALL_LANGS.map((l) => claimTwitchPartnerPayout(pro, l));
    expect(twOk.every((r) => r.ok)).toBe(true);
    expect(new Set(twOk.map((r) => r.msg)).size).toBe(6);

    // 7. charityAndPortfolioEngine (success + error)
    const canChFail = ALL_LANGS.map((l) => canRunCharityShowmatch(base, l));
    expect(canChFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(canChFail.map((r) => r.reason)).size).toBe(6);
    const chFail = ALL_LANGS.map((l) => runCharityShowmatch(base, l));
    expect(chFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(chFail.map((r) => r.msg)).size).toBe(6);
    const chOk = ALL_LANGS.map((l) => runCharityShowmatch(pro, l));
    expect(chOk.every((r) => r.ok)).toBe(true);
    expect(new Set(chOk.map((r) => r.msg)).size).toBe(6);

    // 8. grandSlamAndCareerProEngine (success + error + formatMoney without +$)
    const gsEn = recordGrandSlamEventResult(pro, "IEM Cologne 2026", "Team Vitality", true, "en").message ?? "";
    const gsRu = recordGrandSlamEventResult(pro, "IEM Cologne 2026", "Team Vitality", true, "ru").message ?? "";
    expect(gsEn).toContain("org prize");
    expect(gsRu).toContain("клубу");
    const franFail = ALL_LANGS.map((l) => claimFranchisePlayerClause(base, l));
    expect(franFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(franFail.map((r) => r.msg)).size).toBe(6);
    const franOk = ALL_LANGS.map((l) => claimFranchisePlayerClause(pro, l));
    expect(franOk.every((r) => r.ok)).toBe(true);
    expect(new Set(franOk.map((r) => r.msg)).size).toBe(6);
    for (const r of franOk) {
      expect(r.msg).not.toMatch(/\+\$\d/);
      expect(r.msg).toContain("$");
    }
    const skipFail = ALL_LANGS.map((l) => skipMinorEventForRecovery({ ...base, seasonFatigue: 0 }, l));
    expect(skipFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(skipFail.map((r) => r.msg)).size).toBe(6);
    const skipOk = ALL_LANGS.map((l) => skipMinorEventForRecovery(pro, l));
    expect(skipOk.every((r) => r.ok)).toBe(true);
    expect(new Set(skipOk.map((r) => r.msg)).size).toBe(6);
    const scrimFail = ALL_LANGS.map((l) => runTeamMapScrim(base, "Mirage", l));
    expect(scrimFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(scrimFail.map((r) => r.msg)).size).toBe(6);
    const scrimOk = ALL_LANGS.map((l) => runTeamMapScrim(pro, "Mirage", l));
    expect(scrimOk.every((r) => r.ok)).toBe(true);
    // EN/ES/PT intentionally share standard CS2 esports loanword phrasing ("Team Scrim Mirage").
    expect(new Set(scrimOk.map((r) => r.msg)).size).toBeGreaterThanOrEqual(4);
    expect(scrimOk[0]!.msg).toContain("Team Scrim Mirage :");
    expect(scrimOk[4]!.msg).toContain("Командный скрим");
    expect(scrimOk[5]!.msg).toContain("Team-Scrim");
    const lockCandidates = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
      .map((month) => applyRosterLockOnTransfer({ ...base, month }, "en").log)
      .filter((x): x is string => Boolean(x));
    expect(lockCandidates.length).toBeGreaterThan(0);
    expect(lockCandidates[0]).toContain("late transfer");

    // 9. chemistryAndAttitudeEngine (actions + error + DIALOGUE_BANK + ultimatum + captain promotion)
    const cohFail = ALL_LANGS.map((l) => runTeamCohesionAction({ ...pro, ap: 0 }, "dinner", l));
    expect(cohFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(cohFail.map((r) => r.msg)).size).toBe(6);
    const cohOk = ALL_LANGS.map((l) => runTeamCohesionAction(pro, "dinner", l));
    expect(cohOk.every((r) => r.ok)).toBe(true);
    expect(new Set(cohOk.map((r) => r.msg)).size).toBe(6);
    const campFail = ALL_LANGS.map((l) => startPreMajorBootcamp({ ...pro, ap: 0 }, undefined, l));
    expect(campFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(campFail.map((r) => r.msg)).size).toBe(6);
    const campOk = ALL_LANGS.map((l) => startPreMajorBootcamp(pro, undefined, l));
    expect(campOk.every((r) => r.ok)).toBe(true);
    expect(new Set(campOk.map((r) => r.msg)).size).toBe(6);
    const redFail = ALL_LANGS.map((l) => performPublicRedemption({ ...pro, redemptionRequired: false }, l));
    expect(redFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(redFail.map((r) => r.msg)).size).toBe(6);
    const redOk = ALL_LANGS.map((l) => performPublicRedemption(pro, l));
    expect(redOk.every((r) => r.ok)).toBe(true);
    expect(new Set(redOk.map((r) => r.msg)).size).toBe(6);
    const capLogs = ALL_LANGS.map((l) => evaluateBehaviorConsequences(pro, l).logs[0] ?? "");
    expect(new Set(capLogs).size).toBe(6);
    expect(capLogs.every((txt) => txt.includes("🎖️"))).toBe(true);

    const dlgSample: NonNullable<PlayerState["pendingCriticalDialogue"]> = {
      id: "igl_exec_clash",
      speaker: "IGL & Coach",
      title: "FR",
      prompt: "FR",
      kind: "post_match",
      choices: [{ id: "adapt", label: "FR", tone: "leader", attitudeDelta: 8, chemDelta: 8, trustDelta: 6, repDelta: 3, summary: "FR" }]
    };
    const ultSample: NonNullable<PlayerState["pendingCriticalDialogue"]> = {
      id: "ultimatum_2026_1",
      speaker: "GM",
      title: "FR",
      prompt: "FR",
      kind: "ultimatum",
      choices: [{ id: "humble", label: "FR", tone: "leader", attitudeDelta: 16, chemDelta: 10, trustDelta: 10, repDelta: 2, summary: "FR" }]
    };
    expect(new Set(ALL_LANGS.map((l) => getLocalizedCriticalDialogue(dlgSample, l).title)).size).toBe(6);
    expect(new Set(ALL_LANGS.map((l) => getLocalizedCriticalDialogue(ultSample, l, 1.32).title)).size).toBe(6);
    const resDlg = resolveCriticalDialogue({ ...pro, pendingCriticalDialogue: dlgSample }, "adapt", "en");
    expect(resDlg.log).toContain("Tactical tension in debrief");
    expect(resDlg.log).toContain("Maturity praised by the staff");
    expect(criticalDialogueModalRaw).toContain('res.log.includes("⚠️")');

    // 10. standInDerbyPinsEngine (success + error + formatMoney + non-vacuous retired legend via mock)
    const standFail = ALL_LANGS.map((l) => rollStandInOffer({ ...base, elo: 1000 }, l));
    expect(standFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(standFail.map((r) => r.msg)).size).toBe(6);
    const standOk = ALL_LANGS.map((l) => rollStandInOffer({ ...pro, contract: null, pendingStandIn: null }, l));
    expect(standOk.every((r) => r.ok)).toBe(true);
    expect(new Set(standOk.map((r) => r.msg)).size).toBe(6);
    const resStandFail = ALL_LANGS.map((l) => resolveStandInTournament({ ...base, pendingStandIn: null }, "carry", l));
    expect(resStandFail.every((r) => !r.ok)).toBe(true);
    expect(new Set(resStandFail.map((r) => r.msg)).size).toBe(6);
    const resStandOk = ALL_LANGS.map((l) => resolveStandInTournament(pro, "carry", l));
    expect(resStandOk.every((r) => r.ok)).toBe(true);
    expect(new Set(resStandOk.map((r) => r.msg)).size).toBe(6);
    expect(resStandOk[0]!.msg).not.toMatch(/\+\$\d/);

    const pinFailRes = ALL_LANGS.map((l) => openGenuinePinCapsule({ ...base, money: 0 }, undefined, l));
    expect(pinFailRes.every((r) => !r.ok)).toBe(true);
    expect(new Set(pinFailRes.map((r) => r.msg)).size).toBe(6);
    expect(pinFailRes[0]!.msg).not.toMatch(/^\$\d+/);
    const pinOk = ALL_LANGS.map((l) => openGenuinePinCapsule(pro, () => 0, l));
    expect(pinOk.every((r) => r.ok)).toBe(true);
    expect(new Set(pinOk.map((r) => r.msg)).size).toBe(6);
    const pinDup = openGenuinePinCapsule({ ...pro, genuinePins: [pinOk[0]!.pin!] }, () => 0, "fr");
    expect(pinDup.msg).not.toMatch(/\+\$\d/);
    expect(pinDup.msg).toContain("$");

    const derbyEn = applyDerbyOutcome(base, "El Classico", true, "en").socialFeed?.[0]?.text ?? "";
    expect(derbyEn).toContain("CLASSICO WON");

    // Non-vacuous execution of the real retired-legend branch inside getRoleHeadToHeadComparison across all 6 langs.
    forceRetiredLegend = true;
    try {
      expect(getRoleHeadToHeadComparison(base, "fr").legendTeam).toContain("(Retraité)");
      expect(getRoleHeadToHeadComparison(base, "en").legendTeam).toContain("(Retired)");
      expect(getRoleHeadToHeadComparison(base, "es").legendTeam).toContain("(Retirado)");
      expect(getRoleHeadToHeadComparison(base, "pt").legendTeam).toContain("(Aposentado)");
      expect(getRoleHeadToHeadComparison(base, "ru").legendTeam).toContain("(На пенсии)");
      expect(getRoleHeadToHeadComparison(base, "de").legendTeam).toContain("(Im Ruhestand)");
      for (const l of NON_FR_LANGS) {
        expect(getRoleHeadToHeadComparison(base, l).legendTeam).not.toContain("(Retraité)");
      }
    } finally {
      forceRetiredLegend = false;
    }
  });

  it("extracts HltvDetailModals so HltvTab stays under 1,600 lines with 6-lang modals", () => {
    const hltvLines = hltvTabRaw.split(/\r?\n/).length;
    expect(hltvLines).toBeLessThan(1600);
    expect(hltvTabRaw).toContain("HltvDetailModals");
    expect(hltvTabRaw).not.toContain("aria-label={`Profil ${player.name}`}");
    expect(hltvDetailModalsRaw).toContain('role="dialog"');
    expect(hltvDetailModalsRaw).toContain("formatMoney(player.marketValue, lang)");
    expect(hltvDetailModalsRaw).not.toContain(">Valeur marchande<");
    expect(hltvDetailModalsRaw).not.toContain(">Transfert<");
  });

  it("keeps pre-alpha locks, zero .reverse(), and syncs 2026-12-27-r102", () => {
    expect(appUpdateOverlaysRaw).not.toContain(".reverse()");
    expect(startScreenRaw).toContain('<option value="hard" disabled>');
    expect(startScreenRaw).toContain('const isCoachRole = r.id === "Coach";');
    expect(startScreenRaw).toContain('id="cs2-challenge"');
    expect(startScreenRaw).toContain("disabled={true}");
    expect(HISTORICAL_CHALLENGES.length).toBe(5);
    expect(HISTORICAL_CHALLENGES.every((c) => c.locked === true)).toBe(true);

    const revMatch = /^\d{4}-\d{2}-\d{2}-r(\d+)$/.exec(PATCH_REVISION);
    expect(revMatch).not.toBeNull();
    expect(Number(revMatch![1])).toBeGreaterThanOrEqual(102);
    expect(versionJson.revision).toBe(PATCH_REVISION);
    for (const l of ALL_LANGS) {
      const sumMatch = /r91–r(\d+)/.exec((PATCH_NOTES[0]!.summary[l] ?? "").trim());
      expect(sumMatch).not.toBeNull();
      expect(Number(sumMatch![1])).toBeGreaterThanOrEqual(102);
      expect((PATCH_NOTES[0]!.items[0]!.text[l] ?? "").trim().length).toBeGreaterThan(20);
    }
  });
});
