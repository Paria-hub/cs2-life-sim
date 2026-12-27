import { getFullYearEvents } from "../data/eventCalendar";
import { MAPS } from "../data/gameData";
import { getIntlLocale, pickLang } from "../i18n/uiText";
import type { LangCode, PlayerState } from "../types/game";
import { clamp, computeEraBuyoutMultiplier, computeEraSalaryMultiplier, getCareerRating } from "./utils";

/**
 * LOT CR — Official CS Grand Slam ($1,000,000 pool / $200,000 player share):
 * Win 4 eligible Big Events / Majors inside a rolling window of 10 events.
 */
export function isGrandSlamEligibleEvent(eventName: string, category?: string): boolean {
  if (category === "major" || category === "stier") return true;
  return /major|katowice|cologne|pro league|epl|blast|eleague|masters|iEM|pgl/i.test(eventName);
}

export function recordGrandSlamEventResult(
  state: PlayerState,
  eventName: string,
  teamName: string,
  wonTitle: boolean,
  lang: LangCode = "fr"
): { next: PlayerState; wonGrandSlam: boolean; message?: string } {
  const prev = state.grandSlamProgress ?? [];
  // Rolling 10-event window records BOTH wins and losses so old titles age out after 10 events
  const nextWindow = [
    ...prev,
    { year: state.year, month: state.month, eventName, teamName, won: wonTitle }
  ].slice(-10);
  const winsInWindow = nextWindow.filter((e) => e.won && e.teamName === teamName).length;

  const eraSalMult = computeEraSalaryMultiplier(state.year);
  const eraOrgMult = computeEraBuyoutMultiplier(state.year);
  const tierBase = state.contract?.tier === 1 ? 1_850_000 : state.contract?.tier === 2 ? 520_000 : 120_000;
  const prevOrgBudget = typeof state.orgBudget === "number" && Number.isFinite(state.orgBudget)
    ? state.orgBudget
    : Math.round(tierBase * eraOrgMult);
  const trimmedEvent = eventName.trim();
  const isMajorEvent =
    /major|dreamhack winter 201[34]|ems one katowice|esl one katowice 2015$|dreamhack cluj-napoca|mlg columbus|eleague (?:atlanta|boston)|pgl krak[oó]w|faceit london|starladder berlin 2019/i.test(trimmedEvent) ||
    (/^esl one katowice$/i.test(trimmedEvent) && state.year === 2015) ||
    /^esl one cologne\s+201[4-6]$/i.test(trimmedEvent) ||
    (/^esl one cologne$/i.test(trimmedEvent) && state.year >= 2014 && state.year <= 2016);
  const orgPrizeInjection = wonTitle ? Math.round((isMajorEvent ? 250_000 : 90_000) * eraSalMult) : 0;
  const nextOrgBudget = clamp(Math.round(prevOrgBudget + orgPrizeInjection), 0, 50_000_000);
  const prevTotalOrgPrize = typeof state.totalOrgPrizeMoney === "number" && Number.isFinite(state.totalOrgPrizeMoney) && state.totalOrgPrizeMoney > 0
    ? state.totalOrgPrizeMoney
    : 0;
  const nextTotalOrgPrize = wonTitle
    ? clamp(Math.round(prevTotalOrgPrize + orgPrizeInjection), 0, 500_000_000)
    : prevTotalOrgPrize > 0 ? prevTotalOrgPrize : state.totalOrgPrizeMoney;

  const loc = getIntlLocale(lang);
  if (winsInWindow >= 4 && wonTitle) {
    const payout = Math.round(200_000 * eraSalMult);
    const pTxt = payout.toLocaleString(loc);
    const oTxt = orgPrizeInjection.toLocaleString(loc);
    return {
      next: {
        ...state,
        money: Math.round((state.money + payout) * 100) / 100,
        totalEarned: Math.round((state.totalEarned + payout) * 100) / 100,
        orgBudget: nextOrgBudget,
        totalOrgPrizeMoney: nextTotalOrgPrize,
        fans: state.fans + 18000,
        grandSlamWins: (state.grandSlamWins ?? 0) + 1,
        grandSlamProgress: [],
        stats: { ...state.stats, rep: clamp(state.stats.rep + 8) }
      },
      wonGrandSlam: true,
      message: pickLang(lang, {
        fr: `🏆💰 CS GRAND SLAM REMPORTÉ avec ${teamName} ! (+${pTxt} $ part joueur, +${oTxt} $ dotation org, +18k fans)`,
        en: `🏆💰 CS GRAND SLAM WON with ${teamName}! (+${pTxt} $ player share, +${oTxt} $ org prize, +18k fans)`,
        es: `🏆💰 ¡CS GRAND SLAM GANADO con ${teamName}! (+${pTxt} $ jugador, +${oTxt} $ club, +18k fans)`,
        pt: `🏆💰 CS GRAND SLAM CONQUISTADO com ${teamName}! (+${pTxt} $ jogador, +${oTxt} $ org, +18k fãs)`,
        ru: `🏆💰 CS GRAND SLAM ВЫИГРАН с ${teamName}! (+${pTxt} $ игроку, +${oTxt} $ клубу, +18k фанатов)`,
        de: `🏆💰 CS GRAND SLAM GEWONNEN mit ${teamName}! (+${pTxt} $ Spieler, +${oTxt} $ Org, +18k Fans)`
      })
    };
  }

  const oTxt = orgPrizeInjection.toLocaleString(loc);
  return {
    next: { ...state, grandSlamProgress: nextWindow, ...(wonTitle ? { orgBudget: nextOrgBudget, totalOrgPrizeMoney: nextTotalOrgPrize } : {}) },
    wonGrandSlam: false,
    message: wonTitle
      ? pickLang(lang, {
          fr: `🥇 Grand Slam : ${winsInWindow}/4 titres (${nextWindow.length}/10 events) • +${oTxt} $ dotation org`,
          en: `🥇 Grand Slam: ${winsInWindow}/4 titles (${nextWindow.length}/10 events) • +${oTxt} $ org prize`,
          es: `🥇 Grand Slam: ${winsInWindow}/4 títulos (${nextWindow.length}/10 eventos) • +${oTxt} $ club`,
          pt: `🥇 Grand Slam: ${winsInWindow}/4 títulos (${nextWindow.length}/10 eventos) • +${oTxt} $ org`,
          ru: `🥇 Grand Slam: ${winsInWindow}/4 титулов (${nextWindow.length}/10 турниров) • +${oTxt} $ клубу`,
          de: `🥇 Grand Slam: ${winsInWindow}/4 Titel (${nextWindow.length}/10 Events) • +${oTxt} $ Org`
        })
      : undefined
  };
}

