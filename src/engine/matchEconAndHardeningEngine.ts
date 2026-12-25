import type { PlayerState, SocialPost } from "../types/game";
import { appendSocialPosts } from "./socialFeedEngine";

/**
 * LOT AS — CS2 Match Economy & Loss Bonus Ladder.
 */
export const LOSS_BONUS_LADDER = [1400, 1900, 2400, 2900, 3400] as const;

export type BuyType = "full" | "force" | "eco" | "save";

export function getLossBonusAmount(lossStreak: number): number {
  const idx = Math.max(0, Math.min(LOSS_BONUS_LADDER.length - 1, Math.floor(lossStreak)));
  return LOSS_BONUS_LADDER[idx] ?? 1400;
}

export function getBuyTypeWinBonus(buyType: BuyType): number {
  if (buyType === "full") return 5;
  if (buyType === "force") return 1;
  if (buyType === "save") return -10;
  return -7;
}

export function computeNextTeamCash(
  currentCash: number,
  buyType: BuyType,
  wonRound: boolean,
  nextLossStreak: number
): number {
  const spend = buyType === "full" ? 3900 : buyType === "force" ? 2100 : buyType === "save" ? 400 : 200;
  const remaining = Math.max(0, currentCash - spend);
  const reward = wonRound ? 3250 : getLossBonusAmount(nextLossStreak);
  const savedWeaponBonus = buyType === "save" && !wonRound ? 2100 : 0;
  return Math.min(16000, remaining + reward + savedWeaponBonus);
}

/**
 * LOT AT — Post-Major Dynamic AI Mercato (preserves 5-man rosters & zero duplicates).
 */
export function runPostMajorMercatoTransfer(
  state: PlayerState,
  rollFn = Math.random
): { next: PlayerState; log: string | null } {
  if (!state.worldState) return { next: state, log: null };
  // Post-Major windows: July (month 6) and December (month 11)
  if (state.month !== 6 && state.month !== 11) return { next: state, log: null };

  const eligibleNames = Object.entries(state.worldState.rosters)
    .filter(([name, r]) => r.length === 5 && name !== state.contract?.teamName)
    .map(([name]) => name);
  if (eligibleNames.length < 2) return { next: state, log: null };

  const idxA = Math.floor(rollFn() * eligibleNames.length);
  const idxB = (idxA + 1) % eligibleNames.length;
  const teamA = eligibleNames[idxA]!;
  const teamB = eligibleNames[idxB]!;
  const rosterA = state.worldState.rosters[teamA]!;
  const rosterB = state.worldState.rosters[teamB]!;

  const pA = rosterA[4];
  const pB = rosterB[4];
  if (!pA || !pB) return { next: state, log: null };
  const loanedNames = new Set((state.activeLoans ?? []).map((l) => l.playerName.toLowerCase()));
  if (state.pendingLoanBuyOption?.playerName) loanedNames.add(state.pendingLoanBuyOption.playerName.toLowerCase());
  if (loanedNames.has(pA.name.toLowerCase()) || loanedNames.has(pB.name.toLowerCase())) {
    return { next: state, log: null };
  }

  if (rosterA.some((x) => x.name === pB.name) || rosterB.some((x) => x.name === pA.name)) {
    return { next: state, log: null };
  }

  const nextRosters = {
    ...state.worldState.rosters,
    [teamA]: [...rosterA.slice(0, 4), pB],
    [teamB]: [...rosterB.slice(0, 4), pA]
  };

  const post: SocialPost = {
    id: `merc-${state.year}-${state.month}-${pA.name}-${pB.name}`,
    author: "HLTV Confirmed",
    handle: "@HLTVorg",
    role: "journalist",
    verified: true,
    category: "mercato",
    text: `🔄 Mercato Post-Major : ${teamA} (${pB.name}) ↔ ${teamB} (${pA.name}).`,
    likes: 720,
    retweets: 165,
    date: `1/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };

  return {
    next: {
      ...state,
      worldState: { ...state.worldState, rosters: nextRosters },
      socialFeed: appendSocialPosts(state.socialFeed, [post])
    },
    log: `🔄 Mercato IA : ${pA.name} (${teamA}) ↔ ${pB.name} (${teamB})`
  };
}

/**
 * LOT AU — Save / Cloud Sync Checksum & Schema Hardening.
 */
export function computeSaveChecksum(rawJson: string): string {
  let hash = 2166136261;
  for (let i = 0; i < rawJson.length; i++) {
    hash ^= rawJson.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export interface CloudSaveEnvelope {
  v: 1;
  checksum: string;
  payload: string;
}

export function wrapCloudSaveEnvelope(state: PlayerState): CloudSaveEnvelope {
  const payload = JSON.stringify(state);
  return {
    v: 1,
    checksum: computeSaveChecksum(payload),
    payload
  };
}

export function unwrapCloudSaveEnvelope(raw: unknown): PlayerState | null {
  if (!raw || typeof raw !== "object") return null;
  const env = raw as Partial<CloudSaveEnvelope>;
  if (env.v !== 1 || typeof env.payload !== "string" || typeof env.checksum !== "string") {
    return null;
  }
  if (computeSaveChecksum(env.payload) !== env.checksum) {
    return null;
  }
  try {
    const parsed = JSON.parse(env.payload) as Partial<PlayerState>;
    if (!parsed || typeof parsed.name !== "string" || typeof parsed.elo !== "number" || !Number.isFinite(parsed.elo)) {
      return null;
    }
    return parsed as PlayerState;
  } catch {
    return null;
  }
}
