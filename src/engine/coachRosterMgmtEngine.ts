import type { PlayerState } from "../types/game";
import { getCareerRating } from "./utils";

/**
 * LOT BD — Org Roster Management (Release / Sell player to treasury).
 */
export function releaseOrgRosterMember(
  state: PlayerState,
  memberId: string
): { ok: boolean; next: PlayerState; msg: string } {
  const own = state.ownTeam;
  if (!own || !own.org) return { ok: false, next: state, msg: "Structure requise." };
  const target = own.members.find((m) => m.id === memberId);
  if (!target) return { ok: false, next: state, msg: "Joueur introuvable dans le roster." };
  if (own.members.length <= 1) return { ok: false, next: state, msg: "Impossible de libérer le dernier joueur." };

  const transferFee = 250;
  return {
    ok: true,
    next: {
      ...state,
      ownTeam: {
        ...own,
        members: own.members.filter((m) => m.id !== memberId),
        org: {
          ...own.org,
          treasury: Math.round((own.org.treasury + transferFee) * 100) / 100
        }
      }
    },
    msg: `💼 ${target.name} transféré (+$${transferFee} Trésorerie Structure)`
  };
}

/**
 * LOT BE — Advanced Career Metrics.
 */
export function computeAdvancedCareerMetrics(state: PlayerState): {
  winratePct: number;
  avgEloDelta: number;
  bestStreak: number;
  rating: number;
} {
  const winratePct = state.matchesPlayed > 0 ? Math.round((state.wins / state.matchesPlayed) * 100) : 0;
  const recent = state.recentMatches ?? [];
  const avgEloDelta = recent.length > 0
    ? Math.round((recent.reduce((acc, m) => acc + m.eloDelta, 0) / recent.length) * 10) / 10
    : 0;
  const bestStreak = state.careerRecords?.bestWinStreak ?? 0;
  return {
    winratePct,
    avgEloDelta,
    bestStreak,
    rating: getCareerRating(state)
  };
}

/**
 * LOT BF — Early Pro Contract Extension (+12 months, +15% salary).
 */
export function triggerEarlyContractExtension(
  state: PlayerState
): { ok: boolean; next: PlayerState; msg: string } {
  const c = state.contract;
  if (!c) return { ok: false, next: state, msg: "Aucun contrat actif." };
  if (c.monthsLeft > 6) return { ok: false, next: state, msg: "Disponible à ≤ 6 mois de la fin du contrat." };
  const rating = getCareerRating(state);
  if (state.stats.rep < 35 && rating < 1.05) {
    return { ok: false, next: state, msg: "Réputation ≥ 35 ou Rating ≥ 1.05 requis pour prolonger." };
  }
  const newSalary = Math.round(c.salary * 1.15);
  return {
    ok: true,
    next: {
      ...state,
      contract: {
        ...c,
        salary: newSalary,
        monthsLeft: c.monthsLeft + 12,
        yearsTotal: c.yearsTotal + 1
      }
    },
    msg: `✍️ Contrat prolongé +12 mois (${c.teamName} • $${newSalary}/mois)`
  };
}