/**
 * LOT CR — Valve Major Roster Lock (within 2 months before an upcoming Major).
 */
export function getMajorRosterLockStatus(
  year: number,
  month: number
): { locked: boolean; upcomingMajorName?: string; monthsUntil?: number } {
  const eventsThisYear = getFullYearEvents(year);
  const eventsNextYear = getFullYearEvents(year + 1);
  const candidates = [
    ...eventsThisYear.map((e) => ({ ...e, y: year })),
    ...eventsNextYear.map((e) => ({ ...e, y: year + 1 }))
  ].filter((e) => e.category === "major");

  for (const ev of candidates) {
    const diff = (ev.y - year) * 12 + (ev.month - month);
    if (diff >= 0 && diff <= 2) {
      return { locked: true, upcomingMajorName: ev.name, monthsUntil: diff };
    }
  }
  return { locked: false };
}

export function applyRosterLockOnTransfer(
  state: PlayerState
): { next: PlayerState; log?: string } {
  const lock = getMajorRosterLockStatus(state.year, state.month);
  if (!lock.locked || !lock.upcomingMajorName) return { next: state };
  return {
    next: {
      ...state,
      majorRosterLockedUntil: lock.upcomingMajorName
    },
    log: `⚠️ Valve Roster Lock (${lock.upcomingMajorName}) : transfert tardif -> passage obligé par Open/RMR Qualifier !`
  };
}

/**
 * LOT CR — Franchise Player Contract Extension (+$2,500 bonus, +12% salary, +12 months).
 */
