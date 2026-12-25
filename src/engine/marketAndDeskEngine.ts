import { getEraTeams } from "../data/gameData";
import { getMonthKey } from "./socialEngine";
import { clamp, computeEraSalaryMultiplier, rand } from "./utils";
import type { PlayerState } from "../types/game";

// ── Lot Y: Dynamic Steam Skin Market ─────────────────────────────────────────
export function tickSkinMarketMonthly(state: PlayerState): { next: PlayerState; index: number; trend: "up" | "down" | "flat" } {
  const isPreMajor = state.month === 3 || state.month === 4 || state.month === 9 || state.month === 10;
  const isSteamSale = state.month === 5 || state.month === 11;
  const delta = isPreMajor ? rand(3, 8) / 100 : isSteamSale ? -rand(4, 8) / 100 : rand(-4, 5) / 100;
  const prev = state.skinMarketIndex ?? 1.0;
  const nextIndex = Number(clamp(prev + delta, 0.84, 1.18).toFixed(2));
  const trend: "up" | "down" | "flat" = nextIndex > prev + 0.01 ? "up" : nextIndex < prev - 0.01 ? "down" : "flat";
  return {
    next: { ...state, skinMarketIndex: nextIndex },
    index: nextIndex,
    trend
  };
}

export function getSkinMarketSellPrice(baseValue: number, marketIndex = 1.0): number {
  return Math.max(0.05, Math.round(baseValue * clamp(marketIndex, 0.84, 1.18) * 100) / 100);
}

// ── Lot Z: Analyst / Caster Desk Career ──────────────────────────────────────
export function joinCasterDesk(
  state: PlayerState,
  role: "Analyst" | "Caster"
): { ok: boolean; next: PlayerState; reason?: string } {
  if (state.banType) return { ok: false, next: state, reason: "Les joueurs bannis ne sont pas éligibles au Desk." };
  if (state.casterDesk?.active) return { ok: false, next: state, reason: "Déjà membre du Desk." };
  if (state.age < 26 && state.majorsWon === 0 && !state.ended && state.fans < 15000) {
    return { ok: false, next: state, reason: "Requiert 26+ ans, ou 1 Major, ou 15 000+ fans." };
  }
  const salary = role === "Caster" ? 1600 : 1900;
  return {
    ok: true,
    next: {
      ...state,
      casterDesk: {
        active: true,
        role,
        salary,
        broadcastsMonth: 0,
        monthKey: getMonthKey(state.year, state.month)
      }
    }
  };
}

export function broadcastDeskMatch(state: PlayerState): { ok: boolean; next: PlayerState; cash: number; reason?: string } {
  const desk = state.casterDesk;
  if (!desk?.active) return { ok: false, next: state, cash: 0, reason: "Rejoins d'abord le Desk." };
  const mk = getMonthKey(state.year, state.month);
  const used = desk.monthKey === mk ? desk.broadcastsMonth : 0;
  if (used >= 3) return { ok: false, next: state, cash: 0, reason: "Cap mensuel de 3 broadcasts atteint." };
  if (state.ap < 1) return { ok: false, next: state, cash: 0, reason: "1 AP requis." };

  const cash = Math.round(desk.salary / 3);
  return {
    ok: true,
    cash,
    next: {
      ...state,
      ap: state.ap - 1,
      money: Math.round((state.money + cash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + cash) * 100) / 100,
      fans: state.fans + rand(120, 260),
      stats: { ...state.stats, rep: clamp(state.stats.rep + 1, 0, 100) },
      casterDesk: { ...desk, broadcastsMonth: used + 1, monthKey: mk }
    }
  };
}

// ── Lot AA: Academy 3-Month Loan to Tier 2 ───────────────────────────────────
export function requestAcademyLoan(state: PlayerState): { ok: boolean; next: PlayerState; reason?: string } {
  if (!state.academy) return { ok: false, next: state, reason: "Réservé aux joueurs sous contrat Académie." };
  if (state.academyLoan) return { ok: false, next: state, reason: "Prêt déjà en cours." };
  if (state.elo < 1850) return { ok: false, next: state, reason: "1850+ Elo requis pour un prêt Tier 2." };

  const t2Teams = getEraTeams(state.year).filter((t) => t.tier === 2);
  const dest = t2Teams[rand(0, Math.max(0, t2Teams.length - 1))];
  if (!dest) return { ok: false, next: state, reason: "Aucune équipe T2 disponible." };

  return {
    ok: true,
    next: {
      ...state,
      academyLoan: { teamName: dest.name, tier: 2, monthsLeft: 3, salary: Math.round(1350 * computeEraSalaryMultiplier(state.year)) }
    }
  };
}

export function tickAcademyLoanMonthly(state: PlayerState): { next: PlayerState; log: string | null } {
  const loan = state.academyLoan;
  if (!loan) return { next: state, log: null };
  const nextMonths = loan.monthsLeft - 1;
  return {
    next: {
      ...state,
      money: Math.round((state.money + loan.salary) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + loan.salary) * 100) / 100,
      academyLoan: nextMonths > 0 ? { ...loan, monthsLeft: nextMonths } : null
    },
    log: nextMonths > 0
      ? `📋 Prêt T2 (${loan.teamName}) : +${loan.salary} $ (${nextMonths}m restants).`
      : `📋 Fin du prêt T2 chez ${loan.teamName} (+${loan.salary} $).`
  };
}
