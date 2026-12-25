import prospectsFile from "../../public/hltv-prospects.json";
import { getEraTeams, isRealHltvPro, PRO_PLAYERS, TIER_CONTRACT_RULES } from "../data/gameData";
import { generateNewgensForYear } from "./regionalAndNewgenEngine";
import { getTeamRosterForYear } from "../data/rostersByEra";
import { getTeamTrophiesForYear, resolvePlayerEraState } from "../data/teamHistory";
import { getMajorRosterLockStatus } from "./grandSlamAndCareerProEngine";
import { buildCareerTimelineEntries } from "./captainAndTryoutEngine";
import { computeTeamChemistryV2 } from "./chemistryAndAttitudeEngine";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, computeEraBuyoutMultiplier, computeEraSalaryMultiplier, formatMoney, getCareerRating, getEraScaledSalaryRange } from "./utils";
import { computeBuyoutClause } from "./proCareerEngine";
import type { PlayerState, RoleId, SocialPost, Teammate } from "../types/game";

export type ProMarketEntry = NonNullable<PlayerState["proMarket"]>[string];
export type MercatoProposal = NonNullable<PlayerState["pendingMercatoProposal"]>;
export type MercatoHistoryItem = NonNullable<PlayerState["mercatoHistory"]>[number];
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

export function getAgentAnnualGoal(state: PlayerState): {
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
  if (tier === 3) {
    return { active: true, code: "t3", label: "Rating ≥ 1.15 ou 1 Major", met: rating >= 1.15 || state.majorsWon >= 1, claimed, bonusCash };
  }
  if (tier === 2) {
    return { active: true, code: "t2", label: "Elo ≥ 2600 ou 1 S-Tier", met: state.elo >= 2600 || state.sTierWins >= 1, claimed, bonusCash };
  }
  return { active: true, code: "t1", label: "Rating ≥ 1.10", met: rating >= 1.1, claimed, bonusCash };
}

export function claimAgentAnnualGoal(state: PlayerState): { ok: boolean; next: PlayerState; msg: string } {
  if (state.banType || state.ended) return { ok: false, next: state, msg: "Carrière terminée ou suspendue." };
  const goal = getAgentAnnualGoal(state);
  if (!goal.active) return { ok: false, next: state, msg: "Recrute un agent pour débloquer l'objectif annuel." };
  if (goal.claimed) return { ok: false, next: state, msg: "Bonus d'objectif agent déjà réclamé cette année." };
  if (!goal.met) return { ok: false, next: state, msg: `Objectif non atteint : ${goal.label}.` };
  return {
    ok: true,
    next: {
      ...state,
      agentGoalClaimedYear: state.year,
      money: Math.round((state.money + goal.bonusCash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + goal.bonusCash) * 100) / 100
    },
    msg: `🎁 Objectif agent validé : +${formatMoney(goal.bonusCash)} & -3% commission sur tes prolongations (${state.year}) !`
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
  targetName: string
): { ok: boolean; next: PlayerState; report?: ProMarketEntry; msg: string } {
  if (!state.contract && !state.isCoach && !state.ownTeam) {
    return { ok: false, next: state, msg: "Contrat Pro, Coach ou Structure requis pour envoyer un Scout." };
  }
  if (state.ap < 1) return { ok: false, next: state, msg: "1 AP requis pour envoyer un Scout." };
  const budget = ensureOrgBudget(state);
  const cost = 500;
  if (budget < cost) return { ok: false, next: state, msg: "Budget org insuffisant ($500 requis)." };

  const market = buildProMarketProfile(state);
  const lower = targetName.toLowerCase();
  if ((state.scoutedPlayerNames ?? []).some((n) => n.toLowerCase() === lower)) {
    return { ok: false, next: state, msg: `${targetName} a déjà été scouté.` };
  }
  let found = market[lower];
  if (!found) {
    const prospect = getEraProspects(state.year, state.worldState?.rosters, state.worldState?.teams).find((p) => p.name.toLowerCase() === lower);
    if (!prospect) return { ok: false, next: state, msg: `Joueur "${targetName}" introuvable pour cette ère (${state.year}).` };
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
    msg: `🔎 Scout ${found.name} (${found.age}a, ${found.teamName}) : Potentiel ${found.potential.toFixed(2)} • Pic ${found.peakAge}a • Déclin ${found.declineAge}a • Buyout ${formatMoney(found.buyout)}`
  };
}

export function extendTeammateContract(
  state: PlayerState,
  teammateName: string,
  extraMonths = 12
): { ok: boolean; next: PlayerState; msg: string } {
  const contract = state.contract;
  if (!contract || !state.captainRank) {
    return { ok: false, next: state, msg: "Le rôle de Capitaine est requis pour prolonger un coéquipier." };
  }
  const mate = contract.teammates.find((m) => m.name.toLowerCase() === teammateName.toLowerCase());
  if (!mate) return { ok: false, next: state, msg: "Coéquipier introuvable dans le roster." };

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
    return { ok: false, next: state, msg: `${mate.name} est déjà prolongé au maximum (36 mois).` };
  }

  const budget = ensureOrgBudget(state);
  const signingFee = Math.max(5_000, Math.round(existing.salary * 2.5));
  if (budget < signingFee) {
    return { ok: false, next: state, msg: `Budget org insuffisant (${formatMoney(signingFee)} requis).` };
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
      mercatoHistory: appendHistory(state, "counter", `Prolongation : ${mate.name} étendu à ${newMonths} mois (buyout ${formatMoney(newBuyout)})`, -signingFee),
      contract: { ...contract, teammates: nextMates }
    },
    msg: `✍️ ${mate.name} prolongé à ${newMonths} mois (buyout ${formatMoney(newBuyout)}, prime ${formatMoney(signingFee)}) !`
  };
}

function parseFormattedMoneyAmount(text: string): number {
  const m = text.match(/([\d\s\u202f\u00a0]+(?:[.,]\d{1,2})?)\s*\$/);
  if (!m) return 0;
  const cleaned = (m[1] ?? "").replace(/[\s\u202f\u00a0]/g, "").replace(",", ".");
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? val : 0;
}

const safeNonNegFinite = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;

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
  kind: CaptainRosterGoalKind
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.banType || state.ended) return { ok: false, next: state, msg: "Carrière terminée ou suspendue." };
  if (!state.contract || !state.captainRank || state.contract.benched) {
    return { ok: false, next: state, msg: "Rôle de Capitaine titulaire requis." };
  }
  const monthKey = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.captainRosterGoal?.monthKey === monthKey) {
    return { ok: false, next: state, msg: "Un objectif mensuel est déjà actif ce mois-ci." };
  }
  const goal: NonNullable<PlayerState["captainRosterGoal"]> =
    kind === "chem"
      ? { kind: "chem", target: 75, baselineMatches: state.matchesPlayed, monthKey, claimed: false }
      : kind === "rating"
        ? { kind: "rating", target: 1.12, baselineMatches: state.matchesPlayed, monthKey, claimed: false }
        : { kind: "matches", target: 3, baselineMatches: state.matchesPlayed, monthKey, claimed: false };
  return {
    ok: true,
    next: { ...state, captainRosterGoal: goal },
    msg: `🎯 Objectif mensuel capitaine activé (${kind === "chem" ? "Chimie ≥ 75%" : kind === "rating" ? "Rating ≥ 1.12" : "3 matchs joués"}) !`
  };
}

export function claimCaptainRosterGoal(state: PlayerState): { ok: boolean; next: PlayerState; msg: string } {
  if (state.banType || state.ended) return { ok: false, next: state, msg: "Carrière terminée ou suspendue." };
  if (!state.contract || !state.captainRank || state.contract.benched) {
    return { ok: false, next: state, msg: "Rôle de Capitaine titulaire requis." };
  }
  const prog = getCaptainRosterGoalProgress(state);
  if (!prog.active || !prog.goal) return { ok: false, next: state, msg: "Aucun objectif actif ce mois-ci." };
  if (prog.claimed) return { ok: false, next: state, msg: "Objectif déjà validé ce mois-ci." };
  if (!prog.matchesOk && prog.goal.kind !== "matches") {
    return { ok: false, next: state, msg: "Joue au moins 1 match après activation pour valider cet objectif." };
  }
  if (!prog.met) return { ok: false, next: state, msg: `Objectif non atteint (${prog.current}/${prog.target}).` };
  const prevBudget = ensureOrgBudget(state);
  const nextBudget = Math.min(50_000_000, prevBudget + prog.bonusBudget);
  const credited = Math.max(0, nextBudget - prevBudget);
  const budgetNote = credited > 0 ? `+${formatMoney(credited)} budget org` : "budget org au plafond 50M";
  const nextGoalsCompleted = Math.min(500, prog.goalsCompleted + 1);
  const unlockedLeaderBadge = !prog.isExemplaryLeader && nextGoalsCompleted >= 3;
  const leaderSuffix = unlockedLeaderBadge ? " 🎖️ Badge Leader Exemplaire débloqué (+10% bonus org) !" : "";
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
    msg: `🏆 Objectif capitaine validé : +${prog.trustBonus} Trust & ${budgetNote} !${leaderSuffix}`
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
  grossPrice: number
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
  return {
    netPrice,
    clauseCut,
    note: ` [clause ${safePct}% à ${clause.club} : -${formatMoney(clauseCut)}]`,
    nextClauses
  };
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
  resaleBase: number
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
  return {
    bonus,
    note: `💰 Clause sell-on ${safePct}% encaissée sur ${playerName} (+${formatMoney(bonus)}) !`,
    nextIncoming
  };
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

export function getEraInflationNewsForDate(year: number, month: number): string | null {
  if (month !== 0) return null;
  if (year === 2015) return "📈 ÉCONOMIE 2015 : Les Majors explosent en audience — salaires & caps passent à ×0.55 (+57% vs 2013-2014).";
  if (year === 2017) return "📈 ÉCONOMIE 2017 : Vague VC & ligues franchisées (ELEAGUE/ECS) — salaires pro ×0.80 (+45% vs 2016).";
  if (year === 2020) return "📈 ÉCONOMIE 2020 : Boom online mondial & records de buyouts — salaires pro ×0.95 (ère Astralis/NAVI).";
  if (year === 2023) return "📈 ÉCONOMIE 2023 : Arrivée de CS2 & VRS — base de référence 1.00× sur les salaires et dotations.";
  if (year === 2025) return "📈 ÉCONOMIE 2025+ : Marché des superstars T1 (Falcons/Vitality/Spirit) — salaires & caps à 1.15× !";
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
  mode: "raise" | "extend"
): { ok: boolean; next: PlayerState; msg: string } {
  const contract = state.contract;
  if (!contract || contract.benched || state.onTradeBlock) {
    return { ok: false, next: state, msg: "Renégociation impossible (sans contrat, banc ou sur le Trade Block)." };
  }
  const val = computeTeamValuationSummary(state);
  const eraMult = computeEraSalaryMultiplier(state.year);
  const negKey = `${state.year}-H${state.month < 6 ? 1 : 2}`;
  if (mode === "raise") {
    if (state.lastRenegotiationKey === negKey) {
      return { ok: false, next: state, msg: "Augmentation déjà négociée ce semestre (1×/6 mois)." };
    }
    const rating = getCareerRating(state);
    if (rating < 1.15 || val.capUsagePct >= 90 || contract.trust < 60) {
      return {
        ok: false,
        next: state,
        msg: `Conditions requises : Rating ≥ 1.15 (${rating.toFixed(2)}), Cap < 90% (${val.capUsagePct}%), Trust ≥ 60 (${contract.trust}).`
      };
    }
    const agentDef = getAgentMercatoPerks(state.agentTier);
    const maxAllowed = Math.max(contract.salary, Math.round(val.salaryCap * 0.35));
    const raiseMult = 1.15 * (1 + agentDef.salaryBonusPct / 100);
    const raised = Math.min(maxAllowed, Math.round(contract.salary * raiseMult));
    if (raised <= contract.salary) {
      return { ok: false, next: state, msg: "Plafond individuel du Salary Cap déjà atteint (35%)." };
    }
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
        contract: {
          ...contract,
          salary: raised,
          buyoutClause: newBuyout,
          trust: clamp(contract.trust - 4, 0, 100)
        }
      },
      msg: `💰 Augmentation signée : ${formatMoney(contract.salary)} → ${formatMoney(raised)}/mois !`
    };
  }
  if (contract.monthsLeft > 12) {
    return { ok: false, next: state, msg: `Prolongation disponible uniquement si ≤ 12 mois restants (${contract.monthsLeft}m).` };
  }
  const tierBonus = contract.tier === 1 ? 15_000 : contract.tier === 2 ? 6_000 : 2_000;
  const signingBonus = Math.round(tierBonus * eraMult);
  const curOrgBudget = ensureOrgBudget(state);
  if (curOrgBudget < signingBonus) {
    return { ok: false, next: state, msg: `Budget org insuffisant pour la prime (${formatMoney(signingBonus)} requis).` };
  }
  const agentDefExt = getAgentMercatoPerks(state.agentTier);
  const goalDiscount = state.agentGoalClaimedYear === state.year && agentDefExt.commissionPct > 0 ? 3 : 0;
  const effCommissionPct = Math.max(0, agentDefExt.commissionPct - goalDiscount);
  const agentCommission = Math.round(signingBonus * (effCommissionPct / 100));
  const netPlayerBonus = Math.max(0, signingBonus - agentCommission);
  const newMonths = contract.monthsLeft + 24;
  const newBuyoutExt = computeBuyoutClause(contract.salary, newMonths, contract.tier);
  const marketExt = { ...buildProMarketProfile(state) };
  const pKeyExt = state.name.toLowerCase();
  if (marketExt[pKeyExt]) {
    marketExt[pKeyExt] = { ...marketExt[pKeyExt]!, contractMonthsLeft: newMonths, buyout: newBuyoutExt };
  }
  return {
    ok: true,
    next: {
      ...state,
      proMarket: marketExt,
      money: Math.round((state.money + netPlayerBonus) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + netPlayerBonus) * 100) / 100,
      orgBudget: curOrgBudget - signingBonus,
      contract: {
        ...contract,
        monthsLeft: newMonths,
        yearsTotal: Math.max(contract.yearsTotal, Math.ceil(newMonths / 12)),
        buyoutClause: newBuyoutExt,
        trust: clamp(contract.trust + 6, 0, 100)
      }
    },
    msg: `✍️ Contrat prolongé (+24m) ! Prime nette : +${formatMoney(netPlayerBonus)}${agentCommission > 0 ? ` (comm. agent ${effCommissionPct}% : -${formatMoney(agentCommission)})` : ""}.`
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

