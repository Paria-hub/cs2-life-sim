import { getIntlLocale, pickLang } from "../i18n/uiText";
import { getEraTeams, TIER_CONTRACT_RULES } from "../data/gameData";
import { getActiveMapPoolForDate } from "../data/mapPoolsByEra";
import { getTeamRosterForYear } from "../data/rostersByEra";
import { getMonthKey } from "./socialEngine";
import { appendSocialPosts } from "./socialFeedEngine";
import { calcPlayerHype, clamp, computeEraSalaryMultiplier, formatMoney, getCareerRating, getEraScaledSalaryRange, rand } from "./utils";
import { applyRosterLockOnTransfer } from "./grandSlamAndCareerProEngine";
import { ensureWorldState } from "./worldSim";
import type {
  BrandSponsorContract,
  LangCode,
  MajorStickerEntry,
  PlayerState,
  SocialPost,
  TeamDef
} from "../types/game";

// ── Agents / Managers ────────────────────────────────────────────────────────
export interface AgentTierDef {
  tier: 1 | 2 | 3;
  name: string;
  cutPct: number;
  negBonusPct: number;
  sponsorMult: number;
  minElo: number;
  signCost: number;
}

export const AGENT_TIERS: readonly AgentTierDef[] = [
  { tier: 1, name: "Agent Local", cutPct: 5, negBonusPct: 10, sponsorMult: 1.1, minElo: 1400, signCost: 300 },
  { tier: 2, name: "Agent EU", cutPct: 10, negBonusPct: 20, sponsorMult: 1.25, minElo: 1850, signCost: 1200 },
  { tier: 3, name: "Agence Tier 1", cutPct: 15, negBonusPct: 32, sponsorMult: 1.4, minElo: 2250, signCost: 4000 }
];

export function hireAgent(
  state: PlayerState,
  tier: 1 | 2 | 3
): { ok: boolean; next: PlayerState; reason?: string } {
  if (state.banType || state.ended) return { ok: false, next: state, reason: "Career ended or banned." };
  const def = AGENT_TIERS.find((a) => a.tier === tier);
  if (!def) return { ok: false, next: state, reason: "Invalid agent tier." };
  if ((state.agentTier ?? 0) >= tier) return { ok: false, next: state, reason: "Already represented at this level or higher." };
  if (state.elo < def.minElo) return { ok: false, next: state, reason: `Requires ${def.minElo} Elo.` };
  if (state.money < def.signCost) return { ok: false, next: state, reason: `Requires ${formatMoney(def.signCost)}.` };
  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money - def.signCost) * 100) / 100,
      agentTier: tier,
      contract: state.contract ? { ...state.contract, agentCutPct: def.cutPct } : null
    }
  };
}

// ── Contract Counter-Offers & Buyouts ────────────────────────────────────────
export function computeBuyoutClause(salary: number, months: number, tier: 1 | 2 | 3): number {
  const mult = tier === 1 ? 2.0 : tier === 2 ? 1.5 : 1.2;
  return clamp(Math.round(salary * Math.max(3, months) * mult), 1500, 350000);
}

export function negotiateCustomContract(
  state: PlayerState,
  team: TeamDef,
  askPct: 10 | 20 | 35
): { ok: boolean; won: boolean; next: PlayerState } {
  const prev = state.negotiationResults ?? {};
  if (prev[team.name]) return { ok: false, won: prev[team.name] === "won", next: state };

  const rating = getCareerRating(state);
  const hype = calcPlayerHype(state);
  const agentBonus = AGENT_TIERS.find((a) => a.tier === (state.agentTier ?? 0))?.negBonusPct ?? 0;
  const penalty = askPct === 35 ? -22 : askPct === 20 ? -10 : 0;
  const chance = clamp(Math.round(42 + hype * 0.35 + state.stats.rep * 0.22 + (rating - 1.0) * 30 + agentBonus + penalty), 15, 92);
  const won = Math.random() * 100 < chance;
  const nextNeg: Record<string, "won" | "lost"> = { ...prev, [team.name]: won ? "won" : "lost" };
  return {
    ok: true,
    won,
    next: {
      ...state,
      negotiationResults: nextNeg,
      stats: won ? state.stats : { ...state.stats, rep: clamp(state.stats.rep - 2, 0, 100) }
    }
  };
}

