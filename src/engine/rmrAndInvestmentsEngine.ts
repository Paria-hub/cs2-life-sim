import { getMonthKey } from "./socialEngine";
import { clamp, formatMoney, rand } from "./utils";
import type { PlayerState } from "../types/game";

export type RealEstateId = "apartment" | "gaming_house" | "cybercafe";

export interface RealEstateDef {
  id: RealEstateId;
  name: string;
  cost: number;
  monthlyIncome: number;
  energyBonus: number;
  desc: string;
}

export const REAL_ESTATE_DEFS: readonly RealEstateDef[] = [
  { id: "apartment", name: "Appartement Pro", cost: 18000, monthlyIncome: 150, energyBonus: 5, desc: "+150 $/m économisés, +5 ⚡/mois" },
  { id: "cybercafe", name: "Cybercafé / Académie", cost: 35000, monthlyIncome: 550, energyBonus: 0, desc: "+550 $/m revenu passif, vivier jeunes" },
  { id: "gaming_house", name: "Gaming House T1", cost: 65000, monthlyIncome: 400, energyBonus: 12, desc: "+400 $/m, +12 ⚡/mois, +4 PRAC" }
];

export function canPlayOpenQualifier(state: PlayerState): { ok: boolean; reason: string } {
  const hasTeam = Boolean(state.contract || state.academy || state.ownTeam || state.customTeam.members.length >= 4);
  if (hasTeam && state.elo >= 1800) return { ok: true, reason: "" };
  return { ok: false, reason: "Équipe 5/5 (ou contrat) ET ≥ 1 800 Elo requis." };
}

export function playOpenQualifierMatch(state: PlayerState): {
  ok: boolean;
  won: boolean;
  next: PlayerState;
  reason?: string;
} {
  if (state.banType || state.ended) return { ok: false, won: false, next: state, reason: "Carrière terminée ou bannie." };
  const elig = canPlayOpenQualifier(state);
  if (!elig.ok) return { ok: false, won: false, next: state, reason: elig.reason };
  if (state.ap < 1) return { ok: false, won: false, next: state, reason: "1 AP requis." };

  const halfYearKey = `${state.year}-H${state.month < 6 ? 1 : 2}`;
  const cur = state.openQualifierState?.halfYearKey === halfYearKey
    ? state.openQualifierState
    : { id: `oq-${halfYearKey}`, halfYearKey, wins: 0, losses: 0, qualified: false, eliminated: false };

  if (cur.qualified) return { ok: false, won: false, next: state, reason: "Déjà qualifié pour le Major ce semestre !" };
  if (cur.eliminated) return { ok: false, won: false, next: state, reason: "Éliminé de l'Open Qualifier ce semestre." };

  const stratBonus = (state.stratbook?.reduce((s, st) => s + st.level, 0) ?? 0) * 0.015;
  const bo1UpsetRisk = cur.wins < 2 && state.pracLevel < 40 ? -0.1 : 0;
  const winProb = clamp(0.5 + (state.elo - 1600) / 1800 + (state.pracLevel - 40) * 0.003 + stratBonus + bo1UpsetRisk, 0.25, 0.84);
  const won = Math.random() < winProb;

  const wins = cur.wins + (won ? 1 : 0);
  const losses = cur.losses + (won ? 0 : 1);
  const qualified = wins >= 3;
  const eliminated = losses >= 2;

  return {
    ok: true,
    won,
    next: {
      ...state,
      ap: state.ap - 1,
      fans: state.fans + (qualified ? 1200 : won ? 180 : 30),
      openQualifierState: { ...cur, wins, losses, qualified, eliminated }
    }
  };
}

export function canRunMajorMediaDay(state: PlayerState): { ok: boolean; reason: string } {
  if (Boolean(state.contract && state.contract.tier <= 2) || Boolean(state.activeMajorBracket)) return { ok: true, reason: "" };
  return { ok: false, reason: "Pro T1/T2 ou Major Bracket actif requis." };
}

export function runMajorMediaDay(state: PlayerState): { ok: boolean; next: PlayerState; reason?: string } {
  const elig = canRunMajorMediaDay(state);
  if (!elig.ok) return { ok: false, next: state, reason: elig.reason };
  const mk = getMonthKey(state.year, state.month);
  if (state.mediaDayMonthKey === mk) return { ok: false, next: state, reason: "Media Day déjà effectué ce mois." };
  if (state.ap < 1) return { ok: false, next: state, reason: "1 AP requis." };
  if (state.stats.energy < 10) return { ok: false, next: state, reason: "10 ⚡ requis." };

  const fansGain = rand(600, 1200);
  const boostedStickers = (state.majorStickers ?? []).map((st, idx) =>
    idx === 0 && st.monthsLeft > 0 ? { ...st, passiveIncome: Math.min(900, st.passiveIncome + 50) } : st
  );

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      mediaDayMonthKey: mk,
      fans: state.fans + fansGain,
      majorStickers: boostedStickers,
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy - 10, 0, 100),
        rep: clamp(state.stats.rep + 2, 0, 100)
      }
    }
  };
}

export function buyRealEstate(state: PlayerState, id: RealEstateId): { ok: boolean; next: PlayerState; reason?: string } {
  const def = REAL_ESTATE_DEFS.find((r) => r.id === id);
  if (!def) return { ok: false, next: state, reason: "Bien inconnu." };
  const owned = state.ownedRealEstate ?? [];
  if (owned.includes(id)) return { ok: false, next: state, reason: "Bien déjà acquis." };
  if (state.money < def.cost) return { ok: false, next: state, reason: `Requiert ${formatMoney(def.cost)}.` };

  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money - def.cost) * 100) / 100,
      ownedRealEstate: [...owned, id]
    }
  };
}

export function tickRealEstateMonthly(state: PlayerState): { next: PlayerState; income: number; log: string | null } {
  const owned = state.ownedRealEstate ?? [];
  if (owned.length === 0) return { next: state, income: 0, log: null };

  let income = 0;
  let energyBonus = 0;
  let pracBonus = 0;
  for (const id of owned) {
    const def = REAL_ESTATE_DEFS.find((r) => r.id === id);
    if (!def) continue;
    income += def.monthlyIncome;
    energyBonus += def.energyBonus;
    if (id === "gaming_house") pracBonus += 4;
  }

  return {
    next: {
      ...state,
      money: Math.round((state.money + income) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + income) * 100) / 100,
      pracLevel: clamp(state.pracLevel + pracBonus, 0, 100),
      stats: { ...state.stats, energy: clamp(state.stats.energy + energyBonus, 0, 100) }
    },
    income,
    log: `🏠 Revenus Immobilier / Gaming House : +${formatMoney(income)}${energyBonus > 0 ? ` (+${energyBonus} ⚡)` : ""}`
  };
}
