import { getLocalLansForPlayer } from "../data/tournamentsData";
import { calcTeamChemistry, getCareerRating, rand } from "./utils";
import type { CoachProposal, PlayerState } from "../types/game";

export function getEffectiveOrgTier(state: PlayerState): 0 | 3 | 2 | 1 {
  if (state.contract) return state.contract.tier;
  if (state.ownTeam) return state.ownTeam.tier;
  return 0;
}

export function getOrgTreasury(state: PlayerState): number {
  if (state.ownTeam?.org) return state.ownTeam.org.treasury;
  if (state.contract) {
    // Derived org reserve for players signed to an existing organization
    return (state.orgLedger ?? []).reduce((acc, e) => acc + e.amount, 0);
  }
  return (state.orgLedger ?? []).reduce((acc, e) => acc + e.amount, 0);
}

/**
 * Generates era-accurate Coach tournament proposals strictly gated by Tier:
 * - Solo / Amateur (0) & T3 (3): ZERO Major Open Qualifiers.
 * - T2 (2): Era-accurate Open/RMR/VRS Major Qualifier + A/B-Tier LANs.
 * - T1 (1): S-Tier LANs & Majors.
 */
export function generateCoachProposals(state: PlayerState): CoachProposal[] {
  const tier = getEffectiveOrgTier(state);
  const year = state.year;
  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${year}`;
  const out: CoachProposal[] = [];

  if (tier === 0 || tier === 3) {
    const lans = getLocalLansForPlayer(state.origin);
    const localPick = lans.find((l) => l.isLocal && l.level === "AMATEUR") ?? lans[0]!;
    out.push({
      id: `prop-${year}-${state.month}-loc`,
      eventName: localPick.name,
      location: localPick.city,
      country: localPick.flag,
      format: "LAN",
      tier: "AMATEUR",
      minReqLabel: localPick.isLocal ? "LAN locale (0 $ voyage)" : `Voyage ${localPick.travelCost} $`,
      entryFee: localPick.entryFee,
      travelCost: localPick.travelCost,
      prize: localPick.prize,
      fans: localPick.fans,
      winBonus: 5,
      status: "pending",
      createdAt: dateStr
    });
    out.push({
      id: `prop-${year}-${state.month}-esea`,
      eventName: tier === 3 ? "ESEA Main / Adv Qualifier" : "ESEA Open Cup",
      location: "Online EU",
      country: "🇪🇺",
      format: "ONLINE",
      tier: tier === 3 ? "T3" : "AMATEUR",
      minReqLabel: tier === 3 ? "Structure T3" : "Solo / Mix",
      entryFee: tier === 3 ? 40 : 20,
      travelCost: 0,
      prize: tier === 3 ? 2800 : 1100,
      fans: tier === 3 ? 1600 : 750,
      winBonus: 4,
      status: "pending",
      createdAt: dateStr
    });
  } else if (tier === 2) {
    const qualName =
      year <= 2017
        ? `Minor Championship Qualifier ${year}`
        : year <= 2024
          ? `RMR Closed Qualifier ${year}`
          : `Major VRS Qualifier ${year}`;
    out.push({
      id: `prop-${year}-${state.month}-qual`,
      eventName: qualName,
      location: year <= 2017 ? "Bucarest" : year <= 2024 ? "Copenhague" : "Online VRS",
      country: "🇪🇺",
      format: year >= 2025 ? "ONLINE" : "LAN",
      tier: "MAJOR_QUAL",
      minReqLabel: `Tier 2 • Ère ${year}`,
      entryFee: 0,
      travelCost: year >= 2025 ? 0 : 260,
      prize: 6500,
      fans: 4800,
      winBonus: 2,
      status: "pending",
      createdAt: dateStr
    });
    out.push({
      id: `prop-${year}-${state.month}-t2lan`,
      eventName: year <= 2016 ? "DreamHack Open" : "IEM Challenger LAN",
      location: "Jönköping",
      country: "🇸🇪",
      format: "LAN",
      tier: "T2",
      minReqLabel: "Tier 2 • LAN Offline",
      entryFee: 0,
      travelCost: 220,
      prize: 9000,
      fans: 5500,
      winBonus: 3,
      status: "pending",
      createdAt: dateStr
    });
  } else {
    // Tier 1: S-Tier & Majors
    const stierName = state.month < 6 ? `IEM Katowice ${year}` : `IEM Cologne ${year}`;
    out.push({
      id: `prop-${year}-${state.month}-stier`,
      eventName: stierName,
      location: state.month < 6 ? "Katowice" : "Cologne",
      country: state.month < 6 ? "🇵🇱" : "🇩🇪",
      format: "LAN",
      tier: "T1",
      minReqLabel: "Tier 1 • S-Tier Invitation",
      entryFee: 0,
      travelCost: 0,
      prize: 45000,
      fans: 18000,
      winBonus: 0,
      status: "pending",
      createdAt: dateStr
    });
    const majorName =
      year <= 2014
        ? `DreamHack Winter Major ${year}`
        : year <= 2018
          ? `ESL One Major ${year}`
          : year <= 2024
            ? `PGL Major ${year}`
            : `CS2 Major Championship ${year}`;
    out.push({
      id: `prop-${year}-${state.month}-maj`,
      eventName: majorName,
      location: "Arène Mondiale",
      country: "🌍",
      format: "LAN",
      tier: "MAJOR",
      minReqLabel: "Tier 1 • Major HLTV",
      entryFee: 0,
      travelCost: 0,
      prize: 120000,
      fans: 45000,
      winBonus: -3,
      status: "pending",
      createdAt: dateStr
    });
  }

  // Tiny deterministic-free variance tag check
  void rand;
  return out;
}

export interface TierObjective {
  id: string;
  label: string;
  current: string;
  target: string;
  done: boolean;
}

export function getTierObjectives(state: PlayerState): {
  currentTier: 0 | 3 | 2 | 1;
  nextTierLabel: string;
  objectives: TierObjective[];
  allDone: boolean;
  isSignedOrg: boolean;
} {
  const tier = getEffectiveOrgTier(state);
  const isSignedOrg = Boolean(state.contract);
  const rating = getCareerRating(state);
  const treasury = getOrgTreasury(state);
  const members = state.contract?.teammates ?? [];
  const chemistry = members.length > 0 ? calcTeamChemistry(members) : 60;
  const hasCoach = Boolean(state.activeCoachId || state.ownTeam?.coach);
  const localLans = Math.max(state.ownTeam?.localLanWins ?? 0, state.lansPlayed);
  const eseaWins = state.ownTeam?.eseaWins ?? Math.floor(state.wins / 4);

  if (tier === 0) {
    const objectives: TierObjective[] = [
      { id: "lans", label: "LANs locales disputées", current: `${localLans}`, target: "2", done: localLans >= 2 },
      { id: "coach", label: "Coach recruté", current: hasCoach ? "Oui" : "Non", target: "Oui", done: hasCoach },
      { id: "esea", label: "Victoires ESEA", current: `${eseaWins}`, target: "2", done: eseaWins >= 2 },
      { id: "chem", label: "Chimie d'équipe", current: `${chemistry}%`, target: "65%", done: chemistry >= 65 }
    ];
    return { currentTier: 0, nextTierLabel: "Montée Amateur → Tier 3", objectives, allDone: objectives.every((o) => o.done), isSignedOrg };
  }

  if (tier === 3) {
    const divOk = state.ownTeam ? ["Main", "Advanced", "Premier"].includes(state.ownTeam.eseaDiv) : state.eseaRankIdx >= 8;
    const t3Title = state.sTierWins >= 1 || localLans >= 3;
    const objectives: TierObjective[] = [
      { id: "div", label: isSignedOrg ? "Rang ESEA / Contrat" : "Division ESEA Main+", current: state.ownTeam?.eseaDiv ?? `Rang ${state.eseaRankIdx + 1}`, target: "Main+", done: divOk },
      { id: "title", label: "Titre T3 / Parcours LAN", current: `${state.sTierWins} / ${localLans}`, target: "1 titre ou 3 LAN", done: t3Title },
      { id: "cash", label: "Trésorerie structure", current: `${Math.round(treasury)} $`, target: "2 000 $", done: treasury >= 2000 },
      { id: "rating", label: "Rating carrière", current: rating.toFixed(2), target: "1.05", done: rating >= 1.05 }
    ];
    return { currentTier: 3, nextTierLabel: "Montée Tier 3 → Tier 2", objectives, allDone: objectives.every((o) => o.done), isSignedOrg };
  }

  if (tier === 2) {
    const top15 = state.contract?.isTop5 || (state.worldState?.teams[state.contract?.teamName ?? ""]?.rank ?? 99) <= 15;
    const trophies = state.sTierWins + state.majorsWon >= 2;
    const objectives: TierObjective[] = [
      { id: "top15", label: "Top 15 Mondial HLTV", current: top15 ? "Top 15 ✓" : "Hors Top 15", target: "≤ #15", done: top15 },
      { id: "trophies", label: "Trophées T2 / Qualif Major", current: `${state.sTierWins + state.majorsWon}`, target: "2", done: trophies },
      { id: "cash", label: "Trésorerie structure", current: `${Math.round(treasury)} $`, target: "10 000 $", done: treasury >= 10000 },
      { id: "rating", label: "Rating carrière", current: rating.toFixed(2), target: "1.12", done: rating >= 1.12 }
    ];
    return { currentTier: 2, nextTierLabel: "Montée Tier 2 → Tier 1", objectives, allDone: objectives.every((o) => o.done), isSignedOrg };
  }

  const objectives: TierObjective[] = [
    { id: "major", label: "Majors remportés", current: `${state.majorsWon}`, target: "1+", done: state.majorsWon >= 1 },
    { id: "stier", label: "Trophées S-Tier", current: `${state.sTierWins}`, target: "3+", done: state.sTierWins >= 3 },
    { id: "mvps", label: "Médailles MVP HLTV", current: `${state.mvps}`, target: "2+", done: state.mvps >= 2 },
    { id: "rating", label: "Rating carrière", current: rating.toFixed(2), target: "1.18", done: rating >= 1.18 }
  ];
  return { currentTier: 1, nextTierLabel: "Statut Élite Tier 1 (Dynastie)", objectives, allDone: objectives.every((o) => o.done), isSignedOrg };
}
