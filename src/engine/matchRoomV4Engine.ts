import type { LangCode, MatchRecord, PlayerState, RoleId } from "../types/game";
import type { LobbyPlayer } from "./matchRoomEngine";
import { calcOfficialFaceitElo, clamp, computeEraSalaryMultiplier } from "./utils";

export type TacticalCallT = "default" | "a_split" | "mid_control" | "rush_b" | "fake_a_b";
export type TacticalCallCT = "std_212" | "aggro_mid" | "stack_b" | "double_awp" | "retake";
export type TacticalCallId = TacticalCallT | TacticalCallCT;
export type TacticalOutcomeKind = "read" | "countered" | "neutral";

export interface TacticalCallDef {
  id: TacticalCallId;
  side: "CT" | "T";
  icon: string;
  label: Record<LangCode, string>;
}

export const TACTICAL_CALLS_BY_SIDE: Readonly<Record<"T" | "CT", ReadonlyArray<TacticalCallDef>>> = {
  T: [
    { id: "default", side: "T", icon: "🧭", label: { fr: "Default", en: "Default", es: "Default", pt: "Default", ru: "Дефолт", de: "Default" } },
    { id: "a_split", side: "T", icon: "🧠", label: { fr: "A Split", en: "A Split", es: "Split A", pt: "Split A", ru: "Сплит A", de: "A-Split" } },
    { id: "mid_control", side: "T", icon: "🎯", label: { fr: "Mid Control", en: "Mid Control", es: "Control Mid", pt: "Controle Mid", ru: "Мид-контроль", de: "Mid-Kontrolle" } },
    { id: "rush_b", side: "T", icon: "⚡", label: { fr: "Rush B", en: "Rush B", es: "Rush B", pt: "Rush B", ru: "Раш B", de: "Rush B" } },
    { id: "fake_a_b", side: "T", icon: "🎭", label: { fr: "Fake A → B", en: "Fake A → B", es: "Fake A → B", pt: "Fake A → B", ru: "Фейк A → B", de: "Fake A → B" } }
  ],
  CT: [
    { id: "std_212", side: "CT", icon: "🛡️", label: { fr: "2-1-2 Std", en: "2-1-2 Std", es: "2-1-2 Std", pt: "2-1-2 Std", ru: "2-1-2 Стд", de: "2-1-2 Std" } },
    { id: "aggro_mid", side: "CT", icon: "🔥", label: { fr: "Aggro Mid", en: "Aggro Mid", es: "Aggro Mid", pt: "Aggro Mid", ru: "Агро Мид", de: "Aggro Mid" } },
    { id: "stack_b", side: "CT", icon: "🧱", label: { fr: "Stack B", en: "Stack B", es: "Stack B", pt: "Stack B", ru: "Стек B", de: "Stack B" } },
    { id: "double_awp", side: "CT", icon: "🔭", label: { fr: "Double AWP", en: "Double AWP", es: "Doble AWP", pt: "Dupla AWP", ru: "Дабл AWP", de: "Doppel-AWP" } },
    { id: "retake", side: "CT", icon: "🔁", label: { fr: "Retake", en: "Retake", es: "Retake", pt: "Retake", ru: "Ретейк", de: "Retake" } }
  ]
};

/**
 * Symmetric 5-cycle counter matrix:
 * Every T call beats 1 CT setup and loses to 1 CT setup,
 * and every CT setup beats 1 T call and loses to 1 T call (no dead or dominant call).
 */
const T_VS_CT_MATRIX: Record<TacticalCallT, { beats: TacticalCallCT; losesTo: TacticalCallCT }> = {
  default: { beats: "std_212", losesTo: "aggro_mid" },
  a_split: { beats: "stack_b", losesTo: "double_awp" },
  mid_control: { beats: "retake", losesTo: "std_212" },
  rush_b: { beats: "aggro_mid", losesTo: "stack_b" },
  fake_a_b: { beats: "double_awp", losesTo: "retake" }
};

