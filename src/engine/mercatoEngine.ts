import prospectsFile from "../../public/hltv-prospects.json";
import { getEraTeams, TIER_CONTRACT_RULES } from "../data/gameData";
import { generateNewgensForYear } from "./regionalAndNewgenEngine";
import { getTeamRosterForYear } from "../data/rostersByEra";
import { getTeamTrophiesForYear } from "../data/teamHistory";
import { getMajorRosterLockStatus } from "./grandSlamAndCareerProEngine";
import {
  ensureFiveActiveRoster,
  fillPlayerRosterEmergency,
  getActiveRosterCount,
  getProtectedLoanNames,
  isPlayerRosterIncomplete
} from "./mercatoRosterGuard";
export {
  ensureFiveActiveRoster,
  fillPlayerRosterEmergency,
  getActiveRosterCount,
  getProtectedLoanNames,
  isPlayerRosterIncomplete
};
import { buildRealHltvMercatoFeed, type HltvMercatoFeedItem } from "./mercatoFeedEngine";
import { createMercatoLoansEngine } from "./mercatoLoansEngine";
import { createMercatoAiEngine } from "./mercatoAiEngine";
import { createMercatoTradesEngine } from "./mercatoTradesEngine";
export { buildRealHltvMercatoFeed, type HltvMercatoFeedItem };
import { computeTeamChemistryV2 } from "./chemistryAndAttitudeEngine";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, computeEraBuyoutMultiplier, computeEraSalaryMultiplier, formatMoney, getCareerRating, getEraScaledSalaryRange } from "./utils";
import { pickLang } from "../i18n/uiText";
import {
  mAgentGoalMsg,
  mDramaMsg,
  mDuoAndWarMsg,
  mExtendMateMsg,
  mIncomingSellOnNote,
  mPropMsg,
  mRenegMsg,
  mRosterLock,
  mScoutMsg,
  mSellOnNote,
  mSignFreeMsg,
  mTxt
} from "../i18n/mercatoEngineText";
import { computeBuyoutClause } from "./proCareerEngine";
import type { LangCode, PlayerState, RoleId, SocialPost, Teammate } from "../types/game";

import {
  buildCareerCompareVerdictText,
  buildCareerMarkdownReport,
  buildMercatoCsv,
  parseCareerJsonExport,
  safeNonNegFinite,
  type AnnualSeasonSnapshot,
  type MercatoHistoryItem,
  type ParsedCareerComparison
} from "./mercatoExports";
export {
  buildCareerCompareVerdictText,
  buildCareerMarkdownReport,
  buildMercatoCsv,
  parseCareerJsonExport,
  type AnnualSeasonSnapshot,
  type MercatoHistoryItem,
  type ParsedCareerComparison
};

export type ProMarketEntry = NonNullable<PlayerState["proMarket"]>[string];
export type MercatoProposal = NonNullable<PlayerState["pendingMercatoProposal"]>;
export type BuyoutDealType = "full" | "installment" | "resale_clause";

export interface TeamMercatoNeeds {
  teamName: string;
  tier: 1 | 2 | 3;
  orgBudget: number;
  neededRoles: RoleId[];
  targetPlayerNames: string[];
  tradablePlayerNames: string[];
}

const ALL_ROLES: RoleId[] = ["AWPer", "IGL", "Entry", "Lurker", "Support"];

function syncWorldRosterMove(
  worldState: PlayerState["worldState"],
  playerName: string,
  fromTeam: string,
  toTeam: string,
  fallbackRole: RoleId,
  fallbackRating: number
): PlayerState["worldState"] {
  if (!worldState?.rosters) return worldState;
  const nextRosters = { ...worldState.rosters };
  const fromList = nextRosters[fromTeam] ? [...nextRosters[fromTeam]!] : [];
  const idx = fromList.findIndex((m) => m.name.toLowerCase() === playerName.toLowerCase());
  const moved =
    idx >= 0
      ? fromList.splice(idx, 1)[0]!
      : { name: playerName, flag: "🌍", role: fallbackRole, rating: fallbackRating };
  let resolvedMoved = moved;
  if (idx >= 0) nextRosters[fromTeam] = fromList;
  else {
    // S4 r62/r63 guard: deduplicate playerName across ALL other rosters while preserving original metadata
    for (const [teamKey, list] of Object.entries(nextRosters)) {
      if (teamKey === toTeam) continue;
      const hit = list.find((m) => m.name.toLowerCase() === playerName.toLowerCase());
      if (hit) {
        if (resolvedMoved === moved) resolvedMoved = hit;
        nextRosters[teamKey] = list.filter((m) => m.name.toLowerCase() !== playerName.toLowerCase());
      }
    }
  }
  if (toTeam) {
    const toList = nextRosters[toTeam] ? [...nextRosters[toTeam]!] : [];
    if (!toList.some((m) => m.name.toLowerCase() === playerName.toLowerCase())) {
      toList.push(resolvedMoved);
      nextRosters[toTeam] = toList;
    }
  }
  return { ...worldState, rosters: nextRosters };
}

export function getDeadlineDayStatus(state: PlayerState): { active: boolean; majorName?: string; daysLeft: number; key: string } {
  const lockNow = getMajorRosterLockStatus(state.year, state.month);
  const nextMonth = (state.month + 1) % 12;
  const nextYear = state.month === 11 ? state.year + 1 : state.year;
  const lockNext = getMajorRosterLockStatus(nextYear, nextMonth);
  const active = !lockNow.locked && lockNext.locked;
  const daysInMonth = new Date(Date.UTC(state.year, state.month + 1, 0)).getUTCDate();
  const safeDay = Number.isFinite(state.day) ? Math.max(1, Math.min(daysInMonth, Math.floor(state.day))) : 1;
  const daysLeft = active ? Math.max(1, daysInMonth - safeDay + 1) : 0;
  return {
    active,
    majorName: lockNext.upcomingMajorName,
    daysLeft,
    key: `${state.year}-${String(state.month + 1).padStart(2, "0")}`
  };
}

export function getAgentMercatoPerks(tier: number | undefined): {
  commissionPct: number;
  salaryBonusPct: number;
  tradeBlockShield: number;
  proposalBoost: number;
} {
  if (tier === 3) return { commissionPct: 15, salaryBonusPct: 15, tradeBlockShield: 0.2, proposalBoost: 0.2 };
  if (tier === 2) return { commissionPct: 10, salaryBonusPct: 8, tradeBlockShield: 0.1, proposalBoost: 0.1 };
  if (tier === 1) return { commissionPct: 5, salaryBonusPct: 4, tradeBlockShield: 0.05, proposalBoost: 0.05 };
  return { commissionPct: 0, salaryBonusPct: 0, tradeBlockShield: 0, proposalBoost: 0 };
}

export function getAgentAnnualGoal(state: PlayerState, lang: LangCode = "fr"): {
  active: boolean;
  code: "t3" | "t2" | "t1" | "none";
  label: string;
  met: boolean;
  claimed: boolean;
  bonusCash: number;
} {
  const tier = state.agentTier ?? 0;
  if (tier < 1) return { active: false, code: "none", label: "", met: false, claimed: false, bonusCash: 0 };
  const rating = getCareerRating(state);
  const eraMult = computeEraSalaryMultiplier(state.year);
  const bonusCash = Math.round((tier === 3 ? 12_000 : tier === 2 ? 5_000 : 2_000) * eraMult);
  const claimed = state.agentGoalClaimedYear === state.year;
  const orWord = mTxt(lang, { fr: "ou", en: "or", es: "o", pt: "ou", ru: "или", de: "oder" });
  if (tier === 3) {
    return { active: true, code: "t3", label: `Rating ≥ 1.15 ${orWord} 1 Major`, met: rating >= 1.15 || state.majorsWon >= 1, claimed, bonusCash };
  }
  if (tier === 2) {
    return { active: true, code: "t2", label: `Elo ≥ 2600 ${orWord} 1 S-Tier`, met: state.elo >= 2600 || state.sTierWins >= 1, claimed, bonusCash };
  }
  return { active: true, code: "t1", label: "Rating ≥ 1.10", met: rating >= 1.1, claimed, bonusCash };
}

export function claimAgentAnnualGoal(state: PlayerState, lang: LangCode = "fr"): { ok: boolean; next: PlayerState; msg: string } {
  if (state.banType || state.ended) return { ok: false, next: state, msg: mAgentGoalMsg(lang, "ended") };
  const goal = getAgentAnnualGoal(state, lang);
  if (!goal.active) return { ok: false, next: state, msg: mAgentGoalMsg(lang, "inactive") };
  if (goal.claimed) return { ok: false, next: state, msg: mAgentGoalMsg(lang, "claimed") };
  if (!goal.met) return { ok: false, next: state, msg: mAgentGoalMsg(lang, "unmet", { label: goal.label }) };
  return {
    ok: true,
    next: {
      ...state,
      agentGoalClaimedYear: state.year,
      money: Math.round((state.money + goal.bonusCash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + goal.bonusCash) * 100) / 100
    },
    msg: mAgentGoalMsg(lang, "ok", { bonusTxt: formatMoney(goal.bonusCash, lang), year: state.year })
  };
}

export interface EraProspectDef {
  name: string;
  flag: string;
  birthYear: number;
  role: RoleId;
  team: string;
  rating: number;
  potential: number;
  minEraYear: number;
  ageNow: number;
  estimatedBuyout: number;
  isNewgen?: boolean;
}

export function getEraProspects(
  year: number,
  worldRosters?: Record<string, Array<{ name: string }>>,
  worldTeams?: Record<string, { rank: number }>
): EraProspectDef[] {
  const raw = Array.isArray((prospectsFile as { prospects?: unknown[] }).prospects)
    ? ((prospectsFile as { prospects: Array<Record<string, unknown>> }).prospects)
    : [];
  const t1Names = new Set(getEraTeams(year).filter((t) => t.tier === 1).map((t) => t.name));
  const isTop15Team = (teamName: string) =>
    worldTeams && worldTeams[teamName] ? worldTeams[teamName]!.rank <= 15 : t1Names.has(teamName);
  const playerCurrentTeam = new Map<string, string>();
  if (worldRosters) {
    for (const [teamName, roster] of Object.entries(worldRosters)) {
      for (const m of roster) playerCurrentTeam.set(m.name.toLowerCase(), teamName);
    }
  }

  const out: EraProspectDef[] = [];
  for (const p of raw) {
    const minEraYear = typeof p.minEraYear === "number" ? p.minEraYear : 2025;
    const birthYear = typeof p.birthYear === "number" ? p.birthYear : 2008;
    const ageNow = year - birthYear;
    // Strict youth prodigy age: 15-19 only (never 22-24yo established stars)
    if (year < minEraYear || ageNow < 15 || ageNow > 19) continue;
    const name = String(p.name ?? "Prospect");
    const liveTeam = playerCurrentTeam.get(name.toLowerCase());
    // Exclude players already starting on a live Top 15 / Tier 1 roster
    if (worldRosters && liveTeam && isTop15Team(liveTeam)) continue;
    const rating = typeof p.rating === "number" ? p.rating : 1.1;
    const potential = typeof p.potential === "number" ? p.potential : 1.25;
    const stars = ratingToStars(rating);
    const role = (["AWPer", "IGL", "Entry", "Lurker", "Support"].includes(String(p.role)) ? String(p.role) : "Entry") as RoleId;
    out.push({
      name,
      flag: String(p.flag ?? "🌍"),
      birthYear,
      role,
      team: liveTeam ?? String(p.team ?? "Academy"),
      rating,
      potential,
      minEraYear,
      ageNow,
      estimatedBuyout: computePlayerBuyout(rating, potential, ageNow, stars, 24, year)
    });
  }

  if (year >= 2027 && out.length < 3) {
    const existing = new Set(out.map((p) => p.name.toLowerCase()));
    const newgens = generateNewgensForYear(year, "EU");
    for (const ng of newgens) {
      if (out.length >= 4) break;
      if (existing.has(ng.name.toLowerCase())) continue;
      const rating = Number(clamp(0.95 + (ng.potential - 70) * 0.008, 0.96, 1.16).toFixed(2));
      const potential = Number(clamp(1.12 + (ng.potential - 70) * 0.009, 1.14, 1.35).toFixed(2));
      out.push({
        name: ng.name,
        flag: ng.flag,
        birthYear: year - ng.age,
        role: ng.role,
        team: "Academy / Newgen",
        rating,
        potential,
        minEraYear: year,
        ageNow: ng.age,
        estimatedBuyout: computePlayerBuyout(rating, potential, ng.age, ratingToStars(rating), 24, year),
        isNewgen: true
      });
    }
  }
  return out;
}

