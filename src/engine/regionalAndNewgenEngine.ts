import { clamp, formatMoney, rand } from "./utils";
import type { CompetitiveRegion, PlayerState, RoleId } from "../types/game";

export interface RegionalEventDef {
  id: string;
  region: CompetitiveRegion;
  name: string;
  prize: number;
  fans: number;
  minElo: number;
}

export const REGIONAL_EVENTS: readonly RegionalEventDef[] = [
  { id: "esl_eu", region: "EU", name: "ESL Challenger Katowice / Jönköping", prize: 6500, fans: 1200, minElo: 1700 },
  { id: "esl_na", region: "NA", name: "ESL Challenger Atlanta", prize: 5500, fans: 950, minElo: 1550 },
  { id: "blast_sa", region: "SA", name: "BLAST Americas / FiReLEAGUE", prize: 5000, fans: 1100, minElo: 1550 },
  { id: "cct_cis", region: "CIS", name: "CIS Regional Cup / BetBoom Dacha", prize: 5800, fans: 1050, minElo: 1650 },
  { id: "pw_asia", region: "ASIA", name: "Perfect World Asia League", prize: 5200, fans: 900, minElo: 1500 }
];

export const REGION_LABELS: Record<CompetitiveRegion, string> = {
  EU: "🇪🇺 Europe",
  NA: "🇺🇸 North America",
  SA: "🇧🇷 South America",
  CIS: "🇷🇺 CIS",
  ASIA: "🌏 Asia-Pacific"
};

export function inferRegionFromOrigin(origin: string): CompetitiveRegion {
  if (origin === "BR") return "SA";
  if (origin === "RU") return "CIS";
  if (origin === "US" || origin === "CA") return "NA";
  if (origin === "MN" || origin === "CN" || origin === "AU") return "ASIA";
  return "EU";
}

export function transferCompetitiveRegion(
  state: PlayerState,
  target: CompetitiveRegion
): { ok: boolean; next: PlayerState; reason?: string } {
  const current = state.competitiveRegion ?? inferRegionFromOrigin(state.origin);
  if (current === target) return { ok: false, next: state, reason: "Déjà dans cette région." };
  if (state.elo < 1500 && !state.contract) {
    return { ok: false, next: state, reason: "1500 Elo ou contrat pro requis pour changer de région." };
  }
  const cost = state.contract ? 600 : 1200;
  if (state.money < cost) return { ok: false, next: state, reason: `${formatMoney(cost)} requis pour le déménagement.` };

  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money - cost) * 100) / 100,
      competitiveRegion: target,
      languageBarrierMonths: 2,
      stats: { ...state.stats, sense: clamp(state.stats.sense - 1, 10, 100) }
    }
  };
}

export function playRegionalEvent(
  state: PlayerState,
  eventId: string
): { ok: boolean; won: boolean; prize: number; next: PlayerState; reason?: string } {
  const ev = REGIONAL_EVENTS.find((e) => e.id === eventId);
  if (!ev) return { ok: false, won: false, prize: 0, next: state, reason: "Tournoi inconnu." };
  const curRegion = state.competitiveRegion ?? inferRegionFromOrigin(state.origin);
  if (curRegion !== ev.region) return { ok: false, won: false, prize: 0, next: state, reason: `Réservé à la région ${ev.region}.` };
  if (state.ap < 1) return { ok: false, won: false, prize: 0, next: state, reason: "1 AP requis." };
  if (state.elo < ev.minElo) return { ok: false, won: false, prize: 0, next: state, reason: `${ev.minElo}+ Elo requis.` };
  if ((state.academyCooldowns?.[ev.id] ?? 0) > 0) {
    return { ok: false, won: false, prize: 0, next: state, reason: "Tournoi régional déjà joué ce mois-ci (1×/mois)." };
  }

  const barrierPenalty = (state.languageBarrierMonths ?? 0) > 0 ? -0.06 : 0;
  const winProb = clamp(0.48 + (state.elo - ev.minElo) / 1200 + (state.pracLevel - 35) * 0.002 + barrierPenalty, 0.25, 0.85);
  const won = Math.random() < winProb;
  const prize = won ? ev.prize : rand(0, Math.round(ev.prize * 0.15));

  return {
    ok: true,
    won,
    prize,
    next: {
      ...state,
      ap: state.ap - 1,
      lansPlayed: state.lansPlayed + 1,
      academyCooldowns: { ...(state.academyCooldowns ?? {}), [ev.id]: 1 },
      money: Math.round((state.money + prize) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + prize) * 100) / 100,
      fans: state.fans + (won ? ev.fans : Math.round(ev.fans * 0.25))
    }
  };
}

