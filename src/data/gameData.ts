import type { AcademyDef, AcademyTournamentDef, ProPlayerDef, SponsorDef, StreamerDef, TeamDef } from "../types/game";

export const ORIGINS = [
  { id: "FR", name: "France", flag: "🇫🇷", bonus: { rep: 5 } },
  { id: "RU", name: "CIS / Russie", flag: "🇷🇺", bonus: { aim: 5 } },
  { id: "DK", name: "Danemark", flag: "🇩🇰", bonus: { mental: 5 } },
  { id: "SE", name: "Suède", flag: "🇸🇪", bonus: { sense: 5 } },
  { id: "BR", name: "Brésil", flag: "🇧🇷", bonus: { mental: 4, rep: 3 } },
  { id: "PL", name: "Pologne", flag: "🇵🇱", bonus: { aim: 4, sense: 2 } }
] as const;

export const MAPS = ["Mirage", "Inferno", "Ancient", "Anubis", "Nuke", "Dust2", "Vertigo", "Train", "Overpass"] as const;

export const MAP_SIDE_BIAS: Record<string, "CT" | "T" | "Balanced"> = {
  Nuke: "CT",
  Ancient: "CT",
  Train: "CT",
  Overpass: "CT",
  Vertigo: "CT",
  Anubis: "T",
  Inferno: "T",
  Mirage: "Balanced",
  Dust2: "Balanced"
};

export const ESEA_OFFICIAL_RANKS = [
  "D-", "D", "D+", "C-", "C", "C+", "B-", "B", "B+", "A-", "A", "A+", "Rank G", "Rank S"
] as const;

export type JobMode = "minor" | "part" | "full";

export interface JobDef {
  id: string;
  title: string;
  pay: number;
  energyCost: number;
  minElo: number;
  minSense?: number;
  mode: JobMode;
}

export const CAREER_JOBS: readonly JobDef[] = [
  // < 18 ans (Mineur — petits boulots réalistes, énergie modérée)
  { id: "m_tutor", title: "Aide devoirs / Baby-sitting", pay: 75, energyCost: 8, minElo: 0, mode: "minor" },
  { id: "m_carwash", title: "Lavage voiture / Voisinage", pay: 95, energyCost: 10, minElo: 0, mode: "minor" },
  { id: "m_clips", title: "Monteur clips TikTok / YT", pay: 180, energyCost: 11, minElo: 1200, mode: "minor" },
  { id: "m_coach_jr", title: "Coaching Faceit Junior", pay: 260, energyCost: 10, minElo: 1650, mode: "minor" },
  // >= 18 ans — Part-Time (plus d'énergie pour grind CS)
  { id: "p_delivery", title: "Livreur / Fast-food (mi-temps)", pay: 180, energyCost: 12, minElo: 0, mode: "part" },
  { id: "p_retail", title: "Employé polyvalent (mi-temps)", pay: 230, energyCost: 14, minElo: 0, mode: "part" },
  { id: "p_editor", title: "Monteur / CM (mi-temps)", pay: 340, energyCost: 12, minElo: 1400, mode: "part" },
  { id: "p_coaching", title: "Coaching Faceit (mi-temps)", pay: 480, energyCost: 11, minElo: 1800, mode: "part" },
  // >= 18 ans — Full-Time 35h (gros salaire, grosse fatigue)
  { id: "f_warehouse", title: "Magasinier / Restauration (35h)", pay: 460, energyCost: 22, minElo: 0, mode: "full" },
  { id: "f_it", title: "Technicien IT (35h)", pay: 620, energyCost: 20, minElo: 0, minSense: 45, mode: "full" },
  { id: "f_cm", title: "Community Manager (35h)", pay: 740, energyCost: 21, minElo: 1500, mode: "full" },
  { id: "f_coach_pro", title: "Coach Esport Freelance (35h)", pay: 920, energyCost: 24, minElo: 1900, mode: "full" }
];

export const PART_TIME_JOBS = CAREER_JOBS.filter((j) => j.mode === "part");

export function getAvailableJobs(age: number, mode: "part" | "full"): readonly JobDef[] {
  if (age < 18) return CAREER_JOBS.filter((j) => j.mode === "minor");
  return CAREER_JOBS.filter((j) => j.mode === mode);
}

