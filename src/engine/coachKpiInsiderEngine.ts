import { getEraTeams, isRealHltvPro, PRO_PLAYERS } from "../data/gameData";
import type { PlayerState, RoleId, SocialPost } from "../types/game";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp } from "./utils";

export type CoachKpi = NonNullable<PlayerState["coachKpi"]>;
export type InsiderLeak = NonNullable<PlayerState["insiderLeaks"]>[number];
export type WorkshopMapId = "aim_botz" | "yprac_prefire" | "refrag_utility" | "fast_aim_reflex";

export interface WorkshopMapDef {
  id: WorkshopMapId;
  name: string;
  author: string;
  bestRoles: ReadonlyArray<RoleId | "Coach">;
  primaryStat: "aim" | "sense" | "clutch";
  secondaryStat: "aim" | "sense" | "mental";
}

export const WORKSHOP_MAPS: readonly WorkshopMapDef[] = [
  { id: "aim_botz", name: "Aim_Botz", author: "Ulletical", bestRoles: ["AWPer", "Entry"], primaryStat: "aim", secondaryStat: "sense" },
  { id: "yprac_prefire", name: "Yprac Prefire", author: "Yesber", bestRoles: ["Entry", "Lurker"], primaryStat: "sense", secondaryStat: "aim" },
  { id: "refrag_utility", name: "Refrag Utility", author: "Refrag", bestRoles: ["IGL", "Support", "Coach"], primaryStat: "sense", secondaryStat: "mental" },
  { id: "fast_aim_reflex", name: "Fast Aim / Reflex", author: "yolokas", bestRoles: ["AWPer", "Lurker"], primaryStat: "clutch", secondaryStat: "aim" }
];

export function getWorkshopTier(reps: number): { label: string; nextAt: number | null; color: string } {
  if (reps >= 120) return { label: "Global", nextAt: null, color: "#facc15" };
  if (reps >= 60) return { label: "Gold", nextAt: 120, color: "#f59e0b" };
  if (reps >= 25) return { label: "Silver", nextAt: 60, color: "#cbd5e1" };
  return { label: "Bronze", nextAt: 25, color: "#d97706" };
}

