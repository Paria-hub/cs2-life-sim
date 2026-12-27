import type { MercatoHistoryItem } from "./mercatoExports";
import type { CareerTimelineRow } from "./captainAndTryoutEngine";

export type TimelineFilterId = "all" | "titles" | "transfers";
export type MercatoHistoryFilterId = "all" | "transfers" | "trades" | "ai";

const PLACEHOLDER_TEAMS = new Set(["agent libre", "circuit pro", "free agent", ""]);

export function isTimelineTransferRow(row: CareerTimelineRow, nextChronoOlder?: CareerTimelineRow): boolean {
  if (row.hasTransfer) return true;
  if (nextChronoOlder) {
    const cur = row.team.trim().toLowerCase();
    const prev = nextChronoOlder.team.trim().toLowerCase();
    if (!PLACEHOLDER_TEAMS.has(cur) && !PLACEHOLDER_TEAMS.has(prev) && cur !== prev) {
      return true;
    }
  }
  return row.milestones.some((m) =>
    /transfer|mercato|banc|bench|kick|crise|loan|prêt/i.test(m)
  );
}

const FREE_AGENT_ALIASES = [
  "agent libre",
  "free agent",
  "agente libre",
  "agente livre",
  "свободный агент"
];

export function filterCareerTimeline(
  rows: ReadonlyArray<CareerTimelineRow>,
  filter: TimelineFilterId,
  query: string
): CareerTimelineRow[] {
  const q = query.trim().toLowerCase();
  return rows.filter((row, idx) => {
    const olderRow = rows[idx + 1];
    if (filter === "titles" && row.titles.length === 0) return false;
    if (filter === "transfers" && !isTimelineTransferRow(row, olderRow)) return false;
    if (!q) return true;
    const isFreeAgent = row.team.trim().toLowerCase() === "agent libre";
    const haystack = [
      String(row.year),
      row.team,
      ...(isFreeAgent ? FREE_AGENT_ALIASES : []),
      row.role,
      ...row.titles,
      ...row.milestones
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function matchesMercatoHistoryFilter(
  item: MercatoHistoryItem,
  filter: MercatoHistoryFilterId
): boolean {
  if (filter === "all") return true;
  if (filter === "transfers") return item.mode === "buyout" || item.mode === "sell";
  if (filter === "trades") return item.mode === "2team" || item.mode === "3team" || item.mode === "counter";
  return item.mode === "ai_trade";
}

export function filterMercatoHistory(
  history: ReadonlyArray<MercatoHistoryItem> | undefined,
  filter: MercatoHistoryFilterId,
  limit = 12
): MercatoHistoryItem[] {
  if (!history || history.length === 0) return [];
  const safeLimit = Number.isFinite(limit) ? limit : 12;
  const cap = Math.max(1, Math.min(24, Math.floor(safeLimit)));
  return history.filter((item) => matchesMercatoHistoryFilter(item, filter)).slice(0, cap);
}

export function sumMercatoNetBalance(items: ReadonlyArray<MercatoHistoryItem> | undefined): number {
  if (!items || items.length === 0) return 0;
  let total = 0;
  for (const item of items) {
    if (typeof item.cashDelta === "number" && Number.isFinite(item.cashDelta)) {
      total += item.cashDelta;
    }
  }
  return Math.round(total);
}

export interface TacticalCallStats {
  reads: number;
  countered: number;
  total: number;
}

export function recordTacticalCallStat(
  prev: TacticalCallStats,
  outcome: "read" | "countered" | "neutral"
): TacticalCallStats {
  return {
    reads: prev.reads + (outcome === "read" ? 1 : 0),
    countered: prev.countered + (outcome === "countered" ? 1 : 0),
    total: prev.total + 1
  };
}
