import { getEraTeams } from "../data/gameData";
import { getTeamRosterForYear } from "../data/rostersByEra";
import type { RoleId, WorldRankingState, WorldTeamState } from "../types/game";
import { clamp, rand } from "./utils";

export type MatchEventWeight = "online" | "lan" | "stier" | "major";

const EVENT_WEIGHT_MULT: Record<MatchEventWeight, number> = {
  online: 0.6,
  lan: 1.0,
  stier: 1.4,
  major: 2.0
};

/**
 * Ensures HLTV 3-pillar breakdown exists on any WorldTeamState (backward compatible with old saves):
 * Achievements (max 500) + Form (max 200) + Recent LANs (max 300) = 1000 pts max.
 */
export function ensureTeamPillars(st: WorldTeamState): { achievements: number; formPts: number; lanPts: number } {
  if (
    typeof st.achievements === "number" &&
    typeof st.formPts === "number" &&
    typeof st.lanPts === "number"
  ) {
    return {
      achievements: clamp(st.achievements, 0, 500),
      formPts: clamp(st.formPts, 0, 200),
      lanPts: clamp(st.lanPts, 0, 300)
    };
  }
  const base = clamp(st.points, 10, 1000);
  const achievements = clamp(Math.round(base * 0.5), 4, 500);
  const formPts = clamp(Math.round(base * 0.2), 2, 200);
  const lanPts = clamp(base - achievements - formPts, 2, 300);
  st.achievements = achievements;
  st.formPts = formPts;
  st.lanPts = lanPts;
  return { achievements, formPts, lanPts };
}

function recalcRanks(teams: Record<string, WorldTeamState>, preservePrevRank = true): void {
  for (const st of Object.values(teams)) {
    const p = ensureTeamPillars(st);
    st.achievements = clamp(Math.round(p.achievements), 0, 500);
    st.formPts = clamp(Math.round(p.formPts), 0, 200);
    st.lanPts = clamp(Math.round(p.lanPts), 0, 300);
    st.points = clamp(st.achievements + st.formPts + st.lanPts, 10, 1000);
  }

  const ordered = Object.entries(teams).sort(([, a], [, b]) => {
    if (b.points !== a.points) return b.points - a.points;
    return a.rank - b.rank;
  });

  // Ceiling Normalization: cap strictly at 1000 points (HLTV standard)
  const topPts = ordered[0]?.[1].points ?? 1000;
  const scale = topPts > 1000 ? 1000 / topPts : 1;

  ordered.forEach(([, st], idx) => {
    if (preservePrevRank) st.prevRank = st.rank;
    st.rank = idx + 1;
    st.points = clamp(Math.round(st.points * scale), 10, 1000);
  });
}

function cloneTeams(teams: Record<string, WorldTeamState>): Record<string, WorldTeamState> {
  const next: Record<string, WorldTeamState> = {};
  for (const [k, v] of Object.entries(teams)) {
    next[k] = { ...v, form: [...v.form] };
  }
  return next;
}

function cloneRosters(
  rosters: WorldRankingState["rosters"]
): WorldRankingState["rosters"] {
  const next: WorldRankingState["rosters"] = {};
  for (const [k, list] of Object.entries(rosters)) {
    next[k] = list.map((p) => ({ ...p }));
  }
  return next;
}

/**
 * Seed-Then-Simulate initializer: loads official era HLTV points (0–1000)
 * AND exact real rosters for `year` (e.g. real 2026 lineups on new 2026 career).
 */