export function checkMidSeasonBuyoutAndBench(state: PlayerState): {
  next: PlayerState;
  events: string[];
} {
  const contract = state.contract;
  if (!contract || state.banType || state.ended) return { next: state, events: [] };

  const events: string[] = [];
  let nextContract = { ...contract };
  let money = state.money;
  let totalEarned = state.totalEarned;
  const rating = getCareerRating(state);

  // Bench check if trust or form collapses (App.tsx pays 45% salary while benched; never mutate base salary)
  if (!nextContract.benched && (nextContract.trust < 28 || (state.stats.form < 20 && nextContract.monthsPlayed >= 2))) {
    nextContract.benched = true;
    events.push(`🪑 Benched by ${nextContract.teamName} due to low trust/form (45% salary while benched).`);
  } else if (nextContract.benched && nextContract.trust >= 52 && state.stats.form >= 48) {
    nextContract.benched = false;
    events.push(`🔥 Back in ${nextContract.teamName} starting lineup!`);
  }

  // Mid-season T1 buyout chance for standout T2/T3 players
  if (nextContract.tier > 1 && !nextContract.benched && rating >= 1.14 && nextContract.monthsPlayed >= 2) {
    const agentBoost = (state.agentTier ?? 0) * 0.04;
    if (Math.random() < 0.08 + agentBoost) {
      const buyout = nextContract.buyoutClause ?? computeBuyoutClause(nextContract.salary, nextContract.monthsLeft, nextContract.tier);
      const playerBonus = Math.min(25000, Math.round(buyout * 0.12));
      const t1Teams = getEraTeams(state.year).filter((t) => t.tier === 1 && t.name !== nextContract.teamName);
      const buyer = t1Teams[rand(0, Math.max(0, t1Teams.length - 1))];
      if (buyer) {
        const rule = TIER_CONTRACT_RULES[1];
        const eraRange = getEraScaledSalaryRange(rule.salaryRange, state.year);
        const eraCap = Math.round(28000 * computeEraSalaryMultiplier(state.year));
        const newSalary = clamp(Math.round(nextContract.salary * 1.45), eraRange[0], eraCap);
        const buyerRoster = getTeamRosterForYear(buyer.name, state.year);
        const newMates = buyerRoster && buyerRoster.length >= 4
          ? buyerRoster.slice(0, 4).map((p, i) => ({
              id: `mate_${buyer.short}_${i}`,
              name: p.name,
              flag: p.flag,
              role: p.role,
              age: rand(19, 27),
              affinity: 55,
              rating: p.rating
            }))
          : nextContract.teammates;
        money = Math.round((money + playerBonus) * 100) / 100;
        totalEarned = Math.round((totalEarned + playerBonus) * 100) / 100;
        nextContract = {
          ...nextContract,
          teamName: buyer.name,
          tier: 1,
          country: buyer.country,
          salary: newSalary,
          yearsTotal: 1,
          monthsLeft: 12,
          monthsPlayed: 0,
          matchesInTeam: 0,
          trust: 62,
          benched: false,
          isTop5: buyer.rank <= 5,
          teammates: newMates,
          buyoutClause: computeBuyoutClause(newSalary, 12, 1)
        };
        events.push(`💸 BUYOUT! ${buyer.name} paid ${formatMoney(buyout)} to sign you (+${formatMoney(playerBonus)} signing bonus)!`);
      }
    }
  }

  const moved = money !== state.money;
  const baseOut: PlayerState = {
    ...state,
    franchiseTeam: moved ? undefined : state.franchiseTeam,
    money,
    totalEarned,
    contract: nextContract
  };
  return {
    next: moved ? applyRosterLockOnTransfer(baseOut).next : baseOut,
    events
  };
}

// ── Personal Brand Sponsors ──────────────────────────────────────────────────
export interface BrandSponsorDef {
  id: string;
  name: string;
  monthlyCash: number;
  minFans: number;
  minStreams: number;
  minRank: number | null;
  isRisky: boolean;
  months: number;
}