export function getProtectedLoanNames(state: PlayerState): Set<string> {
  const names = new Set((state.activeLoans ?? []).map((l) => l.playerName.toLowerCase()));
  if (state.pendingLoanBuyOption?.playerName) {
    names.add(state.pendingLoanBuyOption.playerName.toLowerCase());
  }
  return names;
}

export function tickProPlayerDevelopment(state: PlayerState, customRng?: () => number): PlayerState {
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
      text: `🆓 FIN DE CONTRAT ($0 buyout) : ${releasedNames.slice(0, 3).join(", ")} désormais Agent Libre !`,
      likes: 1180,
      retweets: 245,
      date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
    }]);
  }

  return { ...state, worldState: nextWorld, proMarket: nextMarket, socialFeed: nextFeed };
}

export function loanPlayerOut(
  state: PlayerState,
  teammateName: string,
  targetTeamName: string,
  durationMonths = 6,
  withBuyOption = false
): { ok: boolean; next: PlayerState; msg: string } {
  const contract = state.contract;
  if (!contract || !state.captainRank) {
    return { ok: false, next: state, msg: "Le rôle de Capitaine est requis pour prêter un joueur." };
  }
  const lock = getMajorRosterLockStatus(state.year, state.month);
  if (lock.locked) {
    return { ok: false, next: state, msg: `Valve Roster Lock actif (${lock.upcomingMajorName ?? "pré-Major"}).` };
  }
  const destTeam = getEraTeams(state.year).find((t) => t.name === targetTeamName && t.tier >= 2 && t.name !== contract.teamName);
  if (!destTeam) {
    return { ok: false, next: state, msg: "Destination invalide : choisis une équipe T2 ou T3." };
  }
  const mate = contract.teammates.find((m) => m.name.toLowerCase() === teammateName.toLowerCase());
  if (!mate) return { ok: false, next: state, msg: "Coéquipier introuvable." };
  if (mate.name.startsWith("Academy ") || mate.id.startsWith("loanfill_") || mate.id.startsWith("acad_")) {
    return { ok: false, next: state, msg: "Impossible de prêter un remplaçant Academy." };
  }
  const existingLoans = state.activeLoans ?? [];
  if (existingLoans.length >= 12) {
    return { ok: false, next: state, msg: "Limite atteinte : max 12 prêts actifs simultanés." };
  }
  if (existingLoans.some((l) => l.playerName.toLowerCase() === mate.name.toLowerCase())) {
    return { ok: false, next: state, msg: `${mate.name} est déjà en prêt.` };
  }

  const months = clamp(Math.round(durationMonths), 3, 12);
  const market = buildProMarketProfile(state);
  const key = mate.name.toLowerCase();
  const prevMarket = market[key];
  const nextMarket: Record<string, ProMarketEntry> = {
    ...market,
    [key]: prevMarket
      ? { ...prevMarket, teamName: destTeam.name }
      : {
          name: mate.name,
          teamName: destTeam.name,
          role: mate.role,
          age: mate.age,
          rating: mate.rating,
          potential: Number(Math.min(1.42, mate.rating + 0.08).toFixed(2)),
          peakAge: 24,
          declineAge: 30,
          formTrend: "rising",
          contractMonthsLeft: 18,
          salary: Math.round(2800 * computeEraSalaryMultiplier(state.year)),
          buyout: mateToValue(mate, market, state.year),
          stars: ratingToStars(mate.rating)
        }
  };

  const cleanClub = contract.teamName.replace(/^Team\s+/i, "").replace(/[^A-Za-z0-9]/g, "");
  const tag = cleanClub.slice(0, 3).toUpperCase() || "CLB";
  const usedNames = new Set([
    ...contract.teammates.map((m) => m.name.toLowerCase()),
    ...existingLoans.map((l) => (l.fillerName ?? "").toLowerCase()),
    ...Object.values(state.worldState?.rosters ?? {}).flatMap((list) => list.map((m) => m.name.toLowerCase()))
  ]);
  const usedIds = new Set(contract.teammates.map((m) => m.id));
  let seq = existingLoans.length + 1;
  let fillerName = `Academy ${tag}-${state.month + 1}-${seq}`;
  while (usedNames.has(fillerName.toLowerCase())) {
    seq++;
    fillerName = `Academy ${tag}-${state.month + 1}-${seq}`;
  }
  let fillerId = `loanfill_${state.year}_${state.month}_${seq}`;
  while (usedIds.has(fillerId)) {
    seq++;
    fillerId = `loanfill_${state.year}_${state.month}_${seq}`;
  }
  const fillerMate: Teammate = {
    id: fillerId,
    name: fillerName,
    flag: state.originFlag,
    role: mate.role,
    age: 18,
    affinity: 62,
    rating: 0.99
  };
  const nextMates = contract.teammates.map((m) => (m.id === mate.id ? fillerMate : m));
  let nextWorld = syncWorldRosterMove(state.worldState, mate.name, contract.teamName, destTeam.name, mate.role, mate.rating);
  nextWorld = normalizeWorldRosterToFive(nextWorld, contract.teamName, state.year, state.month, getProtectedLoanNames(state), state.originFlag, mate.role);
  nextWorld = normalizeWorldRosterToFive(nextWorld, destTeam.name, state.year, state.month, new Set([mate.name.toLowerCase(), ...getProtectedLoanNames(state)]), state.originFlag, mate.role);

  const buyoutEstimate = prevMarket?.buyout ?? mateToValue(mate, market, state.year);
  const buyOptionPrice = withBuyOption ? Math.round(buyoutEstimate * 0.85) : undefined;
  const loan = {
    playerName: mate.name,
    fromTeam: contract.teamName,
    toTeam: destTeam.name,
    monthsLeft: months,
    originalRole: mate.role,
    originalRating: mate.rating,
    fillerName,
    originalFlag: mate.flag,
    originalAffinity: mate.affinity,
    ...(buyOptionPrice ? { buyOptionPrice } : {})
  };
  const summary = buyOptionPrice
    ? `PRÊT ${months}m (Option ${formatMoney(buyOptionPrice)}) : ${mate.name} prêté à ${destTeam.name}`
    : `PRÊT ${months}m : ${mate.name} prêté à ${destTeam.name} (xp accélérée, retour auto)`;
  const post: SocialPost = {
    id: `loan-out-${state.year}-${state.month}-${mate.name}`,
    author: "HLTV Confirmed",
    handle: "@HLTVorg",
    role: "journalist",
    verified: true,
    category: "mercato",
    text: `📤 ${summary}`,
    likes: 690,
    retweets: 112,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };

  return {
    ok: true,
    next: {
      ...state,
      worldState: nextWorld,
      proMarket: nextMarket,
      activeLoans: [loan, ...existingLoans],
      mercatoHistory: appendHistory(state, "ai_trade", summary),
      socialFeed: appendSocialPosts(state.socialFeed, [post]),
      contract: { ...contract, teammates: nextMates },
      ...(buyOptionPrice && !state.pendingMercatoDrama
        ? {
            pendingMercatoDrama: {
              kind: "loan_option" as const,
              title: `📤 Prêt avec option : ${mate.name}`,
              detail: `${mate.name} part en prêt à ${destTeam.name} (option ${formatMoney(buyOptionPrice)}). Le vestiaire réagit.`,
              targetName: mate.name
            }
          }
        : {})
    },
    msg: `📤 ${summary}`
  };
}

export function tickActiveLoans(state: PlayerState): { next: PlayerState; returnedNames: string[] } {
  const loans = state.activeLoans ?? [];
  if (loans.length === 0 && !state.pendingLoanBuyOption) return { next: state, returnedNames: [] };

  const market = { ...(state.proMarket ?? {}) };
  let nextWorld = state.worldState;
  const remaining: NonNullable<PlayerState["activeLoans"]> = [];
  const returnedNames: string[] = [];
  let nextMates = state.contract ? [...state.contract.teammates] : null;
  let nextFeed = state.socialFeed;
  let nextPendingBuyOpt = state.pendingLoanBuyOption ?? null;
  // Auto-return orphaned pending buy option if player left the selling club
  if (nextPendingBuyOpt && (!state.contract || state.contract.teamName !== nextPendingBuyOpt.fromTeam)) {
    const opt = nextPendingBuyOpt;
    const oKey = opt.playerName.toLowerCase();
    const oEntry = market[oKey];
    if (oEntry) market[oKey] = { ...oEntry, teamName: opt.fromTeam };
    if (nextWorld?.rosters?.[opt.fromTeam]) {
      const fIdx = opt.fillerName
        ? nextWorld.rosters[opt.fromTeam]!.findIndex((m) => m.name === opt.fillerName)
        : nextWorld.rosters[opt.fromTeam]!.findIndex((m) => m.name.startsWith("Academy "));
      if (fIdx >= 0) {
        nextWorld = {
          ...nextWorld,
          rosters: {
            ...nextWorld.rosters,
            [opt.fromTeam]: nextWorld.rosters[opt.fromTeam]!.filter((_, i) => i !== fIdx)
          }
        };
      }
    }
    nextWorld = syncWorldRosterMove(nextWorld, opt.playerName, opt.toTeam, opt.fromTeam, opt.originalRole, opt.originalRating);
    returnedNames.push(opt.playerName);
    nextPendingBuyOpt = null;
  }

  for (const l of loans) {
    const key = l.playerName.toLowerCase();
    const entry = market[key];
    const nextRating = entry
      ? clamp(Number((entry.rating + 0.008).toFixed(3)), entry.rating, entry.potential)
      : l.originalRating;
    if (entry) {
      market[key] = { ...entry, rating: nextRating, stars: ratingToStars(nextRating), formTrend: "rising" };
    }
    const left = l.monthsLeft - 1;
    if (left > 0) {
      remaining.push({ ...l, monthsLeft: left });
    } else if (l.buyOptionPrice && l.buyOptionPrice > 0 && !nextPendingBuyOpt) {
      nextPendingBuyOpt = {
        playerName: l.playerName,
        fromTeam: l.fromTeam,
        toTeam: l.toTeam,
        price: l.buyOptionPrice,
        fillerName: l.fillerName,
        originalRole: l.originalRole,
        originalRating: nextRating,
        originalFlag: l.originalFlag,
        originalAffinity: l.originalAffinity
      };
      nextFeed = appendSocialPosts(nextFeed, [{
        id: `loan-opt-${state.year}-${state.month}-${l.playerName}`,
        author: "HLTV Confirmed",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: "mercato",
        text: `💰 OPTION D'ACHAT : ${l.toTeam} veut lever l'option de ${formatMoney(l.buyOptionPrice)} pour ${l.playerName} !`,
        likes: 940,
        retweets: 210,
        date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
      }]);
    } else {
      returnedNames.push(l.playerName);
      if (entry) market[key] = { ...market[key]!, teamName: l.fromTeam };
      // Remove exact loan filler from worldState.rosters[fromTeam] so roster stays strictly 5/5
      if (nextWorld?.rosters?.[l.fromTeam] && l.fillerName) {
        nextWorld = {
          ...nextWorld,
          rosters: {
            ...nextWorld.rosters,
            [l.fromTeam]: nextWorld.rosters[l.fromTeam]!.filter((m) => m.name !== l.fillerName)
          }
        };
      }
      nextWorld = syncWorldRosterMove(nextWorld, l.playerName, l.toTeam, l.fromTeam, l.originalRole, nextRating);
      if (nextMates && state.contract?.teamName === l.fromTeam) {
        const fillIdx = l.fillerName
          ? nextMates.findIndex((m) => m.name === l.fillerName)
          : nextMates.findIndex((m) => m.name.startsWith("Academy "));
        const backMate: Teammate = {
          id: `loanret_${key}_${state.year}`,
          name: l.playerName,
          flag: l.originalFlag ?? state.originFlag,
          role: l.originalRole,
          age: entry?.age ?? 20,
          affinity: l.originalAffinity ?? 68,
          rating: nextRating
        };
        if (fillIdx >= 0) nextMates[fillIdx] = backMate;
        else if (nextMates.length < 4) nextMates.push(backMate);
      }
      nextFeed = appendSocialPosts(nextFeed, [{
        id: `loan-ret-${state.year}-${state.month}-${l.playerName}`,
        author: "HLTV Confirmed",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: "mercato",
        text: l.buyOptionPrice && l.buyOptionPrice > 0
          ? `🔙 RETOUR DE PRÊT : ${l.playerName} revient chez ${l.fromTeam} (${nextRating.toFixed(2)} R — option différée, décision déjà en attente) !`
          : `🔙 RETOUR DE PRÊT : ${l.playerName} revient chez ${l.fromTeam} (${nextRating.toFixed(2)} R) !`,
        likes: 760,
        retweets: 140,
        date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
      }]);
    }
  }

  return {
    next: {
      ...state,
      worldState: nextWorld,
      proMarket: market,
      activeLoans: remaining,
      pendingLoanBuyOption: nextPendingBuyOpt,
      socialFeed: nextFeed,
      contract: state.contract && nextMates ? { ...state.contract, teammates: nextMates } : state.contract
    },
    returnedNames
  };
}

type PendingLoanBuyOpt = NonNullable<PlayerState["pendingLoanBuyOption"]>;

