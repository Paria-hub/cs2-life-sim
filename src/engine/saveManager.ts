import type { PlayerState, RoleId, SaveSlotSummary } from "../types/game";
import { clampStatsToAgeCaps } from "./balanceEngine";
import { SUPABASE_CONFIG } from "../data/gameData";
import { unwrapCloudSaveEnvelope, wrapCloudSaveEnvelope } from "./matchEconAndHardeningEngine";
import { isProNicknameTaken } from "./nicknameGuard";
import { clamp, pingGlobalStatRpc } from "./utils";

export const MAX_SAVE_SLOTS = 4;
export const CURRENT_SCHEMA_VERSION = 11;
const SLOT_PREFIX = "cs2_life_sim_slot_";
const ACTIVE_SLOT_KEY = "cs2_life_sim_active_slot";
const LEGACY_SAVE_KEY = "cs2_life_sim_v3_save";

export interface StorageQuotaSnapshot {
  usedKb: number;
  budgetKb: number;
  usagePct: number;
  isHighPressure: boolean;
}

export function getStorageQuotaSnapshot(): StorageQuotaSnapshot {
  let totalChars = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) totalChars += (localStorage.getItem(k)?.length ?? 0);
    }
  } catch { /* ignore */ }
  const usedKb = Number(((totalChars * 2) / 1024).toFixed(1));
  const budgetKb = 5120;
  const usagePct = Math.min(100, Math.round((usedKb / budgetKb) * 100));
  return { usedKb, budgetKb, usagePct, isHighPressure: usagePct >= 70 };
}

export function compactSaveForQuota(state: PlayerState): PlayerState {
  return {
    ...state,
    logs: state.logs.slice(0, 15),
    socialFeed: state.socialFeed?.slice(0, 20),
    recentMatches: state.recentMatches.slice(0, 10),
    rosterManiaLog: state.rosterManiaLog?.slice(0, 8),
    lastMatchTrace: state.lastMatchTrace
      ? { ...state.lastMatchTrace, rounds: state.lastMatchTrace.rounds.slice(-6) }
      : undefined
  };
}

export function getActiveSlot(): number {
  const n = parseInt(localStorage.getItem(ACTIVE_SLOT_KEY) ?? "1", 10);
  return Number.isFinite(n) ? Math.max(1, Math.min(MAX_SAVE_SLOTS, n)) : 1;
}

export function setActiveSlot(slot: number): void {
  const clamped = Math.max(1, Math.min(MAX_SAVE_SLOTS, slot));
  localStorage.setItem(ACTIVE_SLOT_KEY, String(clamped));
}

