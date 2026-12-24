export interface LocalLanDef {
  id: string;
  name: string;
  city: string;
  country: string;
  flag: string;
  level: "AMATEUR" | "SEMI_PRO";
  minElo: number;
  minPrac: number;
  entryFee: number;
  travelAbroad: number;
  prize: number;
  fans: number;
}

export interface OnlineCupDef {
  id: string;
  name: string;
  level: "AMATEUR" | "SEMI_PRO";
  minElo: number;
  minPrac: number;
  entryFee: number;
  prize: number;
  fans: number;
  minYear?: number;
}

export const REAL_LOCAL_LANS: readonly LocalLanDef[] = [
  // France
  { id: "fr_colmar", name: "Pixel LAN Colmar", city: "Colmar", country: "FR", flag: "🇫🇷", level: "AMATEUR", minElo: 1300, minPrac: 0, entryFee: 45, travelAbroad: 240, prize: 650, fans: 420 },
  { id: "fr_ga", name: "Gamers Assembly", city: "Poitiers", country: "FR", flag: "🇫🇷", level: "AMATEUR", minElo: 1450, minPrac: 10, entryFee: 55, travelAbroad: 260, prize: 950, fans: 680 },
  { id: "fr_lyon", name: "Lyon e-Sport", city: "Lyon", country: "FR", flag: "🇫🇷", level: "SEMI_PRO", minElo: 1800, minPrac: 20, entryFee: 80, travelAbroad: 250, prize: 2200, fans: 1400 },
  { id: "fr_pxl", name: "PxL Arles", city: "Arles", country: "FR", flag: "🇫🇷", level: "AMATEUR", minElo: 1250, minPrac: 0, entryFee: 40, travelAbroad: 270, prize: 550, fans: 380 },
  // Danemark
  { id: "dk_cph", name: "Copenhagen Games", city: "Copenhague", country: "DK", flag: "🇩🇰", level: "SEMI_PRO", minElo: 1900, minPrac: 25, entryFee: 90, travelAbroad: 290, prize: 3200, fans: 1950 },
  // Suède
  { id: "se_dhbyoc", name: "DreamHack BYOC", city: "Jönköping", country: "SE", flag: "🇸🇪", level: "SEMI_PRO", minElo: 1850, minPrac: 20, entryFee: 85, travelAbroad: 310, prize: 2900, fans: 1800 },
  { id: "se_birdie", name: "Birdie LAN", city: "Uppsala", country: "SE", flag: "🇸🇪", level: "AMATEUR", minElo: 1350, minPrac: 5, entryFee: 45, travelAbroad: 300, prize: 700, fans: 460 },
  // Pologne
  { id: "pl_pga", name: "PGA Poznań", city: "Poznań", country: "PL", flag: "🇵🇱", level: "AMATEUR", minElo: 1400, minPrac: 5, entryFee: 40, travelAbroad: 250, prize: 780, fans: 520 },
  // Brésil
  { id: "br_gc", name: "Gamers Club LAN", city: "São Paulo", country: "BR", flag: "🇧🇷", level: "SEMI_PRO", minElo: 1750, minPrac: 15, entryFee: 60, travelAbroad: 620, prize: 2400, fans: 1650 },
  // CIS / Russie
  { id: "ru_sl", name: "StarLadder Regional", city: "Moscou", country: "RU", flag: "🇷🇺", level: "SEMI_PRO", minElo: 1800, minPrac: 20, entryFee: 65, travelAbroad: 420, prize: 2600, fans: 1500 }
];

export const ONLINE_CUPS: readonly OnlineCupDef[] = [
  { id: "on_comm", name: "Cup Communauté Open", level: "AMATEUR", minElo: 1100, minPrac: 0, entryFee: 0, prize: 280, fans: 180 },
  { id: "on_faceit_cup", name: "Night Cup Faceit Amateur", level: "AMATEUR", minElo: 1400, minPrac: 5, entryFee: 0, prize: 480, fans: 320 },
  { id: "on_esea_open", name: "ESEA Open Cup", level: "SEMI_PRO", minElo: 1850, minPrac: 20, entryFee: 20, prize: 1400, fans: 950 },
  { id: "on_cct_eu", name: "CCT Europe Series", level: "SEMI_PRO", minElo: 2150, minPrac: 30, entryFee: 0, prize: 2800, fans: 1850, minYear: 2022 },
  { id: "on_eu_closed", name: "Closed Qualifier Semi-Pro EU", level: "SEMI_PRO", minElo: 2350, minPrac: 40, entryFee: 0, prize: 4200, fans: 2800 }
];

export function getLocalLansForPlayer(originCountry: string): Array<LocalLanDef & { isLocal: boolean; travelCost: number }> {
  return REAL_LOCAL_LANS.map((lan) => {
    const isLocal = lan.country === originCountry;
    return {
      ...lan,
      isLocal,
      travelCost: isLocal ? 0 : lan.travelAbroad
    };
  }).sort((a, b) => Number(b.isLocal) - Number(a.isLocal) || a.minElo - b.minElo);
}

export const COACH_DEFS = [
  { id: "coach_t3", name: "Coach T3", monthlyCost: 180, winBonus: 6, desc: "Relecture de démos & bases tactiques" },
  { id: "coach_t2", name: "Coach T2", monthlyCost: 420, winBonus: 10, desc: "Préparation anti-strat & protocols" },
  { id: "coach_t1", name: "Coach T1 Élite", monthlyCost: 950, winBonus: 14, desc: "Staff pro, mentale & execs LAN" }
] as const;

export function getActiveCoachDef(activeCoachId?: string | null) {
  if (!activeCoachId) return null;
  return COACH_DEFS.find((c) => c.id === activeCoachId) ?? null;
}