function settleLoanBuyOptionSale(
  state: PlayerState,
  opt: PendingLoanBuyOpt,
  price: number,
  summary: string,
  postIdPrefix: string,
  sellOnPct: 10 | 15 | 25 = 15
): { ok: true; next: PlayerState; msg: string } {
  const key = opt.playerName.toLowerCase();
  const market = { ...buildProMarketProfile(state) };
  const entry = market[key];
  if (entry) market[key] = { ...entry, teamName: opt.toTeam };
  let nextWorld = state.worldState;
  const protectedNames = getProtectedLoanNames(state);
  while (nextWorld?.rosters?.[opt.toTeam] && nextWorld.rosters[opt.toTeam]!.length > 5) {
    const curRoster = [...nextWorld.rosters[opt.toTeam]!];
    const cut = curRoster
      .map((m, idx) => ({ m, idx }))
      .filter(({ m }) => m.name.toLowerCase() !== key && !protectedNames.has(m.name.toLowerCase()))
      .sort((a, b) => a.m.rating - b.m.rating)[0];
    if (!cut) break;
    nextWorld = {
      ...nextWorld,
      rosters: {
        ...nextWorld.rosters,
        [opt.toTeam]: curRoster.filter((_, i) => i !== cut.idx)
      }
    };
    const cutKey = cut.m.name.toLowerCase();
    if (market[cutKey]) {
      market[cutKey] = { ...market[cutKey]!, teamName: "Agent Libre", contractMonthsLeft: 0, buyout: 0 };
    }
  }
  const sellOn = settleSellOnClause(state, opt.playerName, price);
  const safeInPct: 10 | 15 | 25 = sellOnPct === 10 || sellOnPct === 25 ? sellOnPct : 15;
  const nextIncomingOnLoanSale = recordIncomingSellOnClause(state, opt.playerName, opt.toTeam, safeInPct);
  const prevBudgetLoanSale = ensureOrgBudget(state);
  const nextBudgetLoanSale = clamp(prevBudgetLoanSale + sellOn.netPrice, 0, 50_000_000);
  const actualCreditLoanSale = Math.max(0, nextBudgetLoanSale - prevBudgetLoanSale);
  const capSuffix = actualCreditLoanSale < sellOn.netPrice ? ` [crédité : +${formatMoney(actualCreditLoanSale)}, plafond 50M]` : "";
  const finalSummary = `${summary}${sellOn.note}${capSuffix}`;
  return {
    ok: true,
    next: {
      ...state,
      worldState: nextWorld,
      proMarket: market,
      sellOnClauses: sellOn.nextClauses,
      incomingSellOnClauses: nextIncomingOnLoanSale,
      orgBudget: nextBudgetLoanSale,
      netMercatoBalance: addMercatoBalance(state, actualCreditLoanSale),
      pendingLoanBuyOption: null,
      mercatoHistory: appendHistory(state, "sell", finalSummary, actualCreditLoanSale),
      socialFeed: appendSocialPosts(state.socialFeed, [{
        id: `${postIdPrefix}-${state.year}-${state.month}-${opt.playerName}`,
        author: "OverDrive",
        handle: "@ABOverDrive",
        role: "insider",
        verified: true,
        category: "mercato",
        text: `💰 ${finalSummary}`,
        likes: 1290,
        retweets: 280,
        date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
      }])
    },
    msg: `✅ ${finalSummary}`
  };
}

function returnLoanOptionPlayer(
  state: PlayerState,
  opt: PendingLoanBuyOpt,
  refSummary: string,
  postIdPrefix: string
): { ok: true; next: PlayerState; msg: string } {
  const key = opt.playerName.toLowerCase();
  const market = { ...buildProMarketProfile(state) };
  const entry = market[key];
  let nextWorld = state.worldState;
  if (nextWorld?.rosters?.[opt.fromTeam]) {
    const fIdx = opt.fillerName
      ? nextWorld.rosters[opt.fromTeam]!.findIndex((m) => m.name === opt.fillerName)
      : nextWorld.rosters[opt.fromTeam]!.findIndex((m) => m.name.startsWith("Academy "));
    if (fIdx >= 0) {
      nextWorld = {
        ...nextWorld,
        rosters: {
          ...nextWorld.rosters,
          [opt.fromTeam]: nextWorld.rosters[opt.fromTeam]!.filter((_, i) => i !== fIdx)
        }
      };
    }
  }
  nextWorld = syncWorldRosterMove(nextWorld, opt.playerName, opt.toTeam, opt.fromTeam, opt.originalRole, opt.originalRating);
  if (entry) market[key] = { ...entry, teamName: opt.fromTeam };

  let nextMates = state.contract ? [...state.contract.teammates] : null;
  if (nextMates && state.contract?.teamName === opt.fromTeam) {
    const fillIdx = opt.fillerName
      ? nextMates.findIndex((m) => m.name === opt.fillerName)
      : nextMates.findIndex((m) => m.name.startsWith("Academy "));
    const backMate: Teammate = {
      id: `loanoptret_${key}_${state.year}`,
      name: opt.playerName,
      flag: opt.originalFlag ?? state.originFlag,
      role: opt.originalRole,
      age: entry?.age ?? 20,
      affinity: opt.originalAffinity ?? 68,
      rating: opt.originalRating
    };
    if (fillIdx >= 0) nextMates[fillIdx] = backMate;
    else if (nextMates.length < 4) nextMates.push(backMate);
  }

  return {
    ok: true,
    next: {
      ...state,
      worldState: nextWorld,
      proMarket: market,
      pendingLoanBuyOption: null,
      mercatoHistory: appendHistory(state, "ai_trade", refSummary),
      socialFeed: appendSocialPosts(state.socialFeed, [{
        id: `${postIdPrefix}-${state.year}-${state.month}-${opt.playerName}`,
        author: "HLTV Confirmed",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: "mercato",
        text: `🔙 ${refSummary}`,
        likes: 640,
        retweets: 105,
        date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
      }]),
      contract: state.contract && nextMates ? { ...state.contract, teammates: nextMates } : state.contract
    },
    msg: `🔙 ${refSummary}`
  };
}

export function resolveLoanBuyOption(
  state: PlayerState,
  accept: boolean,
  sellOnPct?: 10 | 15 | 25
): { ok: boolean; next: PlayerState; msg: string } {
  const opt = state.pendingLoanBuyOption;
  if (!opt) return { ok: false, next: state, msg: "Aucune option d'achat en attente." };
  if (!state.captainRank || !state.contract || state.contract.teamName !== opt.fromTeam) {
    return {
      ok: false,
      next: state,
      msg: `Le rôle de Capitaine chez ${opt.fromTeam} est requis pour statuer sur l'option d'achat.`
    };
  }
  if (!Number.isFinite(opt.price) || opt.price <= 0) {
    return { ok: false, next: state, msg: "Montant d'option d'achat invalide." };
  }
  if (accept) {
    if (sellOnPct !== undefined && sellOnPct !== 10 && sellOnPct !== 15 && sellOnPct !== 25) {
      return { ok: false, next: state, msg: "Palier sell-on invalide (10, 15 ou 25%)." };
    }
    // Explicit 10/15/25 tier selection applies price trade-off (10%: 100%, 15%: 95%, 25%: 88%); omitted keeps legacy 100% + 15%
    const safePct: 10 | 15 | 25 = sellOnPct ?? 15;
    const priceMult = sellOnPct === undefined ? 1 : safePct === 25 ? 0.88 : safePct === 15 ? 0.95 : 1;
    const finalPrice = Math.max(1, Math.round(opt.price * priceMult));
    const clauseNote = sellOnPct !== undefined ? ` [sell-on ${safePct}%]` : "";
    const summary = `OPTION D'ACHAT LEVÉE : ${opt.playerName} vendu à ${opt.toTeam} (+${formatMoney(finalPrice)})${clauseNote}`;
    return settleLoanBuyOptionSale(state, opt, finalPrice, summary, "loan-sold", safePct);
  }
  const refSummary = `OPTION REFUSÉE : ${opt.playerName} revient de prêt chez ${opt.fromTeam}`;
  return returnLoanOptionPlayer(state, opt, refSummary, "loan-opt-ref");
}

export function counterLoanBuyOption(
  state: PlayerState,
  customRng?: () => number
): { ok: boolean; accepted?: boolean; next: PlayerState; msg: string } {
  const opt = state.pendingLoanBuyOption;
  if (!opt) return { ok: false, next: state, msg: "Aucune option d'achat en attente." };
  if (!state.captainRank || !state.contract || state.contract.teamName !== opt.fromTeam) {
    return {
      ok: false,
      next: state,
      msg: `Le rôle de Capitaine chez ${opt.fromTeam} est requis pour contre-offrir.`
    };
  }
  if (!Number.isFinite(opt.price) || opt.price <= 0) {
    return { ok: false, next: state, msg: "Montant d'option d'achat invalide." };
  }
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.year * 13 + state.month * 5);
  const counterPrice = Math.round(opt.price * 1.1);
  const market = buildProMarketProfile(state);
  const needsB = computeTeamMercatoNeeds(state, opt.toTeam, market);
  const canAfford = needsB.orgBudget >= counterPrice;
  const acceptProb = needsB.neededRoles.includes(opt.originalRole)
    ? 0.7
    : needsB.orgBudget >= counterPrice * 1.25
      ? 0.55
      : 0;
  const accepted = canAfford && acceptProb > 0 && rng() < acceptProb;
  const steppedState: PlayerState = { ...state, rngStep: (state.rngStep ?? 0) + 1 };
  if (accepted) {
    const summary = `CONTRE-OFFRE ACCEPTÉE (+10%) : ${opt.playerName} vendu à ${opt.toTeam} (+${formatMoney(counterPrice)})`;
    return { ...settleLoanBuyOptionSale(steppedState, opt, counterPrice, summary, "loan-cnt-ok"), accepted: true };
  }
  const refSummary = `CONTRE-OFFRE REFUSÉE (${formatMoney(counterPrice)}) : ${opt.playerName} revient chez ${opt.fromTeam}`;
  return { ...returnLoanOptionPlayer(steppedState, opt, refSummary, "loan-cnt-no"), accepted: false };
}

export function recallLoanEarly(
  state: PlayerState,
  playerName: string
): { ok: boolean; next: PlayerState; msg: string } {
  const contract = state.contract;
  if (!contract || !state.captainRank) {
    return { ok: false, next: state, msg: "Le rôle de Capitaine est requis pour rappeler un prêt." };
  }
  const lock = getMajorRosterLockStatus(state.year, state.month);
  if (lock.locked) {
    return { ok: false, next: state, msg: `Valve Roster Lock actif (${lock.upcomingMajorName ?? "pré-Major"}) : rappel bloqué.` };
  }
  const loans = state.activeLoans ?? [];
  const target = loans.find((l) => l.playerName.toLowerCase() === playerName.toLowerCase());
  if (!target) return { ok: false, next: state, msg: `${playerName} n'est pas en prêt actif.` };
  if (contract.teamName !== target.fromTeam) {
    return { ok: false, next: state, msg: `Seul ${target.fromTeam} peut rappeler ${target.playerName}.` };
  }
  const fee = getLoanRecallFee(state.year);
  const budget = ensureOrgBudget(state);
  if (budget < fee) {
    return { ok: false, next: state, msg: `Budget org insuffisant (${formatMoney(fee)} requis pour rupture de prêt).` };
  }

  const key = target.playerName.toLowerCase();
  const market = { ...(state.proMarket ?? {}) };
  const entry = market[key];
  const nextRating = entry?.rating ?? target.originalRating;
  if (entry) market[key] = { ...entry, teamName: target.fromTeam };

  let nextWorld = state.worldState;
  if (nextWorld?.rosters?.[target.fromTeam] && target.fillerName) {
    nextWorld = {
      ...nextWorld,
      rosters: {
        ...nextWorld.rosters,
        [target.fromTeam]: nextWorld.rosters[target.fromTeam]!.filter((m) => m.name !== target.fillerName)
      }
    };
  }
  nextWorld = syncWorldRosterMove(nextWorld, target.playerName, target.toTeam, target.fromTeam, target.originalRole, nextRating);

  let nextMates = [...contract.teammates];
  if (contract.teamName === target.fromTeam) {
    const fillIdx = target.fillerName
      ? nextMates.findIndex((m) => m.name === target.fillerName)
      : nextMates.findIndex((m) => m.name.startsWith("Academy "));
    const backMate: Teammate = {
      id: `loanrec_${key}_${state.year}`,
      name: target.playerName,
      flag: target.originalFlag ?? state.originFlag,
      role: target.originalRole,
      age: entry?.age ?? 20,
      affinity: target.originalAffinity ?? 65,
      rating: nextRating
    };
    if (fillIdx >= 0) nextMates[fillIdx] = backMate;
    else if (nextMates.length < 4) nextMates.push(backMate);
  }

  const remaining = loans.filter((l) => l.playerName.toLowerCase() !== key);
  const summary = `RAPPEL PRÊT : ${target.playerName} rapatrié de ${target.toTeam} (indemnité ${formatMoney(fee)})`;
  return {
    ok: true,
    next: {
      ...state,
      worldState: nextWorld,
      orgBudget: budget - fee,
      netMercatoBalance: addMercatoBalance(state, -fee),
      proMarket: market,
      activeLoans: remaining,
      mercatoHistory: appendHistory(state, "counter", summary, -fee),
      socialFeed: appendSocialPosts(state.socialFeed, [{
        id: `loan-rec-${state.year}-${state.month}-${target.playerName}`,
        author: "HLTV Confirmed",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: "mercato",
        text: `🔙 ${summary}`,
        likes: 610,
        retweets: 94,
        date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
      }]),
      contract: { ...contract, teammates: nextMates }
    },
    msg: `🔙 ${summary}`
  };
}

