import { getActiveMapPoolForDate } from "../data/mapPoolsByEra";
import type { Difficulty, PlayerState } from "../types/game";
import { clamp, getCareerRating } from "./utils";

/**
 * LOT AG — Realism+ Difficulty Modifiers (replaces locked Hardcore Ironman).
 */
export const REALISM_PLUS_HOF_MULT = 1.35;

export function getRealismTravelMultiplier(diff: Difficulty): number {
  return diff === "hard" ? 1.25 : 1.0;
}

export function getRealismSalaryPressure(diff: Difficulty): number {
  return diff === "hard" ? 0.92 : 1.0;
}

/**
 * LOT AH — Daily Missions & Streak System.
 */
export type DailyMissionKind = "match" | "workshop" | "train";

function dayKeyOf(state: PlayerState): string {
  return `${state.year}-${state.month + 1}-${state.day}`;
}

export function ensureDailyMissions(state: PlayerState): NonNullable<PlayerState["dailyMissions"]> {
  const dk = dayKeyOf(state);
  if (state.dailyMissions && state.dailyMissions.dayKey === dk) {
    return state.dailyMissions;
  }
  const prev = state.dailyMissions;
  const allClaimedPrev = Boolean(prev && prev.missions.length > 0 && prev.missions.every((m) => m.claimed));
  const nextStreak = prev ? (allClaimedPrev ? prev.streak + 1 : 0) : 0;

  return {
    dayKey: dk,
    streak: nextStreak,
    missions: [
      { id: `${dk}-match`, kind: "match", label: "Jouer 1 match FACEIT / LAN", progress: 0, target: 1, claimed: false, rewardCash: 120, rewardFans: 80 },
      { id: `${dk}-ws`, kind: "workshop", label: "1 session Map Workshop", progress: 0, target: 1, claimed: false, rewardCash: 75, rewardFans: 45 },
      { id: `${dk}-train`, kind: "train", label: "2 entraînements Aim / Démos", progress: 0, target: 2, claimed: false, rewardCash: 90, rewardFans: 60 }
    ]
  };
}

export function progressDailyMission(state: PlayerState, kind: DailyMissionKind, amount = 1): PlayerState {
  const dm = ensureDailyMissions(state);
  const missions = dm.missions.map((m) =>
    m.kind === kind ? { ...m, progress: Math.min(m.target, m.progress + amount) } : m
  );
  return { ...state, dailyMissions: { ...dm, missions } };
}

export function claimDailyMission(
  state: PlayerState,
  missionId: string
): { ok: boolean; next: PlayerState; msg: string } {
  const dm = ensureDailyMissions(state);
  const target = dm.missions.find((m) => m.id === missionId);
  if (!target) return { ok: false, next: state, msg: "Mission introuvable." };
  if (target.claimed) return { ok: false, next: state, msg: "Déjà réclamée." };
  if (target.progress < target.target) return { ok: false, next: state, msg: "Objectif non atteint." };

  const streakBonus = 1 + Math.min(0.5, dm.streak * 0.1);
  const cash = Math.round(target.rewardCash * streakBonus);
  const fans = Math.round(target.rewardFans * streakBonus);
  const missions = dm.missions.map((m) => (m.id === missionId ? { ...m, claimed: true } : m));
  const allClaimed = missions.every((m) => m.claimed);
  const nextStreak = allClaimed ? dm.streak + 1 : dm.streak;

  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money + cash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + cash) * 100) / 100,
      fans: state.fans + fans,
      dailyMissions: { ...dm, missions, streak: nextStreak }
    },
    msg: `🎯 Mission validée (+$${cash}, +${fans} fans${allClaimed ? ` • Streak ${nextStreak}j !` : ""})`
  };
}

/**
 * LOT AI — International Bootcamp & Jetlag Shield (EU / NA / ASIA).
 */
