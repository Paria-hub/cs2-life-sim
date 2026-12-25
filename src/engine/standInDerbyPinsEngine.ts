import { getFullYearEvents } from "../data/eventCalendar";
import { getEraTeams, isRealHltvPro, PRO_PLAYERS, TIER_CONTRACT_RULES } from "../data/gameData";
import { getPlayerSnapshotForYear, resolvePlayerEraState } from "../data/teamHistory";
import { stepSeededRng, randIntWithRng } from "./seedRngEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, getCareerRating, getEraScaledSalaryRange } from "./utils";
import type { PlayerState, SocialPost } from "../types/game";

// ── LOT CV — Emergency Stand-In T1/Major Engine ──────────────────────────────
export function rollStandInOffer(state: PlayerState): { ok: boolean; next: PlayerState; msg: string } {
  if (state.banType || state.ended) return { ok: false, next: state, msg: "Carrière terminée." };
  if (state.elo < 2800) return { ok: false, next: state, msg: "2800+ Elo FACEIT requis (T2/T3) • 3100+ Elo pour un Stand-in T1." };
  if (state.contract && state.contract.tier === 1) {
    return { ok: false, next: state, msg: "Tu es déjà sous contrat Tier 1 !" };
  }
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.pendingStandIn?.monthKey === mk || state.lastStandInMonthKey === mk) {
    return { ok: false, next: state, msg: "Appel Stand-in déjà reçu ce mois-ci." };
  }

  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.month * 17 + 41);
  const isT1Eligible = state.elo >= 3100;
  const poolTeams = getEraTeams(state.year).filter(
    (t) => (isT1Eligible ? t.tier === 1 : t.tier >= 2) && t.name !== state.contract?.teamName
  );
  const pickedTeam = poolTeams[randIntWithRng(rng, 0, Math.max(0, poolTeams.length - 1))]?.name ?? (isT1Eligible ? "Team Vitality" : "Mix T2");
  const evPool = getFullYearEvents(state.year).filter((e) => (isT1Eligible ? e.category === "stier" || e.category === "major" : e.category === "stier" || e.category === "stage"));
  const pickedEvent = evPool[randIntWithRng(rng, 0, Math.max(0, evPool.length - 1))]?.name ?? `IEM ${state.year}`;

  return {
    ok: true,
    next: {
      ...state,
      lastStandInMonthKey: mk,
      pendingStandIn: { teamName: pickedTeam, eventName: pickedEvent, monthKey: mk }
    },
    msg: `🚨 Appel d'urgence Stand-in ${isT1Eligible ? "T1" : "T2/T3"} : ${pickedTeam} t'invite pour ${pickedEvent} !`
  };
}

export function resolveStandInTournament(
  state: PlayerState,
  style: "disciplined" | "carry"
): { ok: boolean; next: PlayerState; wonTitle: boolean; msg: string } {
  const offer = state.pendingStandIn;
  if (!offer) return { ok: false, next: state, wonTitle: false, msg: "Aucun appel Stand-in actif." };
  if (state.ap < 1) return { ok: false, next: state, wonTitle: false, msg: "1 AP requis." };

  const rng = stepSeededRng(state.runSeed, (state.rngStep ?? 0) + state.matchesPlayed * 11 + 77);
  const careerR = getCareerRating(state);
  const winProb = clamp(
    0.34 + (careerR - 1.0) * 0.45 + (state.stats.sense - 50) * 0.003 + (style === "carry" ? 0.06 : 0.02),
    0.2,
    0.82
  );
  const wonTitle = rng() < winProb;
  const rating = Number((wonTitle ? 1.18 + rng() * 0.22 : 0.94 + rng() * 0.18).toFixed(2));
  const prize = wonTitle ? 6500 : 1400;
  const fansDelta = wonTitle ? 4500 : 900;
  const repDelta = wonTitle ? 10 : 3;

  const pickedTeamDef = getEraTeams(state.year).find((t) => t.name === offer.teamName);
  const teamTier = (pickedTeamDef?.tier ?? 2) as 1 | 2 | 3;
  const tierRule = TIER_CONTRACT_RULES[teamTier];
  const eraRange = getEraScaledSalaryRange(tierRule.salaryRange, state.year);
  const directOffer =
    wonTitle && pickedTeamDef
      ? {
          teamName: pickedTeamDef.name,
          tier: teamTier,
          country: pickedTeamDef.country,
          salary: clamp(Math.round((eraRange[0] + eraRange[1]) * 0.6), eraRange[0], eraRange[1]),
          months: 12,
          expiresMonthKey: `${state.year}-${String(state.month + 1).padStart(2, "0")}`
        }
      : state.incomingOffer;

  let nextState: PlayerState = {
    ...state,
    ap: state.ap - 1,
    rngStep: (state.rngStep ?? 0) + 1,
    pendingStandIn: null,
    lastStandInMonthKey: offer.monthKey,
    standInChampionCount: (state.standInChampionCount ?? 0) + (wonTitle ? 1 : 0),
    sTierWins: state.sTierWins + (wonTitle && teamTier === 1 ? 1 : 0),
    money: Math.round((state.money + prize) * 100) / 100,
    totalEarned: Math.round((state.totalEarned + prize) * 100) / 100,
    fans: state.fans + fansDelta,
    incomingOffer: directOffer,
    stats: {
      ...state.stats,
      rep: clamp(state.stats.rep + repDelta),
      energy: clamp(state.stats.energy - 14)
    }
  };

  if (wonTitle) {
    nextState = recordCareerHighlight(nextState, {
      kind: "Stand-in Champion",
      label: `🦸 Stand-in Trophy (${offer.teamName} • ${offer.eventName})`,
      rating,
      year: state.year
    });
  }

  return {
    ok: true,
    next: nextState,
    wonTitle,
    msg: wonTitle
      ? `🦸 STAND-IN CHAMPION avec ${offer.teamName} (${offer.eventName}) ! +$${prize}, +${repDelta} Rép, offre T${teamTier} reçue !`
      : `Stand-in honorable avec ${offer.teamName} (${rating} R • +$${prize}, +${fansDelta} fans)`
  };
}