export function signFreeAgent(
  state: PlayerState,
  playerName: string,
  replaceTeammateId?: string
): { ok: boolean; next: PlayerState; msg: string } {
  const contract = state.contract;
  if (!contract || !state.captainRank) {
    return { ok: false, next: state, msg: "Le rôle de Capitaine est requis pour signer un Agent Libre." };
  }
  const lock = getMajorRosterLockStatus(state.year, state.month);
  if (lock.locked) {
    return { ok: false, next: state, msg: `Valve Roster Lock actif (${lock.upcomingMajorName ?? "pré-Major"}).` };
  }
  const market = buildProMarketProfile(state);
  const key = playerName.toLowerCase();
  const target = market[key];
  if (!target || target.teamName !== "Agent Libre" || target.buyout !== 0) {
    return { ok: false, next: state, msg: `${playerName} n'est pas disponible en Agent Libre ($0 buyout).` };
  }

  const budget = ensureOrgBudget(state);
  const signingBonus = Math.max(0, Math.round(target.salary * 1.5));
  if (budget < signingBonus) {
    return { ok: false, next: state, msg: `Budget org insuffisant pour la prime de signature (${formatMoney(signingBonus)}).` };
  }

  let departing: Teammate | undefined;
  if (contract.teammates.length >= 4) {
    departing = contract.teammates.find((m) => m.id === replaceTeammateId);
    if (!departing) {
      return { ok: false, next: state, msg: "Effectif 5/5 plein : choisis le coéquipier à libérer." };
    }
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
    ? `Agent Libre signé ($0 buyout) : ${target.name} remplace ${departing.name} (prime ${formatMoney(signingBonus)}, contrat 24m)`
    : `Agent Libre signé ($0 buyout) : ${target.name} rejoint ${contract.teamName} (prime ${formatMoney(signingBonus)}, contrat 24m)`;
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

export function executeBuyoutOr2TeamTrade(
  state: PlayerState,
  targetName: string,
  sellIds: string[],
  cashOffer: number,
  dealType: BuyoutDealType = "full",
  sellOnPct: 10 | 15 | 25 = 15,
  options?: { skipBiddingWar?: boolean; customRng?: () => number }
): { ok: boolean; next: PlayerState; refusedForNeed?: boolean; msg: string } {
  const contract = state.contract;
  if (!contract || !state.captainRank) {
    return { ok: false, next: state, msg: "Le rôle de Capitaine est requis pour piloter le mercato." };
  }
  const lock = getMajorRosterLockStatus(state.year, state.month);
  if (lock.locked) {
    return { ok: false, next: state, msg: `Valve Roster Lock actif (${lock.upcomingMajorName ?? "pré-Major"}).` };
  }

  const market = buildProMarketProfile(state);
  const target = market[targetName.toLowerCase()];
  if (!target || target.teamName === contract.teamName || target.teamName === "Agent Libre") {
    return { ok: false, next: state, msg: "Joueur cible introuvable dans une autre équipe (utilise la carte Agents Libres pour les $0 buyout)." };
  }
  if (getProtectedLoanNames(state).has(target.name.toLowerCase())) {
    return { ok: false, next: state, msg: `${target.name} est actuellement en prêt ou en option d'achat — utilise Rappel / Décision.` };
  }

  const budget = ensureOrgBudget(state);
  const cleanCash = Number.isFinite(cashOffer) ? Math.max(0, Math.round(cashOffer)) : 0;
  if (cleanCash > budget) {
    return { ok: false, next: state, msg: `Budget insuffisant (${formatMoney(budget)} dispo < ${formatMoney(cleanCash)}).` };
  }

  const departing = contract.teammates.filter((m) => sellIds.includes(m.id));
  if (departing.length > 2) return { ok: false, next: state, msg: "Max 2 joueurs inclus par package." };
  if (departing.length === 0 && contract.teammates.length >= 4) {
    return { ok: false, next: state, msg: "Effectif 5/5 plein : vends ou trade 1–2 joueurs pour faire de la place." };
  }
  if (departing.length === 0 && cleanCash > 0) {
    const curVal = computeTeamValuationSummary(state);
    const projectedCapPayroll = curVal.monthlyPayroll + target.salary;
    if (curVal.capStatus !== "under" || projectedCapPayroll > curVal.salaryCap) {
      return {
        ok: false,
        next: state,
        msg: `Salary Cap atteint (${formatMoney(projectedCapPayroll)} / ${formatMoney(curVal.salaryCap)} projeté). Trade/prête un joueur avant tout buyout sans départ.`
      };
    }
  }
  if (dealType === "full" && departing.length === 0 && cleanCash > 0) {
    const projectedPayroll =
      contract.salary +
      contract.teammates.reduce((s, m) => s + (market[m.name.toLowerCase()]?.salary ?? Math.round(3000 * computeEraSalaryMultiplier(state.year))), 0) +
      target.salary;
    const remainingBudget = budget - cleanCash;
    const projectedRatio = (projectedPayroll * 12) / Math.max(1, remainingBudget);
    const projectedRatioPct = Number.isFinite(projectedRatio) ? Math.min(200, Math.round(projectedRatio * 100)) : 200;
    if (!Number.isFinite(projectedRatio) || projectedRatio > 0.9) {
      return {
        ok: false,
        next: state,
        msg: `Fair-Play Financier : buyout sec bloqué (masse salariale projetée ${projectedRatioPct}% du budget restant > 90%). Vends/prête 1 joueur ou choisis un deal échelonné.`
      };
    }
  }

  const needsB = computeTeamMercatoNeeds(state, target.teamName, market);
  const tradeValue = departing.reduce((sum, m) => sum + mateToValue(m, market, state.year), 0);
  const totalOffer = tradeValue + cleanCash;
  const needMatched = departing.length === 0 || departing.some((m) => needsB.neededRoles.includes(m.role));

  const safeSellOnPct: 10 | 15 | 25 = sellOnPct === 10 || sellOnPct === 25 ? sellOnPct : 15;
  const sellerCap = getTeamCapSnapshot(state, target.teamName, market);
  const isCapCrunchSeller = sellerCap.capStatus === "crunch";
  const capCrunchMult = isCapCrunchSeller ? 0.85 : 1;
  const resaleFactor = safeSellOnPct === 10 ? 0.84 : safeSellOnPct === 25 ? 0.75 : 0.8;
  const resaleSalMult = safeSellOnPct === 10 ? 1.07 : safeSellOnPct === 25 ? 1.15 : 1.1;
  const requiredFactor = dealType === "installment" ? 0.85 : dealType === "resale_clause" ? resaleFactor : 0.92;
  const combinedFactor = Math.max(0.75, requiredFactor * capCrunchMult);
  const actualCrunchPct = isCapCrunchSeller ? Math.max(0, Math.round((1 - combinedFactor / requiredFactor) * 100)) : 0;
  const effectiveThreshold = Math.round(target.buyout * combinedFactor);
  const dealLabel =
    dealType === "installment"
      ? "Paiement échelonné (-15%)"
      : dealType === "resale_clause"
        ? `Clause revente ${safeSellOnPct}% (-${Math.round((1 - resaleFactor) * 100)}%, +${Math.round((resaleSalMult - 1) * 100)}% salaire)`
        : "Buyout sec";

  if (departing.length > 0 && !needMatched && totalOffer < target.buyout * 1.18 * capCrunchMult) {
    return {
      ok: false,
      next: state,
      refusedForNeed: true,
      msg: `${target.teamName} refuse : ils cherchent ${needsB.neededRoles.join("/")} — essaie un Trade à 3 Équipes !`
    };
  }
  if (totalOffer < effectiveThreshold) {
    return {
      ok: false,
      next: state,
      msg: `Offre trop basse (${formatMoney(totalOffer)} < seuil ${formatMoney(effectiveThreshold)} en ${dealLabel}${actualCrunchPct > 0 ? ` / rabais Cap Crunch -${actualCrunchPct}%` : ""}).`
    };
  }

  // LOT GU: AI rival bidding war during DEADLINE DAY on high-tier stars (>= 1.15 R)
  const ddStatus = getDeadlineDayStatus(state);
  if (ddStatus.active && target.rating >= 1.15 && !options?.skipBiddingWar && !state.pendingBiddingWar) {
    const warRng = options?.customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.day * 13 + target.name.length * 7);
    if (warRng() < 0.35) {
      const rivals = getEraTeams(state.year).filter((t) => t.tier <= 2 && t.name !== contract.teamName && t.name !== target.teamName);
      const rival = rivals[randIntWithRng(warRng, 0, Math.max(0, rivals.length - 1))];
      if (rival) {
        const boostPct = warRng() < 0.5 ? 8 : 15;
        // Subtract tradeValue so 2-team deals never double-bill departed teammates
        const boostedTotal = Math.round(Math.max(effectiveThreshold, totalOffer) * (1 + boostPct / 100));
        const matchCash = clamp(Math.max(cleanCash + 10_000, boostedTotal - tradeValue), 1, 50_000_000);
        const warMsg = `⚔️ ENCHÈRE DEADLINE DAY : ${rival.name} surenchérit (+${boostPct}%) pour ${target.name} ! Offre à matcher : ${formatMoney(matchCash)}.`;
        return {
          ok: true,
          next: {
            ...state,
            rngStep: (state.rngStep ?? 0) + 1,
            pendingBiddingWar: {
              rivalTeam: rival.name,
              targetName: target.name,
              baseCash: cleanCash,
              matchCash,
              dealType,
              sellOnPct: safeSellOnPct,
              sellIds: [...sellIds],
              boostPct
            },
            socialFeed: appendSocialPosts(state.socialFeed, [{
              id: `bwar-${state.year}-${state.month}-${target.name}`,
              author: "OverDrive",
              handle: "@ABOverDrive",
              role: "insider",
              verified: true,
              category: "mercato",
              text: warMsg,
              likes: 3420,
              retweets: 910,
              date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
            }])
          },
          msg: warMsg
        };
      }
    }
  }

  const incomingMate: Teammate = {
    id: `buy_${target.name.toLowerCase().replace(/[^a-z0-9]/g, "")}_${state.year}`,
    name: target.name,
    flag: state.originFlag,
    role: target.role,
    age: target.age,
    affinity: 62,
    rating: target.rating
  };

  let nextMates = [...contract.teammates.filter((m) => !sellIds.includes(m.id)), incomingMate];
  let fillerIdx = 0;
  while (nextMates.length < 4) {
    nextMates.push(makeFillerMate(state, departing[fillerIdx]?.role ?? "Support", fillerIdx));
    fillerIdx++;
  }

  const nextMarket: Record<string, ProMarketEntry> = { ...market };
  const salaryMult = dealType === "resale_clause" ? resaleSalMult : dealType === "installment" ? 1.05 : 1;
  nextMarket[target.name.toLowerCase()] = {
    ...target,
    teamName: contract.teamName,
    salary: Math.round(target.salary * salaryMult)
  };
  const sacrificedNames: string[] = [];
  for (const d of departing) {
    sacrificedNames.push(d.name);
    if (nextMarket[d.name.toLowerCase()]) {
      nextMarket[d.name.toLowerCase()] = { ...nextMarket[d.name.toLowerCase()]!, teamName: target.teamName };
    }
  }

  const nextNemesis = [...(state.nemesisNames ?? [])];
  for (const d of departing) {
    if ((d.rating >= 1.12 || d.affinity >= 70) && !nextNemesis.includes(d.name)) {
      nextNemesis.unshift(d.name);
    }
  }

  const mode: MercatoHistoryItem["mode"] = departing.length > 0 ? "2team" : "buyout";
  const yearsLeft = Math.max(1, Math.round(target.contractMonthsLeft / 12));
  const crunchTag = actualCrunchPct > 0 ? ` [rabais Cap Crunch -${actualCrunchPct}%]` : "";
  const summary =
    departing.length > 0
      ? `2-Team Trade (${dealLabel}${crunchTag}) : ${target.name} (${target.stars}★, contrat hérité ${yearsLeft}a / ${target.contractMonthsLeft}m) ↔ ${sacrificedNames.join(" + ")} + ${formatMoney(cleanCash)}`
      : `${dealLabel}${crunchTag} : ${target.name} (${target.stars}★, ${formatMoney(cleanCash)}, contrat hérité ${target.contractMonthsLeft}m)`;

  const post: SocialPost = {
    id: `mercato-2t-${state.year}-${state.month}-${target.name}-${state.fans}`,
    author: "OverDrive",
    handle: "@ABOverDrive",
    role: "insider",
    verified: true,
    category: "mercato",
    text: `🚨 SOURCES : ${contract.teamName} boucle ${summary} !`,
    likes: 2800,
    retweets: 740,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };

  let nextWorld = syncWorldRosterMove(state.worldState, target.name, target.teamName, contract.teamName, target.role, target.rating);
  for (const d of departing) {
    nextWorld = syncWorldRosterMove(nextWorld, d.name, contract.teamName, target.teamName, d.role, d.rating);
  }
  const prot2 = new Set([state.name.toLowerCase(), target.name.toLowerCase(), ...sacrificedNames.map((n) => n.toLowerCase()), ...getProtectedLoanNames(state)]);
  nextWorld = normalizeWorldRosterToFive(nextWorld, contract.teamName, state.year, state.month, prot2, state.originFlag, target.role);
  nextWorld = normalizeWorldRosterToFive(nextWorld, target.teamName, state.year, state.month, prot2, state.originFlag, target.role);
  const cashBack =
    dealType === "full"
      ? Math.min(Math.max(0, tradeValue - target.buyout), Math.round(needsB.orgBudget * 0.4))
      : 0;
  const upfrontCash = dealType === "installment" ? Math.round(cleanCash * 0.5) : cleanCash;
  const deferredDebt = dealType === "installment" ? cleanCash - upfrontCash : 0;
  const cashDelta = cashBack - upfrontCash;
  const fullSummary = cashBack > 0 ? `${summary} (cashback +${formatMoney(cashBack)})` : dealType === "installment" ? `${summary} (50% comptant: ${formatMoney(upfrontCash)}, solde ${formatMoney(deferredDebt)} échelonné)` : summary;
  const starDeparted = departing.find((d) => d.rating >= 1.12);
  const drama =
    !state.pendingMercatoDrama && starDeparted
      ? {
          kind: "star_exit" as const,
          title: `💔 Départ de ${starDeparted.name}`,
          detail: `Le vestiaire s'inquiète après le départ de ${starDeparted.name} (${starDeparted.rating.toFixed(2)} R). Quelle ligne défends-tu ?`,
          targetName: starDeparted.name
        }
      : !state.pendingMercatoDrama && cleanCash >= 250_000
        ? {
            kind: "big_buyout" as const,
            title: `💰 Buyout massif : ${target.name}`,
            detail: `Arrivée à ${formatMoney(cleanCash)} (${target.name}). Les coéquipiers craignent pour leurs places.`,
            targetName: target.name
          }
        : undefined;
  const nextSellOnClauses = { ...(state.sellOnClauses ?? {}) };
  for (const d of departing) {
    delete nextSellOnClauses[normClauseKey(d.name)];
  }
  if (dealType === "resale_clause") {
    const tKey = normClauseKey(target.name);
    if (tKey && tKey !== "__proto__" && tKey !== "constructor" && tKey !== "prototype") {
      nextSellOnClauses[tKey] = { club: target.teamName, pct: safeSellOnPct };
    }
  }
  const nextIncomingBuy = { ...(state.incomingSellOnClauses ?? {}) };
  delete nextIncomingBuy[normClauseKey(target.name)];
  const nextBiggestBuyout = cleanCash > 0 ? Math.max(safeNonNegFinite(state.biggestBuyoutPaid), cleanCash) : safeNonNegFinite(state.biggestBuyoutPaid);
  const nextDeadlineCount = clamp(
    ddStatus.active ? Math.round(safeNonNegFinite(state.deadlineDealsCount)) + 1 : Math.round(safeNonNegFinite(state.deadlineDealsCount)),
    0,
    500
  );
  return {
    ok: true,
    next: {
      ...state,
      worldState: nextWorld,
      sellOnClauses: nextSellOnClauses,
      incomingSellOnClauses: nextIncomingBuy,
      ...(nextBiggestBuyout > 0 ? { biggestBuyoutPaid: nextBiggestBuyout } : {}),
      ...(nextDeadlineCount > 0 ? { deadlineDealsCount: nextDeadlineCount } : {}),
      orgBudget: Math.max(0, budget - upfrontCash + cashBack),
      pendingInstallmentDebt: (state.pendingInstallmentDebt ?? 0) + deferredDebt,
      netMercatoBalance: addMercatoBalance(state, cashDelta),
      proMarket: nextMarket,
      nemesisNames: nextNemesis.slice(0, 12),
      mercatoHistory: appendHistory(state, mode, fullSummary, cashDelta),
      socialFeed: appendSocialPosts(state.socialFeed, [post]),
      contract: { ...contract, teammates: nextMates.slice(0, 4) },
      ...(drama ? { pendingMercatoDrama: drama } : {})
    },
    msg: `✅ ${fullSummary}`
  };
}

export function findCompatibleThirdTeam(
  state: PlayerState,
  targetName: string,
  sendIds: string[]
): { teamName: string; sendToB: ProMarketEntry } | null {
  const myTeam = state.contract?.teamName;
  const market = buildProMarketProfile(state);
  const target = market[targetName.toLowerCase()];
  if (!target || !myTeam) return null;

  const needsB = computeTeamMercatoNeeds(state, target.teamName, market);
  const mySending = (state.contract?.teammates ?? []).filter((m) => sendIds.includes(m.id));
  const myRoles = new Set(mySending.map((m) => m.role));

  const loanedNames = getProtectedLoanNames(state);
  for (const t of getEraTeams(state.year)) {
    if (t.name === myTeam || t.name === target.teamName) continue;
    const needsC = computeTeamMercatoNeeds(state, t.name, market);
    const wantsOurs = myRoles.size === 0 || [...myRoles].some((r) => needsC.neededRoles.includes(r));
    if (!wantsOurs) continue;
    const bridge = Object.values(market).find(
      (p) => p.teamName === t.name && needsB.neededRoles.includes(p.role) && p.name !== target.name && !loanedNames.has(p.name.toLowerCase())
    );
    if (bridge) return { teamName: t.name, sendToB: bridge };
  }
  return null;
}

export function execute3TeamTrade(
  state: PlayerState,
  targetName: string,
  thirdTeamName: string,
  sendIdsToThird: string[],
  cashOffer: number
): { ok: boolean; next: PlayerState; msg: string } {
  const contract = state.contract;
  if (!contract || !state.captainRank) {
    return { ok: false, next: state, msg: "Le rôle de Capitaine est requis pour négocier un Trade à 3 équipes." };
  }
  const lock = getMajorRosterLockStatus(state.year, state.month);
  if (lock.locked) {
    return { ok: false, next: state, msg: `Valve Roster Lock actif (${lock.upcomingMajorName ?? "pré-Major"}).` };
  }
  const market = buildProMarketProfile(state);
  const target = market[targetName.toLowerCase()];
  if (
    !target ||
    target.teamName === contract.teamName ||
    target.teamName === "Agent Libre" ||
    thirdTeamName === "Agent Libre" ||
    thirdTeamName === contract.teamName ||
    thirdTeamName === target.teamName
  ) {
    return { ok: false, next: state, msg: "Les 3 équipes doivent être distinctes et valides." };
  }
  if (getProtectedLoanNames(state).has(target.name.toLowerCase())) {
    return { ok: false, next: state, msg: `${target.name} est actuellement en prêt ou en option d'achat — impossible de l'inclure dans un trade.` };
  }
  const budget = ensureOrgBudget(state);
  const cleanCash = Number.isFinite(cashOffer) ? Math.max(0, Math.round(cashOffer)) : 0;
  if (cleanCash > budget) {
    return { ok: false, next: state, msg: `Budget insuffisant (${formatMoney(budget)} dispo).` };
  }

  const departing = contract.teammates.filter((m) => sendIdsToThird.includes(m.id));
  if (departing.length === 0 || departing.length > 2) {
    return { ok: false, next: state, msg: "Sélectionne 1 ou 2 joueurs à envoyer vers l'Équipe C." };
  }

  const needsB = computeTeamMercatoNeeds(state, target.teamName, market);
  const loanedNames3 = getProtectedLoanNames(state);
  const bridge = Object.values(market).find(
    (p) => p.teamName === thirdTeamName && needsB.neededRoles.includes(p.role) && p.name !== target.name && !loanedNames3.has(p.name.toLowerCase())
  ) ?? Object.values(market).find((p) => p.teamName === thirdTeamName && p.name !== target.name && !loanedNames3.has(p.name.toLowerCase()));
  if (!bridge) return { ok: false, next: state, msg: `${thirdTeamName} n'a aucun joueur compatible pour ${target.teamName}.` };

  const tradeValue = departing.reduce((sum, m) => sum + mateToValue(m, market, state.year), 0);
  if (tradeValue + cleanCash < target.buyout * 0.85) {
    return { ok: false, next: state, msg: `Package insuffisant pour boucler les 3 équipes (${formatMoney(tradeValue + cleanCash)} < ${formatMoney(Math.round(target.buyout * 0.85))}).` };
  }

  const incomingMate: Teammate = {
    id: `t3_${target.name.toLowerCase().replace(/[^a-z0-9]/g, "")}_${state.year}`,
    name: target.name,
    flag: state.originFlag,
    role: target.role,
    age: target.age,
    affinity: 64,
    rating: target.rating
  };
  let nextMates = [...contract.teammates.filter((m) => !sendIdsToThird.includes(m.id)), incomingMate];
  let idx = 0;
  while (nextMates.length < 4) {
    nextMates.push(makeFillerMate(state, departing[idx]?.role ?? "Support", idx));
    idx++;
  }

  const nextMarket: Record<string, ProMarketEntry> = { ...market };
  nextMarket[target.name.toLowerCase()] = { ...target, teamName: contract.teamName };
  nextMarket[bridge.name.toLowerCase()] = { ...bridge, teamName: target.teamName };
  for (const d of departing) {
    if (nextMarket[d.name.toLowerCase()]) {
      nextMarket[d.name.toLowerCase()] = { ...nextMarket[d.name.toLowerCase()]!, teamName: thirdTeamName };
    }
  }

  const nextNemesis = [...(state.nemesisNames ?? [])];
  for (const d of departing) {
    if ((d.rating >= 1.12 || d.affinity >= 70) && !nextNemesis.includes(d.name)) nextNemesis.unshift(d.name);
  }

  const summary = `BLOCKBUSTER 3-TEAM TRADE : ${contract.teamName} obtient ${target.name} (${target.contractMonthsLeft}m hérités) • ${target.teamName} récupère ${bridge.name} • ${thirdTeamName} reçoit ${departing.map((d) => d.name).join(" + ")} + ${formatMoney(cleanCash)}`;
  const post: SocialPost = {
    id: `mercato-3t-${state.year}-${state.month}-${target.name}-${state.fans}`,
    author: "HLTV Confirmed",
    handle: "@HLTVorg",
    role: "journalist",
    verified: true,
    category: "mercato",
    text: `💣 ${summary}`,
    likes: 5400,
    retweets: 1680,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };

  let nextWorld3 = syncWorldRosterMove(state.worldState, target.name, target.teamName, contract.teamName, target.role, target.rating);
  nextWorld3 = syncWorldRosterMove(nextWorld3, bridge.name, thirdTeamName, target.teamName, bridge.role, bridge.rating);
  for (const d of departing) {
    nextWorld3 = syncWorldRosterMove(nextWorld3, d.name, contract.teamName, thirdTeamName, d.role, d.rating);
  }
  const prot3 = new Set([state.name.toLowerCase(), target.name.toLowerCase(), bridge.name.toLowerCase(), ...departing.map((d) => d.name.toLowerCase()), ...getProtectedLoanNames(state)]);
  nextWorld3 = normalizeWorldRosterToFive(nextWorld3, contract.teamName, state.year, state.month, prot3, state.originFlag, target.role);
  nextWorld3 = normalizeWorldRosterToFive(nextWorld3, target.teamName, state.year, state.month, prot3, state.originFlag, bridge.role);
  nextWorld3 = normalizeWorldRosterToFive(nextWorld3, thirdTeamName, state.year, state.month, prot3, state.originFlag, departing[0]?.role ?? "Support");
  const nextSellOnClauses3 = { ...(state.sellOnClauses ?? {}) };
  for (const d of departing) {
    delete nextSellOnClauses3[normClauseKey(d.name)];
  }
  const bridgeSettled = settleIncomingSellOnBonus(state, bridge.name, Math.max(bridge.buyout, Math.round(bridge.salary * 12)));
  const nextIncoming3 = { ...bridgeSettled.nextIncoming };
  delete nextIncoming3[normClauseKey(target.name)];
  const nextBiggest3 = cleanCash > 0 ? Math.max(safeNonNegFinite(state.biggestBuyoutPaid), cleanCash) : safeNonNegFinite(state.biggestBuyoutPaid);
  const rawAfterSpend3 = Math.max(0, budget - cleanCash);
  const nextBudget3 = clamp(rawAfterSpend3 + bridgeSettled.bonus, 0, 50_000_000);
  const actualBridgeBonus3 = Math.max(0, nextBudget3 - rawAfterSpend3);
  const netDelta3 = actualBridgeBonus3 - cleanCash;
  const bridgeNote3 = actualBridgeBonus3 === bridgeSettled.bonus
    ? bridgeSettled.note
    : `${bridgeSettled.note} [crédité : +${formatMoney(actualBridgeBonus3)}, plafond 50M]`;
  const fullSummary3 = actualBridgeBonus3 > 0 ? `${summary} • ${bridgeNote3}` : summary;
  const nextDeadline3 = clamp(
    getDeadlineDayStatus(state).active
      ? Math.round(safeNonNegFinite(state.deadlineDealsCount)) + 1
      : Math.round(safeNonNegFinite(state.deadlineDealsCount)),
    0,
    500
  );
  const nextSellOnEarned3 = clamp(Math.round(safeNonNegFinite(state.sellOnEarnedTotal)) + actualBridgeBonus3, 0, 500_000_000);
  return {
    ok: true,
    next: {
      ...state,
      worldState: nextWorld3,
      sellOnClauses: nextSellOnClauses3,
      incomingSellOnClauses: nextIncoming3,
      ...(nextBiggest3 > 0 ? { biggestBuyoutPaid: nextBiggest3 } : {}),
      ...(nextDeadline3 > 0 ? { deadlineDealsCount: nextDeadline3 } : {}),
      ...(nextSellOnEarned3 > 0 ? { sellOnEarnedTotal: nextSellOnEarned3 } : {}),
      orgBudget: nextBudget3,
      netMercatoBalance: addMercatoBalance(state, netDelta3),
      proMarket: nextMarket,
      nemesisNames: nextNemesis.slice(0, 12),
      mercatoHistory: appendHistory(state, "3team", fullSummary3, netDelta3),
      socialFeed: appendSocialPosts(state.socialFeed, [post]),
      contract: { ...contract, teammates: nextMates.slice(0, 4) }
    },
    msg: `💣 ${fullSummary3}`
  };
}

export function evaluateSalaryCapCrunchMonthly(
  state: PlayerState,
  customRng?: () => number
): { next: PlayerState; log: string | null } {
  const contract = state.contract;
  if (!contract || contract.benched || state.pendingMercatoDrama) return { next: state, log: null };
  const val = computeTeamValuationSummary(state);
  if (val.capStatus !== "crunch") return { next: state, log: null };
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.year * 37 + state.month * 11);
  const agentShield = val.isPlayerOverpaid ? getAgentMercatoPerks(state.agentTier).tradeBlockShield : 0;
  if (rng() >= Math.max(0.15, 0.45 - agentShield)) return { next: state, log: null };

  const market = buildProMarketProfile(state);
  if (val.isPlayerOverpaid) {
    const msg = `⚠️ TRADE BLOCK : ${contract.teamName} estime ton salaire (${formatMoney(contract.salary)}/m) trop élevé au vu du Salary Cap (${val.capUsagePct}%) et des résultats.`;
    return {
      next: {
        ...state,
        onTradeBlock: true,
        pendingMercatoDrama: {
          kind: "trade_block",
          title: "⚠️ TRADE BLOCK — Direction sous pression",
          detail: msg
        },
        socialFeed: appendSocialPosts(state.socialFeed, [{
          id: `tb-${state.year}-${state.month}-${contract.teamName}`,
          author: "OverDrive",
          handle: "@ABOverDrive",
          role: "insider",
          verified: true,
          category: "mercato",
          text: msg,
          likes: 1850,
          retweets: 430,
          date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
        }])
      },
      log: msg
    };
  }

  // Case B: Player performs well -> Salary Dump of most expensive non-protected teammate
  const protectedNames = getProtectedLoanNames(state);
  const dumpable = contract.teammates
    .filter((m) => !m.name.startsWith("Academy ") && !m.id.startsWith("loanfill_") && !m.id.startsWith("acad_") && !protectedNames.has(m.name.toLowerCase()))
    .map((m) => ({ mate: m, sal: market[m.name.toLowerCase()]?.salary ?? Math.round(3000 * computeEraSalaryMultiplier(state.year)), buyout: market[m.name.toLowerCase()]?.buyout ?? mateToValue(m, market, state.year) }))
    .sort((a, b) => b.sal - a.sal)[0];
  if (!dumpable) return { next: state, log: null };

  const lowCostSal = Math.max(800, Math.round(val.salaryCap * 0.1));
  const cleanClub = contract.teamName.replace(/^Team\s+/i, "").replace(/[^A-Za-z0-9]/g, "");
  const tag = cleanClub.slice(0, 3).toUpperCase() || "CLB";
  const usedNames = new Set([
    ...contract.teammates.map((m) => m.name.toLowerCase()),
    ...Object.values(state.worldState?.rosters ?? {}).flatMap((r) => r.map((p) => p.name.toLowerCase()))
  ]);
  const usedIds = new Set(contract.teammates.map((m) => m.id));
  let seq = 1;
  let subName = `Academy ${tag}-SD-${state.month + 1}-${seq}`;
  while (usedNames.has(subName.toLowerCase())) {
    seq++;
    subName = `Academy ${tag}-SD-${state.month + 1}-${seq}`;
  }
  let subId = `sd_${state.year}_${state.month}_${seq}`;
  while (usedIds.has(subId)) {
    seq++;
    subId = `sd_${state.year}_${state.month}_${seq}`;
  }
  const subMate: Teammate = {
    id: subId,
    name: subName,
    flag: state.originFlag,
    role: dumpable.mate.role,
    age: 18,
    affinity: 58,
    rating: 1.01
  };
  const nextMates = contract.teammates.map((m) => (m.id === dumpable.mate.id ? subMate : m));
  const saleValue = Math.round(dumpable.buyout * 0.85);
  const nextMarket: Record<string, ProMarketEntry> = { ...market };
  if (nextMarket[dumpable.mate.name.toLowerCase()]) {
    nextMarket[dumpable.mate.name.toLowerCase()] = { ...nextMarket[dumpable.mate.name.toLowerCase()]!, teamName: "Agent Libre", buyout: 0, contractMonthsLeft: 0 };
  }
  nextMarket[subName.toLowerCase()] = {
    name: subName,
    teamName: contract.teamName,
    role: dumpable.mate.role,
    age: 18,
    rating: 1.01,
    potential: 1.15,
    peakAge: 23,
    declineAge: 28,
    formTrend: "rising",
    contractMonthsLeft: 18,
    salary: lowCostSal,
    buyout: Math.round(lowCostSal * 20),
    stars: 2
  };
  let nextWorld = syncWorldRosterMove(state.worldState, dumpable.mate.name, contract.teamName, "", dumpable.mate.role, dumpable.mate.rating);
  nextWorld = normalizeWorldRosterToFive(nextWorld, contract.teamName, state.year, state.month, getProtectedLoanNames(state), state.originFlag, dumpable.mate.role);
  const dumpSellOn = settleSellOnClause(state, dumpable.mate.name, saleValue);
  const prevBudgetDump = ensureOrgBudget(state);
  const nextBudgetDump = clamp(prevBudgetDump + dumpSellOn.netPrice, 0, 50_000_000);
  const actualCreditDump = Math.max(0, nextBudgetDump - prevBudgetDump);
  // Salary Dump releases to free agency (no purchasing club), so do NOT create a phantom incomingSellOnClauses receivable
  const msg = `💸 SALARY DUMP : ${contract.teamName} vend ${dumpable.mate.name} (+${formatMoney(actualCreditDump)})${dumpSellOn.note} pour repasser sous le Salary Cap (${subName} promu).`;
  return {
    next: {
      ...state,
      worldState: nextWorld,
      proMarket: nextMarket,
      sellOnClauses: dumpSellOn.nextClauses,
      orgBudget: nextBudgetDump,
      netMercatoBalance: addMercatoBalance(state, actualCreditDump),
      mercatoHistory: appendHistory(state, "sell", msg, actualCreditDump),
      socialFeed: appendSocialPosts(state.socialFeed, [{
        id: `sd-${state.year}-${state.month}-${dumpable.mate.name}`,
        author: "HLTV Confirmed",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: "mercato",
        text: msg,
        likes: 1520,
        retweets: 340,
        date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
      }]),
      contract: { ...contract, teammates: nextMates },
      pendingMercatoDrama: {
        kind: "salary_dump",
        title: `💸 Salary Dump : départ de ${dumpable.mate.name}`,
        detail: msg,
        targetName: dumpable.mate.name
      }
    },
    log: msg
  };
}