export function scoutPlayerReport(
  state: PlayerState,
  targetName: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; report?: ProMarketEntry; msg: string } {
  if (!state.contract && !state.isCoach && !state.ownTeam) {
    return { ok: false, next: state, msg: mScoutMsg(lang, "role") };
  }
  if (state.ap < 1) return { ok: false, next: state, msg: mScoutMsg(lang, "ap") };
  const budget = ensureOrgBudget(state);
  const cost = 500;
  if (budget < cost) return { ok: false, next: state, msg: mScoutMsg(lang, "budget", { costTxt: formatMoney(cost, lang) }) };

  const market = buildProMarketProfile(state);
  const lower = targetName.toLowerCase();
  if ((state.scoutedPlayerNames ?? []).some((n) => n.toLowerCase() === lower)) {
    return { ok: false, next: state, msg: mScoutMsg(lang, "dup", { target: targetName }) };
  }
  let found = market[lower];
  if (!found) {
    const prospect = getEraProspects(state.year, state.worldState?.rosters, state.worldState?.teams).find((p) => p.name.toLowerCase() === lower);
    if (!prospect) return { ok: false, next: state, msg: mScoutMsg(lang, "missing", { target: targetName, year: state.year }) };
    found = {
      name: prospect.name,
      teamName: prospect.team,
      role: prospect.role,
      age: prospect.ageNow,
      rating: prospect.rating,
      potential: prospect.potential,
      peakAge: 23,
      declineAge: 30,
      formTrend: "rising",
      contractMonthsLeft: 24,
      salary: Math.round(2200 * computeEraSalaryMultiplier(state.year)),
      buyout: prospect.estimatedBuyout,
      stars: ratingToStars(prospect.rating)
    };
  }

  const prevScouted = state.scoutedPlayerNames ?? [];
  const nextScouted = prevScouted.includes(found.name) ? prevScouted : [found.name, ...prevScouted].slice(0, 60);
  return {
    ok: true,
    report: found,
    next: {
      ...state,
      ap: state.ap - 1,
      orgBudget: budget - cost,
      proMarket: { ...market, [lower]: found },
      scoutedPlayerNames: nextScouted
    },
    msg: mScoutMsg(lang, "ok", { name: found.name, age: found.age, team: found.teamName, pot: found.potential.toFixed(2), peak: found.peakAge, dec: found.declineAge, buyTxt: formatMoney(found.buyout, lang) })
  };
}

export function extendTeammateContract(
  state: PlayerState,
  teammateName: string,
  extraMonths = 12,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const contract = state.contract;
  if (!contract || !state.captainRank) {
    return { ok: false, next: state, msg: mExtendMateMsg(lang, "cap") };
  }
  const mate = contract.teammates.find((m) => m.name.toLowerCase() === teammateName.toLowerCase());
  if (!mate) return { ok: false, next: state, msg: mExtendMateMsg(lang, "missing") };

  const market = buildProMarketProfile(state);
  const key = mate.name.toLowerCase();
  const existing = market[key] ?? {
    name: mate.name,
    teamName: contract.teamName,
    role: mate.role,
    age: mate.age,
    rating: mate.rating,
    potential: Number(Math.min(1.42, mate.rating + 0.05).toFixed(2)),
    peakAge: 24,
    declineAge: 30,
    formTrend: "prime" as const,
    contractMonthsLeft: 6,
    salary: Math.round(3500 * computeEraSalaryMultiplier(state.year)),
    buyout: mateToValue(mate, market, state.year),
    stars: ratingToStars(mate.rating)
  };
  if (existing.contractMonthsLeft >= 36) {
    return { ok: false, next: state, msg: mExtendMateMsg(lang, "max", { name: mate.name }) };
  }

  const budget = ensureOrgBudget(state);
  const signingFee = Math.max(5_000, Math.round(existing.salary * 2.5));
  if (budget < signingFee) {
    return { ok: false, next: state, msg: mExtendMateMsg(lang, "budget", { feeTxt: formatMoney(signingFee, lang) }) };
  }

  const newMonths = Math.min(36, existing.contractMonthsLeft + extraMonths);
  const newSalary = Math.round(existing.salary * 1.08);
  const newBuyout = computePlayerBuyout(existing.rating, existing.potential, existing.age, existing.stars, newMonths, state.year);
  const nextMarket = {
    ...market,
    [key]: { ...existing, contractMonthsLeft: newMonths, salary: newSalary, buyout: newBuyout }
  };
  const nextMates = contract.teammates.map((m) =>
    m.id === mate.id ? { ...m, affinity: clamp(m.affinity + 4, 0, 100) } : m
  );

  return {
    ok: true,
    next: {
      ...state,
      orgBudget: budget - signingFee,
      netMercatoBalance: addMercatoBalance(state, -signingFee),
      proMarket: nextMarket,
      mercatoHistory: appendHistory(state, "counter", mExtendMateMsg(lang, "hist", { name: mate.name, months: newMonths, buyTxt: formatMoney(newBuyout, lang) }), -signingFee),
      contract: { ...contract, teammates: nextMates }
    },
    msg: mExtendMateMsg(lang, "ok", { name: mate.name, months: newMonths, buyTxt: formatMoney(newBuyout, lang), feeTxt: formatMoney(signingFee, lang) })
  };
}

function parseFormattedMoneyAmount(text: string): number {
  const m = text.match(/([\d\s\u202f\u00a0]+(?:[.,]\d{1,2})?)\s*\$/);
  if (!m) return 0;
  const cleaned = (m[1] ?? "").replace(/[\s\u202f\u00a0]/g, "").replace(",", ".");
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? val : 0;
}

const normClauseKey = (name: string): string => name.trim().toLowerCase().slice(0, 40);

export function applyClubChangeReset(prevClub: string | undefined, nextState: PlayerState): PlayerState {
  const nextPeak = Math.max(safeNonNegFinite(nextState.careerPeakSalary), safeNonNegFinite(nextState.contract?.salary));
  if (prevClub === nextState.contract?.teamName) {
    return nextPeak > safeNonNegFinite(nextState.careerPeakSalary) ? { ...nextState, careerPeakSalary: nextPeak } : nextState;
  }
  return {
    ...nextState,
    ...(nextPeak > 0 ? { careerPeakSalary: nextPeak } : {}),
    pendingInstallmentDebt: 0,
    sellOnClauses: {},
    incomingSellOnClauses: {},
    pendingBiddingWar: null,
    onTradeBlock: false,
    pendingMercatoDrama: null,
    captainRosterGoal: null
  };
}

export type CaptainRosterGoalKind = "chem" | "rating" | "matches";

export function getCaptainRosterGoalProgress(state: PlayerState): {
  active: boolean;
  monthKey: string;
  goal: NonNullable<PlayerState["captainRosterGoal"]> | null;
  current: number;
  target: number;
  matchesOk: boolean;
  met: boolean;
  claimed: boolean;
  bonusBudget: number;
  trustBonus: number;
  goalsCompleted: number;
  isExemplaryLeader: boolean;
} {
  const monthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  const tier = state.contract?.tier ?? 3;
  const goalsCompleted = Math.min(500, Math.floor(safeNonNegFinite(state.captainGoalsCompleted)));
  const isExemplaryLeader = goalsCompleted >= 3;
  const baseBonus = tier === 1 ? 50_000 : tier === 2 ? 30_000 : 15_000;
  const leaderMult = isExemplaryLeader ? 1.1 : 1;
  const bonusBudget = Math.max(5_000, Math.round(baseBonus * leaderMult * computeEraSalaryMultiplier(state.year)));
  const trustBonus = 6;
  const g = state.captainRosterGoal;
  if (!g || g.monthKey !== monthKey) {
    return { active: false, monthKey, goal: null, current: 0, target: 0, matchesOk: false, met: false, claimed: false, bonusBudget, trustBonus, goalsCompleted, isExemplaryLeader };
  }
  const baseline = typeof g.baselineMatches === "number" && Number.isFinite(g.baselineMatches) && g.baselineMatches >= 0 ? g.baselineMatches : state.matchesPlayed;
  const playedSince = Math.max(0, state.matchesPlayed - baseline);
  if (g.kind === "chem") {
    const cur = computeTeamChemistryV2(state).score;
    const matchesOk = playedSince >= 1;
    return { active: true, monthKey, goal: g, current: cur, target: g.target, matchesOk, met: cur >= g.target && matchesOk, claimed: g.claimed, bonusBudget, trustBonus, goalsCompleted, isExemplaryLeader };
  }
  if (g.kind === "rating") {
    const cur = Number(getCareerRating(state).toFixed(2));
    const matchesOk = playedSince >= 1;
    return { active: true, monthKey, goal: g, current: cur, target: g.target, matchesOk, met: cur >= g.target && matchesOk, claimed: g.claimed, bonusBudget, trustBonus, goalsCompleted, isExemplaryLeader };
  }
  const matchesOk = playedSince >= g.target;
  return { active: true, monthKey, goal: g, current: playedSince, target: g.target, matchesOk, met: matchesOk, claimed: g.claimed, bonusBudget, trustBonus, goalsCompleted, isExemplaryLeader };
}

export function activateCaptainRosterGoal(
  state: PlayerState,
  kind: CaptainRosterGoalKind,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.banType || state.ended) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Carrière terminée ou suspendue.",
        en: "Career ended or suspended.",
        es: "Carrera terminada o suspendida.",
        pt: "Carreira encerrada ou suspensa.",
        ru: "Карьера завершена или приостановлена.",
        de: "Karriere beendet oder gesperrt."
      })
    };
  }
  if (!state.contract || !state.captainRank || state.contract.benched) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Rôle de Capitaine titulaire requis.",
        en: "Active starting Captain role required.",
        es: "Se requiere ser Capitán titular.",
        pt: "Papel de Capitão titular necessário.",
        ru: "Нужна роль основного капитана.",
        de: "Aktive Kapitänsrolle nötig."
      })
    };
  }
  const monthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.captainRosterGoal?.monthKey === monthKey) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Un objectif mensuel est déjà actif ce mois-ci.",
        en: "A monthly objective is already active this month.",
        es: "Ya hay un objetivo mensual activo este mes.",
        pt: "Já existe um objetivo mensal ativo neste mês.",
        ru: "Цель на этот месяц уже активна.",
        de: "Diesen Monat ist bereits ein Ziel aktiv."
      })
    };
  }
  const goal: NonNullable<PlayerState["captainRosterGoal"]> =
    kind === "chem"
      ? { kind: "chem", target: 75, baselineMatches: state.matchesPlayed, monthKey, claimed: false }
      : kind === "rating"
        ? { kind: "rating", target: 1.12, baselineMatches: state.matchesPlayed, monthKey, claimed: false }
        : { kind: "matches", target: 3, baselineMatches: state.matchesPlayed, monthKey, claimed: false };
  const goalTxt =
    kind === "chem"
      ? pickLang(lang, { fr: "Chimie ≥ 75%", en: "Chem ≥ 75%", es: "Química ≥ 75%", pt: "Química ≥ 75%", ru: "Химия ≥ 75%", de: "Chemie ≥ 75%" })
      : kind === "rating"
        ? pickLang(lang, { fr: "Rating ≥ 1.12", en: "Rating ≥ 1.12", es: "Rating ≥ 1.12", pt: "Rating ≥ 1.12", ru: "Рейтинг ≥ 1.12", de: "Rating ≥ 1.12" })
        : pickLang(lang, { fr: "3 matchs joués", en: "3 matches played", es: "3 partidos jugados", pt: "3 jogos feitos", ru: "3 матча сыграно", de: "3 Spiele absolviert" });
  return {
    ok: true,
    next: { ...state, captainRosterGoal: goal },
    msg: pickLang(lang, {
      fr: `🎯 Objectif mensuel capitaine activé (${goalTxt}) !`,
      en: `🎯 Captain monthly objective activated (${goalTxt})!`,
      es: `🎯 ¡Objetivo mensual de capitán activado (${goalTxt})!`,
      pt: `🎯 Objetivo mensal de capitão ativado (${goalTxt})!`,
      ru: `🎯 Цель капитана на месяц активирована (${goalTxt})!`,
      de: `🎯 Kapitäns-Monatsziel aktiviert (${goalTxt})!`
    })
  };
}

