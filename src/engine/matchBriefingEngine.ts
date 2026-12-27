import { MAP_SIDE_BIAS_EXT, type OfficialMap } from "../data/mapPoolsByEra";
import type { PlayerState } from "../types/game";
import type { HeadlessMatchState } from "./matchRoomEngine";

export interface MapVetoIntel {
  map: string;
  bias: string;
  winrate: number | null;
  played: number;
  rec: "keep" | "ban" | "neutral";
}

export interface MatchBriefing {
  oppLabel: string;
  isTeamMatch: boolean;
  oppAvgElo: number;
  yourAvgElo: number;
  eloDiff: number;
  ctStrengthPct: number;
  tStrengthPct: number;
  favoredSide: "CT" | "T" | "even";
  h2hWins: number;
  h2hLosses: number;
  mapIntel: MapVetoIntel[];
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function buildMatchBriefing(opts: {
  state: PlayerState;
  hm: HeadlessMatchState;
  mapStats: Map<string, { total: number; wins: number; winrate: number }>;
  oppOverrideName?: string;
}): MatchBriefing {
  const { state, hm, mapStats, oppOverrideName } = opts;
  const teamOpponent = oppOverrideName?.trim() || hm.oppTeamName?.trim() || "";
  const isTeamMatch = teamOpponent.length > 0;
  const oppLabel = teamOpponent;

  const oppAvgElo =
    hm.opps.length > 0
      ? Math.round(hm.opps.reduce((s, p) => s + (Number.isFinite(p.elo) ? p.elo : 1000), 0) / hm.opps.length)
      : 1000;
  const yourAvgElo =
    hm.allies.length > 0
      ? Math.round(hm.allies.reduce((s, p) => s + (Number.isFinite(p.elo) ? p.elo : 1000), 0) / hm.allies.length)
      : Math.round(Number.isFinite(state.elo) ? state.elo : 1000);

  const seedSource = isTeamMatch ? teamOpponent : hm.opps.map((p) => p.name).join(",");
  const seed = hashSeed(`${seedSource || "mix"}|${state.year}|${hm.allies.length}`);
  const swing = (seed % 15) - 7; // -7..+7 deterministic side identity
  const ctStrengthPct = Math.max(38, Math.min(64, 50 + swing));
  const tStrengthPct = Math.max(38, Math.min(64, 50 - swing));
  const favoredSide: "CT" | "T" | "even" =
    ctStrengthPct - tStrengthPct >= 4 ? "CT" : tStrengthPct - ctStrengthPct >= 4 ? "T" : "even";

  const needle = teamOpponent.toLowerCase();
  let h2hWins = 0;
  let h2hLosses = 0;
  if (isTeamMatch) {
    for (const m of state.recentMatches ?? []) {
      const oppName = (m.enemy ?? "").trim().toLowerCase();
      if (oppName && oppName === needle) {
        if (m.won) h2hWins += 1;
        else h2hLosses += 1;
      }
    }
  }

  const mapIntel: MapVetoIntel[] = (hm.remainingMaps ?? []).map((m) => {
    const stat = mapStats.get(m);
    const played = stat?.total ?? 0;
    const winrate = stat && stat.total > 0 ? stat.winrate : null;
    const rec: "keep" | "ban" | "neutral" =
      winrate === null ? "neutral" : winrate >= 58 ? "keep" : winrate <= 42 ? "ban" : "neutral";
    return {
      map: m,
      bias: MAP_SIDE_BIAS_EXT[m as OfficialMap] ?? "Balanced",
      winrate,
      played,
      rec
    };
  });

  return {
    oppLabel,
    isTeamMatch,
    oppAvgElo,
    yourAvgElo,
    eloDiff: yourAvgElo - oppAvgElo,
    ctStrengthPct,
    tStrengthPct,
    favoredSide,
    h2hWins,
    h2hLosses,
    mapIntel
  };
}