export const BRAND_SPONSORS: readonly BrandSponsorDef[] = [
  { id: "gear-pro", name: "HyperAim Peripherals", monthlyCash: 450, minFans: 1500, minStreams: 1, minRank: null, isRisky: false, months: 6 },
  { id: "energy-fizz", name: "ClutchFuel Energy", monthlyCash: 850, minFans: 6000, minStreams: 2, minRank: null, isRisky: false, months: 6 },
  { id: "chair-titan", name: "TitanSeat Pro", monthlyCash: 1400, minFans: 15000, minStreams: 2, minRank: 30, isRisky: false, months: 9 },
  { id: "skin-vault", name: "CSDrop Vault (Grey)", monthlyCash: 2400, minFans: 8000, minStreams: 1, minRank: null, isRisky: true, months: 4 },
  { id: "crypto-bet", name: "OddsX Crypto (High-Risk)", monthlyCash: 3800, minFans: 25000, minStreams: 2, minRank: 20, isRisky: true, months: 4 }
];

export function signBrandSponsor(
  state: PlayerState,
  sponsorId: string,
  lang: LangCode = "en"
): { ok: boolean; next: PlayerState; reason?: string } {
  if (state.ended || state.banType || (state.hackusations ?? 0) > 0) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Les sponsors refusent un joueur banni, suspect ou retraité.",
        en: "Sponsors refuse players with active bans, hackusations, or ended careers.",
        es: "Los patrocinadores rechazan jugadores baneados, sospechosos o retirados.",
        pt: "Patrocinadores recusam jogadores banidos, suspeitos ou aposentados.",
        ru: "Спонсоры отказывают забаненным, подозреваемым или завершившим карьеру.",
        de: "Sponsoren lehnen gesperrte, verdächtigte oder zurückgetretene Spieler ab."
      })
    };
  }
  const active = state.activeBrandSponsors ?? [];
  if (active.length >= 2) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Maximum 2 sponsors marques actifs.",
        en: "Max 2 active brand sponsors.",
        es: "Máximo 2 patrocinadores activos.",
        pt: "Máximo 2 patrocinadores ativos.",
        ru: "Максимум 2 активных бренд-спонсора.",
        de: "Maximal 2 aktive Marken-Sponsoren."
      })
    };
  }
  if (active.some((s) => s.id === sponsorId)) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Sponsor déjà actif.",
        en: "Sponsor already active.",
        es: "Patrocinador ya activo.",
        pt: "Patrocinador já ativo.",
        ru: "Спонсор уже активен.",
        de: "Sponsor bereits aktiv."
      })
    };
  }
  const def = BRAND_SPONSORS.find((s) => s.id === sponsorId);
  if (!def) {
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: "Sponsor inconnu.",
        en: "Unknown sponsor.",
        es: "Patrocinador desconocido.",
        pt: "Patrocinador desconhecido.",
        ru: "Неизвестный спонсор.",
        de: "Unbekannter Sponsor."
      })
    };
  }
  if (!Number.isFinite(state.fans) || state.fans < def.minFans) {
    const fTxt = def.minFans.toLocaleString(getIntlLocale(lang));
    return {
      ok: false,
      next: state,
      reason: pickLang(lang, {
        fr: `Requiert ${fTxt} fans.`,
        en: `Requires ${fTxt} fans.`,
        es: `Requiere ${fTxt} fans.`,
        pt: `Requer ${fTxt} fãs.`,
        ru: `Нужно ${fTxt} фанатов.`,
        de: `Benötigt ${fTxt} Fans.`
      })
    };
  }
  if (def.minRank !== null) {
    const teamRank = state.contract ? state.worldState?.teams[state.contract.teamName]?.rank : undefined;
    if (!teamRank || teamRank > def.minRank) {
      return {
        ok: false,
        next: state,
        reason: pickLang(lang, {
          fr: `Requiert une équipe Top ${def.minRank} HLTV.`,
          en: `Requires HLTV Top ${def.minRank} team.`,
          es: `Requiere equipo Top ${def.minRank} HLTV.`,
          pt: `Requer time Top ${def.minRank} HLTV.`,
          ru: `Нужна команда Топ-${def.minRank} HLTV.`,
          de: `Benötigt HLTV-Top-${def.minRank}-Team.`
        })
      };
    }
  }

  const agentMult = AGENT_TIERS.find((a) => a.tier === (state.agentTier ?? 0))?.sponsorMult ?? 1;
  const contract: BrandSponsorContract = {
    id: def.id,
    name: def.name,
    monthlyCash: Math.min(6000, Math.round(def.monthlyCash * agentMult)),
    minStreams: def.minStreams,
    minRank: def.minRank,
    isRisky: def.isRisky,
    monthsLeft: def.months
  };
  return { ok: true, next: { ...state, activeBrandSponsors: [...active, contract] } };
}

