import type { PlayerState } from "../types/game";
import { clamp } from "./utils";

/**
 * LOT AO — Interactive BO3 Series Simulator for Major Pick'Em Playoffs.
 */
export interface Bo3SeriesResult {
  winner: string;
  score: string;
  maps: string[];
}

export function simulatePlayoffBo3Series(
  teamA: string,
  eloA: number,
  teamB: string,
  eloB: number,
  rollFn = Math.random
): Bo3SeriesResult {
  const pA = clamp(0.5 + (eloA - eloB) / 700, 0.25, 0.75);
  let wA = 0;
  let wB = 0;
  const maps: string[] = [];
  for (let m = 0; m < 3 && wA < 2 && wB < 2; m++) {
    const aWon = rollFn() < pA;
    if (aWon) wA += 1;
    else wB += 1;
    const loserRounds = Math.floor(rollFn() * 11);
    maps.push(aWon ? `13-${loserRounds}` : `${loserRounds}-13`);
  }
  return {
    winner: wA > wB ? teamA : teamB,
    score: `${wA}-${wB}`,
    maps
  };
}

/**
 * LOT AP — Weekly Community Bounties.
 */
export interface CommunityBountyDef {
  id: string;
  title: string;
  target: number;
  rewardCash: number;
  rewardFans: number;
  getCurrent: (s: PlayerState) => number;
}

export const COMMUNITY_BOUNTIES: readonly CommunityBountyDef[] = [
  { id: "bounty_elo_1500", title: "Ascension FACEIT (1500+ Elo)", target: 1500, rewardCash: 250, rewardFans: 300, getCurrent: (s) => s.elo },
  { id: "bounty_matches_10", title: "Grind Compétitif (10 Matchs)", target: 10, rewardCash: 350, rewardFans: 500, getCurrent: (s) => s.matchesPlayed },
  { id: "bounty_mvps_3", title: "Star de Tournoi (3 MVPs)", target: 3, rewardCash: 700, rewardFans: 1000, getCurrent: (s) => s.mvps }
];

export function claimCommunityBounty(
  state: PlayerState,
  bountyId: string
): { ok: boolean; next: PlayerState; msg: string } {
  const def = COMMUNITY_BOUNTIES.find((b) => b.id === bountyId);
  if (!def) return { ok: false, next: state, msg: "Bounty introuvable." };
  const claimed = state.claimedBounties ?? [];
  if (claimed.includes(def.id)) return { ok: false, next: state, msg: "Déjà réclamé." };
  if (def.getCurrent(state) < def.target) return { ok: false, next: state, msg: "Objectif non atteint." };

  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money + def.rewardCash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + def.rewardCash) * 100) / 100,
      fans: state.fans + def.rewardFans,
      claimedBounties: [...claimed, def.id]
    },
    msg: `🏆 Bounty validé : ${def.title} (+$${def.rewardCash}, +${def.rewardFans} fans)`
  };
}