export function resolveTacticalCallOutcome(
  side: "CT" | "T",
  callId: TacticalCallId,
  playerRole: RoleId,
  rng: () => number,
  forcedEnemyCall?: TacticalCallId,
  lang: LangCode = "fr"
): {
  enemyCall: TacticalCallId;
  enemyCallLabel: string;
  outcome: TacticalOutcomeKind;
  bonusPct: number;
  badge: string;
} {
  const enemySide: "CT" | "T" = side === "T" ? "CT" : "T";
  const enemyPool = TACTICAL_CALLS_BY_SIDE[enemySide];
  const enemyDef =
    (forcedEnemyCall ? enemyPool.find((c) => c.id === forcedEnemyCall) : undefined) ??
    enemyPool[Math.floor(rng() * enemyPool.length) % enemyPool.length]!;
  const enemyCall: TacticalCallId = enemyDef.id;
  const enemyCallLabel = enemyDef.label[lang] ?? enemyDef.label.en;

  let outcome: TacticalOutcomeKind = "neutral";
  if (side === "T") {
    const rule = T_VS_CT_MATRIX[callId as TacticalCallT];
    if (rule) {
      if (enemyCall === rule.beats) outcome = "read";
      else if (enemyCall === rule.losesTo) outcome = "countered";
    }
  } else {
    const tRule = T_VS_CT_MATRIX[enemyCall as TacticalCallT];
    if (tRule) {
      if (tRule.losesTo === callId) outcome = "read";
      else if (tRule.beats === callId) outcome = "countered";
    }
  }

  const isIgl = playerRole === "IGL";
  const bonusPct =
    outcome === "read"
      ? (isIgl ? 10 : 8)
      : outcome === "countered"
        ? (isIgl ? -3 : -5)
        : (isIgl ? 4 : 2);
  const badge =
    outcome === "read"
      ? ({ fr: "🧠 LU !", en: "🧠 READ!", es: "🧠 ¡LEÍDO!", pt: "🧠 LIDO!", ru: "🧠 ПРОЧИТАНО!", de: "🧠 GELESEN!" }[lang])
      : outcome === "countered"
        ? ({ fr: "⚠️ CONTRÉ", en: "⚠️ COUNTERED", es: "⚠️ CONTRARRESTADO", pt: "⚠️ ANULADO", ru: "⚠️ КОНТРА", de: "⚠️ GEKONTERT" }[lang])
        : "";
  return { enemyCall, enemyCallLabel, outcome, bonusPct, badge };
}

export interface LiveScoreboardRow {
  name: string;
  flag: string;
  role: RoleId;
  isYou: boolean;
  isAlly: boolean;
  kills: number;
  deaths: number;
  assists: number;
  adr: number;
  hsPct: number;
  openingWon: number;
  openingLost: number;
  clutches: number;
  rating: number;
  _dmg: number;
  _hsKills: number;
  _rounds: number;
}

const ROLE_ROTATION: ReadonlyArray<RoleId> = ["Entry", "AWPer", "IGL", "Lurker", "Support"];

export function createInitialScoreboard5v5(
  allies: ReadonlyArray<LobbyPlayer>,
  opps: ReadonlyArray<LobbyPlayer>,
  playerRole: RoleId
): LiveScoreboardRow[] {
  const allyRoles = ROLE_ROTATION.filter((r) => r !== playerRole);
  let allyRoleIdx = 0;
  const makeRow = (p: LobbyPlayer, isAlly: boolean, idx: number): LiveScoreboardRow => {
    const isYou = isAlly && Boolean(p.isYou);
    const role: RoleId = isYou
      ? playerRole
      : isAlly
        ? (allyRoles[allyRoleIdx++ % allyRoles.length] ?? "Support")
        : (ROLE_ROTATION[idx % ROLE_ROTATION.length] ?? "Support");
    return {
      name: p.name,
      flag: p.flag,
      role,
      isYou,
      isAlly,
      kills: 0,
      deaths: 0,
      assists: 0,
      adr: 0,
      hsPct: 0,
      openingWon: 0,
      openingLost: 0,
      clutches: 0,
      rating: 1.0,
      _dmg: 0,
      _hsKills: 0,
      _rounds: 0
    };
  };
  return [
    ...allies.slice(0, 5).map((p, i) => makeRow(p, true, i)),
    ...opps.slice(0, 5).map((p, i) => makeRow(p, false, i))
  ];
}