export function tickMonthlyBrandSponsors(state: PlayerState): {
  next: PlayerState;
  cashEarned: number;
  logs: string[];
} {
  const active = state.activeBrandSponsors ?? [];
  if (active.length === 0) return { next: state, cashEarned: 0, logs: [] };

  const logs: string[] = [];
  let cashEarned = 0;
  let repDelta = 0;
  const streamsThisMonth = state.mediaQuota?.streams ?? 0;
  const kept: BrandSponsorContract[] = [];

  for (const sp of active) {
    if (state.banType || (state.hackusations ?? 0) >= 2) {
      logs.push(`💔 Sponsor ${sp.name} terminated contract due to integrity scandal!`);
      repDelta -= 5;
      continue;
    }
    if (streamsThisMonth < sp.minStreams) {
      logs.push(`⚠️ ${sp.name} withheld payout (${streamsThisMonth}/${sp.minStreams} streams).`);
    } else {
      cashEarned += sp.monthlyCash;
      if (sp.isRisky && Math.random() < 0.22) {
        repDelta -= 3;
        logs.push(`🔥 𝕏 Pulse backlash over risky sponsor ${sp.name} (-3 Rep).`);
      }
    }
    if (sp.monthsLeft - 1 > 0) {
      kept.push({ ...sp, monthsLeft: sp.monthsLeft - 1 });
    } else {
      logs.push(`📄 Sponsor contract with ${sp.name} completed.`);
    }
  }

  return {
    next: {
      ...state,
      money: Math.round((state.money + cashEarned) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + cashEarned) * 100) / 100,
      stats: { ...state.stats, rep: clamp(state.stats.rep + repDelta, 0, 100) },
      activeBrandSponsors: kept
    },
    cashEarned,
    logs
  };
}

// ── Major Stickers ───────────────────────────────────────────────────────────
export function grantMajorSticker(
  state: PlayerState,
  majorName: string,
  wonMajor: boolean
): PlayerState {
  const existing = state.majorStickers ?? [];
  if (existing.some((s) => s.year === state.year && s.majorName === majorName)) return state;
  const rarity: MajorStickerEntry["rarity"] = wonMajor
    ? "Gold"
    : calcPlayerHype(state) >= 55
      ? "Holo"
      : "Paper";
  const passiveIncome = rarity === "Gold" ? 750 : rarity === "Holo" ? 350 : 120;
  const entry: MajorStickerEntry = {
    year: state.year,
    majorName,
    team: state.contract?.teamName ?? state.ownTeam?.name ?? "Mix",
    rarity,
    passiveIncome,
    monthsLeft: 3
  };
  return { ...state, majorStickers: [entry, ...existing].slice(0, 24) };
}

export function tickMonthlyStickers(state: PlayerState): { next: PlayerState; earned: number } {
  const stickers = state.majorStickers ?? [];
  let earned = 0;
  const updated = stickers.map((s) => {
    if (s.monthsLeft > 0) {
      earned += s.passiveIncome;
      return { ...s, monthsLeft: s.monthsLeft - 1 };
    }
    return s;
  });
  return {
    next: {
      ...state,
      money: Math.round((state.money + earned) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + earned) * 100) / 100,
      majorStickers: updated
    },
    earned
  };
}