function monthKeyOf(state: PlayerState): string {
  return `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
}

/**
 * LOT AC — Monthly Coach KPI Goal under Pro contract.
 */
export function generateMonthlyCoachKpi(state: PlayerState): CoachKpi | null {
  if (!state.contract) return null;
  const mk = monthKeyOf(state);
  const seed = (state.year * 13 + state.month + state.contract.tier) % 4;
  const kind: CoachKpi["kind"] = seed === 0 ? "rating" : seed === 1 ? "matches" : seed === 2 ? "prac" : "wins";
  const target =
    kind === "rating"
      ? state.contract.tier === 1 ? 1.12 : 1.05
      : kind === "matches"
        ? 3
        : kind === "prac"
          ? 80
          : 2;
  const rewardCash = state.contract.tier === 1 ? 900 : state.contract.tier === 2 ? 420 : 180;
  return {
    id: `kpi-${mk}-${kind}`,
    monthKey: mk,
    kind,
    target,
    startMatches: state.matchesPlayed,
    startWins: state.wins,
    startRatingSum: state.ratingSum,
    rewardCash,
    trustDelta: 8,
    status: "active"
  };
}

export function getCoachKpiProgress(state: PlayerState): { current: number; target: number; met: boolean } | null {
  const kpi = state.coachKpi;
  if (!kpi) return null;
  if (kpi.kind === "matches") {
    const cur = Math.max(0, state.matchesPlayed - kpi.startMatches);
    return { current: cur, target: kpi.target, met: cur >= kpi.target };
  }
  if (kpi.kind === "wins") {
    const cur = Math.max(0, state.wins - kpi.startWins);
    return { current: cur, target: kpi.target, met: cur >= kpi.target };
  }
  if (kpi.kind === "prac") {
    return { current: state.pracLevel, target: kpi.target, met: state.pracLevel >= kpi.target };
  }
  const played = Math.max(0, state.matchesPlayed - kpi.startMatches);
  const avg = played > 0 ? Math.round(((state.ratingSum - kpi.startRatingSum) / played) * 100) / 100 : 0;
  return { current: avg, target: kpi.target, met: played > 0 && avg >= kpi.target };
}

export function evaluateCoachKpiMonthly(state: PlayerState): { next: PlayerState; log: string | null } {
  if (!state.contract) {
    return { next: state.coachKpi ? { ...state, coachKpi: null } : state, log: null };
  }
  const kpi = state.coachKpi;
  if (!kpi) {
    return { next: { ...state, coachKpi: generateMonthlyCoachKpi(state) }, log: null };
  }
  const prog = getCoachKpiProgress(state);
  const met = Boolean(prog?.met);
  const nextMoney = met ? Math.round((state.money + kpi.rewardCash) * 100) / 100 : state.money;
  const nextRep = clamp(state.stats.rep + (met ? kpi.trustDelta : -8));
  const nextBenched = !met && nextRep <= 15 ? true : state.contract.benched;
  const nextKpi = generateMonthlyCoachKpi(state);
  return {
    next: {
      ...state,
      money: nextMoney,
      stats: { ...state.stats, rep: nextRep },
      contract: { ...state.contract, benched: nextBenched },
      coachKpi: nextKpi
    },
    log: met
      ? `📋 KPI Coach réussi (+$${kpi.rewardCash}, Rép ${nextRep}/100)`
      : `📋 KPI Coach manqué (Rép ${nextRep}/100${nextBenched ? " — Bench !" : ""})`
  };
}

export function canPublishInsiderLeak(state: PlayerState): { ok: boolean; reason: string } {
  if (state.contract || state.fans >= 1500 || state.elo >= 2000) return { ok: true, reason: "" };
  return { ok: false, reason: "Pro OU ≥ 1 500 fans OU ≥ 2 000 Elo requis." };
}

/**
 * LOT AD — Insider / Esports Journalist Leaks on X Pulse.
 */
export function generateInsiderLeakChoices(
  state: PlayerState
): Array<{ id: string; headline: string; targetTeam: string; targetPlayer: string; confidence: "verified" | "risky" }> {
  const teams = getEraTeams(state.year).filter((t) => t.tier <= 2);
  const pros = PRO_PLAYERS.filter((p) => isRealHltvPro(p) && state.year >= p.eraStart && state.year <= p.eraEnd);
  const rosters = state.worldState?.rosters;
  const findTeam = (playerName: string, fallback: string) => {
    if (rosters) {
      for (const [tm, list] of Object.entries(rosters)) {
        if (list.some((m) => m.name.toLowerCase() === playerName.toLowerCase())) return tm;
      }
    }
    return fallback;
  };
  const p1 = pros[0] ?? { name: "ZywOo", team: "Team Vitality" };
  const p1Team = findTeam(p1.name, p1.team);
  const t1 = teams.find((t) => t.name !== p1Team)?.name ?? "NAVI";
  const p2 = pros.find((p) => p.name !== p1.name) ?? pros[1] ?? { name: "NiKo", team: "Falcons" };
  const p2Team = findTeam(p2.name, p2.team);
  const t2 = teams.find((t) => t.name !== p2Team && t.name !== t1)?.name ?? teams.find((t) => t.name !== p2Team)?.name ?? "G2 Esports";
  const mk = monthKeyOf(state);
  return [
    {
      id: `leak-${mk}-v`,
      headline: `Sources confirm ${t1} in advanced talks with ${p1.name} ahead of next roster lock.`,
      targetTeam: t1,
      targetPlayer: p1.name,
      confidence: "verified"
    },
    {
      id: `leak-${mk}-r`,
      headline: `BOMBSHELL: ${p2.name} considering shock buyout move to ${t2} — deal could collapse.`,
      targetTeam: t2,
      targetPlayer: p2.name,
      confidence: "risky"
    }
  ];
}

export function publishInsiderLeak(
  state: PlayerState,
  choice: { id: string; headline: string; targetTeam: string; targetPlayer: string; confidence: "verified" | "risky" }
): { ok: boolean; next: PlayerState; msg: string } {
  const mk = monthKeyOf(state);
  const existing = state.insiderLeaks ?? [];
  if (existing.some((l) => l.monthKey === mk)) {
    return { ok: false, next: state, msg: "Tu as déjà publié un leak ce mois-ci." };
  }
  const newLeak: InsiderLeak = { ...choice, monthKey: mk, status: "pending" };
  const post: SocialPost = {
    id: `post-${choice.id}`,
    author: state.name,
    handle: `@${state.name.toLowerCase().replace(/[^a-z0-9]/g, "")}_cs`,
    role: "insider",
    verified: (state.insiderCredibility ?? 50) >= 65,
    category: "mercato",
    text: `🚨 [INSIDER] ${choice.headline}`,
    likes: choice.confidence === "risky" ? 420 : 260,
    retweets: choice.confidence === "risky" ? 95 : 52,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };
  return {
    ok: true,
    next: {
      ...state,
      insiderCredibility: state.insiderCredibility ?? 50,
      insiderLeaks: [newLeak, ...existing].slice(0, 12),
      socialFeed: appendSocialPosts(state.socialFeed, [post])
    },
    msg: `Leak publié sur 𝕏 Pulse (${choice.confidence}). Verdict le mois prochain !`
  };
}

export function resolveInsiderLeaksMonthly(state: PlayerState, rollFn = Math.random): { next: PlayerState; log: string | null } {
  const leaks = state.insiderLeaks ?? [];
  const pending = leaks.filter((l) => l.status === "pending");
  if (pending.length === 0) return { next: state, log: null };

  let cred = state.insiderCredibility ?? 50;
  let fans = state.fans;
  let rep = state.stats.rep;
  const extraPosts: SocialPost[] = [];
  let confirmedCount = 0;
  let bustedCount = 0;

  const updated = leaks.map((l) => {
    if (l.status !== "pending") return l;
    const hit = rollFn() < (l.confidence === "verified" ? 0.78 : 0.48);
    if (hit) {
      confirmedCount += 1;
      const credGain = l.confidence === "risky" ? 16 : 9;
      const fanGain = l.confidence === "risky" ? 950 : 450;
      cred = clamp(cred + credGain, 0, 100);
      fans += fanGain;
      rep = clamp(rep + 4);
      extraPosts.push({
        id: `res-${l.id}`,
        author: "HLTV Confirmed",
        handle: "@HLTVorg",
        role: "journalist",
        verified: true,
        category: "mercato",
        text: `✅ Leak confirmé : ${l.targetPlayer} ↔ ${l.targetTeam}. Crédit à @${state.name} (+${fanGain} fans).`,
        likes: 640,
        retweets: 140,
        date: `1/${String(state.month + 1).padStart(2, "0")}/${state.year}`
      });
      return { ...l, status: "confirmed" as const };
    }
    bustedCount += 1;
    cred = clamp(cred - 12, 0, 100);
    rep = clamp(rep - 5);
    extraPosts.push({
      id: `res-${l.id}`,
      author: l.targetPlayer,
      handle: `@${l.targetPlayer.toLowerCase()}`,
      role: "hater",
      verified: true,
      category: "drama",
      text: `❌ Fake news total @${state.name}, arrête d'inventer des rumeurs sur ${l.targetTeam}.`,
      likes: 510,
      retweets: 110,
      date: `1/${String(state.month + 1).padStart(2, "0")}/${state.year}`
    });
    return { ...l, status: "busted" as const };
  });

  return {
    next: {
      ...state,
      insiderCredibility: cred,
      fans,
      stats: { ...state.stats, rep },
      insiderLeaks: updated,
      socialFeed: appendSocialPosts(state.socialFeed, extraPosts)
    },
    log: confirmedCount > 0
      ? `📰 Insider : ${confirmedCount} leak(s) confirmé(s) (Crédibilité ${cred}%)`
      : `📰 Insider : ${bustedCount} rumeur(s) démentie(s) (Crédibilité ${cred}%)`
  };
}