function getRoleKillWeight(role: RoleId): number {
  switch (role) {
    case "AWPer": return 1.2;
    case "Entry": return 1.15;
    case "Lurker": return 1.05;
    case "Support": return 0.88;
    case "IGL": return 0.82;
  }
}

function getRoleAssistWeight(role: RoleId): number {
  switch (role) {
    case "IGL": return 1.45;
    case "Support": return 1.4;
    case "Entry": return 0.9;
    case "Lurker": return 0.85;
    case "AWPer": return 0.7;
  }
}

function pickWeightedIndex(rows: ReadonlyArray<LiveScoreboardRow>, weights: ReadonlyArray<number>, rng: () => number): number {
  const total = weights.reduce((acc, w) => acc + Math.max(0.01, w), 0);
  let r = rng() * total;
  for (let i = 0; i < rows.length; i++) {
    r -= Math.max(0.01, weights[i] ?? 0.01);
    if (r <= 0) return i;
  }
  return rows.length - 1;
}

export function tickScoreboardRound(
  board: ReadonlyArray<LiveScoreboardRow>,
  wonRound: boolean,
  rng: () => number
): LiveScoreboardRow[] {
  const next = board.map((r) => ({ ...r, _rounds: r._rounds + 1 }));
  const allies = next.filter((r) => r.isAlly);
  const opps = next.filter((r) => !r.isAlly);
  if (allies.length === 0 || opps.length === 0) return next;

  const winners = wonRound ? allies : opps;
  const losers = wonRound ? opps : allies;
  const wKills = Math.min(losers.length, 4 + (rng() < 0.72 ? 1 : 0));
  const lKills = Math.min(winners.length - 1, Math.max(0, Math.floor(rng() * 4)));

  // Opening duel weighted toward Entry
  const openWWeights = winners.map((p) => (p.role === "Entry" ? 2.4 : p.role === "AWPer" ? 1.5 : 0.7));
  const openLWeights = losers.map((p) => (p.role === "Entry" ? 2.3 : p.role === "AWPer" ? 1.4 : 0.7));
  const oWin = winners[pickWeightedIndex(winners, openWWeights, rng)]!;
  const oLose = losers[pickWeightedIndex(losers, openLWeights, rng)]!;
  oWin.openingWon += 1;
  oLose.openingLost += 1;

  // Assign kills/deaths for winners and losers (team totals remain strictly consistent!)
  const wKillWeights = winners.map((p) => getRoleKillWeight(p.role) * (p.isYou ? 1.12 : 1));
  const lKillWeights = losers.map((p) => getRoleKillWeight(p.role));
  for (let i = 0; i < wKills; i++) {
    const killer = winners[pickWeightedIndex(winners, wKillWeights, rng)]!;
    const hsChance = killer.role === "AWPer" ? 0.25 : killer.role === "Entry" ? 0.56 : 0.48;
    killer.kills += 1;
    if (rng() < hsChance) killer._hsKills += 1;
    killer._dmg += 68 + Math.floor(rng() * 46);
    if (rng() < 0.42) {
      const astW = winners.map((p) => (p === killer ? 0 : getRoleAssistWeight(p.role)));
      winners[pickWeightedIndex(winners, astW, rng)]!.assists += 1;
    }
  }
  const shuffledLosers = [...losers];
  for (let i = shuffledLosers.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffledLosers[i]!;
    shuffledLosers[i] = shuffledLosers[j]!;
    shuffledLosers[j] = tmp;
  }
  for (let i = 0; i < wKills; i++) {
    shuffledLosers[i % shuffledLosers.length]!.deaths += 1;
  }

  for (let i = 0; i < lKills; i++) {
    const killer = losers[pickWeightedIndex(losers, lKillWeights, rng)]!;
    const hsChance = killer.role === "AWPer" ? 0.25 : 0.49;
    killer.kills += 1;
    if (rng() < hsChance) killer._hsKills += 1;
    killer._dmg += 62 + Math.floor(rng() * 42);
    if (rng() < 0.35) {
      const astW = losers.map((p) => (p === killer ? 0 : getRoleAssistWeight(p.role)));
      losers[pickWeightedIndex(losers, astW, rng)]!.assists += 1;
    }
  }
  const shuffledWinners = [...winners];
  for (let i = shuffledWinners.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffledWinners[i]!;
    shuffledWinners[i] = shuffledWinners[j]!;
    shuffledWinners[j] = tmp;
  }
  for (let i = 0; i < lKills; i++) {
    shuffledWinners[i % shuffledWinners.length]!.deaths += 1;
  }

  // Residual chip damage for players without kills
  for (const p of next) {
    if (rng() < 0.5) p._dmg += Math.floor(rng() * 28);
  }

  // Rare clutch credit weighted toward Lurker
  if (rng() < 0.14) {
    const cWeights = winners.map((p) => (p.role === "Lurker" ? 2.4 : p.role === "AWPer" ? 1.3 : 0.8));
    winners[pickWeightedIndex(winners, cWeights, rng)]!.clutches += 1;
  }

  // Recompute ADR, HS%, Rating (HLTV 2.0-inspired)
  for (const p of next) {
    const r = Math.max(1, p._rounds);
    p.adr = Math.round(clamp(p._dmg / r, 15, 165));
    p.hsPct = p.kills > 0 ? Math.round(clamp((p._hsKills / p.kills) * 100, 0, 100)) : 0;
    const kpr = p.kills / r;
    const dpr = p.deaths / r;
    const apr = p.assists / r;
    const impact = 0.08 * (p.openingWon - p.openingLost) + 0.12 * p.clutches;
    p.rating = Number(clamp(0.42 + kpr * 0.62 + (p.adr / 100) * 0.34 + apr * 0.18 - dpr * 0.24 + impact / r, 0.35, 2.5).toFixed(2));
  }

  return next;
}