export function claimCaptainRosterGoal(state: PlayerState, lang: LangCode = "fr"): { ok: boolean; next: PlayerState; msg: string } {
  if (state.banType || state.ended) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Carrière terminée ou suspendue.",
        en: "Career ended or suspended.",
        es: "Carrera terminada o suspendida.",
        pt: "Carreira encerrada ou suspensa.",
        ru: "Карьера завершена или приостановлена.",
        de: "Karriere beendet oder gesperrt."
      })
    };
  }
  if (!state.contract || !state.captainRank || state.contract.benched) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Rôle de Capitaine titulaire requis.",
        en: "Active starting Captain role required.",
        es: "Se requiere ser Capitán titular.",
        pt: "Papel de Capitão titular necessário.",
        ru: "Нужна роль основного капитана.",
        de: "Aktive Kapitänsrolle nötig."
      })
    };
  }
  const prog = getCaptainRosterGoalProgress(state);
  if (!prog.active || !prog.goal) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Aucun objectif actif ce mois-ci.",
        en: "No active objective this month.",
        es: "Sin objetivo activo este mes.",
        pt: "Nenhum objetivo ativo neste mês.",
        ru: "В этом месяце нет активной цели.",
        de: "Diesen Monat kein aktives Ziel."
      })
    };
  }
  if (prog.claimed) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Objectif déjà validé ce mois-ci.",
        en: "Objective already claimed this month.",
        es: "Objetivo ya cobrado este mes.",
        pt: "Objetivo já resgatado neste mês.",
        ru: "Цель уже получена в этом месяце.",
        de: "Ziel diesen Monat bereits eingelöst."
      })
    };
  }
  if (!prog.matchesOk && prog.goal.kind !== "matches") {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: "Joue au moins 1 match après activation pour valider cet objectif.",
        en: "Play at least 1 match after activating to claim this objective.",
        es: "Juega al menos 1 partido tras activarlo para cobrarlo.",
        pt: "Jogue pelo menos 1 partida após ativar para resgatar.",
        ru: "Сыграй минимум 1 матч после активации, чтобы забрать награду.",
        de: "Spiele nach der Aktivierung mind. 1 Match zum Einlösen."
      })
    };
  }
  if (!prog.met) {
    return {
      ok: false,
      next: state,
      msg: pickLang(lang, {
        fr: `Objectif non atteint (${prog.current}/${prog.target}).`,
        en: `Objective not met (${prog.current}/${prog.target}).`,
        es: `Objetivo no alcanzado (${prog.current}/${prog.target}).`,
        pt: `Objetivo não atingido (${prog.current}/${prog.target}).`,
        ru: `Цель не достигнута (${prog.current}/${prog.target}).`,
        de: `Ziel nicht erreicht (${prog.current}/${prog.target}).`
      })
    };
  }
  const prevBudget = ensureOrgBudget(state);
  const nextBudget = Math.min(50_000_000, prevBudget + prog.bonusBudget);
  const credited = Math.max(0, nextBudget - prevBudget);
  const budgetNote = credited > 0
    ? `+${formatMoney(credited, lang)} ${pickLang(lang, { fr: "budget org", en: "org budget", es: "presupuesto", pt: "orçamento org", ru: "бюджет клуба", de: "Org-Budget" })}`
    : pickLang(lang, { fr: "budget org au plafond 50M", en: "org budget at 50M cap", es: "presupuesto al tope 50M", pt: "orçamento no teto 50M", ru: "бюджет на лимите 50M", de: "Org-Budget am 50M-Limit" });
  const nextGoalsCompleted = Math.min(500, prog.goalsCompleted + 1);
  const unlockedLeaderBadge = !prog.isExemplaryLeader && nextGoalsCompleted >= 3;
  const leaderSuffix = unlockedLeaderBadge
    ? pickLang(lang, {
        fr: " 🎖️ Badge Leader Exemplaire débloqué (+10% bonus org) !",
        en: " 🎖️ Exemplary Leader badge unlocked (+10% org bonus)!",
        es: " 🎖️ ¡Insignia Líder Ejemplar desbloqueada (+10% bonus club)!",
        pt: " 🎖️ Emblema Líder Exemplar desbloqueado (+10% bônus org)!",
        ru: " 🎖️ Открыт значок Лидера (+10% бонус клуба)!",
        de: " 🎖️ Vorbild-Leader-Abzeichen freigeschaltet (+10% Org-Bonus)!"
      })
    : "";
  return {
    ok: true,
    next: {
      ...state,
      orgBudget: nextBudget,
      captainGoalsCompleted: nextGoalsCompleted,
      captainRosterGoal: { ...prog.goal, claimed: true },
      contract: {
        ...state.contract,
        trust: clamp(state.contract.trust + prog.trustBonus, 0, 100)
      }
    },
    msg: pickLang(lang, {
      fr: `🏆 Objectif capitaine validé : +${prog.trustBonus} Trust & ${budgetNote} !${leaderSuffix}`,
      en: `🏆 Captain objective claimed: +${prog.trustBonus} Trust & ${budgetNote}!${leaderSuffix}`,
      es: `🏆 Objetivo de capitán cobrado: +${prog.trustBonus} Trust y ${budgetNote}!${leaderSuffix}`,
      pt: `🏆 Objetivo de capitão resgatado: +${prog.trustBonus} Trust e ${budgetNote}!${leaderSuffix}`,
      ru: `🏆 Цель капитана выполнена: +${prog.trustBonus} Доверие и ${budgetNote}!${leaderSuffix}`,
      de: `🏆 Kapitänsziel eingelöst: +${prog.trustBonus} Vertrauen & ${budgetNote}!${leaderSuffix}`
    })
  };
}

export function getStructureSalaryCap(
  tier: 1 | 2 | 3,
  year: number,
  majorsWon = 0,
  sTierWins = 0
): number {
  const base = tier === 1 ? 48_000 : tier === 2 ? 24_000 : 12_000;
  const eraSalaryMult = computeEraSalaryMultiplier(year);
  const trophyBonus = 1 + Math.min(0.6, Math.max(0, majorsWon) * 0.15 + Math.min(6, Math.max(0, sTierWins)) * 0.05);
  return Math.round(base * eraSalaryMult * trophyBonus);
}

function settleSellOnClause(
  state: PlayerState,
  playerName: string,
  grossPrice: number,
  lang: LangCode = "fr"
): { netPrice: number; clauseCut: number; note: string; nextClauses: Record<string, { club: string; pct: number }> } {
  const key = normClauseKey(playerName);
  const prevClauses = state.sellOnClauses ?? {};
  const blocked = !key || key === "__proto__" || key === "constructor" || key === "prototype";
  const hasKey = !blocked && Object.prototype.hasOwnProperty.call(prevClauses, key);
  const clause = hasKey ? prevClauses[key] : undefined;
  if (!clause || typeof clause.pct !== "number" || !Number.isFinite(clause.pct) || grossPrice <= 0) {
    return { netPrice: grossPrice, clauseCut: 0, note: "", nextClauses: prevClauses };
  }
  const safePct = Math.min(50, Math.max(1, Math.round(clause.pct)));
  const clauseCut = Math.round(grossPrice * (safePct / 100));
  const netPrice = Math.max(0, grossPrice - clauseCut);
  const nextClauses = { ...prevClauses };
  delete nextClauses[key];
  return { netPrice, clauseCut, note: mSellOnNote(lang, safePct, clause.club, formatMoney(clauseCut, lang)), nextClauses };
}

function recordIncomingSellOnClause(
  state: PlayerState,
  playerName: string,
  buyerClub: string,
  pct = 15
): Record<string, { buyerClub: string; pct: number }> {
  const key = normClauseKey(playerName);
  const prev = { ...(state.incomingSellOnClauses ?? {}) };
  if (!key || key === "__proto__" || key === "constructor" || key === "prototype") return prev;
  if (!Object.prototype.hasOwnProperty.call(prev, key) && Object.keys(prev).length >= 40) return prev;
  const cleanClub = buyerClub.trim().slice(0, 48) || "AI Market";
  prev[key] = { buyerClub: cleanClub, pct: Math.min(50, Math.max(1, Math.round(pct))) };
  return prev;
}

function settleIncomingSellOnBonus(
  state: PlayerState,
  playerName: string,
  resaleBase: number,
  lang: LangCode = "fr"
): { bonus: number; note: string; nextIncoming: Record<string, { buyerClub: string; pct: number }> } {
  const key = normClauseKey(playerName);
  const prev = state.incomingSellOnClauses ?? {};
  const blocked = !key || key === "__proto__" || key === "constructor" || key === "prototype";
  const hasKey = !blocked && Object.prototype.hasOwnProperty.call(prev, key);
  const clause = hasKey ? prev[key] : undefined;
  if (!clause || typeof clause.pct !== "number" || !Number.isFinite(clause.pct) || !Number.isFinite(resaleBase) || resaleBase <= 0) {
    return { bonus: 0, note: "", nextIncoming: prev };
  }
  const safePct = Math.min(50, Math.max(1, Math.round(clause.pct)));
  const bonus = Math.round(resaleBase * (safePct / 100));
  const nextIncoming = { ...prev };
  delete nextIncoming[key];
  return { bonus, note: mIncomingSellOnNote(lang, safePct, playerName, formatMoney(bonus, lang)), nextIncoming };
}