export function initWorldState(year: number, month = 0): WorldRankingState {
  const eraTeams = getEraTeams(year);
  // Every career starting on Jan 1 (year > 2013) inherits the December (year - 1) HLTV points baseline
  const prevByName =
    year > 2013 && month === 0
      ? new Map(getEraTeams(year - 1).map((t) => [t.name, t]))
      : null;

  const teams: Record<string, WorldTeamState> = {};
  const rosters: WorldRankingState["rosters"] = {};

  for (const tm of eraTeams) {
    const prev = prevByName?.get(tm.name);
    const pts = clamp(prev ? (prev.hltvPoints ?? 100) : prevByName ? 45 : (tm.hltvPoints ?? 100), 10, 1000);
    const ach = clamp(Math.round(pts * 0.5), 4, 500);
    const frm = clamp(Math.round(pts * 0.2), 2, 200);
    const lan = clamp(pts - ach - frm, 2, 300);
    teams[tm.name] = {
      points: pts,
      achievements: ach,
      formPts: frm,
      lanPts: lan,
      prevRank: prev?.rank ?? tm.rank,
      rank: prev?.rank ?? tm.rank,
      form: [],
      streak: 0
    };
    const real = getTeamRosterForYear(tm.name, year);
    if (real && real.length >= 5) {
      rosters[tm.name] = real.map((p) => ({ ...p }));
    }
  }
  recalcRanks(teams, false);

  return {
    teams,
    rosters,
    simulatedTrophies: [],
    lastUpdatedMonth: month,
    lastUpdatedYear: year
  };
}

export function ensureWorldState(world: WorldRankingState | undefined, year: number, month = 0): WorldRankingState {
  if (world && Object.keys(world.teams).length >= 10) return world;
  return initWorldState(year, month);
}

/**
 * Applies a single match result (AI vs AI or Player vs AI) with Upset Multiplier,
 * Event Weighting, Form Strip (5 last), Win Streak, and Ceiling Normalization (<= 1000).
 */
export function applyMatchResultToWorld(
  world: WorldRankingState,
  teamA: string,
  teamB: string,
  winner: string,
  eventWeight: MatchEventWeight = "lan"
): WorldRankingState {
  const teams = cloneTeams(world.teams);
  const a = teams[teamA];
  const b = teams[teamB];
  if (!a || !b || teamA === teamB) return world;

  const aWon = winner === teamA;
  const wState = aWon ? a : b;
  const lState = aWon ? b : a;

  const weight = EVENT_WEIGHT_MULT[eventWeight];
  // Expected win probability from rank/points difference
  const expectedWin = 1 / (1 + Math.pow(10, (lState.points - wState.points) / 420));
  const upsetMultiplier = clamp(1.35 - expectedWin * 0.9, 0.45, 1.55);

  const wP = ensureTeamPillars(wState);
  const lP = ensureTeamPillars(lState);

  // Authentic HLTV 3-pillar update:
  // 1) Form (0–200): winner gains Form, loser drops Form (losses hurt Form, not past trophies!)
  const formGain = Math.round(24 * weight * upsetMultiplier);
  const formLoss = Math.round(20 * weight * upsetMultiplier);
  wState.formPts = clamp(wP.formPts + formGain, 0, 200);
  lState.formPts = clamp(lP.formPts - formLoss, 0, 200);

  // 2) Recent LANs (0–300): only LAN / S-Tier / Major matches award LAN points
  if (eventWeight !== "online") {
    const lanGainW = Math.round(18 * weight * upsetMultiplier);
    const lanGainL = Math.round(4 * weight); // LAN attendance still yields minor LAN credit
    wState.lanPts = clamp(wP.lanPts + lanGainW, 0, 300);
    lState.lanPts = clamp(lP.lanPts + lanGainL, 0, 300);
  }

  // 3) Achievements (0–500): winning S-Tier / Major / LAN adds trophy/placement points
  const achGain =
    eventWeight === "major" ? Math.round(48 * upsetMultiplier)
    : eventWeight === "stier" ? Math.round(26 * upsetMultiplier)
    : eventWeight === "lan" ? Math.round(12 * upsetMultiplier)
    : 0;
  wState.achievements = clamp(wP.achievements + achGain, 0, 500);
  lState.achievements = wP ? lP.achievements : lP.achievements;

  wState.form = ["W" as const, ...wState.form].slice(0, 5);
  lState.form = ["L" as const, ...lState.form].slice(0, 5);

  wState.streak = wState.streak >= 0 ? wState.streak + 1 : 1;
  lState.streak = lState.streak <= 0 ? lState.streak - 1 : -1;

  recalcRanks(teams, true);

  return {
    ...world,
    teams,
    rosters: world.rosters,
    simulatedTrophies: world.simulatedTrophies
  };
}

