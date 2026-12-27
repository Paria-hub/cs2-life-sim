import { SUPABASE_CONFIG } from "../data/gameData";
import { getIntlLocale } from "../i18n/uiText";
import { isTelemetryEnabled } from "./telemetry";
import type { LangCode, PlayerState } from "../types/game";

export const clamp = (v: number, min = 0, max = 100): number => Math.max(min, Math.min(max, v));
export const rand = (min: number, max: number): number => Math.floor(Math.random() * (max - min + 1)) + min;

export function formatMoney(n: number, lang?: LangCode): string {
  const r = Math.round((Number(n) || 0) * 100) / 100;
  const loc = lang ? getIntlLocale(lang) : "fr-FR";
  return Number.isInteger(r) ? `${r.toLocaleString(loc)} $` : `${r.toFixed(2)} $`;
}

/** Historical CS:GO -> CS2 salary multiplier (2013 early orgs vs 2025+ superstar market). */
export function computeEraSalaryMultiplier(year: number): number {
  if (year <= 2014) return 0.35;
  if (year <= 2016) return 0.55;
  if (year <= 2019) return 0.8;
  if (year <= 2022) return 0.95;
  if (year <= 2024) return 1.0;
  return 1.15;
}

export function getEraScaledSalaryRange(baseRange: readonly [number, number], year: number): [number, number] {
  const mult = computeEraSalaryMultiplier(year);
  return [Math.max(250, Math.round(baseRange[0] * mult)), Math.max(400, Math.round(baseRange[1] * mult))];
}

/** Historical CS:GO -> CS2 buyout & org budget multiplier (2013–2027+). */
export function computeEraBuyoutMultiplier(year: number): number {
  if (year <= 2014) return 0.16;
  if (year <= 2016) return 0.28;
  if (year <= 2019) return 0.48;
  if (year <= 2022) return 0.72;
  if (year <= 2024) return 0.88;
  return 1.05;
}

export function getFaceitLvl(elo: number): number {
  if (elo >= 2001) return 10;
  if (elo >= 1751) return 9;
  if (elo >= 1531) return 8;
  if (elo >= 1351) return 7;
  if (elo >= 1201) return 6;
  if (elo >= 1051) return 5;
  if (elo >= 901) return 4;
  if (elo >= 751) return 3;
  if (elo >= 501) return 2;
  return 1;
}

export function calcOfficialFaceitElo(myElo: number, oppElo: number, won: boolean): number {
  const K = 50;
  const expected = 1 / (1 + Math.pow(10, (oppElo - myElo) / 400));
  return Math.round(K * ((won ? 1 : 0) - expected));
}

export function getPlayerStars(ratingOrElo: number, isElo = false): number {
  if (isElo) {
    if (ratingOrElo >= 3200) return 5;
    if (ratingOrElo >= 2700) return 4;
    if (ratingOrElo >= 2100) return 3;
    if (ratingOrElo >= 1500) return 2;
    return 1;
  }
  if (ratingOrElo >= 1.24) return 5;
  if (ratingOrElo >= 1.14) return 4;
  if (ratingOrElo >= 1.05) return 3;
  if (ratingOrElo >= 0.96) return 2;
  return 1;
}

export function getMarketValueByStars(stars: number): number {
  const map: Record<number, number> = { 1: 250, 2: 750, 3: 2200, 4: 5800, 5: 13500 };
  return map[Math.max(1, Math.min(5, Math.round(stars)))] ?? 250;
}

export function formatStars(stars: number): string {
  const s = Math.max(1, Math.min(5, Math.round(stars)));
  return "★".repeat(s) + "☆".repeat(5 - s);
}

export function splitStars(stars: number): { filled: string; empty: string } {
  const safe = Number.isFinite(stars) ? stars : 1;
  const s = Math.max(1, Math.min(5, Math.round(safe)));
  return { filled: "★".repeat(s), empty: "☆".repeat(5 - s) };
}

export function getCareerRating(s: PlayerState): number {
  if (s.matchesPlayed <= 0) return 1.0;
  return Number((s.ratingSum / s.matchesPlayed).toFixed(2));
}

export function calcPlayerHype(s: PlayerState): number {
  const eloPts = clamp(Math.round((s.elo - 1000) / 36), 0, 50);
  const fansPts = clamp(Math.round(Math.log10(s.fans + 1) * 5.2), 0, 22);
  const ytPts = clamp(Math.round(Math.log10(s.ytSubs + 1) * 2.1), 0, 8);
  const ratingPts = clamp(Math.round((getCareerRating(s) - 0.85) * 32), 0, 14);
  const lanPts = Math.min(6, s.lansPlayed * 2);
  return clamp(eloPts + fansPts + ytPts + ratingPts + lanPts + s.academyHypeBonus, 0, 100);
}

export function calcTeamChemistry(mates: { affinity: number }[]): number {
  if (!mates.length) return 60;
  return Math.round(mates.reduce((acc, m) => acc + m.affinity, 0) / mates.length);
}

export async function pingGlobalStatRpc(fnName: "increment_total_players" | "increment_total_careers" | "decrement_total_careers"): Promise<void> {
  if (!isTelemetryEnabled()) return;
  try {
    await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/${fnName}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_CONFIG.anonKey,
        Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`,
        "Content-Type": "application/json"
      }
    });
  } catch { /* ignore offline */ }
}