export const TEAMS: TeamDef[] = [
  { name: "Team Spirit", short: "TS", tier: 1, country: "🇷🇺", elo: 3600, rank: 1, activeFrom: 2016, logo: { bg: "#0f172a", fg: "#22d3ee", txt: "TS", shape: "diamond" } },
  { name: "Team Vitality", short: "VIT", tier: 1, country: "🇫🇷", elo: 3580, rank: 2, activeFrom: 2018, logo: { bg: "#1a1808", fg: "#facc15", txt: "V", shape: "hex" } },
  { name: "G2 Esports", short: "G2", tier: 1, country: "🇪🇺", elo: 3480, rank: 3, activeFrom: 2015, logo: { bg: "#141416", fg: "#ef4444", txt: "G2", shape: "shield" } },
  { name: "NAVI", short: "NAVI", tier: 1, country: "🇺🇦", elo: 3440, rank: 4, activeFrom: 2012, logo: { bg: "#111111", fg: "#facc15", txt: "NA", shape: "slash" } },
  { name: "FaZe Clan", short: "FAZE", tier: 1, country: "🇪🇺", elo: 3410, rank: 5, activeFrom: 2016, logo: { bg: "#171717", fg: "#ef4444", txt: "FZ", shape: "slash" } },
  { name: "MOUZ", short: "MOUZ", tier: 1, country: "🇪🇺", elo: 3360, rank: 6, activeFrom: 2012, logo: { bg: "#1c0d10", fg: "#e11d48", txt: "MZ", shape: "circle" } },
  { name: "Falcons", short: "FLC", tier: 1, country: "🇪🇺", elo: 3320, rank: 7, activeFrom: 2022, logo: { bg: "#06201a", fg: "#10b981", txt: "FL", shape: "hex" } },
  { name: "Astralis", short: "AST", tier: 1, country: "🇩🇰", elo: 3250, rank: 8, activeFrom: 2016, logo: { bg: "#1f090d", fg: "#ef4444", txt: "★", shape: "shield" } },
  { name: "Team Liquid", short: "TL", tier: 1, country: "🇺🇸", elo: 3200, rank: 9, activeFrom: 2015, logo: { bg: "#0b192c", fg: "#60a5fa", txt: "TL", shape: "shield" } },
  { name: "FURIA", short: "FUR", tier: 2, country: "🇧🇷", elo: 2950, rank: 10, activeFrom: 2018, logo: { bg: "#0a0a0a", fg: "#f8fafc", txt: "FU", shape: "diamond" } },
  { name: "3DMAX", short: "3DM", tier: 2, country: "🇫🇷", elo: 2920, rank: 11, activeFrom: 2012, logo: { bg: "#1c0b0b", fg: "#dc2626", txt: "3D", shape: "hex" } },
  { name: "Virtus.pro", short: "VP", tier: 2, country: "🇷🇺", elo: 2880, rank: 12, activeFrom: 2012, logo: { bg: "#1f1207", fg: "#f97316", txt: "VP", shape: "shield" } },
  { name: "Eternal Fire", short: "EF", tier: 2, country: "🇹🇷", elo: 2840, rank: 13, activeFrom: 2021, logo: { bg: "#210e06", fg: "#fb923c", txt: "EF", shape: "diamond" } },
  { name: "HEROIC", short: "HER", tier: 2, country: "🇳🇴", elo: 2790, rank: 14, activeFrom: 2016, logo: { bg: "#1b0d0d", fg: "#f43f5e", txt: "HR", shape: "shield" } },
  { name: "GamerLegion", short: "GL", tier: 2, country: "🇪🇺", elo: 2720, rank: 15, activeFrom: 2019, logo: { bg: "#091b24", fg: "#2dd4bf", txt: "GL", shape: "hex" } },
  { name: "MongolZ", short: "MGL", tier: 1, country: "🇲🇳", elo: 3180, rank: 16, activeFrom: 2016, logo: { bg: "#1e1608", fg: "#eab308", txt: "MG", shape: "shield" } },
  { name: "Complexity", short: "COL", tier: 2, country: "🇺🇸", elo: 2700, rank: 17, activeFrom: 2012, logo: { bg: "#0b1429", fg: "#3b82f6", txt: "CL", shape: "circle" } },
  { name: "BIG", short: "BIG", tier: 2, country: "🇩🇪", elo: 2680, rank: 18, activeFrom: 2017, logo: { bg: "#111827", fg: "#f8fafc", txt: "BG", shape: "hex" } },
  { name: "paiN Gaming", short: "PAIN", tier: 2, country: "🇧🇷", elo: 2660, rank: 19, activeFrom: 2018, logo: { bg: "#1f0808", fg: "#f87171", txt: "PN", shape: "slash" } },
  { name: "MIBR", short: "MIBR", tier: 2, country: "🇧🇷", elo: 2640, rank: 20, activeFrom: 2018, logo: { bg: "#0d1f14", fg: "#facc15", txt: "MB", shape: "diamond" } },
  { name: "SAW", short: "SAW", tier: 2, country: "🇵🇹", elo: 2620, rank: 21, activeFrom: 2020, logo: { bg: "#0d1a21", fg: "#94a3b8", txt: "SW", shape: "slash" } },
  { name: "FlyQuest", short: "FQ", tier: 2, country: "🇦🇺", elo: 2600, rank: 22, activeFrom: 2024, logo: { bg: "#081f17", fg: "#4ade80", txt: "FQ", shape: "circle" } },
  { name: "Karmine Corp Acad.", short: "KCA", tier: 3, country: "🇫🇷", elo: 2350, rank: 23, activeFrom: 2021, logo: { bg: "#0a1426", fg: "#38bdf8", txt: "KC", shape: "shield" } },
  { name: "Ninjas in Pyjamas", short: "NIP", tier: 2, country: "🇸🇪", elo: 2580, rank: 24, activeFrom: 2012, logo: { bg: "#181d08", fg: "#a3e635", txt: "NP", shape: "circle" } },
  { name: "ENCE", short: "ENCE", tier: 2, country: "🇫🇮", elo: 2550, rank: 25, activeFrom: 2013, logo: { bg: "#191208", fg: "#fb923c", txt: "EN", shape: "diamond" } },
  { name: "Imperial", short: "IMP", tier: 2, country: "🇧🇷", elo: 2520, rank: 26, activeFrom: 2018, logo: { bg: "#0a1f16", fg: "#22c55e", txt: "IM", shape: "hex" } },
  { name: "Hexagone Esport", short: "HEX", tier: 3, country: "🇫🇷", elo: 2250, rank: 27, activeFrom: 2012, logo: { bg: "#0b1526", fg: "#60a5fa", txt: "HX", shape: "hex" } },
  { name: "Nordic Pulse", short: "NP", tier: 3, country: "🇸🇪", elo: 2320, rank: 28, activeFrom: 2012, logo: { bg: "#091829", fg: "#06b6d4", txt: "ND", shape: "slash" } },
  { name: "Warsaw Five", short: "W5", tier: 3, country: "🇵🇱", elo: 2290, rank: 29, activeFrom: 2012, logo: { bg: "#210912", fg: "#fb7185", txt: "W5", shape: "diamond" } },
  { name: "Baguette Force", short: "BAG", tier: 3, country: "🇫🇷", elo: 2150, rank: 30, activeFrom: 2012, logo: { bg: "#1c130a", fg: "#f59e0b", txt: "BF", shape: "circle" } },
  { name: "FNATIC", short: "FNC", tier: 2, country: "🇬🇧", elo: 2540, rank: 31, activeFrom: 2012, logo: { bg: "#1a1005", fg: "#f97316", txt: "FN", shape: "slash" } },
  { name: "Cloud9", short: "C9", tier: 2, country: "🇺🇸", elo: 2500, rank: 32, activeFrom: 2014, logo: { bg: "#071a26", fg: "#38bdf8", txt: "C9", shape: "circle" } }
];