// ── LOT CW — Historical Era Team Derbies & Classicos ─────────────────────────
export interface DerbyMatchupDef {
  id: string;
  teamA: string;
  teamB: string;
  label: string;
  minYear: number;
  maxYear: number;
}

export const ERA_DERBIES: readonly DerbyMatchupDef[] = [
  { id: "nip_fnatic", teamA: "Ninjas in Pyjamas", teamB: "FNATIC", label: "Swedish Classico (NiP vs FNATIC)", minYear: 2013, maxYear: 2017 },
  { id: "vg_nip", teamA: "VeryGames", teamB: "Ninjas in Pyjamas", label: "Classic FR-SE Rivalry", minYear: 2013, maxYear: 2015 },
  { id: "astralis_liquid", teamA: "Astralis", teamB: "Team Liquid", label: "Grand Slam Duel (Astralis vs Liquid)", minYear: 2018, maxYear: 2020 },
  { id: "navi_faze", teamA: "NAVI", teamB: "FaZe Clan", label: "El Classico CS (NAVI vs FaZe)", minYear: 2020, maxYear: 2035 },
  { id: "g2_navi", teamA: "G2 Esports", teamB: "NAVI", label: "NiKo vs s1mple Rivalry", minYear: 2021, maxYear: 2035 },
  { id: "vitality_spirit", teamA: "Team Vitality", teamB: "Team Spirit", label: "New Era Clash (Vitality vs Spirit)", minYear: 2024, maxYear: 2035 }
];

export function findActiveDerby(
  playerTeam: string | undefined,
  opponentTeam: string | undefined,
  year: number
): DerbyMatchupDef | null {
  if (!playerTeam || !opponentTeam) return null;
  return (
    ERA_DERBIES.find(
      (d) =>
        year >= d.minYear &&
        year <= d.maxYear &&
        ((d.teamA === playerTeam && d.teamB === opponentTeam) ||
          (d.teamB === playerTeam && d.teamA === opponentTeam))
    ) ?? null
  );
}

export function getDerbyRivalForTeam(teamName: string | undefined, year: number): string | null {
  if (!teamName) return null;
  const hit = ERA_DERBIES.find((d) => year >= d.minYear && year <= d.maxYear && (d.teamA === teamName || d.teamB === teamName));
  if (!hit) return null;
  return hit.teamA === teamName ? hit.teamB : hit.teamA;
}

export function applyDerbyOutcome(state: PlayerState, derbyLabel: string, won: boolean): PlayerState {
  const post: SocialPost = {
    id: `derby-${state.year}-${state.month}-${state.matchesPlayed}-${state.fans}-${state.seasonDerbyWins ?? 0}`,
    author: "HLTV Confirmed",
    handle: "@HLTVorg",
    role: "journalist",
    verified: true,
    category: "results",
    text: won
      ? `🔥 CLASSICO REMPORTÉ : ${state.name} brille lors du derby ${derbyLabel} (Fanbase ×2) !`
      : `⚔️ Derby intense sur ${derbyLabel} — défaite courte pour ${state.name}.`,
    likes: won ? 1450 : 620,
    retweets: won ? 310 : 95,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };
  const socialFeed = appendSocialPosts(state.socialFeed, [post]);
  return {
    ...state,
    socialFeed,
    seasonDerbyWins: (state.seasonDerbyWins ?? 0) + (won ? 1 : 0),
    fans: state.fans + (won ? 1800 : 300),
    stats: { ...state.stats, rep: clamp(state.stats.rep + (won ? 3 : 0)) }
  };
}

// ── LOT CX — Genuine Valve Pins, Role Comparator & Top 3 Highlights ──────────
export interface GenuinePinDef {
  id: string;
  name: string;
  icon: string;
  rarity: "rare" | "mythic" | "gold";
}