export function resolveMercatoDrama(
  state: PlayerState,
  choice: "reassure" | "trophies" | "defend" | "paycut" | "force_trade"
): { ok: boolean; next: PlayerState; msg: string } {
  const drama = state.pendingMercatoDrama;
  const contract = state.contract;
  if (!drama || !contract) return { ok: false, next: state, msg: "Aucun événement de vestiaire en attente." };

  if (choice === "paycut") {
    if (drama.kind !== "trade_block") return { ok: false, next: state, msg: "Baisse de salaire disponible uniquement sur Trade Block." };
    const newSal = Math.max(500, Math.round(contract.salary * 0.8));
    const msg = `🤝 Baisse de salaire acceptée (${formatMoney(contract.salary)} → ${formatMoney(newSal)}/m) — retiré du Trade Block !`;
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
    if (drama.kind !== "trade_block") return { ok: false, next: state, msg: "Trade forcé disponible uniquement sur Trade Block." };
    const eraOthers = getEraTeams(state.year).filter((t) => t.name !== contract.teamName);
    const dest =
      eraOthers.find((t) => t.tier > contract.tier) ??
      eraOthers.find((t) => t.tier === contract.tier && t.rank > 5) ??
      eraOthers[0];
    if (!dest) {
      return {
        ok: true,
        next: {
          ...state,
          onTradeBlock: false,
          pendingMercatoDrama: null,
          contract: { ...contract, benched: true }
        },
        msg: "⚠️ Aucun club disponible — mis sur le banc en attendant une offre."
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
    const msg = `🚨 TRADE FORCÉ : ${contract.teamName} t'envoie chez ${dest.name} (${dest.tier === 1 ? "T1" : dest.tier === 2 ? "T2" : "T3"}).`;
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

  if (drama.kind === "trade_block") {
    return { ok: false, next: state, msg: "Choisis une baisse de salaire (-20%) ou un trade forcé." };
  }

  if (choice === "reassure") {
    return {
      ok: true,
      next: {
        ...state,
        pendingMercatoDrama: null,
        attitudeScore: clamp((state.attitudeScore ?? 78) + 3, 0, 100),
        contract: {
          ...contract,
          trust: clamp(contract.trust + 4, 0, 100),
          teammates: contract.teammates.map((m) => ({ ...m, affinity: clamp(m.affinity + 5, 0, 100) }))
        }
      },
      msg: "🤝 Vestiaire rassuré (+5 affinité équipe, +4 Trust)."
    };
  }
  if (choice === "trophies") {
    return {
      ok: true,
      next: {
        ...state,
        pendingMercatoDrama: null,
        stats: { ...state.stats, mental: clamp(state.stats.mental + 1, 0, 100) },
        contract: {
          ...contract,
          trust: clamp(contract.trust + 6, 0, 100),
          teammates: contract.teammates.map((m) => ({ ...m, affinity: clamp(m.affinity - 3, 0, 100) }))
        }
      },
      msg: "🏆 Message ferme centré sur les titres (+6 Trust, +1 Mental, -3 affinité)."
    };
  }
  return {
    ok: true,
    next: {
      ...state,
      pendingMercatoDrama: null,
      fans: state.fans + 800,
      stats: { ...state.stats, rep: clamp(state.stats.rep + 2, 0, 100) },
      contract: { ...contract, trust: clamp(contract.trust - 2, 0, 100) }
    },
    msg: "🎙️ Défense assumée en interview (+800 Fans, +2 Rép, -2 Trust)."
  };
}

export function tickAutonomousAiMercato(
  state: PlayerState,
  customRng?: () => number
): { next: PlayerState; news: string[] } {
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.year * 29 + state.month * 7);
  // 0. LOT EP: Progress active 6-month loans & auto-return completed ones
  const loanTick = tickActiveLoans(state);
  let working: PlayerState = { ...tickProPlayerDevelopment(loanTick.next, rng), rngStep: (state.rngStep ?? 0) + 1 };
  const news: string[] = loanTick.returnedNames.map((n) => `RETOUR PRÊT : ${n}`);
  // 0a. LOT FX/GA: Historical esport inflation pulse (persistent eraInflationShownYears flag)
  const inflationNews = getEraInflationNewsForDate(working.year, working.month);
  const shownYears = working.eraInflationShownYears ?? [];
  if (inflationNews && !shownYears.includes(working.year)) {
    news.push(inflationNews);
    working = {
      ...working,
      eraInflationShownYears: [...shownYears, working.year].slice(-20),
      socialFeed: appendSocialPosts(working.socialFeed, [{
        id: `era-inf-${working.year}`,
        author: "HLTV Business",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: "mercato",
        text: inflationNews,
        likes: 2450,
        retweets: 590,
        date: `${working.day}/${String(working.month + 1).padStart(2, "0")}/${working.year}`
      }])
    };
  }
  // 0b. LOT FG/FK: Deduct monthly installment debt + notify news & socialFeed
  if ((working.pendingInstallmentDebt ?? 0) > 0 && working.contract) {
    const debt = working.pendingInstallmentDebt!;
    const curBudget = ensureOrgBudget(working);
    const installmentDue = Math.min(debt, Math.max(10_000, Math.round(debt / 6)));
    const paid = Math.min(curBudget, installmentDue);
    if (paid > 0) {
      const rem = Math.max(0, debt - paid);
      const debtMsg = `💳 Mensualité échelonnée prélevée : -${formatMoney(paid)} (reste ${formatMoney(rem)})`;
      news.push(debtMsg);
      working = {
        ...working,
        orgBudget: curBudget - paid,
        pendingInstallmentDebt: rem,
        netMercatoBalance: addMercatoBalance(working, -paid),
        socialFeed: appendSocialPosts(working.socialFeed, [{
          id: `inst-${working.year}-${working.month}-${rem}`,
          author: "Club Finance",
          handle: "@HLTVorg",
          role: "journalist",
          verified: true,
          category: "mercato",
          text: debtMsg,
          likes: 120,
          retweets: 18,
          date: `${working.day}/${String(working.month + 1).padStart(2, "0")}/${working.year}`
        }])
      };
    }
  }
  // 0c. LOT FL: Evaluate Salary Cap Crunch (Trade Block / Salary Dump)
  const capTick = evaluateSalaryCapCrunchMonthly(working, rng);
  working = capTick.next;
  if (capTick.log) news.push(capTick.log);
  const market = working.proMarket ?? buildProMarketProfile(working);
  const teams = getEraTeams(working.year).filter((t) => t.name !== working.contract?.teamName);

  // 1. Autonomous AI <-> AI swap (doubled activity during pre-Major Deadline Day!)
  const loanedNames = getProtectedLoanNames(working);
  const isDeadline = getDeadlineDayStatus(working).active;
  const swapCount = isDeadline ? 2 : 1;
  for (let sIdx = 0; sIdx < swapCount; sIdx++) {
    if (teams.length >= 3 && rng() < (isDeadline ? 0.92 : 0.68)) {
      const curMarket = working.proMarket ?? market;
      const tA = teams[randIntWithRng(rng, 0, teams.length - 1)]!;
      const tB = teams.filter((t) => t.name !== tA.name)[randIntWithRng(rng, 0, teams.length - 2)]!;
      const pA = Object.values(curMarket).find((p) => p.teamName === tA.name && !loanedNames.has(p.name.toLowerCase()));
      const pB = Object.values(curMarket).find((p) => p.teamName === tB.name && p.role !== pA?.role && !loanedNames.has(p.name.toLowerCase()));
      if (pA && pB) {
        const nextMarket = { ...curMarket };
        nextMarket[pA.name.toLowerCase()] = { ...pA, teamName: tB.name };
        nextMarket[pB.name.toLowerCase()] = { ...pB, teamName: tA.name };
        let wSync = syncWorldRosterMove(working.worldState, pA.name, tA.name, tB.name, pA.role, pA.rating);
        wSync = syncWorldRosterMove(wSync, pB.name, tB.name, tA.name, pB.role, pB.rating);
        const summary = `${isDeadline ? "DEADLINE " : ""}AI TRADE : ${tA.name} (${pB.name}) ↔ ${tB.name} (${pA.name})`;
        news.push(summary);
        const post: SocialPost = {
          id: `ai-merc-${working.year}-${working.month}-${sIdx}-${pA.name}`,
          author: "HLTV Confirmed",
          handle: "@HLTVorg",
          role: "journalist",
          verified: true,
          category: "mercato",
          text: `🔄 ${summary}`,
          likes: isDeadline ? 2100 : 1120,
          retweets: isDeadline ? 480 : 230,
          date: `${working.day}/${String(working.month + 1).padStart(2, "0")}/${working.year}`
        };
        working = {
          ...working,
          worldState: wSync,
          proMarket: nextMarket,
          mercatoHistory: appendHistory(working, "ai_trade", summary),
          socialFeed: appendSocialPosts(working.socialFeed, [post])
        };
        if (working.contract) {
          for (const moved of [pA, pB]) {
            const resaleBase = Math.max(moved.buyout, Math.round(moved.salary * 12));
            const settled = settleIncomingSellOnBonus(working, moved.name, resaleBase);
            if (settled.bonus > 0) {
              const prevOrgAi = ensureOrgBudget(working);
              const nextOrgAi = clamp(prevOrgAi + settled.bonus, 0, 50_000_000);
              const actualBonusAi = Math.max(0, nextOrgAi - prevOrgAi);
              if (actualBonusAi <= 0) {
                // Consume clause quietly when org treasury is already capped at 50M (avoid spurious +0 $ post)
                working = { ...working, incomingSellOnClauses: settled.nextIncoming };
              } else {
                const noteAi = actualBonusAi === settled.bonus ? settled.note : `💰 Clause sell-on encaissée sur ${moved.name} (+${formatMoney(actualBonusAi)}) !`;
                news.push(noteAi);
                working = {
                  ...working,
                  incomingSellOnClauses: settled.nextIncoming,
                  orgBudget: nextOrgAi,
                  sellOnEarnedTotal: clamp(Math.round(safeNonNegFinite(working.sellOnEarnedTotal) + actualBonusAi), 0, 500_000_000),
                  netMercatoBalance: addMercatoBalance(working, actualBonusAi),
                  mercatoHistory: appendHistory(working, "sell", noteAi, actualBonusAi),
                  socialFeed: appendSocialPosts(working.socialFeed, [{
                    id: `in-so-${working.year}-${working.month}-${moved.name}`,
                    author: "Club Finance",
                    handle: "@HLTVorg",
                    role: "journalist",
                    verified: true,
                    category: "mercato",
                    text: noteAi,
                    likes: 640,
                    retweets: 112,
                    date: `${working.day}/${String(working.month + 1).padStart(2, "0")}/${working.year}`
                  }])
                };
              }
            }
          }
        }
      }
    }
  }

  // 1b. LOT EF: Watchlist alerts for scouted players (expiring < 6m or moved team)
  const watched = new Set((working.scoutedPlayerNames ?? []).map((n) => n.toLowerCase()));
  if (watched.size > 0) {
    const curMarket = working.proMarket ?? market;
    for (const wName of watched) {
      const p = curMarket[wName];
      if (!p) continue;
      if (p.teamName !== working.contract?.teamName && p.contractMonthsLeft <= 6) {
        const alertText = `👀 WATCHLIST : ${p.name} (${p.teamName}) arrive en fin de contrat (${p.contractMonthsLeft}m restants) — buyout abaissé à ${formatMoney(p.buyout)} !`;
        news.push(alertText);
        working = {
          ...working,
          socialFeed: appendSocialPosts(working.socialFeed, [{
            id: `wl-${working.year}-${working.month}-${p.name}`,
            author: "Scout Alert",
            handle: "@CS2Scouting",
            role: "insider",
            verified: true,
            category: "mercato",
            text: alertText,
            likes: 340,
            retweets: 55,
            date: `${working.day}/${String(working.month + 1).padStart(2, "0")}/${working.year}`
          }])
        };
        break;
      }
    }
  }

  // 2. Proactive AI -> Player 2-team or 3-team proposal (Captain only, boosted by Agent tier)
  const proposalChance = 0.35 + getAgentMercatoPerks(working.agentTier).proposalBoost;
  if (working.contract && working.captainRank && !working.pendingMercatoProposal && working.contract.teammates.length >= 2 && rng() < proposalChance) {
    const targetTeam = teams[randIntWithRng(rng, 0, Math.max(0, teams.length - 1))];
    const thirdTeam = teams.filter((t) => t.name !== targetTeam?.name)[0];
    const targetPlayer = targetTeam
      ? Object.values(working.proMarket ?? market).find((p) => p.teamName === targetTeam.name)
      : undefined;
    const askMate = working.contract.teammates[randIntWithRng(rng, 0, working.contract.teammates.length - 1)];
    if (targetTeam && targetPlayer && askMate) {
      const is3Team = Boolean(thirdTeam && rng() < 0.5);
      working = {
        ...working,
        pendingMercatoProposal: {
          id: `prop_${working.year}_${working.month}_${targetPlayer.name}`,
          mode: is3Team ? "3team" : "2team",
          initiatorTeam: targetTeam.name,
          thirdTeam: is3Team ? thirdTeam!.name : undefined,
          giveToPlayerName: targetPlayer.name,
          giveToPlayerTeam: targetPlayer.teamName,
          giveToPlayerRole: targetPlayer.role,
          giveToPlayerStars: targetPlayer.stars,
          giveToPlayerMonthsLeft: targetPlayer.contractMonthsLeft,
          giveToPlayerSalary: targetPlayer.salary,
          askFromPlayerIds: [askMate.id],
          askFromPlayerNames: [askMate.name],
          cashDelta: is3Team ? 120_000 : 0,
          summary: is3Team
            ? `3-Team Deal : ${targetTeam.name} & ${thirdTeam!.name} proposent ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) contre ${askMate.name}`
            : `2-Team Deal : ${targetTeam.name} propose ${targetPlayer.name} (${targetPlayer.stars}★, ${targetPlayer.contractMonthsLeft}m) contre ${askMate.name}`,
          reason: `Besoins IA détectés (${targetPlayer.role})`,
          createdMonthKey: `${working.year}-${String(working.month + 1).padStart(2, "0")}`
        }
      };
    }
  }

  return { next: working, news };
}

export function resolvePendingMercatoProposal(
  state: PlayerState,
  decision: "accept" | "counter" | "decline"
): { ok: boolean; next: PlayerState; msg: string } {
  const prop = state.pendingMercatoProposal;
  if (!prop) return { ok: false, next: state, msg: "Aucune proposition mercato en attente." };
  if (decision === "decline") {
    return {
      ok: true,
      next: { ...state, pendingMercatoProposal: null },
      msg: `Proposition de ${prop.initiatorTeam} refusée.`
    };
  }
  if (decision === "counter") {
    if (!state.captainRank) {
      return { ok: false, next: state, msg: "Le rôle de Capitaine est requis pour contre-offrir." };
    }
    const lock = getMajorRosterLockStatus(state.year, state.month);
    if (lock.locked) {
      return { ok: false, next: state, msg: `Contre-offre bloquée : Valve Roster Lock actif (${lock.upcomingMajorName ?? "pré-Major"}).` };
    }
    const tradeRes =
      prop.mode === "3team" && prop.thirdTeam
        ? execute3TeamTrade(state, prop.giveToPlayerName, prop.thirdTeam, prop.askFromPlayerIds, 0)
        : executeBuyoutOr2TeamTrade(state, prop.giveToPlayerName, prop.askFromPlayerIds, 0);
    if (!tradeRes.ok) {
      return { ok: false, next: state, msg: `Contre-offre impossible : ${tradeRes.msg}` };
    }
    const bonusCash = clamp(Math.round(Math.max(0, prop.cashDelta) + 80_000), 0, 250_000);
    return {
      ok: true,
      next: {
        ...tradeRes.next,
        pendingMercatoProposal: null,
        orgBudget: ensureOrgBudget(tradeRes.next) + bonusCash,
        netMercatoBalance: addMercatoBalance(tradeRes.next, bonusCash),
        mercatoHistory: appendHistory(tradeRes.next, "counter", `Contre-offre bouclée : ${prop.giveToPlayerName} + ${formatMoney(bonusCash)} bonus cash`, bonusCash)
      },
      msg: `💰 Contre-offre acceptée par ${prop.initiatorTeam} (${prop.giveToPlayerName} rejoint l'équipe + ${formatMoney(bonusCash)}) !`
    };
  }
  const baseRes =
    prop.mode === "3team" && prop.thirdTeam
      ? execute3TeamTrade(state, prop.giveToPlayerName, prop.thirdTeam, prop.askFromPlayerIds, 0)
      : executeBuyoutOr2TeamTrade(state, prop.giveToPlayerName, prop.askFromPlayerIds, 0);
  if (!baseRes.ok) {
    return { ok: false, next: { ...state, pendingMercatoProposal: null }, msg: baseRes.msg };
  }
  return {
    ok: true,
    next: { ...baseRes.next, pendingMercatoProposal: null },
    msg: baseRes.msg
  };
}

// ── LOT DV — Duo Career Pact ─────────────────────────────────────────────────
export function activateDuoCareerPact(state: PlayerState): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.duoPartnerId) return { ok: false, next: state, msg: "Choisis d'abord un Duo dans RelationsTab." };
  const aff = state.affinities?.[state.duoPartnerId] ?? 0;
  if (aff < 70) return { ok: false, next: state, msg: `70+ affinité requise avec ton Duo (actuel : ${aff}).` };
  if (state.duoPactActive) return { ok: false, next: state, msg: "Pacte de Carrière déjà actif !" };
  return {
    ok: true,
    next: { ...state, duoPactActive: true },
    msg: "🤝 Pacte de Carrière Duo activé (+3% synergie MatchRoom & transfert groupé) !"
  };
}

