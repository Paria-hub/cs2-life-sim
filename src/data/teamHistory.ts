export interface TeamJerseyPalette {
  bg: string;
  jersey: string;
  accent: string;
  headset: string;
}

/**
 * Single Source of Truth for official team jersey & logo colors across all eras.
 * Shared by `<TeamLogo />` (16x16 Pixel Art) and `<ProPortrait />` (uniform team jerseys).
 */
export const TEAM_JERSEY_PALETTE: Record<string, TeamJerseyPalette> = {
  "Team Vitality": { bg: "#171408", jersey: "#181a1f", accent: "#facc15", headset: "#facc15" },
  "Team Spirit": { bg: "#08171e", jersey: "#10161f", accent: "#22d3ee", headset: "#22d3ee" },
  "G2 Esports": { bg: "#180d0e", jersey: "#141417", accent: "#ef4444", headset: "#ef4444" },
  "NAVI": { bg: "#171407", jersey: "#141414", accent: "#facc15", headset: "#facc15" },
  "FaZe Clan": { bg: "#1a0b0c", jersey: "#151518", accent: "#ef4444", headset: "#ef4444" },
  "MOUZ": { bg: "#1c0a0f", jersey: "#1a1115", accent: "#e11d48", headset: "#e11d48" },
  "Falcons": { bg: "#061e17", jersey: "#0f1c18", accent: "#10b981", headset: "#10b981" },
  "MongolZ": { bg: "#1a1407", jersey: "#1e1a12", accent: "#eab308", headset: "#eab308" },
  "Astralis": { bg: "#1c090c", jersey: "#181013", accent: "#ef4444", headset: "#ef4444" },
  "Team Liquid": { bg: "#091829", jersey: "#111b2a", accent: "#60a5fa", headset: "#60a5fa" },
  "FURIA": { bg: "#0d0f13", jersey: "#111216", accent: "#e2e8f0", headset: "#cbd5e1" },
  "3DMAX": { bg: "#1c0a0a", jersey: "#191112", accent: "#dc2626", headset: "#dc2626" },
  "Virtus.pro": { bg: "#1f1107", jersey: "#1a130e", accent: "#f97316", headset: "#f97316" },
  "Eternal Fire": { bg: "#1f0e06", jersey: "#1b120e", accent: "#fb923c", headset: "#fb923c" },
  "HEROIC": { bg: "#1b0b0e", jersey: "#181113", accent: "#f43f5e", headset: "#f43f5e" },
  "GamerLegion": { bg: "#081a22", jersey: "#0f1a20", accent: "#2dd4bf", headset: "#2dd4bf" },
  "Complexity": { bg: "#091426", jersey: "#111a2c", accent: "#3b82f6", headset: "#3b82f6" },
  "BIG": { bg: "#121720", jersey: "#171c24", accent: "#f8fafc", headset: "#cbd5e1" },
  "paiN Gaming": { bg: "#1f0909", jersey: "#1a1010", accent: "#f87171", headset: "#f87171" },
  "MIBR": { bg: "#0b1c12", jersey: "#101e16", accent: "#facc15", headset: "#22c55e" },
  "SAW": { bg: "#0e171f", jersey: "#151c24", accent: "#94a3b8", headset: "#94a3b8" },
  "FlyQuest": { bg: "#071c15", jersey: "#0e1c16", accent: "#4ade80", headset: "#4ade80" },
  "Ninjas in Pyjamas": { bg: "#161b08", jersey: "#171a10", accent: "#a3e635", headset: "#a3e635" },
  "ENCE": { bg: "#1a1207", jersey: "#181410", accent: "#fb923c", headset: "#fb923c" },
  "Imperial": { bg: "#091c14", jersey: "#0e1d17", accent: "#22c55e", headset: "#22c55e" },
  "FNATIC": { bg: "#1b1005", jersey: "#19130c", accent: "#f97316", headset: "#f97316" },
  "Cloud9": { bg: "#071824", jersey: "#0d1a24", accent: "#38bdf8", headset: "#38bdf8" },
  // Historical / Defunct / Rebranded Organizations
  "Titan": { bg: "#071728", jersey: "#0f2033", accent: "#38bdf8", headset: "#38bdf8" },
  "VeryGames": { bg: "#1a0a0e", jersey: "#1d1014", accent: "#f43f5e", headset: "#f43f5e" },
  "EnVyUs": { bg: "#081226", jersey: "#0f1b33", accent: "#60a5fa", headset: "#60a5fa" },
  "LDLC": { bg: "#091829", jersey: "#111b2a", accent: "#38bdf8", headset: "#f8fafc" },
  "Luminosity": { bg: "#081a24", jersey: "#0f202a", accent: "#22d3ee", headset: "#facc15" },
  "SK Gaming": { bg: "#0a1728", jersey: "#101e30", accent: "#60a5fa", headset: "#e2e8f0" },
  "HellRaisers": { bg: "#1d0909", jersey: "#1a1010", accent: "#ef4444", headset: "#ef4444" }
};