/**
 * Core Roster Retention Rule (3/5): if a team keeps fewer than 3 core players,
 * it suffers a ranking points penalty (Valve/HLTV rule).
 */
export function applyRosterDisbandPenalty(
  world: WorldRankingState,
  teamName: string,
  remainingCoreCount: number
): WorldRankingState {
  if (remainingCoreCount >= 3) return world;
  const teams = cloneTeams(world.teams);
  const target = teams[teamName];
  if (!target) return world;

  const factor = remainingCoreCount === 2 ? 0.65 : remainingCoreCount === 1 ? 0.4 : 0.25;
  const p = ensureTeamPillars(target);
  target.achievements = Math.round(p.achievements * factor);
  target.formPts = Math.round(p.formPts * factor);
  target.lanPts = Math.round(p.lanPts * factor);
  recalcRanks(teams, true);

  return { ...world, teams };
}

/**
 * Executes a real roster swap/transfer inside `world.rosters` (used by AI mercato).
 */
export function applyMercatoTransfer(
  world: WorldRankingState,
  playerName: string,
  fromTeam: string,
  toTeam: string
): { world: WorldRankingState; swappedOut: string | null } {
  const rosters = cloneRosters(world.rosters);
  const fromList = rosters[fromTeam];
  const toList = rosters[toTeam];
  if (!fromList || !toList || fromTeam === toTeam) {
    return { world, swappedOut: null };
  }
  const fromIdx = fromList.findIndex((p) => p.name === playerName);
  if (fromIdx === -1) return { world, swappedOut: null };

  // Swap with the lowest-rated player on the destination roster (keeps 5/5 everywhere)
  let swapIdx = 0;
  for (let i = 1; i < toList.length; i++) {
    if ((toList[i]?.rating ?? 9) < (toList[swapIdx]?.rating ?? 9)) swapIdx = i;
  }
  const incoming = fromList[fromIdx]!;
  const outgoing = toList[swapIdx]!;
  if (
    toList.some((p) => p.name === incoming.name) ||
    fromList.some((p) => p.name === outgoing.name)
  ) {
    return { world, swappedOut: null };
  }
  fromList[fromIdx] = outgoing;
  toList[swapIdx] = incoming;

  const nextWorld: WorldRankingState = { ...world, rosters };
  return { world: nextWorld, swappedOut: outgoing.name };
}

/**
 * Monthly living world tick: exponential points decay, AI vs AI match simulation,
 * occasional Major/S-Tier trophy winner, and optional AI mercato swap.
 */
