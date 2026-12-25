import { getEraTeams } from "../data/gameData";
import { getActiveMapPoolForDate, getMatchRulesForDate } from "../data/mapPoolsByEra";
import { adjustSeasonFatigue, awardNamedMvpMedal, recordGrandSlamEventResult } from "./grandSlamAndCareerProEngine";
import { grantMajorSticker } from "./proCareerEngine";
import { randIntWithRng, stepSeededRng } from "./seedRngEngine";
import { clamp, computeEraSalaryMultiplier, getCareerRating } from "./utils";
import type { MajorBracketMatch, MajorBracketState, PlayerState } from "../types/game";

function simulateMapScore(winProb: number, regTarget: number, rng: () => number): { us: number; them: number; ot: number; won: boolean } {
  const won = rng() < winProb;
  const close = rng() < 0.24;
  if (close) {
    const otBlocks = randIntWithRng(rng, 1, 2);
    const winScore = regTarget + 1 + otBlocks * 3;
    const loseScore = winScore - randIntWithRng(rng, 2, 3);
    return won
      ? { us: winScore, them: loseScore, ot: otBlocks, won: true }
      : { us: loseScore, them: winScore, ot: otBlocks, won: false };
  }
  const loseScore = randIntWithRng(rng, Math.max(3, regTarget - 9), regTarget - 1);
  return won
    ? { us: regTarget + 1, them: loseScore, ot: 0, won: true }
    : { us: loseScore, them: regTarget + 1, ot: 0, won: false };
}

export function startMajorBracket(state: PlayerState, majorName: string): { ok: boolean; next: PlayerState; reason?: string } {
  if (state.banType || state.ended) return { ok: false, next: state, reason: "Carrière terminée ou bannie." };
  if (state.activeMajorBracket && state.activeMajorBracket.stage !== "done") {
    return { ok: false, next: state, reason: "Un bracket Major est déjà en cours." };
  }
  const halfYearKey = `${state.year}-H${state.month < 6 ? 1 : 2}`;
  if (state.activeMajorBracket?.halfYearKey === halfYearKey) {
    return { ok: false, next: state, reason: "1 Major Bracket max par semestre (Printemps / Hiver)." };
  }
  if (!state.contract && !(state.ownTeam && state.ownTeam.tier > 0) && state.elo < 1800) {
    return { ok: false, next: state, reason: "Équipe Pro/Org ou 1800+ Elo requis pour le Major Bracket." };
  }
  const qualifiedThisHalf = Boolean(
    state.openQualifierState?.qualified && state.openQualifierState.halfYearKey === halfYearKey
  );
  if (state.majorRosterLockedUntil && !qualifiedThisHalf) {
    return {
      ok: false,
      next: state,
      reason: `⚠️ Valve Roster Lock (${state.majorRosterLockedUntil}) : gagne d'abord l'Open Qualifier / RMR !`
    };
  }
  if (state.ap < 1) return { ok: false, next: state, reason: "1 AP requis pour entrer dans le Major." };

  const bracket: MajorBracketState = {
    id: `maj-${state.year}-${state.month}-${Date.now()}`,
    halfYearKey,
    majorName,
    year: state.year,
    stage: "swiss",
    swissWins: 0,
    swissLosses: 0,
    eliminated: false,
    champion: false,
    mvpEarned: false,
    evpEarned: false,
    matches: []
  };

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      lansPlayed: state.lansPlayed + 1,
      activeMajorBracket: bracket
    }
  };
}