// ── Roster Mania (Player Break) ──────────────────────────────────────────────
export function runRosterManiaIfBreak(state: PlayerState): PlayerState {
  if (state.month !== 6 && state.month !== 11) return state;
  const world = ensureWorldState(state.worldState, state.year, state.month);
  const eraTeams = getEraTeams(state.year).slice(0, 16);
  if (eraTeams.length < 4) return state;

  const teamA = eraTeams[rand(0, eraTeams.length - 1)];
  const teamB = eraTeams[rand(0, eraTeams.length - 1)];
  if (!teamA || !teamB || teamA.name === teamB.name) return state;

  const rosterA = world.rosters[teamA.name];
  const rosterB = world.rosters[teamB.name];
  if (!rosterA || !rosterB || rosterA.length === 0 || rosterB.length === 0) return state;

  const loanedNames = new Set((state.activeLoans ?? []).map((l) => l.playerName.toLowerCase()));
  if (state.pendingLoanBuyOption?.playerName) loanedNames.add(state.pendingLoanBuyOption.playerName.toLowerCase());
  const idxA = rand(0, rosterA.length - 1);
  const idxB = rand(0, rosterB.length - 1);
  const pA = rosterA[idxA];
  const pB = rosterB[idxB];
  if (!pA || !pB) return state;
  if (loanedNames.has(pA.name.toLowerCase()) || loanedNames.has(pB.name.toLowerCase())) return state;

  const nextRosters = {
    ...world.rosters,
    [teamA.name]: rosterA.map((p, i) => (i === idxA ? { ...pB } : p)),
    [teamB.name]: rosterB.map((p, i) => (i === idxB ? { ...pA } : p))
  };

  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  const summary = `🔄 Player Break: ${pA.name} (${teamA.name}) ⇄ ${pB.name} (${teamB.name})`;
  const post: SocialPost = {
    id: `mania-${state.year}-${state.month}-${Date.now()}`,
    author: "HLTV Confirmed",
    handle: "@HLTVorg",
    role: "journalist",
    verified: true,
    category: "mercato",
    date: dateStr,
    text: `OFFICIAL ROSTER MANIA: ${teamA.name} & ${teamB.name} swap ${pA.name} ⇄ ${pB.name} during the ${state.year} Player Break!`,
    likes: rand(1200, 9500),
    retweets: rand(220, 1800)
  };

  return {
    ...state,
    worldState: { ...world, rosters: nextRosters },
    rosterManiaLog: [{ date: dateStr, summary }, ...(state.rosterManiaLog ?? [])].slice(0, 12),
    socialFeed: appendSocialPosts(state.socialFeed ?? [], [post])
  };
}

// ── Lot 2: Bootcamp, Travel, FPL, Rivalries, Interviews, Fatigue ─────────────
export function startMajorBootcamp(
  state: PlayerState,
  eventName: string,
  targetTeam: string,
  maps: string[]
): { ok: boolean; next: PlayerState; reason?: string } {
  const mk = getMonthKey(state.year, state.month);
  if (state.bootcampPrep?.monthKey === mk) return { ok: false, next: state, reason: "Bootcamp already completed this month." };
  if (state.ap < 2) return { ok: false, next: state, reason: "Requires 2 AP." };
  const cost = state.contract ? 0 : 600;
  if (state.money < cost) return { ok: false, next: state, reason: `Requires ${formatMoney(cost)}.` };
  const pool = getActiveMapPoolForDate(state.year, state.month);
  const validMaps = maps.filter((m) => pool.some((p) => p === m)).slice(0, 2);
  if (validMaps.length === 0) return { ok: false, next: state, reason: "Select at least 1 active map." };

  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 2,
      money: Math.round((state.money - cost) * 100) / 100,
      pracLevel: clamp(state.pracLevel + 8, 0, 100),
      bootcampPrep: { eventName, targetTeam, maps: validMaps, bonusRating: 0.08, monthKey: mk }
    }
  };
}

export function prepareLanTravel(state: PlayerState): { ok: boolean; next: PlayerState; reason?: string } {
  const mk = getMonthKey(state.year, state.month);
  if (state.lanTravelState?.monthKey === mk && state.lanTravelState.prepPaid) {
    return { ok: false, next: state, reason: "LAN travel already prepped this month." };
  }
  const cost = state.contract ? 0 : 200;
  if (state.money < cost) return { ok: false, next: state, reason: `Requires ${formatMoney(cost)}.` };
  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money - cost) * 100) / 100,
      lanTravelState: { jetlagPenalty: 0, visaIssue: false, prepPaid: true, monthKey: mk }
    }
  };
}

export function isFplEligible(state: PlayerState): boolean {
  return state.elo >= 2001 || state.eseaRankIdx >= 11;
}