export const GENUINE_PIN_DEFS: readonly GenuinePinDef[] = [
  { id: "guardian_elite", name: "Genuine Guardian Elite", icon: "🛡️", rarity: "gold" },
  { id: "howl", name: "Genuine Howl Pin", icon: "🐺", rarity: "mythic" },
  { id: "dust2", name: "Genuine Dust II Pin", icon: "🏜️", rarity: "gold" },
  { id: "inferno", name: "Genuine Inferno Pin", icon: "🔥", rarity: "rare" },
  { id: "aces_high", name: "Genuine Aces High", icon: "♠️", rarity: "gold" },
  { id: "alyx", name: "Genuine Half-Life Alyx", icon: "🕶️", rarity: "mythic" }
];

export function openGenuinePinCapsule(
  state: PlayerState,
  customRng?: () => number
): { ok: boolean; next: PlayerState; pin?: GenuinePinDef; duplicateRefund?: number; msg: string } {
  const cost = 25;
  if (state.money < cost) return { ok: false, next: state, msg: "$25 requis pour une Capsule Genuine Pin." };
  const rng = customRng ?? stepSeededRng(state.runSeed, (state.rngStep ?? 0) + (state.genuinePins?.length ?? 0) * 7 + state.month);
  const picked = GENUINE_PIN_DEFS[randIntWithRng(rng, 0, GENUINE_PIN_DEFS.length - 1)]!;
  const owned = state.genuinePins ?? [];
  const isDup = owned.some((p) => p.id === picked.id);
  const refund = isDup ? 12 : 0;

  return {
    ok: true,
    pin: picked,
    duplicateRefund: refund,
    next: {
      ...state,
      rngStep: (state.rngStep ?? 0) + 1,
      money: Math.round((state.money - cost + refund) * 100) / 100,
      genuinePins: isDup ? owned : [...owned, picked],
      stats: { ...state.stats, rep: clamp(state.stats.rep + (isDup ? 0 : 1)) }
    },
    msg: isDup
      ? `${picked.icon} Doublon ${picked.name} recyclé (+$12 remboursés)`
      : `📌 Nouveau Pin obtenu : ${picked.icon} ${picked.name} !`
  };
}

export function getRoleHeadToHeadComparison(state: PlayerState): {
  role: string;
  legendName: string;
  legendFlag: string;
  legendTeam: string;
  legendRating: number;
  legendKd: number;
  legendMajors: number;
  playerRating: number;
  playerKd: number;
  playerMajors: number;
  beatsLegend: boolean;
} {
  const sameRoleEra = PRO_PLAYERS.filter(
    (p) => isRealHltvPro(p) && p.role === state.role && state.year >= p.eraStart && state.year <= p.eraEnd
  ).sort((a, b) => b.baseRating - a.baseRating);
  const legend = sameRoleEra[0] ?? PRO_PLAYERS.find((p) => isRealHltvPro(p) && p.role === state.role) ?? PRO_PLAYERS.find(isRealHltvPro) ?? PRO_PLAYERS[0]!;
  const playerRating = getCareerRating(state);
  const playerKd = Number(clamp(0.75 + (playerRating - 0.85) * 0.9, 0.65, 1.55).toFixed(2));
  const legendKd = Number(clamp(0.75 + (legend.baseRating - 0.85) * 0.9, 0.8, 1.48).toFixed(2));
  const legendMajors = getPlayerSnapshotForYear(legend.name, state.year, false).majors.length;
  const resolved = resolvePlayerEraState(legend.name, legend.team, state.year, (state.startYear ?? state.year) < 2027);
  const eraTeamNames = new Set(getEraTeams(state.year).map((t) => t.name));
  const fallbackHistoric = resolved.snapshot.timeline[resolved.snapshot.timeline.length - 1]?.team;
  const eraSafeTeam =
    eraTeamNames.has(resolved.displayTeam) || resolved.displayTeam === "OG"
      ? resolved.displayTeam
      : fallbackHistoric && eraTeamNames.has(fallbackHistoric)
        ? fallbackHistoric
        : "Free / Scène Pro";
  const legendTeam = resolved.retired ? `${eraSafeTeam} (Retraité)` : eraSafeTeam;
  return {
    role: state.role,
    legendName: legend.name,
    legendFlag: legend.flag,
    legendTeam,
    legendRating: legend.baseRating,
    legendKd,
    legendMajors,
    playerRating: Number(playerRating.toFixed(2)),
    playerKd,
    playerMajors: state.majorsWon,
    beatsLegend: playerRating > legend.baseRating
  };
}

export function recordCareerHighlight(
  state: PlayerState,
  entry: { kind: string; label: string; rating: number; year: number; map?: string }
): PlayerState {
  const prev = state.careerHighlights ?? [];
  const merged = [entry, ...prev.filter((h) => !(h.label === entry.label && h.year === entry.year))]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3);
  return {
    ...state,
    careerHighlights: merged
  };
}