export function getPlayerMvp(board: ReadonlyArray<LiveScoreboardRow>, wonMatch: boolean): LiveScoreboardRow | null {
  if (board.length === 0) return null;
  const preferred = board.filter((r) => (wonMatch ? r.isAlly : !r.isAlly));
  const pool = preferred.length > 0 ? preferred : board;
  return [...pool].sort((a, b) => b.rating - a.rating || b.kills - a.kills || (b.isYou ? 1 : 0) - (a.isYou ? 1 : 0))[0] ?? null;
}

export function computeSideRatings(
  roundSides: ReadonlyArray<{ side: "CT" | "T"; won: boolean }>,
  overallRating: number
): { ctRating: number; tRating: number; ctRounds: number; tRounds: number } {
  const safeBase = Number.isFinite(overallRating) ? clamp(overallRating, 0.4, 2.4) : 1.0;
  const ct = roundSides.filter((r) => r.side === "CT");
  const t = roundSides.filter((r) => r.side === "T");
  const rate = (list: typeof roundSides) => {
    if (list.length === 0) return Number(safeBase.toFixed(2));
    const wr = list.filter((r) => r.won).length / list.length;
    return Number(clamp(safeBase * 0.6 + (0.62 + wr * 0.78) * 0.4, 0.35, 2.5).toFixed(2));
  };
  return { ctRating: rate(ct), tRating: rate(t), ctRounds: ct.length, tRounds: t.length };
}

export function filterFaceitMatches(recentMatches: ReadonlyArray<MatchRecord>): MatchRecord[] {
  return recentMatches.filter((m) => !m.competition || m.competition === "faceit");
}

export function computeCumulativeCtTProfile(
  recentMatches: ReadonlyArray<MatchRecord>,
  lastTrace?: PlayerState["lastMatchTrace"]
): { ctAvg: number; tAvg: number; sampleSize: number } {
  const ctVals: number[] = [];
  const tVals: number[] = [];
  for (const m of recentMatches.slice(0, 15)) {
    if (typeof m.ctRating === "number" && Number.isFinite(m.ctRating)) ctVals.push(m.ctRating);
    else if (m.side === "CT" && Number.isFinite(m.rating)) ctVals.push(m.rating);
    if (typeof m.tRating === "number" && Number.isFinite(m.tRating)) tVals.push(m.tRating);
    else if (m.side === "T" && Number.isFinite(m.rating)) tVals.push(m.rating);
  }
  // Only append lastTrace if it isn't already represented in recentMatches (prevents double counting even after ESEA sim)
  const traceAlreadyIncluded = Boolean(
    lastTrace &&
      recentMatches.some(
        (m) =>
          m.score === lastTrace.finalScore &&
          m.map === lastTrace.map &&
          (m.competition ?? "faceit") === (lastTrace.competition ?? "faceit")
      )
  );
  if (lastTrace && !traceAlreadyIncluded) {
    if (typeof lastTrace.ctRating === "number" && Number.isFinite(lastTrace.ctRating)) ctVals.push(lastTrace.ctRating);
    if (typeof lastTrace.tRating === "number" && Number.isFinite(lastTrace.tRating)) tVals.push(lastTrace.tRating);
  }
  const avg = (arr: number[]) => (arr.length === 0 ? 1.0 : Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2)));
  return { ctAvg: avg(ctVals), tAvg: avg(tVals), sampleSize: Math.max(ctVals.length, tVals.length) };
}