export function buildCareerEconomySummary(state: PlayerState): {
  currentSalary: number;
  careerPeakSalary: number;
  biggestBuyoutPaid: number;
  totalOrgPrizeMoney: number;
  sellOnEarnedTotal: number;
  deadlineDealsCount: number;
  captainGoalsCompleted: number;
  isExemplaryLeader: boolean;
  movesCount: number;
  activeLoansCount: number;
  activeSellOnCount: number;
  incomingSellOnCount: number;
  netMercatoBalance: number;
  styleBadge: "econome" | "galactique" | "mercenaire" | "equilibre";
} {
  const val = computeTeamValuationSummary(state);
  const movesCount = (state.mercatoHistory ?? []).filter((m) => m.mode !== "ai_trade").length;
  const currentSalary = safeNonNegFinite(state.contract?.salary);
  const careerPeakSalary = Math.max(safeNonNegFinite(state.careerPeakSalary), currentSalary);
  const biggestBuyoutPaid = Math.round(safeNonNegFinite(state.biggestBuyoutPaid));
  const totalOrgPrizeMoney = Math.round(safeNonNegFinite(state.totalOrgPrizeMoney));
  const sellOnEarnedTotal = Math.round(safeNonNegFinite(state.sellOnEarnedTotal));
  const deadlineDealsCount = Math.round(safeNonNegFinite(state.deadlineDealsCount));
  const captainGoalsCompleted = Math.min(500, Math.floor(safeNonNegFinite(state.captainGoalsCompleted)));
  const styleBadge: "econome" | "galactique" | "mercenaire" | "equilibre" =
    val.netMercatoBalance <= -200_000
      ? "galactique"
      : val.netMercatoBalance >= 100_000
        ? "econome"
        : movesCount >= 6
          ? "mercenaire"
          : "equilibre";
  return {
    currentSalary,
    careerPeakSalary,
    biggestBuyoutPaid,
    totalOrgPrizeMoney,
    sellOnEarnedTotal,
    deadlineDealsCount,
    captainGoalsCompleted,
    isExemplaryLeader: captainGoalsCompleted >= 3,
    movesCount,
    activeLoansCount: (state.activeLoans ?? []).length,
    activeSellOnCount: Object.keys(state.sellOnClauses ?? {}).length,
    incomingSellOnCount: Object.keys(state.incomingSellOnClauses ?? {}).length,
    netMercatoBalance: val.netMercatoBalance,
    styleBadge
  };
}

export function getLoanRecallFee(year: number): number {
  return Math.max(2_500, Math.round(15_000 * (year >= 2024 ? 1 : computeEraSalaryMultiplier(year))));
}

export function getEraInflationNewsForDate(year: number, month: number, lang: LangCode = "fr"): string | null {
  if (month !== 0) return null;
  if (year === 2015) return mTxt(lang, {
    fr: "📈 ÉCONOMIE 2015 : Les Majors explosent en audience — salaires & caps passent à ×0.55 (+57% vs 2013-2014).",
    en: "📈 ECONOMY 2015: Majors surge in viewership — salaries & caps rise to ×0.55 (+57% vs 2013-2014).",
    es: "📈 ECONOMÍA 2015: Los Majors disparan la audiencia — salarios y topes suben a ×0.55 (+57% vs 2013-2014).",
    pt: "📈 ECONOMIA 2015: Majors explodem em audiência — salários e tetos sobem para ×0.55 (+57% vs 2013-2014).",
    ru: "📈 ЭКОНОМИКА 2015: Взрыв просмотров Major — зарплаты и потолки выросли до ×0.55 (+57% к 2013-2014).",
    de: "📈 WIRTSCHAFT 2015: Majors boomen bei den Zuschauern — Gehälter & Caps steigen auf ×0.55 (+57% vs 2013-2014)."
  });
  if (year === 2017) return mTxt(lang, {
    fr: "📈 ÉCONOMIE 2017 : Vague VC & ligues franchisées (ELEAGUE/ECS) — salaires pro ×0.80 (+45% vs 2016).",
    en: "📈 ECONOMY 2017: VC wave & franchise leagues (ELEAGUE/ECS) — pro salaries ×0.80 (+45% vs 2016).",
    es: "📈 ECONOMÍA 2017: Ola VC y ligas franquiciadas (ELEAGUE/ECS) — salarios pro ×0.80 (+45% vs 2016).",
    pt: "📈 ECONOMIA 2017: Onda VC e ligas franqueadas (ELEAGUE/ECS) — salários pro ×0.80 (+45% vs 2016).",
    ru: "📈 ЭКОНОМИКА 2017: Волна VC и франшизные лиги (ELEAGUE/ECS) — зарплаты про ×0.80 (+45% к 2016).",
    de: "📈 WIRTSCHAFT 2017: VC-Welle & Franchise-Ligen (ELEAGUE/ECS) — Pro-Gehälter ×0.80 (+45% vs 2016)."
  });
  if (year === 2020) return mTxt(lang, {
    fr: "📈 ÉCONOMIE 2020 : Boom online mondial & records de buyouts — salaires pro ×0.95 (ère Astralis/NAVI).",
    en: "📈 ECONOMY 2020: Global online boom & record buyouts — pro salaries ×0.95 (Astralis/NAVI era).",
    es: "📈 ECONOMÍA 2020: Boom online global y récords de buyouts — salarios pro ×0.95 (era Astralis/NAVI).",
    pt: "📈 ECONOMIA 2020: Boom online global e recordes de buyouts — salários pro ×0.95 (era Astralis/NAVI).",
    ru: "📈 ЭКОНОМИКА 2020: Мировой онлайн-бум и рекорды выкупов — зарплаты про ×0.95 (эра Astralis/NAVI).",
    de: "📈 WIRTSCHAFT 2020: Globaler Online-Boom & Rekord-Buyouts — Pro-Gehälter ×0.95 (Astralis/NAVI-Ära)."
  });
  if (year === 2023) return mTxt(lang, {
    fr: "📈 ÉCONOMIE 2023 : Arrivée de CS2 & VRS — base de référence 1.00× sur les salaires et dotations.",
    en: "📈 ECONOMY 2023: CS2 & VRS launch — 1.00× baseline for salaries and prize pools.",
    es: "📈 ECONOMÍA 2023: Llegada de CS2 y VRS — base de referencia 1.00× para salarios y premios.",
    pt: "📈 ECONOMIA 2023: Chegada do CS2 e VRS — base de referência 1.00× para salários e premiações.",
    ru: "📈 ЭКОНОМИКА 2023: Запуск CS2 и VRS — базовый коэффициент 1.00× для зарплат и призовых.",
    de: "📈 WIRTSCHAFT 2023: CS2- & VRS-Start — 1.00×-Referenzwert für Gehälter und Preisgelder."
  });
  if (year === 2025) return mTxt(lang, {
    fr: "📈 ÉCONOMIE 2025+ : Marché des superstars T1 (Falcons/Vitality/Spirit) — salaires & caps à 1.15× !",
    en: "📈 ECONOMY 2025+: T1 superstar market (Falcons/Vitality/Spirit) — salaries & caps at 1.15×!",
    es: "📈 ECONOMÍA 2025+: Mercado de superestrellas T1 (Falcons/Vitality/Spirit) — ¡salarios y topes a 1.15×!",
    pt: "📈 ECONOMIA 2025+: Mercado de superestrelas T1 (Falcons/Vitality/Spirit) — salários e tetos a 1.15×!",
    ru: "📈 ЭКОНОМИКА 2025+: Рынок суперзвёзд T1 (Falcons/Vitality/Spirit) — зарплаты и потолки 1.15×!",
    de: "📈 WIRTSCHAFT 2025+: T1-Superstar-Markt (Falcons/Vitality/Spirit) — Gehälter & Caps bei 1.15×!"
  });
  return null;
}

export function getTeamCapSnapshot(
  state: PlayerState,
  teamName: string,
  marketInput?: Record<string, ProMarketEntry>
): { monthlyPayroll: number; salaryCap: number; capUsagePct: number; capStatus: "under" | "luxury" | "crunch"; trophyCount: number } {
  if (state.contract?.teamName === teamName) {
    const v = computeTeamValuationSummary(state);
    return {
      monthlyPayroll: v.monthlyPayroll,
      salaryCap: v.salaryCap,
      capUsagePct: v.capUsagePct,
      capStatus: v.capStatus,
      trophyCount: state.majorsWon + state.sTierWins
    };
  }
  const team = getEraTeams(state.year).find((t) => t.name === teamName);
  const tier = (team?.tier ?? 3) as 1 | 2 | 3;
  const histTrophies = getTeamTrophiesForYear(teamName, state.year).filter((t) => t.year < (state.startYear ?? state.year));
  const simTrophies = (state.worldState?.simulatedTrophies ?? []).filter((t) => t.winnerTeam === teamName && t.year <= state.year);
  const seenTrophies = new Set<string>();
  const allTrophies = [...histTrophies, ...simTrophies].filter((t) => {
    const k = `${t.year}-${t.kind}-${t.event.toLowerCase()}`;
    if (seenTrophies.has(k)) return false;
    seenTrophies.add(k);
    return true;
  });
  const aiMajors = allTrophies.filter((t) => t.kind === "major").length;
  const aiSTier = Math.max(0, allTrophies.length - aiMajors);
  const salaryCap = getStructureSalaryCap(tier, state.year, aiMajors, aiSTier);
  const market = marketInput ?? buildProMarketProfile(state);
  const fallbackSal = Math.round(3000 * computeEraSalaryMultiplier(state.year));
  const liveRoster = state.worldState?.rosters?.[teamName];
  const names = liveRoster && liveRoster.length > 0
    ? liveRoster.map((p) => p.name)
    : (getTeamRosterForYear(teamName, state.year) ?? []).map((p) => p.name);
  const monthlyPayroll = names.reduce((sum, n) => sum + (market[n.toLowerCase()]?.salary ?? fallbackSal), 0);
  const capUsagePct = Math.min(250, Math.round((monthlyPayroll / Math.max(1, salaryCap)) * 100));
  const capStatus: "under" | "luxury" | "crunch" =
    capUsagePct >= 115 ? "crunch" : capUsagePct > 100 ? "luxury" : "under";
  return { monthlyPayroll, salaryCap, capUsagePct, capStatus, trophyCount: allTrophies.length };
}

export function renegotiatePlayerContract(
  state: PlayerState,
  mode: "raise" | "extend",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const contract = state.contract;
  if (!contract || contract.benched || state.onTradeBlock) {
    return { ok: false, next: state, msg: mRenegMsg(lang, "blocked") };
  }
  const val = computeTeamValuationSummary(state);
  const eraMult = computeEraSalaryMultiplier(state.year);
  const negKey = `${state.year}-H${state.month < 6 ? 1 : 2}`;
  if (mode === "raise") {
    if (state.lastRenegotiationKey === negKey) return { ok: false, next: state, msg: mRenegMsg(lang, "cooldown") };
    const rating = getCareerRating(state);
    if (rating < 1.15 || val.capUsagePct >= 90 || contract.trust < 60) {
      return { ok: false, next: state, msg: mRenegMsg(lang, "cond", { rating: rating.toFixed(2), cap: val.capUsagePct, trust: contract.trust }) };
    }
    const agentDef = getAgentMercatoPerks(state.agentTier);
    const maxAllowed = Math.max(contract.salary, Math.round(val.salaryCap * 0.35));
    const raiseMult = 1.15 * (1 + agentDef.salaryBonusPct / 100);
    const raised = Math.min(maxAllowed, Math.round(contract.salary * raiseMult));
    if (raised <= contract.salary) return { ok: false, next: state, msg: mRenegMsg(lang, "capMax") };
    const market = { ...buildProMarketProfile(state) };
    const pKey = state.name.toLowerCase();
    const newBuyout = computeBuyoutClause(raised, contract.monthsLeft, contract.tier);
    if (market[pKey]) market[pKey] = { ...market[pKey]!, salary: raised, buyout: newBuyout };
    return {
      ok: true,
      next: {
        ...state,
        proMarket: market,
        lastRenegotiationKey: negKey,
        careerPeakSalary: Math.max(safeNonNegFinite(state.careerPeakSalary), raised),
        contract: { ...contract, salary: raised, buyoutClause: newBuyout, trust: clamp(contract.trust - 4, 0, 100) }
      },
      msg: mRenegMsg(lang, "raiseOk", { oldTxt: formatMoney(contract.salary, lang), newTxt: formatMoney(raised, lang) })
    };
  }
  if (contract.monthsLeft > 12) return { ok: false, next: state, msg: mRenegMsg(lang, "monthsLeft", { months: contract.monthsLeft }) };
  const tierBonus = contract.tier === 1 ? 15_000 : contract.tier === 2 ? 6_000 : 2_000;
  const signingBonus = Math.round(tierBonus * eraMult);
  const curOrgBudget = ensureOrgBudget(state);
  if (curOrgBudget < signingBonus) return { ok: false, next: state, msg: mRenegMsg(lang, "budget", { bonusTxt: formatMoney(signingBonus, lang) }) };
  const agentDefExt = getAgentMercatoPerks(state.agentTier);
  const goalDiscount = state.agentGoalClaimedYear === state.year && agentDefExt.commissionPct > 0 ? 3 : 0;
  const effCommissionPct = Math.max(0, agentDefExt.commissionPct - goalDiscount);
  const agentCommission = Math.round(signingBonus * (effCommissionPct / 100));
  const netPlayerBonus = Math.max(0, signingBonus - agentCommission);
  const newMonths = contract.monthsLeft + 24;
  const newBuyoutExt = computeBuyoutClause(contract.salary, newMonths, contract.tier);
  const marketExt = { ...buildProMarketProfile(state) };
  const pKeyExt = state.name.toLowerCase();
  if (marketExt[pKeyExt]) marketExt[pKeyExt] = { ...marketExt[pKeyExt]!, contractMonthsLeft: newMonths, buyout: newBuyoutExt };
  return {
    ok: true,
    next: {
      ...state,
      proMarket: marketExt,
      money: Math.round((state.money + netPlayerBonus) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + netPlayerBonus) * 100) / 100,
      orgBudget: curOrgBudget - signingBonus,
      contract: { ...contract, monthsLeft: newMonths, yearsTotal: Math.max(contract.yearsTotal, Math.ceil(newMonths / 12)), buyoutClause: newBuyoutExt, trust: clamp(contract.trust + 6, 0, 100) }
    },
    msg: mRenegMsg(lang, "extOk", { netTxt: formatMoney(netPlayerBonus, lang), pct: effCommissionPct, commTxt: agentCommission > 0 ? formatMoney(agentCommission, lang) : undefined })
  };
}

