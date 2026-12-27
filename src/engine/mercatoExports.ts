import type { PlayerState } from "../types/game";
import { buildCareerTimelineEntries } from "./captainAndTryoutEngine";
import { getCareerRating } from "./utils";

export type MercatoHistoryItem = NonNullable<PlayerState["mercatoHistory"]>[number];

export interface ParsedCareerComparison {
  name: string;
  team: string;
  role: string;
  year: number;
  elo: number;
  rating: number;
  majorsWon: number;
  careerPeakSalary: number;
  biggestBuyoutPaid: number;
  netMercatoBalance: number;
  captainGoalsCompleted: number;
}

export interface AnnualSeasonSnapshot {
  year: number;
  matchesPlayed: number;
  wins: number;
  winratePct: number;
  avgRating: number;
  currentSalary: number;
  salaryCap: number;
  capPct: number;
  majorsWon: number;
  sTierWins: number;
  mercatoDealsThisYear: number;
}

export const safeNonNegFinite = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;

function csvSafeCell(raw: string | number): string {
  const normalized = String(raw ?? "").replace(/\r\n|\r|\n/g, " ");
  const neutralized = /^[=+\-@\t]|^\s+[=+\-@\t]/.test(normalized) ? `'${normalized}` : normalized;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildMercatoCsv(history: MercatoHistoryItem[] | undefined): string {
  const header = "date,mode,cashDelta,summary";
  const rows = (history ?? []).map((m) => {
    const date = `${m.year}-${String(m.month + 1).padStart(2, "0")}`;
    const cash = typeof m.cashDelta === "number" && Number.isFinite(m.cashDelta) ? Math.round(m.cashDelta) : 0;
    return [csvSafeCell(date), csvSafeCell(m.mode), String(cash), csvSafeCell(m.summary)].join(",");
  });
  return [header, ...rows].join("\n");
}

export function buildCareerCompareVerdictText(opts: {
  playerName: string;
  rivalName: string;
  myWins: number;
  otherWins: number;
  eloDiff: number;
  ratingDiff: number;
  majorsDiff: number;
  lang?: "fr" | "en" | "es" | "pt" | "ru" | "de";
}): string {
  const fmtInt = (d: number) => {
    const v = Number.isFinite(d) ? Math.round(d) || 0 : 0;
    return `${v >= 0 ? "+" : ""}${v}`;
  };
  const rFixed = Number.isFinite(opts.ratingDiff) ? Number(opts.ratingDiff.toFixed(2)) || 0 : 0;
  const fmtR = `${rFixed >= 0 ? "+" : ""}${rFixed.toFixed(2)}`;
  const ratingWord = opts.lang === "ru" ? "Рейтинг" : "Rating";
  return `⚖️ ${opts.playerName} vs ${opts.rivalName} : ${opts.myWins}-${opts.otherWins} | Elo ${fmtInt(opts.eloDiff)} | ${ratingWord} ${fmtR} | Majors ${fmtInt(opts.majorsDiff)}`;
}

const MAX_CAREER_JSON_BYTES = 65_536;

function cleanPlainString(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F-\u009F\u00AD\u034F\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u2800\u3164\uFEFF\uFFA0]/g, "")
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

function clampFiniteInt(raw: unknown, fallback: number, min: number, max: number): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
  const v = Math.max(min, Math.min(max, Math.floor(raw)));
  return v === 0 ? 0 : v;
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

