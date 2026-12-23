import { formatMoney, getFaceitLvl } from "../engine/utils";
import type { PlayerState } from "../types/game";

export interface CareerObjectiveDef {
  id: string;
  label: string;
  detail: string;
  description: string;
  howTo: string;
  reward: string;
  progressPct: number;
  done: boolean;
  optional?: boolean;
}

export function getCareerObjectives(state: PlayerState): CareerObjectiveDef[] {
  const lvl = getFaceitLvl(state.elo);
  const isMinor = state.age < 18;
  const top20Done = (state.awardsHistory ?? []).some((a) => a.rank !== null && a.rank <= 20);

  return [
    {
      id: "lvl10",
      label: "Faceit Lvl 10",
      detail: `LVL ${lvl} (${state.elo} Elo)`,
      description: "Seuil d'élite pour être repéré par les Académies Élite, débloquer les Coachs payants et accéder aux qualifiers sérieux.",
      howTo: "Enchaîne les victoires FACEIT et monte ton Aim/Sense jusqu'à 2 000 Elo.",
      reward: "Coachs & Qualifiers débloqués",
      progressPct: Math.min(100, Math.round((state.elo / 2000) * 100)),
      done: lvl >= 10
    },
    {
      id: "fiber",
      label: "Fibre Optique",
      detail: state.internetTier >= 2 ? "Installée (< 15 ms)" : "Non installée",
      description: isMinor
        ? "En tant que mineur, tu dois convaincre tes parents de passer à la fibre ou de déménager dans une zone éligible pour éliminer les lags."
        : "Installe la fibre optique dans ton logement à tes frais pour obtenir un ping stable (< 20 ms) en match online et en scrim.",
      howTo: isMinor
        ? "Fais un petit boulot mineur pour participer aux frais ou brille en LAN locale, puis achète la Fibre dans Setup PC."
        : "Achète la mise à niveau Fibre Optique dans l'onglet Setup PC.",
      reward: "Ping stable + bonus Aim online",
      progressPct: Math.min(100, Math.round((state.internetTier / 2) * 100)),
      done: state.internetTier >= 2
    },
    {
      id: "fans",
      label: "50k+ Fans",
      detail: `${state.fans.toLocaleString("fr-FR")} / 50 000`,
      description: "Une vraie fanbase te rend indispensable pour les structures : meilleurs sponsors, revenus Twitch/YouTube et levier de négo.",
      howTo: "Publie des vidéos, streame sur Twitch, réponds sur 𝕏 Pulse et brille en tournoi.",
      reward: "Sponsors majeurs & négo +15%",
      progressPct: Math.min(100, Math.round((state.fans / 50000) * 100)),
      done: state.fans >= 50000
    },
    {
      id: "major",
      label: "Major Winner",
      detail: `${state.majorsWon} Major(s)`,
      description: "Le graal absolu de Counter-Strike (Valve / HLTV). Inscrit ton nom dans l'histoire et débloque les royalties de Sticker Major.",
      howTo: "Atteins le Tier 1, qualifie-toi via RMR/VRS et remporte les playoffs du Major.",
      reward: "+1 200 Legacy & Sticker Major",
      progressPct: state.majorsWon >= 1 ? 100 : 0,
      done: state.majorsWon >= 1
    },
    {
      id: "money",
      label: "100k $ earned",
      detail: `${formatMoney(state.totalEarned)} / 100 000 $`,
      description: "Indépendance financière complète : fin des jobs alimentaires, voyages LAN internationaux et meilleur setup pro.",
      howTo: "Accumule salaires pro, cashprizes LAN/ESEA, sponsors et revenus de contenu.",
      reward: "Autonomie financière complète",
      progressPct: Math.min(100, Math.round((state.totalEarned / 100000) * 100)),
      done: state.totalEarned >= 100000
    },
    {
      id: "top20",
      label: "Top 20 HLTV",
      detail: top20Done ? "Classé Top 20" : "Non classé",
      description: "Objectif de prestige : figurer dans le classement officiel annuel des 20 meilleurs joueurs du monde.",
      howTo: "Maintiens un rating élevé en Tier 1 / Majors tout au long de l'année.",
      reward: "Statut Superstar HLTV",
      progressPct: top20Done ? 100 : 0,
      done: top20Done,
      optional: true
    }
  ];
}

export function getCareerArchetype(state: PlayerState): { id: string; label: string; color: string } {
  if (state.banType || state.suspicion >= 90) {
    return { id: "infamous-cheater", label: "Infamous Cheater", color: "var(--red)" };
  }
  if (state.majorsWon >= 2) {
    return { id: "major-legend", label: "Major Legend", color: "var(--gold)" };
  }
  if ((state.betrayedTeams?.length ?? 0) >= 2) {
    return { id: "mercenary", label: "Mercenary", color: "#f97316" };
  }
  if (state.lansPlayed >= 10) {
    return { id: "lan-monster", label: "LAN Monster", color: "#38bdf8" };
  }
  if (state.role === "Lurker") {
    return { id: "lurk-demon", label: "Lurk Demon", color: "#a78bfa" };
  }
  if (state.stats.clutch >= 75) {
    return { id: "clutchmaster", label: "Clutchmaster", color: "var(--green)" };
  }
  return { id: "online-warrior", label: "Online Warrior", color: "var(--text-secondary)" };
}
