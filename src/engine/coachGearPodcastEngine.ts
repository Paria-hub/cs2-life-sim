import type { PlayerState, SocialPost } from "../types/game";
import { appendSocialPosts } from "./socialFeedEngine";
import { clamp, getCareerRating } from "./utils";

export type GearSponsorId = "zowie" | "logitech" | "razer" | "wooting";

export interface GearSponsorDef {
  id: GearSponsorId;
  name: string;
  minTier: 1 | 2 | 3;
  requireTop20OrT1?: boolean;
  requireStarter?: boolean;
  minSubs: number;
  monthlyPay: number;
  majorBonus: number;
  statKey: "aim" | "sense" | "clutch";
  statBonus: number;
}

export const GEAR_SPONSORS: readonly GearSponsorDef[] = [
  { id: "zowie", name: "ZOWIE BenQ", minTier: 3, minSubs: 25_000, monthlyPay: 350, majorBonus: 2500, statKey: "aim", statBonus: 2 },
  { id: "logitech", name: "Logitech G", minTier: 2, minSubs: 60_000, monthlyPay: 650, majorBonus: 4500, statKey: "sense", statBonus: 2 },
  { id: "razer", name: "Razer Esports", minTier: 1, requireTop20OrT1: true, minSubs: 120_000, monthlyPay: 950, majorBonus: 6500, statKey: "clutch", statBonus: 2 },
  { id: "wooting", name: "Wooting", minTier: 1, requireStarter: true, minSubs: 250_000, monthlyPay: 1400, majorBonus: 9000, statKey: "aim", statBonus: 3 }
];

export function canSignGearSponsor(state: PlayerState, def: GearSponsorDef): { ok: boolean; reason: string } {
  const totalSubs = (state.ytSubs ?? 0) + (state.twitchSubs ?? 0);
  const c = state.contract;
  const teamRank = c ? (state.worldState?.teams?.[c.teamName]?.rank ?? 99) : 99;
  const proOk = Boolean(
    c &&
      (def.requireStarter
        ? c.tier === 1 && !c.benched
        : def.requireTop20OrT1
          ? c.tier === 1 || teamRank <= 20
          : c.tier <= def.minTier)
  );
  const creatorOk = totalSubs >= def.minSubs;
  if (proOk || creatorOk) return { ok: true, reason: "" };
  const proLabel = def.requireStarter
    ? "Pro T1 titulaire"
    : def.requireTop20OrT1
      ? "Pro T1 / Top 20 HLTV"
      : `Pro T${def.minTier}+`;
  return { ok: false, reason: `${proLabel} OU ${Math.round(def.minSubs / 1000)}k abos YT/Twitch` };
}

/**
 * LOT AL — Sign & tick Gear Sponsor Contracts (Pro OR major creator).
 */
export function signGearSponsor(
  state: PlayerState,
  id: GearSponsorId
): { ok: boolean; next: PlayerState; msg: string } {
  const def = GEAR_SPONSORS.find((g) => g.id === id);
  if (!def) return { ok: false, next: state, msg: "Sponsor introuvable." };
  const elig = canSignGearSponsor(state, def);
  if (!elig.ok) {
    return { ok: false, next: state, msg: `${def.name} requiert : ${elig.reason}.` };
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

export function canAppearOnHltvConfirmed(state: PlayerState): { ok: boolean; reason: string } {
  const isProT1T2 = Boolean(state.contract && state.contract.tier <= 2);
  const isKnownGrinder = state.elo >= 2800 && state.fans >= 5000;
  if (isProT1T2 || isKnownGrinder) return { ok: true, reason: "" };
  return { ok: false, reason: "Pro T1/T2 OU ≥ 2 800 Elo + 5 000 fans" };
}

/**
 * LOT AM — HLTV Confirmed Podcast & Talk-Show (Pro T1/T2 OR recognized 2800+ Elo & 5k+ fans).
 */
export function appearOnPodcast(
  state: PlayerState,
  stance: "diplomat" | "analyst" | "trashtalk"
): { ok: boolean; next: PlayerState; msg: string } {
  const elig = canAppearOnHltvConfirmed(state);
  if (!elig.ok) {
    return { ok: false, next: state, msg: `HLTV Confirmed réservé : ${elig.reason}.` };
  }
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.podcastMonthKey === mk) {
    return { ok: false, next: state, msg: "Tu es déjà passé dans HLTV Confirmed ce mois-ci." };
  }
  const repDelta = stance === "diplomat" ? 3 : stance === "analyst" ? 4 : -2;
  const fanGain = stance === "trashtalk" ? 750 : stance === "analyst" ? 420 : 280;
  const isT1 = Boolean(state.contract && state.contract.tier === 1);
  const quote =
    stance === "diplomat"
      ? (isT1
          ? "Respect total pour la scène, on travaille dur pour le prochain Major."
          : "Respect total pour la scène, on continue de progresser étape par étape.")
      : stance === "analyst"
        ? "Le veto et l'économie T-side décident de 70 % des BO3 actuels."
        : (isT1
            ? "Beaucoup d'équipes Top 10 sont surcotées en LAN, on va le prouver."
            : "On mérite une chance contre le Top 20, on n'a peur de personne.");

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
  if (typeof raw !== "string" || raw.length > 8192) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const p = JSON.parse(trimmed) as Partial<CareerCompareSnapshot>;
    if (
      !p ||
      typeof p !== "object" ||
      Array.isArray(p) ||
      typeof p.name !== "string" ||
      typeof p.elo !== "number" ||
      !Number.isFinite(p.elo) ||
      typeof p.rating !== "number" ||
      !Number.isFinite(p.rating)
    ) {
      return null;
    }
    const cleanText = (v: unknown, fallback: string) =>
      typeof v === "string"
        ? v.replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "").trim().slice(0, 24) || fallback
        : fallback;
    const clampNum = (v: unknown, fallback: number, min: number, max: number) =>
      typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
    return {
      name: cleanText(p.name, "Player"),
      year: Math.floor(clampNum(p.year, 2027, 1999, 2100)),
      elo: Math.round(clampNum(p.elo, 1000, 100, 5000)),
      rating: Number(clampNum(p.rating, 1.0, 0.35, 2.5).toFixed(2)),
      majors: Math.floor(clampNum(p.majors, 0, 0, 50)),
      mvps: Math.floor(clampNum(p.mvps, 0, 0, 100)),
      difficulty: p.difficulty === "hard" ? "hard" : "normal",
      seed: cleanText(p.seed, "CS2-STD")
    };
  } catch {
    return null;
  }
}