export function saveToSlot(slot: number, state: PlayerState): void {
  const key = `${SLOT_PREFIX}${slot}`;
  const quota = getStorageQuotaSnapshot();
  const basePayload: PlayerState = {
    ...(quota.isHighPressure ? compactSaveForQuota(state) : state),
    schemaVersion: CURRENT_SCHEMA_VERSION,
    _savedAt: Date.now()
  };
  try {
    const prev = localStorage.getItem(key);
    const serialized = JSON.stringify(basePayload);
    if (prev && prev !== serialized) {
      localStorage.setItem(`${key}_backup`, prev);
    }
    localStorage.setItem(key, serialized);
    if (!prev) {
      localStorage.setItem(`${key}_backup`, serialized);
    }
    setActiveSlot(slot);
  } catch {
    try {
      const compacted = JSON.stringify(compactSaveForQuota(basePayload));
      localStorage.setItem(key, compacted);
      setActiveSlot(slot);
    } catch { /* ignore unrecoverable quota */ }
  }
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

type SaveMigrationStep = {
  fromVersion: number;
  toVersion: number;
  migrate: (raw: Record<string, unknown>) => Record<string, unknown>;
};

const SAVE_MIGRATION_PIPELINE: readonly SaveMigrationStep[] = [
  {
    fromVersion: 0,
    toVersion: 1,
    migrate: (raw) => ({
      ...raw,
      version: "20.0",
      schemaVersion: 1,
      rngStep: typeof raw.rngStep === "number" ? raw.rngStep : 0
    })
  },
  {
    fromVersion: 1,
    toVersion: 2,
    migrate: (raw) => ({
      ...raw,
      schemaVersion: 2
    })
  },
  {
    fromVersion: 2,
    toVersion: 3,
    migrate: (raw) => ({
      ...raw,
      seasonFatigue: typeof raw.seasonFatigue === "number" ? raw.seasonFatigue : 0,
      grandSlamWins: typeof raw.grandSlamWins === "number" ? raw.grandSlamWins : 0,
      schemaVersion: 3
    })
  },
  {
    fromVersion: 3,
    toVersion: 4,
    migrate: (raw) => ({
      ...raw,
      lastStandInMonthKey: typeof raw.lastStandInMonthKey === "string" ? raw.lastStandInMonthKey : undefined,
      standInChampionCount: typeof raw.standInChampionCount === "number" ? raw.standInChampionCount : 0,
      seasonDerbyWins: typeof raw.seasonDerbyWins === "number" ? raw.seasonDerbyWins : 0,
      genuinePins: Array.isArray(raw.genuinePins) ? raw.genuinePins : [],
      careerHighlights: Array.isArray(raw.careerHighlights) ? raw.careerHighlights : [],
      schemaVersion: 4
    })
  },
  {
    fromVersion: 4,
    toVersion: 5,
    migrate: (raw) => ({
      ...raw,
      attitudeScore: typeof raw.attitudeScore === "number" ? raw.attitudeScore : 78,
      lockerWarnings: typeof raw.lockerWarnings === "number" ? raw.lockerWarnings : 0,
      souvenirTokens: typeof raw.souvenirTokens === "number" ? raw.souvenirTokens : 0,
      playerAutographs: Array.isArray(raw.playerAutographs) ? raw.playerAutographs : [],
      schemaVersion: 5
    })
  },
  {
    fromVersion: 5,
    toVersion: 6,
    migrate: (raw) => ({
      ...raw,
      captainMovesCount: typeof raw.captainMovesCount === "number" ? raw.captainMovesCount : 0,
      nemesisNames: Array.isArray(raw.nemesisNames) ? raw.nemesisNames : [],
      schemaVersion: 6
    })
  },
  {
    fromVersion: 6,
    toVersion: 7,
    migrate: (raw) => ({
      ...raw,
      lastTryoutMonthKey: typeof raw.lastTryoutMonthKey === "string" ? raw.lastTryoutMonthKey : undefined,
      schemaVersion: 7
    })
  },
  {
    fromVersion: 7,
    toVersion: 8,
    migrate: (raw) => ({
      ...raw,
      orgBudget: typeof raw.orgBudget === "number" && Number.isFinite(raw.orgBudget) ? Math.max(0, raw.orgBudget) : undefined,
      mercatoHistory: Array.isArray(raw.mercatoHistory) ? raw.mercatoHistory : [],
      duoPactActive: Boolean(raw.duoPactActive),
      schemaVersion: 8
    })
  },
  {
    fromVersion: 8,
    toVersion: 9,
    migrate: (raw) => ({
      ...raw,
      scoutedPlayerNames: Array.isArray(raw.scoutedPlayerNames) ? raw.scoutedPlayerNames : [],
      deadlineDayUsedKey: typeof raw.deadlineDayUsedKey === "string" ? raw.deadlineDayUsedKey : undefined,
      schemaVersion: 9
    })
  },
  {
    fromVersion: 9,
    toVersion: 10,
    migrate: (raw) => ({
      ...raw,
      activeLoans: Array.isArray(raw.activeLoans) ? raw.activeLoans : [],
      schemaVersion: 10
    })
  },
  {
    fromVersion: 10,
    toVersion: 11,
    migrate: (raw) => ({
      ...raw,
      pendingLoanBuyOption: raw.pendingLoanBuyOption ?? null,
      schemaVersion: 11
    })
  }
];

export function migrateRawSaveRecord(input: Record<string, unknown>): Record<string, unknown> {
  let doc = { ...input };
  let ver = typeof doc.schemaVersion === "number" && Number.isFinite(doc.schemaVersion)
    ? Math.max(0, Math.floor(doc.schemaVersion))
    : doc.version === "20.0" ? 1 : 0;
  for (const step of SAVE_MIGRATION_PIPELINE) {
    if (ver === step.fromVersion) {
      doc = step.migrate(doc);
      ver = step.toVersion;
    }
  }
  return { ...doc, schemaVersion: CURRENT_SCHEMA_VERSION };
}

export function normalizeLegacySave(input: Record<string, unknown>): PlayerState {
  const raw = migrateRawSaveRecord(input);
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
    difficulty: raw.difficulty === "hard" ? "hard" : "normal",
    elo: safeInt(raw.elo, 1000, 100, 5000),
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
    claimedSeasonObjectives: Array.isArray(raw.claimedSeasonObjectives)
      ? (raw.claimedSeasonObjectives as unknown[]).filter((x): x is string => typeof x === "string" && x.length <= 40).slice(0, 200)
      : [],
    mentalCampMonthKey: typeof raw.mentalCampMonthKey === "string" && /^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/.test(raw.mentalCampMonthKey) ? raw.mentalCampMonthKey : undefined,
    overgrindMonthKey: typeof raw.overgrindMonthKey === "string" && /^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/.test(raw.overgrindMonthKey) ? raw.overgrindMonthKey : undefined,
    academyHypeBonus: safeNum(raw.academyHypeBonus, 0, 0, 100),
    academyCupWins: Array.isArray(raw.academyCupWins) ? (raw.academyCupWins as string[]).slice(0, 50) : [],
    academyCooldowns: (raw.academyCooldowns && typeof raw.academyCooldowns === "object" && !Array.isArray(raw.academyCooldowns)) ? (raw.academyCooldowns as Record<string, number>) : {},
    scrimMainDoneMonth: Boolean(raw.scrimMainDoneMonth),
    stats: sanitizedStats,
    contract: (() => {
      if (!raw.contract || typeof raw.contract !== "object" || Array.isArray(raw.contract)) return null;
      const cObj = raw.contract as PlayerState["contract"] & { lastContractNegKey?: unknown };
      const { lastContractNegKey, ...rest } = cObj;
      if (typeof lastContractNegKey === "string" && /^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/.test(lastContractNegKey)) {
        return { ...rest, lastContractNegKey } as PlayerState["contract"];
      }
      return rest as PlayerState["contract"];
    })(),
    academy: (raw.academy && typeof raw.academy === "object" && !Array.isArray(raw.academy)) ? (raw.academy as PlayerState["academy"]) : null,
    rivalDMs: Array.isArray(raw.rivalDMs) ? (raw.rivalDMs as PlayerState["rivalDMs"]).slice(0, 50) : [],
    recentMatches: Array.isArray(raw.recentMatches)
      ? (raw.recentMatches as unknown[])
          .slice(0, 60)
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)))
          .map((m) => {
            const rawBd = m.eloBreakdown && typeof m.eloBreakdown === "object" && !Array.isArray(m.eloBreakdown)
              ? (m.eloBreakdown as Record<string, unknown>)
              : null;
            return {
              date: safeStr(m.date, "01/01/2027", 16),
              enemy: safeStr(m.enemy, "Mix", 48),
              map: safeStr(m.map, "Mirage", 24),
              score: safeStr(m.score, "13-10", 16),
              won: Boolean(m.won),
              rating: safeNum(m.rating, 1.0, 0.1, 4.0),
              eloDelta: safeInt(m.eloDelta, 0, -200, 200),
              side: (m.side === "T" ? "T" : "CT") as "CT" | "T",
              ...(typeof m.ctRating === "number" ? { ctRating: safeNum(m.ctRating, 1.0, 0.35, 2.5) } : {}),
              ...(typeof m.tRating === "number" ? { tRating: safeNum(m.tRating, 1.0, 0.35, 2.5) } : {}),
              ...(typeof m.adr === "number" ? { adr: safeInt(m.adr, 75, 0, 200) } : {}),
              ...(typeof m.hsPct === "number" ? { hsPct: safeInt(m.hsPct, 45, 0, 100) } : {}),
              ...(typeof m.mvpName === "string" ? { mvpName: safeStr(m.mvpName, "MVP", 32) } : {}),
              ...(typeof m.openingWon === "number" ? { openingWon: safeInt(m.openingWon, 0, 0, 60) } : {}),
              ...(typeof m.openingLost === "number" ? { openingLost: safeInt(m.openingLost, 0, 0, 60) } : {}),
              ...(m.competition === "faceit" || m.competition === "esea" || m.competition === "esea_playoff" ? { competition: m.competition } : {}),
              ...(rawBd
                ? {
                    eloBreakdown: {
                      base: safeInt(rawBd.base, 0, -200, 200),
                      streakBonus: safeInt(rawBd.streakBonus, 0, -50, 50),
                      lobbyBonus: safeInt(rawBd.lobbyBonus, 0, -20, 20),
                      mvpBonus: safeInt(rawBd.mvpBonus, 0, 0, 20),
                      ...(rawBd.cappedAt5000 === true ? { cappedAt5000: true } : {})
                    }
                  }
                : {})
            };
          })
      : [],
    logs: Array.isArray(raw.logs) ? (raw.logs as PlayerState["logs"]).slice(0, 60) : [],
    drinks: safeInt(raw.drinks, 2, 0, 20),
    internetTier: safeInt(raw.internetTier, 0, 0, 10),
    pcBuild: (raw.pcBuild && typeof raw.pcBuild === "object" && !Array.isArray(raw.pcBuild)) ? (raw.pcBuild as Record<string, number>) : {},
    skins: Array.isArray(raw.skins)
      ? (raw.skins as Array<Record<string, unknown>>).slice(0, 200).map((sk) => ({
          id: safeStr(sk?.id, `sk_${Date.now()}`, 48),
          name: safeStr(sk?.name, "Skin", 64),
          rarity: safeStr(sk?.rarity, "blue", 16),
          value: safeNum(sk?.value, 0.5, 0.05, 50_000),
          float: typeof sk?.float === "number" ? safeNum(sk.float, 0.25, 0, 1) : undefined,
          wear: sk?.wear === "FN" || sk?.wear === "MW" || sk?.wear === "FT" || sk?.wear === "WW" || sk?.wear === "BS" ? sk.wear : undefined,
          statTrak: Boolean(sk?.statTrak),
          kills: typeof sk?.kills === "number" ? safeInt(sk.kills, 0, 0, 1_000_000) : undefined
        }))
      : [],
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
    eseaState: (raw.eseaState && typeof raw.eseaState === "object" && !Array.isArray(raw.eseaState))
      ? (() => {
          const es = raw.eseaState as Record<string, unknown>;
          const passPlan = es.passPlan === "monthly" || es.passPlan === "season" ? es.passPlan : "none";
          const rawStandings = Array.isArray(es.standings) ? es.standings.slice(0, 16) : [];
          let seenPlayer = false;
          const cleanStandings = rawStandings
            .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === "object" && !Array.isArray(row)))
            .map((row, idx) => {
              const wins = safeInt(row.wins, 0, 0, 14);
              const losses = safeInt(row.losses, 0, 0, Math.max(0, 14 - wins));
              const wantPlayer = Boolean(row.isPlayer);
              const isPlayer = wantPlayer && !seenPlayer;
              if (isPlayer) seenPlayer = true;
              return {
                id: safeStr(row.id, `esea_${idx}`, 32),
                name: safeStr(row.name, "Team", 40),
                tag: safeStr(row.tag, "TM", 8),
                flag: safeStr(row.flag, "🇪🇺", 8),
                region: (row.region === "NA" ? "NA" : "EU") as "EU" | "NA",
                rating: safeNum(row.rating, 50, 1, 100),
                wins,
                losses,
                rd: safeInt(row.rd, 0, -300, 300),
                isPlayer
              };
            });
          const standings = cleanStandings.some((row) => row.isPlayer) ? cleanStandings : [];
          const cleanOpp = (o: unknown, fbId: string) => {
            if (!o || typeof o !== "object" || Array.isArray(o)) return null;
            const r = o as Record<string, unknown>;
            return {
              id: safeStr(r.id, fbId, 32),
              name: safeStr(r.name, "Team", 40),
              flag: safeStr(r.flag, "🇪🇺", 8),
              rating: safeNum(r.rating, 52, 1, 100)
            };
          };
          const rawPo = es.playoffs && typeof es.playoffs === "object" && !Array.isArray(es.playoffs)
            ? (es.playoffs as Record<string, unknown>)
            : null;
          const semiOpp = rawPo ? cleanOpp(rawPo.semiOpponent, "semi_opp") : null;
          const finalOpp = rawPo ? cleanOpp(rawPo.finalOpponent, "final_opp") : null;
          const scoreRe = /^(?:[0-9]|1[0-9]|2[0-9])-(?:[0-9]|1[0-9]|2[0-9])$/;
          const playoffs =
            rawPo && semiOpp && finalOpp
              ? {
                  seasonNumber: safeInt(rawPo.seasonNumber, 1, 1, 500),
                  stage: (rawPo.stage === "final" || rawPo.stage === "champion" || rawPo.stage === "eliminated" ? rawPo.stage : "semi") as "semi" | "final" | "champion" | "eliminated",
                  semiOpponent: semiOpp,
                  finalOpponent: finalOpp,
                  ...(typeof rawPo.semiScore === "string" && scoreRe.test(rawPo.semiScore.trim()) ? { semiScore: rawPo.semiScore.trim() } : {}),
                  ...(typeof rawPo.finalScore === "string" && scoreRe.test(rawPo.finalScore.trim()) ? { finalScore: rawPo.finalScore.trim() } : {}),
                  ...(typeof rawPo.championReward === "number" ? { championReward: safeInt(rawPo.championReward, 0, 0, 100_000) } : {}),
                  promotedApplied: Boolean(rawPo.promotedApplied)
                }
              : undefined;
          const divisionTrophies = Array.isArray(es.divisionTrophies)
            ? es.divisionTrophies.filter((x): x is string => typeof x === "string").map((x) => safeStr(x, "ESEA Champion", 48)).slice(-20)
            : undefined;
          return {
            passPlan,
            passMonthsLeft: safeInt(es.passMonthsLeft, 0, 0, 36),
            rankProgress: safeInt(es.rankProgress, 0, 0, 100),
            seasonNumber: safeInt(es.seasonNumber, 1, 1, 500),
            standings,
            ...(playoffs ? { playoffs } : {}),
            ...(divisionTrophies && divisionTrophies.length > 0 ? { divisionTrophies } : {})
          };
        })()
      : undefined,
    agentTier: raw.agentTier === 1 || raw.agentTier === 2 || raw.agentTier === 3 ? raw.agentTier : 0,
    lastSponsorNegKey: typeof raw.lastSponsorNegKey === "string" && /^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/.test(raw.lastSponsorNegKey)
      ? raw.lastSponsorNegKey
      : undefined,
    activeBrandSponsors: Array.isArray(raw.activeBrandSponsors)
      ? (raw.activeBrandSponsors as Array<Record<string, unknown>>)
          .slice(0, 2)
          .filter((s) => s && typeof s === "object" && typeof s.id === "string")
          .map((s) => ({
            id: safeStr(s.id, "sponsor", 32),
            name: safeStr(s.name, "Sponsor", 48),
            monthlyCash: safeInt(s.monthlyCash, 0, 0, 6000),
            minStreams: safeInt(s.minStreams, 1, 0, 5),
            minRank: typeof s.minRank === "number" ? safeInt(s.minRank, 32, 1, 32) : null,
            isRisky: Boolean(s.isRisky),
            monthsLeft: safeInt(s.monthsLeft, 1, 1, 12)
          }))
      : undefined,
    majorStickers: Array.isArray(raw.majorStickers)
      ? (raw.majorStickers as Array<Record<string, unknown>>)
          .slice(0, 24)
          .filter((s) => s && typeof s === "object")
          .map((s) => ({
            year: safeInt(s.year, 2026, 2013, 2100),
            majorName: safeStr(s.majorName, "Major", 48),
            team: safeStr(s.team, "Mix", 40),
            rarity: (s.rarity === "Gold" || s.rarity === "Holo" ? s.rarity : "Paper") as "Paper" | "Holo" | "Gold",
            passiveIncome: safeInt(s.passiveIncome, 120, 0, 750),
            monthsLeft: safeInt(s.monthsLeft, 0, 0, 3)
          }))
      : undefined,
    rosterManiaLog: Array.isArray(raw.rosterManiaLog) ? (raw.rosterManiaLog as NonNullable<PlayerState["rosterManiaLog"]>).slice(0, 12) : undefined,
    bootcampPrep:
      raw.bootcampPrep && typeof raw.bootcampPrep === "object" && !Array.isArray(raw.bootcampPrep)
        ? {
            eventName: safeStr((raw.bootcampPrep as Record<string, unknown>).eventName, "Event", 48),
            targetTeam: safeStr((raw.bootcampPrep as Record<string, unknown>).targetTeam, "Rival", 48),
            maps: Array.isArray((raw.bootcampPrep as Record<string, unknown>).maps)
              ? ((raw.bootcampPrep as Record<string, unknown>).maps as unknown[]).filter((m): m is string => typeof m === "string").slice(0, 2)
              : [],
            bonusRating: safeNum((raw.bootcampPrep as Record<string, unknown>).bonusRating, 0, 0, 0.08),
            monthKey: safeStr((raw.bootcampPrep as Record<string, unknown>).monthKey, "", 12)
          }
        : undefined,
    lanTravelState:
      raw.lanTravelState && typeof raw.lanTravelState === "object" && !Array.isArray(raw.lanTravelState)
        ? {
            jetlagPenalty: safeNum((raw.lanTravelState as Record<string, unknown>).jetlagPenalty, 0, -0.1, 0),
            visaIssue: Boolean((raw.lanTravelState as Record<string, unknown>).visaIssue),
            prepPaid: Boolean((raw.lanTravelState as Record<string, unknown>).prepPaid),
            monthKey: safeStr((raw.lanTravelState as Record<string, unknown>).monthKey, "", 12)
          }
        : undefined,
    fplInvited: Boolean(raw.fplInvited),
    fplRankSJoined: Boolean(raw.fplRankSJoined),
    fplWeeklyPoints: typeof raw.fplWeeklyPoints === "number" ? safeInt(raw.fplWeeklyPoints, 0, 0, 50_000) : undefined,
    fplSeasonWins: typeof raw.fplSeasonWins === "number" ? safeInt(raw.fplSeasonWins, 0, 0, 5000) : undefined,
    fplMatchesThisMonth: typeof raw.fplMatchesThisMonth === "number" ? safeInt(raw.fplMatchesThisMonth, 0, 0, 4) : undefined,
    fplMonthKey: typeof raw.fplMonthKey === "string" ? raw.fplMonthKey.slice(0, 12) : undefined,
    rivalryRecords:
      raw.rivalryRecords && typeof raw.rivalryRecords === "object" && !Array.isArray(raw.rivalryRecords)
        ? Object.fromEntries(
            Object.entries(raw.rivalryRecords as Record<string, Record<string, unknown>>)
              .slice(0, 50)
              .map(([k, v]) => [
                k.slice(0, 48),
                {
                  wins: safeInt(v?.wins, 0, 0, 1000),
                  losses: safeInt(v?.losses, 0, 0, 1000),
                  lastDate: safeStr(v?.lastDate, "", 16)
                }
              ])
          )
        : undefined,
    pendingInterview:
      raw.pendingInterview && typeof raw.pendingInterview === "object" && !Array.isArray(raw.pendingInterview)
        ? {
            opponent: safeStr((raw.pendingInterview as Record<string, unknown>).opponent, "Opponent", 48),
            eventName: safeStr((raw.pendingInterview as Record<string, unknown>).eventName, "LAN", 48),
            won: Boolean((raw.pendingInterview as Record<string, unknown>).won)
          }
        : undefined,
    fatigueScore: typeof raw.fatigueScore === "number" ? safeNum(raw.fatigueScore, 15, 0, 100) : undefined,
    cloudSyncedAt: typeof raw.cloudSyncedAt === "number" ? safeInt(raw.cloudSyncedAt, 0, 0, Date.now() + 86_400_000) : undefined,
    activeMajorBracket:
      raw.activeMajorBracket && typeof raw.activeMajorBracket === "object" && !Array.isArray(raw.activeMajorBracket)
        ? (() => {
            const b = raw.activeMajorBracket as Record<string, unknown>;
            const st = b.stage;
            const stage = (st === "swiss" || st === "qf" || st === "sf" || st === "final" || st === "done" ? st : "swiss") as NonNullable<PlayerState["activeMajorBracket"]>["stage"];
            return {
              id: safeStr(b.id, "major-bracket", 48),
              halfYearKey: typeof b.halfYearKey === "string" ? safeStr(b.halfYearKey, "", 16) : undefined,
              majorName: safeStr(b.majorName, "Major", 64),
              year: safeInt(b.year, 2026, 2013, 2100),
              stage,
              swissWins: safeInt(b.swissWins, 0, 0, 3),
              swissLosses: safeInt(b.swissLosses, 0, 0, 3),
              eliminated: Boolean(b.eliminated),
              champion: Boolean(b.champion),
              mvpEarned: Boolean(b.mvpEarned),
              evpEarned: Boolean(b.evpEarned),
              matches: Array.isArray(b.matches) ? (b.matches as NonNullable<PlayerState["activeMajorBracket"]>["matches"]).slice(0, 12) : []
            };
          })()
        : null,
    equippedLoadout:
      raw.equippedLoadout && typeof raw.equippedLoadout === "object" && !Array.isArray(raw.equippedLoadout)
        ? {
            knifeId: typeof (raw.equippedLoadout as Record<string, unknown>).knifeId === "string" ? safeStr((raw.equippedLoadout as Record<string, unknown>).knifeId, "", 48) : undefined,
            glovesId: typeof (raw.equippedLoadout as Record<string, unknown>).glovesId === "string" ? safeStr((raw.equippedLoadout as Record<string, unknown>).glovesId, "", 48) : undefined,
            rifleId: typeof (raw.equippedLoadout as Record<string, unknown>).rifleId === "string" ? safeStr((raw.equippedLoadout as Record<string, unknown>).rifleId, "", 48) : undefined,
            awpId: typeof (raw.equippedLoadout as Record<string, unknown>).awpId === "string" ? safeStr((raw.equippedLoadout as Record<string, unknown>).awpId, "", 48) : undefined
          }
        : undefined,
    stratbook: Array.isArray(raw.stratbook)
      ? (raw.stratbook as Array<Record<string, unknown>>).slice(0, 4).map((st) => ({
          id: safeStr(st?.id, "strat", 32),
          name: safeStr(st?.name, "Strat", 48),
          map: safeStr(st?.map, "Mirage", 24),
          level: safeInt(st?.level, 1, 1, 5)
        }))
      : undefined,
    duoPartnerId: typeof raw.duoPartnerId === "string" ? raw.duoPartnerId.slice(0, 48) : null,
    exclusiveStreamDeal:
      raw.exclusiveStreamDeal && typeof raw.exclusiveStreamDeal === "object" && !Array.isArray(raw.exclusiveStreamDeal)
        ? {
            platform: (raw.exclusiveStreamDeal as Record<string, unknown>).platform === "Kick" ? "Kick" : "Twitch",
            monthlyCash: safeInt((raw.exclusiveStreamDeal as Record<string, unknown>).monthlyCash, 1400, 0, 5000),
            monthsLeft: safeInt((raw.exclusiveStreamDeal as Record<string, unknown>).monthsLeft, 1, 1, 12)
          }
        : null,
    challengeId:
      raw.challengeId === "save_titan" ||
      raw.challengeId === "prodigy_19" ||
      raw.challengeId === "academy_t1" ||
      raw.challengeId === "last_dance" ||
      raw.challengeId === "zero_owner"
        ? raw.challengeId
        : null,
    challengeStatus:
      raw.challengeStatus === "active" || raw.challengeStatus === "won" || raw.challengeStatus === "failed"
        ? raw.challengeStatus
        : null,
    careerTimeline: Array.isArray(raw.careerTimeline)
      ? (raw.careerTimeline as Array<Record<string, unknown>>)
          .slice(0, 40)
          .filter((ev) => ev && typeof ev === "object")
          .map((ev) => ({
            year: safeInt(ev.year, 2026, 2013, 2100),
            month: safeInt(ev.month, 0, 0, 11),
            title: safeStr(ev.title, "Event", 96),
            kind: (ev.kind === "start" || ev.kind === "major" || ev.kind === "award" || ev.kind === "ban" || ev.kind === "org" ? ev.kind : "transfer") as "start" | "transfer" | "major" | "award" | "ban" | "org"
          }))
      : undefined,
    openQualifierState:
      raw.openQualifierState && typeof raw.openQualifierState === "object" && !Array.isArray(raw.openQualifierState)
        ? {
            id: safeStr((raw.openQualifierState as Record<string, unknown>).id, "oq", 32),
            halfYearKey: safeStr((raw.openQualifierState as Record<string, unknown>).halfYearKey, "", 16),
            wins: safeInt((raw.openQualifierState as Record<string, unknown>).wins, 0, 0, 3),
            losses: safeInt((raw.openQualifierState as Record<string, unknown>).losses, 0, 0, 2),
            qualified: Boolean((raw.openQualifierState as Record<string, unknown>).qualified),
            eliminated: Boolean((raw.openQualifierState as Record<string, unknown>).eliminated)
          }
        : null,
    mediaDayMonthKey: typeof raw.mediaDayMonthKey === "string" ? raw.mediaDayMonthKey.slice(0, 12) : undefined,
    careerArcCooldownMonthKey: typeof raw.careerArcCooldownMonthKey === "string" ? raw.careerArcCooldownMonthKey.slice(0, 12) : undefined,
    activeCareerArc:
      raw.activeCareerArc && typeof raw.activeCareerArc === "object" && !Array.isArray(raw.activeCareerArc)
        ? (() => {
            const a = raw.activeCareerArc as Record<string, unknown>;
            const kind = a.kind;
            if (kind !== "bench_revenge" && kind !== "igl_star_clash" && kind !== "transfer_saga" && kind !== "post_major_press") return null;
            const ep = safeInt(a.episode, 1, 1, 3) as 1 | 2 | 3;
            return {
              id: safeStr(a.id, `arc-${kind}`, 48),
              kind,
              episode: ep,
              opponentOrTeam: typeof a.opponentOrTeam === "string" ? safeStr(a.opponentOrTeam, "Vitality", 40) : undefined,
              momentum: safeInt(a.momentum, 0, 0, 10),
              startedMonthKey: safeStr(a.startedMonthKey, "", 12)
            };
          })()
        : null,
    fantasyTeam:
      raw.fantasyTeam && typeof raw.fantasyTeam === "object" && !Array.isArray(raw.fantasyTeam)
        ? {
            eventKey: safeStr((raw.fantasyTeam as Record<string, unknown>).eventKey, "", 12),
            players: Array.isArray((raw.fantasyTeam as Record<string, unknown>).players)
              ? ((raw.fantasyTeam as Record<string, unknown>).players as Array<Record<string, unknown>>)
                  .slice(0, 5)
                  .map((p) => ({
                    name: safeStr(p?.name, "Pro", 32),
                    team: safeStr(p?.team, "Team", 32),
                    cost: safeInt(p?.cost, 150000, 100000, 300000),
                    role: (p?.role === "AWPer" || p?.role === "Entry" || p?.role === "IGL" || p?.role === "Lurker" ? p.role : "Support") as RoleId
                  }))
              : [],
            captainName: safeStr((raw.fantasyTeam as Record<string, unknown>).captainName, "", 32),
            score: typeof (raw.fantasyTeam as Record<string, unknown>).score === "number" ? safeInt((raw.fantasyTeam as Record<string, unknown>).score, 0, 0, 1000) : undefined,
            resolved: Boolean((raw.fantasyTeam as Record<string, unknown>).resolved)
          }
        : null,
    ownedRealEstate: Array.isArray(raw.ownedRealEstate)
      ? (raw.ownedRealEstate as unknown[])
          .filter((x): x is "apartment" | "gaming_house" | "cybercafe" => x === "apartment" || x === "gaming_house" || x === "cybercafe")
          .slice(0, 3)
      : undefined,
    eloHistory: Array.isArray(raw.eloHistory)
      ? (raw.eloHistory as Array<Record<string, unknown>>)
          .slice(-48)
          .filter((p) => p && typeof p === "object")
          .map((p) => ({
            year: safeInt(p.year, 2026, 2013, 2100),
            month: safeInt(p.month, 0, 0, 11),
            elo: safeInt(p.elo, 1000, 100, 5000),
            rating: safeNum(p.rating, 1.0, 0.4, 2.0)
          }))
      : undefined,
    competitiveRegion:
      raw.competitiveRegion === "EU" || raw.competitiveRegion === "NA" || raw.competitiveRegion === "SA" || raw.competitiveRegion === "CIS" || raw.competitiveRegion === "ASIA"
        ? raw.competitiveRegion
        : undefined,
    languageBarrierMonths: typeof raw.languageBarrierMonths === "number" ? safeInt(raw.languageBarrierMonths, 0, 0, 6) : undefined,
    newgenPool: Array.isArray(raw.newgenPool)
      ? (raw.newgenPool as Array<Record<string, unknown>>)
          .slice(0, 8)
          .filter((n) => n && typeof n === "object")
          .map((n) => ({
            id: safeStr(n.id, "ng", 32),
            name: safeStr(n.name, "Talent", 24),
            flag: safeStr(n.flag, "🇪🇺", 8),
            role: (n.role === "AWPer" || n.role === "Entry" || n.role === "IGL" || n.role === "Lurker" ? n.role : "Support") as RoleId,
            age: safeInt(n.age, 17, 15, 22),
            potential: safeInt(n.potential, 80, 60, 99),
            elo: safeInt(n.elo, 1900, 1500, 2800),
            region: (n.region === "NA" || n.region === "SA" || n.region === "CIS" || n.region === "ASIA" ? n.region : "EU") as PlayerState["competitiveRegion"] & string
          }))
      : undefined,
    proConfig:
      raw.proConfig && typeof raw.proConfig === "object" && !Array.isArray(raw.proConfig)
        ? {
            dpi: safeInt((raw.proConfig as Record<string, unknown>).dpi, 400, 200, 3200),
            sens: safeNum((raw.proConfig as Record<string, unknown>).sens, 2.0, 0.3, 6.0),
            res:
              (raw.proConfig as Record<string, unknown>).res === "16:9 Native" ||
              (raw.proConfig as Record<string, unknown>).res === "16:10"
                ? ((raw.proConfig as Record<string, unknown>).res as "16:9 Native" | "16:10")
                : "4:3 Stretched",
            hz:
              (raw.proConfig as Record<string, unknown>).hz === 60 ||
              (raw.proConfig as Record<string, unknown>).hz === 144 ||
              (raw.proConfig as Record<string, unknown>).hz === 240 ||
              (raw.proConfig as Record<string, unknown>).hz === 360 ||
              (raw.proConfig as Record<string, unknown>).hz === 540
                ? ((raw.proConfig as Record<string, unknown>).hz as 60 | 144 | 240 | 360 | 540)
                : 60,
            gearOwned: Array.isArray((raw.proConfig as Record<string, unknown>).gearOwned)
              ? ((raw.proConfig as Record<string, unknown>).gearOwned as unknown[])
                  .filter((x): x is string => typeof x === "string")
                  .slice(0, 10)
              : []
          }
        : undefined,
    coachAwards: typeof raw.coachAwards === "number" ? safeInt(raw.coachAwards, 0, 0, 30) : undefined,
    liveCoachMatch:
      raw.liveCoachMatch && typeof raw.liveCoachMatch === "object" && !Array.isArray(raw.liveCoachMatch)
        ? (() => {
            const m = raw.liveCoachMatch as Record<string, unknown>;
            return {
              mapNames: Array.isArray(m.mapNames) ? (m.mapNames as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 3) : ["Mirage", "Inferno", "Nuke"],
              mapIndex: safeInt(m.mapIndex, 0, 0, 2),
              scoreUs: safeInt(m.scoreUs, 0, 0, 3),
              scoreThem: safeInt(m.scoreThem, 0, 0, 3),
              momentum: safeNum(m.momentum, 0, -100, 100),
              timeoutsLeft: safeInt(m.timeoutsLeft, 2, 0, 4),
              finished: Boolean(m.finished),
              won: Boolean(m.won)
            };
          })()
        : null,
    pendingLockerDrama:
      raw.pendingLockerDrama && typeof raw.pendingLockerDrama === "object" && !Array.isArray(raw.pendingLockerDrama)
        ? (() => {
            const d = raw.pendingLockerDrama as Record<string, unknown>;
            return {
              id: safeStr(d.id, "drama", 40),
              title: safeStr(d.title, "Conflit", 80),
              desc: safeStr(d.desc, "", 200),
              choices: Array.isArray(d.choices) ? (d.choices as NonNullable<PlayerState["pendingLockerDrama"]>["choices"]).slice(0, 4) : []
            };
          })()
        : null,
    runSeed: typeof raw.runSeed === "string" ? raw.runSeed.slice(0, 32) : undefined,
    prRedemptionMonthKey: typeof raw.prRedemptionMonthKey === "string" ? raw.prRedemptionMonthKey.slice(0, 12) : undefined,
    mentorPerks: Array.isArray(raw.mentorPerks)
      ? (raw.mentorPerks as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 8)
      : undefined,
    incomingOffer:
      raw.incomingOffer && typeof raw.incomingOffer === "object" && !Array.isArray(raw.incomingOffer)
        ? {
            teamName: safeStr((raw.incomingOffer as Record<string, unknown>).teamName, "Team", 40),
            tier: ((raw.incomingOffer as Record<string, unknown>).tier === 1 || (raw.incomingOffer as Record<string, unknown>).tier === 2 ? (raw.incomingOffer as Record<string, unknown>).tier : 3) as 1 | 2 | 3,
            country: safeStr((raw.incomingOffer as Record<string, unknown>).country, "🇪🇺", 8),
            salary: safeInt((raw.incomingOffer as Record<string, unknown>).salary, 1000, 200, 30000),
            months: safeInt((raw.incomingOffer as Record<string, unknown>).months, 12, 3, 36),
            expiresMonthKey: safeStr((raw.incomingOffer as Record<string, unknown>).expiresMonthKey, "", 12)
          }
        : null,
    teamStickersOwned: Array.isArray(raw.teamStickersOwned)
      ? (raw.teamStickersOwned as Array<Record<string, unknown>>)
          .slice(0, 60)
          .filter((s) => s && typeof s === "object")
          .map((s) => ({
            id: safeStr(s.id, "st", 32),
            team: safeStr(s.team, "Team", 32),
            rarity: (s.rarity === "Gold" || s.rarity === "Holo" ? s.rarity : "Paper") as "Paper" | "Holo" | "Gold",
            value: safeNum(s.value, 0.45, 0.1, 50)
          }))
      : undefined,
    careerRecords:
      raw.careerRecords && typeof raw.careerRecords === "object" && !Array.isArray(raw.careerRecords)
        ? {
            bestMatchRating: safeNum((raw.careerRecords as Record<string, unknown>).bestMatchRating, 0, 0, 2.5),
            bestWinStreak: safeInt((raw.careerRecords as Record<string, unknown>).bestWinStreak, 0, 0, 500),
            currentWinStreak: safeInt((raw.careerRecords as Record<string, unknown>).currentWinStreak, 0, 0, 500),
            biggestPrize: safeInt((raw.careerRecords as Record<string, unknown>).biggestPrize, 0, 0, 5_000_000),
            youngestMajorAge: typeof (raw.careerRecords as Record<string, unknown>).youngestMajorAge === "number" ? safeInt((raw.careerRecords as Record<string, unknown>).youngestMajorAge, 18, 14, 50) : null
          }
        : undefined,
    allStarMonthKey: typeof raw.allStarMonthKey === "string" ? raw.allStarMonthKey.slice(0, 8) : undefined,
    skinMarketIndex: typeof raw.skinMarketIndex === "number" ? safeNum(raw.skinMarketIndex, 1.0, 0.84, 1.18) : undefined,
    casterDesk:
      raw.casterDesk && typeof raw.casterDesk === "object" && !Array.isArray(raw.casterDesk)
        ? {
            active: Boolean((raw.casterDesk as Record<string, unknown>).active),
            role: (raw.casterDesk as Record<string, unknown>).role === "Caster" ? "Caster" : "Analyst",
            salary: safeInt((raw.casterDesk as Record<string, unknown>).salary, 1600, 500, 5000),
            broadcastsMonth: safeInt((raw.casterDesk as Record<string, unknown>).broadcastsMonth, 0, 0, 3),
            monthKey: safeStr((raw.casterDesk as Record<string, unknown>).monthKey, "", 12)
          }
        : null,
    academyLoan:
      raw.academyLoan && typeof raw.academyLoan === "object" && !Array.isArray(raw.academyLoan)
        ? {
            teamName: safeStr((raw.academyLoan as Record<string, unknown>).teamName, "T2 Team", 40),
            tier: 2,
            monthsLeft: safeInt((raw.academyLoan as Record<string, unknown>).monthsLeft, 1, 1, 3),
            salary: safeInt((raw.academyLoan as Record<string, unknown>).salary, 1350, 500, 4000)
          }
        : null,
    coachKpi:
      raw.coachKpi && typeof raw.coachKpi === "object" && !Array.isArray(raw.coachKpi)
        ? (() => {
            const k = raw.coachKpi as Record<string, unknown>;
            const kd = k.kind === "rating" || k.kind === "matches" || k.kind === "prac" || k.kind === "wins" ? k.kind : "matches";
            const st = k.status === "achieved" || k.status === "failed" ? k.status : "active";
            return {
              id: safeStr(k.id, "kpi", 48),
              monthKey: safeStr(k.monthKey, "", 10),
              kind: kd,
              target: safeNum(k.target, 3, 0, 200),
              startMatches: safeInt(k.startMatches, 0, 0, 50_000),
              startWins: safeInt(k.startWins, 0, 0, 50_000),
              startRatingSum: safeNum(k.startRatingSum, 0, 0, 200_000),
              rewardCash: safeInt(k.rewardCash, 200, 0, 20_000),
              trustDelta: safeInt(k.trustDelta, 8, 0, 30),
              status: st
            };
          })()
        : null,
    insiderCredibility: typeof raw.insiderCredibility === "number" ? safeNum(raw.insiderCredibility, 50, 0, 100) : undefined,
    insiderLeaks: Array.isArray(raw.insiderLeaks)
      ? (raw.insiderLeaks as Array<Record<string, unknown>>)
          .slice(0, 12)
          .filter((l) => l && typeof l === "object" && typeof l.id === "string")
          .map((l) => ({
            id: safeStr(l.id, "leak", 48),
            headline: safeStr(l.headline, "", 200),
            targetTeam: safeStr(l.targetTeam, "Team", 48),
            targetPlayer: safeStr(l.targetPlayer, "Pro", 48),
            confidence: (l.confidence === "risky" ? "risky" : "verified") as "verified" | "risky",
            monthKey: safeStr(l.monthKey, "", 10),
            status: (l.status === "confirmed" || l.status === "busted" ? l.status : "pending") as "pending" | "confirmed" | "busted"
          }))
      : undefined,
    workshopProgress:
      raw.workshopProgress && typeof raw.workshopProgress === "object" && !Array.isArray(raw.workshopProgress)
        ? Object.fromEntries(
            Object.entries(raw.workshopProgress as Record<string, unknown>)
              .slice(0, 10)
              .map(([k, v]) => [safeStr(k, "map", 32), safeInt(v, 0, 0, 100_000)])
          )
        : undefined,
    dailyMissions:
      raw.dailyMissions && typeof raw.dailyMissions === "object" && !Array.isArray(raw.dailyMissions)
        ? (() => {
            const dm = raw.dailyMissions as Record<string, unknown>;
            const list = Array.isArray(dm.missions)
              ? (dm.missions as Array<Record<string, unknown>>)
                  .slice(0, 5)
                  .filter((m) => m && typeof m === "object")
                  .map((m) => ({
                    id: safeStr(m.id, "m", 40),
                    kind: (m.kind === "workshop" || m.kind === "train" ? m.kind : "match") as "match" | "workshop" | "train",
                    label: safeStr(m.label, "Mission", 80),
                    progress: safeInt(m.progress, 0, 0, 20),
                    target: safeInt(m.target, 1, 1, 20),
                    claimed: Boolean(m.claimed),
                    rewardCash: safeInt(m.rewardCash, 50, 0, 5000),
                    rewardFans: safeInt(m.rewardFans, 30, 0, 5000)
                  }))
              : [];
            return { dayKey: safeStr(dm.dayKey, "", 14), missions: list, streak: safeInt(dm.streak, 0, 0, 3650) };
          })()
        : null,
    intlBootcamp:
      raw.intlBootcamp && typeof raw.intlBootcamp === "object" && !Array.isArray(raw.intlBootcamp)
        ? (() => {
            const ib = raw.intlBootcamp as Record<string, unknown>;
            const reg = ib.region === "NA" || ib.region === "ASIA" ? ib.region : "EU";
            return {
              region: reg as "EU" | "NA" | "ASIA",
              cost: safeInt(ib.cost, 450, 0, 10_000),
              jetlagShield: safeInt(ib.jetlagShield, 85, 0, 100),
              chemBoost: safeInt(ib.chemBoost, 6, 0, 30),
              monthKey: safeStr(ib.monthKey, "", 10)
            };
          })()
        : null,
    gearSponsor:
      raw.gearSponsor && typeof raw.gearSponsor === "object" && !Array.isArray(raw.gearSponsor)
        ? (() => {
            const gs = raw.gearSponsor as Record<string, unknown>;
            const id = gs.id === "logitech" || gs.id === "razer" || gs.id === "wooting" ? gs.id : "zowie";
            return {
              id: id as "zowie" | "logitech" | "razer" | "wooting",
              name: safeStr(gs.name, "ZOWIE BenQ", 32),
              monthlyPay: safeInt(gs.monthlyPay, 350, 0, 10_000),
              majorBonus: safeInt(gs.majorBonus, 2500, 0, 50_000)
            };
          })()
        : null,
    gearSponsorClaimed: Array.isArray(raw.gearSponsorClaimed) ? (raw.gearSponsorClaimed as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 8) : undefined,
    podcastMonthKey: typeof raw.podcastMonthKey === "string" ? raw.podcastMonthKey.slice(0, 10) : undefined,
    claimedBounties: Array.isArray(raw.claimedBounties) ? (raw.claimedBounties as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 12) : undefined,
    overwatchMonthKey: typeof raw.overwatchMonthKey === "string" ? raw.overwatchMonthKey.slice(0, 10) : undefined,
    gamingHouseUpgrades: Array.isArray(raw.gamingHouseUpgrades) ? (raw.gamingHouseUpgrades as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 8) : undefined,
    merchMonthKey: typeof raw.merchMonthKey === "string" ? raw.merchMonthKey.slice(0, 10) : undefined,
    vipFanClub: typeof raw.vipFanClub === "boolean" ? raw.vipFanClub : undefined,
    academyBonusMonthKey: typeof raw.academyBonusMonthKey === "string" ? raw.academyBonusMonthKey.slice(0, 10) : undefined,
    charityYear: typeof raw.charityYear === "number" ? safeInt(raw.charityYear, 2026, 2013, 2100) : undefined,
    mentalResetMonthKey: typeof raw.mentalResetMonthKey === "string" ? raw.mentalResetMonthKey.slice(0, 10) : undefined,
    replayAnalyzedDayKey: typeof raw.replayAnalyzedDayKey === "string" ? raw.replayAnalyzedDayKey.slice(0, 12) : undefined,
    twitchPartnerMonthKey: typeof raw.twitchPartnerMonthKey === "string" ? raw.twitchPartnerMonthKey.slice(0, 10) : undefined,
    rngStep: typeof raw.rngStep === "number" ? safeInt(raw.rngStep, 0, 0, 1_000_000) : 0,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    grandSlamProgress: Array.isArray(raw.grandSlamProgress)
      ? (raw.grandSlamProgress as unknown[])
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)))
          .slice(-10)
          .map((g) => ({
            year: safeInt(g.year, 2026, 2013, 2100),
            month: safeInt(g.month, 0, 0, 11),
            eventName: safeStr(g.eventName, "Big Event", 48),
            teamName: safeStr(g.teamName, "Mix", 36),
            won: typeof g.won === "boolean" ? g.won : true
          }))
      : undefined,
    grandSlamWins: typeof raw.grandSlamWins === "number" ? safeInt(raw.grandSlamWins, 0, 0, 50) : undefined,
    namedMvpMedals: Array.isArray(raw.namedMvpMedals)
      ? (raw.namedMvpMedals as unknown[])
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)))
          .slice(0, 40)
          .map((m) => ({
            year: safeInt(m.year, 2026, 2013, 2100),
            eventName: safeStr(m.eventName, "Big Event", 48),
            rating: safeNum(m.rating, 1.15, 0.5, 4.0)
          }))
      : undefined,
    franchiseTeam: typeof raw.franchiseTeam === "string" ? raw.franchiseTeam.slice(0, 36) : undefined,
    seasonFatigue: typeof raw.seasonFatigue === "number" ? safeInt(raw.seasonFatigue, 0, 0, 100) : undefined,
    fatigueSkipMonthKey: typeof raw.fatigueSkipMonthKey === "string" ? raw.fatigueSkipMonthKey.slice(0, 10) : undefined,
    majorRosterLockedUntil: typeof raw.majorRosterLockedUntil === "string" ? raw.majorRosterLockedUntil.slice(0, 48) : undefined,
    pendingStandIn:
      raw.pendingStandIn && typeof raw.pendingStandIn === "object" && !Array.isArray(raw.pendingStandIn)
        ? {
            teamName: safeStr((raw.pendingStandIn as Record<string, unknown>).teamName, "Team", 40),
            eventName: safeStr((raw.pendingStandIn as Record<string, unknown>).eventName, "Event", 64),
            monthKey: safeStr((raw.pendingStandIn as Record<string, unknown>).monthKey, "", 12)
          }
        : null,
    lastStandInMonthKey: typeof raw.lastStandInMonthKey === "string" ? raw.lastStandInMonthKey.slice(0, 12) : undefined,
    standInChampionCount: typeof raw.standInChampionCount === "number" ? safeInt(raw.standInChampionCount, 0, 0, 100) : undefined,
    seasonDerbyWins: typeof raw.seasonDerbyWins === "number" ? safeInt(raw.seasonDerbyWins, 0, 0, 500) : undefined,
    genuinePins: Array.isArray(raw.genuinePins)
      ? (raw.genuinePins as unknown[])
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)))
          .slice(0, 12)
          .map((p) => ({
            id: safeStr(p.id, "pin", 32),
            name: safeStr(p.name, "Genuine Pin", 48),
            icon: safeStr(p.icon, "📌", 12),
            rarity: (p.rarity === "gold" || p.rarity === "mythic" ? p.rarity : "rare") as "rare" | "mythic" | "gold"
          }))
      : undefined,
    careerHighlights: Array.isArray(raw.careerHighlights)
      ? (raw.careerHighlights as unknown[])
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)))
          .slice(0, 3)
          .map((h) => ({
            kind: safeStr(h.kind, "Highlight", 32),
            label: safeStr(h.label, "Highlight", 96),
            rating: safeNum(h.rating, 1.0, 0.1, 4.0),
            year: safeInt(h.year, 2026, 2013, 2100),
            ...(typeof h.map === "string" && h.map.trim().length > 0 ? { map: safeStr(h.map, "Mirage", 24) } : {})
          }))
      : undefined,
    signatureDrop:
      raw.signatureDrop && typeof raw.signatureDrop === "object" && !Array.isArray(raw.signatureDrop)
        ? (() => {
            const sd = raw.signatureDrop as Record<string, unknown>;
            const kind = sd.kind === "mousepad" || sd.kind === "jersey" || sd.kind === "mouse" ? sd.kind : "jersey";
            return {
              itemName: safeStr(sd.itemName, "Signature Drop", 64),
              kind,
              launchYear: safeInt(sd.launchYear, 2026, 2013, 2100),
              launchMonth: safeInt(sd.launchMonth, 0, 0, 11),
              baseMonthlyPay: safeInt(sd.baseMonthlyPay, 180, 0, 5000),
              ...(typeof sd.lastSpikeEvent === "string" ? { lastSpikeEvent: safeStr(sd.lastSpikeEvent, "", 64) } : {})
            };
          })()
        : null,
    lastChemistryActionMonthKey:
      typeof raw.lastChemistryActionMonthKey === "string" ? raw.lastChemistryActionMonthKey.slice(0, 12) : undefined,
    teamBootcampBuff:
      raw.teamBootcampBuff && typeof raw.teamBootcampBuff === "object" && !Array.isArray(raw.teamBootcampBuff)
        ? {
            targetEvent: safeStr((raw.teamBootcampBuff as Record<string, unknown>).targetEvent, "Event", 64),
            bonusPct: safeInt((raw.teamBootcampBuff as Record<string, unknown>).bonusPct, 4, 0, 20),
            expiresMonthKey: safeStr((raw.teamBootcampBuff as Record<string, unknown>).expiresMonthKey, "", 12)
          }
        : null,
    attitudeScore: typeof raw.attitudeScore === "number" ? safeInt(raw.attitudeScore, 78, 0, 100) : 78,
    lockerWarnings: typeof raw.lockerWarnings === "number" ? safeInt(raw.lockerWarnings, 0, 0, 10) : 0,
    benchReason: raw.benchReason === "behavior" || raw.benchReason === "performance" ? raw.benchReason : null,
    captainRank: Boolean(raw.captainRank),
    redemptionRequired: Boolean(raw.redemptionRequired),
    pendingCriticalDialogue:
      raw.pendingCriticalDialogue && typeof raw.pendingCriticalDialogue === "object" && !Array.isArray(raw.pendingCriticalDialogue)
        ? (() => {
            const dlg = raw.pendingCriticalDialogue as Record<string, unknown>;
            const choices = Array.isArray(dlg.choices)
              ? (dlg.choices as unknown[])
                  .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)))
                  .slice(0, 4)
                  .map((c, idx) => ({
                    id: safeStr(c.id, `choice_${idx}`, 24),
                    label: safeStr(c.label, "Répondre", 96),
                    tone: (c.tone === "leader" || c.tone === "toxic" ? c.tone : "neutral") as "leader" | "neutral" | "toxic",
                    attitudeDelta: safeInt(c.attitudeDelta, 0, -40, 40),
                    chemDelta: safeInt(c.chemDelta, 0, -40, 40),
                    trustDelta: safeInt(c.trustDelta, 0, -40, 40),
                    repDelta: safeInt(c.repDelta, 0, -25, 25),
                    ...(typeof c.fanDelta === "number" ? { fanDelta: safeInt(c.fanDelta, 0, -5000, 10000) } : {}),
                    ...(typeof c.salaryBumpPct === "number" ? { salaryBumpPct: safeInt(c.salaryBumpPct, 0, 0, 30) } : {}),
                    summary: safeStr(c.summary, "Décision prise", 96)
                  }))
              : [];
            if (choices.length === 0) return null;
            const kind =
              dlg.kind === "locker_crisis" || dlg.kind === "ultimatum" || dlg.kind === "captain_offer" || dlg.kind === "discipline"
                ? dlg.kind
                : "post_match";
            return {
              id: safeStr(dlg.id, "dlg", 48),
              speaker: safeStr(dlg.speaker, "Staff", 48),
              title: safeStr(dlg.title, "Entretien", 96),
              prompt: safeStr(dlg.prompt, "Situation d'équipe.", 240),
              kind,
              choices
            };
          })()
        : null,
    playerAutographs: Array.isArray(raw.playerAutographs)
      ? (raw.playerAutographs as unknown[])
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)))
          .slice(0, 24)
          .map((a) => ({
            id: safeStr(a.id, "auto", 32),
            majorName: safeStr(a.majorName, "Major", 64),
            year: safeInt(a.year, 2026, 2013, 2100),
            rarity: (a.rarity === "Gold" || a.rarity === "Holo" ? a.rarity : "Paper") as "Paper" | "Holo" | "Gold",
            value: safeInt(a.value, 8, 1, 5000)
          }))
      : undefined,
    souvenirTokens: typeof raw.souvenirTokens === "number" ? safeInt(raw.souvenirTokens, 0, 0, 200) : 0,
    pendingTryout:
      raw.pendingTryout && typeof raw.pendingTryout === "object" && !Array.isArray(raw.pendingTryout)
        ? (() => {
            const tr = raw.pendingTryout as Record<string, unknown>;
            return {
              teamName: safeStr(tr.teamName, "Team", 40),
              tier: (tr.tier === 1 ? 1 : 2) as 1 | 2,
              country: safeStr(tr.country, "🇪🇺", 12),
              baseSalary: safeInt(tr.baseSalary, 1500, 300, 30000),
              matchesPlayed: safeInt(tr.matchesPlayed, 0, 0, 3),
              wins: safeInt(tr.wins, 0, 0, 3),
              ratingSum: safeNum(tr.ratingSum, 0, 0, 12),
              monthKey: safeStr(tr.monthKey, "", 12)
            };
          })()
        : null,
    loyaltyBonusYear: typeof raw.loyaltyBonusYear === "number" ? safeInt(raw.loyaltyBonusYear, 2013, 2013, 2100) : undefined,
    watchPartyMonthKey: typeof raw.watchPartyMonthKey === "string" ? raw.watchPartyMonthKey.slice(0, 12) : undefined,
    lastCaptainMoveKey: typeof raw.lastCaptainMoveKey === "string" ? raw.lastCaptainMoveKey.slice(0, 12) : undefined,
    lastTryoutMonthKey: typeof raw.lastTryoutMonthKey === "string" ? raw.lastTryoutMonthKey.slice(0, 12) : undefined,
    orgBudget: typeof raw.orgBudget === "number" && Number.isFinite(raw.orgBudget)
      ? Math.max(0, Math.min(50_000_000, Math.round(raw.orgBudget)))
      : undefined,
    proMarket: raw.proMarket && typeof raw.proMarket === "object" && !Array.isArray(raw.proMarket)
      ? Object.fromEntries(
          Object.entries(raw.proMarket as Record<string, unknown>)
            .filter(([, v]) => Boolean(v && typeof v === "object" && !Array.isArray(v)))
            .slice(0, 260)
            .map(([k, v]) => {
              const p = v as Record<string, unknown>;
              return [
                k.slice(0, 48),
                {
                  name: typeof p.name === "string" ? p.name.slice(0, 36) : k.slice(0, 36),
                  teamName: typeof p.teamName === "string" ? p.teamName.slice(0, 48) : "Agent Libre",
                  role: (["AWPer", "IGL", "Entry", "Lurker", "Support"].includes(String(p.role)) ? String(p.role) : "Support") as RoleId,
                  age: typeof p.age === "number" ? safeInt(p.age, 22, 14, 45) : 22,
                  rating: typeof p.rating === "number" && Number.isFinite(p.rating) ? clamp(Number(p.rating.toFixed(3)), 0.5, 1.7) : 1.05,
                  potential: typeof p.potential === "number" && Number.isFinite(p.potential) ? clamp(Number(p.potential.toFixed(2)), 0.8, 1.5) : 1.12,
                  peakAge: typeof p.peakAge === "number" ? safeInt(p.peakAge, 24, 19, 30) : 24,
                  declineAge: typeof p.declineAge === "number" ? safeInt(p.declineAge, 30, 25, 38) : 30,
                  formTrend: (["rising", "prime", "declining"].includes(String(p.formTrend)) ? String(p.formTrend) : "prime") as "rising" | "prime" | "declining",
                  contractMonthsLeft: typeof p.contractMonthsLeft === "number"
                    ? (p.teamName === "Agent Libre" ? 0 : safeInt(p.contractMonthsLeft, 18, 0, 48))
                    : (p.teamName === "Agent Libre" ? 0 : 18),
                  salary: typeof p.salary === "number" ? safeInt(p.salary, 3000, 0, 200_000) : 3000,
                  buyout: typeof p.buyout === "number" ? safeInt(p.buyout, 150_000, 0, 20_000_000) : 150_000,
                  stars: typeof p.stars === "number" ? safeInt(p.stars, 3, 1, 5) : 3
                }
              ];
            })
        )
      : undefined,
    pendingMercatoProposal: (() => {
      const p = raw.pendingMercatoProposal;
      if (!p || typeof p !== "object" || Array.isArray(p)) return null;
      const obj = p as Record<string, unknown>;
      return {
        id: typeof obj.id === "string" ? obj.id.slice(0, 48) : "prop_migrated",
        mode: (obj.mode === "3team" ? "3team" : "2team") as "2team" | "3team",
        initiatorTeam: typeof obj.initiatorTeam === "string" ? obj.initiatorTeam.slice(0, 48) : "Rival",
        thirdTeam: typeof obj.thirdTeam === "string" ? obj.thirdTeam.slice(0, 48) : undefined,
        giveToPlayerName: typeof obj.giveToPlayerName === "string" ? obj.giveToPlayerName.slice(0, 36) : "Player",
        giveToPlayerTeam: typeof obj.giveToPlayerTeam === "string" ? obj.giveToPlayerTeam.slice(0, 48) : "Rival",
        giveToPlayerRole: (["AWPer", "IGL", "Entry", "Lurker", "Support"].includes(String(obj.giveToPlayerRole)) ? String(obj.giveToPlayerRole) : "Support") as RoleId,
        giveToPlayerStars: typeof obj.giveToPlayerStars === "number" ? safeInt(obj.giveToPlayerStars, 3, 1, 5) : 3,
        giveToPlayerMonthsLeft: typeof obj.giveToPlayerMonthsLeft === "number" ? safeInt(obj.giveToPlayerMonthsLeft, 18, 1, 48) : 18,
        giveToPlayerSalary: typeof obj.giveToPlayerSalary === "number" ? safeInt(obj.giveToPlayerSalary, 3000, 0, 200_000) : 3000,
        askFromPlayerIds: Array.isArray(obj.askFromPlayerIds) ? obj.askFromPlayerIds.filter((x): x is string => typeof x === "string").slice(0, 2) : [],
        askFromPlayerNames: Array.isArray(obj.askFromPlayerNames) ? obj.askFromPlayerNames.filter((x): x is string => typeof x === "string").slice(0, 2) : [],
        cashDelta: typeof obj.cashDelta === "number" && Number.isFinite(obj.cashDelta) ? safeInt(obj.cashDelta, 0, 0, 1_000_000) : 0,
        summary: typeof obj.summary === "string" ? obj.summary.slice(0, 200) : "Offre mercato",
        reason: typeof obj.reason === "string" ? obj.reason.slice(0, 120) : "Besoins IA",
        createdMonthKey: typeof obj.createdMonthKey === "string" ? obj.createdMonthKey.slice(0, 12) : ""
      };
    })(),
    mercatoHistory: Array.isArray(raw.mercatoHistory)
      ? (raw.mercatoHistory as unknown[])
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)))
          .slice(0, 24)
          .map((item, i) => ({
            id: typeof item.id === "string" ? item.id.slice(0, 48) : `mh_${i}`,
            year: typeof item.year === "number" ? safeInt(item.year, 2026, 2012, 2099) : 2026,
            month: typeof item.month === "number" ? safeInt(item.month, 0, 0, 11) : 0,
            mode: (["buyout", "sell", "2team", "3team", "ai_trade", "counter"].includes(String(item.mode))
              ? String(item.mode)
              : "2team") as "buyout" | "sell" | "2team" | "3team" | "ai_trade" | "counter",
            summary: typeof item.summary === "string" ? item.summary.slice(0, 160) : "Transfert",
            ...(typeof item.cashDelta === "number" && Number.isFinite(item.cashDelta)
              ? { cashDelta: safeInt(item.cashDelta, 0, -50_000_000, 50_000_000) }
              : {})
          }))
      : [],
    netMercatoBalance: typeof raw.netMercatoBalance === "number" && Number.isFinite(raw.netMercatoBalance)
      ? safeInt(raw.netMercatoBalance, 0, -500_000_000, 500_000_000)
      : undefined,
    pendingInstallmentDebt: typeof raw.pendingInstallmentDebt === "number" && Number.isFinite(raw.pendingInstallmentDebt) && raw.pendingInstallmentDebt > 0
      ? safeInt(raw.pendingInstallmentDebt, 0, 0, 50_000_000)
      : 0,
    lastRenegotiationKey: typeof raw.lastRenegotiationKey === "string" ? raw.lastRenegotiationKey.slice(0, 16) : undefined,
    careerPeakSalary: typeof raw.careerPeakSalary === "number" && Number.isFinite(raw.careerPeakSalary) && raw.careerPeakSalary > 0
      ? safeInt(raw.careerPeakSalary, 0, 0, 5_000_000)
      : 0,
    biggestBuyoutPaid: typeof raw.biggestBuyoutPaid === "number" && Number.isFinite(raw.biggestBuyoutPaid) && raw.biggestBuyoutPaid > 0
      ? safeInt(raw.biggestBuyoutPaid, 0, 0, 50_000_000)
      : 0,
    totalOrgPrizeMoney: typeof raw.totalOrgPrizeMoney === "number" && Number.isFinite(raw.totalOrgPrizeMoney) && raw.totalOrgPrizeMoney > 0
      ? safeInt(raw.totalOrgPrizeMoney, 0, 0, 500_000_000)
      : 0,
    sellOnEarnedTotal: typeof raw.sellOnEarnedTotal === "number" && Number.isFinite(raw.sellOnEarnedTotal) && raw.sellOnEarnedTotal > 0
      ? safeInt(raw.sellOnEarnedTotal, 0, 0, 500_000_000)
      : 0,
    deadlineDealsCount: typeof raw.deadlineDealsCount === "number" && Number.isFinite(raw.deadlineDealsCount) && raw.deadlineDealsCount > 0
      ? safeInt(raw.deadlineDealsCount, 0, 0, 500)
      : 0,
    agentGoalClaimedYear: typeof raw.agentGoalClaimedYear === "number" && Number.isFinite(raw.agentGoalClaimedYear) && raw.agentGoalClaimedYear >= 2013
      ? safeInt(raw.agentGoalClaimedYear, 2013, 2013, 2099)
      : undefined,
    pendingBiddingWar: (() => {
      const bw = raw.pendingBiddingWar;
      if (!bw || typeof bw !== "object" || Array.isArray(bw)) return null;
      const obj = bw as Record<string, unknown>;
      const rivalTeam = safeStr(obj.rivalTeam, "", 48).trim();
      const targetName = safeStr(obj.targetName, "", 48).trim();
      const dealType = obj.dealType === "installment" || obj.dealType === "resale_clause" ? obj.dealType : "full";
      const sellOnPct: 10 | 15 | 25 = obj.sellOnPct === 10 || obj.sellOnPct === 25 ? obj.sellOnPct : 15;
      const matchCash = typeof obj.matchCash === "number" && Number.isFinite(obj.matchCash) && obj.matchCash > 0 ? safeInt(obj.matchCash, 0, 1, 50_000_000) : 0;
      const baseCash = typeof obj.baseCash === "number" && Number.isFinite(obj.baseCash) && obj.baseCash >= 0 ? safeInt(obj.baseCash, 0, 0, matchCash || 50_000_000) : 0;
      const boostPct = typeof obj.boostPct === "number" && Number.isFinite(obj.boostPct) ? safeInt(obj.boostPct, 8, 5, 25) : 8;
      const sellIds = Array.isArray(obj.sellIds)
        ? obj.sellIds.filter((x): x is string => typeof x === "string").map((x) => safeStr(x, "", 48).trim()).filter(Boolean).slice(0, 2)
        : [];
      if (!rivalTeam || !targetName || matchCash <= 0) return null;
      return { rivalTeam, targetName, baseCash, matchCash, dealType, sellOnPct, sellIds, boostPct };
    })(),
    eraInflationShownYears: Array.isArray(raw.eraInflationShownYears)
      ? [...new Set((raw.eraInflationShownYears as unknown[])
          .filter((x): x is number => typeof x === "number" && Number.isFinite(x) && x >= 2013 && x <= 2099)
          .map((x) => Math.floor(x)))].slice(-20)
      : [],
    sellOnClauses: (() => {
      if (!raw.sellOnClauses || typeof raw.sellOnClauses !== "object" || Array.isArray(raw.sellOnClauses)) return {};
      const out: Record<string, { club: string; pct: number }> = {};
      const blocked = new Set(["__proto__", "constructor", "prototype"]);
      for (const [k, v] of Object.entries(raw.sellOnClauses as Record<string, unknown>)) {
        if (Object.keys(out).length >= 40) break;
        const safeKey = k.trim().toLowerCase().slice(0, 40);
        if (!safeKey || blocked.has(safeKey)) continue;
        if (!v || typeof v !== "object" || Array.isArray(v)) continue;
        const obj = v as Record<string, unknown>;
        const club = safeStr(obj.club, "", 48).trim();
        const pct = typeof obj.pct === "number" && Number.isFinite(obj.pct) ? safeInt(obj.pct, 15, 1, 50) : 15;
        if (club) out[safeKey] = { club, pct };
      }
      return out;
    })(),
    incomingSellOnClauses: (() => {
      if (!raw.incomingSellOnClauses || typeof raw.incomingSellOnClauses !== "object" || Array.isArray(raw.incomingSellOnClauses)) return {};
      const out: Record<string, { buyerClub: string; pct: number }> = {};
      const blocked = new Set(["__proto__", "constructor", "prototype"]);
      for (const [k, v] of Object.entries(raw.incomingSellOnClauses as Record<string, unknown>)) {
        if (Object.keys(out).length >= 40) break;
        const safeKey = k.trim().toLowerCase().slice(0, 40);
        if (!safeKey || blocked.has(safeKey)) continue;
        if (!v || typeof v !== "object" || Array.isArray(v)) continue;
        const obj = v as Record<string, unknown>;
        const buyerClub = safeStr(obj.buyerClub, "", 48).trim();
        const pct = typeof obj.pct === "number" && Number.isFinite(obj.pct) ? safeInt(obj.pct, 15, 1, 50) : 15;
        if (buyerClub) out[safeKey] = { buyerClub, pct };
      }
      return out;
    })(),
    onTradeBlock: Boolean(raw.onTradeBlock),
    pendingMercatoDrama: (() => {
      const d = raw.pendingMercatoDrama;
      if (!d || typeof d !== "object" || Array.isArray(d)) return null;
      const obj = d as Record<string, unknown>;
      const kind = String(obj.kind);
      if (!["big_buyout", "star_exit", "loan_option", "salary_dump", "trade_block"].includes(kind)) return null;
      const title = safeStr(obj.title, "", 80).trim();
      const detail = safeStr(obj.detail, "", 200).trim();
      if (!title) return null;
      return {
        kind: kind as NonNullable<PlayerState["pendingMercatoDrama"]>["kind"],
        title,
        detail,
        ...(typeof obj.targetName === "string" && obj.targetName.trim() ? { targetName: obj.targetName.trim().slice(0, 40) } : {})
      };
    })(),
    duoPactActive: Boolean(raw.duoPactActive),
    captainRosterGoal: (() => {
      const g = raw.captainRosterGoal;
      if (!g || typeof g !== "object" || Array.isArray(g)) return null;
      const obj = g as Record<string, unknown>;
      const kind = String(obj.kind);
      if (kind !== "chem" && kind !== "rating" && kind !== "matches") return null;
      const monthKey = safeStr(obj.monthKey, "", 12).trim();
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)) return null;
      const safeMatchesPlayed = safeInt(raw.matchesPlayed, 0, 0, 50_000);
      if (kind === "matches") {
        if (typeof obj.baselineMatches !== "number" || !Number.isFinite(obj.baselineMatches) || obj.baselineMatches < 0) {
          return null;
        }
      }
      const baselineMatches =
        typeof obj.baselineMatches === "number" && Number.isFinite(obj.baselineMatches) && obj.baselineMatches >= 0
          ? safeInt(obj.baselineMatches, safeMatchesPlayed, 0, safeMatchesPlayed)
          : safeMatchesPlayed;
      const target =
        kind === "chem"
          ? safeInt(obj.target, 75, 75, 100)
          : kind === "rating"
            ? Number(safeNum(obj.target, 1.12, 1.12, 1.5).toFixed(2))
            : safeInt(obj.target, 3, 3, 10);
      return {
        kind,
        target,
        baselineMatches,
        monthKey,
        claimed: Boolean(obj.claimed)
      };
    })(),
    captainGoalsCompleted:
      typeof raw.captainGoalsCompleted === "number" && Number.isFinite(raw.captainGoalsCompleted) && raw.captainGoalsCompleted > 0
        ? safeInt(raw.captainGoalsCompleted, 0, 0, 500)
        : 0,
    captainMovesCount: typeof raw.captainMovesCount === "number" ? safeInt(raw.captainMovesCount, 0, 0, 200) : 0,
    nemesisNames: Array.isArray(raw.nemesisNames)
      ? (raw.nemesisNames as unknown[])
          .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
          .slice(0, 12)
          .map((n) => n.slice(0, 36))
      : [],
    teamCoachName: typeof raw.teamCoachName === "string" ? raw.teamCoachName.slice(0, 40) : undefined,
    scoutedPlayerNames: Array.isArray(raw.scoutedPlayerNames)
      ? (raw.scoutedPlayerNames as unknown[])
          .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
          .slice(0, 60)
          .map((n) => n.slice(0, 36))
      : [],
    deadlineDayUsedKey: typeof raw.deadlineDayUsedKey === "string" ? raw.deadlineDayUsedKey.slice(0, 16) : undefined,
    activeLoans: (() => {
      if (!Array.isArray(raw.activeLoans)) return [];
      const seen = new Set<string>();
      const out: NonNullable<PlayerState["activeLoans"]> = [];
      for (const x of raw.activeLoans as unknown[]) {
        if (!x || typeof x !== "object" || Array.isArray(x)) continue;
        const l = x as Record<string, unknown>;
        const playerName = safeStr(l.playerName, "", 36).trim();
        const fromTeam = safeStr(l.fromTeam, "", 48).trim();
        const toTeam = safeStr(l.toTeam, "", 48).trim();
        if (!playerName || !fromTeam || !toTeam || fromTeam === toTeam) continue;
        const key = playerName.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
          playerName,
          fromTeam,
          toTeam,
          monthsLeft: typeof l.monthsLeft === "number" ? safeInt(l.monthsLeft, 6, 1, 24) : 6,
          originalRole: (["AWPer", "IGL", "Entry", "Lurker", "Support"].includes(String(l.originalRole)) ? String(l.originalRole) : "Support") as RoleId,
          originalRating: typeof l.originalRating === "number" && Number.isFinite(l.originalRating) ? clamp(Number(l.originalRating.toFixed(2)), 0.5, 1.7) : 1.05,
          ...(typeof l.fillerName === "string" && l.fillerName.trim() ? { fillerName: l.fillerName.trim().slice(0, 40) } : {}),
          ...(typeof l.originalFlag === "string" && l.originalFlag.trim() ? { originalFlag: l.originalFlag.trim().slice(0, 12) } : {}),
          ...(typeof l.originalAffinity === "number" && Number.isFinite(l.originalAffinity) ? { originalAffinity: safeInt(l.originalAffinity, 65, 0, 100) } : {}),
          ...(typeof l.buyOptionPrice === "number" && Number.isFinite(l.buyOptionPrice) && l.buyOptionPrice > 0 ? { buyOptionPrice: safeInt(l.buyOptionPrice, 0, 1, 20_000_000) } : {})
        });
        if (out.length >= 12) break;
      }
      return out;
    })(),
    pendingLoanBuyOption: (() => {
      const p = raw.pendingLoanBuyOption;
      if (!p || typeof p !== "object" || Array.isArray(p)) return null;
      const obj = p as Record<string, unknown>;
      const playerName = safeStr(obj.playerName, "", 36).trim();
      const fromTeam = safeStr(obj.fromTeam, "", 48).trim();
      const toTeam = safeStr(obj.toTeam, "", 48).trim();
      if (!playerName || !fromTeam || !toTeam || fromTeam === toTeam) return null;
      if (typeof obj.price === "number" && Number.isFinite(obj.price) && obj.price <= 0) return null;
      return {
        playerName,
        fromTeam,
        toTeam,
        price: typeof obj.price === "number" && Number.isFinite(obj.price) ? safeInt(obj.price, 50_000, 1, 20_000_000) : 50_000,
        originalRole: (["AWPer", "IGL", "Entry", "Lurker", "Support"].includes(String(obj.originalRole)) ? String(obj.originalRole) : "Support") as RoleId,
        originalRating: typeof obj.originalRating === "number" && Number.isFinite(obj.originalRating) ? clamp(Number(obj.originalRating.toFixed(2)), 0.5, 1.7) : 1.05,
        ...(typeof obj.fillerName === "string" && obj.fillerName.trim() ? { fillerName: obj.fillerName.trim().slice(0, 40) } : {}),
        ...(typeof obj.originalFlag === "string" && obj.originalFlag.trim() ? { originalFlag: obj.originalFlag.trim().slice(0, 12) } : {}),
        ...(typeof obj.originalAffinity === "number" && Number.isFinite(obj.originalAffinity) ? { originalAffinity: safeInt(obj.originalAffinity, 65, 0, 100) } : {})
      };
    })(),
    lastMatchTrace:
      raw.lastMatchTrace && typeof raw.lastMatchTrace === "object" && !Array.isArray(raw.lastMatchTrace)
        ? (() => {
            const tr = raw.lastMatchTrace as Record<string, unknown>;
            const rawRounds = Array.isArray(tr.rounds) ? tr.rounds.slice(-12) : [];
            return {
              map: safeStr(tr.map, "Mirage", 24),
              side: (tr.side === "T" ? "T" : "CT") as "CT" | "T",
              ...(tr.startSide === "CT" || tr.startSide === "T" ? { startSide: tr.startSide } : {}),
              ...(typeof tr.halftimeScore === "string" && /^(?:[0-9]|1[0-9]|2[0-9])-(?:[0-9]|1[0-9]|2[0-9])$/.test(tr.halftimeScore.trim())
                ? { halftimeScore: tr.halftimeScore.trim() }
                : {}),
              ...(typeof tr.overtimePlayed === "boolean" ? { overtimePlayed: tr.overtimePlayed } : {}),
              finalScore: safeStr(tr.finalScore, "13-10", 16),
              won: Boolean(tr.won),
              eloDelta: safeInt(tr.eloDelta, 0, -200, 200),
              rating: safeNum(tr.rating, 1.0, 0.1, 4.0),
              ...(typeof tr.ctRating === "number" ? { ctRating: safeNum(tr.ctRating, 1.0, 0.35, 2.5) } : {}),
              ...(typeof tr.tRating === "number" ? { tRating: safeNum(tr.tRating, 1.0, 0.35, 2.5) } : {}),
              ...(typeof tr.adr === "number" ? { adr: safeInt(tr.adr, 75, 0, 200) } : {}),
              ...(typeof tr.hsPct === "number" ? { hsPct: safeInt(tr.hsPct, 45, 0, 100) } : {}),
              ...(typeof tr.mvpName === "string" ? { mvpName: safeStr(tr.mvpName, "MVP", 32) } : {}),
              ...(typeof tr.openingWon === "number" ? { openingWon: safeInt(tr.openingWon, 0, 0, 60) } : {}),
              ...(typeof tr.openingLost === "number" ? { openingLost: safeInt(tr.openingLost, 0, 0, 60) } : {}),
              ...(tr.competition === "faceit" || tr.competition === "esea" || tr.competition === "esea_playoff" ? { competition: tr.competition } : {}),
              ...(Array.isArray(tr.scoreboard)
                ? {
                    scoreboard: (tr.scoreboard as unknown[])
                      .slice(0, 10)
                      .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)))
                      .map((sb) => ({
                        name: safeStr(sb.name, "Player", 32),
                        flag: safeStr(sb.flag, "🇪🇺", 8),
                        role: (sb.role === "AWPer" || sb.role === "Entry" || sb.role === "IGL" || sb.role === "Lurker" ? sb.role : "Support") as RoleId,
                        isYou: Boolean(sb.isYou),
                        isAlly: Boolean(sb.isAlly),
                        kills: safeInt(sb.kills, 0, 0, 80),
                        deaths: safeInt(sb.deaths, 0, 0, 80),
                        assists: safeInt(sb.assists, 0, 0, 60),
                        adr: safeInt(sb.adr, 0, 0, 200),
                        hsPct: safeInt(sb.hsPct, 0, 0, 100),
                        openingWon: safeInt(sb.openingWon, 0, 0, 60),
                        openingLost: safeInt(sb.openingLost, 0, 0, 60),
                        clutches: safeInt(sb.clutches, 0, 0, 30),
                        rating: safeNum(sb.rating, 1.0, 0.35, 2.5)
                      }))
                  }
                : {}),
              ...(Array.isArray(tr.highlights)
                ? {
                    highlights: (tr.highlights as Array<Record<string, unknown>>)
                      .filter((x) => x && typeof x === "object")
                      .slice(0, 6)
                      .map((hl) => ({
                        kind: (hl.kind as "Ace") ?? "Ace",
                        label: safeStr(hl.label, "Highlight", 64)
                      }))
                  }
                : {}),
              rounds: rawRounds
                .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)))
                .map((r, i) => ({
                  roundIdx: safeInt(r.roundIdx, i + 1, 1, 100),
                  won: Boolean(r.won),
                  buyType: (r.buyType === "force" || r.buyType === "eco" || r.buyType === "save" ? r.buyType : "full") as "full" | "force" | "eco" | "save",
                  pct: safeInt(r.pct, 50, 0, 100),
                  us: safeInt(r.us, 0, 0, 60),
                  them: safeInt(r.them, 0, 0, 60),
                  label: safeStr(r.label, "Round", 64),
                  ...(r.highlight && typeof r.highlight === "object"
                    ? {
                        highlight: {
                          kind: ((r.highlight as Record<string, unknown>).kind as "Ace") ?? "Ace",
                          label: safeStr((r.highlight as Record<string, unknown>).label, "Highlight", 64)
                        }
                      }
                    : {})
                }))
            };
          })()
        : undefined,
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

