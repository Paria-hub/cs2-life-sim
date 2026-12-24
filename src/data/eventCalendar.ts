export type EventOrganizer = "HLTV" | "ESL" | "IEM" | "PGL" | "BLAST" | "DH" | "MLG" | "EL" | "EWC";
export type EventCategory = "awards" | "major" | "stier" | "stage";

export interface CalendarEventDef {
  id: string;
  name: string;
  organizer: EventOrganizer;
  category: EventCategory;
  /** 0-indexed month (0 = Jan, 11 = Dec) */
  month: number;
  /** 1-indexed day of month */
  day: number;
  /** Approximate duration in days */
  durationDays: number;
}

export interface UpcomingEvent extends CalendarEventDef {
  year: number;
  daysUntil: number;
  isOngoing: boolean;
}

export const ORGANIZER_BADGE: Record<EventOrganizer, { bg: string; fg: string; short: string }> = {
  HLTV: { bg: "#f6d39c", fg: "#1b1408", short: "HL" },
  BLAST: { bg: "#020617", fg: "#3b82f6", short: "BL" },
  PGL: { bg: "#18080a", fg: "#ef4444", short: "PGL" },
  IEM: { bg: "#0f172a", fg: "#f8fafc", short: "IEM" },
  ESL: { bg: "#0c1f35", fg: "#38bdf8", short: "ESL" },
  DH: { bg: "#1f0e06", fg: "#f97316", short: "DH" },
  MLG: { bg: "#091829", fg: "#ef4444", short: "MLG" },
  EL: { bg: "#111827", fg: "#22d3ee", short: "EL" },
  EWC: { bg: "#181408", fg: "#facc15", short: "EWC" }
};