/**
 * Historical CS:GO organizations swapped into the Top 32 automatically when playing old eras (2012–2021).
 */
export const ERA_HISTORICAL_TEAMS: TeamDef[] = [
  { name: "VeryGames", short: "VG", tier: 1, country: "🇫🇷", elo: 3350, rank: 1, activeFrom: 2012, activeTo: 2014, logo: { bg: "#1a0a0e", fg: "#f43f5e", txt: "VG", shape: "shield" } },
  { name: "Titan", short: "TTN", tier: 1, country: "🇫🇷", elo: 3280, rank: 1, activeFrom: 2013, activeTo: 2016, logo: { bg: "#071728", fg: "#38bdf8", txt: "TT", shape: "shield" } },
  { name: "LDLC", short: "LDLC", tier: 1, country: "🇫🇷", elo: 3260, rank: 1, activeFrom: 2012, activeTo: 2015, logo: { bg: "#091829", fg: "#38bdf8", txt: "LD", shape: "shield" } },
  { name: "EnVyUs", short: "nV", tier: 1, country: "🇫🇷", elo: 3320, rank: 1, activeFrom: 2015, activeTo: 2018, logo: { bg: "#081226", fg: "#60a5fa", txt: "nV", shape: "shield" } },
  { name: "Luminosity", short: "LG", tier: 1, country: "🇧🇷", elo: 3300, rank: 1, activeFrom: 2015, activeTo: 2016, logo: { bg: "#081a24", fg: "#22d3ee", txt: "LG", shape: "diamond" } },
  { name: "SK Gaming", short: "SK", tier: 1, country: "🇧🇷", elo: 3420, rank: 1, activeFrom: 2012, activeTo: 2018, logo: { bg: "#0a1728", fg: "#60a5fa", txt: "SK", shape: "shield" } },
  { name: "HellRaisers", short: "HR", tier: 2, country: "🇪🇺", elo: 2820, rank: 1, activeFrom: 2014, activeTo: 2019, logo: { bg: "#1d0909", fg: "#ef4444", txt: "HR", shape: "shield" } },
  { name: "iBUYPOWER", short: "iBP", tier: 2, country: "🇺🇸", elo: 2890, rank: 1, activeFrom: 2012, activeTo: 2015, logo: { bg: "#1b0b0b", fg: "#ef4444", txt: "iB", shape: "shield" } },
  { name: "Dignitas", short: "DIG", tier: 2, country: "🇩🇰", elo: 2840, rank: 1, activeFrom: 2012, activeTo: 2016, logo: { bg: "#1a1406", fg: "#facc15", txt: "DG", shape: "shield" } },
  { name: "Epsilon Esports", short: "EPS", tier: 2, country: "🇫🇷", elo: 2740, rank: 1, activeFrom: 2012, activeTo: 2017, logo: { bg: "#091a26", fg: "#38bdf8", txt: "EP", shape: "shield" } },
  { name: "Flipsid3 Tactics", short: "F3", tier: 2, country: "🇺🇦", elo: 2680, rank: 1, activeFrom: 2014, activeTo: 2019, logo: { bg: "#0a1b10", fg: "#22c55e", txt: "F3", shape: "diamond" } },
  { name: "North", short: "NTH", tier: 2, country: "🇩🇰", elo: 2860, rank: 1, activeFrom: 2017, activeTo: 2021, logo: { bg: "#0b1726", fg: "#38bdf8", txt: "NO", shape: "shield" } },
  { name: "Gambit", short: "GMB", tier: 1, country: "🇷🇺", elo: 3340, rank: 1, activeFrom: 2016, activeTo: 2022, logo: { bg: "#1b0a0c", fg: "#ef4444", txt: "GM", shape: "diamond" } },
  { name: "Copenhagen Wolves", short: "CW", tier: 2, country: "🇩🇰", elo: 2780, rank: 1, activeFrom: 2012, activeTo: 2016, logo: { bg: "#0d1624", fg: "#cbd5e1", txt: "CW", shape: "shield" } },
  { name: "Astana Dragons", short: "AD", tier: 2, country: "🇰🇿", elo: 2790, rank: 1, activeFrom: 2013, activeTo: 2014, logo: { bg: "#1a1106", fg: "#f59e0b", txt: "AD", shape: "shield" } },
  { name: "Clan-Mystik", short: "CM", tier: 2, country: "🇫🇷", elo: 2720, rank: 1, activeFrom: 2012, activeTo: 2014, logo: { bg: "#0b1926", fg: "#60a5fa", txt: "CM", shape: "shield" } },
  { name: "ALTERNATE", short: "ATN", tier: 2, country: "🇩🇪", elo: 2660, rank: 1, activeFrom: 2012, activeTo: 2020, logo: { bg: "#0b1526", fg: "#38bdf8", txt: "AT", shape: "shield" } },
  { name: "ESC Gaming", short: "ESC", tier: 2, country: "🇵🇱", elo: 2650, rank: 1, activeFrom: 2012, activeTo: 2014, logo: { bg: "#141418", fg: "#f8fafc", txt: "ES", shape: "shield" } },
  { name: "LGB eSports", short: "LGB", tier: 2, country: "🇸🇪", elo: 2700, rank: 1, activeFrom: 2013, activeTo: 2015, logo: { bg: "#1b0b0d", fg: "#ef4444", txt: "LG", shape: "shield" } },
  { name: "Reason Gaming", short: "RSN", tier: 3, country: "🇩🇰", elo: 2560, rank: 1, activeFrom: 2013, activeTo: 2015, logo: { bg: "#17111a", fg: "#f43f5e", txt: "RS", shape: "shield" } },
  { name: "Vox Eminor", short: "VOX", tier: 3, country: "🇦🇺", elo: 2540, rank: 1, activeFrom: 2013, activeTo: 2015, logo: { bg: "#0d1a14", fg: "#22c55e", txt: "VX", shape: "shield" } },
  { name: "Curse", short: "CRS", tier: 3, country: "🇺🇸", elo: 2520, rank: 1, activeFrom: 2012, activeTo: 2015, logo: { bg: "#1a120a", fg: "#f97316", txt: "CR", shape: "shield" } },
  { name: "myXMG", short: "XMG", tier: 3, country: "🇩🇰", elo: 2500, rank: 1, activeFrom: 2013, activeTo: 2014, logo: { bg: "#10161e", fg: "#38bdf8", txt: "XM", shape: "shield" } },
  { name: "n!faculty", short: "nF", tier: 3, country: "🇩🇪", elo: 2490, rank: 1, activeFrom: 2012, activeTo: 2014, logo: { bg: "#16161c", fg: "#cbd5e1", txt: "nF", shape: "shield" } },
  { name: "Planetkey Dynamics", short: "PKD", tier: 3, country: "🇩🇪", elo: 2480, rank: 1, activeFrom: 2013, activeTo: 2015, logo: { bg: "#0b1a24", fg: "#22d3ee", txt: "PK", shape: "shield" } },
  { name: "PENTA Sports", short: "PNT", tier: 2, country: "🇩🇪", elo: 2630, rank: 1, activeFrom: 2013, activeTo: 2018, logo: { bg: "#141418", fg: "#f97316", txt: "PN", shape: "shield" } },
  { name: "London Conspiracy", short: "LC", tier: 3, country: "🇳🇴", elo: 2470, rank: 1, activeFrom: 2013, activeTo: 2015, logo: { bg: "#101420", fg: "#60a5fa", txt: "LC", shape: "shield" } },
  { name: "Team Kinguin", short: "KNG", tier: 2, country: "🇪🇺", elo: 2690, rank: 1, activeFrom: 2015, activeTo: 2018, logo: { bg: "#1c1308", fg: "#f59e0b", txt: "KG", shape: "shield" } },
  { name: "Renegades", short: "RNG", tier: 2, country: "🇦🇺", elo: 2670, rank: 1, activeFrom: 2016, activeTo: 2021, logo: { bg: "#1a0a0c", fg: "#ef4444", txt: "RN", shape: "shield" } },
  { name: "TyLoo", short: "TYL", tier: 2, country: "🇨🇳", elo: 2640, rank: 1, activeFrom: 2016, logo: { bg: "#1f0909", fg: "#ef4444", txt: "TY", shape: "shield" } }
];

