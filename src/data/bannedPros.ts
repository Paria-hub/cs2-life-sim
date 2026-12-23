export type BanType = "VAC_BAN" | "MATCH_FIXING" | "LAN_CHEAT" | "COACH_BUG";
export type BanLifecycleStatus = "active" | "scandal_now" | "banned" | "rehabilitated";

export interface BannedProDef {
  id: string;
  name: string;
  flag: string;
  team: string;
  banYear: number;
  /** 0-indexed month (0 = Jan, 9 = Oct, 10 = Nov) */
  banMonth: number;
  banType: BanType;
  duration: string;
  summary: string;
  /** Year when Valve's 5-year rule / sanction expiry enables eligibility (if applicable) */
  eligibleAfterYear?: number;
}

/**
 * Canonical Integrity Registry based on public Liquipedia / Valve / ESIC records.
 * Strict Zero-Spoiler Temporal Bounding: never expose a ban before its historical month/year.
 */
export const BANNED_PROS: readonly BannedProDef[] = [
  {
    id: "emilio",
    name: "emilio",
    flag: "🇸🇪",
    team: "Team Property",
    banYear: 2014,
    banMonth: 9, // Oct 2014
    banType: "VAC_BAN",
    duration: "Permanent (Valve)",
    summary: "VAC ban déclenché en plein match officiel diffusé en direct face à Planetkey Dynamics."
  },
  {
    id: "kqly",
    name: "KQLY",
    flag: "🇫🇷",
    team: "Titan",
    banYear: 2014,
    banMonth: 10, // Nov 2014
    banType: "VAC_BAN",
    duration: "Permanent (Valve)",
    summary: "Star française de Titan bannie par VAC quelques jours avant la DreamHack Winter 2014 — onde de choc mondiale."
  },
  {
    id: "sf",
    name: "Sf",
    flag: "🇫🇷",
    team: "Epsilon Esports",
    banYear: 2014,
    banMonth: 10, // Nov 2014
    banType: "VAC_BAN",
    duration: "Permanent (Valve)",
    summary: "VAC ban lors de la même vague que KQLY, provoquant la disqualification et l'éclatement d'Epsilon."
  },
  {
    id: "dazed",
    name: "DaZeD",
    flag: "🇺🇸",
    team: "iBUYPOWER",
    banYear: 2015,
    banMonth: 0, // Jan 2015
    banType: "MATCH_FIXING",
    duration: "Permanent (Valve Majors)",
    summary: "Scandale iBUYPOWER vs NetcodeGuides (match truqué pour des skins). Ban définitif des événements Valve."
  },
  {
    id: "steel",
    name: "steel",
    flag: "🇨🇦",
    team: "iBUYPOWER",
    banYear: 2015,
    banMonth: 0, // Jan 2015
    banType: "MATCH_FIXING",
    duration: "Permanent (Valve Majors)",
    summary: "Sanctionné avec le noyau iBUYPOWER pour trucage de match contre NetcodeGuides."
  },
  {
    id: "swag",
    name: "swag (brax)",
    flag: "🇺🇸",
    team: "iBUYPOWER",
    banYear: 2015,
    banMonth: 0, // Jan 2015
    banType: "MATCH_FIXING",
    duration: "Permanent (Valve Majors)",
    summary: "Prodige nord-américain banni des Majors avec iBUYPOWER en janvier 2015."
  },
  {
    id: "azk",
    name: "AZK",
    flag: "🇨🇦",
    team: "iBUYPOWER",
    banYear: 2015,
    banMonth: 0, // Jan 2015
    banType: "MATCH_FIXING",
    duration: "Permanent (Valve Majors)",
    summary: "Membre du roster iBUYPOWER exclu à vie des tournois sponsorisés par Valve."
  },
  {
    id: "forsaken",
    name: "forsaken",
    flag: "🇮🇳",
    team: "OpTic India",
    banYear: 2018,
    banMonth: 9, // Oct 2018
    banType: "LAN_CHEAT",
    duration: "Permanent (LAN / ESIC)",
    summary: "Pris en flagrant délit en plein LAN à eXTREMESLAND 2018 avec le fameux fichier « word.exe »."
  },
  {
    id: "jamppi",
    name: "Jamppi",
    flag: "🇫🇮",
    team: "ENCE",
    banYear: 2019,
    banMonth: 9, // Oct 2019
    banType: "VAC_BAN",
    duration: "Règle 5 ans Valve",
    summary: "Ancien compte banni par VAC empêchant sa participation aux Majors ; procès contre Valve en 2020 puis départ sur Valorant.",
    eligibleAfterYear: 2024
  },
  {
    id: "hunden",
    name: "HUNDEN",
    flag: "🇩🇰",
    team: "HEROIC",
    banYear: 2021,
    banMonth: 0, // Jan 2021
    banType: "COACH_BUG",
    duration: "2 ans (ESIC / Valve)",
    summary: "Scandale du Coach Spectator Bug documenté par l'ESIC et sanctionné par Valve début 2021.",
    eligibleAfterYear: 2023
  },
  {
    id: "rejin",
    name: "Rejin",
    flag: "🇩🇰",
    team: "MOUZ",
    banYear: 2021,
    banMonth: 0, // Jan 2021
    banType: "COACH_BUG",
    duration: "Suspension ESIC / Valve",
    summary: "Sanctionné lors de la vague Coach Bug pour exploitation de la caméra spectateur.",
    eligibleAfterYear: 2022
  },
  {
    id: "zoner",
    name: "zoneR",
    flag: "🇷🇺",
    team: "Hard Legion",
    banYear: 2021,
    banMonth: 0, // Jan 2021
    banType: "COACH_BUG",
    duration: "Ban Majors (Valve)",
    summary: "L'une des sanctions les plus lourdes du scandale Coach Spectator Bug."
  }
];

export function getBanTypeLabel(banType: BanType): string {
  switch (banType) {
    case "VAC_BAN": return "VAC BAN";
    case "MATCH_FIXING": return "VALVE BAN";
    case "LAN_CHEAT": return "LAN CHEAT";
    case "COACH_BUG": return "ESIC BAN";
  }
}

/**
 * Temporal Lifecycle State Machine for a banned pro player/coach.
 */
export function getProBanStatus(
  entry: BannedProDef,
  year: number,
  month = 11
): BanLifecycleStatus {
  if (year < entry.banYear || (year === entry.banYear && month < entry.banMonth)) {
    return "active";
  }
  if (year === entry.banYear && month === entry.banMonth) {
    return "scandal_now";
  }
  if (entry.eligibleAfterYear !== undefined && year >= entry.eligibleAfterYear) {
    return "rehabilitated";
  }
  return "banned";
}

/**
 * Events happening on the exact simulated month (`BREAKING` alerts for Journal & Mercato).
 */
export function getActiveScandalsForMonth(year: number, month: number): BannedProDef[] {
  return BANNED_PROS.filter((p) => p.banYear === year && p.banMonth === month);
}

/**
 * Strict Zero-Spoiler archive: returns ONLY bans that have already occurred by `year`.
 */
export function getArchivedBansForYear(year: number, month = 11): BannedProDef[] {
  return BANNED_PROS.filter((p) => p.banYear < year || (p.banYear === year && p.banMonth <= month));
}

export function getIntegrityRuleEventsForMonth(year: number, month: number): string[] {
  if (year === 2021 && month === 3) {
    return ["Réforme Valve (Avril 2021) : Nouvelle « Règle des 5 ans » — certains bans VAC anciens deviennent éligibles aux Majors."];
  }
  return [];
}
