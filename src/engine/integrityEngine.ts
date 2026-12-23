import { clamp } from "./utils";
import type { PlayerState } from "../types/game";

export type HackusationStageId = "clean" | "clips" | "investigation" | "final_warning" | "banned";
export type CheatMatchContext = "online" | "esea" | "lan";
export type BanReasonType = "VAC BAN" | "ESIC 322" | "ADMIN LAN BAN";

export interface HackusationStageInfo {
  id: HackusationStageId;
  label: string;
  color: string;
  description: string;
}

export function getHackusationStage(pct: number): HackusationStageInfo {
  const v = clamp(Math.round(pct), 0, 100);
  if (v >= 100) {
    return {
      id: "banned",
      label: "Banni définitivement",
      color: "var(--red)",
      description: "Preuve irréfutable retenue — carrière terminée et inscrite au Wall of Shame."
    };
  }
  if (v >= 85) {
    return {
      id: "final_warning",
      label: "Avertissement final",
      color: "#ef4444",
      description: "Revue manuelle des démos en cours. Tout écart déclenche un ban immédiat."
    };
  }
  if (v >= 60) {
    return {
      id: "investigation",
      label: "Sous enquête",
      color: "#f97316",
      description: "Les admins demandent tes démos et les sponsors freinent les négociations."
    };
  }
  if (v >= 30) {
    return {
      id: "clips",
      label: "Clips suspects",
      color: "var(--gold)",
      description: "Quelques clips circulent sur Reddit et X. Poste une POV/Handcam pour calmer la scène."
    };
  }
  return {
    id: "clean",
    label: "Clean",
    color: "var(--green)",
    description: "Réputation saine auprès de l'anti-cheat et de la communauté."
  };
}

export function getCheatContextMultiplier(context: CheatMatchContext): number {
  if (context === "lan") return 2.2;
  if (context === "esea") return 1.35;
  return 1.0;
}

export interface CheatRoundResult {
  winBoost: number;
  suspicionDelta: number;
  hackusationDelta: number;
  mentalDelta: number;
  instantBan: boolean;
  banType: BanReasonType | null;
}

export function computeCheatRoundImpact(
  bmOwnedCount: number,
  context: CheatMatchContext,
  currentSuspicion: number,
  currentHackusations: number,
  rng: () => number = Math.random
): CheatRoundResult {
  if (bmOwnedCount <= 0) {
    return { winBoost: 0, suspicionDelta: 0, hackusationDelta: 0, mentalDelta: 0, instantBan: false, banType: null };
  }
  const mult = getCheatContextMultiplier(context);
  const power = Math.min(3, bmOwnedCount);
  const winBoost = 12 + power * 5;
  const suspicionDelta = Math.round((4 + power * 2.5) * mult);
  const hackusationDelta = Math.round((5 + power * 2.5) * mult);
  const mentalDelta = -2;

  const nextSusp = currentSuspicion + suspicionDelta;
  const nextHack = currentHackusations + hackusationDelta;
  // Escalating live detection chance per toggled round (much higher on LAN Offline)
  const liveDetectChance = Math.min(0.45, (0.015 + nextSusp * 0.0018 + nextHack * 0.0015) * mult);
  const triggeredLive = rng() < liveDetectChance;
  const instantBan = triggeredLive || nextSusp >= 100 || nextHack >= 100;
  const banType: BanReasonType | null = instantBan
    ? context === "lan"
      ? "ADMIN LAN BAN"
      : "VAC BAN"
    : null;

  return { winBoost, suspicionDelta, hackusationDelta, mentalDelta, instantBan, banType };
}

export function canUseCheatToggle(state: PlayerState): boolean {
  return Array.isArray(state.bmOwned) && state.bmOwned.length > 0 && !state.ended;
}

export function getPovCleanupDelta(state: PlayerState): number {
  const isLegit = !canUseCheatToggle(state);
  return isLegit ? 26 : 12;
}
