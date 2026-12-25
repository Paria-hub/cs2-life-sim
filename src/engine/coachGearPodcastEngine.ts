import type { PlayerState, SocialPost } from "../types/game";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, getCareerRating } from "./utils";

export type GearSponsorId = "zowie" | "logitech" | "razer" | "wooting";

export interface GearSponsorDef {
  id: GearSponsorId;
  name: string;
  minElo: number;
  minSubs: number;
  monthlyPay: number;
  majorBonus: number;
  statKey: "aim" | "sense" | "clutch";
  statBonus: number;
}

export const GEAR_SPONSORS: readonly GearSponsorDef[] = [
  { id: "zowie", name: "ZOWIE BenQ", minElo: 1800, minSubs: 200, monthlyPay: 350, majorBonus: 2500, statKey: "aim", statBonus: 2 },
  { id: "logitech", name: "Logitech G", minElo: 2100, minSubs: 500, monthlyPay: 650, majorBonus: 4500, statKey: "sense", statBonus: 2 },
  { id: "razer", name: "Razer Esports", minElo: 2300, minSubs: 1200, monthlyPay: 950, majorBonus: 6500, statKey: "clutch", statBonus: 2 },
  { id: "wooting", name: "Wooting", minElo: 2500, minSubs: 2500, monthlyPay: 1400, majorBonus: 9000, statKey: "aim", statBonus: 3 }
];

/**
 * LOT AL — Sign & tick Gear Sponsor Contracts (Zowie / Logitech / Razer / Wooting).
 */
export function signGearSponsor(
  state: PlayerState,
  id: GearSponsorId
): { ok: boolean; next: PlayerState; msg: string } {
  const def = GEAR_SPONSORS.find((g) => g.id === id);
  if (!def) return { ok: false, next: state, msg: "Sponsor introuvable." };
  const totalSubs = state.ytSubs + state.twitchSubs;
  if (state.elo < def.minElo) {
    return { ok: false, next: state, msg: `${def.minElo} Elo requis pour ${def.name}.` };
  }
  if (totalSubs < def.minSubs) {
    return { ok: false, next: state, msg: `${def.minSubs} abonnés Twitch/YT requis.` };
  }
  const claimed = state.gearSponsorClaimed ?? [];
  const alreadyClaimedBonus = claimed.includes(def.id);
  return {
    ok: true,
    next: {
      ...state,
      stats: alreadyClaimedBonus
        ? state.stats
        : {
            ...state.stats,
            [def.statKey]: clamp(state.stats[def.statKey] + def.statBonus)
          },
      gearSponsorClaimed: alreadyClaimedBonus ? claimed : [...claimed, def.id],
      gearSponsor: {
        id: def.id,
        name: def.name,
        monthlyPay: def.monthlyPay,
        majorBonus: def.majorBonus
      }
    },
    msg: `🖱️ Contrat équipementier signé : ${def.name} (+$${def.monthlyPay}/mois${alreadyClaimedBonus ? "" : `, +${def.statBonus} ${def.statKey}`})`
  };
}

export function tickGearSponsorMonthly(state: PlayerState): { next: PlayerState; log: string | null } {
  const gs = state.gearSponsor;
  if (!gs) return { next: state, log: null };
  const nextMoney = Math.round((state.money + gs.monthlyPay) * 100) / 100;
  return {
    next: {
      ...state,
      money: nextMoney,
      totalEarned: Math.round((state.totalEarned + gs.monthlyPay) * 100) / 100
    },
    log: `🖱️ Sponsor ${gs.name} : +$${gs.monthlyPay} versés`
  };
}

/**
 * LOT AM — HLTV Confirmed Podcast & Talk-Show.
 */