function sumHistoryNetBalance(history: MercatoHistoryItem[]): number {
  let sum = 0;
  for (const mv of history) {
    if (typeof mv.cashDelta === "number" && Number.isFinite(mv.cashDelta)) {
      sum += mv.cashDelta;
    } else if (mv.mode === "sell") {
      sum += parseFormattedMoneyAmount(mv.summary);
    } else if (mv.mode === "buyout" || mv.mode === "2team" || mv.mode === "3team") {
      sum -= parseFormattedMoneyAmount(mv.summary);
    }
  }
  return Math.round(sum * 100) / 100;
}

function addMercatoBalance(state: PlayerState, delta: number): number {
  const base =
    typeof state.netMercatoBalance === "number" && Number.isFinite(state.netMercatoBalance)
      ? state.netMercatoBalance
      : sumHistoryNetBalance(state.mercatoHistory ?? []);
  return Math.round((base + delta) * 100) / 100;
}

export function computeTeamValuationSummary(state: PlayerState): {
  totalValue: number;
  monthlyPayroll: number;
  orgBudget: number;
  payrollRatioPct: number;
  ffpStatus: "healthy" | "tight" | "red";
  salaryCap: number;
  capUsagePct: number;
  capStatus: "under" | "luxury" | "crunch";
  pendingInstallmentDebt: number;
  playerSalarySharePct: number;
  valuePerSalaryScore: number;
  isPlayerOverpaid: boolean;
  netMercatoBalance: number;
  expiringSoon: Array<{ name: string; monthsLeft: number }>;
  recentGlobalMoves: MercatoHistoryItem[];
} {
  const market = buildProMarketProfile(state);
  const mates = state.contract?.teammates ?? [];
  let totalValue = 0;
  let monthlyPayroll = state.contract?.salary ?? 0;
  const expiringSoon: Array<{ name: string; monthsLeft: number }> = [];

  for (const m of mates) {
    const entry = market[m.name.toLowerCase()];
    totalValue += entry ? entry.buyout : mateToValue(m, market, state.year);
    monthlyPayroll += entry?.salary ?? Math.round(3000 * computeEraSalaryMultiplier(state.year));
    const ml = entry?.contractMonthsLeft ?? 18;
    if (ml <= 6) expiringSoon.push({ name: m.name, monthsLeft: ml });
  }
  const orgBudget = ensureOrgBudget(state);
  const payrollRatioPct = Math.min(200, Math.round(((monthlyPayroll * 12) / Math.max(1, orgBudget)) * 100));
  const ffpStatus: "healthy" | "tight" | "red" =
    payrollRatioPct > 90 ? "red" : payrollRatioPct > 75 ? "tight" : "healthy";

  const tier = state.contract?.tier ?? 3;
  const salaryCap = getStructureSalaryCap(tier, state.year, state.majorsWon, state.sTierWins);
  const capUsagePct = Math.min(250, Math.round((monthlyPayroll / Math.max(1, salaryCap)) * 100));
  const noRecentTrophies = state.majorsWon === 0 && state.sTierWins === 0;
  const capStatus: "under" | "luxury" | "crunch" =
    capUsagePct > 100 && (noRecentTrophies || capUsagePct >= 115)
      ? "crunch"
      : capUsagePct > 100
        ? "luxury"
        : "under";

  const playerSalary = state.contract?.salary ?? 0;
  const playerSalarySharePct = Math.round((playerSalary / Math.max(1, salaryCap)) * 100);
  const careerRating = getCareerRating(state);
  const normSlot = Math.max(0.5, playerSalary / Math.max(500, salaryCap / 5));
  const valuePerSalaryScore = Number((careerRating / normSlot).toFixed(2));
  const isPlayerOverpaid =
    Boolean(state.contract) &&
    state.matchesPlayed >= 3 &&
    playerSalary > salaryCap * 0.25 &&
    careerRating < 1.12 &&
    noRecentTrophies;

  const history = state.mercatoHistory ?? [];
  const netMercatoBalance =
    typeof state.netMercatoBalance === "number" && Number.isFinite(state.netMercatoBalance)
      ? state.netMercatoBalance
      : sumHistoryNetBalance(history);
  return {
    totalValue,
    monthlyPayroll,
    orgBudget,
    payrollRatioPct,
    ffpStatus,
    salaryCap,
    capUsagePct,
    capStatus,
    pendingInstallmentDebt: Math.max(0, Math.round(state.pendingInstallmentDebt ?? 0)),
    playerSalarySharePct,
    valuePerSalaryScore,
    isPlayerOverpaid,
    netMercatoBalance,
    expiringSoon,
    recentGlobalMoves: history.slice(0, 24)
  };
}

export { computeEraBuyoutMultiplier };

export function ratingToStars(rating: number): number {
  if (rating >= 1.24) return 5;
  if (rating >= 1.15) return 4;
  if (rating >= 1.07) return 3;
  if (rating >= 0.99) return 2;
  return 1;
}

export function getDefaultOrgBudget(tier: 1 | 2 | 3, year: number): number {
  const mult = computeEraBuyoutMultiplier(year);
  const base = tier === 1 ? 1_850_000 : tier === 2 ? 520_000 : 120_000;
  const minHealthy = Math.round(getStructureSalaryCap(tier, year, 0, 0) * 12 * 1.45);
  return Math.max(Math.round(base * mult), minHealthy);
}

export function ensureOrgBudget(state: PlayerState): number {
  if (typeof state.orgBudget === "number" && Number.isFinite(state.orgBudget)) {
    return Math.max(0, Math.round(state.orgBudget));
  }
  const tier = (state.contract?.tier ?? 3) as 1 | 2 | 3;
  return getDefaultOrgBudget(tier, state.year);
}

export function computePlayerBuyout(
  rating: number,
  potential: number,
  age: number,
  stars: number,
  contractMonthsLeft: number,
  year: number
): number {
  const mult = computeEraBuyoutMultiplier(year);
  const starBase = [90_000, 210_000, 520_000, 1_150_000, 2_350_000][clamp(stars - 1, 0, 4)]!;
  const ratingFactor = clamp(rating / 1.12, 0.75, 1.38);
  const potBonus = potential > rating ? 1 + (potential - rating) * 0.95 : 1;
  const ageFactor = age <= 21 ? 1.22 : age <= 26 ? 1.05 : age <= 29 ? 0.86 : 0.62;
  const contractFactor = 0.65 + (clamp(contractMonthsLeft, 6, 36) / 36) * 0.6;
  return Math.max(15_000, Math.round((starBase * ratingFactor * potBonus * ageFactor * contractFactor * mult) / 1000) * 1000);
}

export function buildProMarketProfile(state: PlayerState): Record<string, ProMarketEntry> {
  const existing = state.proMarket ?? {};
  const result: Record<string, ProMarketEntry> = { ...existing };
  const eraTeams = getEraTeams(state.year);
  const rng = stepSeededRng(state.runSeed, state.year * 13 + 7);

  for (const team of eraTeams) {
    const liveRoster = state.worldState?.rosters?.[team.name];
    const eraRoster = getTeamRosterForYear(team.name, state.year) ?? [];
    const roster = (liveRoster && liveRoster.length > 0 ? liveRoster : eraRoster);
    for (const p of roster) {
      const key = p.name.toLowerCase();
      if (result[key]) {
        continue;
      }
      const age = randIntWithRng(rng, 17, 31);
      const peakAge = randIntWithRng(rng, 22, 26);
      const declineAge = randIntWithRng(rng, 28, 33);
      const potential = Number(clamp(p.rating + (age < peakAge ? 0.05 + rng() * 0.14 : rng() * 0.03), 1.0, 1.42).toFixed(2));
      const contractMonthsLeft = randIntWithRng(rng, 12, 36);
      const stars = ratingToStars(p.rating);
      const salaryRule = TIER_CONTRACT_RULES[team.tier as 1 | 2 | 3] ?? TIER_CONTRACT_RULES[3];
      const eraRange = getEraScaledSalaryRange(salaryRule.salaryRange, state.year);
      const salary = Math.round(eraRange[0] + (stars / 5) * (eraRange[1] - eraRange[0]));
      const formTrend: ProMarketEntry["formTrend"] = age < peakAge ? "rising" : age >= declineAge ? "declining" : "prime";
      result[key] = {
        name: p.name,
        teamName: team.name,
        role: p.role,
        age,
        rating: p.rating,
        potential,
        peakAge,
        declineAge,
        formTrend,
        contractMonthsLeft,
        salary,
        buyout: computePlayerBuyout(p.rating, potential, age, stars, contractMonthsLeft, state.year),
        stars
      };
    }
  }
  return result;
}