export function playNextMajorBracketMatch(
  state: PlayerState,
  customRng?: () => number,
  opts?: { preferredMap?: string; tacticalTimeout?: boolean }
): { ok: boolean; next: PlayerState; match?: MajorBracketMatch; reason?: string } {
  const br = state.activeMajorBracket;
  if (!br || br.stage === "done") return { ok: false, next: state, reason: "Aucun match de bracket actif." };

  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + br.matches.length);
  const eraTeams = getEraTeams(state.year).slice(0, 24);
  const myTeam = state.contract?.teamName ?? state.ownTeam?.name ?? "Mix";
  const pool = eraTeams.filter((t) => t.name !== myTeam);
  const opp = pool[randIntWithRng(rng, 0, Math.max(0, pool.length - 1))]?.name ?? "Top Rival";

  const rules = getMatchRulesForDate(state.year, state.month);
  const mapPool = getActiveMapPoolForDate(state.year, state.month);
  const pickedMap = opts?.preferredMap?.trim() || mapPool[randIntWithRng(rng, 0, Math.max(0, mapPool.length - 1))] || "";
  const mapBonus = opts?.preferredMap?.trim() ? 0.03 : 0;
  const applyTimeout = Boolean(opts?.tacticalTimeout && !br.timeoutUsed);
  const timeoutBonus = applyTimeout ? 0.04 : 0;
  const regTarget = rules.roundsToWin - 1;
  const stratBonus = (state.stratbook?.reduce((s, st) => s + st.level, 0) ?? 0) * 0.008;
  const duoBonus = state.duoPartnerId ? 0.03 : 0;
  const careerR = getCareerRating(state);
  const winProb = clamp(
    0.44 + (careerR - 1.0) * 0.35 + (state.pracLevel - 40) * 0.002 + stratBonus + duoBonus + mapBonus + timeoutBonus - state.tiltLevel * 0.002,
    0.22,
    0.84
  );

  const sim = simulateMapScore(winProb, regTarget, rng);
  const rating = clamp(
    Number((0.92 + (sim.won ? 0.22 : -0.08) + (state.stats.aim - 65) * 0.004 + (rng() - 0.5) * 0.16).toFixed(2)),
    0.65,
    1.58
  );
  const adr = Math.round(clamp(rating * 72 + randIntWithRng(rng, -6, 8), 48, 118));
  const kast = Math.round(clamp(rating * 66 + randIntWithRng(rng, -4, 6), 52, 89));
  const clutches = sim.won ? randIntWithRng(rng, 0, 3) : randIntWithRng(rng, 0, 1);

  const baseRoundLabel =
    br.stage === "swiss"
      ? `Swiss ${br.swissWins}-${br.swissLosses}`
      : br.stage === "qf"
        ? "Quarter-Final (BO3)"
        : br.stage === "sf"
          ? "Semi-Final (BO3)"
          : state.year >= 2024
            ? "Grand Final (BO5)"
            : "Grand Final (BO3)";
  const roundLabel = pickedMap
    ? baseRoundLabel.endsWith(")")
      ? `${baseRoundLabel.slice(0, -1)} • ${pickedMap})`
      : `${baseRoundLabel} (${pickedMap})`
    : baseRoundLabel;

  const match: MajorBracketMatch = {
    roundLabel,
    opponent: opp,
    scoreUs: sim.us,
    scoreThem: sim.them,
    overtimes: sim.ot,
    won: sim.won,
    rating,
    adr,
    kast,
    clutches
  };

  const matches = [...br.matches, match];
  let stage: MajorBracketState["stage"] = br.stage;
  let swissWins = br.swissWins;
  let swissLosses = br.swissLosses;
  let eliminated = br.eliminated;
  let champion = br.champion;

  if (br.stage === "swiss") {
    if (sim.won) swissWins += 1;
    else swissLosses += 1;
    if (swissWins >= 3) stage = "qf";
    else if (swissLosses >= 3) {
      stage = "done";
      eliminated = true;
    }
  } else if (br.stage === "qf") {
    if (sim.won) stage = "sf";
    else {
      stage = "done";
      eliminated = true;
    }
  } else if (br.stage === "sf") {
    if (sim.won) stage = "final";
    else {
      stage = "done";
      eliminated = true;
    }
  } else if (br.stage === "final") {
    stage = "done";
    if (sim.won) champion = true;
    else eliminated = true;
  }

  const avgTournamentRating = matches.reduce((s, m) => s + m.rating, 0) / matches.length;
  const mvpEarned = stage === "done" && champion && avgTournamentRating >= 1.12;
  const evpEarned = stage === "done" && !mvpEarned && (champion || (matches.length >= 4 && avgTournamentRating >= 1.14));

  const nextBracket: MajorBracketState = {
    ...br,
    stage,
    swissWins,
    swissLosses,
    eliminated,
    champion,
    mvpEarned,
    evpEarned,
    timeoutUsed: Boolean(br.timeoutUsed || applyTimeout),
    matches
  };

  let nextState: PlayerState = {
    ...state,
    rngStep: (state.rngStep ?? 0) + 1,
    activeMajorBracket: nextBracket,
    majorsWon: champion ? state.majorsWon + 1 : state.majorsWon,
    mvps: mvpEarned ? state.mvps + 1 : state.mvps,
    fans: state.fans + (champion ? 12000 : sim.won ? 900 : 150),
    money: champion ? Math.round((state.money + 100000 * computeEraSalaryMultiplier(state.year)) * 100) / 100 : state.money,
    totalEarned: champion ? Math.round((state.totalEarned + 100000 * computeEraSalaryMultiplier(state.year)) * 100) / 100 : state.totalEarned
  };

  if (stage === "done") {
    nextState = grantMajorSticker(nextState, br.majorName, champion);
    nextState = adjustSeasonFatigue(nextState, 16);
    if (mvpEarned) {
      nextState = awardNamedMvpMedal(nextState, state.year, br.majorName, avgTournamentRating);
    }
    const teamLabel = state.contract?.teamName ?? state.ownTeam?.name ?? "Mix";
    nextState = recordGrandSlamEventResult(nextState, br.majorName, teamLabel, champion).next;
    nextState = { ...nextState, majorRosterLockedUntil: undefined };
  }

  return { ok: true, next: nextState, match };
}