export function playFplMatch(state: PlayerState): {
  ok: boolean;
  won: boolean;
  cash: number;
  pointsDelta: number;
  next: PlayerState;
  reason?: string;
} {
  if (!isFplEligible(state)) return { ok: false, won: false, cash: 0, pointsDelta: 0, next: state, reason: "Requires FACEIT Lvl 10 or ESEA Rank A+." };
  if (state.ap < 1) return { ok: false, won: false, cash: 0, pointsDelta: 0, next: state, reason: "Requires 1 AP." };
  if (state.stats.energy < 12) return { ok: false, won: false, cash: 0, pointsDelta: 0, next: state, reason: "Low energy." };

  const mk = getMonthKey(state.year, state.month);
  const used = state.fplMonthKey === mk ? (state.fplMatchesThisMonth ?? 0) : 0;
  if (used >= 4) return { ok: false, won: false, cash: 0, pointsDelta: 0, next: state, reason: "Monthly FPL/Rank S cap (4) reached." };

  const winProb = clamp(0.46 + (state.stats.aim - 60) * 0.004 + (state.stats.sense - 60) * 0.003 - state.tiltLevel * 0.002, 0.28, 0.78);
  const won = Math.random() < winProb;
  const pointsDelta = won ? rand(18, 28) : -rand(8, 15);
  const cash = won ? rand(150, 450) : 0;

  return {
    ok: true,
    won,
    cash,
    pointsDelta,
    next: {
      ...state,
      ap: state.ap - 1,
      fplInvited: true,
      fplRankSJoined: true,
      fplMonthKey: mk,
      fplMatchesThisMonth: used + 1,
      fplWeeklyPoints: Math.max(0, (state.fplWeeklyPoints ?? 0) + pointsDelta),
      fplSeasonWins: (state.fplSeasonWins ?? 0) + (won ? 1 : 0),
      money: Math.round((state.money + cash) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + cash) * 100) / 100,
      fans: state.fans + (won ? 90 : 20),
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy - 12, 0, 100),
        rep: clamp(state.stats.rep + (won ? 1 : 0), 0, 100)
      }
    }
  };
}

export function recordRivalryResult(
  state: PlayerState,
  opponent: string,
  won: boolean
): PlayerState {
  const prev = state.rivalryRecords ?? {};
  const cur = prev[opponent] ?? { wins: 0, losses: 0, lastDate: "" };
  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  return {
    ...state,
    rivalryRecords: {
      ...prev,
      [opponent]: {
        wins: cur.wins + (won ? 1 : 0),
        losses: cur.losses + (won ? 0 : 1),
        lastDate: dateStr
      }
    }
  };
}