export function tickProPlayerDevelopment(state: PlayerState, customRng?: () => number, lang: LangCode = "fr"): PlayerState {
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.year * 17 + state.month);
  const market = buildProMarketProfile(state);
  const nextMarket: Record<string, ProMarketEntry> = {};
  let nextWorld = state.worldState;
  const releasedNames: string[] = [];

  for (const [k, p] of Object.entries(market)) {
    let rating = p.rating;
    let formTrend: ProMarketEntry["formTrend"] = "prime";
    if (p.age < p.peakAge) {
      const grow = rng() < 0.58 ? 0.01 * (p.potential > rating ? 1.5 : 0.4) : rng() < 0.2 ? -0.005 : 0;
      rating = clamp(Number((rating + grow).toFixed(3)), 0.85, p.potential);
      formTrend = "rising";
    } else if (p.age >= p.declineAge) {
      const drop = rng() < 0.55 ? 0.012 : 0.004;
      rating = clamp(Number((rating - drop).toFixed(3)), 0.82, 1.38);
      formTrend = "declining";
    } else {
      const wobble = (rng() - 0.5) * 0.016;
      rating = clamp(Number((rating + wobble).toFixed(3)), 0.85, Math.max(p.potential, p.rating));
      formTrend = "prime";
    }

    if (p.teamName === "Agent Libre") {
      const stars = ratingToStars(rating);
      nextMarket[k] = { ...p, rating, formTrend, contractMonthsLeft: 0, stars, buyout: 0 };
      continue;
    }

    if (p.contractMonthsLeft <= 1 && p.teamName !== state.contract?.teamName && !getProtectedLoanNames(state).has(p.name.toLowerCase()) && rng() < 0.45) {
      const stars = ratingToStars(rating);
      nextWorld = syncWorldRosterMove(nextWorld, p.name, p.teamName, "", p.role, rating);
      if (nextWorld?.rosters?.[p.teamName] && nextWorld.rosters[p.teamName]!.length < 5) {
        const cleanClub = p.teamName.replace(/^Team\s+/i, "").replace(/[^A-Za-z0-9]/g, "");
        const tag = cleanClub.slice(0, 3).toUpperCase() || "CLB";
        const allNames = new Set(
          Object.values(nextWorld.rosters).flatMap((list) => list.map((m) => m.name.toLowerCase()))
        );
        let seq = nextWorld.rosters[p.teamName]!.length + 1;
        let fillName = `Academy ${tag}-${state.month + 1}-${seq}`;
        while (allNames.has(fillName.toLowerCase())) {
          seq++;
          fillName = `Academy ${tag}-${state.month + 1}-${seq}`;
        }
        nextWorld.rosters[p.teamName] = [
          ...nextWorld.rosters[p.teamName]!,
          { name: fillName, flag: "🌍", role: p.role, rating: 0.97 }
        ];
      }
      releasedNames.push(`${p.name} (ex-${p.teamName})`);
      nextMarket[k] = {
        ...p,
        teamName: "Agent Libre",
        rating,
        formTrend,
        contractMonthsLeft: 0,
        stars,
        buyout: 0
      };
      continue;
    }

    const monthsLeft = p.contractMonthsLeft <= 1 ? 24 : p.contractMonthsLeft - 1;
    const stars = ratingToStars(rating);
    const buyout = computePlayerBuyout(rating, p.potential, p.age, stars, monthsLeft, state.year);
    nextMarket[k] = { ...p, rating, formTrend, contractMonthsLeft: monthsLeft, stars, buyout };
  }

  let nextFeed = state.socialFeed;
  if (releasedNames.length > 0) {
    nextFeed = appendSocialPosts(nextFeed, [{
      id: `fa-${state.year}-${state.month}-${releasedNames.length}`,
      author: "HLTV Confirmed",
      handle: "@HLTVorg",
      role: "journalist",
      verified: true,
      category: "mercato",
      text: mTxt(lang, {
        fr: `🆓 FIN DE CONTRAT (${formatMoney(0, lang)} buyout) : ${releasedNames.slice(0, 3).join(", ")} désormais Agent Libre !`,
        en: `🆓 END OF CONTRACT (${formatMoney(0, lang)} buyout): ${releasedNames.slice(0, 3).join(", ")} now a Free Agent!`,
        es: `🆓 FIN DE CONTRATO (${formatMoney(0, lang)} buyout): ${releasedNames.slice(0, 3).join(", ")} ahora Agente Libre!`,
        pt: `🆓 FIM DE CONTRATO (${formatMoney(0, lang)} buyout): ${releasedNames.slice(0, 3).join(", ")} agora Agente Livre!`,
        ru: `🆓 КОНЕЦ КОНТРАКТА (${formatMoney(0, lang)} выкуп): ${releasedNames.slice(0, 3).join(", ")} — свободный агент!`,
        de: `🆓 VERTRAGSENDE (${formatMoney(0, lang)} Buyout): ${releasedNames.slice(0, 3).join(", ")} jetzt Free Agent!`
      }),
      likes: 1180,
      retweets: 245,
      date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
    }]);
  }

  return { ...state, worldState: nextWorld, proMarket: nextMarket, socialFeed: nextFeed };
}

const loansEngine = createMercatoLoansEngine({
  addMercatoBalance,
  appendHistory,
  buildProMarketProfile,
  computeTeamMercatoNeeds,
  ensureOrgBudget,
  getLoanRecallFee,
  mateToValue,
  ratingToStars,
  recordIncomingSellOnClause,
  settleSellOnClause,
  syncWorldRosterMove
});

export function loanPlayerOut(
  state: PlayerState,
  teammateName: string,
  targetTeamName: string,
  durationMonths = 6,
  withBuyOption = false,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  return loansEngine.loanPlayerOut(state, teammateName, targetTeamName, durationMonths, withBuyOption, lang);
}

export function tickActiveLoans(state: PlayerState, lang: LangCode = "fr"): { next: PlayerState; returnedNames: string[] } {
  return loansEngine.tickActiveLoans(state, lang);
}

export function resolveLoanBuyOption(
  state: PlayerState,
  accept: boolean,
  sellOnPct?: 10 | 15 | 25,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  return loansEngine.resolveLoanBuyOption(state, accept, sellOnPct, lang);
}

export function counterLoanBuyOption(
  state: PlayerState,
  customRng?: () => number,
  lang: LangCode = "fr"
): { ok: boolean; accepted?: boolean; next: PlayerState; msg: string } {
  return loansEngine.counterLoanBuyOption(state, customRng, lang);
}

export function recallLoanEarly(
  state: PlayerState,
  playerName: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  return loansEngine.recallLoanEarly(state, playerName, lang);
}

export function signFreeAgent(
  state: PlayerState,
  playerName: string,
  replaceTeammateId?: string,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const contract = state.contract;
  if (!contract || !state.captainRank) return { ok: false, next: state, msg: mSignFreeMsg(lang, "cap") };
  const lock = getMajorRosterLockStatus(state.year, state.month);
  if (lock.locked) return { ok: false, next: state, msg: mRosterLock(lang, lock.upcomingMajorName) };
  const market = buildProMarketProfile(state);
  const key = playerName.toLowerCase();
  const target = market[key];
  if (!target || target.teamName !== "Agent Libre" || target.buyout !== 0) {
    return { ok: false, next: state, msg: mSignFreeMsg(lang, "notFree", { name: playerName }) };
  }

  const budget = ensureOrgBudget(state);
  const signingBonus = Math.max(0, Math.round(target.salary * 1.5));
  if (budget < signingBonus) {
    return { ok: false, next: state, msg: mSignFreeMsg(lang, "budget", { bonusTxt: formatMoney(signingBonus, lang) }) };
  }

  let departing: Teammate | undefined;
  if (contract.teammates.length >= 4) {
    departing = contract.teammates.find((m) => m.id === replaceTeammateId);
    if (!departing) return { ok: false, next: state, msg: mSignFreeMsg(lang, "full") };
  }

  const incomingMate: Teammate = {
    id: `fa_${target.name.toLowerCase().replace(/[^a-z0-9]/g, "")}_${state.year}`,
    name: target.name,
    flag: state.originFlag,
    role: target.role,
    age: target.age,
    affinity: 65,
    rating: target.rating
  };
  const nextMates = departing
    ? contract.teammates.map((m) => (m.id === departing!.id ? incomingMate : m))
    : [...contract.teammates, incomingMate];

  const newMonths = 24;
  const newBuyout = computePlayerBuyout(target.rating, target.potential, target.age, target.stars, newMonths, state.year);
  const nextMarket: Record<string, ProMarketEntry> = {
    ...market,
    [key]: { ...target, teamName: contract.teamName, contractMonthsLeft: newMonths, buyout: newBuyout }
  };

  let nextWorld = syncWorldRosterMove(state.worldState, target.name, "Agent Libre", contract.teamName, target.role, target.rating);
  const nextNemesis = [...(state.nemesisNames ?? [])];
  if (departing) {
    nextWorld = syncWorldRosterMove(nextWorld, departing.name, contract.teamName, "", departing.role, departing.rating);
    const dKey = departing.name.toLowerCase();
    const dPrev = nextMarket[dKey];
    nextMarket[dKey] = dPrev
      ? { ...dPrev, teamName: "Agent Libre", contractMonthsLeft: 0, buyout: 0 }
      : {
          name: departing.name,
          teamName: "Agent Libre",
          role: departing.role,
          age: departing.age,
          rating: departing.rating,
          potential: Number(Math.min(1.42, departing.rating + 0.04).toFixed(2)),
          peakAge: 24,
          declineAge: 30,
          formTrend: "prime",
          contractMonthsLeft: 0,
          salary: Math.round(3000 * computeEraSalaryMultiplier(state.year)),
          buyout: 0,
          stars: ratingToStars(departing.rating)
        };
    if ((departing.rating >= 1.12 || departing.affinity >= 70) && !nextNemesis.includes(departing.name)) {
      nextNemesis.unshift(departing.name);
    }
  }

  const summary = departing
    ? mSignFreeMsg(lang, "sumReplace", { name: target.name, dep: departing.name, bonusTxt: formatMoney(signingBonus, lang) })
    : mSignFreeMsg(lang, "sumJoin", { name: target.name, team: contract.teamName, bonusTxt: formatMoney(signingBonus, lang) });
  const post: SocialPost = {
    id: `fa-sign-${state.year}-${state.month}-${target.name}`,
    author: "OverDrive",
    handle: "@ABOverDrive",
    role: "insider",
    verified: true,
    category: "mercato",
    text: `🆓 ${summary} !`,
    likes: 1640,
    retweets: 330,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };

  const nextSellOnClauses = { ...(state.sellOnClauses ?? {}) };
  if (departing) delete nextSellOnClauses[normClauseKey(departing.name)];
  const nextIncomingFa = { ...(state.incomingSellOnClauses ?? {}) };
  delete nextIncomingFa[normClauseKey(target.name)];
  return {
    ok: true,
    next: {
      ...state,
      worldState: nextWorld,
      sellOnClauses: nextSellOnClauses,
      incomingSellOnClauses: nextIncomingFa,
      orgBudget: budget - signingBonus,
      netMercatoBalance: addMercatoBalance(state, -signingBonus),
      proMarket: nextMarket,
      nemesisNames: nextNemesis.slice(0, 12),
      mercatoHistory: appendHistory(state, "buyout", summary, -signingBonus),
      socialFeed: appendSocialPosts(state.socialFeed, [post]),
      contract: { ...contract, teammates: nextMates.slice(0, 4) }
    },
    msg: `✅ ${summary}`
  };
}

export function computeTeamMercatoNeeds(
  state: PlayerState,
  teamName: string,
  marketInput?: Record<string, ProMarketEntry>
): TeamMercatoNeeds {
  const market = marketInput ?? buildProMarketProfile(state);
  const teamDef = getEraTeams(state.year).find((t) => t.name === teamName);
  const tier = (teamDef?.tier ?? 2) as 1 | 2 | 3;
  const members = Object.values(market).filter((p) => p.teamName === teamName);

  const presentRoles = new Set(members.map((m) => m.role));
  const missingRoles = ALL_ROLES.filter((r) => !presentRoles.has(r));
  const agingRoles = members.filter((m) => m.age >= m.declineAge).map((m) => m.role);
  const neededRoles = Array.from(new Set([...missingRoles, ...agingRoles])).slice(0, 3);
  if (neededRoles.length === 0 && members.length > 0) {
    const weakest = [...members].sort((a, b) => a.rating - b.rating)[0]!;
    neededRoles.push(weakest.role);
  }

  const tradablePlayerNames = [...members]
    .sort((a, b) => a.rating - b.rating || b.age - a.age)
    .slice(0, 2)
    .map((m) => m.name);

  const targetPlayerNames = Object.values(market)
    .filter((p) => p.teamName !== teamName && neededRoles.includes(p.role) && p.rating >= (tier === 1 ? 1.12 : 1.0))
    .sort((a, b) => b.potential + b.rating - (a.potential + a.rating))
    .slice(0, 4)
    .map((p) => p.name);

  return {
    teamName,
    tier,
    orgBudget: teamName === state.contract?.teamName ? ensureOrgBudget(state) : getDefaultOrgBudget(tier, state.year),
    neededRoles,
    targetPlayerNames,
    tradablePlayerNames
  };
}

