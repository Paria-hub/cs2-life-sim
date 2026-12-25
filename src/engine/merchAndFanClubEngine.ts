import type { MatchRecord, PlayerState } from "../types/game";

/**
 * LOT BH — Team & Player Merch Drop (Jersey / Mousepad).
 */
export function dropTeamMerchBatch(
  state: PlayerState
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.fans < 5000 && !state.ownTeam?.org) {
    return { ok: false, next: state, msg: "5 000 fans ou une Structure requise." };
  }
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.merchMonthKey === mk) {
    return { ok: false, next: state, msg: "Drop Merch déjà effectué ce mois-ci." };
  }
  const profit = Math.min(1800, 120 + Math.floor(state.fans / 120));
  return {
    ok: true,
    next: {
      ...state,
      merchMonthKey: mk,
      money: Math.round((state.money + profit) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + profit) * 100) / 100,
      fans: state.fans + 150
    },
    msg: `👕 Drop Merch (Maillots & Tapis) : +$${profit}, +150 fans`
  };
}

/**
 * LOT BI — VIP Fan Club Monthly Subscriptions.
 */
export function activateVipFanClub(
  state: PlayerState
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.vipFanClub) return { ok: false, next: state, msg: "Fan Club VIP déjà actif." };
  if (state.fans < 10000) return { ok: false, next: state, msg: "10 000 fans requis pour le Fan Club VIP." };
  return {
    ok: true,
    next: { ...state, vipFanClub: true },
    msg: "🌟 Fan Club VIP activé ! Revenus mensuels récurrents débloqués."
  };
}

export function tickVipFanClubMonthly(state: PlayerState): { next: PlayerState; log: string | null } {
  if (!state.vipFanClub) return { next: state, log: null };
  const payout = Math.min(600, 150 + Math.floor(state.fans / 500));
  return {
    next: {
      ...state,
      money: Math.round((state.money + payout) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + payout) * 100) / 100
    },
    log: `🌟 Fan Club VIP : +$${payout} abonnements`
  };
}

/**
 * LOT BJ — Recent Matches Filter Helper.
 */
export function filterRecentMatches(
  state: PlayerState,
  outcome: "all" | "W" | "L"
): MatchRecord[] {
  const list = state.recentMatches ?? [];
  if (outcome === "all") return list;
  return list.filter((m) => (outcome === "W" ? m.won : !m.won));
}