export function claimFranchisePlayerClause(
  state: PlayerState
): { ok: boolean; next: PlayerState; msg: string } {
  const c = state.contract;
  if (!c) return { ok: false, next: state, msg: "Aucun contrat pro actif." };
  if (c.benched) return { ok: false, next: state, msg: "Indisponible tant que tu es sur le banc." };
  if (state.franchiseTeam === c.teamName) {
    return { ok: false, next: state, msg: `Déjà Franchise Player chez ${c.teamName}.` };
  }
  const rating = getCareerRating(state);
  if (rating < 1.12 || c.matchesInTeam < 5 || state.suspicion >= 20) {
    return {
      ok: false,
      next: state,
      msg: "Requis : Rating ≥ 1.12, 5+ matchs dans l'équipe et Suspicion < 20%."
    };
  }
  const bonus = 2500;
  const newSalary = Math.round(c.salary * 1.12);
  return {
    ok: true,
    next: {
      ...state,
      money: Math.round((state.money + bonus) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + bonus) * 100) / 100,
      franchiseTeam: c.teamName,
      stats: { ...state.stats, rep: clamp(state.stats.rep + 4) },
      contract: {
        ...c,
        salary: newSalary,
        monthsLeft: c.monthsLeft + 12,
        yearsTotal: c.yearsTotal + 1,
        trust: clamp(c.trust + 5, 0, 100)
      }
    },
    msg: `⭐ Statut Franchise Player chez ${c.teamName} ! (+$2,500 prime, +12% salaire, +12 mois)`
  };
}

/**
 * LOT CT — Travel Fatigue & Strategic Event Skip + Map-Targeted Team Scrim.
 */
export function adjustSeasonFatigue(state: PlayerState, delta: number): PlayerState {
  return {
    ...state,
    seasonFatigue: clamp((state.seasonFatigue ?? 0) + delta, 0, 100)
  };
}

export function skipMinorEventForRecovery(
  state: PlayerState
): { ok: boolean; next: PlayerState; msg: string } {
  const mk = `${state.year}-${String(state.month + 1).padStart(2, "0")}`;
  if (state.fatigueSkipMonthKey === mk) {
    return { ok: false, next: state, msg: "Repos de tournée déjà effectué ce mois-ci." };
  }
  const fatigue = state.seasonFatigue ?? 0;
  if (state.ap < 1) return { ok: false, next: state, msg: "1 AP requis." };
  if (fatigue <= 0) return { ok: false, next: state, msg: "Fatigue de tournée déjà à 0%." };
  const nextFatigue = Math.max(0, fatigue - 25);
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      seasonFatigue: nextFatigue,
      fatigueSkipMonthKey: mk,
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy + 8),
        mental: clamp(state.stats.mental + 3)
      }
    },
    msg: `🧘 Tournoi mineur skippé : Fatigue ${fatigue}% → ${nextFatigue}% (+8 ⚡, +3 Mental)`
  };
}

export function runTeamMapScrim(
  state: PlayerState,
  mapName: string
): { ok: boolean; next: PlayerState; msg: string } {
  if (!state.contract && !state.academy && !state.ownTeam) {
    return { ok: false, next: state, msg: "Requis : contrat pro, académie ou équipe perso pour un Scrim." };
  }
  if (!MAPS.includes(mapName as typeof MAPS[number])) {
    return { ok: false, next: state, msg: "Map non reconnue." };
  }
  if (state.ap < 1) return { ok: false, next: state, msg: "1 AP requis." };
  if (state.stats.energy < 10) return { ok: false, next: state, msg: "10% Énergie requise." };
  const cur = state.mapPool?.[mapName] ?? 42;
  if (cur >= 100) return { ok: false, next: state, msg: `${mapName} est déjà maîtrisée à 100%.` };
  const nextVal = clamp(cur + 10);
  return {
    ok: true,
    next: {
      ...state,
      ap: state.ap - 1,
      mapPool: { ...(state.mapPool ?? {}), [mapName]: nextVal },
      pracLevel: clamp(state.pracLevel + 4),
      stats: {
        ...state.stats,
        energy: clamp(state.stats.energy - 10),
        sense: clamp(state.stats.sense + 1)
      }
    },
    msg: `🎯 Team Scrim ${mapName} : ${cur}% → ${nextVal}% (+4% PRAC, +1 Sense)`
  };
}

/**
 * LOT CU — Named HLTV MVP Medal Award (era-safe, zero duplicates).
 */
export function awardNamedMvpMedal(
  state: PlayerState,
  year: number,
  eventName: string,
  rating: number
): PlayerState {
  const prev = state.namedMvpMedals ?? [];
  if (prev.some((m) => m.year === year && m.eventName === eventName)) {
    return state;
  }
  const mvpCash = state.contract?.mvpBonus ?? 0;
  return {
    ...state,
    money: mvpCash > 0 ? Math.round((state.money + mvpCash) * 100) / 100 : state.money,
    totalEarned: mvpCash > 0 ? Math.round((state.totalEarned + mvpCash) * 100) / 100 : state.totalEarned,
    namedMvpMedals: [{ year, eventName, rating: Number(rating.toFixed(2)) }, ...prev].slice(0, 40)
  };
}