export function resolvePostMatchInterview(
  state: PlayerState,
  tone: "humble" | "analytical" | "trashtalk"
): PlayerState {
  const pending = state.pendingInterview;
  if (!pending) return state;

  const fansDelta = tone === "trashtalk" ? rand(180, 420) : tone === "humble" ? rand(90, 200) : rand(110, 230);
  const repDelta = tone === "humble" ? 2 : tone === "analytical" ? 1 : -1;
  const dateStr = `${state.day}/${String(state.month + 1).padStart(2, "0")}/${state.year}`;
  const quote =
    tone === "trashtalk"
      ? `"${pending.opponent} looked completely lost on server today. Easy read."`
      : tone === "analytical"
        ? `"We anti-stratted ${pending.opponent}'s defaults and stayed disciplined on mid-round."`
        : `"GG to ${pending.opponent}, huge respect — we keep grinding for the trophy."`;

  const post: SocialPost = {
    id: `interview-${Date.now()}`,
    author: `${state.name} (${pending.eventName})`,
    handle: `@${state.name.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
    role: "analyst",
    verified: state.fans >= 5000,
    category: tone === "trashtalk" ? "drama" : "results",
    date: dateStr,
    text: quote,
    likes: rand(150, 2800),
    retweets: rand(20, 450)
  };

  return {
    ...state,
    pendingInterview: null,
    fans: Math.max(0, state.fans + fansDelta),
    stats: { ...state.stats, rep: clamp(state.stats.rep + repDelta, 0, 100) },
    socialFeed: appendSocialPosts(state.socialFeed ?? [], [post])
  };
}

export function applyMonthlyFatigueAndHealth(state: PlayerState): {
  next: PlayerState;
  warning: string | null;
} {
  const naps = state.dailyQ.nap ?? 0;
  const workLoad = state.workedToday >= 1 ? 14 : 6;
  const matchLoad = Math.min(20, (state.apMax - state.ap) * 3);
  const restRelief = naps * 14 + (state.weeklySportLeft === 0 ? 10 : 0);
  const nextFatigue = clamp((state.fatigueScore ?? 15) + workLoad + matchLoad - restRelief, 0, 100);

  let injuryMonthsLeft = state.injuryMonthsLeft ?? 0;
  let aimPenalty = 0;
  let warning: string | null = null;

  if (nextFatigue >= 80 && injuryMonthsLeft === 0 && Math.random() < 0.35) {
    injuryMonthsLeft = 1;
    aimPenalty = 3;
    warning = "🩺 Wrist tendinitis / Burnout! Rest or visit Physio (-3 Aim, 1 month recovery).";
  }

  return {
    next: {
      ...state,
      fatigueScore: nextFatigue,
      injuryMonthsLeft,
      stats: { ...state.stats, aim: clamp(state.stats.aim - aimPenalty, 10, 100) }
    },
    warning
  };
}

// ── Exportable HLTV Career Card PNG (HTML5 Canvas) ───────────────────────────
export function downloadHltvCareerCardPng(state: PlayerState): boolean {
  if (typeof document === "undefined") return false;
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 460;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  ctx.fillStyle = "#0b111b";
  ctx.fillRect(0, 0, 800, 460);
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 772, 432);

  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 16px monospace";
  ctx.fillText("HLTV CAREER CARD • CS2 LIFE SIM", 36, 52);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 36px sans-serif";
  const tag = state.accountUsername ? ` (@${state.accountUsername})` : "";
  ctx.fillText(`${state.originFlag} ${state.name}${tag}`, 36, 104);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "18px sans-serif";
  ctx.fillText(
    `${state.isCoach ? "Coach (HoF)" : state.role} • Era ${state.startYear ?? state.year} • ${state.contract?.teamName ?? state.ownTeam?.name ?? "Free Agent"}`,
    36,
    138
  );

  const rating = getCareerRating(state).toFixed(2);
  const cards: Array<[string, string]> = [
    ["Career Rating", rating],
    ["Majors Won", String(state.majorsWon)],
    ["MVPs", String(state.mvps)],
    ["FACEIT Elo", String(state.elo)],
    ["Matches", `${state.wins}/${state.matchesPlayed}`],
    ["Total Earned", formatMoney(state.totalEarned)]
  ];

  cards.forEach(([label, val], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 36 + col * 248;
    const y = 180 + row * 110;
    ctx.fillStyle = "#131c2b";
    ctx.fillRect(x, y, 228, 90);
    ctx.strokeStyle = "#263449";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, 228, 90);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "14px sans-serif";
    ctx.fillText(label, x + 16, y + 30);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 26px monospace";
    ctx.fillText(val, x + 16, y + 68);
  });

  if (state.banType) {
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 20px monospace";
    ctx.fillText(`BANNED: ${state.banType}`, 36, 422);
  } else {
    const topMvp = state.namedMvpMedals?.[0];
    const topHighlight = state.careerHighlights?.[0]?.label;
    const standInCount = state.standInChampionCount ?? 0;
    const pinsCount = state.genuinePins?.length ?? 0;
    const autographsCount = state.playerAutographs?.length ?? 0;
    const attitude = state.attitudeScore ?? 78;
    const trophyLine = [
      (state.grandSlamWins ?? 0) > 0 ? `GRAND SLAM x${state.grandSlamWins}` : "",
      state.franchiseTeam ? `FRANCHISE: ${state.franchiseTeam}` : "",
      topMvp ? `MVP ${topMvp.eventName} (${topMvp.year})` : "",
      standInCount > 0 ? `STAND-IN x${standInCount}` : ""
    ]
      .filter(Boolean)
      .join(" • ");
    const extraLine = [
      state.captainRank ? "CAPITAINE" : "",
      `ATTITUDE ${attitude}%`,
      autographsCount > 0 ? `AUTOGRAPHS x${autographsCount}` : "",
      pinsCount > 0 ? `PINS x${pinsCount}` : "",
      topHighlight ?? ""
    ]
      .filter(Boolean)
      .join(" • ");
    if (trophyLine) {
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 12px monospace";
      ctx.fillText(trophyLine, 36, 396, 728);
    }
    if (extraLine) {
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 12px monospace";
      ctx.fillText(extraLine, 36, trophyLine ? 412 : 402, 728);
    }
    ctx.fillStyle = "#22c55e";
    ctx.font = "bold 15px monospace";
    ctx.fillText("VERIFIED CAREER • paria-hub.github.io/cs2-life-sim", 36, 431);
  }

  const link = document.createElement("a");
  link.download = `hltv-card-${state.name.toLowerCase().replace(/[^a-z0-9]/g, "-")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  return true;
}
