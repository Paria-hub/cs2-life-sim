import type { PlayerState, RoleId, Stats } from "../types/game";
import { clamp, getCareerRating } from "./utils";

export const COACH_UNLOCK_STORAGE_KEY = "cs2_life_sim_coach_unlocked";

export interface AgeStatCaps {
  stage: "prime" | "veteran" | "decline";
  aim: number;
  clutch: number;
  form: number;
  energy: number;
  sense: number;
  mental: number;
}

/**
 * Irreversible age stat ceiling:
 * - < 30: Peak (all 100)
 * - 30-33: Gradual veteran mechanical decline (Sense/Mental stay 100)
 * - 34+: Steep decline forcing a realistic retirement
 */
export function getAgeStatCaps(age: number): AgeStatCaps {
  if (age < 30) {
    return { stage: "prime", aim: 100, clutch: 100, form: 100, energy: 100, sense: 100, mental: 100 };
  }
  if (age <= 33) {
    const years = age - 29;
    return {
      stage: "veteran",
      aim: clamp(100 - years * 3, 75, 100),
      clutch: clamp(100 - Math.round(years * 2.5), 78, 100),
      form: clamp(100 - years * 3, 75, 100),
      energy: clamp(100 - years * 2, 82, 100),
      sense: 100,
      mental: 100
    };
  }
  const steep = age - 33;
  return {
    stage: "decline",
    aim: clamp(88 - steep * 7, 35, 88),
    clutch: clamp(90 - steep * 6, 38, 90),
    form: clamp(88 - steep * 7, 35, 88),
    energy: clamp(92 - steep * 5, 48, 92),
    sense: 100,
    mental: 100
  };
}

export function getEloStatCap(elo: number): number {
  const safeElo = Number.isFinite(elo) ? elo : 1000;
  if (safeElo < 1200) return 68;
  if (safeElo < 1500) return 75;
  if (safeElo < 1800) return 82;
  if (safeElo < 2001) return 88;
  if (safeElo < 2500) return 94;
  return 100;
}

export function clampStatsToEloCap(stats: Stats, elo: number, prevStats?: Stats): Stats {
  const cap = getEloStatCap(elo);
  const capStat = (key: "aim" | "clutch" | "sense") => {
    const val = stats[key];
    const prev = prevStats?.[key];
    const effectiveMax = prev !== undefined && prev > cap ? prev : cap;
    return clamp(val, 0, effectiveMax);
  };
  return {
    ...stats,
    aim: capStat("aim"),
    clutch: capStat("clutch"),
    sense: capStat("sense")
  };
}

export function clampStatsToAgeCaps(stats: Stats, age: number): Stats {
  const caps = getAgeStatCaps(age);
  return {
    ...stats,
    aim: clamp(stats.aim, 0, caps.aim),
    clutch: clamp(stats.clutch, 0, caps.clutch),
    form: clamp(stats.form, 0, caps.form),
    energy: clamp(stats.energy, 0, caps.energy),
    sense: clamp(stats.sense, 0, caps.sense),
    mental: clamp(stats.mental, 0, caps.mental)
  };
}

export function applyYearlyAgeDecline(stats: Stats, newAge: number): { stats: Stats; log: string | null } {
  if (newAge < 30) return { stats, log: null };
  const isSteep = newAge >= 34;
  const aimLoss = isSteep ? 6 : 2;
  const clutchLoss = isSteep ? 5 : 2;
  const formLoss = isSteep ? 5 : 2;
  const senseBonus = isSteep ? 1 : 2;

  const next = clampStatsToAgeCaps(
    {
      ...stats,
      aim: stats.aim - aimLoss,
      clutch: stats.clutch - clutchLoss,
      form: stats.form - formLoss,
      sense: stats.sense + senseBonus
    },
    newAge
  );
  const caps = getAgeStatCaps(newAge);
  const log = isSteep
    ? `⏳ Gros déclin (${newAge} ans) : réflexes en chute irréversible (Plafond Aim ${caps.aim}, Clutch ${caps.clutch}, Forme ${caps.form}). Pense à la retraite !`
    : `🕰️ Âge vétéran (${newAge} ans) : léger déclin mécanique (Plafond Aim ${caps.aim}), mais +${senseBonus} Sense.`;
  return { stats: next, log };
}

const REGION_BASE_LIVING: Record<string, number> = {
  FR: 180,
  DK: 210,
  SE: 200,
  PL: 130,
  BR: 110,
  RU: 120
};

export function getMonthlyLivingCost(origin: string, proSalary: number): number {
  const base = REGION_BASE_LIVING[origin] ?? 160;
  // Lifestyle scales moderately once earning a real pro salary
  const lifestyle = proSalary >= 3000 ? Math.round(proSalary * 0.14) : proSalary >= 1200 ? Math.round(proSalary * 0.08) : 0;
  return base + lifestyle;
}

export function getRoleTrainingBonus(role: RoleId): { stat: keyof Pick<Stats, "aim" | "sense" | "clutch" | "form" | "mental">; label: string } {
  switch (role) {
    case "AWPer": return { stat: "aim", label: "+1 Aim (AWPer)" };
    case "IGL": return { stat: "sense", label: "+1 Sense (IGL)" };
    case "Lurker": return { stat: "clutch", label: "+1 Clutch (Lurker)" };
    case "Entry": return { stat: "form", label: "+1 Forme (Entry)" };
    case "Support": return { stat: "mental", label: "+1 Mental (Support)" };
  }
}

export function calcMaxBetStake(money: number): number {
  if (money < 50) return 0;
  const half = Math.floor((money * 0.5) / 50) * 50;
  return clamp(half, 50, 500);
}

export interface HofObjective {
  id: string;
  label: string;
  current: string;
  target: string;
  done: boolean;
}

export function checkHofObjectives(state: PlayerState): {
  objectives: HofObjective[];
  allDone: boolean;
  doneCount: number;
  total: number;
} {
  const rating = getCareerRating(state);
  const objectives: HofObjective[] = [
    { id: "majors", label: "Major remporté", current: `${state.majorsWon}`, target: "1+", done: state.majorsWon >= 1 },
    { id: "mvps", label: "Médaille MVP HLTV", current: `${state.mvps}`, target: "1+", done: state.mvps >= 1 },
    { id: "stier", label: "Trophées S-Tier", current: `${state.sTierWins}`, target: "2+", done: state.sTierWins >= 2 },
    { id: "rating", label: "Rating carrière", current: rating.toFixed(2), target: "1.10+", done: rating >= 1.1 },
    { id: "matches", label: "Matchs disputés", current: `${state.matchesPlayed}`, target: "30+", done: state.matchesPlayed >= 30 }
  ];
  const doneCount = objectives.filter((o) => o.done).length;
  return { objectives, allDone: doneCount === objectives.length, doneCount, total: objectives.length };
}

export function isCoachRoleUnlocked(): boolean {
  try {
    return localStorage.getItem(COACH_UNLOCK_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function unlockCoachRole(): void {
  try {
    localStorage.setItem(COACH_UNLOCK_STORAGE_KEY, "1");
  } catch { /* ignore */ }
}
