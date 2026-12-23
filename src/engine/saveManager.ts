import type { PlayerState, SaveSlotSummary } from "../types/game";
import { clampStatsToAgeCaps } from "./balanceEngine";
import { isProNicknameTaken } from "./nicknameGuard";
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

function safeNum(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : Number.NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function safeInt(v: unknown, fallback: number, min: number, max: number): number {
  return Math.floor(safeNum(v, fallback, min, max));
}

function safeStr(v: unknown, fallback: string, maxLen: number): string {
  if (typeof v !== "string") return fallback;
  const trimmed = v.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : fallback;
}

function normalizeLegacySave(raw: Record<string, unknown>): PlayerState {
  const stats = (raw.stats && typeof raw.stats === "object" && !Array.isArray(raw.stats)) ? (raw.stats as Record<string, unknown>) : {};
  const rawMonth = safeInt(raw.month, 0, -1200, 1200);
  const month = ((rawMonth % 12) + 12) % 12;
  const age = safeInt(raw.age, 16, 14, 65);
  const rawRole = raw.role;
  const role: PlayerState["role"] =
    rawRole === "AWPer" || rawRole === "Entry" || rawRole === "IGL" || rawRole === "Lurker" || rawRole === "Support"
      ? rawRole
      : "AWPer";
  const dailyRaw = (raw.dailyQ && typeof raw.dailyQ === "object" && !Array.isArray(raw.dailyQ)) ? (raw.dailyQ as Record<string, unknown>) : {};
  const skipRaw = (raw.skipAp && typeof raw.skipAp === "object" && !Array.isArray(raw.skipAp)) ? (raw.skipAp as Record<string, unknown>) : {};
  const sanitizedStats = clampStatsToAgeCaps(
    {
      aim: safeNum(stats.aim, 42, 0, 100),
      sense: safeNum(stats.sense, 38, 0, 100),
      mental: safeNum(stats.mental, 48, 0, 100),
      clutch: safeNum(stats.clutch, 45, 0, 100),
      energy: safeNum(stats.energy, 92, 0, 100),
      health: safeNum(stats.health, 88, 0, 100),
      form: safeNum(stats.form, 55, 0, 100),
      rep: safeNum(stats.rep, 6, 0, 100)
    },
    age
  );
  const rawSafeName = safeStr(raw.name, "Kovax", 24);
  return {
    version: "20.0",
    name: isProNicknameTaken(rawSafeName) ? "Rookie" : rawSafeName,
    origin: safeStr(raw.origin, "FR", 16),
    originFlag: safeStr(raw.originFlag, "🇫🇷", 12),
    role,
    age,
    day: safeInt(raw.day, 1, 1, 31),
    month,
    year: safeInt(raw.year, 2027, 2013, 2100),
    difficulty: raw.difficulty === "hard" ? "normal" : "normal",
    elo: safeInt(raw.elo, 1000, 100, 6000),
    money: Math.round(safeNum(raw.money, 280, 0, 100_000_000) * 100) / 100,
    totalEarned: Math.round(safeNum(raw.totalEarned, 280, 0, 500_000_000) * 100) / 100,
    fans: safeInt(raw.fans, 120, 0, 50_000_000),
    ytSubs: safeInt(raw.ytSubs, 80, 0, 50_000_000),
    twitchSubs: safeInt(raw.twitchSubs, 5, 0, 5_000_000),
    pracLevel: safeNum(raw.pracLevel, 0, 0, 100),
    ap: safeInt(raw.ap, 6, 0, 6),
    apMax: 6,
    workedToday: safeInt(raw.workedToday, 0, 0, 10),
    dailyQ: {
      kovaak: safeInt(dailyRaw.kovaak, 1, 0, 5),
      dm: safeInt(dailyRaw.dm, 2, 0, 5),
      stream: safeInt(dailyRaw.stream, 1, 0, 5),
      nap: safeInt(dailyRaw.nap, 1, 0, 5),
      demos: safeInt(dailyRaw.demos, 1, 0, 5)
    },
    weeklySportLeft: safeInt(raw.weeklySportLeft, 3, 0, 5),
    skipAp: {
      week: safeInt(skipRaw.week, 1, 0, 3),
      month: safeInt(skipRaw.month, 1, 0, 3),
      year: safeInt(skipRaw.year, 1, 0, 3)
    },
    lastFaceitLvlForSkipAp: safeInt(raw.lastFaceitLvlForSkipAp, 4, 1, 10),
    tiltLevel: safeNum(raw.tiltLevel, 0, 0, 100),
    badStreak: safeInt(raw.badStreak, 0, 0, 100),
    matchesPlayed: safeInt(raw.matchesPlayed, 0, 0, 50_000),
    wins: safeInt(raw.wins, 0, 0, 50_000),
    ratingSum: safeNum(raw.ratingSum, 0, 0, 200_000),
    majorsWon: safeInt(raw.majorsWon, 0, 0, 30),
    mvps: safeInt(raw.mvps, 0, 0, 100),
    sTierWins: safeInt(raw.sTierWins, 0, 0, 200),
    lansPlayed: safeInt(raw.lansPlayed, 0, 0, 500),
    eseaRankIdx: safeInt((raw.esea as { classicRankIdx?: number } | undefined)?.classicRankIdx ?? raw.eseaRankIdx, 2, 0, 15),
    completedSponsors: Array.isArray(raw.completedSponsors) ? (raw.completedSponsors as string[]).slice(0, 50) : [],
    academyHypeBonus: safeNum(raw.academyHypeBonus, 0, 0, 100),
    academyCupWins: Array.isArray(raw.academyCupWins) ? (raw.academyCupWins as string[]).slice(0, 50) : [],
    academyCooldowns: (raw.academyCooldowns && typeof raw.academyCooldowns === "object" && !Array.isArray(raw.academyCooldowns)) ? (raw.academyCooldowns as Record<string, number>) : {},
    scrimMainDoneMonth: Boolean(raw.scrimMainDoneMonth),
    stats: sanitizedStats,
    contract: (raw.contract && typeof raw.contract === "object" && !Array.isArray(raw.contract)) ? (raw.contract as PlayerState["contract"]) : null,
    academy: (raw.academy && typeof raw.academy === "object" && !Array.isArray(raw.academy)) ? (raw.academy as PlayerState["academy"]) : null,
    rivalDMs: Array.isArray(raw.rivalDMs) ? (raw.rivalDMs as PlayerState["rivalDMs"]).slice(0, 50) : [],
    recentMatches: Array.isArray(raw.recentMatches) ? (raw.recentMatches as PlayerState["recentMatches"]).slice(0, 60) : [],
    logs: Array.isArray(raw.logs) ? (raw.logs as PlayerState["logs"]).slice(0, 60) : [],
    drinks: safeInt(raw.drinks, 2, 0, 20),
    internetTier: safeInt(raw.internetTier, 0, 0, 10),
    pcBuild: (raw.pcBuild && typeof raw.pcBuild === "object" && !Array.isArray(raw.pcBuild)) ? (raw.pcBuild as Record<string, number>) : {},
    skins: Array.isArray(raw.skins) ? (raw.skins as PlayerState["skins"]).slice(0, 200) : [],
    customTeam: (raw.customTeam && typeof raw.customTeam === "object" && !Array.isArray(raw.customTeam)) ? (raw.customTeam as PlayerState["customTeam"]) : { name: "Mon Stack", tag: "MIX", members: [] },
    bmOwned: Array.isArray(raw.bmOwned) ? (raw.bmOwned as string[]).slice(0, 50) : [],
    suspicion: safeNum(raw.suspicion, 0, 0, 100),
    ended: Boolean(raw.ended),
    countedInGlobalStats: Boolean(raw.countedInGlobalStats),
    isCoach: Boolean(raw.isCoach),
    familyName: typeof raw.familyName === "string" ? raw.familyName.slice(0, 48) : undefined,
    traits: Array.isArray(raw.traits) ? (raw.traits as NonNullable<PlayerState["traits"]>).slice(0, 10) : undefined,
    birthDay: typeof raw.birthDay === "number" && Number.isFinite(raw.birthDay) ? safeInt(raw.birthDay, 1, 1, 31) : undefined,
    birthMonth: typeof raw.birthMonth === "number" && Number.isFinite(raw.birthMonth) ? safeInt(raw.birthMonth, 0, 0, 11) : undefined,
    startYear: typeof raw.startYear === "number" && Number.isFinite(raw.startYear) ? safeInt(raw.startYear, 2027, 2013, 2100) : undefined,
    displacedPros: (raw.displacedPros && typeof raw.displacedPros === "object" && !Array.isArray(raw.displacedPros)) ? (raw.displacedPros as Record<string, string>) : undefined,
    worldState: (raw.worldState && typeof raw.worldState === "object" && !Array.isArray(raw.worldState)) ? (raw.worldState as PlayerState["worldState"]) : undefined,
    activeCoachId: typeof raw.activeCoachId === "string" ? raw.activeCoachId : null,
    doneCollabs: Array.isArray(raw.doneCollabs) ? (raw.doneCollabs as string[]).slice(0, 100) : undefined,
    affinities: (raw.affinities && typeof raw.affinities === "object" && !Array.isArray(raw.affinities)) ? (raw.affinities as Record<string, number>) : undefined,
    mediaQuota: (raw.mediaQuota && typeof raw.mediaQuota === "object" && !Array.isArray(raw.mediaQuota)) ? (raw.mediaQuota as PlayerState["mediaQuota"]) : undefined,
    hltvQuota: (raw.hltvQuota && typeof raw.hltvQuota === "object" && !Array.isArray(raw.hltvQuota)) ? (raw.hltvQuota as PlayerState["hltvQuota"]) : undefined,
    resolvedBets: Array.isArray(raw.resolvedBets) ? (raw.resolvedBets as NonNullable<PlayerState["resolvedBets"]>).slice(0, 100) : undefined,
    faceitPremiumMonthKey: typeof raw.faceitPremiumMonthKey === "string" ? raw.faceitPremiumMonthKey : undefined,
    coachProposals: Array.isArray(raw.coachProposals) ? (raw.coachProposals as NonNullable<PlayerState["coachProposals"]>).slice(0, 30) : undefined,
    coachProposalMonthKey: typeof raw.coachProposalMonthKey === "string" ? raw.coachProposalMonthKey : undefined,
    coachDueThisMonth: typeof raw.coachDueThisMonth === "number" && Number.isFinite(raw.coachDueThisMonth) ? Math.max(0, Math.round(raw.coachDueThisMonth)) : undefined,
    pendingEventId: typeof raw.pendingEventId === "string" ? raw.pendingEventId : undefined,
    proStaffMonthKey: typeof raw.proStaffMonthKey === "string" ? raw.proStaffMonthKey : undefined,
    negotiationResults: (raw.negotiationResults && typeof raw.negotiationResults === "object" && !Array.isArray(raw.negotiationResults)) ? (raw.negotiationResults as Record<string, "won" | "lost">) : undefined,
    orgLedger: Array.isArray(raw.orgLedger) ? (raw.orgLedger as NonNullable<PlayerState["orgLedger"]>).slice(0, 60) : undefined,
    recentProMatches: Array.isArray(raw.recentProMatches) ? (raw.recentProMatches as NonNullable<PlayerState["recentProMatches"]>).slice(0, 40) : undefined,
    injuryMonthsLeft: typeof raw.injuryMonthsLeft === "number" && Number.isFinite(raw.injuryMonthsLeft) ? safeInt(raw.injuryMonthsLeft, 0, 0, 12) : undefined,
    ownTeam: (raw.ownTeam && typeof raw.ownTeam === "object" && !Array.isArray(raw.ownTeam)) ? (raw.ownTeam as PlayerState["ownTeam"]) : null,
    betrayedTeams: Array.isArray(raw.betrayedTeams) ? (raw.betrayedTeams as NonNullable<PlayerState["betrayedTeams"]>).slice(0, 30) : undefined,
    loyaltyScore: typeof raw.loyaltyScore === "number" && Number.isFinite(raw.loyaltyScore) ? safeNum(raw.loyaltyScore, 100, 0, 100) : undefined,
    metPros: (raw.metPros && typeof raw.metPros === "object" && !Array.isArray(raw.metPros)) ? (raw.metPros as PlayerState["metPros"]) : undefined,
    friendPool: Array.isArray(raw.friendPool) ? (raw.friendPool as NonNullable<PlayerState["friendPool"]>).slice(0, 60) : undefined,
    hackusations: typeof raw.hackusations === "number" && Number.isFinite(raw.hackusations) ? safeNum(raw.hackusations, 0, 0, 100) : undefined,
    povMonthKey: typeof raw.povMonthKey === "string" ? raw.povMonthKey : undefined,
    accountUsername: typeof raw.accountUsername === "string" ? raw.accountUsername.slice(0, 24) : undefined,
    mapStats: (raw.mapStats && typeof raw.mapStats === "object" && !Array.isArray(raw.mapStats)) ? (raw.mapStats as Record<string, { wins: number; losses: number }>) : undefined,
    socialFeed: Array.isArray(raw.socialFeed) ? (raw.socialFeed as NonNullable<PlayerState["socialFeed"]>).slice(0, 60) : undefined,
    socialRefreshMonthKey: typeof raw.socialRefreshMonthKey === "string" ? raw.socialRefreshMonthKey : undefined,
    banType: raw.banType === "VAC BAN" || raw.banType === "ESIC 322" || raw.banType === "ADMIN LAN BAN" ? raw.banType : undefined,
    awardsHistory: Array.isArray(raw.awardsHistory) ? (raw.awardsHistory as NonNullable<PlayerState["awardsHistory"]>).slice(0, 40) : undefined,
    mapPool: (raw.mapPool && typeof raw.mapPool === "object" && !Array.isArray(raw.mapPool)) ? (raw.mapPool as Record<string, number>) : undefined,
    pickemMedals: Array.isArray(raw.pickemMedals) ? (raw.pickemMedals as NonNullable<PlayerState["pickemMedals"]>).slice(0, 40) : undefined,
    eseaState: (raw.eseaState && typeof raw.eseaState === "object" && !Array.isArray(raw.eseaState)) ? (raw.eseaState as PlayerState["eseaState"]) : undefined,
    _savedAt: safeInt(raw._savedAt, Date.now(), 0, Date.now() + 86_400_000)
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
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) continue;
      return normalizeLegacySave(parsed as Record<string, unknown>);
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