export const PRO_PLAYERS: ProPlayerDef[] = [
  // Pros actuels
  { id: "zywoo", name: "ZywOo", team: "Team Vitality", flag: "🇫🇷", role: "AWPer", baseRating: 1.32, eraStart: 2018, eraEnd: 9999 },
  { id: "donk", name: "donk", team: "Team Spirit", flag: "🇷🇺", role: "Entry", baseRating: 1.36, eraStart: 2023, eraEnd: 9999 },
  { id: "m0nesy", name: "m0NESY", team: "Falcons", flag: "🇷🇺", role: "AWPer", baseRating: 1.29, eraStart: 2021, eraEnd: 9999 },
  { id: "apex", name: "apEX", team: "Team Vitality", flag: "🇫🇷", role: "IGL", baseRating: 0.99, eraStart: 2013, eraEnd: 9999 },
  { id: "niko", name: "NiKo", team: "Falcons", flag: "🇧🇦", role: "Entry", baseRating: 1.21, eraStart: 2015, eraEnd: 9999 },
  { id: "karrigan", name: "karrigan", team: "Falcons", flag: "🇩🇰", role: "IGL", baseRating: 0.96, eraStart: 2013, eraEnd: 9999 },
  { id: "ropz", name: "ropz", team: "Team Vitality", flag: "🇪🇪", role: "Lurker", baseRating: 1.19, eraStart: 2017, eraEnd: 9999 },
  { id: "b1t", name: "b1t", team: "NAVI", flag: "🇺🇦", role: "Support", baseRating: 1.14, eraStart: 2020, eraEnd: 9999 },
  { id: "s1mple", name: "s1mple", team: "Free / Légende", flag: "🇺🇦", role: "AWPer", baseRating: 1.28, eraStart: 2015, eraEnd: 9999 },
  { id: "device", name: "device", team: "Astralis", flag: "🇩🇰", role: "AWPer", baseRating: 1.15, eraStart: 2013, eraEnd: 9999 },
  { id: "maka", name: "Maka", team: "3DMAX", flag: "🇫🇷", role: "AWPer", baseRating: 1.11, eraStart: 2019, eraEnd: 9999 },
  { id: "fallen", name: "FalleN", team: "FURIA", flag: "🇧🇷", role: "IGL", baseRating: 1.04, eraStart: 2014, eraEnd: 9999 },
  // Légendes retraitées CS:GO
  { id: "kennys", name: "kennyS", team: "Légende (Retraité)", flag: "🇫🇷", role: "AWPer", baseRating: 1.26, eraStart: 2013, eraEnd: 2022 },
  { id: "shox", name: "shox", team: "Légende (Retraité)", flag: "🇫🇷", role: "Lurker", baseRating: 1.16, eraStart: 2013, eraEnd: 2022 },
  { id: "scream", name: "ScreaM", team: "Légende (Retraité)", flag: "🇧🇪", role: "Entry", baseRating: 1.18, eraStart: 2013, eraEnd: 2019 },
  { id: "f0rest", name: "f0rest", team: "Légende (Retraité)", flag: "🇸🇪", role: "Entry", baseRating: 1.17, eraStart: 2013, eraEnd: 2021 },
  { id: "getright", name: "GeT_RiGhT", team: "Légende (Retraité)", flag: "🇸🇪", role: "Lurker", baseRating: 1.19, eraStart: 2013, eraEnd: 2019 },
  { id: "olof", name: "olofmeister", team: "Légende (Retraité)", flag: "🇸🇪", role: "Entry", baseRating: 1.20, eraStart: 2013, eraEnd: 2021 },
  { id: "coldzera", name: "coldzera", team: "Légende (Retraité)", flag: "🇧🇷", role: "Lurker", baseRating: 1.24, eraStart: 2015, eraEnd: 2023 },
  { id: "pasha", name: "pashaBiceps", team: "Légende (Retraité)", flag: "🇵🇱", role: "AWPer", baseRating: 1.12, eraStart: 2013, eraEnd: 2018 },
  // Duo de départ
  { id: "duo_fr", name: "Nexo", team: "Ami Faceit", flag: "🇫🇷", role: "Support", baseRating: 1.03, eraStart: 2013, eraEnd: 9999 }
];

