import { ACADEMIES, ERA_HISTORICAL_TEAMS, TEAMS } from "../data/gameData";
import type { PlayerState } from "../types/game";

/**
 * LOT CK — Explicit Career Lifecycle Finite State Machine & Invariant Assertions.
 */
export type CareerLifecyclePhase =
  | "banned"
  | "retired"
  | "org_owner"
  | "benched"
  | "pro_contract"
  | "academy"
  | "head_coach"
  | "free_agent"
  | "own_team"
  | "amateur";

export interface InvariantViolation {
  code: string;
  message: string;
}

export function deriveCareerPhase(state: PlayerState): CareerLifecyclePhase {
  if (state.banType) return "banned";
  if (state.ended) return "retired";
  if (state.ownTeam?.org) return "org_owner";
  if (state.contract?.benched) return "benched";
  if (state.contract) return "pro_contract";
  if (state.academy) return "academy";
  if (state.isCoach) return "head_coach";
  if (state.ownTeam) return "own_team";
  if (state.majorsWon > 0 || state.sTierWins > 0 || (state.awardsHistory?.length ?? 0) > 0) return "free_agent";
  return "amateur";
}

export function assertCareerInvariants(state: PlayerState): InvariantViolation[] {
  const out: InvariantViolation[] = [];

  if (!Number.isFinite(state.elo) || state.elo < 100 || state.elo > 5000) {
    out.push({ code: "ELO_BOUNDS", message: `Elo hors bornes: ${state.elo}` });
  }
  if (!Number.isFinite(state.money) || state.money < 0) {
    out.push({ code: "NEGATIVE_MONEY", message: `Solde négatif/NaN: ${state.money}` });
  }
  if (!Number.isFinite(state.pracLevel) || state.pracLevel < 0 || state.pracLevel > 100) {
    out.push({ code: "PRAC_BOUNDS", message: `PRAC hors [0,100]: ${state.pracLevel}` });
  }
  if (!Number.isFinite(state.ap) || state.ap < 0 || state.ap > 12) {
    out.push({ code: "AP_BOUNDS", message: `AP hors [0,12]: ${state.ap}` });
  }
  if (!Number.isFinite(state.tiltLevel) || state.tiltLevel < 0 || state.tiltLevel > 100) {
    out.push({ code: "TILT_BOUNDS", message: `Tilt hors [0,100]: ${state.tiltLevel}` });
  }
  if (!Number.isFinite(state.suspicion) || state.suspicion < 0 || state.suspicion > 100) {
    out.push({ code: "SUSPICION_BOUNDS", message: `Suspicion hors [0,100]: ${state.suspicion}` });
  }
  if (state.wins > state.matchesPlayed) {
    out.push({ code: "WINS_EXCEED_MATCHES", message: `Wins (${state.wins}) > matchesPlayed (${state.matchesPlayed})` });
  }
  if (state.contract && state.academy) {
    out.push({ code: "MUTUAL_EXCLUSION", message: "Contrat Pro et Académie actifs simultanément" });
  }
  if (state.banType && !state.ended) {
    out.push({ code: "BAN_REQUIRES_ENDED", message: `Ban ${state.banType} sans ended=true` });
  }

  if (!state.stats || typeof state.stats !== "object") {
    out.push({ code: "MISSING_STATS", message: "Objet stats absent ou invalide" });
  } else {
    const statEntries = Object.entries(state.stats) as Array<[string, number]>;
    for (const [key, val] of statEntries) {
      if (!Number.isFinite(val) || val < 0 || val > 100) {
        out.push({ code: "STAT_BOUNDS", message: `Stat ${key} hors [0,100]: ${val}` });
      }
    }
  }

  if (state.worldState) {
    const teamNames = Object.keys(state.worldState.teams);
    if (teamNames.length !== 32) {
      out.push({ code: "WORLD_COUNT", message: `World teams != 32 (${teamNames.length})` });
    }
    const rosterNames = Object.keys(state.worldState.rosters);
    if (rosterNames.length !== 32) {
      out.push({ code: "ROSTER_COUNT", message: `World rosters != 32 (${rosterNames.length})` });
    }
    for (const [tName, roster] of Object.entries(state.worldState.rosters)) {
      if (roster.length !== 5 || new Set(roster.map((p) => p.name)).size !== 5) {
        out.push({ code: "ROSTER_INTEGRITY", message: `Roster invalide sur ${tName}` });
      }
    }
  }

  if (state.contract) {
    const knownTeams = [...ERA_HISTORICAL_TEAMS, ...TEAMS];
    const eraValid =
      knownTeams.some(
        (t) =>
          t.name === state.contract?.teamName &&
          (t.activeFrom ?? 2012) <= state.year &&
          (t.activeTo ?? 9999) >= state.year - 4
      ) ||
      ACADEMIES.some(
        (a) =>
          a.parentTeam === state.contract?.teamName &&
          (a.minYear ?? 2012) <= state.year &&
          (a.maxYear ?? 9999) >= state.year - 4
      ) ||
      state.ownTeam?.name === state.contract.teamName ||
      state.ownTeam?.org?.name === state.contract.teamName;
    if (!eraValid) {
      out.push({ code: "ERA_TEAM_ANACHRONISM", message: `Contrat anachronique (${state.contract.teamName} en ${state.year})` });
    }
  }

  return out;
}