export function getTeamPalette(teamName?: string): TeamJerseyPalette | null {
  if (!teamName) return null;
  const trimmed = teamName.trim();
  if (TEAM_JERSEY_PALETTE[trimmed]) return TEAM_JERSEY_PALETTE[trimmed]!;
  // Try case-insensitive / partial match (e.g. "SK / MIBR" -> "SK Gaming" or "MIBR")
  const lower = trimmed.toLowerCase();
  for (const [k, v] of Object.entries(TEAM_JERSEY_PALETTE)) {
    if (lower === k.toLowerCase() || lower.includes(k.toLowerCase())) return v;
  }
  return null;
}

export interface HistoricalOrgDef {
  name: string;
  country: string;
  activeFrom: number;
  activeTo: number;
  successor?: string;
  note: string;
}

export const HISTORICAL_ORGS: readonly HistoricalOrgDef[] = [
  { name: "VeryGames", country: "🇫🇷", activeFrom: 2013, activeTo: 2013, successor: "Titan", note: "Domination franco-belge aux débuts de CS:GO avant le rachat par Titan." },
  { name: "Titan", country: "🇫🇷", activeFrom: 2014, activeTo: 2016, successor: "G2 Esports", note: "L'ère kennyS & shox — fermeture début 2016, le roster rejoint G2 Esports." },
  { name: "LDLC", country: "🇫🇷", activeFrom: 2013, activeTo: 2015, successor: "EnVyUs", note: "Champions de la DreamHack Winter 2014 avant le transfert vers EnVyUs." },
  { name: "EnVyUs", country: "🇫🇷", activeFrom: 2014, activeTo: 2018, note: "Vainqueurs du Major Cluj-Napoca 2015 (kennyS, apEX, Happy, NBK-, kioShiMa)." },
  { name: "Luminosity", country: "🇧🇷", activeFrom: 2015, activeTo: 2016, successor: "SK Gaming", note: "Champions MLG Columbus 2016 avant le rebrand mythique vers SK Gaming." },
  { name: "SK Gaming", country: "🇧🇷", activeFrom: 2016, activeTo: 2018, successor: "MIBR", note: "Doublé historique Major (Cologne 2016) avec coldzera, FalleN, fer, TACO." },
  { name: "HellRaisers", country: "🇪🇺", activeFrom: 2014, activeTo: 2019, note: "Tremplin de nombreuses stars CIS/EU (s1mple, woxic, DeadFox)." }
];

export function getDefunctOrgs(currentYear: number): HistoricalOrgDef[] {
  return HISTORICAL_ORGS.filter((org) => org.activeTo < currentYear);
}

export function getEraHistoricalEvents(year: number): string[] {
  const events: string[] = [];
  if (year === 2014) events.push("Histoire CS:GO : VeryGames devient Titan (début de l'ère kennyS).");
  if (year === 2015) events.push("Histoire CS:GO : L'effectif champion Major de LDLC signe chez EnVyUs.");
  if (year === 2016) events.push("Histoire CS:GO : Fin de Titan (roster vers G2 Esports) & Luminosity passe chez SK Gaming.");
  if (year === 2018) events.push("Histoire CS:GO : Fin d'EnVyUs et rebrand SK Gaming → MIBR ; naissance de Team Vitality CS.");
  if (year === 2023) events.push("Histoire CS : Sortie officielle de Counter-Strike 2 & montée de Falcons / Team Spirit.");
  return events;
}

export interface HistoricalHltvAwards {
  year: number;
  teamOfTheYear: { name: string; country: string; note: string };
  top3: Array<{ rank: 1 | 2 | 3; name: string; team: string; flag: string; rating: number }>;
  panel: {
    opener: { name: string; team: string; flag: string };
    closer: { name: string; team: string; flag: string };
    awper: { name: string; team: string; flag: string };
    igl: { name: string; team: string; flag: string };
    backbone: { name: string; team: string; flag: string };
    rookie: { name: string; team: string; flag: string };
    coach: { name: string; team: string; flag: string };
  };
}

/**
 * Canonical historical HLTV Awards winners (e.g. HLTV Awards 2025 held Jan 10, 2026 in Belgrade).
 */
export const HISTORICAL_HLTV_AWARDS: Record<number, HistoricalHltvAwards> = {
  2025: {
    year: 2025,
    teamOfTheYear: {
      name: "Team Vitality",
      country: "🇫🇷",
      note: "N°1 mondial HLTV Awards 2025 (Belgrade) devant Spirit & MOUZ"
    },
    top3: [
      { rank: 1, name: "ZywOo", team: "Team Vitality", flag: "🇫🇷", rating: 1.34 },
      { rank: 2, name: "donk", team: "Team Spirit", flag: "🇷🇺", rating: 1.35 },
      { rank: 3, name: "ropz", team: "Team Vitality", flag: "🇪🇪", rating: 1.20 }
    ],
    panel: {
      opener: { name: "donk", team: "Team Spirit", flag: "🇷🇺" },
      closer: { name: "ropz", team: "Team Vitality", flag: "🇪🇪" },
      awper: { name: "ZywOo", team: "Team Vitality", flag: "🇫🇷" },
      igl: { name: "apEX", team: "Team Vitality", flag: "🇫🇷" },
      backbone: { name: "mezii", team: "Team Vitality", flag: "🇬🇧" },
      rookie: { name: "molodoy", team: "FURIA", flag: "🇰🇿" },
      coach: { name: "XTQZZZ", team: "Team Vitality", flag: "🇫🇷" }
    }
  }
};

