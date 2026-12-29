import type { EraRosterPlayer } from "./rostersByEra";

type EraKey = "2014" | "2016" | "2018" | "2020" | "2022" | "2024" | "2025" | "2026";

/**
 * Helper to concisely declare a verified 5-player roster tuple while keeping strict TypeScript types.
 */
function r(
  players: ReadonlyArray<[name: string, flag: string, role: EraRosterPlayer["role"], rating: number]>
): readonly EraRosterPlayer[] {
  return players.map(([name, flag, role, rating]) => ({ name, flag, role, rating }));
}

export const EXTRA_ROSTERS_BY_ERA: Record<EraKey, Record<string, readonly EraRosterPlayer[]>> = {
  "2014": {
    "VeryGames": r([
      ["shox", "🇫🇷", "Lurker", 1.24], ["kennyS", "🇫🇷", "AWPer", 1.19], ["NBK-", "🇫🇷", "Support", 1.13],
      ["SmithZz", "🇫🇷", "Support", 1.05], ["Ex6TenZ", "🇧🇪", "IGL", 0.96]
    ]),
    "Titan": r([
      ["kennyS", "🇫🇷", "AWPer", 1.27], ["apEX", "🇫🇷", "Entry", 1.13], ["KQLY", "🇫🇷", "AWPer", 1.12],
      ["Maniac", "🇨🇭", "Support", 0.99], ["Ex6TenZ", "🇧🇪", "IGL", 0.95]
    ]),
    "LDLC": r([
      ["shox", "🇫🇷", "Lurker", 1.22], ["NBK-", "🇫🇷", "Support", 1.12], ["Happy", "🇫🇷", "IGL", 1.11],
      ["kioShiMa", "🇫🇷", "Entry", 1.09], ["SmithZz", "🇫🇷", "AWPer", 1.03]
    ]),
    "iBUYPOWER": r([
      ["Swag", "🇺🇸", "Lurker", 1.17], ["Skadoodle", "🇺🇸", "AWPer", 1.15], ["AZK", "🇨🇦", "Support", 1.08],
      ["DaZeD", "🇺🇸", "IGL", 1.06], ["steel", "🇨🇦", "Entry", 1.02]
    ]),
    "Dignitas": r([
      ["device", "🇩🇰", "AWPer", 1.19], ["dupreeh", "🇩🇰", "Entry", 1.12], ["Xyp9x", "🇩🇰", "Support", 1.07],
      ["cajunb", "🇩🇰", "Lurker", 1.06], ["FeTiSh", "🇩🇰", "IGL", 0.93]
    ]),
    "Epsilon Esports": r([
      ["shox", "🇫🇷", "Lurker", 1.21], ["kioShiMa", "🇫🇷", "Entry", 1.11], ["Sf", "🇫🇷", "Support", 1.03],
      ["GMX", "🇫🇷", "IGL", 0.96], ["fxy0", "🇫🇷", "AWPer", 1.08]
    ]),
    "MOUZ": r([
      ["chrisJ", "🇳🇱", "AWPer", 1.12], ["tabseN", "🇩🇪", "Entry", 1.05], ["LEGIJA", "🇷🇸", "Support", 0.97],
      ["tiziaN", "🇩🇪", "Lurker", 0.99], ["gob b", "🇩🇪", "IGL", 0.91]
    ]),
    "3DMAX": r([
      ["allu", "🇫🇮", "AWPer", 1.14], ["disturbed", "🇫🇮", "Entry", 1.03], ["xartE", "🇫🇮", "Support", 0.99],
      ["stonde", "🇫🇮", "Lurker", 1.01], ["KHRN", "🇫🇮", "IGL", 0.94]
    ]),
    "Complexity": r([
      ["Hiko", "🇺🇸", "Lurker", 1.14], ["n0thing", "🇺🇸", "Entry", 1.09], ["Swag", "🇺🇸", "Lurker", 1.11],
      ["semphis", "🇨🇦", "Support", 1.01], ["seang@res", "🇺🇸", "IGL", 0.93]
    ]),
    "ENCE": r([
      ["allu", "🇫🇮", "AWPer", 1.13], ["suNny", "🇫🇮", "Entry", 1.04], ["disturbed", "🇫🇮", "Support", 0.98],
      ["naSu", "🇫🇮", "Lurker", 0.97], ["ScurK", "🇫🇮", "IGL", 0.92]
    ]),
    "SK Gaming": r([
      ["delpan", "🇸🇪", "AWPer", 1.08], ["MODDII", "🇸🇪", "Lurker", 1.06], ["Maikelele", "🇸🇪", "Entry", 1.09],
      ["twist", "🇸🇪", "Support", 1.05], ["Xizt", "🇸🇪", "IGL", 0.98]
    ]),
    "HellRaisers": r([
      ["s1mple", "🇺🇦", "AWPer", 1.19], ["Dosia", "🇷🇺", "Lurker", 1.09], ["markeloff", "🇺🇦", "Support", 1.04],
      ["kUcheR", "🇺🇦", "Entry", 1.01], ["ANGE1", "🇺🇦", "IGL", 0.99]
    ]),
    "Flipsid3 Tactics": r([
      ["WorldEdit", "🇷🇺", "AWPer", 1.10], ["markeloff", "🇺🇦", "Lurker", 1.04], ["bondik", "🇺🇦", "Entry", 1.06],
      ["Shara", "🇺🇦", "Support", 0.96], ["B1ad3", "🇺🇦", "IGL", 0.90]
    ]),
    "Copenhagen Wolves": r([
      ["Nico", "🇩🇰", "AWPer", 1.09], ["cajunb", "🇩🇰", "Lurker", 1.06], ["aizy", "🇩🇰", "Entry", 1.08],
      ["gla1ve", "🇩🇰", "IGL", 0.97], ["Pimp", "🇩🇰", "Support", 1.04]
    ]),
    "Astana Dragons": r([
      ["Dosia", "🇷🇺", "Lurker", 1.12], ["AdreN", "🇰🇿", "Support", 1.08], ["markeloff", "🇺🇦", "AWPer", 1.06],
      ["kUcheR", "🇺🇦", "Entry", 1.02], ["ANGE1", "🇺🇦", "IGL", 1.00]
    ]),
    "Clan-Mystik": r([
      ["kennyS", "🇫🇷", "AWPer", 1.22], ["KQLY", "🇫🇷", "AWPer", 1.11], ["apEX", "🇫🇷", "Entry", 1.12],
      ["Sf", "🇫🇷", "Support", 1.01], ["HaRts", "🇫🇷", "IGL", 0.92]
    ]),
    "ALTERNATE": r([
      ["kzy", "🇩🇪", "IGL", 0.95], ["crisby", "🇩🇪", "Support", 0.99], ["rak", "🇩🇪", "Entry", 1.01],
      ["smn", "🇩🇪", "Lurker", 1.03], ["stavros", "🇩🇪", "AWPer", 1.00]
    ]),
    "ESC Gaming": r([
      ["MINISE", "🇵🇱", "AWPer", 1.06], ["mouz", "🇵🇱", "Entry", 1.04], ["innocent", "🇵🇱", "Lurker", 1.02],
      ["rallen", "🇵🇱", "Support", 1.03], ["SZPERO", "🇵🇱", "IGL", 0.97]
    ]),
    "LGB eSports": r([
      ["olofmeister", "🇸🇪", "Entry", 1.18], ["KRIMZ", "🇸🇪", "Support", 1.12], ["dennis", "🇸🇪", "Lurker", 1.10],
      ["cype", "🇸🇪", "AWPer", 1.01], ["twist", "🇸🇪", "IGL", 1.04]
    ]),
    "Reason Gaming": r([
      ["karrigan", "🇩🇰", "IGL", 0.98], ["MSL", "🇩🇰", "Support", 0.97], ["EXR", "🇩🇰", "Entry", 1.03],
      ["LOMME", "🇩🇰", "Lurker", 1.02], ["smF", "🇩🇰", "AWPer", 1.01]
    ]),
    "Vox Eminor": r([
      ["AZR", "🇦🇺", "Entry", 1.07], ["jks", "🇦🇺", "Lurker", 1.09], ["SPUNJ", "🇦🇺", "IGL", 0.94],
      ["Havoc", "🇦🇺", "Support", 1.01], ["topguN", "🇦🇺", "AWPer", 0.99]
    ]),
    "Curse": r([
      ["anger", "🇺🇸", "Entry", 1.05], ["Skadoodle", "🇺🇸", "AWPer", 1.10], ["AZK", "🇨🇦", "Support", 1.04],
      ["adreN", "🇺🇸", "IGL", 0.96], ["fl0m", "🇺🇸", "Lurker", 1.00]
    ]),
    "myXMG": r([
      ["MSL", "🇩🇰", "IGL", 0.96], ["tenzki", "🇩🇰", "Entry", 1.03], ["acilioN", "🇩🇰", "Support", 1.00],
      ["friis", "🇩🇰", "AWPer", 1.02], ["HUNDEN", "🇩🇰", "Lurker", 0.89]
    ]),
    "n!faculty": r([
      ["karrigan", "🇩🇰", "IGL", 0.99], ["cajunb", "🇩🇰", "Lurker", 1.07], ["Pimp", "🇩🇰", "Support", 1.05],
      ["gla1ve", "🇩🇰", "Entry", 1.01], ["smF", "🇩🇰", "AWPer", 0.98]
    ]),
    "Planetkey Dynamics": r([
      ["nex", "🇩🇪", "Entry", 1.07], ["denis", "🇩🇪", "Support", 1.00], ["Spiidi", "🇩🇪", "Lurker", 1.02],
      ["troubley", "🇩🇪", "AWPer", 1.04], ["strux1", "🇩🇪", "IGL", 0.95]
    ]),
    "PENTA Sports": r([
      ["nex", "🇩🇪", "Entry", 1.09], ["denis", "🇩🇪", "Support", 1.01], ["Spiidi", "🇩🇪", "Lurker", 1.03],
      ["kRYSTAL", "🇩🇪", "AWPer", 1.00], ["r0bs3n", "🇩🇪", "IGL", 0.94]
    ]),
    "London Conspiracy": r([
      ["rain", "🇳🇴", "Entry", 1.09], ["RUBINO", "🇳🇴", "Support", 1.05], ["jkaem", "🇳🇴", "Entry", 1.04],
      ["Polly", "🇳🇴", "AWPer", 1.01], ["Skurk", "🇳🇴", "IGL", 0.93]
    ]),
    "Hexagone Esport": r([
      ["hx_nova", "🇫🇷", "Support", 1.00], ["hx_sol", "🇫🇷", "Entry", 1.01], ["hx_krix", "🇧🇪", "AWPer", 1.02],
      ["hx_milo", "🇫🇷", "Lurker", 1.00], ["hx_reyn", "🇫🇷", "IGL", 0.97]
    ]),
    "Nordic Pulse": r([
      ["np_axel", "🇸🇪", "Entry", 1.02], ["np_soren", "🇸🇪", "AWPer", 1.03], ["np_viggo", "🇸🇪", "Support", 0.98],
      ["np_emil", "🇸🇪", "Lurker", 1.00], ["np_lars", "🇸🇪", "IGL", 0.96]
    ]),
    "Warsaw Five": r([
      ["MICHU", "🇵🇱", "Entry", 1.06], ["Loord", "🇵🇱", "IGL", 0.96], ["kuben", "🇵🇱", "Support", 0.95],
      ["Furlan", "🇵🇱", "Lurker", 1.01], ["peet", "🇵🇱", "AWPer", 1.00]
    ]),
    "Baguette Force": r([
      ["bf_nino", "🇫🇷", "Support", 1.00], ["bf_enzo", "🇧🇪", "Entry", 1.02], ["bf_sacha", "🇫🇷", "Lurker", 1.00],
      ["bf_theo", "🇫🇷", "AWPer", 1.01], ["bf_leo", "🇫🇷", "IGL", 0.96]
    ])
  },
  "2016": {
    "EnVyUs": r([
      ["kennyS", "🇫🇷", "AWPer", 1.24], ["apEX", "🇫🇷", "Entry", 1.14], ["NBK-", "🇫🇷", "Support", 1.10],
      ["kioShiMa", "🇫🇷", "Entry", 1.07], ["Happy", "🇫🇷", "IGL", 1.08]
    ]),
    "Luminosity": r([
      ["coldzera", "🇧🇷", "Lurker", 1.27], ["FalleN", "🇧🇷", "AWPer", 1.20], ["fer", "🇧🇷", "Entry", 1.14],
      ["fnx", "🇧🇷", "Support", 1.09], ["TACO", "🇧🇷", "IGL", 0.98]
    ]),
    "Titan": r([
      ["shox", "🇫🇷", "Lurker", 1.19], ["ScreaM", "🇧🇪", "Entry", 1.17], ["RpK", "🇫🇷", "Support", 1.05],
      ["SmithZz", "🇫🇷", "AWPer", 1.00], ["Ex6TenZ", "🇧🇪", "IGL", 0.93]
    ]),
    "LDLC": r([
      ["to1nou", "🇧🇪", "AWPer", 1.08], ["ALEX", "🇬🇧", "IGL", 0.99], ["mistou", "🇫🇷", "Support", 0.97],
      ["xms", "🇫🇷", "Entry", 1.03], ["DEVIL", "🇫🇷", "Lurker", 1.01]
    ]),
    "G2 Esports": r([
      ["shox", "🇫🇷", "IGL", 1.20], ["ScreaM", "🇧🇪", "Entry", 1.18], ["RpK", "🇫🇷", "Support", 1.04],
      ["bodyy", "🇫🇷", "Lurker", 1.02], ["SmithZz", "🇫🇷", "AWPer", 0.97]
    ]),
    "Ninjas in Pyjamas": r([
      ["f0rest", "🇸🇪", "AWPer", 1.17], ["GeT_RiGhT", "🇸🇪", "Lurker", 1.15], ["friberg", "🇸🇪", "Entry", 1.00],
      ["pyth", "🇸🇪", "Support", 1.06], ["Xizt", "🇸🇪", "IGL", 0.99]
    ]),
    "Cloud9": r([
      ["Stewie2K", "🇺🇸", "Entry", 1.14], ["autimatic", "🇺🇸", "Lurker", 1.13], ["shroud", "🇨🇦", "Support", 1.07],
      ["Skadoodle", "🇺🇸", "AWPer", 1.08], ["n0thing", "🇺🇸", "IGL", 1.02]
    ]),
    "FaZe Clan": r([
      ["rain", "🇳🇴", "Entry", 1.14], ["aizy", "🇩🇰", "Lurker", 1.11], ["jkaem", "🇳🇴", "Entry", 1.06],
      ["allu", "🇫🇮", "AWPer", 1.10], ["karrigan", "🇩🇰", "IGL", 0.96]
    ]),
    "MOUZ": r([
      ["NiKo", "🇧🇦", "Entry", 1.25], ["chrisJ", "🇳🇱", "AWPer", 1.08], ["Spiidi", "🇩🇪", "Support", 1.01],
      ["denis", "🇩🇪", "Lurker", 0.97], ["loWel", "🇪🇸", "IGL", 1.00]
    ]),
    "Gambit": r([
      ["AdreN", "🇰🇿", "Lurker", 1.11], ["HObbit", "🇰🇿", "Entry", 1.10], ["mou", "🇰🇿", "AWPer", 1.07],
      ["Dosia", "🇷🇺", "Support", 1.02], ["Zeus", "🇺🇦", "IGL", 0.95]
    ]),
    "Dignitas": r([
      ["k0nfig", "🇩🇰", "Entry", 1.15], ["Magisk", "🇩🇰", "Lurker", 1.14], ["cajunb", "🇩🇰", "AWPer", 1.08],
      ["RUBINO", "🇳🇴", "Support", 1.03], ["MSL", "🇩🇰", "IGL", 0.94]
    ]),
    "HellRaisers": r([
      ["oskar", "🇨🇿", "AWPer", 1.16], ["STYKO", "🇸🇰", "Support", 1.05], ["Zero", "🇸🇰", "Entry", 1.04],
      ["bondik", "🇺🇦", "Lurker", 1.06], ["ANGE1", "🇺🇦", "IGL", 0.98]
    ]),
    "Flipsid3 Tactics": r([
      ["WorldEdit", "🇷🇺", "AWPer", 1.09], ["markeloff", "🇺🇦", "Lurker", 1.02], ["electronic", "🇷🇺", "Entry", 1.08],
      ["wayLander", "🇫🇮", "Support", 1.01], ["B1ad3", "🇺🇦", "IGL", 0.89]
    ]),
    "iBUYPOWER": r([
      ["Swag", "🇺🇸", "Lurker", 1.16], ["AZK", "🇨🇦", "Support", 1.07], ["DaZeD", "🇺🇸", "IGL", 1.05],
      ["steel", "🇨🇦", "Entry", 1.01], ["Skadoodle", "🇺🇸", "AWPer", 1.14]
    ]),
    "Epsilon Esports": r([
      ["draken", "🇸🇪", "AWPer", 1.12], ["REZ", "🇸🇪", "Entry", 1.11], ["disco doplan", "🇸🇪", "Lurker", 1.06],
      ["freddieb", "🇸🇪", "Support", 1.02], ["BARBARR", "🇸🇪", "IGL", 0.96]
    ]),
    "Copenhagen Wolves": r([
      ["gla1ve", "🇩🇰", "IGL", 1.02], ["Snappi", "🇩🇰", "Support", 0.99], ["valde", "🇩🇰", "Lurker", 1.07],
      ["percy", "🇩🇰", "Entry", 1.01], ["HUNDEN", "🇩🇰", "AWPer", 0.88]
    ]),
    "ALTERNATE": r([
      ["crisby", "🇩🇪", "IGL", 0.97], ["kzy", "🇩🇪", "Support", 0.99], ["tiziaN", "🇩🇪", "Lurker", 1.03],
      ["keeV", "🇩🇪", "AWPer", 1.08], ["syrsoN", "🇩🇪", "Entry", 1.05]
    ]),
    "LGB eSports": r([
      ["jkaem", "🇳🇴", "Entry", 1.09], ["RUBINO", "🇳🇴", "Support", 1.04], ["rain", "🇳🇴", "Lurker", 1.12],
      ["Polly", "🇳🇴", "AWPer", 1.01], ["mystic", "🇳🇴", "IGL", 0.96]
    ]),
    "Reason Gaming": r([
      ["LOMME", "🇩🇰", "Lurker", 1.02], ["EXR", "🇩🇰", "Entry", 1.01], ["acilioN", "🇩🇰", "IGL", 0.98],
      ["Friis", "🇩🇰", "AWPer", 1.03], ["smF", "🇩🇰", "Support", 0.99]
    ]),
    "Vox Eminor": r([
      ["jks", "🇦🇺", "Lurker", 1.11], ["AZR", "🇦🇺", "Entry", 1.07], ["Yam", "🇦🇺", "AWPer", 1.04],
      ["Havoc", "🇦🇺", "Support", 1.00], ["SPUNJ", "🇦🇺", "IGL", 0.93]
    ]),
    "Curse": r([
      ["anger", "🇺🇸", "Entry", 1.04], ["fl0m", "🇺🇸", "AWPer", 1.05], ["adreN", "🇺🇸", "IGL", 0.97],
      ["ShahZaM", "🇺🇸", "Lurker", 1.04], ["stanislaw", "🇨🇦", "Support", 1.02]
    ]),
    "Planetkey Dynamics": r([
      ["nex", "🇩🇪", "Entry", 1.07], ["kRYSTAL", "🇩🇪", "AWPer", 1.00], ["tabseN", "🇩🇪", "Lurker", 1.06],
      ["gob b", "🇩🇪", "IGL", 0.92], ["tiziaN", "🇩🇪", "Support", 1.01]
    ]),
    "PENTA Sports": r([
      ["tabseN", "🇩🇪", "Entry", 1.08], ["kRYSTAL", "🇩🇪", "AWPer", 1.01], ["tahsiN", "🇩🇪", "Support", 1.00],
      ["mikeS", "🇳🇱", "Lurker", 1.02], ["suNny", "🇫🇮", "IGL", 1.05]
    ]),
    "London Conspiracy": r([
      ["zeves", "🇳🇴", "IGL", 0.93], ["Cromen", "🇳🇴", "Entry", 1.05], ["Skurk", "🇳🇴", "Support", 0.94],
      ["kalle", "🇳🇴", "AWPer", 1.02], ["prb", "🇳🇴", "Lurker", 1.00]
    ]),
    "Team Kinguin": r([
      ["MICHU", "🇵🇱", "Entry", 1.10], ["SZPERO", "🇵🇱", "AWPer", 1.05], ["rallen", "🇵🇱", "Support", 1.04],
      ["mouz", "🇵🇱", "Lurker", 1.03], ["Furlan", "🇵🇱", "IGL", 1.01]
    ]),
    "Renegades": r([
      ["jks", "🇦🇺", "Lurker", 1.12], ["AZR", "🇦🇺", "Entry", 1.08], ["USTILO", "🇦🇺", "Support", 1.02],
      ["Yam", "🇦🇺", "AWPer", 1.03], ["rickeh", "🇦🇺", "IGL", 1.05]
    ]),
    "TyLoo": r([
      ["Mo", "🇨🇳", "AWPer", 1.11], ["fancy1", "🇨🇳", "Entry", 1.08], ["DD", "🇨🇳", "Lurker", 1.07],
      ["somebody", "🇨🇳", "Support", 1.06], ["Attacker", "🇨🇳", "IGL", 1.02]
    ]),
    "Team Spirit": r([
      ["DavCost", "🇷🇺", "AWPer", 1.09], ["S0tF1k", "🇷🇺", "IGL", 0.98], ["Dima", "🇷🇺", "Entry", 1.03],
      ["kibaken", "🇷🇺", "Support", 1.00], ["COLDYY1", "🇷🇺", "Lurker", 1.06]
    ]),
    "HEROIC": r([
      ["valde", "🇩🇰", "Lurker", 1.12], ["Snappi", "🇩🇰", "IGL", 0.98], ["MODDII", "🇸🇪", "Support", 1.03],
      ["gla1ve", "🇩🇰", "Entry", 1.04], ["friis", "🇩🇰", "AWPer", 1.01]
    ]),
    "3DMAX": r([
      ["allu", "🇫🇮", "AWPer", 1.13], ["suNny", "🇫🇮", "Entry", 1.08], ["stonde", "🇫🇮", "Lurker", 1.01],
      ["xartE", "🇫🇮", "Support", 0.98], ["KHRN", "🇫🇮", "IGL", 0.94]
    ]),
    "MongolZ": r([
      ["Machinegun", "🇲🇳", "Entry", 1.09], ["Zilkenberg", "🇲🇳", "Lurker", 1.04], ["Tsogoo", "🇲🇳", "Support", 1.01],
      ["ncl", "🇲🇳", "AWPer", 1.02], ["otgoo", "🇲🇳", "IGL", 0.95]
    ]),
    "Complexity": r([
      ["dephh", "🇬🇧", "Entry", 1.04], ["androidx23", "🇨🇦", "Lurker", 1.02], ["Slemmy", "🇺🇸", "IGL", 0.93],
      ["sancz", "🇺🇸", "Support", 1.01], ["surreal", "🇬🇧", "AWPer", 1.00]
    ]),
    "ENCE": r([
      ["allu", "🇫🇮", "AWPer", 1.14], ["suNny", "🇫🇮", "Entry", 1.09], ["juho", "🇫🇮", "Lurker", 1.03],
      ["xartE", "🇫🇮", "Support", 0.98], ["naSu", "🇫🇮", "IGL", 0.94]
    ]),
    "Hexagone Esport": r([
      ["hx_krix", "🇫🇷", "AWPer", 1.02], ["hx_nova", "🇫🇷", "Entry", 1.01], ["hx_milo", "🇫🇷", "Lurker", 1.00],
      ["hx_reyn", "🇫🇷", "Support", 0.99], ["hx_sol", "🇫🇷", "IGL", 0.96]
    ]),
    "Nordic Pulse": r([
      ["np_soren", "🇸🇪", "AWPer", 1.03], ["np_axel", "🇸🇪", "Entry", 1.01], ["np_emil", "🇸🇪", "Lurker", 1.01],
      ["np_viggo", "🇸🇪", "Support", 0.99], ["np_lars", "🇸🇪", "IGL", 0.95]
    ]),
    "Warsaw Five": r([
      ["wf_piotr", "🇵🇱", "Entry", 1.01], ["wf_kamil", "🇵🇱", "Support", 1.00], ["wf_marek", "🇵🇱", "AWPer", 1.02],
      ["wf_adam", "🇵🇱", "Lurker", 1.00], ["wf_luk", "🇵🇱", "IGL", 0.96]
    ]),
    "Baguette Force": r([
      ["bf_theo", "🇧🇪", "AWPer", 1.02], ["bf_leo", "🇫🇷", "IGL", 0.97], ["bf_enzo", "🇫🇷", "Entry", 1.01],
      ["bf_nino", "🇫🇷", "Support", 0.98], ["bf_sacha", "🇫🇷", "Lurker", 1.00]
    ])
  },
  "2018": {
    "MIBR": r([
      ["coldzera", "🇧🇷", "Lurker", 1.19], ["FalleN", "🇧🇷", "AWPer", 1.12], ["fer", "🇧🇷", "Entry", 1.11],
      ["Stewie2K", "🇺🇸", "Support", 1.07], ["tarik", "🇺🇸", "IGL", 1.06]
    ]),
    "MOUZ": r([
      ["ropz", "🇪🇪", "Lurker", 1.16], ["oskar", "🇨🇿", "AWPer", 1.15], ["suNny", "🇫🇮", "Entry", 1.14],
      ["STYKO", "🇸🇰", "Support", 1.01], ["chrisJ", "🇳🇱", "IGL", 1.03]
    ]),
    "FNATIC": r([
      ["KRIMZ", "🇸🇪", "Support", 1.17], ["JW", "🇸🇪", "AWPer", 1.10], ["flusha", "🇸🇪", "Lurker", 1.09],
      ["Brollan", "🇸🇪", "Entry", 1.08], ["Xizt", "🇸🇪", "IGL", 0.96]
    ]),
    "G2 Esports": r([
      ["kennyS", "🇫🇷", "AWPer", 1.17], ["shox", "🇫🇷", "IGL", 1.11], ["bodyy", "🇫🇷", "Support", 1.01],
      ["Lucky", "🇫🇷", "Lurker", 1.03], ["JaCkz", "🇫🇷", "Entry", 1.05]
    ]),
    "Ninjas in Pyjamas": r([
      ["f0rest", "🇸🇪", "AWPer", 1.14], ["REZ", "🇸🇪", "Entry", 1.12], ["Lekr0", "🇸🇪", "IGL", 1.06],
      ["GeT_RiGhT", "🇸🇪", "Lurker", 1.02], ["dennis", "🇸🇪", "Support", 1.03]
    ]),
    "BIG": r([
      ["tabseN", "🇩🇪", "Entry", 1.15], ["smooya", "🇬🇧", "AWPer", 1.12], ["nex", "🇩🇪", "Lurker", 1.07],
      ["tiziaN", "🇩🇪", "Support", 1.01], ["gob b", "🇩🇪", "IGL", 0.92]
    ]),
    "North": r([
      ["valde", "🇩🇰", "Lurker", 1.15], ["Kjaerbye", "🇩🇰", "Entry", 1.09], ["aizy", "🇩🇰", "Support", 1.07],
      ["cadiaN", "🇩🇰", "AWPer", 1.05], ["MSL", "🇩🇰", "IGL", 0.97]
    ]),
    "HellRaisers": r([
      ["woxic", "🇹🇷", "AWPer", 1.16], ["ISSAA", "🇯🇴", "Entry", 1.13], ["HObbit", "🇰🇿", "Lurker", 1.07],
      ["DeadFox", "🇭🇺", "Support", 0.99], ["ANGE1", "🇺🇦", "IGL", 0.97]
    ]),
    "Complexity": r([
      ["dephh", "🇬🇧", "Entry", 1.05], ["ShahZaM", "🇺🇸", "AWPer", 1.08], ["yay", "🇺🇸", "Lurker", 1.07],
      ["ANDROID", "🇨🇦", "Support", 1.03], ["stanislaw", "🇨🇦", "IGL", 1.04]
    ]),
    "EnVyUs": r([
      ["ScreaM", "🇧🇪", "Entry", 1.12], ["RpK", "🇫🇷", "Support", 1.04], ["kioShiMa", "🇫🇷", "Lurker", 1.03],
      ["hAdji", "🇫🇷", "AWPer", 1.02], ["Happy", "🇫🇷", "IGL", 0.99]
    ]),
    "Team Vitality": r([
      ["ZywOo", "🇫🇷", "AWPer", 1.29], ["NBK-", "🇫🇷", "IGL", 1.04], ["apEX", "🇫🇷", "Entry", 1.03],
      ["RpK", "🇫🇷", "Support", 1.02], ["Happy", "🇫🇷", "Lurker", 0.98]
    ]),
    "Team Spirit": r([
      ["Somedieyoung", "🇺🇦", "Entry", 1.11], ["COLDYY1", "🇷🇺", "Lurker", 1.08], ["DavCost", "🇷🇺", "AWPer", 1.06],
      ["Dima", "🇷🇺", "Support", 1.00], ["S0tF1k", "🇷🇺", "IGL", 0.95]
    ]),
    "Virtus.pro": r([
      ["MICHU", "🇵🇱", "Entry", 1.08], ["pashaBiceps", "🇵🇱", "AWPer", 1.05], ["snatchie", "🇵🇱", "Lurker", 1.06],
      ["byali", "🇵🇱", "Support", 1.02], ["NEO", "🇵🇱", "IGL", 0.95]
    ]),
    "ENCE": r([
      ["allu", "🇫🇮", "AWPer", 1.16], ["sergej", "🇫🇮", "Entry", 1.15], ["Aerial", "🇫🇮", "Entry", 1.07],
      ["xseveN", "🇫🇮", "Support", 1.03], ["Aleksib", "🇫🇮", "IGL", 1.00]
    ]),
    "FURIA": r([
      ["KSCERATO", "🇧🇷", "Lurker", 1.16], ["yuurih", "🇧🇷", "Entry", 1.15], ["arT", "🇧🇷", "IGL", 1.05],
      ["VINI", "🇧🇷", "Support", 1.03], ["ableJ", "🇧🇷", "AWPer", 1.02]
    ]),
    "HEROIC": r([
      ["es3tag", "🇩🇰", "Lurker", 1.09], ["mertz", "🇩🇰", "AWPer", 1.08], ["friberg", "🇸🇪", "Entry", 1.02],
      ["acilioN", "🇩🇰", "IGL", 0.98], ["MODDII", "🇸🇪", "Support", 1.01]
    ]),
    "Gambit": r([
      ["HObbit", "🇰🇿", "Entry", 1.10], ["AdreN", "🇰🇿", "Lurker", 1.08], ["mou", "🇰🇿", "AWPer", 1.06],
      ["mir", "🇷🇺", "Support", 1.07], ["Dosia", "🇷🇺", "IGL", 0.98]
    ]),
    "Renegades": r([
      ["jks", "🇦🇺", "Lurker", 1.15], ["jkaem", "🇳🇴", "Entry", 1.11], ["AZR", "🇦🇺", "IGL", 1.03],
      ["Gratisfaction", "🇳🇿", "AWPer", 1.07], ["Liazz", "🇦🇺", "Support", 1.02]
    ]),
    "TyLoo": r([
      ["BnTeT", "🇮🇩", "IGL", 1.13], ["somebody", "🇨🇳", "Lurker", 1.08], ["xccurate", "🇮🇩", "AWPer", 1.09],
      ["DD", "🇨🇳", "Support", 1.04], ["Mo", "🇨🇳", "Entry", 1.06]
    ]),
    "paiN Gaming": r([
      ["biguzera", "🇧🇷", "Entry", 1.06], ["PKL", "🇧🇷", "IGL", 0.99], ["NEKIZ", "🇧🇷", "Lurker", 1.03],
      ["tatazin", "🇧🇷", "Support", 1.01], ["saffee", "🇧🇷", "AWPer", 1.07]
    ]),
    "Imperial": r([
      ["SHOOWTiME", "🇧🇷", "Support", 1.02], ["zqkS", "🇧🇷", "AWPer", 1.04], ["kNgV-", "🇧🇷", "Entry", 1.09],
      ["fnx", "🇧🇷", "Lurker", 1.05], ["caike", "🇧🇷", "IGL", 0.97]
    ]),
    "3DMAX": r([
      ["Maka", "🇫🇷", "AWPer", 1.08], ["Lucky", "🇫🇷", "Lurker", 1.06], ["JiNKZ", "🇫🇷", "Entry", 1.02],
      ["Davidp", "🇧🇪", "IGL", 0.99], ["LOGAN", "🇫🇷", "Support", 1.00]
    ]),
    "MongolZ": r([
      ["Machinegun", "🇲🇳", "Entry", 1.07], ["bLitz", "🇲🇳", "IGL", 1.02], ["dobu", "🇲🇳", "Lurker", 1.03],
      ["kabal", "🇲🇳", "Support", 1.00], ["ncl", "🇲🇳", "AWPer", 1.01]
    ]),
    "Epsilon Esports": r([
      ["Surreal", "🇬🇧", "AWPer", 1.04], ["smooya", "🇬🇧", "AWPer", 1.11], ["Cosmeen", "🇷🇴", "Entry", 1.02],
      ["k1to", "🇩🇪", "Lurker", 1.05], ["CRUC1AL", "🇳🇱", "Support", 1.04]
    ]),
    "Flipsid3 Tactics": r([
      ["WorldEdit", "🇷🇺", "AWPer", 1.07], ["markeloff", "🇺🇦", "Lurker", 1.01], ["wayLander", "🇫🇮", "Entry", 1.02],
      ["seized", "🇷🇺", "Support", 0.99], ["B1ad3", "🇺🇦", "IGL", 0.89]
    ]),
    "ALTERNATE": r([
      ["syrsoN", "🇩🇪", "AWPer", 1.10], ["k1to", "🇩🇪", "Entry", 1.07], ["tiziaN", "🇩🇪", "Support", 1.02],
      ["stfN", "🇩🇪", "Lurker", 1.04], ["slaxz-", "🇩🇪", "IGL", 0.98]
    ]),
    "PENTA Sports": r([
      ["suNny", "🇫🇮", "Entry", 1.12], ["HS", "🇪🇪", "Lurker", 1.06], ["innocent", "🇵🇱", "Support", 1.03],
      ["zehN", "🇫🇮", "Entry", 1.04], ["kRYSTAL", "🇩🇪", "IGL", 0.97]
    ]),
    "Team Kinguin": r([
      ["TaZ", "🇵🇱", "IGL", 0.98], ["rallen", "🇵🇱", "Entry", 1.07], ["MINISE", "🇵🇱", "AWPer", 1.05],
      ["mouz", "🇵🇱", "Lurker", 1.03], ["reatz", "🇵🇱", "Support", 1.02]
    ]),
    "Hexagone Esport": r([
      ["hx_milo", "🇫🇷", "Lurker", 1.02], ["hx_nova", "🇫🇷", "Entry", 1.01], ["hx_krix", "🇧🇪", "AWPer", 1.02],
      ["hx_reyn", "🇫🇷", "Support", 0.99], ["hx_sol", "🇧🇪", "IGL", 0.95]
    ]),
    "Nordic Pulse": r([
      ["np_soren", "🇸🇪", "AWPer", 1.03], ["np_lars", "🇸🇪", "IGL", 0.97], ["np_emil", "🇸🇪", "Lurker", 1.02],
      ["np_axel", "🇸🇪", "Entry", 1.01], ["np_viggo", "🇸🇪", "Support", 0.99]
    ]),
    "Warsaw Five": r([
      ["wf_luk", "🇵🇱", "IGL", 0.97], ["wf_kamil", "🇵🇱", "Support", 0.99], ["wf_marek", "🇵🇱", "AWPer", 1.02],
      ["wf_piotr", "🇵🇱", "Entry", 1.01], ["wf_adam", "🇵🇱", "Lurker", 1.00]
    ]),
    "Baguette Force": r([
      ["bf_sacha", "🇫🇷", "Lurker", 1.01], ["bf_enzo", "🇫🇷", "Entry", 1.01], ["bf_leo", "🇫🇷", "IGL", 0.96],
      ["bf_theo", "🇫🇷", "AWPer", 1.02], ["bf_nino", "🇫🇷", "Support", 0.99]
    ])
  },
  "2020": {
    "FaZe Clan": r([
      ["NiKo", "🇧🇦", "IGL", 1.22], ["coldzera", "🇧🇷", "Lurker", 1.13], ["broky", "🇱🇻", "AWPer", 1.12],
      ["rain", "🇳🇴", "Entry", 1.07], ["Kjaerbye", "🇩🇰", "Support", 1.01]
    ]),
    "MOUZ": r([
      ["ropz", "🇪🇪", "Lurker", 1.18], ["woxic", "🇹🇷", "AWPer", 1.14], ["frozen", "🇸🇰", "Entry", 1.13],
      ["chrisJ", "🇳🇱", "Support", 1.01], ["karrigan", "🇩🇰", "IGL", 0.93]
    ]),
    "ENCE": r([
      ["allu", "🇫🇮", "AWPer", 1.13], ["sergej", "🇫🇮", "Entry", 1.11], ["suNny", "🇫🇮", "Lurker", 1.06],
      ["Jamppi", "🇫🇮", "Support", 1.07], ["doto", "🇫🇮", "IGL", 0.96]
    ]),
    "BIG": r([
      ["syrsoN", "🇩🇪", "AWPer", 1.18], ["tabseN", "🇩🇪", "IGL", 1.13], ["XANTARES", "🇹🇷", "Entry", 1.17],
      ["k1to", "🇩🇪", "Entry", 1.06], ["tiziaN", "🇩🇪", "Support", 1.02]
    ]),
    "HEROIC": r([
      ["stavn", "🇩🇰", "Entry", 1.15], ["cadiaN", "🇩🇰", "IGL", 1.09], ["TeSeS", "🇩🇰", "Support", 1.08],
      ["niko", "🇩🇰", "Lurker", 1.06], ["b0RUP", "🇩🇰", "Entry", 1.02]
    ]),
    "FNATIC": r([
      ["KRIMZ", "🇸🇪", "Support", 1.14], ["Brollan", "🇸🇪", "Entry", 1.15], ["JW", "🇸🇪", "AWPer", 1.05],
      ["flusha", "🇸🇪", "Lurker", 1.04], ["Golden", "🇸🇪", "IGL", 0.94]
    ]),
    "Virtus.pro": r([
      ["Jame", "🇷🇺", "AWPer", 1.18], ["YEKINDAR", "🇱🇻", "Entry", 1.16], ["qikert", "🇰🇿", "Lurker", 1.09],
      ["buster", "🇰🇿", "Support", 1.06], ["SANJI", "🇺🇿", "IGL", 0.97]
    ]),
    "Complexity": r([
      ["blameF", "🇩🇰", "IGL", 1.20], ["k0nfig", "🇩🇰", "Entry", 1.14], ["poizon", "🇧🇬", "AWPer", 1.12],
      ["jks", "🇦🇺", "Lurker", 1.10], ["RUSH", "🇺🇸", "Support", 1.01]
    ]),
    "Ninjas in Pyjamas": r([
      ["REZ", "🇸🇪", "Entry", 1.11], ["nawwk", "🇸🇪", "AWPer", 1.09], ["Plopski", "🇸🇪", "Lurker", 1.08],
      ["twist", "🇸🇪", "Support", 1.03], ["hampus", "🇸🇪", "IGL", 1.01]
    ]),
    "Team Spirit": r([
      ["mir", "🇷🇺", "Entry", 1.19], ["iDISBALANCE", "🇷🇺", "AWPer", 1.11], ["sdy", "🇺🇦", "Support", 1.07],
      ["magixx", "🇷🇺", "Lurker", 1.05], ["chopper", "🇷🇺", "IGL", 0.98]
    ]),
    "Gambit": r([
      ["sh1ro", "🇷🇺", "AWPer", 1.21], ["Ax1Le", "🇷🇺", "Entry", 1.17], ["HObbit", "🇰🇿", "Lurker", 1.12],
      ["interz", "🇷🇺", "Support", 1.00], ["nafany", "🇷🇺", "IGL", 1.02]
    ]),
    "Cloud9": r([
      ["floppy", "🇺🇸", "Entry", 1.10], ["Sonic", "🇿🇦", "AWPer", 1.08], ["oSee", "🇺🇸", "AWPer", 1.09],
      ["motm", "🇺🇸", "Support", 1.02], ["JT", "🇿🇦", "IGL", 0.96]
    ]),
    "MIBR": r([
      ["kNgV-", "🇧🇷", "AWPer", 1.11], ["trk", "🇧🇷", "Lurker", 1.06], ["leo_drk", "🇧🇷", "Entry", 1.04],
      ["vsm", "🇧🇷", "Support", 1.08], ["LUCAS1", "🇧🇷", "IGL", 0.99]
    ]),
    "paiN Gaming": r([
      ["biguzera", "🇧🇷", "IGL", 1.08], ["saffee", "🇧🇷", "AWPer", 1.12], ["hardzao", "🇧🇷", "Entry", 1.05],
      ["NEKIZ", "🇧🇷", "Lurker", 1.03], ["PKL", "🇧🇷", "Support", 0.99]
    ]),
    "Imperial": r([
      ["fnx", "🇧🇷", "Lurker", 1.05], ["SHOOWTiME", "🇧🇷", "Support", 1.01], ["zqkS", "🇧🇷", "AWPer", 1.04],
      ["delboNi", "🇧🇷", "Entry", 1.03], ["piria", "🇧🇷", "IGL", 0.97]
    ]),
    "GamerLegion": r([
      ["iM", "🇷🇴", "Entry", 1.09], ["acoR", "🇩🇰", "AWPer", 1.08], ["Eraa", "🇸🇪", "Lurker", 1.03],
      ["RuStY", "🇸🇪", "Support", 1.02], ["Zero", "🇸🇰", "IGL", 0.98]
    ]),
    "SAW": r([
      ["MUTiRiS", "🇵🇹", "IGL", 1.07], ["rmn", "🇵🇹", "Entry", 1.06], ["stadodo", "🇵🇹", "AWPer", 1.08],
      ["arki", "🇪🇸", "Support", 1.01], ["JUST", "🇵🇹", "Lurker", 1.05]
    ]),
    "North": r([
      ["aizy", "🇩🇰", "Entry", 1.08], ["cajunb", "🇩🇰", "Lurker", 1.04], ["gade", "🇩🇰", "Support", 1.01],
      ["Kristou", "🇩🇰", "AWPer", 1.03], ["MSL", "🇩🇰", "IGL", 0.95]
    ]),
    "Renegades": r([
      ["INS", "🇦🇺", "Lurker", 1.09], ["aliStair", "🇦🇺", "AWPer", 1.10], ["Sico", "🇳🇿", "Support", 1.05],
      ["malta", "🇦🇺", "Entry", 1.03], ["Hatz", "🇦🇺", "IGL", 0.99]
    ]),
    "TyLoo": r([
      ["somebody", "🇨🇳", "Lurker", 1.10], ["Summer", "🇨🇳", "IGL", 1.05], ["Attacker", "🇨🇳", "Entry", 1.07],
      ["DANK1NG", "🇨🇳", "AWPer", 1.12], ["SLOWLY", "🇨🇳", "Support", 1.03]
    ]),
    "MongolZ": r([
      ["bLitz", "🇲🇳", "IGL", 1.04], ["Techno", "🇲🇳", "Support", 1.03], ["sk0R", "🇲🇳", "Entry", 1.09],
      ["nin9", "🇲🇳", "AWPer", 1.07], ["Bart4k", "🇲🇳", "Lurker", 1.02]
    ]),
    "3DMAX": r([
      ["Maka", "🇫🇷", "AWPer", 1.10], ["Lucky", "🇫🇷", "Lurker", 1.07], ["Djoko", "🇫🇷", "Entry", 1.04],
      ["Ex3rcice", "🇫🇷", "Support", 1.03], ["Graviti", "🇫🇷", "IGL", 0.98]
    ]),
    "HellRaisers": r([
      ["jR", "🇺🇦", "AWPer", 1.06], ["kalinka", "🇱🇹", "Entry", 1.04], ["Flarich", "🇱🇻", "Lurker", 1.05],
      ["ProbLeM", "🇺🇦", "Support", 1.00], ["niaK", "🇺🇦", "IGL", 0.96]
    ]),
    "Flipsid3 Tactics": r([
      ["WorldEdit", "🇷🇺", "AWPer", 1.05], ["markeloff", "🇺🇦", "Lurker", 1.00], ["wayLander", "🇫🇮", "Entry", 1.02],
      ["Shara", "🇺🇦", "Support", 0.96], ["B1ad3", "🇺🇦", "IGL", 0.89]
    ]),
    "ALTERNATE": r([
      ["slaxz-", "🇩🇪", "AWPer", 1.09], ["scrunK", "🇩🇪", "IGL", 0.96], ["kressy", "🇩🇪", "Entry", 1.05],
      ["mirbit", "🇩🇪", "Lurker", 1.03], ["stfN", "🇩🇪", "Support", 1.02]
    ]),
    "Hexagone Esport": r([
      ["bodyy", "🇫🇷", "IGL", 1.04], ["afro", "🇫🇷", "AWPer", 1.08], ["Kyojin", "🇫🇷", "Entry", 1.06],
      ["devoduvek", "🇫🇷", "Lurker", 1.03], ["SIXER", "🇫🇷", "Support", 0.99]
    ]),
    "Nordic Pulse": r([
      ["olofmeister", "🇸🇪", "Lurker", 1.05], ["draken", "🇸🇪", "AWPer", 1.08], ["ztr", "🇸🇪", "IGL", 0.99],
      ["LNZ", "🇸🇪", "Support", 1.01], ["phzy", "🇸🇪", "Entry", 1.06]
    ]),
    "Warsaw Five": r([
      ["dycha", "🇵🇱", "Entry", 1.09], ["hades", "🇵🇱", "AWPer", 1.10], ["Furlan", "🇵🇱", "IGL", 1.00],
      ["reiko", "🇵🇱", "Support", 1.02], ["keoz", "🇧🇪", "Lurker", 1.04]
    ]),
    "Baguette Force": r([
      ["Nivera", "🇧🇪", "AWPer", 1.12], ["Hadji", "🇫🇷", "Entry", 1.06], ["NBK-", "🇫🇷", "IGL", 1.01],
      ["bf_nino", "🇫🇷", "Support", 1.00], ["Lambert", "🇫🇷", "Lurker", 0.97]
    ])
  },
  "2022": {
    "Virtus.pro": r([
      ["Jame", "🇷🇺", "AWPer", 1.18], ["FL1T", "🇷🇺", "Entry", 1.14], ["qikert", "🇰🇿", "Lurker", 1.08],
      ["fame", "🇷🇺", "Support", 1.10], ["n0rb3r7", "🇷🇺", "IGL", 1.03]
    ]),
    "FURIA": r([
      ["KSCERATO", "🇧🇷", "Lurker", 1.20], ["yuurih", "🇧🇷", "Entry", 1.16], ["saffee", "🇧🇷", "AWPer", 1.08],
      ["arT", "🇧🇷", "IGL", 1.01], ["drop", "🇧🇷", "Support", 1.00]
    ]),
    "Astralis": r([
      ["blameF", "🇩🇰", "Lurker", 1.22], ["k0nfig", "🇩🇰", "Entry", 1.11], ["Xyp9x", "🇩🇰", "Support", 0.99],
      ["Farlig", "🇩🇰", "AWPer", 1.01], ["gla1ve", "🇩🇰", "IGL", 0.97]
    ]),
    "Team Liquid": r([
      ["EliGE", "🇺🇸", "Entry", 1.15], ["NAF", "🇨🇦", "Lurker", 1.14], ["YEKINDAR", "🇱🇻", "Entry", 1.16],
      ["oSee", "🇺🇸", "AWPer", 1.09], ["nitr0", "🇺🇸", "IGL", 0.96]
    ]),
    "ENCE": r([
      ["valde", "🇩🇰", "Lurker", 1.09], ["SunPayus", "🇪🇸", "AWPer", 1.14], ["dycha", "🇵🇱", "Entry", 1.09],
      ["Maden", "🇲🇪", "Support", 1.06], ["Snappi", "🇩🇰", "IGL", 0.96]
    ]),
    "MOUZ": r([
      ["frozen", "🇸🇰", "Lurker", 1.17], ["torzsi", "🇭🇺", "AWPer", 1.13], ["xertioN", "🇮🇱", "Entry", 1.12],
      ["JDC", "🇩🇪", "Support", 1.01], ["dexter", "🇦🇺", "IGL", 0.95]
    ]),
    "Ninjas in Pyjamas": r([
      ["REZ", "🇸🇪", "Entry", 1.12], ["Brollan", "🇸🇪", "Entry", 1.10], ["es3tag", "🇩🇰", "Support", 1.03],
      ["hampus", "🇸🇪", "IGL", 1.02], ["Aleksib", "🇫🇮", "Lurker", 0.97]
    ]),
    "BIG": r([
      ["tabseN", "🇩🇪", "IGL", 1.12], ["syrsoN", "🇩🇪", "AWPer", 1.14], ["Krimbo", "🇩🇪", "Lurker", 1.09],
      ["faveN", "🇩🇪", "Entry", 1.06], ["tiziaN", "🇩🇪", "Support", 0.99]
    ]),
    "Complexity": r([
      ["Grim", "🇺🇸", "Entry", 1.10], ["hallzerk", "🇳🇴", "AWPer", 1.09], ["floppy", "🇺🇸", "Lurker", 1.07],
      ["FaNg", "🇨🇦", "Support", 1.03], ["JT", "🇿🇦", "IGL", 0.95]
    ]),
    "Team Spirit": r([
      ["w0nderful", "🇺🇦", "AWPer", 1.14], ["magixx", "🇷🇺", "Lurker", 1.09], ["Patsi", "🇷🇺", "Entry", 1.10],
      ["s1ren", "🇷🇺", "Support", 1.04], ["chopper", "🇷🇺", "IGL", 0.96]
    ]),
    "Eternal Fire": r([
      ["XANTARES", "🇹🇷", "Entry", 1.21], ["woxic", "🇹🇷", "AWPer", 1.12], ["imoRR", "🇹🇷", "Lurker", 1.06],
      ["Calyx", "🇹🇷", "Support", 1.03], ["MAJ3R", "🇹🇷", "IGL", 0.96]
    ]),
    "GamerLegion": r([
      ["iM", "🇷🇴", "Entry", 1.16], ["acoR", "🇩🇰", "AWPer", 1.11], ["siuhy", "🇵🇱", "IGL", 1.02],
      ["isak", "🇸🇪", "Support", 1.05], ["Keoz", "🇧🇪", "Lurker", 1.03]
    ]),
    "Falcons": r([
      ["kennyS", "🇫🇷", "AWPer", 1.08], ["NBK-", "🇫🇷", "IGL", 0.99], ["misutaaa", "🇫🇷", "Entry", 1.04],
      ["bodyy", "🇫🇷", "Lurker", 1.06], ["hAdji", "🇫🇷", "Support", 1.03]
    ]),
    "FNATIC": r([
      ["mezii", "🇬🇧", "IGL", 1.08], ["KRIMZ", "🇸🇪", "Support", 1.07], ["nicoodoz", "🇩🇰", "AWPer", 1.11],
      ["roeJ", "🇩🇰", "Entry", 1.09], ["FASHR", "🇳🇱", "Lurker", 1.05]
    ]),
    "paiN Gaming": r([
      ["biguzera", "🇧🇷", "IGL", 1.11], ["skullz", "🇧🇷", "Lurker", 1.10], ["zevy", "🇧🇷", "AWPer", 1.09],
      ["hardzao", "🇧🇷", "Entry", 1.05], ["PKL", "🇧🇷", "Support", 0.99]
    ]),
    "MIBR": r([
      ["JOTA", "🇧🇷", "Entry", 1.12], ["Tuurtle", "🇧🇷", "Entry", 1.04], ["exit", "🇧🇷", "Lurker", 1.06],
      ["HEN1", "🇧🇷", "AWPer", 1.10], ["brnz4n", "🇧🇷", "Support", 1.02]
    ]),
    "SAW": r([
      ["MUTiRiS", "🇵🇹", "IGL", 1.08], ["roman", "🇵🇹", "Entry", 1.07], ["ewjerkz", "🇵🇹", "Lurker", 1.10],
      ["story", "🇵🇹", "AWPer", 1.11], ["arrozdoce", "🇵🇹", "Support", 1.05]
    ]),
    "Imperial": r([
      ["FalleN", "🇧🇷", "AWPer", 1.08], ["fer", "🇧🇷", "Entry", 1.10], ["boltz", "🇧🇷", "Lurker", 1.04],
      ["VINI", "🇧🇷", "Support", 1.02], ["chelo", "🇧🇷", "IGL", 1.03]
    ]),
    "MongolZ": r([
      ["bLitz", "🇲🇳", "IGL", 1.06], ["Techno", "🇲🇳", "Support", 1.08], ["sk0R", "🇲🇳", "Entry", 1.10],
      ["nin9", "🇲🇳", "AWPer", 1.07], ["Bart4k", "🇲🇳", "Lurker", 1.03]
    ]),
    "3DMAX": r([
      ["Maka", "🇫🇷", "AWPer", 1.12], ["Lucky", "🇫🇷", "Lurker", 1.07], ["Djoko", "🇫🇷", "Entry", 1.05],
      ["Ex3rcice", "🇫🇷", "Support", 1.04], ["Graviti", "🇫🇷", "IGL", 0.99]
    ]),
    "Gambit": r([
      ["gmb_art", "🇷🇺", "AWPer", 1.04], ["gmb_nik", "🇷🇺", "Entry", 1.03], ["gmb_max", "🇰🇿", "Lurker", 1.01],
      ["gmb_dan", "🇷🇺", "Support", 0.98], ["gmb_tim", "🇷🇺", "IGL", 0.97]
    ]),
    "North": r([
      ["aizy", "🇩🇰", "Entry", 1.06], ["gade", "🇩🇰", "Support", 1.02], ["Kristou", "🇩🇰", "AWPer", 1.04],
      ["cajunb", "🇩🇰", "Lurker", 1.03], ["MSL", "🇩🇰", "IGL", 0.95]
    ]),
    "Renegades": r([
      ["INS", "🇦🇺", "IGL", 1.08], ["aliStair", "🇦🇺", "AWPer", 1.10], ["Sico", "🇳🇿", "Support", 1.04],
      ["Liazz", "🇦🇺", "Lurker", 1.05], ["Hatz", "🇦🇺", "Entry", 1.02]
    ]),
    "TyLoo": r([
      ["Summer", "🇨🇳", "IGL", 1.04], ["Attacker", "🇨🇳", "Entry", 1.06], ["DANK1NG", "🇨🇳", "AWPer", 1.11],
      ["SLOWLY", "🇨🇳", "Lurker", 1.05], ["Freeman", "🇭🇰", "Support", 1.03]
    ]),
    "Karmine Corp Acad.": r([
      ["karm1", "🇫🇷", "AWPer", 1.03], ["velox", "🇫🇷", "Entry", 1.04], ["k0ba", "🇫🇷", "IGL", 0.98],
      ["lumen", "🇫🇷", "Lurker", 1.02], ["tayo", "🇫🇷", "Support", 0.99]
    ]),
    "Hexagone Esport": r([
      ["hx_nova", "🇫🇷", "Entry", 1.03], ["hx_sol", "🇫🇷", "IGL", 0.97], ["hx_reyn", "🇫🇷", "Support", 0.98],
      ["hx_milo", "🇫🇷", "Lurker", 1.01], ["hx_krix", "🇫🇷", "AWPer", 1.02]
    ]),
    "Nordic Pulse": r([
      ["np_lars", "🇸🇪", "IGL", 0.98], ["np_soren", "🇸🇪", "AWPer", 1.04], ["np_viggo", "🇸🇪", "Support", 0.99],
      ["np_axel", "🇸🇪", "Entry", 1.03], ["np_emil", "🇸🇪", "Lurker", 1.01]
    ]),
    "Warsaw Five": r([
      ["kRaSnaL", "🇵🇱", "Entry", 1.08], ["hades", "🇵🇱", "AWPer", 1.10], ["mhl", "🇵🇱", "Lurker", 1.06],
      ["Goofy", "🇵🇱", "Support", 1.02], ["SZPERO", "🇵🇱", "IGL", 0.99]
    ]),
    "Baguette Force": r([
      ["AMANEK", "🇫🇷", "IGL", 1.03], ["SIXER", "🇫🇷", "AWPer", 1.01], ["xms", "🇫🇷", "Entry", 1.02],
      ["devoduvek", "🇫🇷", "Lurker", 1.03], ["Lambert", "🇫🇷", "Support", 0.98]
    ])
  },
  "2024": {
    "Falcons": r([
      ["Magisk", "🇩🇰", "Lurker", 1.09], ["SunPayus", "🇪🇸", "AWPer", 1.10], ["dupreeh", "🇩🇰", "Entry", 1.04],
      ["Maden", "🇲🇪", "Support", 1.02], ["Snappi", "🇩🇰", "IGL", 0.94]
    ]),
    "Astralis": r([
      ["device", "🇩🇰", "IGL", 1.17], ["stavn", "🇩🇰", "Entry", 1.13], ["jabbi", "🇩🇰", "Lurker", 1.09],
      ["Staehr", "🇩🇰", "Support", 1.06], ["cadiaN", "🇩🇰", "AWPer", 0.98]
    ]),
    "Team Liquid": r([
      ["Twistzz", "🇨🇦", "IGL", 1.15], ["NAF", "🇨🇦", "Lurker", 1.14], ["YEKINDAR", "🇱🇻", "Entry", 1.06],
      ["ultimate", "🇵🇱", "AWPer", 1.10], ["jks", "🇦🇺", "Support", 1.05]
    ]),
    "FURIA": r([
      ["KSCERATO", "🇧🇷", "Lurker", 1.17], ["yuurih", "🇧🇷", "Support", 1.12], ["skullz", "🇧🇷", "Lurker", 1.08],
      ["chelo", "🇧🇷", "Entry", 1.04], ["FalleN", "🇧🇷", "AWPer", 1.01]
    ]),
    "3DMAX": r([
      ["Maka", "🇫🇷", "AWPer", 1.13], ["Lucky", "🇫🇷", "Lurker", 1.08], ["Ex3rcice", "🇫🇷", "Entry", 1.07],
      ["Djoko", "🇫🇷", "Support", 1.05], ["Graviti", "🇫🇷", "IGL", 1.00]
    ]),
    "Virtus.pro": r([
      ["Jame", "🇷🇺", "AWPer", 1.13], ["electroNic", "🇷🇺", "Entry", 1.11], ["FL1T", "🇷🇺", "Lurker", 1.13],
      ["fame", "🇷🇺", "Support", 1.08], ["n0rb3r7", "🇷🇺", "IGL", 0.99]
    ]),
    "Eternal Fire": r([
      ["XANTARES", "🇹🇷", "Entry", 1.22], ["Wicadia", "🇹🇷", "Entry", 1.13], ["woxic", "🇹🇷", "AWPer", 1.12],
      ["Calyx", "🇹🇷", "Support", 1.04], ["MAJ3R", "🇹🇷", "IGL", 0.97]
    ]),
    "HEROIC": r([
      ["NertZ", "🇮🇱", "Entry", 1.16], ["TeSeS", "🇩🇰", "Support", 1.08], ["degster", "🇷🇺", "AWPer", 1.12],
      ["sjuush", "🇩🇰", "Lurker", 1.05], ["kyxsan", "🇲🇰", "IGL", 0.99]
    ]),
    "GamerLegion": r([
      ["FL4MUS", "🇷🇺", "Entry", 1.13], ["sl3nd", "🇭🇺", "AWPer", 1.11], ["volt", "🇬🇧", "Support", 1.05],
      ["Tauson", "🇩🇰", "Lurker", 1.04], ["ztr", "🇸🇪", "IGL", 0.98]
    ]),
    "MongolZ": r([
      ["Senzu", "🇲🇳", "Entry", 1.17], ["910", "🇲🇳", "AWPer", 1.15], ["mzinho", "🇲🇳", "Lurker", 1.11],
      ["Techno", "🇲🇳", "Support", 1.08], ["bLitz", "🇲🇳", "IGL", 1.05]
    ]),
    "Complexity": r([
      ["EliGE", "🇺🇸", "Entry", 1.18], ["hallzerk", "🇳🇴", "AWPer", 1.11], ["Grim", "🇺🇸", "Lurker", 1.06],
      ["floppy", "🇺🇸", "Support", 1.02], ["JT", "🇿🇦", "IGL", 0.96]
    ]),
    "BIG": r([
      ["tabseN", "🇩🇪", "IGL", 1.07], ["Krimbo", "🇩🇪", "Lurker", 1.11], ["JDC", "🇩🇪", "Entry", 1.06],
      ["rigoN", "🇨🇭", "Entry", 1.05], ["syrsoN", "🇩🇪", "AWPer", 1.07]
    ]),
    "paiN Gaming": r([
      ["biguzera", "🇧🇷", "IGL", 1.12], ["snow", "🇧🇷", "Entry", 1.09], ["nqz", "🇧🇷", "AWPer", 1.11],
      ["lux", "🇧🇷", "Lurker", 1.07], ["kauez", "🇧🇷", "Support", 1.04]
    ]),
    "MIBR": r([
      ["insani", "🇧🇷", "Entry", 1.15], ["saffee", "🇧🇷", "AWPer", 1.08], ["drop", "🇧🇷", "Support", 1.02],
      ["exit", "🇧🇷", "IGL", 1.00], ["Lucaozy", "🇧🇷", "Lurker", 1.09]
    ]),
    "SAW": r([
      ["ewjerkz", "🇵🇹", "Entry", 1.13], ["story", "🇵🇹", "AWPer", 1.12], ["arrozdoce", "🇵🇹", "Lurker", 1.10],
      ["roman", "🇵🇹", "Support", 1.04], ["MUTiRiS", "🇵🇹", "IGL", 1.01]
    ]),
    "FlyQuest": r([
      ["INS", "🇦🇺", "Lurker", 1.11], ["aliStair", "🇦🇺", "AWPer", 1.09], ["Vexite", "🇦🇺", "Entry", 1.07],
      ["Liazz", "🇦🇺", "Support", 1.04], ["dexter", "🇦🇺", "IGL", 0.97]
    ]),
    "Ninjas in Pyjamas": r([
      ["r1nkle", "🇺🇦", "AWPer", 1.13], ["REZ", "🇸🇪", "Entry", 1.11], ["isak", "🇸🇪", "Support", 1.04],
      ["MisteM", "🇿🇦", "IGL", 0.98], ["jocab", "🇸🇪", "Lurker", 1.03]
    ]),
    "ENCE": r([
      ["podi", "🇫🇮", "AWPer", 1.11], ["xKacpersky", "🇵🇱", "Entry", 1.10], ["Neityu", "🇫🇷", "Lurker", 1.07],
      ["sdy", "🇺🇦", "Support", 1.06], ["gla1ve", "🇩🇰", "IGL", 0.97]
    ]),
    "Imperial": r([
      ["try", "🇦🇷", "AWPer", 1.13], ["decenty", "🇧🇷", "Entry", 1.09], ["noway", "🇧🇷", "Lurker", 1.07],
      ["felps", "🇧🇷", "Support", 1.05], ["VINI", "🇧🇷", "IGL", 0.99]
    ]),
    "FNATIC": r([
      ["blameF", "🇩🇰", "Lurker", 1.19], ["MATYS", "🇸🇰", "Entry", 1.10], ["nawwk", "🇸🇪", "AWPer", 1.09],
      ["KRIMZ", "🇸🇪", "Support", 1.04], ["bodyy", "🇫🇷", "IGL", 0.98]
    ]),
    "Cloud9": r([
      ["Ax1Le", "🇷🇺", "Lurker", 1.13], ["ICY", "🇰🇿", "AWPer", 1.11], ["HeavyGod", "🇮🇱", "Entry", 1.12],
      ["interz", "🇷🇺", "Support", 0.99], ["Boombl4", "🇷🇺", "IGL", 1.01]
    ]),
    "TyLoo": r([
      ["JamYoung", "🇨🇳", "Entry", 1.14], ["Mercury", "🇨🇳", "IGL", 1.04], ["Moseyuh", "🇨🇳", "Lurker", 1.08],
      ["Jee", "🇨🇳", "AWPer", 1.10], ["kaze", "🇲🇾", "Support", 1.05]
    ]),
    "Karmine Corp Acad.": r([
      ["karm1", "🇫🇷", "Entry", 1.04], ["k0ba", "🇫🇷", "IGL", 0.97], ["velox", "🇫🇷", "AWPer", 1.03],
      ["lumen", "🇫🇷", "Lurker", 1.02], ["tayo", "🇫🇷", "Support", 0.99]
    ]),
    "Hexagone Esport": r([
      ["hx_nova", "🇫🇷", "Entry", 1.03], ["hx_milo", "🇫🇷", "Lurker", 1.02], ["hx_reyn", "🇫🇷", "Support", 1.00],
      ["hx_krix", "🇫🇷", "AWPer", 1.01], ["hx_sol", "🇫🇷", "IGL", 0.96]
    ]),
    "Nordic Pulse": r([
      ["np_axel", "🇸🇪", "Entry", 1.05], ["np_soren", "🇸🇪", "AWPer", 1.04], ["np_emil", "🇸🇪", "Lurker", 1.02],
      ["np_viggo", "🇸🇪", "Support", 1.01], ["np_lars", "🇸🇪", "IGL", 0.98]
    ]),
    "Warsaw Five": r([
      ["kRaSnaL", "🇵🇱", "Entry", 1.09], ["hades", "🇵🇱", "AWPer", 1.11], ["dycha", "🇵🇱", "Lurker", 1.08],
      ["Goofy", "🇵🇱", "Support", 1.03], ["keoz", "🇧🇪", "IGL", 0.99]
    ]),
    "Baguette Force": r([
      ["bf_leo", "🇫🇷", "IGL", 0.99], ["bf_theo", "🇫🇷", "AWPer", 1.04], ["bf_enzo", "🇫🇷", "Entry", 1.03],
      ["bf_nino", "🇫🇷", "Support", 1.01], ["bf_sacha", "🇫🇷", "Lurker", 1.00]
    ])
  },
  "2025": {
    "Virtus.pro": r([
      ["FL1T", "🇷🇺", "Lurker", 1.14], ["ICY", "🇰🇿", "AWPer", 1.12], ["FL4MUS", "🇷🇺", "Entry", 1.13],
      ["fame", "🇷🇺", "Support", 1.07], ["electroNic", "🇷🇺", "IGL", 1.05]
    ]),
    "GamerLegion": r([
      ["PR", "🇨🇿", "Entry", 1.12], ["sl3nd", "🇭🇺", "AWPer", 1.10], ["REZ", "🇸🇪", "Lurker", 1.09],
      ["Tauson", "🇩🇰", "Support", 1.05], ["ztr", "🇸🇪", "IGL", 0.99]
    ]),
    "Complexity": r([
      ["hallzerk", "🇳🇴", "AWPer", 1.12], ["Grim", "🇺🇸", "Entry", 1.09], ["Cxzi", "🇺🇸", "Support", 1.04],
      ["nicx", "🇺🇸", "Lurker", 1.05], ["JT", "🇿🇦", "IGL", 0.98]
    ]),
    "BIG": r([
      ["Krimbo", "🇩🇪", "Lurker", 1.12], ["hyped", "🇩🇪", "AWPer", 1.09], ["JDC", "🇩🇪", "Entry", 1.06],
      ["kyuubii", "🇩🇪", "Support", 1.05], ["tabseN", "🇩🇪", "IGL", 1.02]
    ]),
    "paiN Gaming": r([
      ["biguzera", "🇧🇷", "IGL", 1.12], ["snow", "🇧🇷", "Entry", 1.10], ["nqz", "🇧🇷", "AWPer", 1.11],
      ["dav1deuS", "🇨🇱", "Lurker", 1.08], ["kauez", "🇧🇷", "Support", 1.05]
    ]),
    "MIBR": r([
      ["insani", "🇧🇷", "Entry", 1.15], ["saffee", "🇧🇷", "AWPer", 1.08], ["Lucaozy", "🇧🇷", "Lurker", 1.09],
      ["drop", "🇧🇷", "Support", 1.03], ["exit", "🇧🇷", "IGL", 1.00]
    ]),
    "SAW": r([
      ["story", "🇵🇹", "AWPer", 1.12], ["Ag1l", "🇵🇹", "Entry", 1.08], ["cej0t", "🇵🇱", "Lurker", 1.07],
      ["AZUWU", "🇬🇧", "Support", 1.05], ["MUTiRiS", "🇵🇹", "IGL", 1.01]
    ]),
    "FlyQuest": r([
      ["INS", "🇦🇺", "Lurker", 1.11], ["regali", "🇷🇴", "AWPer", 1.12], ["Vexite", "🇦🇺", "Entry", 1.08],
      ["Liazz", "🇦🇺", "Support", 1.04], ["dexter", "🇦🇺", "IGL", 0.98]
    ]),
    "Ninjas in Pyjamas": r([
      ["r1nkle", "🇺🇦", "AWPer", 1.14], ["ewjerkz", "🇵🇹", "Entry", 1.11], ["sjuush", "🇩🇰", "Support", 1.07],
      ["arrozdoce", "🇵🇹", "Lurker", 1.08], ["Snappi", "🇩🇰", "IGL", 0.98]
    ]),
    "ENCE": r([
      ["podi", "🇫🇮", "AWPer", 1.12], ["xKacpersky", "🇵🇱", "Entry", 1.11], ["Neityu", "🇫🇷", "Lurker", 1.08],
      ["sdy", "🇺🇦", "Support", 1.06], ["gla1ve", "🇩🇰", "IGL", 0.98]
    ]),
    "Imperial": r([
      ["try", "🇦🇷", "AWPer", 1.14], ["decenty", "🇧🇷", "Entry", 1.10], ["noway", "🇧🇷", "Lurker", 1.07],
      ["chayJESUS", "🇧🇷", "Support", 1.05], ["VINI", "🇧🇷", "IGL", 1.00]
    ]),
    "FNATIC": r([
      ["blameF", "🇩🇰", "Lurker", 1.19], ["MATYS", "🇸🇰", "Entry", 1.12], ["jambo", "🇺🇦", "AWPer", 1.11],
      ["KRIMZ", "🇸🇪", "Support", 1.05], ["fear", "🇺🇦", "IGL", 0.99]
    ]),
    "Cloud9": r([
      ["Ax1Le", "🇷🇺", "Lurker", 1.12], ["zorte", "🇷🇺", "AWPer", 1.08], ["interz", "🇷🇺", "Support", 1.00],
      ["Boombl4", "🇷🇺", "IGL", 1.02], ["magnojez", "🇷🇺", "Entry", 1.09]
    ]),
    "TyLoo": r([
      ["JamYoung", "🇨🇳", "Entry", 1.15], ["Mercury", "🇨🇳", "IGL", 1.05], ["Moseyuh", "🇨🇳", "Lurker", 1.09],
      ["Jee", "🇨🇳", "AWPer", 1.11], ["Attacker", "🇨🇳", "Support", 1.04]
    ]),
    "Karmine Corp Acad.": r([
      ["karm1", "🇫🇷", "Entry", 1.05], ["velox", "🇫🇷", "AWPer", 1.04], ["lumen", "🇫🇷", "Lurker", 1.03],
      ["k0ba", "🇫🇷", "IGL", 0.98], ["tayo", "🇫🇷", "Support", 1.00]
    ]),
    "Hexagone Esport": r([
      ["hx_nova", "🇫🇷", "Entry", 1.03], ["hx_milo", "🇫🇷", "Lurker", 1.02], ["hx_reyn", "🇫🇷", "Support", 1.00],
      ["hx_krix", "🇫🇷", "AWPer", 1.01], ["hx_sol", "🇫🇷", "IGL", 0.96]
    ]),
    "Nordic Pulse": r([
      ["np_axel", "🇸🇪", "Entry", 1.05], ["np_soren", "🇸🇪", "AWPer", 1.04], ["np_emil", "🇸🇪", "Lurker", 1.02],
      ["np_viggo", "🇸🇪", "Support", 1.01], ["np_lars", "🇸🇪", "IGL", 0.98]
    ]),
    "Warsaw Five": r([
      ["kRaSnaL", "🇵🇱", "Entry", 1.09], ["hades", "🇵🇱", "AWPer", 1.11], ["dycha", "🇵🇱", "Lurker", 1.08],
      ["Goofy", "🇵🇱", "Support", 1.03], ["keoz", "🇧🇪", "IGL", 0.99]
    ]),
    "Baguette Force": r([
      ["bf_leo", "🇫🇷", "IGL", 1.00], ["bf_enzo", "🇫🇷", "Entry", 1.04], ["bf_sacha", "🇫🇷", "Lurker", 1.03],
      ["bf_theo", "🇫🇷", "AWPer", 1.04], ["bf_nino", "🇫🇷", "Support", 1.01]
    ])
  },
  "2026": {
    "Astralis": r([
      ["device", "🇩🇰", "AWPer", 1.16], ["stavn", "🇩🇰", "Entry", 1.12], ["jabbi", "🇩🇰", "Lurker", 1.09],
      ["Staehr", "🇩🇰", "Support", 1.07], ["HooXi", "🇩🇰", "IGL", 0.95]
    ]),
    "Team Liquid": r([
      ["Twistzz", "🇨🇦", "IGL", 1.16], ["NertZ", "🇮🇱", "Entry", 1.15], ["NAF", "🇨🇦", "Lurker", 1.12],
      ["ultimate", "🇵🇱", "AWPer", 1.11], ["siuhy", "🇵🇱", "Support", 1.03]
    ]),
    "3DMAX": r([
      ["Maka", "🇫🇷", "AWPer", 1.14], ["Lucky", "🇫🇷", "Lurker", 1.09], ["Ex3rcice", "🇫🇷", "Entry", 1.08],
      ["bodyy", "🇫🇷", "Support", 1.04], ["Graviti", "🇫🇷", "IGL", 1.01]
    ]),
    "Virtus.pro": r([
      ["FL1T", "🇷🇺", "Lurker", 1.14], ["ICY", "🇰🇿", "AWPer", 1.12], ["FL4MUS", "🇷🇺", "Entry", 1.13],
      ["fame", "🇷🇺", "Support", 1.08], ["electroNic", "🇷🇺", "IGL", 1.05]
    ]),
    "Eternal Fire": r([
      ["XANTARES", "🇹🇷", "Entry", 1.22], ["Wicadia", "🇹🇷", "Entry", 1.15], ["woxic", "🇹🇷", "AWPer", 1.12],
      ["jottAAA", "🇹🇷", "Support", 1.07], ["MAJ3R", "🇹🇷", "IGL", 0.99]
    ]),
    "HEROIC": r([
      ["xfl0ud", "🇹🇷", "Entry", 1.10], ["yxngstxr", "🇸🇪", "Lurker", 1.08], ["LNZ", "🇸🇪", "IGL", 1.00],
      ["nilo", "🇸🇪", "Entry", 1.11], ["gr1ks", "🇧🇾", "AWPer", 1.12]
    ]),
    "GamerLegion": r([
      ["sl3nd", "🇭🇺", "AWPer", 1.11], ["REZ", "🇸🇪", "Entry", 1.10], ["Tauson", "🇩🇰", "Lurker", 1.06],
      ["kursy", "🇫🇷", "Support", 1.05], ["ztr", "🇸🇪", "IGL", 0.99]
    ]),
    "MongolZ": r([
      ["Senzu", "🇲🇳", "Entry", 1.19], ["910", "🇲🇳", "AWPer", 1.17], ["mzinho", "🇲🇳", "Lurker", 1.12],
      ["Techno", "🇲🇳", "Support", 1.08], ["bLitz", "🇲🇳", "IGL", 1.06]
    ]),
    "Complexity": r([
      ["hallzerk", "🇳🇴", "AWPer", 1.12], ["Grim", "🇺🇸", "Entry", 1.10], ["Cxzi", "🇺🇸", "Support", 1.05],
      ["nicx", "🇺🇸", "Lurker", 1.06], ["JT", "🇿🇦", "IGL", 0.98]
    ]),
    "BIG": r([
      ["Krimbo", "🇩🇪", "Lurker", 1.12], ["hyped", "🇩🇪", "AWPer", 1.10], ["JDC", "🇩🇪", "Entry", 1.07],
      ["kyuubii", "🇩🇪", "Support", 1.06], ["tabseN", "🇩🇪", "IGL", 1.02]
    ]),
    "paiN Gaming": r([
      ["biguzera", "🇧🇷", "IGL", 1.12], ["snow", "🇧🇷", "Entry", 1.11], ["nqz", "🇧🇷", "AWPer", 1.12],
      ["dav1deuS", "🇨🇱", "Lurker", 1.08], ["dgt", "🇺🇾", "Support", 1.07]
    ]),
    "MIBR": r([
      ["insani", "🇧🇷", "Entry", 1.16], ["saffee", "🇧🇷", "AWPer", 1.09], ["Lucaozy", "🇧🇷", "Lurker", 1.09],
      ["drop", "🇧🇷", "Support", 1.03], ["exit", "🇧🇷", "IGL", 1.00]
    ]),
    "SAW": r([
      ["story", "🇵🇹", "AWPer", 1.13], ["Ag1l", "🇵🇹", "Entry", 1.08], ["cej0t", "🇵🇱", "Lurker", 1.07],
      ["AZUWU", "🇬🇧", "Support", 1.06], ["MUTiRiS", "🇵🇹", "IGL", 1.01]
    ]),
    "FlyQuest": r([
      ["INS", "🇦🇺", "Lurker", 1.11], ["regali", "🇷🇴", "AWPer", 1.12], ["Vexite", "🇦🇺", "Entry", 1.09],
      ["nettik", "🇳🇿", "Support", 1.06], ["jks", "🇦🇺", "IGL", 1.04]
    ]),
    "Ninjas in Pyjamas": r([
      ["r1nkle", "🇺🇦", "AWPer", 1.15], ["ewjerkz", "🇵🇹", "Entry", 1.12], ["sjuush", "🇩🇰", "Support", 1.08],
      ["xKacpersky", "🇵🇱", "Lurker", 1.10], ["Snappi", "🇩🇰", "IGL", 0.99]
    ]),
    "ENCE": r([
      ["podi", "🇫🇮", "AWPer", 1.12], ["Neityu", "🇫🇷", "Lurker", 1.09], ["sdy", "🇺🇦", "Support", 1.07],
      ["myltsi", "🇫🇮", "Entry", 1.06], ["gla1ve", "🇩🇰", "IGL", 0.99]
    ]),
    "Imperial": r([
      ["try", "🇦🇷", "AWPer", 1.14], ["decenty", "🇧🇷", "Entry", 1.10], ["noway", "🇧🇷", "Lurker", 1.08],
      ["chelo", "🇧🇷", "Support", 1.05], ["VINI", "🇧🇷", "IGL", 1.00]
    ]),
    "FNATIC": r([
      ["blameF", "🇩🇰", "Lurker", 1.19], ["MATYS", "🇸🇰", "Entry", 1.13], ["jambo", "🇺🇦", "AWPer", 1.12],
      ["KRIMZ", "🇸🇪", "Support", 1.05], ["fear", "🇺🇦", "IGL", 0.99]
    ]),
    "Cloud9": r([
      ["Ax1Le", "🇷🇺", "Lurker", 1.12], ["Boombl4", "🇷🇺", "IGL", 1.02], ["interz", "🇷🇺", "Support", 1.00],
      ["magnojez", "🇷🇺", "Entry", 1.09], ["zorte", "🇷🇺", "AWPer", 1.08]
    ]),
    "TyLoo": r([
      ["JamYoung", "🇨🇳", "Entry", 1.16], ["Mercury", "🇨🇳", "IGL", 1.06], ["Moseyuh", "🇨🇳", "Lurker", 1.10],
      ["Jee", "🇨🇳", "AWPer", 1.12], ["Attacker", "🇨🇳", "Support", 1.04]
    ]),
    "Karmine Corp Acad.": r([
      ["karm1", "🇫🇷", "Entry", 1.05], ["velox", "🇫🇷", "AWPer", 1.04], ["lumen", "🇫🇷", "Lurker", 1.03],
      ["k0ba", "🇫🇷", "IGL", 0.98], ["tayo", "🇫🇷", "Support", 1.00]
    ]),
    "Hexagone Esport": r([
      ["hx_nova", "🇫🇷", "Entry", 1.04], ["hx_milo", "🇫🇷", "Lurker", 1.02], ["hx_reyn", "🇫🇷", "Support", 1.00],
      ["hx_krix", "🇫🇷", "AWPer", 1.01], ["hx_sol", "🇫🇷", "IGL", 0.96]
    ]),
    "Nordic Pulse": r([
      ["np_axel", "🇸🇪", "Entry", 1.05], ["np_soren", "🇸🇪", "AWPer", 1.04], ["np_emil", "🇸🇪", "Lurker", 1.02],
      ["np_viggo", "🇸🇪", "Support", 1.01], ["np_lars", "🇸🇪", "IGL", 0.98]
    ]),
    "Warsaw Five": r([
      ["kRaSnaL", "🇵🇱", "Entry", 1.09], ["hades", "🇵🇱", "AWPer", 1.11], ["dycha", "🇵🇱", "Lurker", 1.08],
      ["Goofy", "🇵🇱", "Support", 1.03], ["keoz", "🇧🇪", "IGL", 0.99]
    ]),
    "Baguette Force": r([
      ["bf_leo", "🇫🇷", "IGL", 1.00], ["bf_enzo", "🇫🇷", "Entry", 1.04], ["bf_sacha", "🇫🇷", "Lurker", 1.03],
      ["bf_theo", "🇫🇷", "AWPer", 1.04], ["bf_nino", "🇫🇷", "Support", 1.01]
    ])
  }
};