export function isRealHltvPro(p: { id?: string; team?: string }): boolean {
  return p.id !== "duo_fr" && p.team !== "Ami Faceit";
}

export const ACADEMIES: AcademyDef[] = [
  // Ère 2013–2018 (Débuts CS:GO)
  { id: "jr_fr", name: "Junior Squad FR", parentTeam: "Hexagone Esport", parentTier: 3, level: "local", minYear: 2013, maxYear: 9999, country: "🇫🇷", minElo: 1800, minHype: 30, minFans: 1000, salaryRange: [150, 220], promoElo: 2400, spots: 2 },
  { id: "nip_young", name: "NiP Youngsters", parentTeam: "Ninjas in Pyjamas", parentTier: 2, level: "eu", minYear: 2013, maxYear: 2018, country: "🇸🇪", minElo: 2150, minHype: 42, minFans: 3000, salaryRange: [190, 260], promoElo: 2550, spots: 2 },
  { id: "fnatic_acad_old", name: "Fnatic Academy", parentTeam: "FNATIC", parentTier: 2, level: "elite", minYear: 2013, maxYear: 2018, country: "🇸🇪", minElo: 2550, minHype: 58, minFans: 8000, salaryRange: [260, 350], promoElo: 2800, spots: 1 },
  { id: "vp_bears", name: "VP Young Bears", parentTeam: "Virtus.pro", parentTier: 2, level: "eu", minYear: 2013, maxYear: 2018, country: "🇵🇱", minElo: 2200, minHype: 44, minFans: 3500, salaryRange: [190, 270], promoElo: 2550, spots: 2 },
  { id: "envy_acad", name: "EnVyUs / 3DMAX Youth", parentTeam: "3DMAX", parentTier: 2, level: "eu", minYear: 2015, maxYear: 2018, country: "🇫🇷", minElo: 2200, minHype: 44, minFans: 3500, salaryRange: [180, 260], promoElo: 2550, spots: 2 },
  { id: "c9_acad", name: "Cloud9 Academy", parentTeam: "Cloud9", parentTier: 2, level: "eu", minYear: 2014, maxYear: 2019, country: "🇺🇸", minElo: 2250, minHype: 46, minFans: 4000, salaryRange: [210, 280], promoElo: 2600, spots: 2 },
  { id: "jr_cis", name: "CIS Youngsters", parentTeam: "Virtus.pro", parentTier: 2, level: "local", minYear: 2013, maxYear: 2020, country: "🇷🇺", minElo: 1850, minHype: 32, minFans: 1200, salaryRange: [160, 230], promoElo: 2500, spots: 2 },
  // Ère 2016–2019 (Ère d'Or SK / Astralis / FaZe / Liquid)
  { id: "sk_acad", name: "MIBR / SK Academy", parentTeam: "MIBR", parentTier: 2, level: "eu", minYear: 2016, maxYear: 9999, country: "🇧🇷", minElo: 2300, minHype: 48, minFans: 4500, salaryRange: [200, 280], promoElo: 2600, spots: 2 },
  { id: "tl_acad", name: "Liquid Academy", parentTeam: "Team Liquid", parentTier: 1, level: "elite", minYear: 2016, maxYear: 2022, country: "🇺🇸", minElo: 2650, minHype: 62, minFans: 10000, salaryRange: [280, 380], promoElo: 2900, spots: 1 },
  { id: "faze_jr", name: "FaZe Junior", parentTeam: "FaZe Clan", parentTier: 1, level: "elite", minYear: 2017, maxYear: 9999, country: "🇪🇺", minElo: 2750, minHype: 68, minFans: 14000, salaryRange: [300, 400], promoElo: 2950, spots: 1 },
  { id: "jr_nordic", name: "Nordic Youth", parentTeam: "Nordic Pulse", parentTier: 3, level: "local", minYear: 2013, maxYear: 9999, country: "🇸🇪", minElo: 1800, minHype: 30, minFans: 1000, salaryRange: [150, 220], promoElo: 2400, spots: 2 },
  // Ère 2019–2027+ (WePlay Academy League & CS2)
  { id: "big_acad", name: "BIG Academy", parentTeam: "BIG", parentTier: 2, level: "eu", minYear: 2019, maxYear: 9999, country: "🇩🇪", minElo: 2300, minHype: 50, minFans: 5000, salaryRange: [220, 300], promoElo: 2600, spots: 2 },
  { id: "ence_acad", name: "ENCE Academy", parentTeam: "ENCE", parentTier: 2, level: "eu", minYear: 2019, maxYear: 9999, country: "🇫🇮", minElo: 2300, minHype: 50, minFans: 5000, salaryRange: [220, 300], promoElo: 2600, spots: 2 },
  { id: "heroic_acad", name: "HEROIC Academy", parentTeam: "HEROIC", parentTier: 2, level: "eu", minYear: 2019, maxYear: 9999, country: "🇳🇴", minElo: 2350, minHype: 52, minFans: 5500, salaryRange: [230, 310], promoElo: 2650, spots: 1 },
  { id: "fnatic_rising", name: "Fnatic Rising", parentTeam: "FNATIC", parentTier: 2, level: "eu", minYear: 2019, maxYear: 9999, country: "🇬🇧", minElo: 2350, minHype: 52, minFans: 5500, salaryRange: [230, 310], promoElo: 2650, spots: 1 },
  { id: "furia_acad", name: "FURIA Academy", parentTeam: "FURIA", parentTier: 2, level: "eu", minYear: 2019, maxYear: 9999, country: "🇧🇷", minElo: 2300, minHype: 50, minFans: 5000, salaryRange: [220, 300], promoElo: 2600, spots: 2 },
  { id: "pain_acad", name: "paiN Academy", parentTeam: "paiN Gaming", parentTier: 2, level: "eu", minYear: 2021, maxYear: 9999, country: "🇧🇷", minElo: 2250, minHype: 48, minFans: 4500, salaryRange: [200, 280], promoElo: 2550, spots: 2 },
  { id: "navi_jr", name: "NAVI Junior", parentTeam: "NAVI", parentTier: 1, level: "elite", minYear: 2019, maxYear: 9999, country: "🇺🇦", minElo: 2800, minHype: 70, minFans: 15000, salaryRange: [300, 400], promoElo: 3000, spots: 1 },
  { id: "mouz_nxt", name: "MOUZ NXT", parentTeam: "MOUZ", parentTier: 1, level: "elite", minYear: 2019, maxYear: 9999, country: "🇪🇺", minElo: 2800, minHype: 70, minFans: 15000, salaryRange: [300, 400], promoElo: 3000, spots: 1 },
  { id: "g2_ares", name: "G2 Ares", parentTeam: "G2 Esports", parentTier: 1, level: "elite", minYear: 2019, maxYear: 9999, country: "🇪🇺", minElo: 2800, minHype: 70, minFans: 15000, salaryRange: [300, 400], promoElo: 3000, spots: 1 },
  { id: "spirit_acad", name: "Spirit Academy", parentTeam: "Team Spirit", parentTier: 1, level: "elite", minYear: 2019, maxYear: 9999, country: "🇷🇺", minElo: 2850, minHype: 72, minFans: 16000, salaryRange: [320, 400], promoElo: 3000, spots: 1 },
  { id: "astralis_tal", name: "Astralis Talent", parentTeam: "Astralis", parentTier: 1, level: "elite", minYear: 2019, maxYear: 9999, country: "🇩🇰", minElo: 2800, minHype: 70, minFans: 15000, salaryRange: [300, 400], promoElo: 3000, spots: 1 },
  { id: "falcons_force", name: "Falcons Force", parentTeam: "Falcons", parentTier: 1, level: "elite", minYear: 2022, maxYear: 9999, country: "🇪🇺", minElo: 2800, minHype: 70, minFans: 15000, salaryRange: [310, 400], promoElo: 3000, spots: 1 },
  { id: "vitality_acad", name: "Vitality Academy", parentTeam: "Team Vitality", parentTier: 1, level: "elite", minYear: 2022, maxYear: 9999, country: "🇫🇷", minElo: 2850, minHype: 72, minFans: 16000, salaryRange: [320, 400], promoElo: 3000, spots: 1 }
];