export interface PlayerHistoryDef {
  iconicTeam?: string;
  majors: Array<{ year: number; event: string; mvp?: boolean }>;
  bigEvents?: Array<{ year: number; event: string; mvp?: boolean }>;
  top20Years: Array<{ year: number; rank: number }>;
  hltvAwards?: Array<{ year: number; label: string }>;
  retiredYear?: number;
  timeline: Array<{ years: string; team: string }>;
}

const PRO_HISTORY: Record<string, PlayerHistoryDef> = {
  ZywOo: {
    iconicTeam: "Team Vitality",
    majors: [
      { year: 2023, event: "BLAST.tv Paris Major", mvp: true },
      { year: 2025, event: "BLAST.tv Austin Major 2025", mvp: true },
      { year: 2025, event: "StarLadder Budapest Major 2025", mvp: true }
    ],
    bigEvents: [
      { year: 2019, event: "ECS Season 7", mvp: true },
      { year: 2019, event: "EPICENTER 2019", mvp: true },
      { year: 2020, event: "IEM Beijing EU", mvp: true },
      { year: 2021, event: "IEM Winter 2021", mvp: true },
      { year: 2022, event: "ESL Pro League S16", mvp: true },
      { year: 2023, event: "IEM Rio 2023", mvp: true },
      { year: 2023, event: "BLAST World Final 2023", mvp: true },
      { year: 2024, event: "IEM Cologne 2024", mvp: true },
      { year: 2025, event: "IEM Katowice 2025", mvp: true },
      { year: 2025, event: "ESL Pro League S21", mvp: true }
    ],
    top20Years: [
      { year: 2019, rank: 1 }, { year: 2020, rank: 1 }, { year: 2021, rank: 2 },
      { year: 2022, rank: 2 }, { year: 2023, rank: 1 }, { year: 2024, rank: 3 }, { year: 2025, rank: 1 }
    ],
    hltvAwards: [
      { year: 2025, label: "Player of the Year (#1)" },
      { year: 2025, label: "AWPer of the Year" }
    ],
    timeline: [{ years: "2018–2026", team: "Team Vitality" }]
  },
  donk: {
    iconicTeam: "Team Spirit",
    majors: [{ year: 2024, event: "Perfect World Shanghai Major", mvp: true }],
    bigEvents: [
      { year: 2024, event: "IEM Katowice 2024", mvp: true },
      { year: 2024, event: "BLAST Spring Final 2024", mvp: true },
      { year: 2025, event: "BLAST Bounty 2025", mvp: true }
    ],
    top20Years: [{ year: 2024, rank: 1 }, { year: 2025, rank: 2 }],
    hltvAwards: [
      { year: 2024, label: "Player of the Year (#1)" },
      { year: 2024, label: "Rookie of the Year" },
      { year: 2025, label: "Opener of the Year" }
    ],
    timeline: [{ years: "2023–2026", team: "Team Spirit" }]
  },
  ropz: {
    iconicTeam: "Team Vitality",
    majors: [
      { year: 2022, event: "PGL Antwerp Major" },
      { year: 2025, event: "BLAST.tv Austin Major 2025" },
      { year: 2025, event: "StarLadder Budapest Major 2025" }
    ],
    bigEvents: [
      { year: 2019, event: "ESL Pro League S10", mvp: true },
      { year: 2022, event: "IEM Katowice 2022" },
      { year: 2022, event: "IEM Cologne 2022" },
      { year: 2023, event: "ESL Pro League S18", mvp: true },
      { year: 2023, event: "IEM Sydney 2023", mvp: true },
      { year: 2025, event: "IEM Katowice 2025" }
    ],
    top20Years: [
      { year: 2018, rank: 19 }, { year: 2019, rank: 10 }, { year: 2020, rank: 7 },
      { year: 2021, rank: 18 }, { year: 2022, rank: 8 }, { year: 2023, rank: 3 }, { year: 2025, rank: 3 }
    ],
    hltvAwards: [{ year: 2025, label: "Closer of the Year" }],
    timeline: [
      { years: "2017–2021", team: "MOUZ" },
      { years: "2022–2024", team: "FaZe Clan" },
      { years: "2025–2026", team: "Team Vitality" }
    ]
  },
  mezii: {
    iconicTeam: "Team Vitality",
    majors: [
      { year: 2025, event: "BLAST.tv Austin Major 2025" },
      { year: 2025, event: "StarLadder Budapest Major 2025" }
    ],
    bigEvents: [
      { year: 2023, event: "BLAST World Final 2023" },
      { year: 2024, event: "IEM Cologne 2024" },
      { year: 2025, event: "IEM Katowice 2025" }
    ],
    top20Years: [],
    hltvAwards: [{ year: 2025, label: "Anchor of the Year" }],
    timeline: [
      { years: "2022–2023", team: "FNATIC" },
      { years: "2023–2026", team: "Team Vitality" }
    ]
  },
  flameZ: {
    iconicTeam: "Team Vitality",
    majors: [
      { year: 2025, event: "BLAST.tv Austin Major 2025" },
      { year: 2025, event: "StarLadder Budapest Major 2025" }
    ],
    bigEvents: [
      { year: 2023, event: "BLAST World Final 2023" },
      { year: 2024, event: "IEM Cologne 2024" },
      { year: 2025, event: "IEM Katowice 2025" }
    ],
    top20Years: [{ year: 2024, rank: 7 }],
    timeline: [
      { years: "2021–2023", team: "OG" },
      { years: "2023–2026", team: "Team Vitality" }
    ]
  },
  molodoy: {
    iconicTeam: "FURIA",
    majors: [{ year: 2026, event: "PGL Major Singapore 2026", mvp: true }],
    bigEvents: [],
    top20Years: [],
    hltvAwards: [{ year: 2025, label: "Rookie of the Year" }],
    timeline: [{ years: "2025–2027", team: "FURIA" }]
  },
  s1mple: {
    iconicTeam: "NAVI",
    majors: [{ year: 2021, event: "PGL Stockholm Major", mvp: true }],
    bigEvents: [
      { year: 2016, event: "ESL One New York 2016", mvp: true },
      { year: 2018, event: "ESL One Cologne 2018", mvp: true },
      { year: 2018, event: "BLAST Copenhagen 2018", mvp: true },
      { year: 2020, event: "IEM Katowice 2020", mvp: true },
      { year: 2021, event: "IEM Cologne 2021", mvp: true },
      { year: 2021, event: "ESL Pro League S14", mvp: true },
      { year: 2021, event: "BLAST World Final 2021", mvp: true },
      { year: 2022, event: "BLAST Spring Final 2022", mvp: true }
    ],
    top20Years: [
      { year: 2016, rank: 4 }, { year: 2017, rank: 8 }, { year: 2018, rank: 1 },
      { year: 2019, rank: 2 }, { year: 2020, rank: 2 }, { year: 2021, rank: 1 }, { year: 2022, rank: 1 }, { year: 2023, rank: 7 }
    ],
    timeline: [
      { years: "2014–2015", team: "HellRaisers" },
      { years: "2016", team: "Team Liquid" },
      { years: "2016–2024", team: "NAVI" }
    ]
  },
  apEX: {
    iconicTeam: "Team Vitality",
    majors: [
      { year: 2015, event: "DreamHack Cluj-Napoca" },
      { year: 2023, event: "BLAST.tv Paris Major" },
      { year: 2025, event: "BLAST.tv Austin Major 2025" },
      { year: 2025, event: "StarLadder Budapest Major 2025" }
    ],
    bigEvents: [
      { year: 2015, event: "IEM Gamescom 2015" },
      { year: 2017, event: "DreamHack Masters Malmö 2017" },
      { year: 2022, event: "ESL Pro League S16" },
      { year: 2024, event: "IEM Cologne 2024" },
      { year: 2025, event: "IEM Katowice 2025" }
    ],
    top20Years: [{ year: 2014, rank: 15 }, { year: 2015, rank: 18 }],
    hltvAwards: [{ year: 2025, label: "IGL of the Year" }],
    timeline: [
      { years: "2014–2015", team: "Titan" },
      { years: "2015–2018", team: "EnVyUs" },
      { years: "2018–2026", team: "Team Vitality" }
    ]
  },
  karrigan: {
    iconicTeam: "FaZe Clan",
    majors: [
      { year: 2022, event: "PGL Antwerp Major" },
      { year: 2026, event: "IEM Cologne Major 2026" }
    ],
    bigEvents: [
      { year: 2017, event: "SL i-League S3" },
      { year: 2017, event: "ESL One New York 2017" },
      { year: 2018, event: "IEM Sydney 2018" },
      { year: 2022, event: "IEM Katowice 2022" },
      { year: 2022, event: "IEM Cologne 2022" },
      { year: 2023, event: "IEM Sydney 2023" },
      { year: 2024, event: "IEM Chengdu 2024" }
    ],
    top20Years: [],
    timeline: [
      { years: "2015–2016", team: "Astralis" },
      { years: "2016–2018", team: "FaZe Clan" },
      { years: "2019–2021", team: "MOUZ" },
      { years: "2021–2025", team: "FaZe Clan" },
      { years: "2026–2027", team: "Falcons" }
    ]
  },
  b1t: {
    iconicTeam: "NAVI",
    majors: [
      { year: 2021, event: "PGL Stockholm Major" },
      { year: 2024, event: "PGL Copenhagen Major" }
    ],
    bigEvents: [
      { year: 2021, event: "IEM Cologne 2021" },
      { year: 2021, event: "ESL Pro League S14" },
      { year: 2024, event: "EWC 2024", mvp: true },
      { year: 2024, event: "ESL Pro League S20" }
    ],
    top20Years: [{ year: 2021, rank: 9 }, { year: 2022, rank: 16 }, { year: 2024, rank: 9 }],
    timeline: [{ years: "2020–2026", team: "NAVI" }]
  },
  FalleN: {
    iconicTeam: "SK Gaming",
    majors: [
      { year: 2016, event: "MLG Columbus 2016" },
      { year: 2016, event: "ESL One Cologne 2016" },
      { year: 2026, event: "PGL Major Singapore 2026" }
    ],
    bigEvents: [
      { year: 2016, event: "DreamHack Austin 2016", mvp: true },
      { year: 2017, event: "IEM Sydney 2017", mvp: true },
      { year: 2017, event: "ESL One Cologne 2017", mvp: true },
      { year: 2017, event: "EPICENTER 2017" }
    ],
    top20Years: [{ year: 2016, rank: 2 }, { year: 2017, rank: 6 }],
    timeline: [
      { years: "2015–2016", team: "Luminosity" },
      { years: "2016–2018", team: "SK Gaming" },
      { years: "2018–2020", team: "MIBR" },
      { years: "2021–2022", team: "Team Liquid" },
      { years: "2023–2026", team: "FURIA" }
    ]
  },
  Maka: {
    iconicTeam: "3DMAX",
    majors: [],
    bigEvents: [{ year: 2024, event: "Skyesports Championship" }],
    top20Years: [],
    timeline: [{ years: "2019–2026", team: "3DMAX" }]
  },
  pashaBiceps: {
    iconicTeam: "Virtus.pro",
    majors: [{ year: 2014, event: "EMS One Katowice 2014", mvp: true }],
    bigEvents: [
      { year: 2013, event: "SLTV StarSeries VIII" },
      { year: 2014, event: "Gfinity 3", mvp: true },
      { year: 2015, event: "Copenhagen Games 2015" },
      { year: 2015, event: "ESL ESEA Dubai 2015" },
      { year: 2016, event: "ELEAGUE Season 1" },
      { year: 2016, event: "DreamHack Bucharest 2016" },
      { year: 2017, event: "DreamHack Masters Las Vegas 2017" }
    ],
    top20Years: [
      { year: 2013, rank: 19 },
      { year: 2014, rank: 3 },
      { year: 2015, rank: 18 }
    ],
    retiredYear: 2019,
    timeline: [{ years: "2014–2018", team: "Virtus.pro" }]
  },
  kennyS: {
    iconicTeam: "Titan",
    majors: [{ year: 2015, event: "DreamHack Cluj-Napoca", mvp: true }],
    bigEvents: [
      { year: 2014, event: "DreamHack Invitational II" },
      { year: 2015, event: "IEM Gamescom 2015" },
      { year: 2016, event: "Game Show GEC", mvp: true },
      { year: 2017, event: "DreamHack Masters Malmö 2017", mvp: true },
      { year: 2017, event: "ESL Pro League S5", mvp: true }
    ],
    top20Years: [{ year: 2013, rank: 12 }, { year: 2014, rank: 6 }, { year: 2015, rank: 6 }, { year: 2016, rank: 13 }, { year: 2017, rank: 7 }],
    retiredYear: 2023,
    timeline: [
      { years: "2013", team: "VeryGames" },
      { years: "2014–2015", team: "Titan" },
      { years: "2015–2017", team: "EnVyUs" },
      { years: "2017–2021", team: "G2 Esports" }
    ]
  },
  shox: {
    iconicTeam: "G2 Esports",
    majors: [{ year: 2014, event: "DreamHack Winter 2014" }],
    bigEvents: [
      { year: 2013, event: "SLTV StarSeries VII", mvp: true },
      { year: 2016, event: "ECS Season 1", mvp: true },
      { year: 2017, event: "ESL Pro League S5" },
      { year: 2017, event: "DreamHack Masters Malmö 2017" }
    ],
    top20Years: [{ year: 2013, rank: 3 }, { year: 2014, rank: 8 }, { year: 2015, rank: 13 }, { year: 2016, rank: 6 }],
    retiredYear: 2023,
    timeline: [
      { years: "2013", team: "VeryGames" },
      { years: "2014–2015", team: "LDLC" },
      { years: "2015–2016", team: "Titan" },
      { years: "2016–2019", team: "G2 Esports" },
      { years: "2019–2021", team: "Team Vitality" }
    ]
  },
  ScreaM: {
    iconicTeam: "VeryGames",
    majors: [],
    bigEvents: [
      { year: 2013, event: "EMS One Fall 2013" },
      { year: 2016, event: "ECS Season 1" }
    ],
    top20Years: [{ year: 2013, rank: 7 }, { year: 2016, rank: 9 }],
    retiredYear: 2020,
    timeline: [
      { years: "2013", team: "VeryGames" },
      { years: "2014", team: "Titan" },
      { years: "2016–2017", team: "G2 Esports" },
      { years: "2017–2018", team: "EnVyUs" }
    ]
  },
  GeT_RiGhT: {
    iconicTeam: "Ninjas in Pyjamas",
    majors: [{ year: 2014, event: "ESL One Cologne 2014" }],
    bigEvents: [
      { year: 2013, event: "ESWC 2013", mvp: true },
      { year: 2013, event: "DreamHack Summer 2013", mvp: true },
      { year: 2014, event: "DreamHack Summer 2014" },
      { year: 2016, event: "DreamHack Masters Malmö 2016", mvp: true },
      { year: 2016, event: "IEM Oakland 2016" }
    ],
    top20Years: [{ year: 2013, rank: 1 }, { year: 2014, rank: 1 }, { year: 2015, rank: 11 }, { year: 2016, rank: 18 }],
    retiredYear: 2021,
    timeline: [{ years: "2012–2019", team: "Ninjas in Pyjamas" }]
  },
  f0rest: {
    iconicTeam: "Ninjas in Pyjamas",
    majors: [{ year: 2014, event: "ESL One Cologne 2014" }],
    bigEvents: [
      { year: 2013, event: "DreamHack Summer 2013" },
      { year: 2014, event: "DreamHack Summer 2014", mvp: true },
      { year: 2016, event: "IEM Oakland 2016", mvp: true },
      { year: 2017, event: "IEM Oakland 2017" }
    ],
    top20Years: [{ year: 2013, rank: 2 }, { year: 2014, rank: 7 }, { year: 2015, rank: 16 }, { year: 2016, rank: 7 }],
    retiredYear: 2022,
    timeline: [{ years: "2012–2020", team: "Ninjas in Pyjamas" }]
  },
  olofmeister: {
    iconicTeam: "FNATIC",
    majors: [
      { year: 2015, event: "ESL One Katowice 2015", mvp: true },
      { year: 2015, event: "ESL One Cologne 2015" }
    ],
    bigEvents: [
      { year: 2015, event: "ESL ESEA Pro League S1", mvp: true },
      { year: 2015, event: "ESL ESEA Pro League S2", mvp: true },
      { year: 2016, event: "IEM Katowice 2016", mvp: true },
      { year: 2017, event: "ESL One New York 2017" },
      { year: 2018, event: "EPICENTER 2018" }
    ],
    top20Years: [{ year: 2014, rank: 12 }, { year: 2015, rank: 1 }, { year: 2016, rank: 8 }, { year: 2017, rank: 19 }],
    retiredYear: 2021,
    timeline: [
      { years: "2014–2017", team: "FNATIC" },
      { years: "2017–2021", team: "FaZe Clan" }
    ]
  },
  coldzera: {
    iconicTeam: "SK Gaming",
    majors: [
      { year: 2016, event: "MLG Columbus 2016", mvp: true },
      { year: 2016, event: "ESL One Cologne 2016", mvp: true }
    ],
    bigEvents: [
      { year: 2016, event: "ESL Pro League S3" },
      { year: 2017, event: "cs_summit 1", mvp: true },
      { year: 2017, event: "IEM Sydney 2017" },
      { year: 2017, event: "ECS Season 3", mvp: true },
      { year: 2017, event: "EPICENTER 2017", mvp: true }
    ],
    top20Years: [{ year: 2016, rank: 1 }, { year: 2017, rank: 1 }, { year: 2018, rank: 10 }],
    retiredYear: 2024,
    timeline: [
      { years: "2015–2016", team: "Luminosity" },
      { years: "2016–2018", team: "SK Gaming" },
      { years: "2018–2019", team: "MIBR" }
    ]
  },
  device: {
    iconicTeam: "Astralis",
    majors: [
      { year: 2017, event: "ELEAGUE Atlanta" },
      { year: 2018, event: "FACEIT London", mvp: true },
      { year: 2019, event: "IEM Katowice 2019" },
      { year: 2019, event: "StarLadder Berlin", mvp: true }
    ],
    bigEvents: [
      { year: 2016, event: "ECS Season 2", mvp: true },
      { year: 2017, event: "IEM Katowice 2017" },
      { year: 2018, event: "ESL Pro League S8", mvp: true },
      { year: 2018, event: "ECS Season 6", mvp: true },
      { year: 2019, event: "ECS Season 8", mvp: true },
      { year: 2020, event: "IEM Global Challenge 2020", mvp: true }
    ],
    top20Years: [{ year: 2014, rank: 20 }, { year: 2015, rank: 3 }, { year: 2016, rank: 3 }, { year: 2017, rank: 5 }, { year: 2018, rank: 2 }, { year: 2019, rank: 3 }, { year: 2020, rank: 3 }],
    timeline: [
      { years: "2016–2021", team: "Astralis" },
      { years: "2021–2022", team: "Ninjas in Pyjamas" },
      { years: "2022–2026", team: "Astralis" }
    ]
  },
  NiKo: {
    iconicTeam: "Falcons",
    majors: [{ year: 2026, event: "IEM Cologne Major 2026" }],
    bigEvents: [
      { year: 2017, event: "ESL One New York 2017", mvp: true },
      { year: 2018, event: "ESL One Belo Horizonte", mvp: true },
      { year: 2018, event: "EPICENTER 2018", mvp: true },
      { year: 2019, event: "BLAST Miami 2019", mvp: true },
      { year: 2023, event: "IEM Katowice 2023" },
      { year: 2023, event: "IEM Cologne 2023", mvp: true },
      { year: 2024, event: "IEM Dallas 2024" }
    ],
    top20Years: [
      { year: 2016, rank: 11 }, { year: 2017, rank: 2 }, { year: 2018, rank: 3 },
      { year: 2019, rank: 11 }, { year: 2020, rank: 4 }, { year: 2021, rank: 3 }, { year: 2022, rank: 5 }, { year: 2023, rank: 2 }, { year: 2024, rank: 4 }
    ],
    timeline: [
      { years: "2015–2017", team: "MOUZ" },
      { years: "2017–2020", team: "FaZe Clan" },
      { years: "2020–2024", team: "G2 Esports" },
      { years: "2025–2026", team: "Falcons" }
    ]
  },
  m0NESY: {
    iconicTeam: "Falcons",
    majors: [{ year: 2026, event: "IEM Cologne Major 2026", mvp: true }],
    bigEvents: [
      { year: 2022, event: "BLAST World Final 2022", mvp: true },
      { year: 2023, event: "IEM Katowice 2023" },
      { year: 2023, event: "IEM Cologne 2023" },
      { year: 2024, event: "IEM Dallas 2024", mvp: true },
      { year: 2024, event: "BLAST World Final 2024", mvp: true }
    ],
    top20Years: [{ year: 2022, rank: 7 }, { year: 2023, rank: 4 }, { year: 2024, rank: 2 }],
    timeline: [
      { years: "2022–2025", team: "G2 Esports" },
      { years: "2025–2026", team: "Falcons" }
    ]
  }
};