function appendHistory(state: PlayerState, mode: MercatoHistoryItem["mode"], summary: string, cashDelta?: number): MercatoHistoryItem[] {
  const entry: MercatoHistoryItem = {
    id: `mh_${state.year}_${state.month}_${(state.mercatoHistory?.length ?? 0)}_${Date.now() % 10000}`,
    year: state.year,
    month: state.month,
    mode,
    summary,
    ...(typeof cashDelta === "number" && Number.isFinite(cashDelta) ? { cashDelta } : {})
  };
  return [entry, ...(state.mercatoHistory ?? [])].slice(0, 24);
}

function makeFillerMate(state: PlayerState, role: RoleId, idx: number): Teammate {
  return {
    id: `acad_${state.year}_${state.month}_${idx}`,
    name: `Academy #${idx + 1}`,
    flag: state.originFlag,
    role,
    age: 18,
    affinity: 60,
    rating: 0.98
  };
}

function mateToValue(m: Teammate, market: Record<string, ProMarketEntry>, year: number): number {
  const found = market[m.name.toLowerCase()];
  if (found) return found.buyout;
  const stars = ratingToStars(m.rating);
  return computePlayerBuyout(m.rating, m.rating + 0.04, m.age, stars, 18, year);
}

const tradesEngine = createMercatoTradesEngine({
  addMercatoBalance,
  appendHistory,
  buildProMarketProfile,
  computeTeamMercatoNeeds,
  computeTeamValuationSummary,
  ensureOrgBudget,
  getAgentMercatoPerks,
  getDeadlineDayStatus,
  getTeamCapSnapshot,
  makeFillerMate,
  mateToValue,
  normClauseKey,
  settleIncomingSellOnBonus,
  settleSellOnClause,
  syncWorldRosterMove
});

export function executeBuyoutOr2TeamTrade(
  state: PlayerState,
  targetName: string,
  sellIds: string[],
  cashOffer: number,
  dealType: BuyoutDealType = "full",
  sellOnPct: 10 | 15 | 25 = 15,
  options?: { skipBiddingWar?: boolean; customRng?: () => number },
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; refusedForNeed?: boolean; msg: string } {
  return tradesEngine.executeBuyoutOr2TeamTrade(state, targetName, sellIds, cashOffer, dealType, sellOnPct, options, lang);
}

export function findCompatibleThirdTeam(
  state: PlayerState,
  targetName: string,
  sendIds: string[]
): { teamName: string; sendToB: ProMarketEntry } | null {
  return tradesEngine.findCompatibleThirdTeam(state, targetName, sendIds);
}

export function execute3TeamTrade(
  state: PlayerState,
  targetName: string,
  thirdTeamName: string,
  sendIdsToThird: string[],
  cashOffer: number,
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  return tradesEngine.execute3TeamTrade(state, targetName, thirdTeamName, sendIdsToThird, cashOffer, lang);
}

export function evaluateSalaryCapCrunchMonthly(
  state: PlayerState,
  customRng?: () => number,
  lang: LangCode = "fr"
): { next: PlayerState; log: string | null } {
  return tradesEngine.evaluateSalaryCapCrunchMonthly(state, customRng, lang);
}


export function resolveMercatoDrama(
  state: PlayerState,
  choice: "reassure" | "trophies" | "defend" | "paycut" | "force_trade",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const drama = state.pendingMercatoDrama;
  const contract = state.contract;
  if (!drama || !contract) return { ok: false, next: state, msg: mDramaMsg(lang, "none") };

  if (choice === "paycut") {
    if (drama.kind !== "trade_block") return { ok: false, next: state, msg: mDramaMsg(lang, "paycutOnly") };
    const newSal = Math.max(500, Math.round(contract.salary * 0.8));
    const msg = mDramaMsg(lang, "paycutOk", { oldTxt: formatMoney(contract.salary, lang), newTxt: formatMoney(newSal, lang) });
    return {
      ok: true,
      next: {
        ...state,
        onTradeBlock: false,
        pendingMercatoDrama: null,
        attitudeScore: clamp((state.attitudeScore ?? 78) + 6, 0, 100),
        contract: { ...contract, salary: newSal, trust: clamp(contract.trust + 8, 0, 100) }
      },
      msg
    };
  }

  if (choice === "force_trade") {
    if (drama.kind !== "trade_block") return { ok: false, next: state, msg: mDramaMsg(lang, "forceOnly") };
    const eraOthers = getEraTeams(state.year).filter((t) => t.name !== contract.teamName);
    const dest =
      eraOthers.find((t) => t.tier > contract.tier) ??
      eraOthers.find((t) => t.tier === contract.tier && t.rank > 5) ??
      eraOthers[0];
    if (!dest) {
      return {
        ok: true,
        next: { ...state, onTradeBlock: false, pendingMercatoDrama: null, contract: { ...contract, benched: true } },
        msg: mDramaMsg(lang, "noClub")
      };
    }
    const destCap = getStructureSalaryCap(dest.tier, state.year, 0, 0);
    const playerSalaryNext = Math.max(800, Math.min(contract.salary, Math.round(destCap * 0.22)));
    const nextMarket: Record<string, ProMarketEntry> = { ...buildProMarketProfile(state) };
    const pKey = state.name.toLowerCase();
    nextMarket[pKey] = nextMarket[pKey]
      ? { ...nextMarket[pKey]!, teamName: dest.name, salary: playerSalaryNext }
      : {
          name: state.name,
          teamName: dest.name,
          role: state.role,
          age: state.age,
          rating: getCareerRating(state),
          potential: Number(Math.min(1.42, getCareerRating(state) + 0.06).toFixed(2)),
          peakAge: 24,
          declineAge: 30,
          formTrend: "prime",
          contractMonthsLeft: 18,
          salary: playerSalaryNext,
          buyout: computeBuyoutClause(playerSalaryNext, 18, dest.tier),
          stars: ratingToStars(getCareerRating(state))
        };
    let nextWorld = syncWorldRosterMove(state.worldState, state.name, contract.teamName, dest.name, state.role, getCareerRating(state));
    const protectedNames = getProtectedLoanNames(state);
    // Strict 5/5 on old club: insert unique Academy filler(s) while < 5
    while (nextWorld?.rosters?.[contract.teamName] && nextWorld.rosters[contract.teamName]!.length < 5) {
      const oldClean = contract.teamName.replace(/^Team\s+/i, "").replace(/[^A-Za-z0-9]/g, "");
      const oldTag = oldClean.slice(0, 3).toUpperCase() || "CLB";
      const allUsed = new Set(Object.values(nextWorld.rosters).flatMap((r) => r.map((m) => m.name.toLowerCase())));
      let seq = 1;
      let fillName = `Academy ${oldTag}-FT-${state.month + 1}-${seq}`;
      while (allUsed.has(fillName.toLowerCase())) {
        seq++;
        fillName = `Academy ${oldTag}-FT-${state.month + 1}-${seq}`;
      }
      nextWorld = {
        ...nextWorld,
        rosters: {
          ...nextWorld.rosters,
          [contract.teamName]: [
            ...nextWorld.rosters[contract.teamName]!,
            { name: fillName, flag: state.originFlag, role: state.role, rating: 0.99 }
          ]
        }
      };
      nextMarket[fillName.toLowerCase()] = {
        name: fillName,
        teamName: contract.teamName,
        role: state.role,
        age: 18,
        rating: 0.99,
        potential: 1.12,
        peakAge: 23,
        declineAge: 28,
        formTrend: "rising",
        contractMonthsLeft: 18,
        salary: Math.max(500, Math.round(getStructureSalaryCap(contract.tier, state.year, 0, 0) * 0.1)),
        buyout: Math.round(15_000 * computeEraBuyoutMultiplier(state.year)),
        stars: 2
      };
    }
    // Strict 5/5 on new club: trim weakest non-protected player other than the incoming player FIRST
    while (nextWorld?.rosters?.[dest.name] && nextWorld.rosters[dest.name]!.length > 5) {
      const curList = [...nextWorld.rosters[dest.name]!];
      const cut = curList
        .map((m, idx) => ({ m, idx }))
        .filter(({ m }) => m.name.toLowerCase() !== pKey && !protectedNames.has(m.name.toLowerCase()))
        .sort((a, b) => a.m.rating - b.m.rating)[0];
      if (!cut) break;
      nextWorld = {
        ...nextWorld,
        rosters: {
          ...nextWorld.rosters,
          [dest.name]: curList.filter((_, i) => i !== cut.idx)
        }
      };
      const cutKey = cut.m.name.toLowerCase();
      if (nextMarket[cutKey]) {
        nextMarket[cutKey] = { ...nextMarket[cutKey]!, teamName: "Agent Libre", buyout: 0, contractMonthsLeft: 0 };
      }
    }
    // Build contract.teammates AFTER trim so it matches worldState.rosters[dest.name] & proMarket 100%
    const finalDestRoster = (nextWorld?.rosters?.[dest.name] && nextWorld.rosters[dest.name]!.length > 0
      ? nextWorld.rosters[dest.name]!
      : (getTeamRosterForYear(dest.name, state.year) ?? [])).filter(
      (p) => p.name.toLowerCase() !== pKey
    ).slice(0, 4);
    const newMates: Teammate[] = finalDestRoster.length > 0
      ? finalDestRoster.map((p, idx) => ({
          id: `ft_${dest.short.toLowerCase()}_${idx}`,
          name: p.name,
          flag: p.flag,
          role: p.role,
          age: 22,
          affinity: 60,
          rating: p.rating
        }))
      : [0, 1, 2, 3].map((idx) => makeFillerMate(state, ALL_ROLES[idx % ALL_ROLES.length]!, idx));
    const msg = mDramaMsg(lang, "forceOk", { from: contract.teamName, to: dest.name, tier: dest.tier === 1 ? "T1" : dest.tier === 2 ? "T2" : "T3" });
    const moved = applyClubChangeReset(contract.teamName, {
      ...state,
      worldState: nextWorld,
      proMarket: nextMarket,
      captainRank: false,
      franchiseTeam: undefined,
      mercatoHistory: appendHistory(state, "ai_trade", msg),
      socialFeed: appendSocialPosts(state.socialFeed, [{
        id: `ft-${state.year}-${state.month}-${dest.name}`,
        author: "HLTV Confirmed",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: "mercato",
        text: msg,
        likes: 3400,
        retweets: 820,
        date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
      }]),
      contract: {
        ...contract,
        teamName: dest.name,
        tier: dest.tier,
        country: dest.country,
        isTop5: dest.rank <= 5,
        salary: playerSalaryNext,
        monthsLeft: 18,
        monthsPlayed: 0,
        matchesInTeam: 0,
        trust: 62,
        benched: false,
        teammates: newMates
      }
    });
    return { ok: true, next: moved, msg };
  }

  if (drama.kind === "trade_block") return { ok: false, next: state, msg: mDramaMsg(lang, "pickTb") };
  if (choice === "reassure") {
    return {
      ok: true,
      next: { ...state, pendingMercatoDrama: null, attitudeScore: clamp((state.attitudeScore ?? 78) + 3, 0, 100), contract: { ...contract, trust: clamp(contract.trust + 4, 0, 100), teammates: contract.teammates.map((m) => ({ ...m, affinity: clamp(m.affinity + 5, 0, 100) })) } },
      msg: mDramaMsg(lang, "reassure")
    };
  }
  if (choice === "trophies") {
    return {
      ok: true,
      next: { ...state, pendingMercatoDrama: null, stats: { ...state.stats, mental: clamp(state.stats.mental + 1, 0, 100) }, contract: { ...contract, trust: clamp(contract.trust + 6, 0, 100), teammates: contract.teammates.map((m) => ({ ...m, affinity: clamp(m.affinity - 3, 0, 100) })) } },
      msg: mDramaMsg(lang, "trophies")
    };
  }
  return {
    ok: true,
    next: { ...state, pendingMercatoDrama: null, fans: state.fans + 800, stats: { ...state.stats, rep: clamp(state.stats.rep + 2, 0, 100) }, contract: { ...contract, trust: clamp(contract.trust - 2, 0, 100) } },
    msg: mDramaMsg(lang, "defend")
  };
}