export function applyMonthlyWorldDecay(
  world: WorldRankingState,
  year: number,
  month: number
): { world: WorldRankingState; highlights: string[]; displacedDelta: Record<string, string> } {
  let nextWorld: WorldRankingState = {
    teams: cloneTeams(world.teams),
    rosters: cloneRosters(world.rosters),
    simulatedTrophies: [...world.simulatedTrophies],
    lastUpdatedMonth: month,
    lastUpdatedYear: year
  };
  const highlights: string[] = [];
  const displacedDelta: Record<string, string> = {};
  const prevNo1 = Object.entries(nextWorld.teams).find(([, s]) => s.rank === 1)?.[0];

  // Authentic HLTV monthly temporal decay: Achievements age slower (x0.965), Recent LANs faster (x0.95), Form reverts gently
  for (const st of Object.values(nextWorld.teams)) {
    const p = ensureTeamPillars(st);
    st.achievements = Math.round(p.achievements * 0.97);
    st.lanPts = Math.round(p.lanPts * 0.955);
    st.formPts = Math.round(p.formPts * 0.975);
  }
  recalcRanks(nextWorld.teams, true);

  // Simulate 4 AI vs AI matches among Top 20 teams
  const orderedNames = Object.entries(nextWorld.teams)
    .sort(([, a], [, b]) => a.rank - b.rank)
    .map(([name]) => name);

  const isMajorMonth = month === 4 || month === 10; // May / Nov Majors
  const weight: MatchEventWeight = isMajorMonth ? "major" : "stier";

  for (let i = 0; i < 4; i++) {
    const idxA = rand(0, Math.min(14, orderedNames.length - 1));
    let idxB = rand(0, Math.min(18, orderedNames.length - 1));
    if (idxA === idxB) idxB = (idxB + 1) % orderedNames.length;
    const teamA = orderedNames[idxA]!;
    const teamB = orderedNames[idxB]!;
    const pA = nextWorld.teams[teamA]?.points ?? 100;
    const pB = nextWorld.teams[teamB]?.points ?? 100;
    const aWins = Math.random() < clamp(0.5 + (pA - pB) / 900, 0.2, 0.8);
    const winner = aWins ? teamA : teamB;
    nextWorld = applyMatchResultToWorld(nextWorld, teamA, teamB, winner, weight);
  }

  // Record a simulated Major / Big Event trophy
  if (isMajorMonth || month === 1 || month === 7) {
    const topPool = Object.entries(nextWorld.teams)
      .sort(([, a], [, b]) => a.rank - b.rank)
      .slice(0, 6);
    const winnerTeam = topPool[rand(0, Math.max(0, topPool.length - 1))]?.[0] ?? prevNo1 ?? "Team Vitality";
    const winnerRoster = nextWorld.rosters[winnerTeam] ?? [];
    const star = [...winnerRoster].sort((a, b) => b.rating - a.rating)[0];
    const eventName =
      month === 4 ? `Major Printemps ${year}` :
      month === 10 ? `Major Hiver ${year}` :
      month === 1 ? `IEM Katowice ${year}` : `IEM Cologne ${year}`;
    nextWorld.simulatedTrophies = [
      {
        year,
        event: eventName,
        winnerTeam,
        mvpName: star?.name ?? `${winnerTeam} Star`,
        kind: isMajorMonth ? ("major" as const) : ("lan" as const)
      },
      ...nextWorld.simulatedTrophies
    ].slice(0, 40);
    highlights.push(`🏆 ${winnerTeam} remporte ${eventName} (MVP : ${star?.name ?? "Star"}) !`);
  }

  // Occasional AI mercato swap (keeping all rosters at exact 5 players)
  const rosterTeams = Object.keys(nextWorld.rosters);
  if (rosterTeams.length >= 2 && Math.random() < 0.35) {
    const tFrom = rosterTeams[rand(0, rosterTeams.length - 1)]!;
    const tTo = rosterTeams.filter((t) => t !== tFrom)[rand(0, rosterTeams.length - 2)]!;
    const fromRoster = nextWorld.rosters[tFrom] ?? [];
    // Protect #1 superstar from random swap to stay realistic
    const candidate = fromRoster.find((p) => p.rating < 1.24) ?? fromRoster[0];
    if (candidate) {
      const res = applyMercatoTransfer(nextWorld, candidate.name, tFrom, tTo);
      nextWorld = res.world;
      if (res.swappedOut) {
        displacedDelta[candidate.name] = tTo;
        displacedDelta[res.swappedOut] = tFrom;
        highlights.push(`🔁 Mercato IA : ${candidate.name} (${tFrom}) ↔ ${res.swappedOut} (${tTo}).`);
      }
    }
  }

  const newNo1 = Object.entries(nextWorld.teams).find(([, s]) => s.rank === 1)?.[0];
  if (prevNo1 && newNo1 && prevNo1 !== newNo1) {
    highlights.push(`👑 Nouveau N°1 mondial HLTV : ${newNo1} détrône ${prevNo1} !`);
  }

  return { world: nextWorld, highlights, displacedDelta };
}

/**
 * Helper to fetch live ranking sorted #1 -> #32 for UI tables.
 */
export function getSortedWorldTeams(world: WorldRankingState, year: number) {
  const baseTeams = getEraTeams(year);
  const byName = new Map(baseTeams.map((t) => [t.name, t]));
  return Object.entries(world.teams)
    .map(([name, st]) => {
      const base = byName.get(name);
      if (!base) return null;
      return {
        ...base,
        rank: st.rank,
        prevRank: st.prevRank,
        rankDelta: st.prevRank - st.rank,
        hltvPoints: st.points,
        form: st.form,
        streak: st.streak,
        tier: (st.rank <= 15 ? 1 : st.rank <= 26 ? 2 : 3) as 1 | 2 | 3
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.rank - b.rank);
}

export type RoleCheck = RoleId;