export function requestDuoPackTransfer(state: PlayerState, targetTeamName: string): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.duoPactActive) return { ok: false, next: state, msg: "Active d'abord le Pacte de Carrière Duo." };
  const lock = getMajorRosterLockStatus(state.year, state.month);
  if (lock.locked) return { ok: false, next: state, msg: `Transfert groupé bloqué : Roster Lock actif.` };
  const team = getEraTeams(state.year).find((t) => t.name === targetTeamName && t.tier <= 2);
  if (!team) return { ok: false, next: state, msg: "Équipe T1/T2 introuvable pour cette ère." };
  return {
    ok: true,
    next: {
      ...state,
      stats: { ...state.stats, rep: clamp(state.stats.rep + 2, 0, 100) },
      socialFeed: appendSocialPosts(state.socialFeed, [{
        id: `duo-pack-${state.year}-${state.month}-${targetTeamName}`,
        author: "OverDrive",
        handle: "@ABOverDrive",
        role: "insider",
        verified: true,
        category: "mercato",
        text: `🤝 RUMOR : ${state.name} demande un transfert groupé avec son Duo vers ${targetTeamName} !`,
        likes: 1450,
        retweets: 310,
        date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
      }])
    },
    msg: `🤝 Demande de transfert groupé envoyée à ${targetTeamName} !`
  };
}