/**
 * Era-bounded Career Snapshot: NEVER spoils trophies from future years!
 * Even when a legend is retired in the current era, all trophies earned up to `currentYear` stay visible.
 */
export function getPlayerSnapshotForYear(name: string, currentYear: number, altHistory: boolean) {
  const hist = PRO_HISTORY[name];
  if (!hist) {
    return {
      majors: [] as Array<{ year: number; event: string; mvp?: boolean }>,
      bigEvents: [] as Array<{ year: number; event: string; mvp?: boolean }>,
      mvps: 0,
      top20: [] as Array<{ year: number; rank: number }>,
      hltvAwards: [] as Array<{ year: number; label: string }>,
      retired: false,
      timeline: [] as Array<{ years: string; team: string }>
    };
  }
  const majors = hist.majors.filter((m) => m.year <= currentYear);
  const bigEvents = (hist.bigEvents ?? []).filter((e) => e.year <= currentYear);
  const mvps = majors.filter((m) => m.mvp).length + bigEvents.filter((e) => e.mvp).length;
  const top20 = hist.top20Years.filter((t) => t.year <= currentYear);
  const hltvAwards = (hist.hltvAwards ?? []).filter((a) => a.year <= currentYear);
  const effectiveRetireYear =
    hist.retiredYear !== undefined && altHistory ? hist.retiredYear + 2 : hist.retiredYear;
  const retired = effectiveRetireYear !== undefined && currentYear >= effectiveRetireYear;
  const timeline = hist.timeline.filter((seg) => {
    const start = parseInt(seg.years.slice(0, 4), 10);
    return !Number.isFinite(start) || start <= currentYear;
  });
  return { majors, bigEvents, mvps, top20, hltvAwards, retired, timeline };
}