export const ACADEMY_TOURNAMENTS: AcademyTournamentDef[] = [
  { id: "u21_d2", name: "United21 Div. 2", level: "local", prize: 250, fans: 180, prac: 5, diff: 46, desc: "Circuit D-Tier européen." },
  { id: "u21_d1", name: "United21 Div. 1", level: "local", prize: 550, fans: 340, prac: 6, diff: 52, desc: "Division C-Tier académies." },
  { id: "epl_acad", name: "European Pro League", level: "eu", prize: 950, fans: 620, prac: 8, diff: 58, desc: "Ligue EU reconnue." },
  { id: "cct_cont", name: "CCT Contenders", level: "eu", prize: 1450, fans: 880, prac: 9, diff: 62, desc: "Tremplin CCT Series." },
  { id: "cct_series", name: "CCT Series", level: "elite", prize: 2200, fans: 1350, prac: 10, diff: 66, desc: "Gros niveau T2/T3." },
  { id: "weplay_al", name: "WePlay Academy League (LAN)", level: "elite", prize: 3800, fans: 2400, prac: 12, diff: 70, desc: "Sommet mondial académies." }
];

export const CS_SPONSORS: SponsorDef[] = [
  { id: "skinsmonkey", name: "SkinsMonkey", minRep: 14, minFans: 1500, cash: 60, fansGain: 250, desc: "Code promo trade de skins." },
  { id: "csfloat", name: "CSFloat", minRep: 20, minFans: 3500, cash: 95, fansGain: 450, desc: "Lien affiliation marketplace." },
  { id: "hellcase", name: "Hellcase", minRep: 26, minFans: 7500, cash: 140, fansGain: 750, desc: "Partenariat ouverture caisses." },
  { id: "tradeit", name: "Tradeit.gg", minRep: 34, minFans: 15000, cash: 210, fansGain: 1200, desc: "Intégration rapide démo." },
  { id: "small_yt", name: "Petit YouTuber CS", minRep: 42, minFans: 28000, cash: 320, fansGain: 2200, desc: "Collab défi 1v1." }
];