// ── LOT DW — Markdown Career Export (.md) ────────────────────────────────────
export function buildCareerMarkdownReport(state: PlayerState): string {
  const timeline = buildCareerTimelineEntries(state);
  const team = state.contract?.teamName ?? state.ownTeam?.name ?? "Agent Libre";
  const lines: string[] = [
    `# CS2 Life Sim — Bilan de Carrière : ${state.name} (${state.year})`,
    "",
    `- **Équipe :** ${team}${state.captainRank ? " 🎖️ [Capitaine]" : ""}`,
    `- **Rôle :** ${state.role} | **Elo :** ${state.elo} | **Rating :** ${getCareerRating(state).toFixed(2)}`,
    `- **Palmarès :** ${state.majorsWon} Major(s) · ${state.mvps} MVP(s) · ${state.sTierWins} S-Tier`,
    `- **Attitude :** ${state.attitudeScore ?? 78}% · **Pins :** ${state.genuinePins?.length ?? 0} · **Autographes :** ${state.playerAutographs?.length ?? 0}`,
    `- **Némésis :** ${(state.nemesisNames ?? []).join(", ") || "Aucun"}`,
    `- **Objectifs Capitaine :** ${Math.min(500, Math.floor(safeNonNegFinite(state.captainGoalsCompleted)))}${Math.floor(safeNonNegFinite(state.captainGoalsCompleted)) >= 3 ? " 🎖️ [Leader Exemplaire]" : ""}`,
    "",
    "## Frise Chronologique",
    ...timeline.map((r) => `- **${r.year}** — ${r.team} (${r.role}, ${r.rating.toFixed(2)} R)${r.titles.length ? ` · Titres: ${r.titles.join(", ")}` : ""}${r.milestones.length ? ` · ${r.milestones.join(" · ")}` : ""}`),
    "",
    "## Top Highlights",
    ...((state.careerHighlights ?? []).length > 0
      ? (state.careerHighlights ?? []).slice(0, 5).map((h) => `- ${h.label} (${h.rating.toFixed(2)} R)`)
      : ["- Aucun"]),
    "",
    "## Historique Mercato",
    ...((state.mercatoHistory ?? []).length > 0
      ? (state.mercatoHistory ?? []).slice(0, 8).map((m) => `- [${m.year}] ${m.summary}`)
      : ["- Aucun"])
  ];
  return lines.join("\n");
}

// ── LOT GN — Formula-Safe Mercato CSV Export ─────────────────────────────────
function csvSafeCell(raw: string | number): string {
  const normalized = String(raw ?? "").replace(/\r\n|\r|\n/g, " ");
  const neutralized = /^[=+\-@\t]|^\s+[=+\-@\t]/.test(normalized) ? `'${normalized}` : normalized;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function resolveBiddingWar(
  state: PlayerState,
  decision: "match" | "overpay" | "walk_away"
): { ok: boolean; next: PlayerState; msg: string } {
  const war = state.pendingBiddingWar;
  if (!war) return { ok: false, next: state, msg: "Aucune enchère en cours." };
  if (decision === "walk_away") {
    return {
      ok: true,
      next: { ...state, pendingBiddingWar: null },
      msg: `🤝 Tu laisses ${war.rivalTeam} filer avec ${war.targetName} (budget préservé).`
    };
  }
  const offerCash = clamp(decision === "overpay" ? Math.round(war.matchCash * 1.12) : war.matchCash, 1, 50_000_000);
  const res = executeBuyoutOr2TeamTrade(
    { ...state, pendingBiddingWar: null },
    war.targetName,
    war.sellIds,
    offerCash,
    war.dealType,
    war.sellOnPct,
    { skipBiddingWar: true }
  );
  if (!res.ok) return res;
  if (decision === "overpay" && res.next.contract) {
    return {
      ok: true,
      next: { ...res.next, contract: { ...res.next.contract, trust: clamp(res.next.contract.trust - 5, 0, 100) } },
      msg: `🔥 Surenchère gagnée face à ${war.rivalTeam} (${formatMoney(offerCash)}, -5 Trust vestiaire) ! ${res.msg}`
    };
  }
  return { ok: true, next: res.next, msg: `⚔️ Enchère matchée face à ${war.rivalTeam} ! ${res.msg}` };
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

export interface ParsedCareerComparison {
  name: string;
  team: string;
  role: string;
  year: number;
  elo: number;
  rating: number;
  majorsWon: number;
  careerPeakSalary: number;
  biggestBuyoutPaid: number;
  netMercatoBalance: number;
  captainGoalsCompleted: number;
}

const MAX_CAREER_JSON_BYTES = 65_536;

function cleanPlainString(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F-\u009F\u00AD\u034F\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u2800\u3164\uFEFF\uFFA0]/g, "")
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function clampFiniteInt(raw: unknown, fallback: number, min: number, max: number): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
  const v = Math.max(min, Math.min(max, Math.floor(raw)));
  return v === 0 ? 0 : v;
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

export function parseCareerJsonExport(
  rawText: string
): { ok: true; data: ParsedCareerComparison } | { ok: false; error: string } {
  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return { ok: false, error: "empty" };
  }
  if (rawText.length > MAX_CAREER_JSON_BYTES || new TextEncoder().encode(rawText).length > MAX_CAREER_JSON_BYTES) {
    return { ok: false, error: "too_large" };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "invalid_json" };
  }
  const hasOwn = (obj: Record<string, unknown>, key: string) => Object.prototype.hasOwnProperty.call(obj, key);
  if (!isPlainRecord(parsed) || !hasOwn(parsed, "schema") || parsed.schema !== "cs2-life-sim-career-export-v1") {
    return { ok: false, error: "invalid_schema" };
  }
  const identity = hasOwn(parsed, "identity") && isPlainRecord(parsed.identity) ? parsed.identity : null;
  const career = hasOwn(parsed, "career") && isPlainRecord(parsed.career) ? parsed.career : null;
  const economy = hasOwn(parsed, "economy") && isPlainRecord(parsed.economy) ? parsed.economy : null;
  if (!identity || !career || !economy || !hasOwn(identity, "name") || !hasOwn(career, "elo") || !hasOwn(economy, "netMercatoBalance")) {
    return { ok: false, error: "missing_sections" };
  }
  if (
    typeof identity.name !== "string" ||
    cleanPlainString(identity.name, "", 24).length === 0 ||
    typeof career.elo !== "number" ||
    !Number.isFinite(career.elo) ||
    typeof economy.netMercatoBalance !== "number" ||
    !Number.isFinite(economy.netMercatoBalance)
  ) {
    return { ok: false, error: "invalid_types" };
  }
  const rawRating = hasOwn(career, "rating") ? career.rating : 0;
  const rating = typeof rawRating === "number" && Number.isFinite(rawRating)
    ? Math.max(0, Math.min(5, Number(rawRating.toFixed(2))))
    : 0;

  return {
    ok: true,
    data: {
      name: cleanPlainString(identity.name, "Rival", 24),
      team: cleanPlainString(hasOwn(identity, "team") ? identity.team : "", "—", 48),
      role: cleanPlainString(hasOwn(identity, "role") ? identity.role : "", "Entry", 16),
      year: clampFiniteInt(hasOwn(identity, "year") ? identity.year : 2026, 2026, 2012, 2099),
      elo: clampFiniteInt(career.elo, 0, 0, 10_000),
      rating,
      majorsWon: clampFiniteInt(hasOwn(career, "majorsWon") ? career.majorsWon : 0, 0, 0, 200),
      careerPeakSalary: clampFiniteInt(hasOwn(economy, "careerPeakSalary") ? economy.careerPeakSalary : 0, 0, 0, 5_000_000),
      biggestBuyoutPaid: clampFiniteInt(hasOwn(economy, "biggestBuyoutPaid") ? economy.biggestBuyoutPaid : 0, 0, 0, 50_000_000),
      netMercatoBalance: clampFiniteInt(economy.netMercatoBalance, 0, -500_000_000, 500_000_000),
      captainGoalsCompleted: clampFiniteInt(hasOwn(economy, "captainGoalsCompleted") ? economy.captainGoalsCompleted : 0, 0, 0, 500)
    }
  };
}

