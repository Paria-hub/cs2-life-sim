import { getEraTeams } from "../data/gameData";
import { getMonthKey } from "./socialEngine";
import { clamp, rand } from "./utils";
import { ensureWorldState } from "./worldSim";
import type { PlayerState, RoleId } from "../types/game";

export interface FantasyProOption {
  name: string;
  team: string;
  role: RoleId;
  cost: number;
  rating: number;
}

export const FANTASY_BUDGET = 1_000_000;

export function getFantasyMarket(state: PlayerState): FantasyProOption[] {
  const world = ensureWorldState(state.worldState, state.year, state.month);
  const topTeams = getEraTeams(state.year).slice(0, 10);
  const out: FantasyProOption[] = [];

  for (const tm of topTeams) {
    const roster = world.rosters[tm.name] ?? [];
    for (const p of roster) {
      if (out.some((x) => x.name === p.name)) continue;
      const cost = clamp(Math.round(145000 + (p.rating - 0.95) * 320000), 130000, 265000);
      out.push({ name: p.name, team: tm.name, role: p.role, cost, rating: p.rating });
    }
  }
  return out.slice(0, 25);
}

export function submitFantasyRoster(
  state: PlayerState,
  picked: FantasyProOption[],
  captainName: string
): { ok: boolean; next: PlayerState; reason?: string } {
  const eventKey = getMonthKey(state.year, state.month);
  if (state.fantasyTeam?.eventKey === eventKey) {
    return { ok: false, next: state, reason: "Équipe Fantasy déjà validée ce mois-ci." };
  }
  const uniqueNames = new Set(picked.map((p) => p.name));
  if (uniqueNames.size !== 5) return { ok: false, next: state, reason: "Sélectionne exactement 5 joueurs uniques." };
  const totalCost = picked.reduce((s, p) => s + p.cost, 0);
  if (totalCost > FANTASY_BUDGET) {
    return { ok: false, next: state, reason: `Budget dépassé (${totalCost.toLocaleString()} / 1 000 000 $).` };
  }
  const cap = picked.some((p) => p.name === captainName) ? captainName : picked[0]!.name;

  return {
    ok: true,
    next: {
      ...state,
      fantasyTeam: {
        eventKey,
        players: picked.map((p) => ({ name: p.name, team: p.team, cost: p.cost, role: p.role })),
        captainName: cap,
        resolved: false
      }
    }
  };
}

export function resolveFantasyLeague(state: PlayerState): {
  ok: boolean;
  score: number;
  prize: number;
  next: PlayerState;
  reason?: string;
} {
  const ft = state.fantasyTeam;
  if (!ft || ft.resolved) return { ok: false, score: 0, prize: 0, next: state, reason: "Aucune équipe Fantasy en attente." };

  let score = 0;
  for (const p of ft.players) {
    const basePts = rand(38, 76);
    const mult = p.name === ft.captainName ? 1.25 : 1.0;
    score += Math.round(basePts * mult);
  }
  const prize = score >= 310 ? 1500 : score >= 270 ? 600 : score >= 230 ? 200 : 0;

  return {
    ok: true,
    score,
    prize,
    next: {
      ...state,
      money: Math.round((state.money + prize) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + prize) * 100) / 100,
      fans: state.fans + (prize > 0 ? 180 : 40),
      fantasyTeam: { ...ft, score, resolved: true }
    }
  };
}