export const STREAMERS: StreamerDef[] = [
  { id: "krl", name: "KRL", region: "🇫🇷 FR", rep: 32, fans: 5000, ytSubs: 1000, twitchSubs: 25, elo: 1600, lans: 0, maxTier: null, cash: 95, fansGain: 2800, desc: "Analyse de démo & react." },
  { id: "locklear", name: "Locklear", region: "🇫🇷 FR", rep: 48, fans: 25000, ytSubs: 5000, twitchSubs: 80, elo: 2000, lans: 0, maxTier: null, cash: 180, fansGain: 6500, desc: "Défi 1v1 & caisses." },
  { id: "fl0m", name: "fl0m", region: "🇺🇸 NA", rep: 55, fans: 50000, ytSubs: 10000, twitchSubs: 150, elo: 2300, lans: 1, maxTier: null, cash: 220, fansGain: 8000, desc: "Duo Pug NA/EU." },
  { id: "kameto", name: "Kameto", region: "🇫🇷 FR", rep: 62, fans: 80000, ytSubs: 15000, twitchSubs: 250, elo: 2600, lans: 1, maxTier: 2, cash: 290, fansGain: 12000, desc: "Showmatch Faceit." },
  { id: "ohnepixel", name: "ohnePixel", region: "🇩🇪 EU", rep: 70, fans: 150000, ytSubs: 30000, twitchSubs: 400, elo: 2800, lans: 2, maxTier: 2, cash: 380, fansGain: 16000, desc: "Review inventaire & Pick'Em." },
  { id: "anomaly", name: "Anomaly", region: "🇸🇪 EU", rep: 75, fans: 200000, ytSubs: 50000, twitchSubs: 600, elo: 3000, lans: 3, maxTier: 1, cash: 420, fansGain: 19000, desc: "Opening fou Hellcase." }
];

export const TIER_CONTRACT_RULES = {
  3: { minYears: 1, maxYears: 2, salaryRange: [450, 950] as [number, number], minRating: 1.0, minMatches: 6, minPrac: 40, minChemistry: 45 },
  2: { minYears: 1, maxYears: 3, salaryRange: [1400, 2800] as [number, number], minRating: 1.06, minMatches: 10, minPrac: 55, minChemistry: 55 },
  1: { minYears: 2, maxYears: 3, salaryRange: [3500, 6500] as [number, number], minRating: 1.12, minMatches: 14, minPrac: 70, minChemistry: 65 }
} as const;

export const SUPABASE_CONFIG = {
  url: "https://eyyhuhueidqkcpnlhukj.supabase.co",
  anonKey: "sb_publishable_RCpTqdZ6WMFpU9wXJqI2SA_BAglrcWH"
} as const;

/**
 * Official year-by-year December HLTV Top 32 team ordering & tiering (2013 -> 2027+).
 * HLTV convention: Top 1-15 = Tier 1 (S-Tier / Big Events), Top 16-26 = Tier 2 (Challengers / A-B Tier),
 * Top 27-32 = Tier 3 (Regional / Open Qualifiers).
 */
