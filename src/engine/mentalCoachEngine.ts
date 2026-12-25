import type { PlayerState } from "../types/game";
import { clamp } from "./utils";

/**
 * LOT BX — Esports Psychologist / Mental Reset Session (1x/month).
 */
export function runMentalResetSession(
  state: PlayerState
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.ap < 1) return { ok: false, next: state, msg: "1 AP requis." };
  const cost = 120;
  if (state.money < cost) return { ok: false, next: state, msg: `Budget insuffisant ($${cost} requis).` };
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.mentalResetMonthKey === mk) {
    return { ok: false, next: state, msg: "Séance psy déjà effectuée ce mois-ci." };
  }
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      mentalResetMonthKey: mk,
      money: Math.round((state.money - cost) * 100) / 100,
      tiltLevel: Math.max(0, state.tiltLevel - 30),
      stats: {
        ...state.stats,
        mental: clamp(state.stats.mental + 3),
        form: clamp(state.stats.form + 2)
      }
    },
    msg: "🧘 Séance Psychologue Esport : -30 Tilt, +3 Mental, +2 Forme"
  };
}

/**
 * LOT BY — National Elo Ladder Rank by Origin Country.
 */
export function getNationalEloRank(state: PlayerState): { country: string; rankLabel: string } {
  const elo = state.elo;
  const rankLabel =
    elo >= 2900
      ? "#1 National"
      : elo >= 2500
        ? "Top 5 National"
        : elo >= 2100
          ? "Top 15 National"
          : elo >= 1650
            ? "Top 50 National"
            : "Top 250 National";
  return { country: state.origin, rankLabel };
}
