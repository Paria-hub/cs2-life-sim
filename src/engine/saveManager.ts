import type { PlayerState, SaveSlotSummary } from "../types/game";
import { pingGlobalStatRpc } from "./utils";

export const MAX_SAVE_SLOTS = 4;
const SLOT_PREFIX = "cs2_life_sim_slot_";
const ACTIVE_SLOT_KEY = "cs2_life_sim_active_slot";
const LEGACY_SAVE_KEY = "cs2_life_sim_v3_save";

export function getActiveSlot(): number {
  const n = parseInt(localStorage.getItem(ACTIVE_SLOT_KEY) ?? "1", 10);
  return Number.isFinite(n) ? Math.max(1, Math.min(MAX_SAVE_SLOTS, n)) : 1;
}

export function setActiveSlot(slot: number): void {
  const clamped = Math.max(1, Math.min(MAX_SAVE_SLOTS, slot));
  localStorage.setItem(ACTIVE_SLOT_KEY, String(clamped));
}

export function saveToSlot(slot: number, state: PlayerState): void {
  try {
    const key = `${SLOT_PREFIX}${slot}`;
    const prev = localStorage.getItem(key);
    if (prev) {
      // Atomic backup copy before overwriting primary save
      localStorage.setItem(`${key}_backup`, prev);
    }
    const payload: PlayerState = { ...state, _savedAt: Date.now() };
    const serialized = JSON.stringify(payload);
    localStorage.setItem(key, serialized);
    if (!prev) {
      localStorage.setItem(`${key}_backup`, serialized);
    }
    setActiveSlot(slot);
  } catch { /* ignore quota */ }
}

function normalizeLegacySave(raw: Record<string, unknown>): PlayerState {
  const stats = (raw.stats ?? {}) as Record<string, number>;
  return {
    version: "20.0",
    name: String(raw.name ?? "Kovax"),
    origin: String(raw.origin ?? "FR"),
    originFlag: String(raw.originFlag ?? "🇫🇷"),
    role: (raw.role as PlayerState["role"]) ?? "AWPer",
    age: Number(raw.age ?? 16),
    day: Number(raw.day ?? 1),
    month: Number(raw.month ?? 0) % 12,
    year: Number(raw.year ?? 2025),
    difficulty: (raw.difficulty as PlayerState["difficulty"]) ?? "normal",
    elo: Number(raw.elo ?? 1000),
    money: Number(raw.money ?? 280),
    totalEarned: Number(raw.totalEarned ?? 280),
    fans: Number(raw.fans ?? 120),
    ytSubs: Number(raw.ytSubs ?? 80),
    twitchSubs: Number(raw.twitchSubs ?? 5),
    pracLevel: Number(raw.pracLevel ?? 0),
    ap: Number(raw.ap ?? 6),
    apMax: 6,
    workedToday: Number(raw.workedToday ?? 0),
    dailyQ: (raw.dailyQ as PlayerState["dailyQ"]) ?? { kovaak: 1, dm: 2, stream: 1, nap: 1 },
    weeklySportLeft: Number(raw.weeklySportLeft ?? 3),
    skipAp: (raw.skipAp as PlayerState["skipAp"]) ?? { week: 1, month: 1, year: 1 },
    lastFaceitLvlForSkipAp: Number(raw.lastFaceitLvlForSkipAp ?? 4),
    tiltLevel: Number(raw.tiltLevel ?? 0),
    badStreak: Number(raw.badStreak ?? 0),
    matchesPlayed: Number(raw.matchesPlayed ?? 0),
    wins: Number(raw.wins ?? 0),
    ratingSum: Number(raw.ratingSum ?? 0),
    majorsWon: Number(raw.majorsWon ?? 0),
    mvps: Number(raw.mvps ?? 0),
    sTierWins: Number(raw.sTierWins ?? 0),
    lansPlayed: Number(raw.lansPlayed ?? 0),
    eseaRankIdx: Number((raw.esea as { classicRankIdx?: number } | undefined)?.classicRankIdx ?? raw.eseaRankIdx ?? 2),
    completedSponsors: Array.isArray(raw.completedSponsors) ? (raw.completedSponsors as string[]) : [],
    academyHypeBonus: Number(raw.academyHypeBonus ?? 0),
    academyCupWins: Array.isArray(raw.academyCupWins) ? (raw.academyCupWins as string[]) : [],
    academyCooldowns: (raw.academyCooldowns as Record<string, number>) ?? {},
    scrimMainDoneMonth: Boolean(raw.scrimMainDoneMonth),
    stats: {
      aim: Number(stats.aim ?? 42),
      sense: Number(stats.sense ?? 38),
      mental: Number(stats.mental ?? 48),
      clutch: Number(stats.clutch ?? 45),
      energy: Number(stats.energy ?? 92),
      health: Number(stats.health ?? 88),
      form: Number(stats.form ?? 55),
      rep: Number(stats.rep ?? 6)
    },
    contract: (raw.contract as PlayerState["contract"]) ?? null,
    academy: (raw.academy as PlayerState["academy"]) ?? null,
    rivalDMs: Array.isArray(raw.rivalDMs) ? (raw.rivalDMs as PlayerState["rivalDMs"]) : [],
    recentMatches: Array.isArray(raw.recentMatches) ? (raw.recentMatches as PlayerState["recentMatches"]) : [],
    logs: Array.isArray(raw.logs) ? (raw.logs as PlayerState["logs"]) : [],
    drinks: Number(raw.drinks ?? 2),
    internetTier: Number(raw.internetTier ?? 0),
    pcBuild: (raw.pcBuild as Record<string, number>) ?? {},
    skins: Array.isArray(raw.skins) ? (raw.skins as PlayerState["skins"]) : [],
    customTeam: (raw.customTeam as PlayerState["customTeam"]) ?? { name: "Mon Stack", tag: "MIX", members: [] },
    bmOwned: Array.isArray(raw.bmOwned) ? (raw.bmOwned as string[]) : [],
    suspicion: Number(raw.suspicion ?? 0),
    ended: Boolean(raw.ended),
    countedInGlobalStats: Boolean(raw.countedInGlobalStats),
    isCoach: Boolean(raw.isCoach),
    familyName: typeof raw.familyName === "string" ? raw.familyName : undefined,
    traits: Array.isArray(raw.traits) ? (raw.traits as PlayerState["traits"]) : undefined,
    birthDay: typeof raw.birthDay === "number" ? raw.birthDay : undefined,
    birthMonth: typeof raw.birthMonth === "number" ? raw.birthMonth : undefined,
    startYear: typeof raw.startYear === "number" ? raw.startYear : undefined,
    displacedPros: (raw.displacedPros && typeof raw.displacedPros === "object") ? (raw.displacedPros as Record<string, string>) : undefined,
    worldState: (raw.worldState && typeof raw.worldState === "object") ? (raw.worldState as PlayerState["worldState"]) : undefined,
    activeCoachId: typeof raw.activeCoachId === "string" ? raw.activeCoachId : null,
    doneCollabs: Array.isArray(raw.doneCollabs) ? (raw.doneCollabs as string[]) : undefined,
    affinities: (raw.affinities && typeof raw.affinities === "object") ? (raw.affinities as Record<string, number>) : undefined,
    mediaQuota: (raw.mediaQuota && typeof raw.mediaQuota === "object") ? (raw.mediaQuota as PlayerState["mediaQuota"]) : undefined,
    hltvQuota: (raw.hltvQuota && typeof raw.hltvQuota === "object") ? (raw.hltvQuota as PlayerState["hltvQuota"]) : undefined,
    resolvedBets: Array.isArray(raw.resolvedBets) ? (raw.resolvedBets as PlayerState["resolvedBets"]) : undefined,
    faceitPremiumMonthKey: typeof raw.faceitPremiumMonthKey === "string" ? raw.faceitPremiumMonthKey : undefined,
    coachProposals: Array.isArray(raw.coachProposals) ? (raw.coachProposals as PlayerState["coachProposals"]) : undefined,
    orgLedger: Array.isArray(raw.orgLedger) ? (raw.orgLedger as PlayerState["orgLedger"]) : undefined,
    recentProMatches: Array.isArray(raw.recentProMatches) ? (raw.recentProMatches as PlayerState["recentProMatches"]) : undefined,
    injuryMonthsLeft: typeof raw.injuryMonthsLeft === "number" ? raw.injuryMonthsLeft : undefined,
    ownTeam: (raw.ownTeam && typeof raw.ownTeam === "object") ? (raw.ownTeam as PlayerState["ownTeam"]) : null,
    betrayedTeams: Array.isArray(raw.betrayedTeams) ? (raw.betrayedTeams as PlayerState["betrayedTeams"]) : undefined,
    loyaltyScore: typeof raw.loyaltyScore === "number" ? raw.loyaltyScore : undefined,
    metPros: (raw.metPros && typeof raw.metPros === "object") ? (raw.metPros as PlayerState["metPros"]) : undefined,
    friendPool: Array.isArray(raw.friendPool) ? (raw.friendPool as PlayerState["friendPool"]) : undefined,
    hackusations: typeof raw.hackusations === "number" ? raw.hackusations : undefined,
    awardsHistory: Array.isArray(raw.awardsHistory) ? (raw.awardsHistory as PlayerState["awardsHistory"]) : undefined,
    mapPool: (raw.mapPool && typeof raw.mapPool === "object") ? (raw.mapPool as Record<string, number>) : undefined,
    pickemMedals: Array.isArray(raw.pickemMedals) ? (raw.pickemMedals as PlayerState["pickemMedals"]) : undefined,
    eseaState: (raw.eseaState && typeof raw.eseaState === "object") ? (raw.eseaState as PlayerState["eseaState"]) : undefined,
    _savedAt: Number(raw._savedAt ?? Date.now())
  };
}

