import type { WorldRankingState } from "../types/game";
import { getSortedWorldTeams } from "./worldSim";

export type MajorEraMode = "classic" | "rmr" | "vrs";
export type MajorRegion = "EU" | "Americas" | "APAC";

export interface MajorFormatSpec {
  era: MajorEraMode;
  totalTeams: 16 | 24 | 32;
  format: "GSL_4x4" | "SWISS_2x16" | "SWISS_3x16";
  label: string;
  stages: string[];
}

export interface MajorPoolTeam {
  name: string;
  country: string;
  rank: number;
  hltvPoints: number;
  region: MajorRegion;
}

export interface MajorInvitesSnapshot {
  year: number;
  format: MajorFormatSpec;
  pools: Array<{
    id: "stage3" | "stage2" | "stage1" | "legends" | "challengers" | "contenders";
    label: string;
    note: string;
    teams: MajorPoolTeam[];
  }>;
  regionalCounts: Record<MajorRegion, number>;
}

/**
 * Strategy Pattern: resolves the official Valve / HLTV Major format for any year (2013 -> 2026+).
 */
export function getMajorFormatForYear(year: number): MajorFormatSpec {
  if (year <= 2017) {
    return {
      era: "classic",
      totalTeams: 16,
      format: "GSL_4x4",
      label: "Classic 16 • 4 Groupes GSL",
      stages: ["Group Stage (GSL)", "Playoffs"]
    };
  }
  if (year <= 2024) {
    return {
      era: "rmr",
      totalTeams: 24,
      format: "SWISS_2x16",
      label: "RMR 24 • 2 Swiss Stages",
      stages: ["Challengers", "Legends", "Playoffs"]
    };
  }
  return {
    era: "vrs",
    totalTeams: 32,
    format: "SWISS_3x16",
    label: "VRS 32 • 3 Swiss Stages",
    stages: ["Stage 1", "Stage 2", "Stage 3", "Playoffs"]
  };
}

export function computeRegionFromCountry(flagOrCode: string): MajorRegion {
  if (["🇺🇸", "🇨🇦", "🇧🇷", "🇦🇷", "🇨🇱", "🇲🇽"].includes(flagOrCode)) return "Americas";
  if (["🇲🇳", "🇦🇺", "🇨🇳", "🇰🇷", "🇯🇵", "🇮🇳", "🇹🇭"].includes(flagOrCode)) return "APAC";
  return "EU";
}

/**
 * Derives live Major direct-invite pools strictly from the current living `worldState` (VRS/HLTV points).
 */
export function computeMajorInvites(
  world: WorldRankingState,
  year: number
): MajorInvitesSnapshot {
  const format = getMajorFormatForYear(year);
  const sorted = getSortedWorldTeams(world, year).map((t) => ({
    name: t.name,
    country: t.country,
    rank: t.rank,
    hltvPoints: t.hltvPoints ?? 0,
    region: computeRegionFromCountry(t.country)
  }));

  const selected = sorted.slice(0, format.totalTeams);
  const regionalCounts: Record<MajorRegion, number> = { EU: 0, Americas: 0, APAC: 0 };
  for (const tm of selected) {
    regionalCounts[tm.region]++;
  }

  if (format.era === "vrs") {
    return {
      year,
      format,
      regionalCounts,
      pools: [
        {
          id: "stage3",
          label: "Stage 3 — Direct VRS",
          note: "Top 8 VRS (invités directement au Stage 3)",
          teams: selected.slice(0, 8)
        },
        {
          id: "stage2",
          label: "Stage 2 — Direct VRS",
          note: "Rangs #9–#16 VRS (invités au Stage 2)",
          teams: selected.slice(8, 16)
        },
        {
          id: "stage1",
          label: "Stage 1 — Qualifs VRS / MRQ",
          note: "Rangs #17–#32 (Opening Stage)",
          teams: selected.slice(16, 32)
        }
      ]
    };
  }

  if (format.era === "rmr") {
    return {
      year,
      format,
      regionalCounts,
      pools: [
        {
          id: "legends",
          label: "Legends Stage",
          note: "Top 8 RMR / Champions précédents",
          teams: selected.slice(0, 8)
        },
        {
          id: "challengers",
          label: "Challengers Stage",
          note: "Qualifiés RMR #9–#16",
          teams: selected.slice(8, 16)
        },
        {
          id: "contenders",
          label: "Contenders Stage",
          note: "Qualifiés RMR / Minors #17–#24",
          teams: selected.slice(16, 24)
        }
      ]
    };
  }

  return {
    year,
    format,
    regionalCounts,
    pools: [
      {
        id: "legends",
        label: "Legends (Invités)",
        note: "Top 8 du Major précédent",
        teams: selected.slice(0, 8)
      },
      {
        id: "challengers",
        label: "Challengers (Qualifs LAN)",
        note: "8 qualifiés issus des qualifiers LAN",
        teams: selected.slice(8, 16)
      }
    ]
  };
}

/**
 * Official Valve / HLTV Swiss Round 1 high-vs-low seeding (#1 vs #16, #2 vs #15, ...).
 * For subsequent rounds, pass Buchholz score in `buchholz` to sort before pairing.
 */
export function computeBuchholzPairs<T extends { rank: number; buchholz?: number }>(
  teams: readonly T[]
): Array<[T, T]> {
  const ordered = [...teams].sort((a, b) => {
    const ba = a.buchholz ?? 0;
    const bb = b.buchholz ?? 0;
    if (ba !== bb) return bb - ba;
    return a.rank - b.rank;
  });
  const pairs: Array<[T, T]> = [];
  const half = Math.floor(ordered.length / 2);
  for (let i = 0; i < half; i++) {
    const high = ordered[i]!;
    const low = ordered[ordered.length - 1 - i]!;
    pairs.push([high, low]);
  }
  return pairs;
}

export function getPlayerMajorEntryPool(
  playerTeamName: string | undefined,
  invites: MajorInvitesSnapshot
): { poolLabel: string; rank: number | null; qualified: boolean } {
  if (!playerTeamName) return { poolLabel: "Agent libre", rank: null, qualified: false };
  for (const pool of invites.pools) {
    const found = pool.teams.find((t) => t.name === playerTeamName);
    if (found) {
      return { poolLabel: pool.label, rank: found.rank, qualified: true };
    }
  }
  return { poolLabel: "Non qualifié", rank: null, qualified: false };
}