const aiMercatoEngine = createMercatoAiEngine({
  addMercatoBalance,
  appendHistory,
  buildProMarketProfile,
  ensureOrgBudget,
  evaluateSalaryCapCrunchMonthly,
  getAgentMercatoPerks,
  getDeadlineDayStatus,
  getEraInflationNewsForDate,
  settleIncomingSellOnBonus,
  syncWorldRosterMove,
  tickActiveLoans,
  tickProPlayerDevelopment
});

export function tickAutonomousAiMercato(
  state: PlayerState,
  customRng?: () => number,
  lang: LangCode = "fr"
): { next: PlayerState; news: string[] } {
  return aiMercatoEngine.tickAutonomousAiMercato(state, customRng, lang);
}

export function resolvePendingMercatoProposal(
  state: PlayerState,
  decision: "accept" | "counter" | "decline",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const prop = state.pendingMercatoProposal;
  if (!prop) return { ok: false, next: state, msg: mPropMsg(lang, "none") };
  if (decision === "decline") return { ok: true, next: { ...state, pendingMercatoProposal: null }, msg: mPropMsg(lang, "decline", { team: prop.initiatorTeam }) };
  if (decision === "counter") {
    if (!state.captainRank) return { ok: false, next: state, msg: mPropMsg(lang, "cap") };
    const lock = getMajorRosterLockStatus(state.year, state.month);
    if (lock.locked) return { ok: false, next: state, msg: mPropMsg(lang, "lock", { lock: lock.upcomingMajorName ?? mTxt(lang, { fr: "pré-Major", en: "pre-Major", es: "pre-Major", pt: "pré-Major", ru: "до Major", de: "Vor-Major" }) }) };
    const tradeRes =
      prop.mode === "3team" && prop.thirdTeam
        ? execute3TeamTrade(state, prop.giveToPlayerName, prop.thirdTeam, prop.askFromPlayerIds, 0, lang)
        : executeBuyoutOr2TeamTrade(state, prop.giveToPlayerName, prop.askFromPlayerIds, 0, "full", 15, undefined, lang);
    if (!tradeRes.ok) return { ok: false, next: state, msg: mPropMsg(lang, "bad", { reason: tradeRes.msg }) };
    const bonusCash = clamp(Math.round(Math.max(0, prop.cashDelta) + 80_000), 0, 250_000);
    return {
      ok: true,
      next: {
        ...tradeRes.next,
        pendingMercatoProposal: null,
        orgBudget: ensureOrgBudget(tradeRes.next) + bonusCash,
        netMercatoBalance: addMercatoBalance(tradeRes.next, bonusCash),
        mercatoHistory: appendHistory(tradeRes.next, "counter", mPropMsg(lang, "hist", { player: prop.giveToPlayerName, cashTxt: formatMoney(bonusCash, lang) }), bonusCash)
      },
      msg: mPropMsg(lang, "ok", { team: prop.initiatorTeam, player: prop.giveToPlayerName, cashTxt: formatMoney(bonusCash, lang) })
    };
  }
  const baseRes =
    prop.mode === "3team" && prop.thirdTeam
      ? execute3TeamTrade(state, prop.giveToPlayerName, prop.thirdTeam, prop.askFromPlayerIds, 0, lang)
      : executeBuyoutOr2TeamTrade(state, prop.giveToPlayerName, prop.askFromPlayerIds, 0, "full", 15, undefined, lang);
  if (!baseRes.ok) return { ok: false, next: { ...state, pendingMercatoProposal: null }, msg: baseRes.msg };
  return { ok: true, next: { ...baseRes.next, pendingMercatoProposal: null }, msg: baseRes.msg };
}

// ── LOT DV — Duo Career Pact ─────────────────────────────────────────────────
export function activateDuoCareerPact(state: PlayerState, lang: LangCode = "fr"): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.duoPartnerId) return { ok: false, next: state, msg: mDuoAndWarMsg(lang, "noDuo") };
  const aff = state.affinities?.[state.duoPartnerId] ?? 0;
  if (aff < 70) return { ok: false, next: state, msg: mDuoAndWarMsg(lang, "lowAff", { aff }) };
  if (state.duoPactActive) return { ok: false, next: state, msg: mDuoAndWarMsg(lang, "duoOn") };
  return { ok: true, next: { ...state, duoPactActive: true }, msg: mDuoAndWarMsg(lang, "duoOk") };
}

export function requestDuoPackTransfer(state: PlayerState, targetTeamName: string, lang: LangCode = "fr"): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.duoPactActive) return { ok: false, next: state, msg: mDuoAndWarMsg(lang, "needPact") };
  if (getMajorRosterLockStatus(state.year, state.month).locked) return { ok: false, next: state, msg: mDuoAndWarMsg(lang, "packLock") };
  if (!getEraTeams(state.year).find((t) => t.name === targetTeamName && t.tier <= 2)) return { ok: false, next: state, msg: mDuoAndWarMsg(lang, "noTeam") };
  return {
    ok: true,
    next: {
      ...state,
      stats: { ...state.stats, rep: clamp(state.stats.rep + 2, 0, 100) },
      socialFeed: appendSocialPosts(state.socialFeed, [{ id: `duo-pack-${state.year}-${state.month}-${targetTeamName}`, author: "OverDrive", handle: "@ABOverDrive", role: "insider", verified: true, category: "mercato", text: mDuoAndWarMsg(lang, "packPost", { name: state.name, team: targetTeamName }), likes: 1450, retweets: 310, date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}` }])
    },
    msg: mDuoAndWarMsg(lang, "packOk", { team: targetTeamName })
  };
}

export function resolveBiddingWar(
  state: PlayerState,
  decision: "match" | "overpay" | "walk_away",
  lang: LangCode = "fr"
): { ok: boolean; next: PlayerState; msg: string } {
  const war = state.pendingBiddingWar;
  if (!war) return { ok: false, next: state, msg: mDuoAndWarMsg(lang, "noWar") };
  if (decision === "walk_away") return { ok: true, next: { ...state, pendingBiddingWar: null }, msg: mDuoAndWarMsg(lang, "walk", { rival: war.rivalTeam, target: war.targetName }) };
  const offerCash = clamp(decision === "overpay" ? Math.round(war.matchCash * 1.12) : war.matchCash, 1, 50_000_000);
  const res = executeBuyoutOr2TeamTrade({ ...state, pendingBiddingWar: null }, war.targetName, war.sellIds, offerCash, war.dealType, war.sellOnPct, { skipBiddingWar: true }, lang);
  if (!res.ok) return res;
  if (decision === "overpay" && res.next.contract) {
    return {
      ok: true,
      next: { ...res.next, contract: { ...res.next.contract, trust: clamp(res.next.contract.trust - 5, 0, 100) } },
      msg: mDuoAndWarMsg(lang, "overpay", { rival: war.rivalTeam, cashTxt: formatMoney(offerCash, lang), inner: res.msg })
    };
  }
  return { ok: true, next: res.next, msg: mDuoAndWarMsg(lang, "match", { rival: war.rivalTeam, inner: res.msg }) };
}

export function buildCareerJsonExport(state: PlayerState): string {
  const econ = buildCareerEconomySummary(state);
  const payload = {
    schema: "cs2-life-sim-career-export-v1",
    exportedAt: new Date().toISOString(),
    runSeed: state.runSeed ?? null,
    identity: {
      name: state.name,
      origin: state.origin,
      role: state.role,
      difficulty: state.difficulty,
      age: state.age,
      year: state.year,
      month: state.month + 1,
      team: state.contract?.teamName ?? "Agent Libre",
      captainRank: Boolean(state.captainRank)
    },
    career: {
      elo: Math.round(safeNonNegFinite(state.elo)),
      rating: Number(safeNonNegFinite(getCareerRating(state)).toFixed(2)),
      matchesPlayed: Math.round(safeNonNegFinite(state.matchesPlayed)),
      wins: Math.round(safeNonNegFinite(state.wins)),
      majorsWon: Math.round(safeNonNegFinite(state.majorsWon)),
      sTierWins: Math.round(safeNonNegFinite(state.sTierWins)),
      mvps: Math.round(safeNonNegFinite(state.mvps)),
      fans: Math.round(safeNonNegFinite(state.fans)),
      totalEarned: Math.round(safeNonNegFinite(state.totalEarned) * 100) / 100,
      ended: Boolean(state.ended),
      banType: state.banType ?? null
    },
    economy: {
      currentSalary: econ.currentSalary,
      careerPeakSalary: econ.careerPeakSalary,
      biggestBuyoutPaid: econ.biggestBuyoutPaid,
      totalOrgPrizeMoney: econ.totalOrgPrizeMoney,
      sellOnEarnedTotal: econ.sellOnEarnedTotal,
      deadlineDealsCount: econ.deadlineDealsCount,
      captainGoalsCompleted: econ.captainGoalsCompleted,
      netMercatoBalance: econ.netMercatoBalance,
      activeLoansCount: econ.activeLoansCount,
      activeSellOnCount: econ.activeSellOnCount,
      incomingSellOnCount: econ.incomingSellOnCount,
      styleBadge: econ.styleBadge
    }
  };
  return JSON.stringify(payload, null, 2);
}

export function buildAnnualSeasonSnapshot(state: PlayerState): AnnualSeasonSnapshot {
  const year = typeof state.year === "number" && Number.isFinite(state.year)
    ? Math.max(2012, Math.min(2099, Math.floor(state.year)))
    : 2026;
  const matchesPlayed = Math.round(safeNonNegFinite(state.matchesPlayed));
  const wins = Math.min(matchesPlayed, Math.round(safeNonNegFinite(state.wins)));
  const winratePct = matchesPlayed > 0 ? Math.round((wins / matchesPlayed) * 100) : 0;
  const rawRating = getCareerRating(state);
  const avgRating = matchesPlayed > 0 && Number.isFinite(rawRating) ? Number(Math.max(0, rawRating).toFixed(2)) : 0;
  const currentSalary = Math.round(safeNonNegFinite(state.contract?.salary));
  const tier = state.contract?.tier ?? 3;
  const majorsWon = Math.round(safeNonNegFinite(state.majorsWon));
  const sTierWins = Math.round(safeNonNegFinite(state.sTierWins));
  const salaryCap = getStructureSalaryCap(tier, year, majorsWon, sTierWins);
  const capPct = salaryCap > 0 && currentSalary > 0 ? Math.min(999, Math.round((currentSalary / salaryCap) * 100)) : 0;
  const mercatoDealsThisYear = (state.mercatoHistory ?? []).filter((m) => m.year === year && m.mode !== "ai_trade").length;
  return {
    year,
    matchesPlayed,
    wins,
    winratePct,
    avgRating,
    currentSalary,
    salaryCap,
    capPct,
    majorsWon,
    sTierWins,
    mercatoDealsThisYear
  };
}