export function loadFromSlot(slot: number): PlayerState | null {
  const key = `${SLOT_PREFIX}${slot}`;
  const candidates = [
    localStorage.getItem(key),
    localStorage.getItem(`${key}_backup`),
    slot === 1 ? localStorage.getItem(LEGACY_SAVE_KEY) : null
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return normalizeLegacySave(parsed);
    } catch {
      // Corrupted primary save -> automatically fall back to backup copy
    }
  }
  return null;
}

export function listSaveSlots(): Array<SaveSlotSummary | null> {
  const out: Array<SaveSlotSummary | null> = [];
  for (let i = 1; i <= MAX_SAVE_SLOTS; i++) {
    const s = loadFromSlot(i);
    if (!s) {
      out.push(null);
    } else {
      out.push({
        slot: i,
        name: s.name,
        originFlag: s.originFlag,
        age: s.age,
        year: s.year,
        elo: s.elo,
        money: s.money,
        team: s.contract?.teamName ?? s.academy?.name ?? "Solo Queue",
        savedAt: s._savedAt ?? null
      });
    }
  }
  return out;
}

export function deleteSlot(slot: number): Promise<void> {
  const key = `${SLOT_PREFIX}${slot}`;
  const existing = loadFromSlot(slot);
  const shouldDecrement = Boolean(existing?.countedInGlobalStats);
  localStorage.removeItem(key);
  localStorage.removeItem(`${key}_backup`);
  if (slot === 1) localStorage.removeItem(LEGACY_SAVE_KEY);
  if (shouldDecrement) return pingGlobalStatRpc("decrement_total_careers");
  return Promise.resolve();
}