export function appearOnPodcast(
  state: PlayerState,
  stance: "diplomat" | "analyst" | "trashtalk"
): { ok: boolean; next: PlayerState; msg: string } {
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.podcastMonthKey === mk) {
    return { ok: false, next: state, msg: "Tu es déjà passé dans HLTV Confirmed ce mois-ci." };
  }
  const repDelta = stance === "diplomat" ? 3 : stance === "analyst" ? 4 : -2;
  const fanGain = stance === "trashtalk" ? 750 : stance === "analyst" ? 420 : 280;
  const quote =
    stance === "diplomat"
      ? "Respect total pour la scène, on travaille dur pour le prochain Major."
      : stance === "analyst"
        ? "Le veto et l'économie T-side décident de 70 % des BO3 actuels."
        : "Beaucoup d'équipes Top 10 sont surcotées en LAN, on va le prouver.";

  const post: SocialPost = {
    id: `pod-${mk}-${state.matchesPlayed}`,
    author: "HLTV Confirmed",
    handle: "@HLTVconfirmed",
    role: "journalist",
    verified: true,
    category: stance === "trashtalk" ? "drama" : "goat",
    text: `🎙️ ${state.name} dans HLTV Confirmed : « ${quote} » (+${fanGain} fans)`,
    likes: stance === "trashtalk" ? 890 : 460,
    retweets: stance === "trashtalk" ? 210 : 85,
    date: `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`
  };

  return {
    ok: true,
    next: {
      ...state,
      podcastMonthKey: mk,
      fans: state.fans + fanGain,
      stats: { ...state.stats, rep: clamp(state.stats.rep + repDelta) },
      socialFeed: appendSocialPosts(state.socialFeed, [post])
    },
    msg: `🎙️ Passage HLTV Confirmed (${stance}) : +${fanGain} fans, ${repDelta >= 0 ? `+${repDelta}` : repDelta} Rép`
  };
}

/**
 * LOT AK — Head Coach Tactical Prep Session.
 */
export function runHeadCoachPrep(state: PlayerState): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.isCoach) return { ok: false, next: state, msg: "Réservé au rôle Head Coach." };
  if (state.ap < 1) return { ok: false, next: state, msg: "1 AP requis." };
  const gain = 140;
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      pracLevel: clamp(state.pracLevel + 8),
      money: Math.round((state.money + gain) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + gain) * 100) / 100,
      stats: { ...state.stats, sense: clamp(state.stats.sense + 2), mental: clamp(state.stats.mental + 1) }
    },
    msg: `🧠 Session Head Coach : +8% PRAC, +2 Sense, +$${gain} honoraires`
  };
}

/**
 * LOT AN — Career Comparator Share Code & Realism+ Badge.
 */
export interface CareerCompareSnapshot {
  name: string;
  year: number;
  elo: number;
  rating: number;
  majors: number;
  mvps: number;
  difficulty: "normal" | "hard";
  seed: string;
}

export function buildCareerCompareCode(state: PlayerState): string {
  const snap: CareerCompareSnapshot = {
    name: state.name,
    year: state.year,
    elo: state.elo,
    rating: getCareerRating(state),
    majors: state.majorsWon,
    mvps: state.mvps,
    difficulty: state.difficulty,
    seed: state.runSeed ?? "CS2-STD"
  };
  return JSON.stringify(snap);
}

export function parseCareerCompareCode(raw: string): CareerCompareSnapshot | null {
  try {
    const p = JSON.parse(raw.trim()) as Partial<CareerCompareSnapshot>;
    if (!p || typeof p.name !== "string" || typeof p.elo !== "number" || typeof p.rating !== "number") {
      return null;
    }
    return {
      name: p.name,
      year: typeof p.year === "number" ? p.year : 2027,
      elo: p.elo,
      rating: p.rating,
      majors: typeof p.majors === "number" ? p.majors : 0,
      mvps: typeof p.mvps === "number" ? p.mvps : 0,
      difficulty: p.difficulty === "hard" ? "hard" : "normal",
      seed: typeof p.seed === "string" ? p.seed : "CS2-STD"
    };
  } catch {
    return null;
  }
}