export interface AnnualSeasonSnapshot {
  year: number;
  matchesPlayed: number;
  wins: number;
  winratePct: number;
  avgRating: number;
  currentSalary: number;
  salaryCap: number;
  capPct: number;
  majorsWon: number;
  sTierWins: number;
  mercatoDealsThisYear: number;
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

export function buildCareerCompareVerdictText(opts: {
  playerName: string;
  rivalName: string;
  myWins: number;
  otherWins: number;
  eloDiff: number;
  ratingDiff: number;
  majorsDiff: number;
  lang?: "fr" | "en" | "es" | "pt" | "ru" | "de";
}): string {
  const fmtInt = (d: number) => {
    const v = Number.isFinite(d) ? Math.round(d) || 0 : 0;
    return `${v >= 0 ? "+" : ""}${v}`;
  };
  const rFixed = Number.isFinite(opts.ratingDiff) ? Number(opts.ratingDiff.toFixed(2)) || 0 : 0;
  const fmtR = `${rFixed >= 0 ? "+" : ""}${rFixed.toFixed(2)}`;
  const ratingWord = opts.lang === "ru" ? "Рейтинг" : "Rating";
  return `⚖️ ${opts.playerName} vs ${opts.rivalName} : ${opts.myWins}-${opts.otherWins} | Elo ${fmtInt(opts.eloDiff)} | ${ratingWord} ${fmtR} | Majors ${fmtInt(opts.majorsDiff)}`;
}

export function buildMercatoCsv(history: MercatoHistoryItem[] | undefined): string {
  const header = "date,mode,cashDelta,summary";
  const rows = (history ?? []).map((m) => {
    const date = `${m.year}-${String(m.month + 1).padStart(2, "0")}`;
    const cash = typeof m.cashDelta === "number" && Number.isFinite(m.cashDelta) ? Math.round(m.cashDelta) : 0;
    return [csvSafeCell(date), csvSafeCell(m.mode), String(cash), csvSafeCell(m.summary)].join(",");
  });
  return [header, ...rows].join("\n");
}

// ── LOT HZ — Real HLTV Mercato Feed (zero fake OFFICIEL/BENCH, zero duplicate players) ──
export interface HltvMercatoFeedItem {
  id: string;
  player: string;
  from: string;
  to: string;
  tag: "OFFICIEL" | "PRÊT" | "RUMEUR" | "TRIAL";
  note: string;
  confidence?: number;
  isReal: boolean;
}

export function buildRealHltvMercatoFeed(
  state: PlayerState,
  rumorSeed = 0
): HltvMercatoFeedItem[] {
  const items: HltvMercatoFeedItem[] = [];
  const usedPlayers = new Set<string>();
  const rosters = state.worldState?.rosters;

  const findLiveTeam = (playerName: string): string | null => {
    if (!rosters) return null;
    for (const [tm, list] of Object.entries(rosters)) {
      if (list.some((p) => p.name.toLowerCase() === playerName.toLowerCase())) return tm;
    }
    return null;
  };

  const knownNames = new Set<string>([state.name, ...PRO_PLAYERS.filter(isRealHltvPro).map((p) => p.name)]);
  if (rosters) {
    for (const list of Object.values(rosters)) {
      for (const m of list) knownNames.add(m.name);
    }
  }
  const escapeReg = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const extractPlayersFromSummary = (summary: string): string[] => {
    const found: string[] = [];
    for (const kn of knownNames) {
      if (kn.length < 2) continue;
      const re = new RegExp(`(^|[^A-Za-z0-9_])${escapeReg(kn)}($|[^A-Za-z0-9_])`, "i");
      if (re.test(summary)) found.push(kn);
    }
    const regexHit = summary.match(/([A-Za-z0-9_.\-]{2,20})\s*(?:→|↔|\bprêté\b)/i)?.[1];
    if (regexHit && !found.some((f) => f.toLowerCase() === regexHit.toLowerCase())) found.push(regexHit);
    return found;
  };

  // 1. Real official transfers from state.mercatoHistory (most recent first)
  for (const mv of (state.mercatoHistory ?? []).slice(0, 4)) {
    const matched = extractPlayersFromSummary(mv.summary);
    for (const mn of matched) usedPlayers.add(mn.toLowerCase());
    items.push({
      id: `real-${mv.id}`,
      player: matched[0] ?? mv.mode.toUpperCase(),
      from: mv.mode === "ai_trade" ? "IA ↔ IA" : mv.mode.toUpperCase(),
      to: mv.summary,
      tag: "OFFICIEL",
      note: `${mv.summary}${mv.cashDelta ? ` (${mv.cashDelta >= 0 ? "+" : ""}${formatMoney(mv.cashDelta)})` : ""}`,
      isReal: true
    });
  }

  // 2. Real active loans (deduplicated against mercatoHistory)
  for (const ln of (state.activeLoans ?? []).slice(0, 2)) {
    if (items.length >= 6) break;
    const pLow = ln.playerName.toLowerCase();
    if (usedPlayers.has(pLow)) continue;
    usedPlayers.add(pLow);
    items.push({
      id: `loan-${ln.playerName}-${ln.toTeam}`,
      player: ln.playerName,
      from: ln.fromTeam,
      to: ln.toTeam,
      tag: "PRÊT",
      note: `Prêt actif (${ln.monthsLeft}m restants${ln.buyOptionPrice ? ` • OA ${formatMoney(ln.buyOptionPrice)}` : ""})`,
      isReal: true
    });
  }

  // 3. Pad to 4 items ONLY with non-contradictory RUMEUR / TRIAL (never fake OFFICIEL/BENCH)
  const eraTeams = getEraTeams(state.year);
  const eraNames = new Set(eraTeams.map((t) => t.name));
  const pool = PRO_PLAYERS.filter(
    (p) => isRealHltvPro(p) && p.eraStart <= state.year && p.eraEnd >= state.year
  );
  const teamPool = eraTeams.slice(0, Math.min(18, eraTeams.length));
  const alt = (state.startYear ?? state.year) < 2026;
  let cursor = Math.abs(rumorSeed * 7 + state.month * 3 + state.year);
  let tries = 0;
  while (items.length < 4 && pool.length > 0 && teamPool.length >= 2 && tries < pool.length * 2) {
    tries++;
    const pro = pool[cursor % pool.length]!;
    cursor += 3;
    const pKey = pro.name.toLowerCase();
    if (usedPlayers.has(pKey)) continue;
    usedPlayers.add(pKey);
    const liveTeam = findLiveTeam(pro.name);
    const resolvedEraTeam = resolvePlayerEraState(pro.name, pro.team, state.year, alt).displayTeam;
    const fromTeam = liveTeam ?? (eraNames.has(resolvedEraTeam) ? resolvedEraTeam : resolvedEraTeam || "Free Agent");
    const destCandidates = teamPool.filter((t) => t.name !== fromTeam);
    if (destCandidates.length === 0) continue;
    const dest = destCandidates[(cursor + tries) % destCandidates.length]!;
    const isTrial = (cursor + tries) % 3 === 0;
    const conf = 35 + ((cursor * 13 + tries * 17) % 50);
    items.push({
      id: `rumor-${state.year}-${rumorSeed}-${pro.id}`,
      player: pro.name,
      from: fromTeam,
      to: dest.name,
      tag: isTrial ? "TRIAL" : "RUMEUR",
      confidence: isTrial ? undefined : conf,
      note: isTrial
        ? `Essai privé évoqué avec ${dest.name} (aucun transfert acté).`
        : `Piste suivie par des insiders HLTV (fiabilité ${conf}% — non confirmé).`,
      isReal: false
    });
  }
  return items;
}

// ── LOT ID — Strict 5/5 Active Roster Rule (sell / kick / loan / bench) ──────
export function getActiveRosterCount(state: PlayerState): number {
  if (!state.contract) return 5;
  if (state.contract.benched) return 4; // player on bench cannot queue as active 5
  return Math.min(5, 1 + state.contract.teammates.length);
}

export function isPlayerRosterIncomplete(state: PlayerState): boolean {
  return Boolean(state.contract && !state.contract.benched && state.contract.teammates.length < 4);
}

function normalizeWorldRosterToFive(
  worldState: PlayerState["worldState"],
  teamName: string,
  year: number,
  month: number,
  protectedNames: Set<string>,
  fallbackFlag = "🇪🇺",
  fallbackRole: RoleId = "Entry"
): PlayerState["worldState"] {
  if (!worldState?.rosters?.[teamName]) return worldState;
  const list = [...worldState.rosters[teamName]!];
  while (list.length > 5) {
    let dropIdx = list.findIndex((m) => m.name.startsWith("Academy ") && !protectedNames.has(m.name.toLowerCase()));
    if (dropIdx === -1) {
      let lowest = Infinity;
      for (let i = 0; i < list.length; i++) {
        const m = list[i]!;
        if (!protectedNames.has(m.name.toLowerCase()) && m.rating < lowest) {
          lowest = m.rating;
          dropIdx = i;
        }
      }
    }
    if (dropIdx === -1) break;
    list.splice(dropIdx, 1);
  }
  const trimmedWorld = { ...worldState, rosters: { ...worldState.rosters, [teamName]: list } };
  return ensureFiveActiveRoster(trimmedWorld, teamName, year, month, fallbackFlag, fallbackRole);
}

export function ensureFiveActiveRoster(
  worldState: PlayerState["worldState"],
  teamName: string,
  year: number,
  month: number,
  fallbackFlag = "🇪🇺",
  fallbackRole: RoleId = "Entry"
): PlayerState["worldState"] {
  if (!worldState?.rosters?.[teamName]) return worldState;
  const list = [...worldState.rosters[teamName]!];
  if (list.length >= 5) return worldState;
  const clean = teamName.replace(/^Team\s+/i, "").replace(/[^A-Za-z0-9]/g, "");
  const tag = clean.slice(0, 3).toUpperCase() || "CLB";
  const allUsed = new Set(
    Object.values(worldState.rosters).flatMap((r) => r.map((m) => m.name.toLowerCase()))
  );
  let seq = 1;
  while (list.length < 5) {
    let fillName = `Academy ${tag}-${month + 1}-${seq}`;
    while (allUsed.has(fillName.toLowerCase())) {
      seq++;
      fillName = `Academy ${tag}-${month + 1}-${seq}`;
    }
    allUsed.add(fillName.toLowerCase());
    list.push({
      name: fillName,
      flag: fallbackFlag,
      role: fallbackRole,
      rating: year <= 2016 ? 0.96 : 0.99
    });
    seq++;
  }
  return {
    ...worldState,
    rosters: {
      ...worldState.rosters,
      [teamName]: list
    }
  };
}

export function fillPlayerRosterEmergency(
  state: PlayerState,
  method: "academy" | "free_agent" | "standin"
): { ok: boolean; next: PlayerState; msg: string } {
  const c = state.contract;
  if (!c) return { ok: false, next: state, msg: "Aucun contrat actif." };
  if (c.teammates.length >= 4) {
    return { ok: false, next: state, msg: "Effectif déjà complet (5/5)." };
  }
  const existing = new Set([state.name.toLowerCase(), ...c.teammates.map((m) => m.name.toLowerCase())]);
  const tag = (c.teamName.replace(/^Team\s+/i, "").replace(/[^A-Za-z0-9]/g, "").slice(0, 3) || "CLB").toUpperCase();
  let seq = 1;
  const prefix = method === "academy" ? `Academy ${tag}` : method === "standin" ? `Stand-in ${tag}` : `FA ${tag}`;
  let name = `${prefix}-${state.month + 1}-${seq}`;
  while (existing.has(name.toLowerCase())) {
    seq++;
    name = `${prefix}-${state.month + 1}-${seq}`;
  }
  const role: RoleId = ALL_ROLES.find((r) => r !== state.role && !c.teammates.some((m) => m.role === r)) ?? "Support";
  const rating = method === "free_agent" ? 1.03 : method === "academy" ? 0.99 : 0.97;
  const affinity = method === "standin" ? 45 : method === "academy" ? 62 : 55;
  const mate: Teammate = {
    id: `${method === "standin" ? "standin" : method === "academy" ? "acad" : "fa"}_${state.year}_${state.month}_${seq}`,
    name,
    flag: state.originFlag,
    role,
    age: method === "academy" ? 17 : 21,
    affinity,
    rating
  };
  const nextMates = [...c.teammates, mate];
  let nextWorld = state.worldState;
  if (nextWorld?.rosters?.[c.teamName]) {
    const cur = [...nextWorld.rosters[c.teamName]!];
    if (!cur.some((r) => r.name.toLowerCase() === mate.name.toLowerCase())) {
      cur.push({ name: mate.name, flag: mate.flag, role: mate.role, rating: mate.rating });
      nextWorld = { ...nextWorld, rosters: { ...nextWorld.rosters, [c.teamName]: cur } };
    }
    nextWorld = normalizeWorldRosterToFive(
      nextWorld,
      c.teamName,
      state.year,
      state.month,
      new Set([
        state.name.toLowerCase(),
        mate.name.toLowerCase(),
        ...c.teammates.map((m) => m.name.toLowerCase()),
        ...getProtectedLoanNames(state)
      ]),
      state.originFlag,
      role
    );
  }
  const trustDelta = method === "standin" ? -5 : 0;
  return {
    ok: true,
    next: {
      ...state,
      worldState: nextWorld,
      contract: {
        ...c,
        trust: clamp(c.trust + trustDelta, 0, 100),
        teammates: nextMates
      }
    },
    msg:
      method === "academy"
        ? `🎓 ${name} promu de l'Academy (5/5).`
        : method === "standin"
          ? `🚨 Stand-in ${name} appelé en urgence (5/5, -5 confiance/chimie).`
          : `✍️ Agent libre ${name} signé à $0 buyout (5/5).`
  };
}
