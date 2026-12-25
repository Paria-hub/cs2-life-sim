import type { PlayerState } from "../types/game";
import { getSkinMarketSellPrice } from "./marketAndDeskEngine";
import { clamp } from "./utils";

/**
 * LOT BP — Skin Inventory Portfolio Valuation at live Steam Market index.
 */
export function computeSkinPortfolioValue(state: PlayerState): {
  totalValue: number;
  count: number;
  goldCount: number;
  bestSkinName: string | null;
} {
  const skins = state.skins ?? [];
  const idx = state.skinMarketIndex ?? 1.0;
  let totalValue = 0;
  let goldCount = 0;
  let bestVal = -1;
  let bestSkinName: string | null = null;
  for (const s of skins) {
    const v = getSkinMarketSellPrice(s.value, idx);
    totalValue += v;
    if (s.rarity === "gold") goldCount += 1;
    if (v > bestVal) {
      bestVal = v;
      bestSkinName = s.name;
    }
  }
  return {
    totalValue: Math.round(totalValue * 100) / 100,
    count: skins.length,
    goldCount,
    bestSkinName
  };
}

/**
 * LOT BQ — Annual Charity Showmatch (1x/year, +800 fans, +6 Rep, -10% Suspicion).
 */
export function runCharityShowmatch(
  state: PlayerState
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.ap < 1) return { ok: false, next: state, msg: "1 AP requis." };
  if (state.fans < 2000) return { ok: false, next: state, msg: "2 000 fans minimum requis." };
  if (state.charityYear === state.year) {
    return { ok: false, next: state, msg: "Showmatch caritatif déjà organisé cette année." };
  }
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      charityYear: state.year,
      fans: state.fans + 800,
      suspicion: clamp(state.suspicion - 10, 0, 100),
      stats: {
        ...state.stats,
        rep: clamp(state.stats.rep + 6)
      }
    },
    msg: `💖 Showmatch Caritatif ${state.year} : +800 fans, +6 Rép, -10% Suspicion`
  };
}