/**
 * Single Source of Truth resolver for a player's era status, iconic/active org,
 * official jersey flag, and era-bounded trophy snapshot.
 * Prevents contradictions like "Légende (Retraité)" + "Actif".
 */
export function resolvePlayerEraState(
  name: string,
  fallbackTeam: string,
  currentYear: number,
  altHistory: boolean
) {
  const hist = PRO_HISTORY[name];
  const snapshot = getPlayerSnapshotForYear(name, currentYear, altHistory);
  const rawLower = fallbackTeam.toLowerCase();
  const isGenericLegendLabel = rawLower.includes("retraité") || rawLower.includes("légende") || rawLower.includes("free");

  // Pick the active timeline team for `currentYear` if available
  let eraTeam: string | null = null;
  if (hist) {
    for (const seg of hist.timeline) {
      const match = seg.years.match(/^(\d{4})(?:[–-](\d{4}))?/);
      if (match) {
        const start = parseInt(match[1]!, 10);
        const end = match[2] ? parseInt(match[2], 10) : start;
        if (currentYear >= start && currentYear <= end) {
          eraTeam = seg.team;
        }
      }
    }
  }

  const displayTeam = eraTeam
    ? eraTeam
    : isGenericLegendLabel
      ? (hist?.iconicTeam ?? fallbackTeam)
      : fallbackTeam;

  const hasOfficialJersey = getTeamPalette(displayTeam) !== null;
  const retired = snapshot.retired || (isGenericLegendLabel && !eraTeam && hist?.retiredYear !== undefined && currentYear >= hist.retiredYear);

  return {
    displayTeam,
    hasOfficialJersey,
    retired,
    snapshot
  };
}

