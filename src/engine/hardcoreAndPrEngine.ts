import { getMonthKey } from "./socialEngine";
import { clamp, formatMoney, getCareerRating } from "./utils";
import type { PlayerState } from "../types/game";

// ── Lot Q / AG: Realism+ Legacy Multiplier ───────────────────────────────────
export function getHardcoreLegacyMultiplier(state: PlayerState): number {
  return state.difficulty === "hard" ? 1.35 : 1.0;
}

// ── Lot S: Image Redemption & Press Conference ───────────────────────────────
export function runImageRedemptionPr(
  state: PlayerState,
  mode: "press_conf" | "charity_stream"
): { ok: boolean; next: PlayerState; reason?: string } {
  if (state.banType || state.ended) return { ok: false, next: state, reason: "Carrière terminée ou bannie." };
  const mk = getMonthKey(state.year, state.month);
  if (state.prRedemptionMonthKey === mk) {
    return { ok: false, next: state, reason: "Action RP déjà effectuée ce mois-ci." };
  }
  if (state.ap < 1) return { ok: false, next: state, reason: "1 AP requis." };
  const cost = mode === "charity_stream" ? 500 : 250;
  if (state.money < cost) return { ok: false, next: state, reason: `${formatMoney(cost)} requis.` };

  const repGain = mode === "charity_stream" ? 5 : 3;
  const suspDrop = mode === "charity_stream" ? 8 : 4;
  const hackDrop = (state.hackusations ?? 0) > 0 ? 1 : 0;

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      prRedemptionMonthKey: mk,
      money: Math.round((state.money - cost) * 100) / 100,
      suspicion: clamp(state.suspicion - suspDrop, 0, 100),
      hackusations: Math.max(0, (state.hackusations ?? 0) - hackDrop),
      fans: state.fans + (mode === "charity_stream" ? 450 : 200),
      stats: { ...state.stats, rep: clamp(state.stats.rep + repGain, 0, 100) }
    }
  };
}

// ── Lot T: Season Summary ────────────────────────────────────────────────────
export interface SeasonSummary {
  year: number;
  elo: number;
  rating: string;
  majorsWon: number;
  mvps: number;
  totalEarned: number;
  difficulty: "normal" | "hard";
}

export function buildSeasonSummary(state: PlayerState): SeasonSummary {
  return {
    year: state.year,
    elo: state.elo,
    rating: getCareerRating(state).toFixed(2),
    majorsWon: state.majorsWon,
    mvps: state.mvps,
    totalEarned: state.totalEarned,
    difficulty: state.difficulty
  };
}
