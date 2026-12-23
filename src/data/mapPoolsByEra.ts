export type OfficialMap =
  | "Mirage"
  | "Inferno"
  | "Dust2"
  | "Nuke"
  | "Train"
  | "Cache"
  | "Cobblestone"
  | "Overpass"
  | "Vertigo"
  | "Ancient"
  | "Anubis";

export interface EraMatchRules {
  format: "MR15" | "MR12";
  roundsToWin: 16 | 13;
  otStart: 15 | 12;
  engineLabel: "CS:GO" | "CS2";
  heBreaksSmoke: boolean;
}

/**
 * Verified Valve / HLTV / Liquipedia Active Duty Map Pool by date (month is 0-indexed: 0=Jan..11=Dec).
 * Includes mid-2026 Premier Season 5 return of Cache replacing Overpass.
 */
export function getActiveMapPoolForDate(year: number, month = 0): readonly OfficialMap[] {
  const ym = year * 100 + month; // e.g. 202606 = July 2026

  if (year <= 2013) {
    return ["Dust2", "Inferno", "Mirage", "Nuke", "Train", "Cache", "Overpass"];
  }
  if (year === 2014) {
    return ["Dust2", "Inferno", "Mirage", "Nuke", "Cache", "Cobblestone", "Overpass"];
  }
  if (ym <= 201603) {
    return ["Dust2", "Inferno", "Mirage", "Train", "Cache", "Cobblestone", "Overpass"];
  }
  if (year === 2016) {
    return ["Dust2", "Mirage", "Train", "Cache", "Cobblestone", "Overpass", "Nuke"];
  }
  if (year === 2017) {
    return ["Mirage", "Inferno", "Train", "Cache", "Cobblestone", "Overpass", "Nuke"];
  }
  if (year === 2018) {
    return ["Mirage", "Inferno", "Train", "Cache", "Dust2", "Overpass", "Nuke"];
  }
  if (year <= 2020) {
    return ["Mirage", "Inferno", "Train", "Vertigo", "Dust2", "Overpass", "Nuke"];
  }
  if (year === 2021) {
    return ["Mirage", "Inferno", "Ancient", "Vertigo", "Dust2", "Overpass", "Nuke"];
  }
  if (year <= 2023) {
    return ["Mirage", "Inferno", "Ancient", "Vertigo", "Anubis", "Overpass", "Nuke"];
  }
  if (year === 2024) {
    return ["Mirage", "Inferno", "Ancient", "Vertigo", "Anubis", "Dust2", "Nuke"];
  }
  if (ym <= 202505) {
    // Early 2025: Train replaced Vertigo
    return ["Mirage", "Inferno", "Ancient", "Anubis", "Dust2", "Nuke", "Train"];
  }
  if (ym <= 202511) {
    // Mid 2025: Overpass replaced Anubis
    return ["Mirage", "Inferno", "Ancient", "Overpass", "Dust2", "Nuke", "Train"];
  }
  if (ym <= 202605) {
    // Early 2026 (Premier S4): Anubis replaced Train
    return ["Mirage", "Inferno", "Ancient", "Anubis", "Dust2", "Nuke", "Overpass"];
  }
  // Mid-2026 (Premier S5) -> 2027+: Cache replaced Overpass
  return ["Ancient", "Anubis", "Cache", "Dust2", "Inferno", "Mirage", "Nuke"];
}

/**
 * CS:GO used MR15 (first to 16) until August 2023; CS2 switched to MR12 (first to 13) in September 2023.
 */
export function getMatchRulesForDate(year: number, month = 0): EraMatchRules {
  const isCs2 = year > 2023 || (year === 2023 && month >= 8);
  return isCs2
    ? { format: "MR12", roundsToWin: 13, otStart: 12, engineLabel: "CS2", heBreaksSmoke: true }
    : { format: "MR15", roundsToWin: 16, otStart: 15, engineLabel: "CS:GO", heBreaksSmoke: false };
}

export const MAP_SIDE_BIAS_EXT: Record<OfficialMap, "CT" | "T" | "Balanced"> = {
  Nuke: "CT",
  Inferno: "Balanced",
  Mirage: "Balanced",
  Dust2: "T",
  Ancient: "CT",
  Anubis: "T",
  Vertigo: "Balanced",
  Train: "CT",
  Overpass: "CT",
  Cache: "Balanced",
  Cobblestone: "T"
};