export function restoreBackupFromSlot(slot: number): PlayerState | null {
  const key = `${SLOT_PREFIX}${slot}`;
  try {
    const raw = localStorage.getItem(`${key}_backup`);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const restored = normalizeLegacySave(parsed as Record<string, unknown>);
    localStorage.setItem(key, JSON.stringify(restored));
    return restored;
  } catch {
    return null;
  }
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

const CLOUD_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_CLOUD_PAYLOAD_BYTES = 150_000;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Optional Supabase Cloud Save sync (PC <-> Mobile PWA) for authenticated users.
 * Every pulled slot passes through `normalizeLegacySave` to validate shape and bounds.
 */
export async function syncSlotsToCloud(
  accessToken: string,
  userId: string
): Promise<{ ok: boolean; synced: number; message: string }> {
  if (!accessToken || !CLOUD_UUID_RE.test(userId)) {
    return { ok: false, synced: 0, message: "Session Cloud invalide." };
  }
  try {
    let synced = 0;
    let attempted = 0;
    const now = Date.now();
    for (let slot = 1; slot <= MAX_SAVE_SLOTS; slot++) {
      const local = loadFromSlot(slot);
      if (!local) continue;
      attempted += 1;
      const payload = wrapCloudSaveEnvelope({ ...local, cloudSyncedAt: now });
      if (JSON.stringify(payload).length > MAX_CLOUD_PAYLOAD_BYTES) continue;
      const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/cloud_saves`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_CONFIG.anonKey,
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates"
        },
        body: JSON.stringify({
          user_id: userId,
          slot,
          payload,
          updated_at: new Date(now).toISOString()
        })
      });
      if (res.ok) synced += 1;
    }
    if (attempted === 0) {
      return { ok: false, synced: 0, message: "Aucun slot local à synchroniser." };
    }
    if (synced === 0) {
      return { ok: false, synced: 0, message: "Synchronisation Cloud refusée par le serveur." };
    }
    return {
      ok: true,
      synced,
      message: `☁️ ${synced} slot(s) synchronisé(s) sur le Cloud.`
    };
  } catch {
    return { ok: false, synced: 0, message: "Erreur réseau lors de la sync Cloud." };
  }
}

export async function pullSlotsFromCloud(
  accessToken: string,
  userId: string
): Promise<{ ok: boolean; pulled: number; message: string }> {
  if (!accessToken || !CLOUD_UUID_RE.test(userId)) {
    return { ok: false, pulled: 0, message: "Session Cloud invalide." };
  }
  try {
    const res = await fetch(
      `${SUPABASE_CONFIG.url}/rest/v1/cloud_saves?user_id=eq.${encodeURIComponent(userId)}&select=slot,payload`,
      {
        headers: {
          apikey: SUPABASE_CONFIG.anonKey,
          Authorization: `Bearer ${accessToken}`
        }
      }
    );
    if (!res.ok) return { ok: false, pulled: 0, message: "Cloud Save indisponible." };
    const rows = (await res.json()) as unknown;
    if (!Array.isArray(rows)) return { ok: false, pulled: 0, message: "Réponse Cloud invalide." };
    let pulled = 0;
    for (const rawRow of rows) {
      if (!isPlainObject(rawRow)) continue;
      const slot = rawRow.slot;
      const payload = rawRow.payload;
      if (typeof slot !== "number" || slot < 1 || slot > MAX_SAVE_SLOTS || !isPlainObject(payload)) continue;
      const isEnveloped = payload.v === 1 && typeof payload.checksum === "string";
      const unwrapped = isEnveloped ? unwrapCloudSaveEnvelope(payload) : null;
      if (isEnveloped && !unwrapped) continue;
      const sanitized = normalizeLegacySave((unwrapped ?? payload) as Record<string, unknown>);
      const rawTs = typeof sanitized._savedAt === "number" && Number.isFinite(sanitized._savedAt) ? sanitized._savedAt : 0;
      const local = loadFromSlot(slot);
      if (!local || rawTs > (local._savedAt ?? 0)) {
        saveToSlot(slot, sanitized);
        pulled += 1;
      }
    }
    return { ok: true, pulled, message: `☁️ ${pulled} slot(s) restauré(s) depuis le Cloud.` };
  } catch {
    return { ok: false, pulled: 0, message: "Erreur réseau lors de la restauration Cloud." };
  }
}

export async function syncSingleSlotToCloud(
  accessToken: string,
  userId: string,
  slot: number
): Promise<boolean> {
  if (!accessToken || !CLOUD_UUID_RE.test(userId)) return false;
  if (slot < 1 || slot > MAX_SAVE_SLOTS) return false;
  const local = loadFromSlot(slot);
  if (!local) return false;
  const now = Date.now();
  const payload = wrapCloudSaveEnvelope({ ...local, cloudSyncedAt: now });
  if (JSON.stringify(payload).length > MAX_CLOUD_PAYLOAD_BYTES) return false;
  try {
    const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/cloud_saves`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_CONFIG.anonKey,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates"
      },
      body: JSON.stringify({
        user_id: userId,
        slot,
        payload,
        updated_at: new Date(now).toISOString()
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export interface CloudSlotComparison {
  slot: number;
  localSummary: string | null;
  cloudSummary: string;
}

export async function previewCloudSaves(
  accessToken: string,
  userId: string
): Promise<CloudSlotComparison[]> {
  if (!accessToken || !CLOUD_UUID_RE.test(userId)) return [];
  try {
    const res = await fetch(
      `${SUPABASE_CONFIG.url}/rest/v1/cloud_saves?user_id=eq.${encodeURIComponent(userId)}&select=slot,payload`,
      { headers: { apikey: SUPABASE_CONFIG.anonKey, Authorization: `Bearer ${accessToken}` } }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as unknown;
    if (!Array.isArray(rows)) return [];
    const out: CloudSlotComparison[] = [];
    for (const rawRow of rows) {
      if (!isPlainObject(rawRow)) continue;
      const slot = rawRow.slot;
      const payload = rawRow.payload;
      if (typeof slot !== "number" || slot < 1 || slot > MAX_SAVE_SLOTS || !isPlainObject(payload)) continue;
      const isEnveloped = payload.v === 1 && typeof payload.checksum === "string";
      const unwrapped = isEnveloped ? unwrapCloudSaveEnvelope(payload) : null;
      if (isEnveloped && !unwrapped) continue;
      const cloud = normalizeLegacySave((unwrapped ?? payload) as Record<string, unknown>);
      const local = loadFromSlot(slot);
      out.push({
        slot,
        localSummary: local ? `${local.name} (${local.year}, ${local.elo} Elo)` : null,
        cloudSummary: `${cloud.name} (${cloud.year}, ${cloud.elo} Elo)`
      });
    }
    return out;
  } catch {
    return [];
  }
}
