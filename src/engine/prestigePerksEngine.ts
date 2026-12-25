import { getPrestigePoints, spendPrestigePoints } from "../data/creatorData";
import type { PlayerState } from "../types/game";

const PERKS_KEY = "cs2_life_sim_perks_v1";

export type PrestigePerkId = "perk_aim" | "perk_clutch" | "perk_media";

export interface PrestigePerkDef {
  id: PrestigePerkId;
  name: string;
  cost: number;
  desc: string;
}

export const PRESTIGE_PERKS: readonly PrestigePerkDef[] = [
  { id: "perk_aim", name: "Aim Muscle Memory", cost: 250, desc: "+2 Aim permanent en nouvelle carrière" },
  { id: "perk_clutch", name: "Ice in Veins", cost: 300, desc: "+2 Clutch permanent en nouvelle carrière" },
  { id: "perk_media", name: "Star Power", cost: 350, desc: "+15% Fans gagnés sur les récompenses" }
];

export function loadUnlockedPerks(): PrestigePerkId[] {
  try {
    const raw = localStorage.getItem(PERKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is PrestigePerkId => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function unlockPrestigePerk(id: PrestigePerkId): { ok: boolean; perks: PrestigePerkId[]; msg: string } {
  const def = PRESTIGE_PERKS.find((p) => p.id === id);
  if (!def) return { ok: false, perks: loadUnlockedPerks(), msg: "Perk introuvable." };
  const current = loadUnlockedPerks();
  if (current.includes(id)) return { ok: false, perks: current, msg: "Déjà débloqué." };
  if (getPrestigePoints() < def.cost || !spendPrestigePoints(def.cost)) {
    return { ok: false, perks: current, msg: `${def.cost} Prestige requis.` };
  }
  const next = [...current, id];
  try { localStorage.setItem(PERKS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return { ok: true, perks: next, msg: `✨ Perk débloqué : ${def.name}` };
}

/**
 * LOT BU — FACEIT / Matchmaking Trust Factor.
 */
export function getTrustFactorStatus(state: PlayerState): {
  label: "Green Trust" | "Yellow Trust" | "Red Trust";
  tone: "ok" | "gold" | "ko";
} {
  if (state.banType || state.suspicion >= 60 || (state.hackusations ?? 0) >= 50) {
    return { label: "Red Trust", tone: "ko" };
  }
  if (state.suspicion >= 25 || (state.hackusations ?? 0) >= 20 || state.tiltLevel >= 75) {
    return { label: "Yellow Trust", tone: "gold" };
  }
  return { label: "Green Trust", tone: "ok" };
}