export const INTL_BOOTCAMPS: ReadonlyArray<{
  region: "EU" | "NA" | "ASIA";
  label: string;
  cost: number;
  jetlagShield: number;
  chemBoost: number;
}> = [
  { region: "EU", label: "Bootcamp Europe (Berlin / Cologne)", cost: 450, jetlagShield: 85, chemBoost: 6 },
  { region: "NA", label: "Bootcamp North America (Dallas / LA)", cost: 650, jetlagShield: 90, chemBoost: 7 },
  { region: "ASIA", label: "Bootcamp Asia (Shanghai / Seoul)", cost: 800, jetlagShield: 95, chemBoost: 8 }
];

export function startIntlBootcamp(
  state: PlayerState,
  region: "EU" | "NA" | "ASIA"
): { ok: boolean; next: PlayerState; msg: string } {
  const def = INTL_BOOTCAMPS.find((b) => b.region === region);
  if (!def) return { ok: false, next: state, msg: "Région invalide." };
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.intlBootcamp?.monthKey === mk) {
    return { ok: false, next: state, msg: "Bootcamp international déjà effectué ce mois-ci." };
  }
  const realCost = Math.round(def.cost * getRealismTravelMultiplier(state.difficulty));
  if (state.money < realCost) return { ok: false, next: state, msg: `Budget insuffisant ($${realCost} requis).` };

  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money - realCost) * 100) / 100,
      pracLevel: clamp(state.pracLevel + 10),
      contract: state.contract ? { ...state.contract, trust: clamp(state.contract.trust + def.chemBoost) } : state.contract,
      stats: { ...state.stats, form: clamp(state.stats.form + 5), mental: clamp(state.stats.mental + 3) },
      intlBootcamp: {
        region,
        cost: realCost,
        jetlagShield: def.jetlagShield,
        chemBoost: def.chemBoost,
        monthKey: mk
      }
    },
    msg: `✈️ ${def.label} activé (-$${realCost}, +10% PRAC, +${def.chemBoost} Chimie, Jetlag -${def.jetlagShield}%)`
  };
}

/**
 * LOT AJ — Career Stats Export (CSV / JSON) & Active Duty Map Pool Winrates.
 */
export function computeMapPoolWinrates(
  state: PlayerState
): Array<{ map: string; wins: number; losses: number; total: number; winrate: number }> {
  const pool = getActiveMapPoolForDate(state.year, state.month);
  return pool.map((map) => {
    const s = state.mapStats?.[map] ?? { wins: 0, losses: 0 };
    const total = s.wins + s.losses;
    const winrate = total > 0 ? Math.round((s.wins / total) * 100) : 0;
    return { map, wins: s.wins, losses: s.losses, total, winrate };
  });
}

export function buildCareerStatsJson(state: PlayerState): string {
  const payload = {
    name: state.name,
    origin: state.origin,
    role: state.role,
    difficulty: state.difficulty,
    year: state.year,
    age: state.age,
    elo: state.elo,
    rating: getCareerRating(state),
    matchesPlayed: state.matchesPlayed,
    wins: state.wins,
    majorsWon: state.majorsWon,
    mvps: state.mvps,
    team: state.contract?.teamName ?? state.ownTeam?.name ?? "Free Agent",
    mapPool: computeMapPoolWinrates(state),
    recentMatches: state.recentMatches
  };
  return JSON.stringify(payload, null, 2);
}

function csvCell(raw: string | number): string {
  const normalized = String(raw ?? "").replace(/\r\n|\r|\n/g, " ");
  const neutralized = /^[=+\-@\t]|^\s+[=+\-@\t]/.test(normalized) ? `'${normalized}` : normalized;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildCareerStatsCsv(state: PlayerState): string {
  const header = "Date,Enemy,Map,Won,Score,Rating,EloDelta,Side";
  const rows = state.recentMatches.map((m) =>
    [
      csvCell(m.date),
      csvCell(m.enemy),
      csvCell(m.map),
      csvCell(m.won ? "W" : "L"),
      csvCell(m.score),
      String(Number.isFinite(m.rating) ? m.rating : 0),
      String(Number.isFinite(m.eloDelta) ? m.eloDelta : 0),
      csvCell(m.side)
    ].join(",")
  );
  return [header, ...rows].join("\n");
}
