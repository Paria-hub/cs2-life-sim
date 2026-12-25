import { isRealHltvPro, PRO_PLAYERS } from "../data/gameData";
import type { PlayerState, ProPlayerDef, RoleId } from "../types/game";
import { clamp, rand } from "./utils";

export type EncounterSource = "faceit" | "esea" | "prac" | "lan" | "tournoi";

export function getMonthKey(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

/**
 * Diminishing Returns curve: affinity becomes harder to push as friendship deepens.
 * - 0..29  -> +10
 * - 30..69 -> +6
 * - 70..100 -> +3
 */
export function calcAffinityGain(currentAffinity: number): number {
  const safe = clamp(currentAffinity, -100, 100);
  if (safe < 30) return 10;
  if (safe < 70) return 6;
  return 3;
}

/**
 * Returns whether the player can interact (Duo / Clash) with a pro this month.
 */
export function canInteractWithPro(
  state: PlayerState,
  proId: string
): { allowed: boolean; reason: "ok" | "locked" | "cooldown" | "no_ap" | "no_energy" } {
  const met = state.metPros?.[proId];
  if (!met) return { allowed: false, reason: "locked" };
  const key = getMonthKey(state.year, state.month);
  if (met.lastActionMonthKey === key) return { allowed: false, reason: "cooldown" };
  if (state.ap < 1) return { allowed: false, reason: "no_ap" };
  if (state.stats.energy < 8) return { allowed: false, reason: "no_energy" };
  return { allowed: true, reason: "ok" };
}

/**
 * Returns the unlock requirement hint for a locked pro player.
 */
export function getProUnlockHint(pro: ProPlayerDef): string {
  if (pro.baseRating >= 1.25) return "Croise-le en Tournoi T1, LAN ou ≥ 2800 Elo";
  if (pro.baseRating >= 1.15) return "Croise-le en ESEA, Pracc ou ≥ 2300 Elo";
  return "Croise-le sur FACEIT (≥ 1800 Elo) ou en LAN";
}

/**
 * Weighted RNG encounter roll after a match/session (FACEIT, ESEA, Pracc, LAN, Tournoi).
 * Can unlock a new era-eligible pro player AND generate a similarly-rated FACEIT/ESEA friend candidate.
 */
export function rollPostMatchEncounter(
  state: PlayerState,
  source: EncounterSource
): {
  unlockedPro: ProPlayerDef | null;
  newFriend: NonNullable<PlayerState["friendPool"]>[number] | null;
} {
  const metPros = state.metPros ?? {};
  const eligibleLocked = PRO_PLAYERS.filter(
    (p) =>
      isRealHltvPro(p) &&
      state.year >= p.eraStart &&
      state.year <= p.eraEnd &&
      !metPros[p.id]
  );

  // Source + Elo/Rep based unlock chance
  const baseChance =
    source === "tournoi" ? 0.52 :
    source === "lan" ? 0.42 :
    source === "prac" ? 0.35 :
    source === "esea" ? 0.24 : 0.14;
  const eloBonus = clamp((state.elo - 1600) / 4000, 0, 0.25);
  const repBonus = clamp(state.stats.rep / 400, 0, 0.12);
  const chance = clamp(baseChance + eloBonus + repBonus, 0.08, 0.78);

  let unlockedPro: ProPlayerDef | null = null;
  if (eligibleLocked.length > 0 && Math.random() < chance) {
    // Lower-rated pros are easier to encounter early; legends require higher Elo/LAN
    const pool = eligibleLocked.filter((p) => {
      if (p.baseRating >= 1.25) return state.elo >= 2500 || source === "tournoi" || source === "lan";
      if (p.baseRating >= 1.15) return state.elo >= 2000 || source !== "faceit";
      return true;
    });
    const pickPool = pool.length > 0 ? pool : eligibleLocked;
    unlockedPro = pickPool[rand(0, pickPool.length - 1)] ?? null;
  }

  let newFriend: NonNullable<PlayerState["friendPool"]>[number] | null = null;
  if ((source === "faceit" || source === "esea") && (state.friendPool?.length ?? 0) < 16 && Math.random() < 0.55) {
    const names = ["Kairo", "Nox", "Vex", "Luka", "Soren", "Ryn", "Dax", "Milo", "Taro", "Zeno", "Flyn", "Bram", "Oli", "Kyan"];
    const flags = ["🇫🇷", "🇩🇰", "🇸🇪", "🇵🇱", "🇩🇪", "🇫🇮", "🇺🇦", "🇬🇧"];
    const roles: RoleId[] = ["Entry", "AWPer", "IGL", "Lurker", "Support"];
    const pickedName = `${names[rand(0, names.length - 1)]}${rand(10, 99)}`;
    newFriend = {
      id: `fr_${Date.now()}_${rand(100, 999)}`,
      name: pickedName,
      flag: flags[rand(0, flags.length - 1)] ?? "🇫🇷",
      role: roles[rand(0, roles.length - 1)] ?? "Entry",
      elo: clamp(state.elo + rand(-140, 140), 500, 4000),
      source,
      affinity: rand(8, 22),
      added: false
    };
  }

  return { unlockedPro, newFriend };
}

/**
 * Synergy bonus when queuing with a trusted friend (affinity >= 70).
 */
export function calcDuoSynergyBonus(state: PlayerState): number {
  const best = Math.max(
    0,
    ...(state.friendPool ?? []).filter((f) => f.added).map((f) => f.affinity)
  );
  if (best >= 85) return 5;
  if (best >= 70) return 3;
  return 0;
}