export function parseCareerJsonExport(
  rawText: string
): { ok: true; data: ParsedCareerComparison } | { ok: false; error: string } {
  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return { ok: false, error: "empty" };
  }
  if (rawText.length > MAX_CAREER_JSON_BYTES || new TextEncoder().encode(rawText).length > MAX_CAREER_JSON_BYTES) {
    return { ok: false, error: "too_large" };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "invalid_json" };
  }
  const hasOwn = (obj: Record<string, unknown>, key: string) => Object.prototype.hasOwnProperty.call(obj, key);
  if (!isPlainRecord(parsed) || !hasOwn(parsed, "schema") || parsed.schema !== "cs2-life-sim-career-export-v1") {
    return { ok: false, error: "invalid_schema" };
  }
  const identity = hasOwn(parsed, "identity") && isPlainRecord(parsed.identity) ? parsed.identity : null;
  const career = hasOwn(parsed, "career") && isPlainRecord(parsed.career) ? parsed.career : null;
  const economy = hasOwn(parsed, "economy") && isPlainRecord(parsed.economy) ? parsed.economy : null;
  if (!identity || !career || !economy || !hasOwn(identity, "name") || !hasOwn(career, "elo") || !hasOwn(economy, "netMercatoBalance")) {
    return { ok: false, error: "missing_sections" };
  }
  if (
    typeof identity.name !== "string" ||
    cleanPlainString(identity.name, "", 24).length === 0 ||
    typeof career.elo !== "number" ||
    !Number.isFinite(career.elo) ||
    typeof economy.netMercatoBalance !== "number" ||
    !Number.isFinite(economy.netMercatoBalance)
  ) {
    return { ok: false, error: "invalid_types" };
  }
  const rawRating = hasOwn(career, "rating") ? career.rating : 0;
  const rating = typeof rawRating === "number" && Number.isFinite(rawRating)
    ? Math.max(0, Math.min(5, Number(rawRating.toFixed(2))))
    : 0;

  return {
    ok: true,
    data: {
      name: cleanPlainString(identity.name, "Rival", 24),
      team: cleanPlainString(hasOwn(identity, "team") ? identity.team : "", "—", 48),
      role: cleanPlainString(hasOwn(identity, "role") ? identity.role : "", "Entry", 16),
      year: clampFiniteInt(hasOwn(identity, "year") ? identity.year : 2026, 2026, 2012, 2099),
      elo: clampFiniteInt(career.elo, 0, 0, 10_000),
      rating,
      majorsWon: clampFiniteInt(hasOwn(career, "majorsWon") ? career.majorsWon : 0, 0, 0, 200),
      careerPeakSalary: clampFiniteInt(hasOwn(economy, "careerPeakSalary") ? economy.careerPeakSalary : 0, 0, 0, 5_000_000),
      biggestBuyoutPaid: clampFiniteInt(hasOwn(economy, "biggestBuyoutPaid") ? economy.biggestBuyoutPaid : 0, 0, 0, 50_000_000),
      netMercatoBalance: clampFiniteInt(economy.netMercatoBalance, 0, -500_000_000, 500_000_000),
      captainGoalsCompleted: clampFiniteInt(hasOwn(economy, "captainGoalsCompleted") ? economy.captainGoalsCompleted : 0, 0, 0, 500)
    }
  };
}

export function buildCareerMarkdownReport(state: PlayerState): string {
  const timeline = buildCareerTimelineEntries(state);
  const team = state.contract?.teamName ?? state.ownTeam?.name ?? "Agent Libre";
  const lines: string[] = [
    `# CS2 Life Sim — Bilan de Carrière : ${state.name} (${state.year})`,
    "",
    `- **Équipe :** ${team}${state.captainRank ? " 🎖️ [Capitaine]" : ""}`,
    `- **Rôle :** ${state.role} | **Elo :** ${state.elo} | **Rating :** ${getCareerRating(state).toFixed(2)}`,
    `- **Palmarès :** ${state.majorsWon} Major(s) · ${state.mvps} MVP(s) · ${state.sTierWins} S-Tier`,
    `- **Attitude :** ${state.attitudeScore ?? 78}% · **Pins :** ${state.genuinePins?.length ?? 0} · **Autographes :** ${state.playerAutographs?.length ?? 0}`,
    `- **Némésis :** ${(state.nemesisNames ?? []).join(", ") || "Aucun"}`,
    `- **Objectifs Capitaine :** ${Math.min(500, Math.floor(safeNonNegFinite(state.captainGoalsCompleted)))}${Math.floor(safeNonNegFinite(state.captainGoalsCompleted)) >= 3 ? " 🎖️ [Leader Exemplaire]" : ""}`,
    "",
    "## Frise Chronologique",
    ...timeline.map((r) => `- **${r.year}** — ${r.team} (${r.role}, ${r.rating.toFixed(2)} R)${r.titles.length ? ` · Titres: ${r.titles.join(", ")}` : ""}${r.milestones.length ? ` · ${r.milestones.join(" · ")}` : ""}`),
    "",
    "## Top Highlights",
    ...((state.careerHighlights ?? []).length > 0
      ? (state.careerHighlights ?? []).slice(0, 5).map((h) => `- ${h.label} (${h.rating.toFixed(2)} R)`)
      : ["- Aucun"]),
    "",
    "## Historique Mercato",
    ...((state.mercatoHistory ?? []).length > 0
      ? (state.mercatoHistory ?? []).slice(0, 8).map((m) => `- [${m.year}] ${m.summary}`)
      : ["- Aucun"])
  ];
  return lines.join("\n");
}
