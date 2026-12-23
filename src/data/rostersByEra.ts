import type { RoleId } from "../types/game";
import { EXTRA_ROSTERS_BY_ERA } from "./rostersByEraExtra";

export interface EraRosterPlayer {
  name: string;
  flag: string;
  role: RoleId;
  rating: number;
}

type EraKey = "2014" | "2016" | "2018" | "2020" | "2022" | "2024" | "2025" | "2026";

function getEraKey(year: number): EraKey {
  if (year <= 2014) return "2014";
  if (year <= 2016) return "2016";
  if (year <= 2018) return "2018";
  if (year <= 2020) return "2020";
  if (year <= 2022) return "2022";
  if (year <= 2024) return "2024";
  if (year <= 2025) return "2025";
  return "2026";
}

export const REAL_ROSTERS_BY_ERA: Record<EraKey, Record<string, readonly EraRosterPlayer[]>> = {
  "2014": {
    "Ninjas in Pyjamas": [
      { name: "f0rest", flag: "🇸🇪", role: "Entry", rating: 1.21 },
      { name: "GeT_RiGhT", flag: "🇸🇪", role: "Lurker", rating: 1.26 },
      { name: "friberg", flag: "🇸🇪", role: "Entry", rating: 1.04 },
      { name: "Xizt", flag: "🇸🇪", role: "IGL", rating: 1.01 },
      { name: "Fifflaren", flag: "🇸🇪", role: "Support", rating: 0.92 }
    ],
    "FNATIC": [
      { name: "olofmeister", flag: "🇸🇪", role: "Entry", rating: 1.22 },
      { name: "JW", flag: "🇸🇪", role: "AWPer", rating: 1.18 },
      { name: "flusha", flag: "🇸🇪", role: "Lurker", rating: 1.17 },
      { name: "KRIMZ", flag: "🇸🇪", role: "Support", rating: 1.13 },
      { name: "pronax", flag: "🇸🇪", role: "IGL", rating: 0.93 }
    ],
    "Virtus.pro": [
      { name: "Snax", flag: "🇵🇱", role: "Lurker", rating: 1.19 },
      { name: "byali", flag: "🇵🇱", role: "Entry", rating: 1.10 },
      { name: "pashaBiceps", flag: "🇵🇱", role: "AWPer", rating: 1.15 },
      { name: "NEO", flag: "🇵🇱", role: "Support", rating: 1.05 },
      { name: "TaZ", flag: "🇵🇱", role: "IGL", rating: 0.98 }
    ],
    "NAVI": [
      { name: "GuardiaN", flag: "🇸🇰", role: "AWPer", rating: 1.19 },
      { name: "Edward", flag: "🇺🇦", role: "Entry", rating: 1.08 },
      { name: "seized", flag: "🇷🇺", role: "Support", rating: 1.06 },
      { name: "Zeus", flag: "🇺🇦", role: "IGL", rating: 0.94 },
      { name: "starix", flag: "🇺🇦", role: "Lurker", rating: 1.00 }
    ],
    "Cloud9": [
      { name: "shroud", flag: "🇨🇦", role: "Entry", rating: 1.12 },
      { name: "n0thing", flag: "🇺🇸", role: "Lurker", rating: 1.08 },
      { name: "Hiko", flag: "🇺🇸", role: "Support", rating: 1.14 },
      { name: "Skadoodle", flag: "🇺🇸", role: "AWPer", rating: 1.11 },
      { name: "seang@res", flag: "🇺🇸", role: "IGL", rating: 0.92 }
    ]
  },
  "2016": {
    "FNATIC": [
      { name: "olofmeister", flag: "🇸🇪", role: "Entry", rating: 1.24 },
      { name: "flusha", flag: "🇸🇪", role: "Lurker", rating: 1.16 },
      { name: "JW", flag: "🇸🇪", role: "AWPer", rating: 1.13 },
      { name: "KRIMZ", flag: "🇸🇪", role: "Support", rating: 1.14 },
      { name: "dennis", flag: "🇸🇪", role: "IGL", rating: 1.11 }
    ],
    "Virtus.pro": [
      { name: "Snax", flag: "🇵🇱", role: "Lurker", rating: 1.18 },
      { name: "byali", flag: "🇵🇱", role: "Entry", rating: 1.11 },
      { name: "pashaBiceps", flag: "🇵🇱", role: "AWPer", rating: 1.09 },
      { name: "NEO", flag: "🇵🇱", role: "Support", rating: 1.04 },
      { name: "TaZ", flag: "🇵🇱", role: "IGL", rating: 0.97 }
    ],
    "Astralis": [
      { name: "device", flag: "🇩🇰", role: "AWPer", rating: 1.23 },
      { name: "dupreeh", flag: "🇩🇰", role: "Entry", rating: 1.14 },
      { name: "Xyp9x", flag: "🇩🇰", role: "Support", rating: 1.10 },
      { name: "karrigan", flag: "🇩🇰", role: "IGL", rating: 0.96 },
      { name: "cajunb", flag: "🇩🇰", role: "Lurker", rating: 1.06 }
    ],
    "NAVI": [
      { name: "s1mple", flag: "🇺🇦", role: "AWPer", rating: 1.25 },
      { name: "GuardiaN", flag: "🇸🇰", role: "AWPer", rating: 1.17 },
      { name: "flamie", flag: "🇷🇺", role: "Entry", rating: 1.14 },
      { name: "Edward", flag: "🇺🇦", role: "Support", rating: 1.05 },
      { name: "Zeus", flag: "🇺🇦", role: "IGL", rating: 0.94 }
    ],
    "Team Liquid": [
      { name: "s1mple", flag: "🇺🇦", role: "AWPer", rating: 1.24 },
      { name: "EliGE", flag: "🇺🇸", role: "Entry", rating: 1.16 },
      { name: "nitr0", flag: "🇺🇸", role: "IGL", rating: 1.07 },
      { name: "Hiko", flag: "🇺🇸", role: "Lurker", rating: 1.08 },
      { name: "jdm64", flag: "🇺🇸", role: "Support", rating: 1.02 }
    ],
    "SK Gaming": [
      { name: "coldzera", flag: "🇧🇷", role: "Lurker", rating: 1.28 },
      { name: "FalleN", flag: "🇧🇷", role: "AWPer", rating: 1.20 },
      { name: "fer", flag: "🇧🇷", role: "Entry", rating: 1.14 },
      { name: "TACO", flag: "🇧🇷", role: "Support", rating: 0.99 },
      { name: "fnx", flag: "🇧🇷", role: "IGL", rating: 1.09 }
    ]
  },
  "2018": {
    "Astralis": [
      { name: "device", flag: "🇩🇰", role: "AWPer", rating: 1.24 },
      { name: "Magisk", flag: "🇩🇰", role: "Lurker", rating: 1.18 },
      { name: "dupreeh", flag: "🇩🇰", role: "Entry", rating: 1.16 },
      { name: "Xyp9x", flag: "🇩🇰", role: "Support", rating: 1.12 },
      { name: "gla1ve", flag: "🇩🇰", role: "IGL", rating: 1.07 }
    ],
    "FaZe Clan": [
      { name: "NiKo", flag: "🇧🇦", role: "Entry", rating: 1.26 },
      { name: "GuardiaN", flag: "🇸🇰", role: "AWPer", rating: 1.14 },
      { name: "rain", flag: "🇳🇴", role: "Entry", rating: 1.13 },
      { name: "olofmeister", flag: "🇸🇪", role: "Lurker", rating: 1.07 },
      { name: "karrigan", flag: "🇩🇰", role: "IGL", rating: 0.94 }
    ],
    "NAVI": [
      { name: "s1mple", flag: "🇺🇦", role: "AWPer", rating: 1.34 },
      { name: "electronic", flag: "🇷🇺", role: "Entry", rating: 1.22 },
      { name: "flamie", flag: "🇷🇺", role: "Support", rating: 1.06 },
      { name: "Edward", flag: "🇺🇦", role: "Lurker", rating: 0.98 },
      { name: "Zeus", flag: "🇺🇦", role: "IGL", rating: 0.91 }
    ],
    "Team Liquid": [
      { name: "NAF", flag: "🇨🇦", role: "Lurker", rating: 1.20 },
      { name: "EliGE", flag: "🇺🇸", role: "Entry", rating: 1.18 },
      { name: "Twistzz", flag: "🇨🇦", role: "Support", rating: 1.17 },
      { name: "nitr0", flag: "🇺🇸", role: "IGL", rating: 1.04 },
      { name: "Stewie2K", flag: "🇺🇸", role: "Entry", rating: 1.08 }
    ],
    "Cloud9": [
      { name: "autimatic", flag: "🇺🇸", role: "Lurker", rating: 1.15 },
      { name: "tarik", flag: "🇺🇸", role: "IGL", rating: 1.13 },
      { name: "Stewie2K", flag: "🇺🇸", role: "Entry", rating: 1.12 },
      { name: "Skadoodle", flag: "🇺🇸", role: "AWPer", rating: 1.07 },
      { name: "RUSH", flag: "🇺🇸", role: "Support", rating: 1.03 }
    ],
    "SK Gaming": [
      { name: "coldzera", flag: "🇧🇷", role: "Lurker", rating: 1.19 },
      { name: "FalleN", flag: "🇧🇷", role: "AWPer", rating: 1.11 },
      { name: "fer", flag: "🇧🇷", role: "Entry", rating: 1.10 },
      { name: "boltz", flag: "🇧🇷", role: "Support", rating: 1.01 },
      { name: "Stewie2K", flag: "🇺🇸", role: "IGL", rating: 1.06 }
    ]
  },
  "2020": {
    "Astralis": [
      { name: "device", flag: "🇩🇰", role: "AWPer", rating: 1.20 },
      { name: "Magisk", flag: "🇩🇰", role: "Lurker", rating: 1.15 },
      { name: "dupreeh", flag: "🇩🇰", role: "Entry", rating: 1.14 },
      { name: "Xyp9x", flag: "🇩🇰", role: "Support", rating: 1.08 },
      { name: "gla1ve", flag: "🇩🇰", role: "IGL", rating: 1.03 }
    ],
    "Team Liquid": [
      { name: "EliGE", flag: "🇺🇸", role: "Entry", rating: 1.21 },
      { name: "NAF", flag: "🇨🇦", role: "Lurker", rating: 1.17 },
      { name: "Twistzz", flag: "🇨🇦", role: "Support", rating: 1.14 },
      { name: "Stewie2K", flag: "🇺🇸", role: "Entry", rating: 1.05 },
      { name: "nitr0", flag: "🇺🇸", role: "IGL", rating: 1.01 }
    ],
    "Team Vitality": [
      { name: "ZywOo", flag: "🇫🇷", role: "AWPer", rating: 1.30 },
      { name: "shox", flag: "🇫🇷", role: "Lurker", rating: 1.06 },
      { name: "RpK", flag: "🇫🇷", role: "Support", rating: 1.01 },
      { name: "misutaaa", flag: "🇫🇷", role: "Entry", rating: 0.99 },
      { name: "apEX", flag: "🇫🇷", role: "IGL", rating: 0.96 }
    ],
    "NAVI": [
      { name: "s1mple", flag: "🇺🇦", role: "AWPer", rating: 1.30 },
      { name: "electronic", flag: "🇷🇺", role: "Entry", rating: 1.18 },
      { name: "Perfecto", flag: "🇷🇺", role: "Support", rating: 1.05 },
      { name: "flamie", flag: "🇷🇺", role: "Lurker", rating: 1.03 },
      { name: "Boombl4", flag: "🇷🇺", role: "IGL", rating: 0.96 }
    ],
    "G2 Esports": [
      { name: "huNter-", flag: "🇧🇦", role: "Lurker", rating: 1.16 },
      { name: "kennyS", flag: "🇫🇷", role: "AWPer", rating: 1.12 },
      { name: "JaCkz", flag: "🇫🇷", role: "Entry", rating: 1.04 },
      { name: "AmaNEk", flag: "🇫🇷", role: "Support", rating: 1.03 },
      { name: "nexa", flag: "🇷🇸", role: "IGL", rating: 1.02 }
    ],
    "FURIA": [
      { name: "KSCERATO", flag: "🇧🇷", role: "Lurker", rating: 1.19 },
      { name: "yuurih", flag: "🇧🇷", role: "Entry", rating: 1.18 },
      { name: "HEN1", flag: "🇧🇷", role: "AWPer", rating: 1.14 },
      { name: "arT", flag: "🇧🇷", role: "IGL", rating: 1.02 },
      { name: "VINI", flag: "🇧🇷", role: "Support", rating: 1.00 }
    ]
  },
  "2022": {
    "NAVI": [
      { name: "s1mple", flag: "🇺🇦", role: "AWPer", rating: 1.29 },
      { name: "electronic", flag: "🇷🇺", role: "IGL", rating: 1.16 },
      { name: "b1t", flag: "🇺🇦", role: "Entry", rating: 1.14 },
      { name: "Perfecto", flag: "🇷🇺", role: "Support", rating: 1.06 },
      { name: "Boombl4", flag: "🇷🇺", role: "Lurker", rating: 0.98 }
    ],
    "FaZe Clan": [
      { name: "ropz", flag: "🇪🇪", role: "Lurker", rating: 1.19 },
      { name: "broky", flag: "🇱🇻", role: "AWPer", rating: 1.16 },
      { name: "Twistzz", flag: "🇨🇦", role: "Support", rating: 1.14 },
      { name: "rain", flag: "🇳🇴", role: "Entry", rating: 1.09 },
      { name: "karrigan", flag: "🇩🇰", role: "IGL", rating: 0.92 }
    ],
    "G2 Esports": [
      { name: "NiKo", flag: "🇧🇦", role: "Entry", rating: 1.23 },
      { name: "m0NESY", flag: "🇷🇺", role: "AWPer", rating: 1.20 },
      { name: "huNter-", flag: "🇧🇦", role: "Lurker", rating: 1.13 },
      { name: "jks", flag: "🇦🇺", role: "Support", rating: 1.08 },
      { name: "HooXi", flag: "🇩🇰", role: "IGL", rating: 0.89 }
    ],
    "Team Vitality": [
      { name: "ZywOo", flag: "🇫🇷", role: "AWPer", rating: 1.28 },
      { name: "Spinx", flag: "🇮🇱", role: "Lurker", rating: 1.13 },
      { name: "Magisk", flag: "🇩🇰", role: "Support", rating: 1.08 },
      { name: "dupreeh", flag: "🇩🇰", role: "Entry", rating: 1.05 },
      { name: "apEX", flag: "🇫🇷", role: "IGL", rating: 0.95 }
    ],
    "HEROIC": [
      { name: "stavn", flag: "🇩🇰", role: "Entry", rating: 1.15 },
      { name: "cadiaN", flag: "🇩🇰", role: "IGL", rating: 1.10 },
      { name: "jabbi", flag: "🇩🇰", role: "Lurker", rating: 1.09 },
      { name: "TeSeS", flag: "🇩🇰", role: "Support", rating: 1.06 },
      { name: "sjuush", flag: "🇩🇰", role: "Support", rating: 1.05 }
    ],
    "Cloud9": [
      { name: "sh1ro", flag: "🇷🇺", role: "AWPer", rating: 1.24 },
      { name: "Ax1Le", flag: "🇷🇺", role: "Entry", rating: 1.19 },
      { name: "HObbit", flag: "🇰🇿", role: "Lurker", rating: 1.09 },
      { name: "nafany", flag: "🇷🇺", role: "IGL", rating: 1.00 },
      { name: "interz", flag: "🇷🇺", role: "Support", rating: 0.96 }
    ]
  },
  "2024": {
    "Team Vitality": [
      { name: "ZywOo", flag: "🇫🇷", role: "AWPer", rating: 1.32 },
      { name: "Spinx", flag: "🇮🇱", role: "Lurker", rating: 1.15 },
      { name: "flameZ", flag: "🇮🇱", role: "Entry", rating: 1.13 },
      { name: "mezii", flag: "🇬🇧", role: "Support", rating: 1.03 },
      { name: "apEX", flag: "🇫🇷", role: "IGL", rating: 0.98 }
    ],
    "Team Spirit": [
      { name: "donk", flag: "🇷🇺", role: "Entry", rating: 1.36 },
      { name: "sh1ro", flag: "🇷🇺", role: "AWPer", rating: 1.22 },
      { name: "zont1x", flag: "🇺🇦", role: "Support", rating: 1.08 },
      { name: "magixx", flag: "🇷🇺", role: "Lurker", rating: 1.06 },
      { name: "chopper", flag: "🇷🇺", role: "IGL", rating: 0.97 }
    ],
    "FaZe Clan": [
      { name: "ropz", flag: "🇪🇪", role: "Lurker", rating: 1.18 },
      { name: "frozen", flag: "🇸🇰", role: "Entry", rating: 1.17 },
      { name: "broky", flag: "🇱🇻", role: "AWPer", rating: 1.14 },
      { name: "rain", flag: "🇳🇴", role: "Support", rating: 1.06 },
      { name: "karrigan", flag: "🇩🇰", role: "IGL", rating: 0.91 }
    ],
    "MOUZ": [
      { name: "torzsi", flag: "🇭🇺", role: "AWPer", rating: 1.15 },
      { name: "Jimpphat", flag: "🇫🇮", role: "Support", rating: 1.14 },
      { name: "xertioN", flag: "🇮🇱", role: "Entry", rating: 1.13 },
      { name: "Brollan", flag: "🇸🇪", role: "Lurker", rating: 1.10 },
      { name: "siuhy", flag: "🇵🇱", role: "IGL", rating: 1.01 }
    ],
    "G2 Esports": [
      { name: "m0NESY", flag: "🇷🇺", role: "AWPer", rating: 1.29 },
      { name: "NiKo", flag: "🇧🇦", role: "Entry", rating: 1.21 },
      { name: "malbsMd", flag: "🇬🇹", role: "Entry", rating: 1.15 },
      { name: "huNter-", flag: "🇧🇦", role: "Lurker", rating: 1.08 },
      { name: "Snax", flag: "🇵🇱", role: "IGL", rating: 0.94 }
    ],
    "NAVI": [
      { name: "jL", flag: "🇱🇹", role: "Entry", rating: 1.16 },
      { name: "iM", flag: "🇷🇴", role: "Entry", rating: 1.14 },
      { name: "w0nderful", flag: "🇺🇦", role: "AWPer", rating: 1.13 },
      { name: "b1t", flag: "🇺🇦", role: "Support", rating: 1.12 },
      { name: "Aleksib", flag: "🇫🇮", role: "IGL", rating: 0.97 }
    ]
  },
  "2025": {
    "Team Spirit": [
      { name: "donk", flag: "🇷🇺", role: "Entry", rating: 1.35 },
      { name: "sh1ro", flag: "🇷🇺", role: "AWPer", rating: 1.22 },
      { name: "zont1x", flag: "🇺🇦", role: "Support", rating: 1.08 },
      { name: "magixx", flag: "🇷🇺", role: "Lurker", rating: 1.06 },
      { name: "chopper", flag: "🇷🇺", role: "IGL", rating: 0.97 }
    ],
    "Team Vitality": [
      { name: "ZywOo", flag: "🇫🇷", role: "AWPer", rating: 1.34 },
      { name: "ropz", flag: "🇪🇪", role: "Lurker", rating: 1.20 },
      { name: "flameZ", flag: "🇮🇱", role: "Entry", rating: 1.15 },
      { name: "mezii", flag: "🇬🇧", role: "Support", rating: 1.06 },
      { name: "apEX", flag: "🇫🇷", role: "IGL", rating: 0.99 }
    ],
    "G2 Esports": [
      { name: "m0NESY", flag: "🇷🇺", role: "AWPer", rating: 1.28 },
      { name: "malbsMd", flag: "🇬🇹", role: "Entry", rating: 1.16 },
      { name: "huNter-", flag: "🇧🇦", role: "Lurker", rating: 1.09 },
      { name: "HeavyGod", flag: "🇮🇱", role: "Support", rating: 1.08 },
      { name: "Snax", flag: "🇵🇱", role: "IGL", rating: 0.95 }
    ],
    "NAVI": [
      { name: "w0nderful", flag: "🇺🇦", role: "AWPer", rating: 1.14 },
      { name: "b1t", flag: "🇺🇦", role: "Support", rating: 1.14 },
      { name: "jL", flag: "🇱🇹", role: "Entry", rating: 1.13 },
      { name: "iM", flag: "🇷🇴", role: "Lurker", rating: 1.11 },
      { name: "Aleksib", flag: "🇫🇮", role: "IGL", rating: 0.97 }
    ],
    "FaZe Clan": [
      { name: "frozen", flag: "🇸🇰", role: "Lurker", rating: 1.17 },
      { name: "EliGE", flag: "🇺🇸", role: "Entry", rating: 1.16 },
      { name: "broky", flag: "🇱🇻", role: "AWPer", rating: 1.13 },
      { name: "rain", flag: "🇳🇴", role: "Support", rating: 1.05 },
      { name: "karrigan", flag: "🇩🇰", role: "IGL", rating: 0.92 }
    ],
    "MOUZ": [
      { name: "torzsi", flag: "🇭🇺", role: "AWPer", rating: 1.16 },
      { name: "Spinx", flag: "🇮🇱", role: "Lurker", rating: 1.15 },
      { name: "Jimpphat", flag: "🇫🇮", role: "Support", rating: 1.14 },
      { name: "xertioN", flag: "🇮🇱", role: "Entry", rating: 1.13 },
      { name: "Brollan", flag: "🇸🇪", role: "IGL", rating: 1.07 }
    ],
    "Falcons": [
      { name: "NiKo", flag: "🇧🇦", role: "Entry", rating: 1.22 },
      { name: "degster", flag: "🇷🇺", role: "AWPer", rating: 1.11 },
      { name: "TeSeS", flag: "🇩🇰", role: "Support", rating: 1.09 },
      { name: "Magisk", flag: "🇩🇰", role: "Lurker", rating: 1.07 },
      { name: "kyxsan", flag: "🇲🇰", role: "IGL", rating: 0.99 }
    ],
    "MongolZ": [
      { name: "Senzu", flag: "🇲🇳", role: "Entry", rating: 1.18 },
      { name: "910", flag: "🇲🇳", role: "AWPer", rating: 1.16 },
      { name: "mzinho", flag: "🇲🇳", role: "Lurker", rating: 1.11 },
      { name: "Techno", flag: "🇲🇳", role: "Support", rating: 1.08 },
      { name: "bLitz", flag: "🇲🇳", role: "IGL", rating: 1.05 }
    ],
    "Astralis": [
      { name: "device", flag: "🇩🇰", role: "AWPer", rating: 1.17 },
      { name: "stavn", flag: "🇩🇰", role: "Entry", rating: 1.12 },
      { name: "jabbi", flag: "🇩🇰", role: "Lurker", rating: 1.09 },
      { name: "Staehr", flag: "🇩🇰", role: "Support", rating: 1.06 },
      { name: "cadiaN", flag: "🇩🇰", role: "IGL", rating: 0.98 }
    ],
    "Team Liquid": [
      { name: "Twistzz", flag: "🇨🇦", role: "IGL", rating: 1.15 },
      { name: "NertZ", flag: "🇮🇱", role: "Entry", rating: 1.14 },
      { name: "NAF", flag: "🇨🇦", role: "Lurker", rating: 1.12 },
      { name: "ultimate", flag: "🇵🇱", role: "AWPer", rating: 1.10 },
      { name: "jks", flag: "🇦🇺", role: "Support", rating: 1.05 }
    ],
    "FURIA": [
      { name: "KSCERATO", flag: "🇧🇷", role: "Lurker", rating: 1.17 },
      { name: "yuurih", flag: "🇧🇷", role: "Support", rating: 1.12 },
      { name: "skullz", flag: "🇧🇷", role: "Entry", rating: 1.08 },
      { name: "chelo", flag: "🇧🇷", role: "Entry", rating: 1.04 },
      { name: "FalleN", flag: "🇧🇷", role: "IGL", rating: 1.02 }
    ],
    "Eternal Fire": [
      { name: "XANTARES", flag: "🇹🇷", role: "Entry", rating: 1.22 },
      { name: "Wicadia", flag: "🇹🇷", role: "Entry", rating: 1.14 },
      { name: "woxic", flag: "🇹🇷", role: "AWPer", rating: 1.12 },
      { name: "jottAAA", flag: "🇹🇷", role: "Support", rating: 1.07 },
      { name: "MAJ3R", flag: "🇹🇷", role: "IGL", rating: 0.98 }
    ],
    "3DMAX": [
      { name: "Maka", flag: "🇫🇷", role: "AWPer", rating: 1.13 },
      { name: "Lucky", flag: "🇫🇷", role: "Lurker", rating: 1.08 },
      { name: "Ex3rcice", flag: "🇫🇷", role: "Entry", rating: 1.07 },
      { name: "Djoko", flag: "🇫🇷", role: "Support", rating: 1.05 },
      { name: "Graviti", flag: "🇫🇷", role: "IGL", rating: 1.01 }
    ],
    "HEROIC": [
      { name: "tN1R", flag: "🇧🇾", role: "Entry", rating: 1.15 },
      { name: "SunPayus", flag: "🇪🇸", role: "AWPer", rating: 1.12 },
      { name: "xfl0ud", flag: "🇹🇷", role: "Lurker", rating: 1.08 },
      { name: "yxngstxr", flag: "🇸🇪", role: "Support", rating: 1.06 },
      { name: "LNZ", flag: "🇸🇪", role: "IGL", rating: 0.99 }
    ]
  },
  "2026": {
    "Team Vitality": [
      { name: "ZywOo", flag: "🇫🇷", role: "AWPer", rating: 1.34 },
      { name: "ropz", flag: "🇪🇪", role: "Lurker", rating: 1.20 },
      { name: "flameZ", flag: "🇮🇱", role: "Entry", rating: 1.14 },
      { name: "mezii", flag: "🇬🇧", role: "Support", rating: 1.09 },
      { name: "apEX", flag: "🇫🇷", role: "IGL", rating: 0.98 }
    ],
    "Team Spirit": [
      { name: "donk", flag: "🇷🇺", role: "Entry", rating: 1.35 },
      { name: "sh1ro", flag: "🇷🇺", role: "AWPer", rating: 1.24 },
      { name: "tN1R", flag: "🇧🇾", role: "Support", rating: 1.14 },
      { name: "zont1x", flag: "🇺🇦", role: "Lurker", rating: 1.09 },
      { name: "magixx", flag: "🇷🇺", role: "IGL", rating: 1.01 }
    ],
    "MOUZ": [
      { name: "torzsi", flag: "🇭🇺", role: "AWPer", rating: 1.16 },
      { name: "Spinx", flag: "🇮🇱", role: "Lurker", rating: 1.15 },
      { name: "xertioN", flag: "🇮🇱", role: "Entry", rating: 1.13 },
      { name: "PR", flag: "🇨🇿", role: "Support", rating: 1.08 },
      { name: "xelex", flag: "🇷🇴", role: "IGL", rating: 1.00 }
    ],
    "FURIA": [
      { name: "KSCERATO", flag: "🇧🇷", role: "Lurker", rating: 1.18 },
      { name: "molodoy", flag: "🇰🇿", role: "AWPer", rating: 1.16 },
      { name: "yuurih", flag: "🇧🇷", role: "Support", rating: 1.12 },
      { name: "YEKINDAR", flag: "🇱🇻", role: "Entry", rating: 1.11 },
      { name: "FalleN", flag: "🇧🇷", role: "IGL", rating: 1.02 }
    ],
    "NAVI": [
      { name: "b1t", flag: "🇺🇦", role: "Support", rating: 1.15 },
      { name: "w0nderful", flag: "🇺🇦", role: "AWPer", rating: 1.14 },
      { name: "iM", flag: "🇷🇴", role: "Entry", rating: 1.11 },
      { name: "makazze", flag: "🇽🇰", role: "Lurker", rating: 1.08 },
      { name: "Aleksib", flag: "🇫🇮", role: "IGL", rating: 0.97 }
    ],
    "Falcons": [
      { name: "m0NESY", flag: "🇷🇺", role: "AWPer", rating: 1.29 },
      { name: "NiKo", flag: "🇧🇦", role: "Entry", rating: 1.22 },
      { name: "kyousuke", flag: "🇷🇺", role: "Lurker", rating: 1.16 },
      { name: "TeSeS", flag: "🇩🇰", role: "Support", rating: 1.08 },
      { name: "karrigan", flag: "🇩🇰", role: "IGL", rating: 0.93 }
    ],
    "G2 Esports": [
      { name: "malbsMd", flag: "🇬🇹", role: "Entry", rating: 1.17 },
      { name: "HeavyGod", flag: "🇮🇱", role: "Support", rating: 1.10 },
      { name: "huNter-", flag: "🇧🇦", role: "Lurker", rating: 1.09 },
      { name: "SunPayus", flag: "🇪🇸", role: "AWPer", rating: 1.11 },
      { name: "Snax", flag: "🇵🇱", role: "IGL", rating: 0.96 }
    ],
    "FaZe Clan": [
      { name: "frozen", flag: "🇸🇰", role: "Lurker", rating: 1.17 },
      { name: "EliGE", flag: "🇺🇸", role: "Entry", rating: 1.16 },
      { name: "broky", flag: "🇱🇻", role: "AWPer", rating: 1.13 },
      { name: "rain", flag: "🇳🇴", role: "Support", rating: 1.05 },
      { name: "jL", flag: "🇱🇹", role: "IGL", rating: 1.08 }
    ]
  }
};

/**
 * Returns the authentic 5-player HLTV roster for a given team and year,
 * or null if that team has no era-specific historical roster mapped.
 */
export function getTeamRosterForYear(teamName: string, year: number): readonly EraRosterPlayer[] | null {
  const eraKey = getEraKey(year);
  return REAL_ROSTERS_BY_ERA[eraKey]?.[teamName] ?? EXTRA_ROSTERS_BY_ERA[eraKey]?.[teamName] ?? null;
}

/**
 * Returns the official HLTV Awards backbone category label:
 * - "Anchor of the Year" for <= 2025
 * - "Support of the Year" for >= 2026 (official HLTV change)
 */
export function getHltvBackboneAwardTitle(year: number): "Anchor of the Year" | "Support of the Year" {
  return year >= 2026 ? "Support of the Year" : "Anchor of the Year";
}