// ── Lot J: Newgen Generator & Draft Académie (2027–2040+) ────────────────────
const NEWGEN_PREFIXES = ["kyr", "nex", "zav", "m0x", "val", "ryn", "k4i", "sor", "drx", "l1n", "v3x", "taz"];
const NEWGEN_SUFFIXES = ["on", "ix", "ek", "az", "ey", "0w", "is", "ur", "ia", "zz"];
const NEWGEN_FLAGS: Record<CompetitiveRegion, string[]> = {
  EU: ["🇫🇷", "🇩🇪", "🇩🇰", "🇸🇪", "🇵🇱", "🇪🇸"],
  NA: ["🇺🇸", "🇨🇦"],
  SA: ["🇧🇷", "🇦🇷"],
  CIS: ["🇷🇺", "🇺🇦", "🇰🇿"],
  ASIA: ["🇲🇳", "🇨🇳", "🇦🇺"]
};
const ROLES: readonly RoleId[] = ["AWPer", "Entry", "IGL", "Lurker", "Support"];

export function generateNewgensForYear(year: number, region: CompetitiveRegion): NonNullable<PlayerState["newgenPool"]> {
  const flags = NEWGEN_FLAGS[region];
  return Array.from({ length: 4 }, (_, i) => {
    const p = NEWGEN_PREFIXES[(year + i * 3) % NEWGEN_PREFIXES.length] ?? "nex";
    const s = NEWGEN_SUFFIXES[(year * 2 + i) % NEWGEN_SUFFIXES.length] ?? "ix";
    const potential = 74 + ((year * 7 + i * 11) % 24);
    const elo = clamp(1650 + potential * 8 + ((i * 37) % 120) - 40, 1750, 2650);
    return {
      id: `ng_${year}_${region}_${i}`,
      name: `${p}${s}`,
      flag: flags[i % flags.length] ?? "🇪🇺",
      role: ROLES[(year + i) % ROLES.length] ?? "Entry",
      age: 15 + ((year + i) % 4),
      potential,
      elo,
      region
    };
  });
}

export function draftNewgenIntoOrg(
  state: PlayerState,
  newgenId: string
): { ok: boolean; next: PlayerState; reason?: string } {
  const org = state.ownTeam?.org;
  if (!state.ownTeam || !org) return { ok: false, next: state, reason: "Fonde d'abord ta Structure." };
  if (state.ownTeam.members.length >= 5) return { ok: false, next: state, reason: "Roster complet (5/5)." };
  const pool = state.newgenPool ?? [];
  const ng = pool.find((n) => n.id === newgenId);
  if (!ng) return { ok: false, next: state, reason: "Pépite introuvable." };
  if (state.ownTeam.members.some((m) => m.name === ng.name)) return { ok: false, next: state, reason: "Déjà dans le roster." };

  const signCost = 600;
  if (org.treasury < signCost) return { ok: false, next: state, reason: `Trésorerie insuffisante (${formatMoney(signCost)}).` };

  return {
    ok: true,
    next: {
      ...state,
      newgenPool: pool.filter((n) => n.id !== newgenId),
      ownTeam: {
        ...state.ownTeam,
        members: [...state.ownTeam.members, { id: ng.id, name: ng.name, flag: ng.flag, role: ng.role, elo: ng.elo }],
        org: { ...org, treasury: Math.max(0, org.treasury - signCost) }
      }
    }
  };
}
