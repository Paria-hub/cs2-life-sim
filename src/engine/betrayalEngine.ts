import { PRO_PLAYERS } from "../data/gameData";
import type { BetrayedTeamEntry, EseaTeamDiv, OwnTeamState, RivalDM } from "../types/game";
import { clamp, rand } from "./utils";

const AMATEUR_PREFIXES = [
  "CyberCafé", "AS", "MJC", "Collectif", "Team", "FC", "Club", "Les", "Bourg", "Nord"
] as const;

const AMATEUR_NOUNS = [
  "Lyon", "Toulouse", "Lille", "Nantes", "Rennes", "Grenoble", "Metz", "Rouen", "Dijon", "Pau", "Angers", "Caen"
] as const;

export const LOCAL_LAN_NAMES = [
  "LAN Municipale de Lyon",
  "Open Esport de Toulouse",
  "Trophée CyberCafé Lille",
  "Coupe Inter-Villages Nantes",
  "Fête du Jeu Rennes",
  "Open Amateur Grenoble"
] as const;

export const ESEA_DIV_ORDER: readonly EseaTeamDiv[] = [
  "Open",
  "Intermediate",
  "Main",
  "Advanced",
  "Premier"
];

/**
 * Strictly amateur opponent generator for local town LANs (guaranteed ZERO pros/semi-pros).
 */
export function generateAmateurOpponent(): { name: string; elo: number; lanName: string } {
  const proSet = new Set(PRO_PLAYERS.map((p) => p.name.toLowerCase()));
  let name = `${AMATEUR_PREFIXES[rand(0, AMATEUR_PREFIXES.length - 1)]} ${AMATEUR_NOUNS[rand(0, AMATEUR_NOUNS.length - 1)]}`;
  if (proSet.has(name.toLowerCase())) name = "Mix Amateur Local";
  return {
    name,
    elo: rand(850, 1550),
    lanName: LOCAL_LAN_NAMES[rand(0, LOCAL_LAN_NAMES.length - 1)] ?? "LAN Municipale"
  };
}

/**
 * Advances ESEA division and automatically promotes the indie team's tier (0 -> 3 -> 2 -> 1).
 */
export function getEseaPromotion(currentDiv: EseaTeamDiv, eseaWins: number): {
  nextDiv: EseaTeamDiv;
  nextTier: 0 | 3 | 2 | 1;
} {
  const idx = Math.min(
    ESEA_DIV_ORDER.length - 1,
    Math.floor(eseaWins / 2)
  );
  const nextDiv = ESEA_DIV_ORDER[idx] ?? currentDiv;
  const nextTier: 0 | 3 | 2 | 1 =
    nextDiv === "Premier" ? 1 :
    nextDiv === "Advanced" ? 2 :
    nextDiv === "Main" || nextDiv === "Intermediate" ? 3 : 0;
  return { nextDiv, nextTier };
}

/**
 * Mirror Progression AI (Rubber-Banding):
 * When the player betrays their grassroots team, the ex-teammates refuse to die:
 * - Player reaches T2  -> ex-team climbs to T3
 * - Player reaches T1  -> ex-team climbs to T2
 * - Player wins Major  -> ex-team climbs to T1
 */
export function syncBetrayedTeamsProgression(
  betrayedTeams: readonly BetrayedTeamEntry[] | undefined,
  playerTier: 0 | 1 | 2 | 3,
  playerMajorsWon: number
): BetrayedTeamEntry[] {
  if (!betrayedTeams || betrayedTeams.length === 0) return [];
  const targetTier: 3 | 2 | 1 =
    playerMajorsWon >= 1 ? 1 :
    playerTier === 1 ? 2 : 3;

  return betrayedTeams.map((bt) => {
    const promotedTier = Math.min(bt.tier, targetTier) as 3 | 2 | 1;
    const upgraded = promotedTier < bt.tier;
    return {
      ...bt,
      tier: promotedTier,
      rage: clamp(bt.rage + (upgraded ? 12 : 0), 0, 100)
    };
  });
}

/**
 * Nemesis Buff: ex-teammates play with extra motivation/rage whenever facing the betrayer.
 */
export function getNemesisRageBonus(
  betrayedTeams: readonly BetrayedTeamEntry[] | undefined,
  opponentName: string
): { isNemesis: boolean; formBonus: number; clutchBonus: number } {
  const match = (betrayedTeams ?? []).find(
    (bt) => bt.name.toLowerCase() === opponentName.toLowerCase()
  );
  if (!match) return { isNemesis: false, formBonus: 0, clutchBonus: 0 };
  return {
    isNemesis: true,
    formBonus: Math.round(4 + match.rage * 0.03),
    clutchBonus: Math.round(5 + match.rage * 0.04)
  };
}

export function buildBetrayalDM(ownTeam: OwnTeamState, newTeamName: string): RivalDM {
  const leader = ownTeam.members[0]?.name ?? "Ton ex-mate";
  return {
    id: `betray_${Date.now()}_${rand(100, 999)}`,
    name: leader,
    teamName: ownTeam.name,
    stars: ownTeam.tier === 1 ? 5 : ownTeam.tier === 2 ? 4 : 3,
    text: `Tu nous as lâchés pour ${newTeamName} ? Retiens bien ça : on va monter ensemble et on va tout donner pour te détruire à chaque rencontre.`,
    resolved: false
  };
}
