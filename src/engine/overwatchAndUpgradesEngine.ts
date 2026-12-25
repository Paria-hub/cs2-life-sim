import type { PlayerState } from "../types/game";
import { clamp } from "./utils";

/**
 * LOT AZ — Overwatch Case Review & Integrity Badge.
 */
export function getIntegrityBadge(state: PlayerState): { label: string; tone: "ok" | "gold" | "ko" } {
  if (state.banType || state.suspicion >= 70) return { label: "Flagged", tone: "ko" };
  if (state.suspicion >= 30 || (state.hackusations ?? 0) >= 25) return { label: "Watchlist", tone: "gold" };
  return { label: "Trusted", tone: "ok" };
}

export function reviewOverwatchCase(
  state: PlayerState,
  _verdict: "guilty" | "clean"
): { ok: boolean; next: PlayerState; msg: string } {
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.overwatchMonthKey === mk) {
    return { ok: false, next: state, msg: "Cas Overwatch déjà jugé ce mois-ci." };
  }
  const cash = 150;
  return {
    ok: true,
    next: {
      ...state,
      overwatchMonthKey: mk,
      money: Math.round((state.money + cash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + cash) * 100) / 100,
      suspicion: clamp(state.suspicion - 3, 0, 100),
      stats: {
        ...state.stats,
        rep: clamp(state.stats.rep + 3),
        sense: clamp(state.stats.sense + 1)
      }
    },
    msg: `👁️ Overwatch validé (+$${cash}, +3 Rép, +1 Sense)`
  };
}

/**
 * LOT BA — Gaming House Upgrades & Monthly Passive Bonuses.
 */
export interface GamingHouseUpgradeDef {
  id: "subtick_srv" | "gym_kine" | "data_analyst";
  name: string;
  cost: number;
  desc: string;
  pracBonus: number;
  formBonus: number;
  healthBonus: number;
}

export const GAMING_HOUSE_UPGRADES: readonly GamingHouseUpgradeDef[] = [
  { id: "subtick_srv", name: "Serveur Privé Subtick", cost: 900, desc: "+3% PRAC/mois", pracBonus: 3, formBonus: 0, healthBonus: 0 },
  { id: "gym_kine", name: "Salle Sport & Kiné", cost: 1400, desc: "+3 Forme & +3 Santé/mois", pracBonus: 0, formBonus: 3, healthBonus: 3 },
  { id: "data_analyst", name: "Analyste Data & Anti-Strat", cost: 2200, desc: "+4% PRAC & +2 Forme/mois", pracBonus: 4, formBonus: 2, healthBonus: 0 }
];

export function buyGamingHouseUpgrade(
  state: PlayerState,
  upgradeId: GamingHouseUpgradeDef["id"]
): { ok: boolean; next: PlayerState; msg: string } {
  const def = GAMING_HOUSE_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return { ok: false, next: state, msg: "Amélioration introuvable." };
  const owned = state.gamingHouseUpgrades ?? [];
  if (owned.includes(def.id)) return { ok: false, next: state, msg: "Déjà installée." };
  if (state.money < def.cost) return { ok: false, next: state, msg: `Budget insuffisant ($${def.cost} requis).` };

  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money - def.cost) * 100) / 100,
      gamingHouseUpgrades: [...owned, def.id]
    },
    msg: `🏢 Gaming House : ${def.name} installée (-$${def.cost})`
  };
}

export function tickGamingHouseUpgradesMonthly(state: PlayerState): { next: PlayerState; log: string | null } {
  const owned = state.gamingHouseUpgrades ?? [];
  if (owned.length === 0) return { next: state, log: null };
  let prac = 0;
  let form = 0;
  let health = 0;
  for (const id of owned) {
    const def = GAMING_HOUSE_UPGRADES.find((u) => u.id === id);
    if (!def) continue;
    prac += def.pracBonus;
    form += def.formBonus;
    health += def.healthBonus;
  }
  return {
    next: {
      ...state,
      pracLevel: clamp(state.pracLevel + prac),
      stats: {
        ...state.stats,
        form: clamp(state.stats.form + form),
        health: clamp(state.stats.health + health)
      }
    },
    log: `🏢 Gaming House (+${prac}% PRAC, +${form} Forme, +${health} Santé)`
  };
}

/**
 * LOT BB — Trophy Cabinet Summary.
 */
export function buildTrophyCabinetSummary(state: PlayerState): {
  majors: number;
  sTier: number;
  mvps: number;
  coachAwards: number;
  pickemCoins: number;
  grandSlamWins: number;
  namedMvpCount: number;
} {
  return {
    majors: state.majorsWon,
    sTier: state.sTierWins,
    mvps: state.mvps,
    coachAwards: state.coachAwards ?? 0,
    pickemCoins: (state.pickemMedals ?? []).length,
    grandSlamWins: state.grandSlamWins ?? 0,
    namedMvpCount: (state.namedMvpMedals ?? []).length
  };
}
