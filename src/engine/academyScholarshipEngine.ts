import { getEraSpotlight } from "../data/eraSpotlight";
import type { PlayerState } from "../types/game";
import { clamp, getCareerRating } from "./utils";

/**
 * LOT BM — Academy Youth Scholarship Bonus ($200/month when trust >= 75 & matches >= 5).
 */
export function claimAcademyScholarship(
  state: PlayerState
): { ok: boolean; next: PlayerState; msg: string } {
  const acad = state.academy;
  if (!acad) return { ok: false, next: state, msg: "Académie requise." };
  if (acad.trust < 75) return { ok: false, next: state, msg: "Confiance ≥ 75 requise." };
  if (state.matchesPlayed < 5) return { ok: false, next: state, msg: "5 matchs minimum requis." };

  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.academyBonusMonthKey === mk) {
    return { ok: false, next: state, msg: "Bourse déjà réclamée ce mois-ci." };
  }
  const bonus = 200;
  return {
    ok: true,
    next: {
      ...state,
      academyBonusMonthKey: mk,
      money: Math.round((state.money + bonus) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + bonus) * 100) / 100,
      stats: { ...state.stats, mental: clamp(state.stats.mental + 1) }
    },
    msg: `🎓 Bourse Académie (+$${bonus}, +1 Mental)`
  };
}

/**
 * LOT BN — Compare Player vs Era Top 3 Legends.
 */
export function getEraLegendsComparison(state: PlayerState): {
  eraTitle: string;
  playerRating: number;
  top1Name: string;
  top1Rating: number;
  beatsTop1: boolean;
} {
  const spot = getEraSpotlight(state.year);
  const top1 = spot.top3[0];
  const playerRating = getCareerRating(state);
  return {
    eraTitle: spot.subtitle,
    playerRating,
    top1Name: top1.name,
    top1Rating: top1.rating,
    beatsTop1: playerRating >= top1.rating
  };
}