function buildEventsForYear(year: number): CalendarEventDef[] {
  if (year === 2013) {
    return [
      { id: `hltv-top20-${year}`, name: `HLTV Top 20 (2012)`, organizer: "HLTV", category: "awards", month: 0, day: 15, durationDays: 5 },
      { id: `dh-summer-${year}`, name: `DreamHack Summer`, organizer: "DH", category: "stier", month: 5, day: 15, durationDays: 3 },
      { id: `sltv-s7-${year}`, name: `StarLadder StarSeries VII`, organizer: "ESL", category: "stier", month: 9, day: 10, durationDays: 4 },
      { id: `eswc-${year}`, name: `ESWC Paris`, organizer: "ESL", category: "stier", month: 9, day: 30, durationDays: 4 },
      { id: `dh-winter-${year}`, name: `DreamHack Winter 2013`, organizer: "DH", category: "major", month: 10, day: 28, durationDays: 3 }
    ];
  }

  if (year === 2014) {
    return [
      { id: `hltv-top20-${year}`, name: `HLTV Top 20 (2013)`, organizer: "HLTV", category: "awards", month: 0, day: 15, durationDays: 5 },
      { id: `katowice-${year}`, name: `EMS One Katowice`, organizer: "ESL", category: "major", month: 2, day: 13, durationDays: 4 },
      { id: `dh-summer-${year}`, name: `DreamHack Summer`, organizer: "DH", category: "stier", month: 5, day: 14, durationDays: 3 },
      { id: `cologne-${year}`, name: `ESL One Cologne`, organizer: "ESL", category: "major", month: 7, day: 14, durationDays: 4 },
      { id: `eswc-${year}`, name: `ESWC Paris`, organizer: "ESL", category: "stier", month: 9, day: 29, durationDays: 4 },
      { id: `dh-winter-${year}`, name: `DreamHack Winter 2014`, organizer: "DH", category: "major", month: 10, day: 27, durationDays: 3 }
    ];
  }

  if (year <= 2016) {
    const events: CalendarEventDef[] = [
      { id: `hltv-top20-${year}`, name: `HLTV Top 20 (${year - 1})`, organizer: "HLTV", category: "awards", month: 0, day: 15, durationDays: 5 },
      ...(year >= 2016 ? [{ id: `iem-kato-${year}`, name: `IEM Katowice`, organizer: "IEM" as const, category: "stier" as const, month: 2, day: 2, durationDays: 5 }] : []),
      { id: `spring-maj-${year}`, name: year === 2016 ? "MLG Columbus" : "ESL One Katowice", organizer: year === 2016 ? "MLG" : "ESL", category: "major", month: 2, day: 29, durationDays: 6 },
      { id: `epl-s-${year}`, name: `ESL Pro League Finals`, organizer: "ESL", category: "stier", month: 4, day: 11, durationDays: 5 },
      { id: `cologne-${year}`, name: `ESL One Cologne`, organizer: "ESL", category: "major", month: 6, day: 5, durationDays: 6 },
      { id: `fall-maj-${year}`, name: year === 2015 ? "DreamHack Cluj-Napoca" : "EPICENTER Moscow", organizer: year === 2015 ? "DH" : "ESL", category: year === 2015 ? "major" : "stier", month: 9, day: 28, durationDays: 5 },
      ...(year === 2016 ? [{ id: `eleague-${year}`, name: `ELEAGUE Season`, organizer: "EL" as const, category: "stier" as const, month: 10, day: 30, durationDays: 4 }] : [])
    ];
    return events;
  }

  if (year <= 2018) {
    return [
      { id: `hltv-top20-${year}`, name: `HLTV Top 20 (${year - 1})`, organizer: "HLTV", category: "awards", month: 0, day: 14, durationDays: 6 },
      { id: `winter-maj-${year}`, name: year === 2017 ? "ELEAGUE Atlanta" : "ELEAGUE Boston", organizer: "EL", category: "major", month: 0, day: 22, durationDays: 7 },
      { id: `iem-kato-${year}`, name: `IEM Katowice`, organizer: "IEM", category: "stier", month: 1, day: 27, durationDays: 6 },
      { id: `dh-masters-${year}`, name: `DreamHack Masters`, organizer: "DH", category: "stier", month: 3, day: 18, durationDays: 5 },
      { id: `cologne-${year}`, name: `ESL One Cologne`, organizer: "ESL", category: "stier", month: 6, day: 3, durationDays: 6 },
      { id: `fall-maj-${year}`, name: year === 2017 ? "PGL Kraków" : "FACEIT London", organizer: year === 2017 ? "PGL" : "ESL", category: "major", month: 8, day: 5, durationDays: 12 },
      { id: `blast-pro-${year}`, name: `BLAST Pro Series`, organizer: "BLAST", category: "stier", month: 10, day: 2, durationDays: 3 },
      { id: `epl-w-${year}`, name: `ESL Pro League Finals`, organizer: "ESL", category: "stier", month: 11, day: 4, durationDays: 6 }
    ];
  }

  if (year <= 2022) {
    if (year === 2020 || year === 2021) {
      return [
        { id: `hltv-top20-${year}`, name: `HLTV Top 20 (${year - 1})`, organizer: "HLTV", category: "awards", month: 0, day: 15, durationDays: 6 },
        { id: `iem-kato-maj-${year}`, name: `IEM Katowice Major`, organizer: "IEM", category: "major", month: 1, day: 15, durationDays: 12 },
        { id: `epl-${year}`, name: `ESL Pro League`, organizer: "ESL", category: "stier", month: 2, day: 20, durationDays: 14 },
        { id: `spring-maj-${year}`, name: year === 2020 ? "ESL One Rio Major" : "IEM Cologne Major", organizer: year === 2020 ? "ESL" : "IEM", category: "major", month: 4, day: 9, durationDays: 14 },
        { id: `iem-col-${year}`, name: year === 2020 ? "IEM Cologne" : "ESL Pro League Fall", organizer: year === 2020 ? "IEM" : "ESL", category: "stier", month: 6, day: 6, durationDays: 12 },
        { id: `fall-maj-${year}`, name: year === 2020 ? "IEM Global Challenge Major" : "PGL Stockholm Major", organizer: year === 2020 ? "IEM" : "PGL", category: "major", month: 9, day: 26, durationDays: 14 },
        { id: `blast-wf-${year}`, name: `BLAST World Final`, organizer: "BLAST", category: "stier", month: 11, day: 14, durationDays: 5 }
      ];
    }
    const events: CalendarEventDef[] = [
      { id: `hltv-top20-${year}`, name: `HLTV Top 20 (${year - 1})`, organizer: "HLTV", category: "awards", month: 0, day: 15, durationDays: 6 },
      ...(year === 2022 ? [{ id: `iem-kato-${year}`, name: `IEM Katowice`, organizer: "IEM" as const, category: "stier" as const, month: 1, day: 15, durationDays: 12 }] : []),
      { id: `epl-${year}`, name: `ESL Pro League`, organizer: "ESL", category: "stier", month: 2, day: 20, durationDays: 14 },
      { id: `spring-maj-${year}`, name: year === 2019 ? "IEM Katowice Major" : "PGL Antwerp Major", organizer: year === 2022 ? "PGL" : "IEM", category: "major", month: 4, day: 9, durationDays: 14 },
      { id: `iem-col-${year}`, name: `IEM Cologne`, organizer: "IEM", category: "stier", month: 6, day: 6, durationDays: 12 },
      { id: `fall-maj-${year}`, name: year === 2019 ? "StarLadder Berlin Major" : "IEM Rio Major", organizer: "IEM", category: "major", month: 9, day: 26, durationDays: 14 },
      { id: `blast-wf-${year}`, name: `BLAST World Final`, organizer: "BLAST", category: "stier", month: 11, day: 14, durationDays: 5 }
    ];
    return events;
  }

  if (year <= 2025) {
    return [
      { id: `hltv-awards-${year}`, name: `HLTV Awards ${year - 1}`, organizer: "HLTV", category: "awards", month: 0, day: 11, durationDays: 1 },
      { id: `blast-bounty-${year}`, name: year >= 2025 ? `BLAST Bounty` : `BLAST Premier Spring Groups`, organizer: "BLAST", category: "stier", month: 0, day: 18, durationDays: 7 },
      { id: `iem-kato-${year}`, name: `IEM Katowice`, organizer: "IEM", category: "stier", month: 1, day: 1, durationDays: 11 },
      { id: `epl-${year}`, name: `ESL Pro League`, organizer: "ESL", category: "stier", month: 2, day: 16, durationDays: 14 },
      { id: `spring-maj-${year}`, name: year === 2024 ? "PGL Copenhagen Major" : year === 2025 ? "BLAST Austin Major" : "BLAST Paris Major", organizer: year === 2024 ? "PGL" : "BLAST", category: "major", month: 4, day: 15, durationDays: 14 },
      { id: `iem-col-${year}`, name: `IEM Cologne`, organizer: "IEM", category: "stier", month: 7, day: 7, durationDays: 12 },
      { id: `ewc-${year}`, name: year >= 2024 ? `Esports World Cup` : `Gamers8`, organizer: "EWC", category: "stier", month: 7, day: 21, durationDays: 5 },
      { id: `winter-maj-${year}`, name: year === 2024 ? "PW Shanghai Major" : year === 2025 ? "StarLadder Budapest Major" : "BLAST World Final", organizer: year === 2023 ? "BLAST" : "PGL", category: year === 2023 ? "stier" : "major", month: 10, day: 24, durationDays: 14 }
    ];
  }

  // 2026+ modern HLTV calendar (HLTV Awards in Jan rewards the previous year, e.g. Jan 9, 2027 = HLTV Awards 2026)
  return [
    { id: `hltv-awards-${year}`, name: `HLTV Awards ${year - 1}`, organizer: "HLTV", category: "awards", month: 0, day: 9, durationDays: 1 },
    { id: `blast-bounty-${year}`, name: `BLAST Bounty`, organizer: "BLAST", category: "stier", month: 0, day: 17, durationDays: 6 },
    { id: `pgl-bucharest-${year}`, name: `PGL Bucharest`, organizer: "PGL", category: "stier", month: 0, day: 24, durationDays: 8 },
    { id: `iem-krakow-s1-${year}`, name: `IEM Kraków Stage 1`, organizer: "IEM", category: "stage", month: 1, day: 3, durationDays: 3 },
    { id: `iem-krakow-${year}`, name: `IEM Kraków`, organizer: "IEM", category: "stier", month: 1, day: 6, durationDays: 10 },
    { id: `epl-${year}`, name: `ESL Pro League`, organizer: "ESL", category: "stier", month: 2, day: 14, durationDays: 14 },
    { id: `spring-maj-${year}`, name: year === 2026 ? "IEM Cologne Major" : `Spring Major ${year}`, organizer: year === 2026 ? "IEM" : "PGL", category: "major", month: 5, day: 10, durationDays: 14 },
    { id: `ewc-${year}`, name: `Esports World Cup`, organizer: "EWC", category: "stier", month: 7, day: 19, durationDays: 5 },
    { id: `blast-rivals-${year}`, name: `BLAST Rivals`, organizer: "BLAST", category: "stier", month: 9, day: 15, durationDays: 6 },
    { id: `winter-maj-${year}`, name: year === 2026 ? "PGL Major Singapore" : `Winter Major ${year}`, organizer: "PGL", category: "major", month: 11, day: 1, durationDays: 14 }
  ];
}

