import { formatMoney, getFaceitLvl } from "../engine/utils";
import type { LangCode, PlayerState } from "../types/game";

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

export function getCareerObjectives(state: PlayerState, lang: LangCode = "fr"): CareerObjectiveDef[] {
  const isFr = lang === "fr";
  const lvl = getFaceitLvl(state.elo);
  const isMinor = state.age < 18;
  const top20Done = (state.awardsHistory ?? []).some((a) => a.rank !== null && a.rank <= 20);

  return [
    {
      id: "lvl10",
      label: "Faceit Lvl 10",
      detail: `LVL ${lvl} (${state.elo} Elo)`,
      description: isFr
        ? "Seuil d'élite pour être repéré par les Académies Élite, débloquer les Coachs payants et accéder aux qualifiers sérieux."
        : "Elite threshold to get scouted by top Academies, unlock paid Coaches, and enter serious qualifiers.",
      howTo: isFr
        ? "Enchaîne les victoires FACEIT et monte ton Aim/Sense jusqu'à 2 000 Elo."
        : "String together FACEIT wins and train Aim/Sense up to 2,000 Elo.",
      reward: isFr ? "Coachs & Qualifiers débloqués" : "Coaches & Qualifiers unlocked",
      progressPct: Math.min(100, Math.round((state.elo / 2000) * 100)),
      done: lvl >= 10
    },
    {
      id: "fiber",
      label: isFr ? "Fibre Optique" : "Fiber Internet",
      detail: state.internetTier >= 2 ? (isFr ? "Installée (< 15 ms)" : "Installed (< 15 ms)") : (isFr ? "Non installée" : "Not installed"),
      description: isMinor
        ? isFr
          ? "En tant que mineur, tu dois convaincre tes parents de passer à la fibre ou de déménager dans une zone éligible pour éliminer les lags."
          : "As a minor, convince your parents to upgrade to fiber internet or move to a fiber-ready area to eliminate lag."
        : isFr
          ? "Installe la fibre optique dans ton logement à tes frais pour obtenir un ping stable (< 20 ms) en match online et en scrim."
          : "Install fiber internet at your own place for a stable < 20 ms ping in online matches and scrims.",
      howTo: isMinor
        ? isFr
          ? "Fais un petit boulot mineur pour participer aux frais ou brille en LAN locale, puis achète la Fibre dans Setup PC."
          : "Take a minor side-job to help cover costs or shine at a local LAN, then buy Fiber in PC Setup."
        : isFr
          ? "Achète la mise à niveau Fibre Optique dans l'onglet Setup PC."
          : "Buy the Fiber upgrade inside the PC Setup tab.",
      reward: isFr ? "Ping stable + bonus Aim online" : "Stable ping + online Aim bonus",
      progressPct: Math.min(100, Math.round((state.internetTier / 2) * 100)),
      done: state.internetTier >= 2
    },
    {
      id: "fans",
      label: "50k+ Fans",
      detail: `${state.fans.toLocaleString(isFr ? "fr-FR" : "en-US")} / 50,000`,
      description: isFr
        ? "Une vraie fanbase te rend indispensable pour les structures : meilleurs sponsors, revenus Twitch/YouTube et levier de négo."
        : "A real fanbase makes orgs chase you: better sponsors, higher Twitch/YouTube income, and +15% contract leverage.",
      howTo: isFr
        ? "Publie des vidéos, streame sur Twitch, réponds sur 𝕏 Pulse et brille en tournoi."
        : "Upload videos, stream on Twitch, reply on 𝕏 Pulse, and perform in tournaments.",
      reward: isFr ? "Sponsors majeurs & négo +15%" : "Major sponsors & +15% salary leverage",
      progressPct: Math.min(100, Math.round((state.fans / 50000) * 100)),
      done: state.fans >= 50000
    },
    {
      id: "major",
      label: "Major Winner",
      detail: `${state.majorsWon} Major(s)`,
      description: isFr
        ? "Le graal absolu de Counter-Strike (Valve / HLTV). Inscrit ton nom dans l'histoire et débloque les royalties de Sticker Major."
        : "The ultimate Counter-Strike trophy (Valve / HLTV). Cements your legacy and unlocks Major Sticker royalties.",
      howTo: isFr
        ? "Atteins le Tier 1, qualifie-toi via RMR/VRS et remporte les playoffs du Major."
        : "Reach Tier 1, qualify through RMR/VRS, and win the Major playoffs.",
      reward: isFr ? "+1 200 Legacy & Sticker Major" : "+1,200 Legacy & Major Sticker",
      progressPct: state.majorsWon >= 1 ? 100 : 0,
      done: state.majorsWon >= 1
    },
    {
      id: "money",
      label: isFr ? "100k $ gagnés" : "$100k Earned",
      detail: `${formatMoney(state.totalEarned)} / $100,000`,
      description: isFr
        ? "Indépendance financière complète : fin des jobs alimentaires, voyages LAN internationaux et meilleur setup pro."
        : "Full financial independence: quit day jobs, fund international LAN travel, and afford top-tier pro gear.",
      howTo: isFr
        ? "Accumule salaires pro, cashprizes LAN/ESEA, sponsors et revenus de contenu."
        : "Stack pro salaries, LAN/ESEA prize money, sponsors, and content revenue.",
      reward: isFr ? "Autonomie financière complète" : "Full financial independence",
      progressPct: Math.min(100, Math.round((state.totalEarned / 100000) * 100)),
      done: state.totalEarned >= 100000
    },
    {
      id: "top20",
      label: "Top 20 HLTV",
      detail: top20Done ? (isFr ? "Classé Top 20" : "Ranked Top 20") : (isFr ? "Non classé" : "Unranked"),
      description: isFr
        ? "Objectif de prestige : figurer dans le classement officiel annuel des 20 meilleurs joueurs du monde."
        : "Prestige milestone: make the official yearly HLTV Top 20 Players of the Year list.",
      howTo: isFr
        ? "Maintiens un rating élevé en Tier 1 / Majors tout au long de l'année."
        : "Maintain a high rating in Tier 1 events and Majors throughout the year.",
      reward: isFr ? "Statut Superstar HLTV" : "HLTV Superstar status",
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