const ERA_TOP_PRIORITY: ReadonlyArray<{ maxYear: number; order: readonly string[] }> = [
  {
    maxYear: 2013,
    order: [
      "Ninjas in Pyjamas", "VeryGames", "FNATIC", "Virtus.pro", "Titan", "NAVI",
      "LDLC", "iBUYPOWER", "Complexity", "Dignitas", "Astana Dragons", "MOUZ", "3DMAX"
    ]
  },
  {
    maxYear: 2014,
    order: [
      "FNATIC", "LDLC", "Virtus.pro", "NAVI", "Ninjas in Pyjamas", "Dignitas",
      "Titan", "iBUYPOWER", "HellRaisers", "Cloud9", "Epsilon Esports", "MOUZ",
      "Complexity", "3DMAX"
    ]
  },
  {
    maxYear: 2015,
    order: [
      "FNATIC", "EnVyUs", "NAVI", "Virtus.pro", "Ninjas in Pyjamas", "Luminosity",
      "G2 Esports", "Team Liquid", "Cloud9", "Titan", "MOUZ", "Dignitas",
      "HellRaisers", "Complexity", "Team Kinguin"
    ]
  },
  {
    maxYear: 2016,
    order: [
      "Astralis", "SK Gaming", "Ninjas in Pyjamas", "Virtus.pro", "Dignitas",
      "FaZe Clan", "NAVI", "Cloud9", "G2 Esports", "EnVyUs", "Team Liquid",
      "FNATIC", "Gambit", "MOUZ", "TyLoo", "HEROIC", "HellRaisers", "Complexity"
    ]
  },
  {
    maxYear: 2017,
    order: [
      "SK Gaming", "FaZe Clan", "Astralis", "Ninjas in Pyjamas", "FNATIC",
      "G2 Esports", "Cloud9", "North", "Virtus.pro", "NAVI", "Team Liquid",
      "MOUZ", "Gambit", "EnVyUs", "HEROIC", "BIG", "HellRaisers", "Complexity"
    ]
  },
  {
    maxYear: 2018,
    order: [
      "Astralis", "NAVI", "Team Liquid", "FaZe Clan", "MOUZ", "MIBR",
      "FNATIC", "Ninjas in Pyjamas", "NRG / EG", "BIG", "Cloud9", "North",
      "G2 Esports", "HellRaisers", "Team Vitality", "ENCE", "FURIA", "Complexity", "HEROIC"
    ]
  },
  {
    maxYear: 2019,
    order: [
      "Astralis", "MOUZ", "Team Liquid", "FNATIC", "Evil Geniuses", "Team Vitality",
      "NAVI", "G2 Esports", "100 Thieves", "FaZe Clan", "ENCE", "Ninjas in Pyjamas",
      "FURIA", "MIBR", "HEROIC", "BIG", "Complexity", "Virtus.pro"
    ]
  },
  {
    maxYear: 2020,
    order: [
      "Astralis", "Team Vitality", "NAVI", "BIG", "HEROIC", "Team Liquid",
      "FURIA", "Virtus.pro", "G2 Esports", "OG", "Complexity", "MOUZ",
      "FNATIC", "FaZe Clan", "Ninjas in Pyjamas", "Gambit", "Team Spirit", "ENCE"
    ]
  },
  {
    maxYear: 2021,
    order: [
      "NAVI", "Team Vitality", "Gambit", "G2 Esports", "HEROIC", "Virtus.pro",
      "Ninjas in Pyjamas", "FaZe Clan", "Astralis", "Team Liquid", "ENCE",
      "FNATIC", "FURIA", "BIG", "MOUZ", "OG", "Team Spirit", "Complexity"
    ]
  },
  {
    maxYear: 2022,
    order: [
      "HEROIC", "FaZe Clan", "NAVI", "Team Vitality", "Outsiders", "G2 Esports",
      "Team Liquid", "FURIA", "MOUZ", "Team Spirit", "FNATIC", "OG",
      "Cloud9", "Astralis", "Ninjas in Pyjamas", "ENCE", "BIG", "Complexity", "paiN Gaming"
    ]
  },
  {
    maxYear: 2023,
    order: [
      "Team Vitality", "FaZe Clan", "MOUZ", "NAVI", "G2 Esports", "Virtus.pro",
      "Complexity", "ENCE", "Monte", "Cloud9", "Astralis", "Team Spirit",
      "HEROIC", "FURIA", "Eternal Fire", "Falcons", "Team Liquid", "BIG", "MIBR"
    ]
  },
  {
    maxYear: 2024,
    order: [
      "Team Spirit", "G2 Esports", "NAVI", "Team Vitality", "FaZe Clan", "MOUZ",
      "MongolZ", "Eternal Fire", "HEROIC", "Team Liquid", "FURIA", "Astralis",
      "Virtus.pro", "MIBR", "3DMAX", "paiN Gaming", "Complexity", "Falcons", "BIG"
    ]
  },
  {
    maxYear: 2025,
    order: [
      "Team Spirit", "Team Vitality", "FURIA", "Falcons", "MOUZ", "MongolZ",
      "NAVI", "FaZe Clan", "G2 Esports", "Eternal Fire", "Astralis", "Team Liquid",
      "3DMAX", "Virtus.pro", "HEROIC", "paiN Gaming", "MIBR", "GamerLegion", "FlyQuest"
    ]
  },
  {
    maxYear: 9999,
    order: [
      "FURIA", "MOUZ", "Team Vitality", "NAVI", "Falcons", "Team Spirit",
      "MongolZ", "FaZe Clan", "G2 Esports", "Eternal Fire", "Astralis", "Team Liquid",
      "3DMAX", "Virtus.pro", "HEROIC", "paiN Gaming", "MIBR", "GamerLegion", "FlyQuest"
    ]
  }
];

/**
 * Official HLTV World Ranking exponential points curve (capped strictly at 1 000 pts).
 * #1 ≈ 1000, #2 ≈ 825, #3 ≈ 690, #5 ≈ 495, #10 ≈ 265, #15 ≈ 160, #20 ≈ 105, #26 ≈ 65, #32 ≈ 38.
 */
export function calcHltvRankingPoints(rank: number): number {
  const safeRank = Math.max(1, Math.min(32, Math.round(rank)));
  if (safeRank === 1) return 1000;
  return Math.max(30, Math.min(1000, Math.round(1000 * Math.pow(0.895, safeRank - 1) - (safeRank > 15 ? 8 : 0))));
}

export function getEraTeams(year: number): TeamDef[] {
  const era = ERA_TOP_PRIORITY.find((e) => year <= e.maxYear) ?? ERA_TOP_PRIORITY[ERA_TOP_PRIORITY.length - 1]!;
  const prioIndex = new Map<string, number>();
  era.order.forEach((name, idx) => prioIndex.set(name, idx));

  // Strict era lifecycle filter: exclude teams not founded yet or already disbanded
  const allCandidates = [...ERA_HISTORICAL_TEAMS, ...TEAMS].filter((t) => {
    const from = t.activeFrom ?? 2012;
    const to = t.activeTo ?? 9999;
    return year >= from && year <= to;
  });

  // Dedupe by name keeping priority list entries
  const byName = new Map<string, TeamDef>();
  for (const t of allCandidates) {
    if (!byName.has(t.name)) byName.set(t.name, t);
  }

  const sorted = Array.from(byName.values())
    .sort((a, b) => {
      const ia = prioIndex.get(a.name) ?? 999;
      const ib = prioIndex.get(b.name) ?? 999;
      if (ia !== ib) return ia - ib;
      return b.elo - a.elo;
    })
    .slice(0, 32);

  return sorted.map((team, idx) => {
    const rank = idx + 1;
    const tier: 1 | 2 | 3 = rank <= 15 ? 1 : rank <= 26 ? 2 : 3;
    const baseElo = rank <= 15 ? 3620 - idx * 34 : rank <= 26 ? 2980 - (idx - 15) * 42 : 2440 - (idx - 26) * 48;
    const hltvPoints = calcHltvRankingPoints(rank);
    return { ...team, rank, tier, elo: Math.max(2050, baseElo), hltvPoints };
  });
}