function toUtcMs(year: number, month: number, day: number): number {
  return Date.UTC(year, month, day);
}

/**
 * Computes upcoming HLTV events with exact day countdowns relative to the player's current date.
 */
export function getUpcomingEvents(
  year: number,
  month: number,
  day: number,
  limit = 5
): UpcomingEvent[] {
  const nowMs = toUtcMs(year, month, day);
  const candidates = [
    ...buildEventsForYear(year).map((e) => ({ ...e, year })),
    ...buildEventsForYear(year + 1).map((e) => ({ ...e, year: year + 1 }))
  ];

  const mapped: UpcomingEvent[] = [];
  for (const ev of candidates) {
    const startMs = toUtcMs(ev.year, ev.month, ev.day);
    const diffDays = Math.round((startMs - nowMs) / 86_400_000);
    const isOngoing = diffDays <= 0 && diffDays + ev.durationDays > 0;
    if (diffDays < 0 && !isOngoing) continue;
    mapped.push({
      ...ev,
      daysUntil: Math.max(0, diffDays),
      isOngoing
    });
  }

  mapped.sort((a, b) => a.daysUntil - b.daysUntil);
  return mapped.slice(0, limit);
}

export function getFullYearEvents(year: number): UpcomingEvent[] {
  return buildEventsForYear(year).map((e) => ({
    ...e,
    year,
    daysUntil: 0,
    isOngoing: false
  }));
}