export interface TeamEraTrophy {
  year: number;
  event: string;
  kind: "major" | "lan";
}

/**
 * Canonical Majors & flagship Big Events won by each organization.
 * Displayed era-bounded (<= state.year) in HltvTab team modals alongside simulatedTrophies.
 */
export const TEAM_ERA_TROPHIES: Record<string, readonly TeamEraTrophy[]> = {
  "FNATIC": [
    { year: 2013, event: "DreamHack Winter 2013", kind: "major" },
    { year: 2015, event: "ESL One Katowice 2015", kind: "major" },
    { year: 2015, event: "ESL One Cologne 2015", kind: "major" },
    { year: 2016, event: "IEM Katowice 2016", kind: "lan" },
    { year: 2018, event: "IEM Katowice 2018", kind: "lan" }
  ],
  "Ninjas in Pyjamas": [
    { year: 2014, event: "ESL One Cologne 2014", kind: "major" },
    { year: 2016, event: "DreamHack Masters Malmö 2016", kind: "lan" },
    { year: 2016, event: "IEM Oakland 2016", kind: "lan" }
  ],
  "Virtus.pro": [
    { year: 2014, event: "EMS One Katowice 2014", kind: "major" },
    { year: 2017, event: "DreamHack Masters Las Vegas 2017", kind: "lan" },
    { year: 2022, event: "IEM Rio Major 2022 (Outsiders)", kind: "major" }
  ],
  "LDLC": [
    { year: 2014, event: "DreamHack Winter 2014", kind: "major" }
  ],
  "EnVyUs": [
    { year: 2015, event: "DreamHack Open Cluj-Napoca 2015", kind: "major" },
    { year: 2015, event: "IEM Gamescom 2015", kind: "lan" }
  ],
  "Luminosity": [
    { year: 2016, event: "MLG Columbus 2016", kind: "major" }
  ],
  "SK Gaming": [
    { year: 2016, event: "ESL One Cologne 2016", kind: "major" },
    { year: 2017, event: "IEM Sydney 2017", kind: "lan" },
    { year: 2017, event: "ESL One Cologne 2017", kind: "lan" }
  ],
  "Gambit": [
    { year: 2017, event: "PGL Major Kraków 2017", kind: "major" },
    { year: 2021, event: "IEM Katowice 2021", kind: "lan" }
  ],
  "Cloud9": [
    { year: 2018, event: "ELEAGUE Major Boston 2018", kind: "major" },
    { year: 2022, event: "IEM Dallas 2022", kind: "lan" }
  ],
  "Astralis": [
    { year: 2017, event: "ELEAGUE Major Atlanta 2017", kind: "major" },
    { year: 2018, event: "FACEIT Major London 2018", kind: "major" },
    { year: 2019, event: "IEM Katowice Major 2019", kind: "major" },
    { year: 2019, event: "StarLadder Berlin Major 2019", kind: "major" }
  ],
  "Team Liquid": [
    { year: 2019, event: "IEM Sydney 2019", kind: "lan" },
    { year: 2019, event: "ESL One Cologne 2019", kind: "lan" },
    { year: 2019, event: "Intel Grand Slam S2", kind: "lan" }
  ],
  "NAVI": [
    { year: 2020, event: "IEM Katowice 2020", kind: "lan" },
    { year: 2021, event: "IEM Cologne 2021", kind: "lan" },
    { year: 2021, event: "PGL Major Stockholm 2021", kind: "major" },
    { year: 2024, event: "PGL Major Copenhagen 2024", kind: "major" }
  ],
  "FaZe Clan": [
    { year: 2022, event: "IEM Katowice 2022", kind: "lan" },
    { year: 2022, event: "PGL Major Antwerp 2022", kind: "major" },
    { year: 2022, event: "IEM Cologne 2022", kind: "lan" },
    { year: 2023, event: "Intel Grand Slam S4", kind: "lan" }
  ],
  "G2 Esports": [
    { year: 2023, event: "IEM Katowice 2023", kind: "lan" },
    { year: 2023, event: "IEM Cologne 2023", kind: "lan" },
    { year: 2024, event: "IEM Dallas 2024", kind: "lan" }
  ],
  "Team Vitality": [
    { year: 2023, event: "BLAST.tv Paris Major 2023", kind: "major" },
    { year: 2024, event: "IEM Cologne 2024", kind: "lan" },
    { year: 2025, event: "IEM Katowice 2025", kind: "lan" },
    { year: 2025, event: "BLAST.tv Austin Major 2025", kind: "major" },
    { year: 2025, event: "StarLadder Budapest Major 2025", kind: "major" }
  ],
  "Team Spirit": [
    { year: 2024, event: "IEM Katowice 2024", kind: "lan" },
    { year: 2024, event: "Perfect World Shanghai Major 2024", kind: "major" },
    { year: 2025, event: "BLAST Bounty 2025", kind: "lan" }
  ],
  "MOUZ": [
    { year: 2019, event: "ESL Pro League S10", kind: "lan" },
    { year: 2023, event: "ESL Pro League S18", kind: "lan" },
    { year: 2024, event: "ESL Pro League S19", kind: "lan" }
  ],
  "Falcons": [
    { year: 2026, event: "IEM Cologne Major 2026", kind: "major" }
  ],
  "FURIA": [
    { year: 2026, event: "PGL Major Singapore 2026", kind: "major" }
  ],
  "VeryGames": [
    { year: 2013, event: "SLTV StarSeries VII", kind: "lan" }
  ],
  "Titan": [
    { year: 2014, event: "DreamHack Stockholm Invitational", kind: "lan" }
  ]
};

export function getTeamTrophiesForYear(teamName: string, currentYear: number): TeamEraTrophy[] {
  const list = TEAM_ERA_TROPHIES[teamName] ?? [];
  return list.filter((t) => t.year <= currentYear);
}