export function computeFaceitStreak(recentMatches: ReadonlyArray<MatchRecord>): { kind: "win" | "loss" | "none"; count: number } {
  if (recentMatches.length === 0) return { kind: "none", count: 0 };
  const firstWon = recentMatches[0]!.won;
  let count = 0;
  for (const m of recentMatches) {
    if (m.won !== firstWon) break;
    count += 1;
  }
  return { kind: firstWon ? "win" : "loss", count };
}

export interface EloBreakdown {
  base: number;
  streakBonus: number;
  lobbyBonus: number;
  mvpBonus: number;
  total: number;
  cappedAt5000: boolean;
}

export function buildFaceitEloBreakdown(
  currentElo: number,
  oppElo: number,
  won: boolean,
  opts?: { streak?: { kind: "win" | "loss" | "none"; count: number }; isFiveStack?: boolean; isMvp?: boolean; rating?: number }
): EloBreakdown {
  const base = calcOfficialFaceitElo(currentElo, oppElo, won);
  const st = opts?.streak;
  const streakBonus =
    st && won && st.kind === "win" && st.count >= 2
      ? Math.min(10, (st.count - 1) * 2)
      : st && !won && st.kind === "loss" && st.count >= 3
        ? -Math.min(6, (st.count - 2) * 2)
        : 0;
  const lobbyBonus = opts?.isFiveStack ? (won ? 3 : -2) : 0;
  const mvpBonus = won && (opts?.isMvp || (opts?.rating ?? 0) >= 1.25) ? 4 : 0;
  const rawTotal = base + streakBonus + lobbyBonus + mvpBonus;
  const clampedTarget = clamp(currentElo + rawTotal, 100, 5000);
  const total = clampedTarget - currentElo;
  return {
    base,
    streakBonus,
    lobbyBonus,
    mvpBonus,
    total,
    cappedAt5000: currentElo + rawTotal > 5000
  };
}

export function getTiltAlertStatus(
  streak: { kind: "win" | "loss" | "none"; count: number },
  mental: number
): { show: boolean; level: "hot" | "warn" | "calm" } {
  if (streak.kind === "loss" && streak.count >= 3) return { show: true, level: "warn" };
  if (mental < 40) return { show: true, level: "warn" };
  if (streak.kind === "win" && streak.count >= 3) return { show: true, level: "hot" };
  return { show: false, level: "calm" };
}

export interface EseaPlayoffOpponent {
  id: string;
  name: string;
  flag: string;
  rating: number;
}

export interface EseaPlayoffBracket {
  seasonNumber: number;
  stage: "semi" | "final" | "champion" | "eliminated";
  semiOpponent: EseaPlayoffOpponent;
  finalOpponent: EseaPlayoffOpponent;
  semiScore?: string;
  finalScore?: string;
  championReward?: number;
  promotedApplied?: boolean;
}