/**
 * LOT AE — Role-Specialized Workshop Map Training.
 */
export function trainWorkshopMap(
  state: PlayerState,
  mapId: WorkshopMapId
): { ok: boolean; next: PlayerState; msg: string } {
  if (state.ap <= 0) return { ok: false, next: state, msg: "Plus d'AP aujourd'hui." };
  if (state.stats.energy < 14) return { ok: false, next: state, msg: "Énergie insuffisante (< 14)." };
  const def = WORKSHOP_MAPS.find((m) => m.id === mapId);
  if (!def) return { ok: false, next: state, msg: "Map Workshop introuvable." };

  const prevReps = state.workshopProgress?.[mapId] ?? 0;
  const nextReps = prevReps + 5;
  const roleMatched = def.bestRoles.includes(state.role);
  const primaryGain = roleMatched ? 3 : 2;
  const secondaryGain = roleMatched ? 2 : 1;

  const nextStats = {
    ...state.stats,
    energy: clamp(state.stats.energy - 14),
    [def.primaryStat]: clamp(state.stats[def.primaryStat] + primaryGain),
    [def.secondaryStat]: clamp(state.stats[def.secondaryStat] + secondaryGain)
  };
  const nextTier = getWorkshopTier(nextReps);

  return {
    ok: true,
    next: {
      ...state,
      ap: Math.max(0, state.ap - 1),
      pracLevel: clamp(state.pracLevel + (roleMatched ? 4 : 2)),
      stats: nextStats,
      workshopProgress: {
        ...(state.workshopProgress ?? {}),
        [mapId]: nextReps
      }
    },
    msg: `🎯 ${def.name} (${nextTier.label} • ${nextReps} reps)${roleMatched ? " ★ Bonus Rôle" : ""}`
  };
}
