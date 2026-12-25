import type { PlayerState } from "../types/game";
import { clamp } from "./utils";

/**
 * LOT CB — Post-Match Replay Analysis (1x/day, +1 Sense, +1 Mental).
 */
export function analyzeLastMatchReplay(
  state: PlayerState
): { ok: boolean; next: PlayerState; msg: string } {
  if ((state.recentMatches ?? []).length === 0) {
    return { ok: false, next: state, msg: "Joue d'abord un match pour analyser un replay." };
  }
  if (state.ap < 1) return { ok: false, next: state, msg: "1 AP requis." };
  const dk = `${state.year}-${state.month + 1}-${state.day}`;
  if (state.replayAnalyzedDayKey === dk) {
    return { ok: false, next: state, msg: "Replay déjà analysé aujourd'hui." };
  }
  const last = state.recentMatches[0]!;
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      replayAnalyzedDayKey: dk,
      stats: {
        ...state.stats,
        sense: clamp(state.stats.sense + 1),
        mental: clamp(state.stats.mental + 1)
      }
    },
    msg: `🎥 Replay analysé (${last.map} ${last.score}) : +1 Sense, +1 Mental`
  };
}

/**
 * LOT CC — Twitch Partner Monthly Sub Payout (1x/month when twitchSubs >= 500).
 */
export function claimTwitchPartnerPayout(
  state: PlayerState
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.twitchSubs < 500) {
    return { ok: false, next: state, msg: "500 abonnés Twitch requis pour le Partenariat." };
  }
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.twitchPartnerMonthKey === mk) {
    return { ok: false, next: state, msg: "Paiement Partenaire Twitch déjà réclamé ce mois-ci." };
  }
  const payout = Math.min(1200, Math.round(state.twitchSubs * 0.45));
  return {
    ok: true,
    next: {
      ...state,
      twitchPartnerMonthKey: mk,
      money: Math.round((state.money + payout) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + payout) * 100) / 100
    },
    msg: `🟣 Partenaire Twitch (${state.twitchSubs} subs) : +$${payout}`
  };
}

/**
 * LOT CD — Pro Gear & Config Summary.
 */
const MONITOR_HZ_BY_TIER = [60, 144, 240, 360, 540] as const;

export function getMonitorHzFromBuild(state: PlayerState): number {
  const tier = state.pcBuild?.monitor ?? 0;
  return MONITOR_HZ_BY_TIER[Math.max(0, Math.min(MONITOR_HZ_BY_TIER.length - 1, tier))] ?? 60;
}

export function getTotalGearBonusSummary(state: PlayerState): {
  gearCount: number;
  hz: number;
  edpi: number;
  res: string;
} {
  const cfg = state.proConfig;
  const monitorHz = getMonitorHzFromBuild(state);
  return {
    gearCount: (cfg?.gearOwned ?? []).length,
    hz: monitorHz,
    edpi: cfg ? Math.round(cfg.dpi * cfg.sens) : 800,
    res: cfg?.res ?? "4:3 Stretched"
  };
}