export function initEseaPlayoffsIfQualified(state: PlayerState, rng: () => number = Math.random): { ok: boolean; next: PlayerState; reason?: string } {
  const esea = state.eseaState;
  if (!esea || !esea.standings || esea.standings.length === 0) return { ok: false, next: state, reason: "no_standings" };
  if (esea.playoffs && esea.playoffs.seasonNumber === esea.seasonNumber) return { ok: true, next: state };
  const playerRow = esea.standings.find((t) => t.isPlayer);
  if (!playerRow || playerRow.wins + playerRow.losses < 14) return { ok: false, next: state, reason: "season_not_finished" };

  const sorted = [...esea.standings].sort((a, b) => b.wins - a.wins || b.rd - a.rd || a.losses - b.losses);
  const place = sorted.findIndex((t) => t.isPlayer) + 1;
  if (place <= 0 || place > 4) return { ok: false, next: state, reason: "missed_top4" };

  const top4 = sorted.slice(0, 4);
  const oppIndex = place === 1 ? 3 : place === 2 ? 2 : place === 3 ? 1 : 0;
  const semiTeam = top4[oppIndex] ?? sorted.find((t) => !t.isPlayer)!;
  // Simulate the OTHER semifinal so lower seeds can upset their way into the Division Final
  const otherSemi = top4.filter((t) => !t.isPlayer && t.id !== semiTeam.id);
  let finalTeam = otherSemi[0] ?? sorted.find((t) => !t.isPlayer && t.id !== semiTeam.id) ?? semiTeam;
  if (otherSemi.length >= 2) {
    const a = otherSemi[0]!;
    const b = otherSemi[1]!;
    const probA = clamp(0.5 + (a.wins - b.wins) * 0.05 + (a.rating - b.rating) * 0.008, 0.25, 0.75);
    finalTeam = rng() < probA ? a : b;
  }

  const playoffs: EseaPlayoffBracket = {
    seasonNumber: esea.seasonNumber,
    stage: "semi",
    semiOpponent: { id: semiTeam.id, name: semiTeam.name, flag: semiTeam.flag, rating: semiTeam.rating },
    finalOpponent: { id: finalTeam.id, name: finalTeam.name, flag: finalTeam.flag, rating: finalTeam.rating },
    promotedApplied: false
  };
  return {
    ok: true,
    next: {
      ...state,
      eseaState: { ...esea, playoffs }
    }
  };
}

export function resolveEseaPlayoffResult(
  state: PlayerState,
  opts: { won: boolean; score: string; stage: "semi" | "final" }
): { ok: boolean; next: PlayerState; champion: boolean; reward: number; promoted: boolean } {
  const esea = state.eseaState;
  const po = esea?.playoffs;
  if (!esea || !po || po.seasonNumber !== esea.seasonNumber || po.stage !== opts.stage) {
    return { ok: false, next: state, champion: false, reward: 0, promoted: false };
  }

  if (opts.stage === "semi") {
    const nextPo: EseaPlayoffBracket = {
      ...po,
      stage: opts.won ? "final" : "eliminated",
      semiScore: opts.score
    };
    return {
      ok: true,
      next: { ...state, eseaState: { ...esea, playoffs: nextPo } },
      champion: false,
      reward: 0,
      promoted: false
    };
  }

  if (!opts.won) {
    const nextPo: EseaPlayoffBracket = { ...po, stage: "eliminated", finalScore: opts.score };
    return {
      ok: true,
      next: { ...state, eseaState: { ...esea, playoffs: nextPo } },
      champion: false,
      reward: 0,
      promoted: false
    };
  }

  const mult = computeEraSalaryMultiplier(state.year);
  const reward = Math.round(clamp(2000 * mult * (1 + Math.min(state.eseaRankIdx, 13) * 0.12), 500, 15000));
  const shouldPromote = !po.promotedApplied && state.eseaRankIdx < 13;
  const nextRankIdx = shouldPromote ? state.eseaRankIdx + 1 : state.eseaRankIdx;
  const nextMoney = Math.min(100_000_000, Math.round((state.money + reward) * 100) / 100);
  const nextEarned = Math.min(500_000_000, Math.round((state.totalEarned + reward) * 100) / 100);
  const trophies = [...(esea.divisionTrophies ?? []), `ESEA S${po.seasonNumber} Champion`].slice(-20);
  const nextPo: EseaPlayoffBracket = {
    ...po,
    stage: "champion",
    finalScore: opts.score,
    championReward: reward,
    promotedApplied: true
  };
  return {
    ok: true,
    next: {
      ...state,
      money: nextMoney,
      totalEarned: nextEarned,
      eseaRankIdx: nextRankIdx,
      eseaState: {
        ...esea,
        playoffs: nextPo,
        divisionTrophies: trophies
      }
    },
    champion: true,
    reward,
    promoted: shouldPromote
  };
}
